import { emblems, tints } from './badges.js'
import { receive } from './sun.js'
import { radianceVolume, playerWorldPos } from './radiance.js'
import * as T from 'three'
// The same paths used by the profile screen are woven into a single
// mask. One uniform per rig selects a design and thread color.
export function insignia(style) {
  const mark = Number.isInteger(style?.emblem) && emblems[style.emblem] ? style.emblem : 0
  const tint = Number.isInteger(style?.tint) && tints[style.tint] ? style.tint : 0
  const color = new T.Color(tints[tint][1])
  return new T.Vector4(color.r, color.g, color.b, mark)
}

export const cuffs = insignia()
let embroidery
function patches() {
  if (embroidery) return embroidery
  const c = document.createElement('canvas')
  c.width = 128 * emblems.length
  c.height = 128
  const g = c.getContext('2d')
  g.fillStyle = '#000'
  g.fillRect(0, 0, c.width, c.height)
  for (const [, d] of emblems) {
    g.lineWidth = 2
    g.strokeStyle = '#506000'
    g.strokeRect(5, 5, 118, 118)
    g.setLineDash([4, 4])
    g.strokeStyle = '#b26300'
    g.strokeRect(9, 9, 110, 110)
    g.setLineDash([])
    g.save()
    g.translate(16, 16)
    g.scale(2, 2)
    g.fillStyle = '#ff0000'
    g.fill(new Path2D(d), 'evenodd')
    g.restore()
    g.translate(128, 0)
  }
  embroidery = new T.CanvasTexture(c)
  embroidery.anisotropy = 4
  return embroidery
}

// A tileable noise atlas. Every octave is periodic and computed just once.
let atlas
const empty = new T.Data3DTexture(new Uint8Array(2), 1, 1, 1)
empty.format = T.RGFormat
empty.needsUpdate = true
export const lightProbe = { value: null }
export const damp = { value: 0 }
export const canopy = { value: null }
export const cameraToLight = { value: new T.Matrix4() }
export const reach = { value: new T.Vector3() }
// Fraction left and the animation pulse for the enamel displays.
export const dial = { value: new T.Vector2(1, 0) }
export const multisample = { value: false }
export const eyeSpace = { value: new T.Matrix3() }
export const visibility = { value: empty }

// The first model may need the atlas while the menu is still preparing it.
export const noiseTiles = buildNoise()
export function noiseTexture() {
  if (!atlas) while (!noiseTiles.next().done) {}
  return atlas
}
function* buildNoise() {
  let n = 512,
    b = new Uint8Array(n * n * 4),
    sum = new Float32Array(n * n),
    seed = 54321
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let k = 4; k <= 512; k *= 2) {
    if (k === 16 || k === 128 || k === 512) yield
    let a = new Float32Array(k * k),
      amp = 0.31 * Math.pow(4 / k, 0.48)
    for (let i = 0; i < a.length; i++) a[i] = random()
    for (let y = 0; y < n; y++) {
      let v = (y * k) / n,
        j = Math.floor(v)
      v -= j
      v = v * v * (3 - 2 * v)
      let t = j * k,
        u = ((j + 1) % k) * k
      for (let x = 0; x < n; x++) {
        let h = (x * k) / n,
          i = Math.floor(h)
        h -= i
        h = h * h * (3 - 2 * h)
        let e = (i + 1) % k
        sum[x + y * n] +=
          amp *
          ((1 - v) * (a[t + i] + h * (a[t + e] - a[t + i])) +
            v * (a[u + i] + h * (a[u + e] - a[u + i])))
      }
    }
  }
  yield
  // 3x3 periodic Sobel gradients for crisp, alias-free procedural normal relief.
  const hAt = (x, y) => sum[((x + n) % n) + ((y + n) % n) * n]
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const i = x + y * n
      const tl = hAt(x - 1, y - 1),
        tc = hAt(x, y - 1),
        tr = hAt(x + 1, y - 1)
      const ml = hAt(x - 1, y),
        mr = hAt(x + 1, y)
      const bl = hAt(x - 1, y + 1),
        bc = hAt(x, y + 1),
        br = hAt(x + 1, y + 1)
      const gx = tr + 2 * mr + br - (tl + 2 * ml + bl)
      const gy = bl + 2 * bc + br - (tl + 2 * tc + tr)
      b[i * 4] = Math.min(255, Math.max(0, (sum[i] - 0.42) * 380 + 110))
      b[i * 4 + 1] = random() * 255
      b[i * 4 + 2] = Math.min(255, Math.max(0, 128 - gx * 640))
      b[i * 4 + 3] = Math.min(255, Math.max(0, 128 - gy * 640))
    }
  }
  atlas = new T.DataTexture(b, n, n)
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping
  atlas.generateMipmaps = true
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.magFilter = T.LinearFilter
  atlas.needsUpdate = true
}

// Derive matching tangent-space Sobel normalMap + roughnessMap from any procedural
// surface canvas at startup (0 bytes on disk). Safe no-op under Node test stubs.
export function derivePBRMaps(
  canvas,
  { strength = 2.6, roughMin = 0.46, roughMax = 0.92, invertRough = true } = {},
) {
  const ctx = canvas?.getContext?.('2d')
  const w = canvas?.width | 0,
    h = canvas?.height | 0
  if (!ctx || !w || !h || typeof ctx.getImageData !== 'function') return null
  const img = ctx.getImageData(0, 0, w, h)
  const src = img?.data
  if (!(src instanceof Uint8ClampedArray || src instanceof Uint8Array) || src.length < w * h * 4) return null
  const len = w * h
  const luma = new Float32Array(len)
  for (let i = 0; i < len; i++) {
    const o = i * 4
    luma[i] = (0.299 * src[o] + 0.587 * src[o + 1] + 0.114 * src[o + 2]) / 255
  }
  const norm = new Uint8Array(len * 4)
  const rough = new Uint8Array(len * 4)
  const at = (x, y) => luma[((x + w) % w) + ((y + h) % h) * w]
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = at(x - 1, y - 1),
        tc = at(x, y - 1),
        tr = at(x + 1, y - 1)
      const ml = at(x - 1, y),
        mc = at(x, y),
        mr = at(x + 1, y)
      const bl = at(x - 1, y + 1),
        bc = at(x, y + 1),
        br = at(x + 1, y + 1)
      const gx = (tr + 2 * mr + br - (tl + 2 * ml + bl)) * strength
      const gy = (bl + 2 * bc + br - (tl + 2 * tc + tr)) * strength
      const inv = 1 / Math.hypot(gx, gy, 1)
      const o = (x + y * w) * 4
      norm[o] = Math.min(255, Math.max(0, Math.round((-gx * inv * 0.5 + 0.5) * 255)))
      norm[o + 1] = Math.min(255, Math.max(0, Math.round((gy * inv * 0.5 + 0.5) * 255)))
      norm[o + 2] = Math.min(255, Math.max(0, Math.round((inv * 0.5 + 0.5) * 255)))
      norm[o + 3] = 255
      // Crevices & high-gradient seams read rougher; smooth faces catch grazing speculars.
      const edge = Math.min(1, Math.hypot(gx, gy) * 0.55)
      const base = invertRough ? 1 - mc : mc
      const r = Math.min(1, Math.max(0, roughMin + (roughMax - roughMin) * Math.min(1, base * 0.72 + edge * 0.42)))
      const rv = Math.round(r * 255)
      rough[o] = rough[o + 1] = rough[o + 2] = rv
      rough[o + 3] = 255
    }
  }
  const normalMap = new T.DataTexture(norm, w, h)
  normalMap.wrapS = normalMap.wrapT = T.RepeatWrapping
  normalMap.anisotropy = 4
  normalMap.generateMipmaps = true
  normalMap.minFilter = T.LinearMipmapLinearFilter
  normalMap.magFilter = T.LinearFilter
  normalMap.needsUpdate = true
  const roughnessMap = new T.DataTexture(rough, w, h)
  roughnessMap.wrapS = roughnessMap.wrapT = T.RepeatWrapping
  roughnessMap.anisotropy = 4
  roughnessMap.generateMipmaps = true
  roughnessMap.minFilter = T.LinearMipmapLinearFilter
  roughnessMap.magFilter = T.LinearFilter
  roughnessMap.needsUpdate = true
  return { normalMap, roughnessMap }
}
// Use a narrow transition around each leaf silhouette only when the
// target stores multiple coverage samples. Keep single-sample cutouts opaque.
export function leafEdges(s) {
  s.uniforms.multisample = multisample
  // When a curved card turns edge on, a single pixel spans much of
  // the crown. Its last mip would draw as an isolated dotted line.
  s.fragmentShader =
    'uniform bool multisample;\n' +
    s.fragmentShader.replace(
      '#include <alphatest_fragment>',
      `
        vec2 span = fwidth(vMapUv);
        diffuseColor.a *= 1.-smoothstep(.13,.31,max(span.x,span.y));
        if(multisample){
          float aa = .002 + min(.32, .45 * fwidth(diffuseColor.a));
          diffuseColor.a = smoothstep(alphaTest-aa,alphaTest+aa,diffuseColor.a);
          if(diffuseColor.a<=.001)discard;
        }else{
          if(diffuseColor.a<alphaTest)discard;
          diffuseColor.a=1.;
        }
      `,
    )
}

export function finish(material, style, marks) {
  let actor = style == 'agent',
    held = style == 'hand',
    world = !actor && !held
  material.roughness = held ? 0.46 : 0.82
  material.metalness = held ? 0.36 : 0.04
  if (marks) material.addEventListener('dispose', () => marks.dispose())
  const pose = material.userData.pose
  if (pose) material.userData.protection = new T.Vector2()
  if (world) material.userData.landscape = true
  material.customProgramCacheKey = () =>
    (pose ? 'rig' + pose.length : marks ? style + '-floor' : style) +
    (material.userData.illumination ? '-lit' : '')
  material.onBeforeCompile = (s) => {
    s.uniforms.patina = { value: noiseTexture() }
    if (!world) {
      s.uniforms.needlework = { value: patches() }
      s.uniforms.crestInk = { value: material.userData.thread ?? cuffs }
    }
    if (!held) s.uniforms.bounce = visibility
    s.uniforms.giVolume = radianceVolume
    if (marks) s.uniforms.markings = { value: marks }
    if (held) {
      s.uniforms.roomLight = lightProbe
      s.uniforms.damp = damp
      s.uniforms.canopy = canopy
      s.uniforms.cameraToLight = cameraToLight
      s.uniforms.micro = { value: material.userData.micro || empty }
      s.uniforms.eyeSpace = eyeSpace
      s.uniforms.reach = reach
      s.uniforms.dial = dial
      s.uniforms.playerWorldPos = playerWorldPos
    }
    s.vertexShader =
      (held ? 'attribute float armIndex;uniform vec3 reach;varying float surfaceTag;\n' : '') +
      (world ? 'attribute vec4 margin;attribute float crevice;varying vec4 faceEdges;varying float vCrevice;\n' : '') +
      'varying vec3 probe;varying vec3 rawPoint; varying vec3 faceN; varying vec2 localUV;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 ${world ? 'faceEdges=margin;vCrevice=crevice;' : ''}
 ${
   held
     ? `
    surfaceTag=armIndex;
    float swing=step(1.5,armIndex)*smoothstep(-.455,-.212,position.x);
    transformed+=reach*swing;
 `
     : ''
 }
 rawPoint=position; faceN=normal;localUV=uv;
 probe=(modelMatrix*vec4(transformed+objectNormal*.28,1.)).xyz;
 `,
      )
    if (pose) {
      // These joints are rigid. Fetch one local transform per vertex.
      s.uniforms.joints = { value: pose }
      s.uniforms.protection = { value: material.userData.protection }
      s.vertexShader =
        `attribute float joint;uniform mat4 joints[${pose.length}];varying float shieldY;\n` +
        s.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            'mat4 bone=joints[int(joint)];vec3 objectNormal=mat3(bone)*normal;',
          )
          .replace(
            '#include <begin_vertex>',
            'vec3 transformed=(bone*vec4(position,1.)).xyz; shieldY=transformed.y;',
          )
      // Opaque screen-door fade. Keep the depth, color and wet reflection
      // passes in agreement without switching to a transparent shader.
      s.fragmentShader = s.fragmentShader.replace(
        '#include <alphatest_fragment>',
        `
        if(opacity<1. && opacity<fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;
      `,
      )
    }
    s.fragmentShader =
      (pose ? 'varying float shieldY;uniform vec2 protection;\n' : '') +
      (world ? '' : 'uniform sampler2D needlework;uniform vec4 crestInk;\n') +
      (marks ? 'uniform sampler2D markings;\n' : '') +
      (held
        ? 'varying float surfaceTag;uniform vec2 dial;uniform float damp;uniform highp sampler2DShadow canopy;uniform mat4 cameraToLight;uniform vec3 playerWorldPos;\n'
        : '') +
      (world ? 'varying vec4 faceEdges;varying float vCrevice;\n' : 'uniform mat3 normalMatrix;\n') +
      'uniform highp sampler3D bounce;uniform highp sampler3D giVolume;uniform highp sampler3D micro;uniform samplerCube roomLight;uniform mat3 eyeSpace;uniform sampler2D patina;varying vec3 probe;varying vec3 rawPoint;varying vec3 faceN;varying vec2 localUV;\n' +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
 #include <color_fragment>
 vec3 pp=rawPoint;
 vec3 an=abs(faceN);
 vec2 panelUV=an.y>.65?pp.xz:an.x>.65?pp.zy:pp.xy;
 ` +
            (world
              ? `
 vec4 grain=texture2D(patina,panelUV*.41);
 vec4 coarse=texture2D(patina,panelUV*.094);
 vec4 grime=texture2D(patina,panelUV*vec2(.65,.053));
 float speck=grain.g;
 float vertical=1.-min(1.,an.y);
 float lower=1.-smoothstep(.0,1.7,pp.y);
 float stain=smoothstep(.54,.94,grime.r+.12*grain.r)*vertical;
 float dirt=smoothstep(.62,.94,grain.r*.6+coarse.r*.68+speck*.12);
 float chipping=smoothstep(.81,.98,speck+.22*grain.r)*smoothstep(.64,.96,grain.r+grime.r*.26);
 float tone=.74+grain.r*.23+coarse.r*.38+(speck-.5)*mix(.32,.13,an.y);
 tone*=1.-.31*stain-.31*lower*vertical-.13*dirt;
 vec3 paint=diffuseColor.rgb*tone;
 paint=mix(paint,vec3(.114,.063,.031),.46*chipping);
 if(pp.y<.002&&an.y>.8){
 vec4 fine=texture2D(patina,panelUV*.91);
 ${
   marks
     ? `
 vec4 layer=texture2D(markings,vec2(.5+pp.x/44.,.5-pp.z/58.));
 float coat=smoothstep(.36,.61,layer.a);
 float scratch=smoothstep(.63,.86,.72*fine.r+.22*fine.g+.26*grain.r);
 float opacity=mix(layer.a,1.-.75*scratch,coat);
 paint=mix(paint,layer.rgb*(.65+.52*grain.r+.28*fine.g),opacity);
 `
     : ''
 }
 paint*=.725+coarse.r*.64+fine.g*.19;
 ${
   style === 'sand'
     ? `
 // Wind blows fine sand over the joints in the paving.
 float drift=smoothstep(.591,.853,coarse.r+.18*grain.r+.12*fine.r);
 float ripple=sin(pp.x*9.+pp.z*22.+coarse.r*8.+grain.r*3.);
 paint=mix(paint,vec3(.825,.568,.317)*(.62+grain.r*.66+fine.g*.29+.024*ripple),drift);
 `
     : style === 'annex'
       ? `
 float outside=step(10.26,max(abs(pp.x),abs(pp.z)));
 float fuzz=texture2D(patina,panelUV*6.431).g;
 // Soft pile outside, pale chips of aggregate inside the bronze rim.
 paint*=.836+.36*fuzz;
 paint+=mix(vec3(.18,.161,.142),vec3(.012,.039,.044),outside)*smoothstep(.751,.862,fuzz);
 `
       : `
 float seam=min(abs(fract(pp.x/5.)-.5),abs(fract(pp.z/5.)-.5));
 float fw=fwidth(seam);
 paint*=.57+.43*smoothstep(.0001,.0018+fw,seam);
 paint=mix(paint,vec3(.067,.059,.051),smoothstep(.57,.81,coarse.r+grain.r*.24)*.72);
 `
 }
 }
 // Worn rims follow geometry, not texture repeats. Rust accumulates by the
 // bottom edge and abrasion is strongest on the exposed top lip of a step.
 float rim=min(min(faceEdges.x,faceEdges.y),min(faceEdges.z,faceEdges.w));
 float patchiness=grain.r*.86+coarse.r*.26+speck*.24;
 float width=.006+.051*smoothstep(.49,.97,patchiness);
 float pixel=min(.068,fwidth(rim));
 float chipped=(1.-smoothstep(width,width*1.52+pixel,rim))*smoothstep(.56,.9,patchiness);
 float ridge=(1.-smoothstep(.002,.008+pixel,rim))*(1.-smoothstep(.011,.088,pixel));
 float sediment=(1.-smoothstep(.0,.18+stain*.45,faceEdges.z))*vertical;
 float worn=1.-smoothstep(.035,.16,min(min(faceEdges.x+faceEdges.y,faceEdges.z+faceEdges.w),1.));
 float paintMask=smoothstep(.019,.22,paint.r-paint.b);
 float wear=chipped*mix(.54,.24,worn);
 vec3 undercoat=mix(vec3(.42,.36,.29),vec3(.102,.063,.038),paintMask);
 paint=mix(paint,undercoat,wear);
 paint+=vec3(.129,.118,.093)*ridge*(.18+patchiness)*(1.-worn*.63);
 paint*=1.-sediment*(.15+.48*stain);
 paint*=1.-smoothstep(.63,.89,grime.r+.16*grain.r)*vertical*.28;
 // Seamless triplanar macro-variation breaks up large flat concrete, stone & marble spans.
 vec3 triW=pow(max(an,vec3(.001)),vec3(4.));
 triW/=triW.x+triW.y+triW.z;
 float macroVal=texture2D(patina,pp.zy*.058).r*triW.x+texture2D(patina,pp.xz*.058).r*triW.y+texture2D(patina,pp.xy*.058).r*triW.z;
 paint*=.905+.195*macroVal;
 // Capillary moisture darkening & mineral grime hugging floor joints (y ~= 0) and baked crevices.
 float dampEdge=pp.y+(coarse.r-.5)*.26+(grain.r-.5)*.11;
 float floorWet=(1.-smoothstep(-.04,${style === 'wet' || style === 'rosewater' ? '.62' : style === 'grove' ? '.48' : '.36'},dampEdge))*vertical;
 float bakedAO=clamp(vCrevice,0.,1.);
 float cavity=clamp(bakedAO*.88+sediment*.32,0.,1.);
 paint*=1.-floorWet*${style === 'wet' || style === 'rosewater' ? '.32' : '.22'};
 paint=mix(paint,paint*vec3(.56,.54,.49),cavity*.42);
 ${style === 'annex' ? 'if(pp.y>.002)paint=mix(diffuseColor.rgb,paint,.341);' : ''}
 diffuseColor.rgb=paint;
 `
              : actor
                ? `
 vec2 fabricUV=vec2(pp.x+pp.z*.62,pp.y+.31*pp.z);
 vec4 grain=texture2D(patina,fabricUV*2.1);
 float cloth=step(.04,max(diffuseColor.r,diffuseColor.b))*(1.-step(.62,max(diffuseColor.r,diffuseColor.b)));
 float value=grain.r+.11*texture2D(patina,fabricUV*6.).r;
 float camoMask=step(.39,value)*.36+step(.56,value)*.28+step(.68,value)*.29;
 diffuseColor.rgb*=mix(.78+grain.g*.31,.56+camoMask*.89+(grain.g-.5)*.47,cloth);
 diffuseColor.rgb*=.67+.33*smoothstep(-.7,.44,faceN.y);
 float fibre=sin(fabricUV.x*1330.)*sin(fabricUV.y*1120.)*(1.-smoothstep(.001,.003,length(fwidth(fabricUV))));
 diffuseColor.rgb*=1.+(.15*fibre+.12*(grain.g-.5))*cloth;
 diffuseColor.rgb*=.89+.15*smoothstep(1.,1.71,pp.y);

 `
                : `
 vec2 p=vec2(pp.x+.71*pp.z,pp.y-.31*pp.z);
 vec4 grain=texture2D(patina,p*4.);
 vec4 pat=texture2D(patina,p*vec2(1.8,16.));
 float grit=grain.g-.5;
 float scuff=smoothstep(.63,.9,grain.r+pat.r*.25)*smoothstep(.67,.97,pat.g+grain.r*.21);
 float edge=1.-max(0.,dot(normalize(vViewPosition),normalize(vNormal)));
 float cloth=step(.5,surfaceTag);
 float weave=sin(940.*p.x)*sin(1250.*p.y)*(1.-smoothstep(.0014,.0037,length(fwidth(p))));
 float stitching=smoothstep(.55,.87,sin(800.*p.x))*(1.-smoothstep(.0004,.002,abs(pp.y+.085+.53*(pp.x+.173))));
 diffuseColor.rgb+=vec3(.12,.089,.055)*stitching*cloth;
 float fabric=.68+smoothstep(.36,.41,grain.r)*.4+smoothstep(.59,.64,grain.r)*.32;
 diffuseColor.rgb*=.92+grit*.42+.26*pat.r;
 vec2 weaveUV=vec2(241.*p.x+107.*p.y,188.*p.y-69.*p.x);
 vec2 warp=fract(weaveUV);
 float yarn=smoothstep(.12,.44,abs(warp.x-.5))*smoothstep(.09,.38,abs(warp.y-.5));
 float ridgeThread=.5+.5*sin(weaveUV.y*3.14+sin(weaveUV.x*3.14));
 float thread=mix(.86+.36*ridgeThread-.52*yarn,1.,smoothstep(.32,1.,length(fwidth(weaveUV))));
 float suede=smoothstep(.31,.63,pat.r+grain.g*.16);
 vec3 knit=vec3(.081,.071,.046)*(.43+.74*grain.r)*thread*fabric;
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*1.46,knit,.19+.6*suede)*(.88+.17*weave+.14*grain.g),cloth);
 // A pattern of cuts, polished borders and tiny enamel identification marks.
 vec2 sideUV=vec2(pp.z,pp.y);
 float label=step(.067,abs(pp.x))*step(abs(sideUV.x+.084),.022)*step(abs(pp.y-.157),.006);
 float dash=step(.41,fract((pp.z+.102)*428.));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.53,.52,.4),label*dash*(.63+.32*grain.r));
 float enamel=step(.07,abs(pp.x))*step(.041,-pp.z)*step(-pp.z,.044)*step(abs(pp.y-.129),.004);
 diffuseColor.rgb+=vec3(.82,.27,.051)*enamel;

 float bevel=smoothstep(.008,.29,1.-max(max(an.x,an.y),an.z));
 vec3 viewRay=normalize(vViewPosition);
 vec3 brushed=reflect(-viewRay,normalize(vNormal));
 float glint=pow(max(0.,dot(brushed,normalize(vec3(-.34,.98,.36)))),8.);
 diffuseColor.rgb+=vec3(.065,.083,.116)*glint*(1.-cloth);
 float bias=smoothstep(.52,.76,grain.r+pat.r*.21);
 diffuseColor.rgb*=mix(vec3(.78,.89,1.),vec3(1.34,1.11,.92),bias);
 vec4 wear=texture2D(patina,p*vec2(1.7,33.));
 vec4 freckles=texture2D(patina,p*vec2(18.,16.));
 float chips=smoothstep(.54,.73,pat.r+.29*wear.r+.23*freckles.g);
 float cut=smoothstep(.75,.84,wear.r+grain.g*.32);
 diffuseColor.rgb*=.63+.67*texture2D(patina,p*6.4).r+.46*(grain.g-.5);
 diffuseColor.rgb+=vec3(.26,.249,.226)*(scuff*(.34+.56*edge)+(.037*cut+.53*bevel*chips+.073*chips)*(1.-cloth));
 diffuseColor.rgb+=vec3(.017,.019,.02)*pow(abs(sin(1060.*p.y)),12.)*(1.-cloth)*(1.-smoothstep(.0005,.0021,fwidth(p.y)));
 diffuseColor.rgb*=.7+.34*smoothstep(-.085,.12,pp.y);
 `) +
            (world
              ? ''
              : `
 // Only the two cloth appliqués have UVs in the third column.
 if(localUV.x>1.99&&localUV.x<3.01){
   vec2 part=localUV-vec2(2.,0.);
   vec2 stitch=texture2D(needlework,vec2((part.x+crestInk.w)/${emblems.length}.,part.y)).rg;
   float rows=sin(part.y*345.+part.x*31.)*(1.-smoothstep(.003,.019,length(fwidth(part))));
   diffuseColor.rgb=(vec3(.018,.024,.032)+crestInk.rgb*stitch.r*1.3+vec3(.137,.117,.102)*stitch.g)*(.92+.14*rows+.19*(grain.g-.5));
 }
 `),
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
 #include <normal_fragment_maps>
 // Match the dual-scale Sobel grain to the surface even when the camera pans past it.
 vec2 slope=grain.ba-.5;
 ${
   world
     ? `vec4 microPat=texture2D(patina,panelUV*1.63);
 vec2 microSlope=microPat.ba-.5;
 vec2 totalSlope=slope*.88+microSlope*.52;
 vec3 detail=an.y>.65?vec3(totalSlope.x,0.,totalSlope.y):an.x>.65?vec3(0.,totalSlope.yx):vec3(totalSlope,0.);
 normal=normalize(normal+mat3(viewMatrix)*detail*${style === 'annex' ? '.16' : '.38'});
 // Material-aware roughness & metallic micro-detail: gilded trims gleam, damp bases & wet tiles shine.
 float warmMetal=smoothstep(.16,.38,diffuseColor.r-diffuseColor.b)*smoothstep(.26,.62,diffuseColor.r)*step(.01,pp.y);
 float coolMetal=smoothstep(.04,.14,diffuseColor.b-diffuseColor.r)*smoothstep(.12,.38,diffuseColor.b)*(1.-smoothstep(.55,.8,diffuseColor.r));
 metalnessFactor=clamp(metalnessFactor+warmMetal*${style === 'rosewater' ? '.62' : '.36'}+coolMetal*.22,0.,.82);
 float roughShift=(grain.r-.5)*.38+(microPat.g-.5)*.16+cavity*.16;
 roughnessFactor=clamp(roughnessFactor+roughShift-warmMetal*.34-floorWet*.28,.16,.98);
 ${
   style === 'rosewater'
     ? 'float wetDeck=step(pp.y,.02)*an.y*(1.-smoothstep(4.6,9.8,max(abs(pp.x),abs(pp.z)-5.5)));roughnessFactor=mix(roughnessFactor,.18+.16*grain.r,wetDeck*.82);'
     : style === 'wet'
       ? 'float rainFilm=smoothstep(.32,.78,coarse.r+.25*grain.r)*(an.y*.78+.22*vertical);roughnessFactor=mix(roughnessFactor,.16+.18*microPat.r,rainFilm*.68);'
       : ''
 }`
     : `vec3 detail=vec3(slope,dot(slope,${held ? 'vec2(.71,-.31)' : 'vec2(.62,.31)'}));
 normal=normalize(normal+normalize(normalMatrix*detail+vec3(.00001))*length(slope)*${held ? '.21' : '.175'});
 ${held ? 'metalnessFactor*=1.-cloth;roughnessFactor=mix(roughnessFactor,.89,cloth);' : ''}
 roughnessFactor=clamp(roughnessFactor+(grain.r-.5)*${held ? '.82' : '.32'},.18,.99);`
 }
 ${
   held
     ? `
 // Shallow beads sit in object space. They retain their shape through
 // motion, and soften into a thin wet film below a pixel.
 float bead=0.;
 if(damp>0.){
   vec2 grid=panelUV*127.;
   vec4 seed=textureLod(patina,(floor(grid)+.5)/512.,0.);
   vec2 q=fract(grid)-.5-(seed.ba-.5)*.58;
   float rad=.08+.23*seed.g;
   float r=length(q);
   float footprint=length(fwidth(grid));
   float pixel=min(.3,footprint*.39);
   float wet=damp*(1.-.85*cloth)*(.5+.5*smoothstep(-.54,.19,faceN.y));
   bead=(1.-smoothstep(rad-pixel,rad+pixel+.001,r))*smoothstep(.43,.68,seed.g)*wet*(1.-smoothstep(.44,1.38,footprint));
   vec3 drop=an.y>.65?vec3(q.x,0.,q.y):an.x>.65?vec3(0.,q.yx):vec3(q,0.);
   normal=normalize(normal+normalMatrix*drop*bead*3.4);
   roughnessFactor=mix(roughnessFactor,.125,min(1.,.23*wet+.86*bead));
   diffuseColor.rgb*=1.-.19*wet-.27*bead;
 }`
     : ''
 }
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 ${
   style === 'sand'
     ? `
 // Reflected desert light. Keep the street shaded beneath the aqueduct.
 float vault=1.-smoothstep(1.26,3.1,abs(pp.z+1.25));
 float shade=vault*(1.-smoothstep(3.6,4.1,pp.y));
 outgoingLight*=mix(vec3(1.),vec3(.62,.76,.89),shade);
 outgoingLight+=diffuseColor.rgb*vec3(.17,.102,.052)*vertical*(.42+lower);
 outgoingLight+=vec3(.038,.02,.009)*lower*stain;
 `
     : style === 'annex'
       ? `
 // The blue light along the glazing falls off across the carpet.
 // Warm practicals are recessed in the ceiling and below the gallery.
 vec2 room=abs(pp.xz);
 float nearest=max(room.x,room.y);
 float perimeter=smoothstep(11.58,20.521,room.x);
 float gallery=1.-smoothstep(1.66,2.25,abs(nearest-8.36));
 float lampLow=1.-smoothstep(3.06,3.34,pp.y);
 vec2 coffer=abs(mod(pp.xz+vec2(0.,3.12),vec2(6.572,6.245))-vec2(3.286,3.122));
 float spot=exp(-.122*dot(coffer,coffer));
 float overhead=spot*smoothstep(5.,10.,nearest)*(1.-gallery*lampLow);
 float arch=exp(-.018*dot(pp.xz,pp.xz));
 vec3 amber=vec3(1.,.567,.227);
 vec3 blue=vec3(.263,.581,1.);
 float halo=exp(-.244*dot(vec2(nearest-8.35,pp.y-8.72),vec2(nearest-8.35,pp.y-8.72)));
 vec3 reflectedGlow=blue*perimeter*.92+amber*(1.15*overhead+1.04*gallery*lampLow+.518*arch+1.383*halo);
 float desk=1.-smoothstep(1.87,2.11,nearest);
 float cases=desk*smoothstep(.474,.747,pp.y)*(1.-smoothstep(1.979,2.203,pp.y));
 float litWall=abs(room.y-27.22);
 float accent=exp(-.236*litWall*litWall);
 reflectedGlow+=vec3(1.,.811,.484)*(1.245*cases+.266*accent);
 outgoingLight+=reflectedGlow*(.017+.915*diffuseColor.rgb);
 `
       : style === 'orchard'
         ? `
 // Cool shade under steel roofs and the amber bounce off lamp strips.
 vec2 carriage=vec2(abs(abs(pp.x)-12.),abs(pp.z));
 float low=1.-smoothstep(3.61,3.754,pp.y);
 float under=low*(1.-smoothstep(1.91,2.372,carriage.x))*(1.-smoothstep(7.34,7.75,carriage.y));
 float center=exp(-.032*dot(pp.xz,pp.xz));
 outgoingLight*=mix(vec3(1.),vec3(.73,.787,.85),under);
 outgoingLight+=vec3(.085,.163,.057)*diffuseColor.rgb*center;
 vec3 d=vec3(carriage.x,min(carriage.y,abs(carriage.y-6.72)),pp.y-3.621);
 vec3 doorway=vec3(abs(pp.x)-16.018,min(abs(pp.z+4.899*sign(pp.x)),abs(pp.z-5.77*sign(pp.x))),pp.y-2.84);
 float lamps=1.278*under*exp(-.246*dot(d,d))+low*exp(-.283*dot(doorway,doorway));
 outgoingLight+=vec3(1.,.618,.257)*lamps*(.014+.71*diffuseColor.rgb);
 `
       : style === 'caldera'
         ? `
 // The turbine's two ice-blue rails shine down onto the service deck.
 // Under the span the warm end lights pick out the two exits.
 vec2 q=abs(pp.xz);
 float span=(1.-smoothstep(2.2,2.73,q.y))*(1.-smoothstep(7.2,8.1,q.x));
 float decks=(1.-smoothstep(3.15,3.74,abs(q.x-11.)))*(1.-smoothstep(9.71,10.24,q.y));
 float low=1.-smoothstep(2.98,3.52,pp.y);
 vec3 base=vec3(1.171,.44,.065);
 vec3 cool=vec3(.063,.756,1.412);
 outgoingLight*=mix(vec3(1.),vec3(.51,.663,.787),low*max(span,decks));
 vec3 lightbox=vec3(q,pp.y)-vec3(0.,1.885,2.89);
 outgoingLight+=diffuseColor.rgb*(base*.74+cool*(1.-smoothstep(.0,2.5,q.x)))*span*low*exp(-.22*dot(lightbox.yz,lightbox.yz));
 vec3 upper=vec3(max(q.x-2.89,0.),q.y-1.38,pp.y-6.66);
 vec3 aisle=vec3(q.x-11.,min(abs(q.y-2.),abs(q.y-7.)),pp.y-3.21);
 outgoingLight+=diffuseColor.rgb*cool*(.83*exp(-.157*dot(upper,upper))+low*exp(-.163*dot(aisle,aisle)));
 `
       : style === 'vesper'
         ? `
 // The two enameled lanterns cast different colors across the same
 // mirrored plan. Fold both bookcases into one pair of warm wall lights.
 vec3 d=vec3(pp.xz*sign(pp.z),pp.y);
 vec3 blueLamp=d-vec3(4.46,4.2,2.66);
 vec3 stacks=d-vec3(-2.,14.15,2.08);
 stacks.x=abs(stacks.x)-2.91;
 vec3 roof=d-vec3(10.62,9.23,2.87);
 vec3 gate=d-vec3(0.,27.2,2.25);
 gate.x=abs(gate.x)-3.03;
 vec3 warm=vec3(1.,.41,.117);
 vec3 lamps=(pp.z<0.?vec3(.063,.51,1.):warm)*(2.2*exp(-.16*dot(blueLamp,blueLamp)));
 lamps+=warm*(2.8*exp(-.28*dot(stacks,stacks))+1.56*exp(-.091*dot(roof,roof))+2.4*exp(-.2*dot(gate,gate)));
 float hearth=exp(-.032*dot(pp.xz,pp.xz));
 outgoingLight+=lamps*(.046+.93*diffuseColor.rgb);
 outgoingLight+=warm*hearth*(.049+diffuseColor.rgb*.48);
 outgoingLight*=mix(vec3(.875,.861,1.),vec3(1.),smoothstep(.2,5.,pp.y));
 `
       : style === 'wet'
         ? `
 vec2 cell=vec2(abs(pp.x)-4.68,min(abs(abs(pp.z)-6.),abs(abs(pp.z)-21.)));
 float pool=exp(-.111*dot(cell,cell))*clamp(1.25-.154*pp.y,.0,1.);
 vec2 edge=max(vec2(0.),abs(pp.xz)-vec2(5.92,2.19));
 float station=exp(-.26*dot(edge,edge))*exp(-.048*pow(abs(4.-pp.y),2.));
 outgoingLight+=diffuseColor.rgb*(vec3(2.63,1.24,.32)*pool+vec3(.18,1.4,1.71)*station);
 outgoingLight+=vec3(.125,.059,.021)*pool+vec3(.004,.085,.106)*station;
 `
     : style === 'grove'
       ? `
 float woodMask=step(diffuseColor.g*1.23,diffuseColor.r)*step(diffuseColor.b*1.19,diffuseColor.g);
 vec4 fibre=texture2D(patina,vec2(pp.x*.32+pp.y*1.12,pp.y*4.8+pp.z*2.71)+.13*grain.r);
 outgoingLight*=mix(1.,.35+fibre.r*1.05+fibre.g*.32,woodMask);
 vec2 shadeUV=(pp.xz+pp.y*vec2(1.385,-.808))*.065;
 float speckle=texture2D(patina,shadeUV).r+.43*texture2D(patina,shadeUV*3.76).r;
 float sunny=smoothstep(.58,.72,speckle);
 outgoingLight*=mix(vec3(.43,.56,.73),vec3(1.32,1.19,1.06),sunny);
 float broken=texture2D(patina,shadeUV*6.84).r;
 float pockets=smoothstep(.73,.81,broken+.26*speckle);
 outgoingLight+=diffuseColor.rgb*vec3(.82,.52,.23)*pockets*sunny;
 outgoingLight+=vec3(.026,.016,.008)*smoothstep(5.,32.,length(pp-cameraPosition))*sunny;
 `
       : style === 'port'
         ? `
 // Sheltered arcade, soot under sills and repaired plaster near the water.
 vec3 weathering=texture2D(patina,panelUV*.22).rgb;
 float grout=abs(fract(panelUV.y*2.6+.036*weathering.r)-.5);
 float plaster=1.-smoothstep(.013,.021+fwidth(grout),grout);
 float outer=smoothstep(34.,52.,abs(pp.z));
 outgoingLight*=1.-.073*plaster*vertical;
 outgoingLight*=1.-.38*outer;
 outgoingLight*=1.-.25*(1.-smoothstep(.7,2.51,pp.y))*(.52+grime.r)*vertical;
 outgoingLight+=vec3(.064,.043,.024)*vertical*stain*lower;
 `
         : style === 'hall'
           ? `
 // Diffuse secondary light under the lanterns and bands through the clerestory.
 vec3 pos=rawPoint;
 vec2 cell=vec2(abs(pos.x)-12.,mod(pos.z+6.,12.)-6.);
 float pool=exp(-.085*dot(cell,cell))*clamp(1.33-.12*pos.y,.0,1.);
 vec2 projection=vec2(pos.x-(10.8-pos.y)*.757,pos.z-(10.8-pos.y)*.459);
 float bay=abs(mod(projection.y+3.,6.)-3.);
 float window=(1.-smoothstep(5.04,5.46,abs(projection.x)))*smoothstep(.26,.48,bay);
 float pane=abs(mod(projection.x+1.375,2.75)-1.375);
 float shade=smoothstep(.044,.17,pane);
 float shaft=window*shade*smoothstep(.11,.24,abs(mod(projection.y+1.5,3.)-1.5));
 outgoingLight+=diffuseColor.rgb*(vec3(.89,.534,.199)*pool+vec3(1.09,.983,.66)*shaft);
 // Integrate the length of the eye ray inside three diagonal columns of light.
 // In roof space the shafts form strips. Stop at this fragment, not the far wall.
 vec2 eyeUV=cameraPosition.xz-(10.8-cameraPosition.y)*vec2(.757,.459);
 vec2 segment=projection-eyeUV;

 float lengthRay=length(cameraPosition-pos);
 float scatter=0.;
 for(int i=0;i<3;i++){
    vec2 center=vec2(-3.96+float(i)*2.73,0.);
    center.y=mod(float(i)*3.,6.)-1.5;
    float dist=eyeUV.x-center.x;

    float span=segment.x;
    float denom=abs(span)>.0001?span:.0001;
    float t0=clamp((-1.075-dist)/denom,0.,1.);
    float t1=clamp((1.075-dist)/denom,0.,1.);
    float extent=abs(span)<.0001?1.-step(1.075,abs(dist)):abs(t1-t0);
    vec2 mid=eyeUV+segment*.5*(t0+t1);
    float bayDistance=abs(mod(mid.y-center.y+3.,6.)-3.);
    float visibility=mix(1.-smoothstep(.78,1.66,bayDistance),.52,smoothstep(.0,4.,extent*abs(segment.y)));
    scatter+=min(6.,lengthRay*extent)*visibility;
 }
 outgoingLight+=vec3(.011,.0099,.0075)*scatter;

 `
           : ''
 }
 ${
   held
     ? `
 // Sample colored multi-bounce GI volume at the player's world position along eye-space normal.
 vec3 heldWorldN=normalize(eyeSpace*normal);
 vec3 heldProbe=(playerWorldPos+heldWorldN*.45).xzy/vec3(48.,64.,12.)+vec3(.5,.5,0.);
 float heldValid=1.-smoothstep(.45,.5,max(abs(heldProbe.x-.5),abs(heldProbe.y-.5)));
 vec3 heldGI=texture(giVolume,clamp(heldProbe,vec3(.01),vec3(.99))).rgb;
 heldGI=heldGI*heldGI*2.4*heldValid;
 outgoingLight+=diffuseColor.rgb*heldGI*.34+heldGI*vec3(.06,.07,.08)*(1.-cloth*.7)*(.4+.6*edge);
 `
     : `
 // Two-channel visibility volume + 3D RGBA8 colored multi-bounce radiance volume.
 vec3 qProbe=probe.xzy/vec3(48.,64.,12.)+vec3(.5,.5,0.);
 vec2 ao=texture(bounce,qProbe).rg;
 float valid=1.-smoothstep(.462,.5,max(abs(qProbe.x-.5),abs(qProbe.y-.5)));
 float ambient=min(.82,ao.r*1.46+ao.g*.325)*valid;
 outgoingLight*=1.-ambient*vec3(.97,.88,.73);
 ${world ? 'outgoingLight*=1.-bakedAO*.34;' : ''}
 vec3 giProbe=(probe+normalize(faceN)*.52).xzy/vec3(48.,64.,12.)+vec3(.5,.5,0.);
 vec4 giRaw=texture(giVolume,clamp(giProbe,vec3(.01),vec3(.99)));
 vec3 giColor=giRaw.rgb*giRaw.rgb*2.4;
 float giMask=valid*(1.-ambient*.42)${world ? '*(1.-bakedAO*.38)' : ''};
 outgoingLight+=diffuseColor.rgb*giColor*${style === 'rosewater' ? '.56' : style === 'wet' ? '.52' : style === 'grove' ? '.44' : '.42'}*giMask;
 outgoingLight+=diffuseColor.rgb*vec3(.052,.038,.021)*ao.g;
 `
 }
 ${
   held
     ? `
 // Local irradiance and room reflections on the first-person materials.
 vec3 envRay=eyeSpace*reflect(-normalize(vViewPosition),normal);
 vec3 coated=textureLod(roomLight,envRay,1.2+3.*roughnessFactor).rgb;
 vec3 ambientLight=textureLod(roomLight,eyeSpace*normal,5.).rgb;
 float specWeight=.022+.081*edge*edge;
 outgoingLight=outgoingLight*mix(vec3(.77),vec3(.95),min(ambientLight*1.6,1.))
              +coated*(specWeight+bead*.41)*(1.-cloth*.88)*(.67+.72*chips)
              +ambientLight*diffuseColor.rgb*.29;
 `
     : ''
 }
 float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 float grazing=pow(1.-facing,3.);
 outgoingLight+=grazing*vec3(.19,.23,.26)*${held ? '.29' : actor ? '.31' : '.055'};
 ${
   pose
     ? `
 // One line of light travels up the posed body. Keep the actual surface
 // depth, silhouette and shadows even through glass or in reflections.
 if(protection.x>0.){
   float width=max(.014,fwidth(shieldY));
   float band=1.-smoothstep(.012,.107+width,abs(shieldY-protection.y));
   float rim=(1.-facing)*(1.-facing);
   vec3 light=vec3(.058,.62,.98)*(.19+1.25*rim)+vec3(.37,.79,1.08)*band*band;
   outgoingLight=mix(outgoingLight,outgoingLight*vec3(.57,.91,1.)+light,protection.x);
 }
 `
     : ''
 }
 ${held ? 'outgoingLight+=vec3(.17,.196,.219)*pow(max(dot(normal,normalize(vec3(-.4,.7,.6))),0.),7.)*.27;outgoingLight+=vec3(.12,.135,.14)*bevel*chips*(1.-cloth)*(.21+.66*grazing);' : ''}
 ${
   held
     ? `
 // Positions stay in the original grid. Mip 0 now holds the first 2×2×2 average.
 vec3 vol=pp*200.+vec3(65.,44.,136.);
 vec3 dims=vec3(96.,96.,192.);
 vec3 border=min(vol,dims-vol);
 float inside=smoothstep(.1,6.,min(border.x,min(border.y,border.z)));
 vec3 localN=normalize(faceN);
 vec3 side=normalize(cross(localN,abs(localN.y)<.9?vec3(0.,1.,0.):vec3(1.,0.,0.)));
 vec3 along=cross(localN,side);
 vec3 front=vol+localN*2.4;
 float shade=textureLod(micro,(front+side*2.5)/dims,0.).r+
             textureLod(micro,(front-side*2.5)/dims,0.).r+
             textureLod(micro,(front+along*2.5)/dims,0.).r+
             textureLod(micro,(front-along*2.5)/dims,0.).r;
 shade+=1.8*textureLod(micro,(vol+localN*4.2)/dims,1.).r;
 shade+=2.4*textureLod(micro,(vol+localN*8.)/dims,2.).r;
 outgoingLight*=mix(1.,.28+.72*exp(-shade*.91),inside);
 outgoingLight*=mix(vec3(1.),vec3(.92,.857,.75)*(.84+.32*thread+.21*(grain.g-.5)),cloth);
 // Negative tags are luminous enamel. Zero and the two positive
 // sleeve indices still follow the same material path.
 if(surfaceTag<0.){
   float lit=step(-surfaceTag-1.,dial.x);
   outgoingLight=mix(outgoingLight*.12,outgoingLight*.57+diffuseColor.rgb*(.96+.94*dial.y),lit);
 }

 `
     : ''
 }
 #include <opaque_fragment>
 `,
        )
    if (held) {
      // The close camera has its own projection. Use the actual eye-space
      // position, so a skylight bar can cross the glove a finger at a time.
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_fragment_end>',
        `
        #include <lights_fragment_end>
        int size = textureSize(canopy,0).x;
        if (size>1){
          vec3 q=(cameraToLight*vec4(-vViewPosition,1.)).xyz;
          q.z-=.00035;
          vec3 d=vec3(.84,.39,0.)/float(size);
          vec3 e=vec3(-d.y,d.x,0.);
          float sun=.25*(texture(canopy,q+d)+texture(canopy,q-d)+texture(canopy,q+e)+texture(canopy,q-e));
          reflectedLight.directDiffuse*=mix(vec3(.19,.26,.36),vec3(1.),sun);
          reflectedLight.directSpecular*=.08+.92*sun;
        }
      `,
      )
    }
    if (world) {
      receive(s)
      material.userData.illumination?.(s)
    }
  }
  return material
}
