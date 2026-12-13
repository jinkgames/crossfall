import * as T from 'three'
import { leafEdges, noiseTexture } from './finish.js'
export function seedGen(s) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
// Draw individual boughs, twigs and needles into crossed tree cards.
function pine(seed) {
  let rng = seedGen(seed),
    c = document.createElement('canvas')
  c.width = 384
  c.height = 768
  let a = c.getContext('2d')
  const branch = (x, y, u, v, w, color) => {
    a.strokeStyle = color
    a.lineWidth = w
    a.beginPath()
    a.moveTo(x, y)
    a.lineTo(u, v)
    a.stroke()
  }
  branch(192, 747, 192, 40, 7, '#45392f')
  for (let i = 0; i < 255; i++) {
    let t = rng(),
      y = 24 + 543 * t,
      x = 192,
      side = rng() < 0.5 ? -1 : 1
    let w = side * (0.35 + rng() * 0.64) * Math.pow(t, 0.71) * 180,
      dy = Math.abs(w) * (0.15 + rng() * 0.32) - 8
    let color = ['#25352c', '#35452e', '#344534', '#4d5d3b', '#657442'][Math.floor(rng() * 5)]
    branch(x, y, x + w, y + dy, 2, '#2c3428')
    for (let j = 0; j < 24; j++) {
      let t = rng(),
        u = x + t * w,
        v = y + dy * t,
        l = 5 + rng() * 25
      branch(u, v, u + side * l * 0.5, v + l * (rng() - 0.6), 3, color)
      for (let k = 0; k < 4; k++) {
        let px = u + rng() * l * side * 0.48,
          py = v + (rng() - 0.5) * l * 0.53
        branch(
          px,
          py,
          px + side * (3 + rng() * 8),
          py - 2 - rng() * 10,
          1 + rng() * 3,
          rng() > 0.85 ? '#788358' : color,
        )
      }
    }
  }
  let tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
let trees
export function landscape(root, density = 108) {
  let rng = seedGen(621),
    noise = noiseTexture().image.data
  function lookup(x, y) {
    return noise[4 * ((Math.floor(x) & 511) + 512 * (Math.floor(y) & 511))] / 255
  }
  // Angular rings keep relief where it reads on the skyline. Broad ridges
  // continue downhill, branching into smaller gullies as elevation drops.
  const strips = density < 50 ? 600 : 520,
    layers = 49
  const points = new Float32Array((layers + 1) * (strips + 1) * 3),
    idx = []
  const ridge = (x, z) => 1 - Math.abs(lookup(x, z) - 0.49) * 1.95
  for (let j = 0; j <= layers; j++) {
    for (let i = 0; i <= strips; i++) {
      const u = ((i % strips) / strips) * 2 * Math.PI,
        t = j / layers,
        r = 37 + 68 * t,
        x = r * Math.cos(u),
        z = r * Math.sin(u)
      const spine = ridge(x * 1.36, z * 1.36),
        fold = ridge(x * 3.72, z * 3.72)
      const summit =
        12 + 19 * spine + 10 * fold + 5.8 * ridge(x * 7, z * 7) + 2.6 * ridge(14 * x, 14 * z)
      const shelf = 6 * Math.sin(u * 7 + 0.4) + 4.3 * Math.cos(u * 5 + 0.6)
      const h = -5 + Math.min(1, 1.48 * t) * (summit + shelf) + 1.32 * ridge(x * 21, z * 21)
      const k = i + j * (strips + 1)
      points[k * 3] = x
      // Leave the outflow channel clear between the dam and the yard.
      const bank = Math.max(0, Math.abs(z) - 40, 30 - Math.abs(z)) + Math.max(0, Math.abs(x) - 35)
      points[k * 3 + 1] = density >= 50 ? Math.min(h, bank * 2.6 - 4) : h
      points[k * 3 + 2] = z
      if (j && i) idx.push(k - strips - 2, k - strips - 1, k, k - strips - 2, k, k - 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(points, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  const mt = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      strata: { value: noiseTexture() },
      sunward: { value: new T.Vector3(...(density < 50 ? [-36, 26, 21] : [-28, 37, -17])).normalize() },
    },
    vertexShader: `
      varying vec3 p,n;
      void main(){
        p=position;n=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform sampler2D strata;
      uniform vec3 sunward;
      varying vec3 p,n;
      void main(){
        vec3 face=normalize(n);
        vec2 uv=vec2(p.x-p.z*.67,p.y+p.z*.23+p.x*.11);
        float macro=texture2D(strata,uv*.025).r;
        float coarse=texture2D(strata,uv*vec2(.092,.047)+macro*.08).r;
        float fine=texture2D(strata,uv*vec2(.25,1.06)+coarse*.19).r;
        float vein=texture2D(strata,uv*vec2(.71,.16)).r;
        float chip=coarse*.56+fine*.22+vein*.22;
        float height=p.y+8.*macro+chip*9.;
        vec3 rock=mix(vec3(.055,.063,.075),vec3(.34,.292,.242),smoothstep(.21,.74,chip));
        vec3 pine=mix(vec3(.012,.029,.023),vec3(.11,.172,.062),smoothstep(.16,.72,coarse));
        vec3 soil=mix(pine,rock,smoothstep(17.,27.,height));
        float cover=smoothstep(38.,41.,height+7.8*face.y+fine*5.);
        vec3 snow=mix(vec3(.39,.47,.57),vec3(.85,.87,.9),coarse);
        vec3 col=mix(soil,snow,cover);
        float diffuse=clamp(dot(face,sunward)+.56*(chip-.46),0.,1.);
        col*=vec3(.29,.42,.62)+vec3(1.57,1.28,.95)*diffuse;
        float aerial=length(p-cameraPosition);
        float mist=exp(-.0077*aerial)*(.62+.45*smoothstep(6.,36.,p.y));
        col=mix(mix(vec3(.54,.55,.478),vec3(.329,.418,.547),smoothstep(10.,42.,p.y)),col,mist);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  root.add(new T.Mesh(geo, mt))
  trees ??= [pine(16029), pine(462)]
  for (let tree of trees) {
    let m = new T.MeshBasicMaterial({ map: tree, alphaTest: 0.39, side: T.DoubleSide })
    m.alphaToCoverage = true
    m.onBeforeCompile = leafEdges
    const extra = density < 50 ? 180 : 90
    let o = new T.InstancedMesh(new T.PlaneGeometry(1, 1), m, density * 2 + extra),
      dummy = new T.Object3D()
    for (let i = 0; i < density; i++) {
      let x = (rng() > 0.5 ? 1 : -1) * (21.9 + rng() * 26),
        z = rng() * 88 - 44,
        h = 6 + rng() * 14
      dummy.position.set(x, h * 0.43, z)
      dummy.scale.set(0.55 * h, h, 1)
      let col = new T.Color().setScalar(0.5 + rng() * 0.84)
      for (let k = 0; k < 2; k++) {
        dummy.rotation.y = (k * Math.PI) / 2 + 0.45
        dummy.updateMatrix()
        o.setMatrixAt(i * 2 + k, dummy.matrix)
        o.setColorAt(i * 2 + k, col)
      }
    }
    for (let i = 0; i < extra; i++) {
      const u = rng() * Math.PI * 2,
        r = 42 + rng() * 21,
        h = 5 + rng() * 10
      const b = Math.round((u * strips) / (2 * Math.PI)),
        y = Math.round(((r - 37) * layers) / 68)
      const bed = points[(b + y * (strips + 1)) * 3 + 1]
      dummy.position.set(Math.cos(u) * r, bed + h * 0.28, Math.sin(u) * r)
      dummy.scale.set(0.54 * h, h, 1)
      dummy.rotation.y = Math.PI * 0.5 - u
      dummy.updateMatrix()
      o.setMatrixAt(density * 2 + i, dummy.matrix)
      o.setColorAt(
        density * 2 + i,
        new T.Color(0.31 + rng() * 0.43, 0.47 + rng() * 0.36, 0.55 + rng() * 0.39),
      )
    }
    root.add(o)
  }
}
export function atmosphere(s) {
  // Sample a preintegrated cloud volume. Cancelling camera translation keeps
  // the horizon at infinity even on a rapid jump or change of spectator.
  const district = (s.userData.district = { value: 0 }),
    ready = { value: 0 },
    drift = { value: 0 }
  const loaded = () => {
    s.userData.skyReady = true
    s.userData.onSkyReady?.()
  }
  const map = new T.TextureLoader().load(
    'data:image/jpeg;base64,@sky',
    () => {
      ready.value = 1
      loaded()
    },
    undefined,
    loaded,
  )
  map.wrapS = T.RepeatWrapping
  map.minFilter = T.LinearFilter
  map.generateMipmaps = false
  const sky = new T.Mesh(
    new T.SphereGeometry(110, 36, 18),
    new T.ShaderMaterial({
      uniforms: { district, clouds: { value: map }, ready, drift },
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
       varying vec3 ray;
       void main(){
         ray=position;
         vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
         gl_Position=clip.xyww;
       }`,
      fragmentShader: `
       varying vec3 ray;
       uniform sampler2D clouds;
       uniform float ready;
       uniform float drift;uniform float district;
       // A fixed field in celestial coordinates. Only the thin cloud layer drifts.
       vec3 twilight(vec3 d,vec2 sky,vec3 cloud){
         float h=max(d.y,0.);
         float west=max(0.,dot(d,normalize(vec3(-34.,8.,-20.))));
         vec3 rose=mix(vec3(.804,.48,.47),vec3(1.01,.54,.25),pow(west,3.));
         vec3 night=mix(vec3(.127,.091,.316),vec3(.019,.043,.151),smoothstep(.32,.87,h));
         vec3 body=mix(rose,night,1.-exp(-5.9*h));
         float wisp=smoothstep(.51,.96,cloud.r);
         body+=vec3(.31,.085,.063)*wisp*(.1+.94*exp(-h*4.));
         body+=vec3(1.02,.42,.12)*pow(west,38.);
         // Jitter within each cell and fade at the poles, where longitude is ambiguous.
         vec2 tile=sky*vec2(250.,69.);
         vec3 seed=fract(floor(tile).xyx*vec3(.1937,.1561,.1421));
         seed+=dot(seed,seed.yzx+21.67);
         seed=fract((seed.xxy+seed.zyx)*seed.yzx);
         vec2 gap=fract(tile)-.5-.55*(seed.xy-.5);
         gap.x*=max(.38,length(d.xz));
         float radius=mix(.023,.084,seed.x*seed.y);
         float antialias=clamp(fwidth(tile.y)*.53,.007,.13);
         float fleck=1.-smoothstep(radius*.22,radius+antialias,length(gap));
         float flicker=.89+.11*sin(drift*4245.+seed.y*76.);
         body+=vec3(.91,.88,1.)*fleck*flicker*smoothstep(.74,.925,seed.z)*smoothstep(.19,.48,h)*(1.-smoothstep(.93,.99,h));
         vec3 moon=normalize(vec3(.47,.498,-.88));
         float arc=length(d-moon);
         float disc=1.-smoothstep(.054,.057,arc);
         float penumbra=smoothstep(.047,.05,length(d-moon-vec3(.007,.019,.016)));
         body+=vec3(.51,.546,.825)*(.25*exp(-arc*6.)+.28*exp(-arc*22.));
         return body+disc*(mix(vec3(.034,.038,.063),vec3(2.2,1.84,1.24),penumbra)-body*.55);
       }
       void main(){
         vec3 d=normalize(ray);
         vec2 uv=vec2(.5+atan(d.x,-d.z)*.159154943,asin(clamp(d.y,0.,1.))*.636619772);
         if(district==2.){
           uv.x+=.17074;
           uv.y+=.183*smoothstep(0.,.355,uv.y)*(1.-smoothstep(.355,1.,uv.y));
         }
         vec2 skyUV=uv;
         uv.x+=drift*smoothstep(0.,.18,d.y);
         vec3 fallback=mix(vec3(.87,.91,.94),vec3(.18,.39,.63),smoothstep(.0,.77,d.y));
         vec3 rgb=mix(fallback,texture2D(clouds,uv).rgb,ready);
         vec3 dir=district==9.?vec3(-24.,44.,-8.):district==8.?vec3(-32.,30.,19.):district==2.?vec3(-36.,26.,21.):vec3(-28.,district==5.?43.:37.,-17.);
         float sun=clamp(dot(d,normalize(dir)),0.,1.);
         rgb+=vec3(.115,.079,.023)*pow(sun,28.);

         if(district==3.){
           float a=dot(rgb,vec3(.25,.6,.15));
           rgb=vec3(.045,.086,.159)+vec3(.36,.395,.48)*pow(a,3.);
           rgb+=vec3(.21,.116,.049)*exp(-d.y*6.);
         }else if(district==5.){
           vec3 blue=mix(vec3(.998,.826,.661),vec3(.18,.54,.81),smoothstep(.0,.62,d.y));
           rgb=mix(blue,rgb,.15+.32*smoothstep(.71,.96,rgb.r)*smoothstep(0.,.65,d.y));
         }else if(district==9.){
           float grey=dot(rgb,vec3(.28,.59,.13));
           rgb=mix(vec3(.706,.816,.929),vec3(.184,.313,.529),smoothstep(.0,.79,d.y))*(.709+.394*grey);
           rgb+=vec3(.203,.073,.091)*exp(-d.y*4.78);
         }else if(district==8.){
           vec3 summer=mix(vec3(1.04,.932,.722),vec3(.092,.491,.69),smoothstep(.0,.691,d.y));
           rgb=mix(summer,rgb,.246+.579*smoothstep(.666,.981,rgb.r)*smoothstep(.0,.258,d.y));
         }else if(district==7.){
           vec3 polar=mix(vec3(1.13,.858,.677),vec3(.057,.264,.48),smoothstep(.0,.47,d.y));
           rgb=mix(polar,rgb,.131+.414*smoothstep(.574,.96,rgb.r)*smoothstep(.0,.42,d.y));
         }else if(district==4.){
           rgb=pow(rgb,vec3(1.54,1.,.81));
         }else if(district==2.){
           rgb+=vec3(.17,.071,.008)*exp(-d.y*3.2);
         }
         vec3 light=pow(max(rgb,vec3(.0)),vec3(2.2));
         float thin=smoothstep(.56,1.06,rgb.r);
         if(district==6.) light=twilight(d,skyUV,rgb);
         else if(district!=3.){
           light+=vec3(1.,.805,.41)*(.29*pow(sun,52.)+.65*pow(sun,833.)+6.8*smoothstep(.99975,.999962,sun))*(.34+.66*thin);
         }else{
           vec3 moon=normalize(vec3(.52,.44,-.78));
           float phase=clamp(dot(d,moon),.0,1.);
           light+=vec3(.44,.66,.93)*(.074*pow(phase,51.)+.15*pow(phase,410.)+1.38*smoothstep(.99947,.99966,phase));
         }
         gl_FragColor=vec4(light,1.);
         #include <colorspace_fragment>
       }`,
    }),
  )
  s.userData.skyDrift = drift
  sky.frustumCulled = false
  sky.renderOrder = 8
  s.add(sky)
}
