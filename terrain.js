import * as T from 'three'
import { leafEdges, noiseTexture } from './finish.js'
export function seedGen(s) {
  return () => (s = (s * 16807) % 2147483647) / 2147483647
}
// In the distant tree line a bough is a stack of little fans. Most
// light reaches the new growth on its top and at the end of each twig.
function* pine(seed) {
  const rand = seedGen(seed),
    c = document.createElement('canvas')
  c.width = 384
  c.height = 768
  const ctx = c.getContext('2d')
  const tones =
    seed === 462
      ? ['#142827', '#1a3431', '#243f37', '#345038', '#465e40', '#5d7645', '#879455']
      : ['#102326', '#1a322e', '#254036', '#38513c', '#556d42', '#687d44', '#99a458']
  const stem = (x, y, u, v, width, color) => {
    ctx.lineWidth = width
    ctx.strokeStyle = color
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.lineTo(u, v)
    ctx.stroke()
  }
  const lean = rand() * 22 - 11
  const axis = (y) => 192 + lean * (1 - y / 745)
  stem(axis(748), 748, axis(320), 320, 10, '#382b29')
  stem(axis(489), 489, axis(28), 28, 3, '#342520')
  stem(axis(746) + 3, 746, axis(331) + 3, 331, 2, '#71533b')
  const bough = (y, w, height, bright) => {
    const start = axis(y),
      side = Math.sign(w)
    let x = start,
      z = y
    const size = 5 + Math.sqrt(Math.abs(w)) * 1.22
    const fall = height * 0.41
    // Thin branches bend under their own weight but turn up near the tip.
    const fans = tones.map(() => [])
    const n = 4 + Math.floor(Math.abs(w) / 5.8)
    for (let k = 0; k <= n; k++) {
      const t = k / n
      const u = start + w * t,
        v = y + height * t + fall * 4 * t * (1 - t) - Math.pow(t, 4) * size * 0.64
      if (k) stem(x, z, u, v, 3.4 - 2.4 * t, '#302a24')
      const d = size * (1.1 - 0.51 * t) * (0.77 + 0.54 * rand())
      for (let j = 0; j < 11; j++) {
        const f = j / 10,
          droop = 1 - f
        const px = u + side * (rand() - 0.5) * d * 0.46,
          py = v + d * (droop - 0.45) * 0.86
        const length = d * (0.38 + rand() * 1.09)
        const a = 1.51 - 2.24 * f + rand() * 0.49 - t * 0.32
        const sun = bright - 0.4 + (rand() - 0.53) * 2.3 + 1.65 * f + 1.62 * t
        const fan = fans[Math.max(0, Math.min(6, Math.floor(sun)))]
        fan.push(px, py, px + side * Math.cos(a) * length, py + Math.sin(a) * length)
      }
      x = u
      z = v
    }
    for (const [i, fan] of fans.entries()) {
      if (!fan.length) continue
      ctx.fillStyle = tones[i]
      ctx.beginPath()
      for (let j = 0; j < fan.length; j += 4) {
        ctx.moveTo(fan[j] - side * 4, fan[j + 1] - 2)
        ctx.lineTo(fan[j + 2], fan[j + 3])
        ctx.lineTo(fan[j], fan[j + 1] + 4.54)
        ctx.closePath()
      }
      ctx.fill()
    }
  }
  const reach = [0.7, 1, 0.54, 0.26]
  const tiers = seed === 462 ? 21 : 17
  for (let k = tiers; k >= 0; k--) {
    if (k % 4 === 3) yield
    const t = k / tiers,
      y = 33 + 579 * Math.pow(t, 1.19)
    const width = 6 + 141 * Math.sin(Math.pow(t, 0.89) * 1.83)
    for (const side of [-1, 1]) {
      const length = width * (0.55 + 0.49 * rand())
      for (let j = 0; j < 4; j++) {
        const light = rand() * 1.4 + (j === 1 ? 1.55 : 0.23) + 0.37 * side + 0.5 * (1 - t)
        const w = length * reach[j]
        bough(y + (rand() - 0.4) * 23, w * side, w * (0.11 + rand() * 0.29) + j * 6 - 5, light)
      }
    }
  }
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
// A taper follows the two spruce silhouettes. Keep their original UVs
// so the GPU can skip long rows of empty sky at the tips and trunk.
function treeCard() {
  const card = new T.PlaneGeometry(1, 1, 2, 3)
  const { position, uv } = card.attributes
  const rows = [
    [0.326, 1],
    [0.955, 0.55],
    [0.89, 0.095],
    [0.128, 0],
  ]
  for (let i = 0; i < position.count; i++) {
    const [span, v] = rows[Math.floor(i / 3)]
    const x = position.getX(i) * span
    position.setXY(i, x, v - 0.5)
    uv.setXY(i, x + 0.5, v)
  }
  return card
}
export const breeze = { value: 0 }
const trees = []
function* forest() {
  for (const seed of [16029, 462]) {
    trees.push(yield* pine(seed))
    yield
  }
}
export const treeTiles = forest()
export function landscape(root, woodland = false) {
  const density = woodland ? 30 : 87
  const rng = seedGen(621),
    noise = noiseTexture().image.data
  function lookup(x, y) {
    return noise[4 * ((Math.floor(x) & 511) + 512 * (Math.floor(y) & 511))] / 255
  }
  // The near, forested foothills and the high divide have independent
  // profiles. Creases run down a spur from its crest, bending around the
  // neighbouring valleys rather than making a new peak at every sample.
  const strips = 448,
    layers = 30
  const points = new Float32Array((layers + 1) * (strips + 1) * 3),
    idx = []
  const ridge = (x, z) => 1 - Math.abs(lookup(x, z) - 0.5) * 2
  const { sin, cos, abs, PI } = Math
  for (let i = 0; i <= strips; i++) {
    const a = ((i % strips) / strips) * 2 * PI,
      cx = cos(a),
      cz = sin(a)
    const crest = 0.77 + 0.078 * sin(3 * a - 0.32) + 0.044 * cos(8 * a + 1.3)
    const shelf = 6 * sin(a * 7 + 0.4) + 4.3 * cos(a * 5 + 0.6)
    const peak = 28 + 5 * sin(3 * a + 0.39) + shelf + 8 * (1 - abs(sin(8 * a + 1.5 * sin(3 * a + 0.1))))
    for (let j = 0; j <= layers; j++) {
      const t = j / layers,
        r = 37 + 73 * t,
        x = r * cx,
        z = r * cz
      const h = t - crest,
        u = a + (0.087 * sin(6 * a + 0.8) + 0.23) * h
      const b = cos(u),
        c = sin(u)
      const fold =
        (ridge(b * 89 + 28 * h, c * 89 - 48 * h) - 0.6) * 10 +
        (ridge(b * 210, c * 210 - 67 * h) - 0.6) * 4
      const foothill =
        T.MathUtils.smoothstep(t, 0, 0.24 + 0.06 * sin(9 * a)) *
        (10 + 6 * ridge(x * 2, z * 2) + 2.3 * sin(15 * a))
      const up = Math.max(0, 1 - abs(h) * (h < 0 ? 1.89 : 2.85))
      const y = -4.5 + foothill + (peak + fold) * up + 2 * ridge(5 * x, 5 * z)
      const k = i + j * (strips + 1)
      points[k * 3] = x
      // Leave the outflow channel clear between the dam and the yard.
      const bank = Math.max(0, abs(z) - 40, 30 - abs(z)) + Math.max(0, abs(x) - 35)
      points[k * 3 + 1] = woodland ? y : Math.min(y, bank * 2.6 - 4)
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
      sunward: { value: new T.Vector3(...(woodland ? [-36, 26, 21] : [-28, 37, -17])).normalize() },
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
        vec3 plane=normalize(cross(dFdx(p),dFdy(p)));
        vec3 face=normalize(normalize(n)+.22*plane*sign(dot(plane,n)));
        vec2 uv=vec2(p.x-p.z*.67,p.y+p.z*.23+p.x*.11);
        float macro=texture2D(strata,uv*.024).r;
        float coarse=texture2D(strata,uv*vec2(.109,.043)+macro*.12).r;
        float fine=texture2D(strata,uv*vec2(.34,.97)+coarse*.15).r;
        float vein=texture2D(strata,uv*vec2(.83,.2)).r;
        float chip=coarse*.48+fine*.23+vein*.29;
        float ledge=face.y+.6*(chip-.49);
        float height=p.y+16.*(macro-.5)+9.*(chip-.5);
        vec3 rock=mix(vec3(.021,.029,.053),vec3(.37,.29,.24),smoothstep(.24,.68,chip));
        vec3 pine=mix(vec3(.012,.028,.025),vec3(.098,.14,.064),smoothstep(.22,.69,coarse));
        vec3 soil=mix(pine,rock,smoothstep(11.,24.,height+(1.-ledge)*11.));
        // The first snow catches on shelves and in branching gullies.
        float cover=smoothstep(31.,35.,height+8.*ledge+3.1*(fine-.5))*
                    smoothstep(.49,.715,ledge+.85*(vein-.49)+.93*(macro-.5));
        vec3 snow=mix(vec3(.42,.54,.65),vec3(.99,.985,.99),coarse);
        vec3 col=mix(soil,snow,cover);
        float diffuse=clamp(dot(face,sunward)+.76*(chip-.48),0.,1.);
        col*=vec3(.21,.35,.56)+vec3(1.58,1.34,1.)*diffuse;
        float aerial=length(p-cameraPosition);
        float mist=exp(-.0068*aerial)*(.88+.46*smoothstep(4.,34.,p.y));
        col=mix(mix(vec3(.46,.475,.439),vec3(.192,.262,.38),smoothstep(8.,39.,p.y)),col,mist);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  const mountains = new T.Mesh(geo, mt)
  mountains.renderOrder = 4
  root.add(mountains)
  for (const [type, tree] of trees.entries()) {
    const m = new T.MeshBasicMaterial({ map: tree, alphaTest: 0.32, side: T.DoubleSide })
    m.alphaToCoverage = true
    m.onBeforeCompile = (shader) => {
      leafEdges(shader)
      shader.uniforms.season = breeze
      // The two faces of a tree share a trunk and flex together.
      shader.vertexShader =
        'uniform float season;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
        #include <begin_vertex>
        // Bend both sides back from the trunk. A side-on bough still
        // has volume, even as its other half comes into view.
        transformed.z-=abs(position.x)*.25*length(instanceMatrix[0].xyz);
        float d=dot(instanceMatrix[3].xz,vec2(.71,.42));
        float gust=sin(d+season*1.91)+.42*sin(d*2.21+season*3.5);
        float height=uv.y*uv.y*instanceMatrix[1].y;
        vec3 bend=height*.009*vec3(gust,0.,.39*sin(season*1.5+d*2.4));
        vec3 across=instanceMatrix[0].xyz;
        transformed.x+=dot(across,bend)/dot(across,across);
        transformed.z+=dot(instanceMatrix[2].xyz,bend);
      `,
        )
    }
    const extra = 120
    const o = new T.InstancedMesh(treeCard(), m, density * 2 + extra),
      dummy = new T.Object3D()
    for (let i = 0; i < density; i++) {
      const x = (rng() > 0.5 ? 1 : -1) * (24.8 + rng() * 22),
        z = rng() * 88 - 44,
        h = 7 + rng() * 12 + 2.1 * Math.sin(z * 0.235 + x * 0.1)
      const w = (0.36 + rng() * 0.16) * h
      dummy.position.set(Math.sign(x) * Math.max(Math.abs(x), 21.52 + 0.54 * w), h * 0.44, z)
      dummy.scale.set(w, h, 1)
      const value = 0.44 + rng() * 0.64
      const col = new T.Color(value * (0.77 + 0.21 * type), value, value * (1.27 - 0.19 * type))
      const angle = rng() * Math.PI
      for (let k = 0; k < 2; k++) {
        dummy.rotation.y = angle + (k * Math.PI) / 2
        dummy.updateMatrix()
        o.setMatrixAt(i * 2 + k, dummy.matrix)
        o.setColorAt(i * 2 + k, col)
      }
    }
    for (let i = 0; i < extra; i++) {
      // Plant directly on vertices. Rounding just the height can
      // leave the whole tree floating off the side of a steep slope.
      const b = Math.floor(((i + rng()) * strips) / extra),
        ring = 2 + Math.floor(rng() * 8),
        h = 5 + rng() * 8
      dummy.position.fromArray(points, (b + ring * (strips + 1)) * 3)
      dummy.position.y += h * 0.365
      dummy.scale.set((0.43 + 0.17 * rng()) * h, h, 1)
      dummy.rotation.y = Math.PI * 0.5 - (2 * Math.PI * b) / strips
      dummy.updateMatrix()
      o.setMatrixAt(density * 2 + i, dummy.matrix)
      const t = 0.6 + rng() * 0.48
      o.setColorAt(density * 2 + i, new T.Color(0.76 * t, 0.94 * t, 1.17 * t))
    }
    o.renderOrder = 2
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
