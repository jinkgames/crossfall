import * as T from 'three'
import { group, box, bake, mesh } from './world.js'
import { seedGen } from './terrain.js'
import { noiseTexture } from './finish.js'

// Roofs, quays, bridge lights and towers share one buffer. Window patterns
// follow the axes of each facade so you can see along the river at a slant.
function riverfront(root, cheap, clock) {
  const city = group(root)
  const rand = seedGen(391453)
  const snow = 0xa8c3ff,
    glow = 0xffba53,
    dark = 0x171d29,
    beacon = 0xff3a1e
  const pier = (...args) => box(city, ...args)
  const towers = [0x283b5d, 0x485a75, 0x102d46, 0x384362, 0x3e4c5f, 0x698394, 0x425972]
  const tower = (x, z, w, d, h) => {
    const c = towers[Math.floor(rand() * towers.length)]
    pier(x, h * 0.5 - 6, z, w, h, d, c)
    pier(x, h - 6, z, w + 0.26, 0.257, d + 0.26, snow)
    const count = Math.floor(rand() * 2.18)
    let level = h - 6
    for (let j = 0; j < count; j++) {
      w *= 0.696
      d *= 0.691
      pier(x, level + 2.92, z, w, 5.84, d, c)
      level += 5.84
      pier(x, level, z, w + 0.26, 0.31, d + 0.26, snow)
    }
    if (rand() > 0.411) {
      pier(x, level + 0.61, z, w * 0.618, 1.22, d * 0.61, dark)
      pier(x, level + 1.24, z, w * 0.619, 0.123, d * 0.624, snow)
      if (h > 27) {
        pier(x, level + 3.7, z, 0.133, 5.07, 0.137, dark)
        pier(x, level + 6.3, z, 0.252, 0.276, 0.252, beacon)
      }
    }
  }
  for (const s of [-1, 1]) {
    // The low quay and empty water separate near and distant parallax.
    pier(s * 21.096, -3.516, 0, 0.952, 6.913, 60, dark)
    pier(s * 21.052, 0.08, 0, 0.981, 0.201, 60, snow)
    pier(s * 71.14, -7.37, 0, 55, 3.081, 210, dark)
    pier(s * 71.144, -5.863, 0, 55.4, 0.218, 210, snow)
    for (let j = 0; j < (cheap ? 2 : 3); j++) {
      let z = -108 + j * 7
      while (z < 104) {
        const w = 7 + rand() * 5,
          d = 6.64 + rand() * 8
        const x = 50.319 + j * 14.51 + rand() * 2.63
        const h = (j ? 14 : 6) + rand() ** 1.84 * (j ? 35 : 19)
        tower(x * s, z + d * 0.51, w, d, h)
        z += d + rand() * 4.882
      }
    }
    for (const u of [-1, 1]) {
      for (let j = 0; j < 3; j++)
        tower(s * (21.133 + j * 10.614), u * (51 + rand() * 16.2), 8.975, 11.233, 8.631 + rand() * 14.36)
      // A lit footbridge crosses just upstream of the office.
      pier(32.716 * s, -2.309, u * 28.912, 22.227, 0.687, 2.89, dark)
      pier(32.714 * s, -1.964, u * 28.909, 22.237, 0.122, 2.897, snow)
      for (const edge of [-1, 1]) {
        const z = u * 28.91 + 1.356 * edge
        pier(32.716 * s, -0.962, z, 22.21, 0.137, 0.165, dark)
        pier(32.716 * s, -1.113, z, 22.21, 0.127, 0.12, glow)
        for (let j = 0; j < 9; j++) pier((22 + j * 2.692) * s, -1.483, z, 0.119, 0.981, 0.122, dark)
      }
      for (const x of [26, 33, 40]) {
        pier(x * s, -5.106, u * 28.912, 1.257, 5.62, 2.151, dark)
        pier(x * s, -0.13, u * 30.135, 0.116, 3.521, 0.118, dark)
        pier(x * s, 1.618, u * 30.135, 0.387, 0.543, 0.398, glow)
      }
    }
    for (let j = -12; j < 13; j++) {
      const z = j * 8.156
      pier(44.128 * s, -4.682, z, 0.105, 2.922, 0.105, dark)
      pier(44.128 * s, -3.085, z, 0.416, 0.531, 0.414, glow)
    }
  }
  const outside = bake(city, false).children[0]
  outside.material = new T.ShaderMaterial({
    vertexColors: true,
    vertexShader: `
     varying vec3 p,n,tint;
     void main(){
       p=position;n=normal;tint=color;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader: `
     varying vec3 p,n,tint;
     float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
     void main(){
       float d=distance(p,cameraPosition);
       vec3 q=tint*(.43+max(n.y,0.)*.385+.3*abs(n.x));
       if(tint.b>.952)q=vec3(.536,.698,1.017);
       else if(tint.r>.936)q=vec3(4.,2.75,2.35)*tint;
       else if(tint.g>.021&&abs(n.y)<.3){
         float u=abs(n.x)>.4?p.z:p.x;
         vec2 grid=vec2(u*.757,p.y*.378);
         vec2 edge=abs(fract(grid)-.5);
         vec2 a=fwidth(grid)*.517+.001;
         vec2 area=1.-smoothstep(vec2(.381,.338)-a,vec2(.381,.338)+a,edge);
         float lit=hash(floor(grid)+floor(vec2(p.x,p.z)*.0277)+tint.rb*5.);
         vec3 glass=vec3(.046,.092,.172)*(.26+1.38*lit);
         if(lit>.787)glass=lit>.956?vec3(.456,.944,1.415):vec3(1.832,.898,.316);
         q=mix(q,glass,area.x*area.y);
       }
       vec3 mist=vec3(.344,.494,.712)+vec3(.319,.183,.173)*smoothstep(6.,46.,p.y);
       float visibility=1.-exp(-.000109*d*d);
       gl_FragColor=vec4(mix(q,mist,visibility*.954),1.);
       #include <tonemapping_fragment>
       #include <colorspace_fragment>
     }`,
  })
  // A shallow band of broken warm light runs below the lamps.
  const river = new T.ShaderMaterial({
    uniforms: { pattern: { value: noiseTexture() }, tick: clock },
    vertexShader: `
      varying vec3 p;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 p;
      uniform sampler2D pattern;
      uniform float tick;
      void main(){
        float ripple=texture2D(pattern,p.xz*vec2(.067,.013)+vec2(.004,.0081)*tick).r;
        ripple+=.291*texture2D(pattern,p.xz*vec2(.195,.031)+vec2(.008,-.005)*tick).r;
        ripple=smoothstep(.353,.928,ripple);
        vec2 view=p.xz-cameraPosition.xz;
        float quay=(44.128-abs(p.x))/max(.01,abs(view.x));
        float along=p.z+quay*view.y+(ripple-.5)*5.8;
        float streak=abs(fract(along/8.156+.5)-.5);
        vec3 water=mix(vec3(.035,.114,.193),vec3(.238,.373,.544),ripple);
        water+=vec3(1.17,.524,.179)*smoothstep(.52,.756,ripple)*(1.-smoothstep(.037,.191,streak));
        gl_FragColor=vec4(water,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  mesh(new T.PlaneGeometry(110, 239), river, root, 0, -7.074, 0).rotation.x = -Math.PI / 2
}
// Condensation builds up at the cold seals. A faint reflection of
// the overhead strip lights follows the viewer along the panes.
function glazing(root) {
  const pos = []
  for (const s of [-1, 1]) {
    const x = 20.572 * s
    const a = [x, 0.67, -27.51],
      b = [x, 9.95, -27.51],
      c = [x, 9.95, 27.51],
      d = [x, 0.67, 27.51]
    pos.push(...a, ...b, ...c, ...a, ...c, ...d)
  }
  const panels = new T.BufferGeometry()
  panels.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    side: T.DoubleSide,
    uniforms: { pattern: { value: noiseTexture() } },
    vertexShader: `
     varying vec3 p;
     void main(){
       p=position;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
     }`,
    fragmentShader: `
    uniform sampler2D pattern;
    varying vec3 p;
    void main(){
      vec3 to=normalize(p-cameraPosition);
      vec3 smear=texture2D(pattern,p.zy*vec2(.343,.211)).rgb;
      float edge=min(abs(fract(p.z/2.5+.5)-.5)*2.5,abs(p.y-5.218));
      float ice=min(edge,p.y-.712);
      float spots=texture2D(pattern,p.zy*1.214).r;
      float frost=1.-smoothstep(.0,.224,ice-.793*(smear.r-.383)-.164*(spots-.509));
      float volume=pow(1.-abs(to.x),3.);
      float reach=(9.29-p.y)/max(.002,to.y);
      vec2 ceilLamp=vec2(20.572-reach*abs(to.x),p.z+reach*to.z);
      vec2 diff=abs(mod(ceilLamp+vec2(2.62,3.),vec2(5.24,6.))-vec2(2.62,3.));
      float glow=exp(-2.42*dot(diff,diff))+1.24*(1.-smoothstep(.19,.47,diff.x))*(1.-smoothstep(.84,1.37,diff.y));
      glow*=step(.018,to.y)*(1.-smoothstep(8.,28.,reach));
      vec3 tone=mix(vec3(.138,.251,.342),vec3(.731,.921,1.33),frost);
      tone+=vec3(1.,.598,.328)*glow*.924;
      float alpha=.046+volume*.343+.047*spots+.182*smear.g+.44*frost;
      gl_FragColor=vec4(tone,min(.82,alpha));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  const o = mesh(panels, mat, root, 0, 0, 0)
  o.renderOrder = 3
}

export function winter(root, cheap) {
  const tick = { value: 0 },
    rand = seedGen(6381)
  riverfront(root, cheap, tick)
  glazing(root)
  // Three banks of flakes share a draw. The third bank falls above
  // the skylight, where it resets before reaching the inner mullions.
  const g = new T.BufferGeometry()
  const points = [],
    speed = []
  for (let i = 0; i < (cheap ? 2517 : 7429); i++) {
    if (i % 7 === 0) points.push(22 * rand() - 11, 19 * rand(), 22 * rand() - 11)
    else
      points.push((22.87 + 16.85 * rand() ** 1.38) * (i % 2 ? 1 : -1), 24 * rand(), 75 * rand() - 37.5)
    speed.push(0.62 + rand(), rand() * 6.283)
  }
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  g.setAttribute('motion', new T.Float32BufferAttribute(speed, 2))
  const pixel = { value: 600 }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tick, pixel },
    vertexShader: `
      uniform float tick,pixel;
      attribute vec2 motion;
      varying float opacity;
      void main(){
        vec3 p=position;
        bool above=abs(p.x)<15.;
        float seed=motion.y;
        float f=tick*motion.x;
        p.x+=sin(f*.84+seed)*.651+cos(f*1.46+position.x)*.236;
        p.y=mod(p.y-f,above?19.:24.)+(above?13.7:-6.);
        float border=above?11.:37.5;
        p.z=mod(p.z+f*.858+1.381*cos(f*.433+seed)+border,2.*border)-border;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(pixel*(.026+.038*motion.x)/max(1.,-mv.z),1.08,9.);
        opacity=(.434+.193*motion.x)*(1.-smoothstep(21.,54.,-mv.z));
      }`,
    fragmentShader: `
      varying float opacity;
      void main(){
        vec2 d=gl_PointCoord-.5;
        gl_FragColor=vec4(.948,1.157,1.52,opacity*(1.-smoothstep(.025,.25,dot(d,d))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const flakes = new T.Points(g, mat)
  flakes.frustumCulled = false
  const viewport = new T.Vector4()
  flakes.onBeforeRender = (renderer) => {
    pixel.value = renderer.getCurrentViewport(viewport).w
  }
  root.add(flakes)
  return tick
}
