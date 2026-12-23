// WebGL 2 bridge for scripts/renderer.cpp. All passes share a single context.
// Fail open to direct rendering on WebViews without Wasm or linear HDR targets.
import * as T from 'three'
import { arenas } from './arenas.js'
import { weapons } from './armory.js'
import { multisample, visibility, lightProbe, eyeSpace, canopy, cameraToLight } from './finish.js'
import { bakeRadiance, radianceVolume, playerWorldPos } from './radiance.js'

// Use the same rasterizer for the build and for early clicks or browsers
// without a decompression stream. Keep the 2x2x2 average, the finest
// resolution the hand shader ever samples.
export const volumeSize = 48 * 48 * 96
export function handVolume(engine, g) {
  const src = g.attributes.position.array,
    indices = g.index.array
  const scratch = new Float32Array(engine.memory.buffer, engine.model_begin(), 8192 * 9)
  for (let base = 0; base < indices.length; base += 8192 * 3) {
    const n = Math.min(8192 * 3, indices.length - base)
    for (let i = 0; i < n; i++) {
      const a = indices[base + i] * 3
      scratch[i * 3] = src[a]
      scratch[i * 3 + 1] = src[a + 1]
      scratch[i * 3 + 2] = src[a + 2]
    }
    engine.model_add(n / 3)
  }
  return new Uint8Array(engine.memory.buffer, engine.model_finish(), volumeSize).slice()
}
let volumes
export async function warmVolumes() {
  if (!globalThis.WebAssembly || !globalThis.DecompressionStream) return
  try {
    const data = Uint8Array.from(atob('@hand_volumes'), (c) => c.charCodeAt(0))
    const unpack = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))
    const fields = new Uint8Array(await new Response(unpack).arrayBuffer())
    if (fields.length !== weapons.length * volumeSize) return
    // Keep one contiguous view per item and release the interleaved input.
    volumes = weapons.map((_, index) => {
      const data = new Uint8Array(volumeSize)
      for (let i = 0, src = index; i < data.length; i++, src += weapons.length) data[i] = fields[src]
      return data
    })
  } catch {
    /* Use the live rasterizer instead. */
  }
}

function loadRenderer(gpu) {
  const bytes = Uint8Array.from(atob('@renderer_binary'), (x) => x.charCodeAt(0))
  return new WebAssembly.Instance(new WebAssembly.Module(bytes), { gpu }).exports
}
export function cinema(renderer, world, camera, hands, closeup) {
  const sun = world.children.find((x) => x.isDirectionalLight)
  const targets = [null],
    shaders = []
  const postScene = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const plane = new T.BufferGeometry()
  plane.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const triangle = new T.Mesh(plane, null)
  triangle.frustumCulled = false
  postScene.add(triangle)
  const vertexShader = `varying vec2 uv0;
  void main(){uv0=.5+.5*position.xy; gl_Position=vec4(position.xy,0.,1.);}`
  const header = `uniform sampler2D src,aux1,aux2,aux3;
    uniform vec2 texel;uniform float gain,param;varying vec2 uv0;\n`
  const env = new T.WebGLCubeRenderTarget(64, {
    // No mip chain until the cube camera has rendered all six faces.
    generateMipmaps: false,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const capture = new T.CubeCamera(0.12, 140, env)
  const gl = renderer.getContext()
  const canvasMSAA = !!gl.getContextAttributes()?.antialias
  let hdr = renderer.extensions.has('EXT_color_buffer_float')
  const explicitResolve = !renderer.extensions.has('WEBGL_multisampled_render_to_texture')
  const msaa =
    hdr &&
    Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || []).some(
      (n) => n >= 2,
    )
  let medium = null,
    engine,
    mode = 0,
    allocated = false,
    activeRose = null,
    activeTrain = null
  const white1x1 = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1)
  white1x1.needsUpdate = true
  // Per-arena analytical height-fog profiles (linear HDR RGB):
  // [fogRGB, scatterRGB, density, heightFalloff, baseY, maxOpacity]
  const FOG_PROFILES = [
    [[0.22, 0.30, 0.36], [0.82, 0.62, 0.36], 0.010, 0.18, 0.0, 0.40], // 0 Spillway
    [[0.09, 0.13, 0.17], [0.78, 0.48, 0.22], 0.012, 0.17, 0.0, 0.42], // 1 Foundry
    [[0.21, 0.27, 0.25], [0.92, 0.60, 0.24], 0.014, 0.22, 0.0, 0.44], // 2 Alder Mill (valley mist)
    [[0.024, 0.052, 0.105], [0.10, 0.42, 0.62], 0.016, 0.19, 0.0, 0.46], // 3 Night Line (rain mist)
    [[0.36, 0.35, 0.30], [0.92, 0.72, 0.42], 0.0085, 0.20, -0.5, 0.38], // 4 Sunport
    [[0.46, 0.32, 0.20], [0.95, 0.68, 0.34], 0.011, 0.19, 0.0, 0.42], // 5 Saffron
    [[0.14, 0.10, 0.22], [0.82, 0.36, 0.22], 0.014, 0.17, 0.0, 0.46], // 6 Vesper
    [[0.20, 0.30, 0.34], [0.46, 0.72, 0.84], 0.013, 0.21, 0.0, 0.44], // 7 Caldera
    [[0.24, 0.31, 0.28], [0.88, 0.66, 0.32], 0.012, 0.19, 0.0, 0.42], // 8 Orchard
    [[0.14, 0.20, 0.29], [0.56, 0.72, 0.88], 0.012, 0.18, 0.0, 0.42], // 9 Annex
    [[0.055, 0.125, 0.135], [0.46, 0.78, 0.72], 0.012, 0.34, 0.0, 0.36], // 10 Rosewater (pool steam)
  ]
  function target(id, width, height, depth, samples) {
    // Always keep linear depthTexture on World (id=1) for mode >= 2 so analytical
    // height fog and Night Line volumetric cones work across every arena.
    const wantDepthTex = depth === 2 || (id === 1 && mode >= 2)
    const old = targets[id]
    if (
      old &&
      old.width === width &&
      old.height === height &&
      old.samples === samples &&
      !!old.depthTexture === wantDepthTex
    )
      return
    old?.dispose()
    // Bright through Wing in renderer.cpp carry positive light only.
    // Pack each texel in 32 bits. Keep World at full precision and
    // Medium in RGBA so its depth in alpha survives the bilateral pass.
    const glow = id >= 2 && id <= 6
    targets[id] = new T.WebGLRenderTarget(width, height, {
      type: glow ? T.UnsignedInt101111Type : T.HalfFloatType,
      format: glow ? T.RGBFormat : T.RGBAFormat,
      depthBuffer: !!depth,
      resolveDepthBuffer: wantDepthTex,
      depthTexture: wantDepthTex ? new T.DepthTexture(width, height, T.UnsignedIntType) : null,
      samples,
    })
    allocated = true
  }
  function geometry(id, foreground) {
    const surface = targets[id]
    renderer.setRenderTarget(surface)
    renderer.clear()
    // Three resolves MSAA at the end of each render(). The arena and the
    // hands share one framebuffer, so defer the first copy. Only suppress
    // the resolve after binding it and when no nested pass can rebind it.
    // The mirror and moving shadows run before geometry().
    const samples = surface?.samples
    const defer =
      samples &&
      foreground &&
      explicitResolve &&
      !renderer.shadowMap.needsUpdate &&
      !renderer.shadowMap.autoUpdate
    multisample.value = surface ? !!samples : canvasMSAA
    if (defer) surface.samples = 0
    try {
      renderer.render(world, camera)
    } finally {
      if (defer) surface.samples = samples
      multisample.value = false
    }
    const depth = sun.shadow.map?.depthTexture
    canopy.value = depth?.compareFunction ? depth : null
    if (canopy.value) cameraToLight.value.multiplyMatrices(sun.shadow.matrix, camera.matrixWorld)
    if (foreground) {
      eyeSpace.value.setFromMatrix4(camera.matrixWorld)
      if (surface?.depthTexture) {
        // The nearest 0.3 percent of clip depth belongs to the hands. Keep
        // world depth for the light pass without allocating a second HDR image.
        gl.depthRange(0, 0.003)
        try {
          renderer.render(hands, closeup)
        } finally {
          gl.depthRange(0, 1)
        }
      } else {
        renderer.clearDepth()
        renderer.render(hands, closeup)
      }
    }
  }
  function pass(index, id, a, b, c, d, param, gain) {
    const shader = shaders[index],
      u = shader.uniforms
    u.src.value = targets[a].texture
    u.aux1.value = targets[b]?.texture || null
    u.aux2.value = targets[c]?.texture || null
    u.aux3.value = targets[d]?.texture || null
    u.texel.value.set(1 / targets[a].width, 1 / targets[a].height)
    u.gain.value = gain
    u.param.value = param
    if (index === 4) {
      if (!canopy.value) return
      const arenaId = world.userData.district.value
      u.eyeInverse.value.copy(camera.projectionMatrixInverse)
      u.camWorld.value.copy(camera.matrixWorld)
      u.sunInEye.value.copy(sun.position).transformDirection(camera.matrixWorldInverse)
      u.zoneId.value = arenaId
      u.roseWindow.value = arenaId === 10 && activeRose ? activeRose : white1x1
      const zone = arenas[arenaId].grade
      const scale = arenaId === 10 ? 0.0185 : zone === 2 ? 0.0165 : zone === 1 ? 0.0085 : 0.0044
      u.sunlight.value.copy(sun.color).multiplyScalar(scale)
      u.sceneZ.value = targets[a].depthTexture
      medium = targets[id]
    }
    if (index === 3) {
      const arenaId = world.userData.district.value
      const prof = FOG_PROFILES[arenaId] || FOG_PROFILES[0]
      u.fogLight.value = medium ? 1 : 0
      u.mediumTex.value = medium?.texture || null
      u.sceneZ.value = targets[a].depthTexture || null
      u.hasDepth.value = targets[a].depthTexture ? 1 : 0
      u.eyeInverse.value.copy(camera.projectionMatrixInverse)
      u.camWorld.value.copy(camera.matrixWorld)
      u.sunWorld.value.copy(sun.position).normalize()
      u.zoneId.value = arenaId
      u.fogCol.value.setRGB(prof[0][0], prof[0][1], prof[0][2])
      u.fogScat.value.setRGB(prof[1][0], prof[1][1], prof[1][2])
      u.fogParams.value.set(prof[2], prof[3], prof[4], prof[5])
      if (activeTrain) u.trainPos.value.copy(activeTrain)
      else u.trainPos.value.set(999, 10, 10)
      if (medium) u.mediumPixel.value.set(1 / medium.width, 1 / medium.height)
    }
    triangle.material = shader
    renderer.setRenderTarget(targets[id])
    renderer.render(postScene, eye)
  }
  function release() {
    for (const target of targets) target?.dispose()
    targets.length = 1
    allocated = false
  }
  renderer.domElement.addEventListener('webglcontextlost', () => {
    release()
    env.dispose()
    env.texture.generateMipmaps = false
    lightProbe.value = null
    plane.dispose()
    visibility.value.dispose()
    radianceVolume.value?.dispose?.()
    white1x1.dispose()
    for (const shader of shaders) shader.dispose()
  })
  // Enhanced HDR soft-knee prefilter (stage 0), analytical height fog + Night Line
  // volumetric cones + ACES/AgX filmic shoulder (stage 3), and height-stratified
  // stained-glass/sunbeam volumetric scattering (stage 4).
  const upgradedStage0 = `
float energy(vec3 c){return max(max(c.r,c.g),c.b);}
vec3 prefilter(vec3 c){
  c=max(vec3(0.),min(vec3(9.),c));
  float y=energy(c);
  float thr=gain*.88;
  float knee=thr*.56;
  float rq=clamp(y-thr+knee,0.,2.*knee);
  float soft=(rq*rq)/(4.*knee+.0001);
  float contrib=max(soft,y-thr)/max(y,.0001);
  float karis=1./(1.+y*.16);
  return c*contrib*karis;
}
void main(){
  vec2 v=texel*.92;
  vec3 br=prefilter(texture2D(src,uv0+v).rgb)+prefilter(texture2D(src,uv0-v).rgb)
         +prefilter(texture2D(src,uv0+vec2(v.x,-v.y)).rgb)+prefilter(texture2D(src,uv0+vec2(-v.x,v.y)).rgb);
  gl_FragColor=vec4(br*.25,1.);
}
`
  const upgradedStage4 = `
uniform sampler2D sceneZ;
uniform highp sampler2DShadow canopy;
uniform mat4 cameraToLight;
uniform mat4 eyeInverse;
uniform mat4 camWorld;
uniform vec3 sunlight;
uniform vec3 sunInEye;
uniform float zoneId;
uniform sampler2D roseWindow;
void main(){
  float z=texture2D(sceneZ,uv0).r;
  if(z<.004){gl_FragColor=vec4(0.);return;}
  float depth=min(44.,.045/(1.-z*(1.-.045/160.)));
  vec4 viewEnd=eyeInverse*vec4(2.*uv0-1.,1.,1.);
  vec3 viewRay=viewEnd.xyz/(-viewEnd.z);
  vec3 dir=normalize(viewRay);
  float distanceInAir=min(depth*length(viewRay),38.);
  vec3 start=cameraToLight[3].xyz;
  vec3 delta=mat3(cameraToLight)*dir*distanceInAir;
  vec3 camPos=camWorld[3].xyz;
  vec3 worldDir=normalize(mat3(camWorld)*viewRay);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  vec3 accum=vec3(0.);
  bool isRose=zoneId>9.5;
  for(int i=0;i<32;i++){
    float t=(float(i)+jitter)/32.;
    vec3 pt=start+t*delta;
    vec3 wp=camPos+worldDir*(t*distanceInAir);
    if(isRose){
      // Rosewater stained-glass volumetric god rays cutting through bathhouse steam.
      if(wp.y>0. && wp.y<11.85){
        vec2 gUV=(wp.xz+vec2(.32,-.19)*(11.85-wp.y))/vec2(20.,30.)+.5;
        if(abs(gUV.x-.5)<.49 && abs(gUV.y-.5)<.49){
          vec3 glass=texture2D(roseWindow,gUV,1.8).rgb;
          float lum=dot(glass,vec3(.2126,.7152,.0722));
          float pane=smoothstep(.12,.38,lum);
          float lit=mix(.45,1.,texture(canopy,pt));
          // Denser warm steam near the bath pool (y < 4m), thinning gracefully near skylight.
          float steam=.36+.92*exp(-max(0.,wp.y-.15)*.22);
          accum+=glass*glass*pane*lit*steam*(1.-.32*t);
        }
      }
    }else{
      float lit=texture(canopy,pt);
      float inside=1.-smoothstep(.45,.495,max(abs(pt.x-.5),abs(pt.y-.5)));
      // Height-stratified atmospheric dust/mist density (stronger near ground/valley floor).
      float hDens=.34+.88*exp(-max(0.,wp.y)*.18);
      accum+=vec3(inside*lit*hDens*(1.-.4*t));
    }
  }
  float mu=max(0.,dot(dir,sunInEye));
  float phase=isRose?(.52+.72*mu*mu+1.35*pow(mu,7.)):(.36+.84*mu*mu+2.75*pow(mu,11.));
  vec3 light=sunlight*accum*(phase*distanceInAir/32.);
  gl_FragColor=vec4(light,depth);
}
`
  function enhanceComposite(src) {
    const uniformsDecl = `
uniform mat4 eyeInverse, camWorld;
uniform vec3 sunWorld, fogCol, fogScat, trainPos;
uniform vec4 fogParams;
uniform float hasDepth, zoneId;
vec3 analyticalAtmosphere(float z, vec3 baseCol){
  if(hasDepth<.5 || z<.004) return baseCol;
  float depth=.045/(1.-z*(1.-.045/160.));
  // Keep sky dome crisp; apply height-stratified atmospheric perspective to world geometry.
  float skyFade=1.-smoothstep(96.,142.,depth);
  if(skyFade<.002) return baseCol;
  vec4 viewEnd=eyeInverse*vec4(2.*uv0-1.,1.,1.);
  vec3 viewRay=viewEnd.xyz/(-viewEnd.z);
  float dist=min(depth*length(viewRay),98.);
  float fogDist=max(0.,dist-8.5);
  vec3 camPos=camWorld[3].xyz;
  vec3 worldDir=normalize(mat3(camWorld)*viewRay);
  // Exact closed-form integral of exponential height fog along the camera ray (after 8.5m near clear zone).
  float k=fogParams.y;
  float startY=camPos.y+worldDir.y*min(dist,8.5);
  float h0=max(0.,startY-fogParams.z);
  float c=exp(-k*h0);
  float kd=k*worldDir.y*fogDist;
  float intTerm=abs(kd)>.001?(1.-exp(-kd))/kd:1.-.5*kd;
  float optical=fogParams.x*fogDist*c*max(0.,intTerm);
  float fogAmt=clamp(1.-exp(-optical),0.,fogParams.w)*skyFade;
  float sunAmt=pow(max(0.,dot(worldDir,sunWorld)),6.);
  vec3 fCol=mix(fogCol,fogScat,sunAmt*.62);
  vec3 outCol=mix(baseCol,fCol,fogAmt);
  // Night Line (zone 3): analytical volumetric rain-mist light cones under streetlamps,
  // cyan CENTRAL station canopy, and passing commuter train beam.
  if(abs(zoneId-3.)<.5){
    float marchDist=min(dist,36.);
    float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
    vec3 cones=vec3(0.);
    for(int i=0;i<12;i++){
      float t=(float(i)+jitter)/12.;
      vec3 p=camPos+worldDir*(t*marchDist);
      // 8 warm amber streetlamp cones along x=+-4.68, z=+-6, +-21
      vec2 ax=abs(p.xz);
      float lx=ax.x-4.68;
      float lz=min(abs(ax.y-6.),abs(ax.y-21.));
      float under=clamp((5.3-p.y)/5.3,0.,1.);
      float spread=.55+under*2.35;
      float lampCone=exp(-(lx*lx+lz*lz)/(spread*spread))*under*step(p.y,5.4);
      // Cyan CENTRAL station canopy glow volume
      vec2 edge=max(vec2(0.),ax-vec2(5.9,2.3));
      float canopyVol=exp(-.16*dot(edge,edge))*exp(-.14*pow(p.y-5.8,2.));
      // Passing train headlight beam
      vec3 td=p-vec3(trainPos.x-5.5,trainPos.y-.3,trainPos.z);
      float trainGlow=exp(-.045*dot(td,td))*step(abs(trainPos.x),38.);
      cones+=vec3(1.12,.60,.18)*lampCone*.38+vec3(.12,.86,1.06)*canopyVol*.28+vec3(1.15,.88,.46)*trainGlow*.26;
    }
    outCol+=cones*(marchDist/12.)*.034*skyFade;
  }
  return outCol;
}
`
    let patched = uniformsDecl + src
    // Upgrade film() curve to clean ACES/AgX-inspired filmic shoulder with richer darks & smooth highlight roll-off
    patched = patched.replace(
      `vec3 film(vec3 c){
 c=max(vec3(0.),c);
 vec3 a=c*(2.21*c+.23);
 vec3 b=c*(2.16*c+.93)+.163;
 return mix(c/(1.+c*.84),a/b,.65);
}`,
      `vec3 film(vec3 c){
 c=max(vec3(0.),c);
 // Gentle highlight cross-channel desaturation (AgX-like luminous peak roll-off)
 float peak=max(max(c.r,c.g),c.b);
 c=mix(c,vec3(dot(c,vec3(.26,.61,.13))),smoothstep(1.3,5.2,peak)*.38);
 vec3 a=c*(2.51*c+.038);
 vec3 b=c*(2.43*c+.59)+.14;
 return clamp(a/b,0.,1.);
}`,
    )
    // Refine bloom & anamorphic balance: fuller soft glow, tighter less-milky horizontal flare
    patched = patched.replace(
      'color+=glow*.105+param*(vec3(.24,.47,.81)*flare+vec3(.12,.18,.24)*core);',
      'color+=glow*.155+param*(vec3(.20,.42,.74)*flare*.72+vec3(.13,.19,.25)*core*.92);',
    )
    // Inject analytical height fog + volumetric cones right alongside medium inscatter
    patched = patched.replace(
      ` if(fogLight>.0){
   vec3 haze=inscatter(texture2D(sceneZ,uv0).r);
   color=color*exp(-haze*.73)+haze;
 }`,
      ` float rawZ=hasDepth>.5?texture2D(sceneZ,uv0).r:1.;
 if(fogLight>.0){
   vec3 haze=inscatter(rawZ);
   color=color*exp(-haze*.58)+haze;
 }
 color=analyticalAtmosphere(rawZ,color);`,
    )
    // Refine final shadow clarity & balanced contrast (no washed-out shadow lift)
    patched = patched.replace(
      ` mapped=mix(vec3(y),mapped,1.115);
 mapped=mix(mapped,mapped*mapped*(3.-2.*mapped),.122);
 mapped+=vec3(.0003,.002,.005)*(1.-smoothstep(.04,.21,y));`,
      ` mapped=mix(vec3(y),mapped,1.08);
 mapped=mix(mapped,mapped*mapped*(3.-2.*mapped),.085);
 mapped+=vec3(.0002,.0012,.0032)*(1.-smoothstep(.02,.16,y));`,
    )
    return patched
  }
  try {
    engine = loadRenderer({ target, geometry, pass })
    const data = new Uint8Array(engine.memory.buffer)
    const decoder = new TextDecoder()
    for (let i = 0; i < 5; i++) {
      const start = engine.shader(i)
      const baseFrag = decoder.decode(data.subarray(start, data.indexOf(0, start)))
      const body = i === 0 ? upgradedStage0 : i === 3 ? enhanceComposite(baseFrag) : i === 4 ? upgradedStage4 : baseFrag
      shaders.push(
        new T.ShaderMaterial({
          uniforms: {
            src: { value: null },
            aux1: { value: null },
            aux2: { value: null },
            aux3: { value: null },
            texel: { value: new T.Vector2() },
            cameraToLight,
            eyeInverse: { value: new T.Matrix4() },
            camWorld: { value: new T.Matrix4() },
            sunInEye: { value: new T.Vector3() },
            sunWorld: { value: new T.Vector3(0, 1, 0) },
            sunlight: { value: new T.Color() },
            sceneZ: { value: null },
            hasDepth: { value: 0 },
            canopy,
            mediumTex: { value: null },
            mediumPixel: { value: new T.Vector2() },
            fogLight: { value: 0 },
            fogCol: { value: new T.Color() },
            fogScat: { value: new T.Color() },
            fogParams: { value: new T.Vector4(0.01, 0.16, 0, 0.5) },
            trainPos: { value: new T.Vector3(999, 10, 10) },
            zoneId: { value: 0 },
            roseWindow: { value: white1x1 },
            rain: { value: new T.Vector2() },
            param: { value: 1 },
            gain: { value: 1 },
          },
          vertexShader,
          fragmentShader: header + body,
          depthTest: false,
          depthWrite: false,
          blending: T.NoBlending,
        }),
      )
    }
  } catch (e) {
    console.warn('Direct rendering selected', e.message)
    engine = null
  }
  return {
    get mode() {
      return mode
    },
    get supported() {
      return !!engine && hdr
    },
    prepare(film) {
      // Start program links in parallel with baking the visibility field.
      if (!renderer.extensions.has('KHR_parallel_shader_compile')) return
      renderer.setRenderTarget(env)
      renderer.compile(world, camera)
      // Fast and lens-off draw straight to the sRGB canvas. Its programs
      // differ from the linear probe's. Queue both sets before the first
      // synchronous draw, including the hands in their actual target space.
      if (!film || !this.supported) {
        renderer.setRenderTarget(null)
        renderer.compile(world, camera)
      }
      renderer.compile(hands, closeup)
      renderer.setRenderTarget(null)
    },
    capture(district, people) {
      // A six-face, mip-filtered local light probe, refreshed at level changes.
      const hidden = []
      function hide(m) {
        if (m.visible) {
          hidden.push(m)
          m.visible = false
        }
      }
      for (const a of people) {
        hide(a.root)
        hide(a.blob)
      }
      world.traverse((o) => {
        if (o.isReflector || o.userData?.wetOverlay || o.material?.uniforms?.environment === lightProbe) hide(o)
      })
      capture.position.set(district === 3 ? -1 : 0, 2.23, 17.6)
      const auto = renderer.autoClear
      renderer.autoClear = true
      try {
        // The direct fallback can reach capture before prepare allocates the cube.
        renderer.initRenderTarget(env)
        env.texture.generateMipmaps = true
        capture.update(renderer, world)
        lightProbe.value = env.texture
      } finally {
        renderer.autoClear = auto
        for (const m of hidden) m.visible = true
      }
    },
    model(group, index) {
      if (!engine) return group
      const { geometry: g, material: m } = group.children[0]
      const data = volumes?.[index] ?? handVolume(engine, g)
      const micro = new T.Data3DTexture(data, 48, 48, 96)
      micro.format = T.RedFormat
      micro.minFilter = T.LinearMipmapLinearFilter
      micro.magFilter = T.LinearFilter
      micro.generateMipmaps = true
      micro.needsUpdate = true
      renderer.initTexture(micro)
      m.userData.micro = micro
      return group
    },
    bake(blocks, arena = 0, levelRoot = null) {
      activeRose = levelRoot?.userData?.roseWindow || null
      activeTrain = levelRoot?.userData?.train || null
      bakeRadiance(blocks, arena, levelRoot)
      if (!engine) return
      engine.clear()
      for (const { min: l, max: h } of blocks) engine.solid(l.x, l.y, l.z, h.x, h.y, h.z)
      const data = new Uint8Array(engine.memory.buffer, engine.bake(), 144 * 192 * 36 * 2)
      const texture = new T.Data3DTexture(data, 144, 192, 36)
      texture.format = T.RGFormat
      texture.minFilter = texture.magFilter = T.LinearFilter
      texture.needsUpdate = true
      visibility.value.dispose()
      visibility.value = texture
    },
    draw(foreground, zone, quality, lens, mobile, low, time, water) {
      playerWorldPos.value.copy(camera.position)
      // On a shared screen each view owns one tile of the canvas.
      const tile = renderer.getScissorTest() && renderer.getCurrentViewport(new T.Vector4())
      const w = tile ? tile.z : gl.drawingBufferWidth,
        h = tile ? tile.w : gl.drawingBufferHeight
      mode =
        !this.supported || quality === 1 || !lens || low
          ? 0
          : mobile
            ? 1
            : quality === 2 && msaa && w * h <= 1700000
              ? 3
              : 2
      if (!mode) {
        if (allocated) release()
        geometry(0, foreground)
        return
      }
      try {
        shaders[3].uniforms.rain.value.set(time, zone === 3 && lens === 2 ? water : 0)
        medium = null
        engine.frame(w, h, mode, arenas[zone].grade, +foreground, lens === 2 ? 1 : 0.35)
      } catch (e) {
        console.warn('GPU fallback', e.message)
        hdr = false
        mode = 0
        release()
        geometry(0, foreground)
      }
    },
  }
}
