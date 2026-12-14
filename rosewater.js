import * as T from 'three'
import { mirrorPlane } from './districts.js'
import { noiseTexture } from './finish.js'

const tau = 2 * Math.PI,
  sides = [-1, 1]

// Draw in metres so the leading, the ceiling and its pool reflection agree.
function skylight(cheap, rand) {
  const c = document.createElement('canvas')
  c.width = cheap ? 768 : 1536
  c.height = c.width * 1.5
  const a = c.getContext('2d')
  a.scale(c.width / 20, c.height / 30)
  a.translate(10, 15)
  a.fillStyle = '#16405d'
  a.fillRect(-10, -15, 20, 30)
  a.lineJoin = 'round'
  function pane(color, width = 0.037) {
    a.fillStyle = color
    a.fill()
    a.lineWidth = width
    a.strokeStyle = '#262334'
    a.stroke()
    a.lineWidth = width * 0.29
    a.strokeStyle = '#f4bb55'
    a.stroke()
  }
  function disk(r, col) {
    a.beginPath()
    a.arc(0, 0, r, 0, tau)
    pane(col)
  }
  function turn(n, draw) {
    a.save()
    for (let i = 0; i < n; i++) {
      draw(i)
      a.rotate(tau / n)
    }
    a.restore()
  }
  function leaf(x, y, length, width, col, angle = 0) {
    a.save()
    a.translate(x, y)
    a.rotate(angle)
    a.beginPath()
    a.moveTo(0, 0)
    a.bezierCurveTo(-width * 0.68, -length * 0.32, -width * 0.66, -length * 0.69, 0, -length)
    a.bezierCurveTo(width * 0.55, -length * 0.81, width * 0.84, -length * 0.37, 0, 0)
    pane(col)
    a.restore()
  }
  function bloom(x, y, r, hot) {
    a.save()
    a.translate(x, y)
    disk(r, '#ffdf85')
    disk(r * 0.95, hot ? '#a83260' : '#4550b6')
    turn(10, (i) => {
      leaf(
        0,
        -0.08 * r,
        0.87 * r,
        0.32 * r,
        hot ? (i % 2 ? '#ff5f72' : '#ffaf8f') : i % 2 ? '#808bed' : '#bf98fb',
      )
      leaf(0, -0.08 * r, 0.62 * r, 0.166 * r, i % 2 ? '#ffe593' : '#fffdec', 0.14)
    })
    disk(0.231 * r, '#ffa627')
    disk(0.154 * r, '#fffcc8')
    a.restore()
  }
  for (let i = 0; i < 20; i++) {
    const w = 19.85 - i * 0.145,
      h = 29.85 - i * 0.145
    a.fillStyle = ['#102839', '#ffc052', '#23c1bd', '#fff9c7', '#294667'][i % 5]
    a.fillRect(-w / 2, -h / 2, w, h)
  }
  for (let x = -8; x <= 8; x++)
    for (let y = -13; y <= 13; y++) {
      a.beginPath()
      a.rect(x - 0.5, y - 0.5, 1, 1)
      pane((x + y) % 2 ? '#68dedc' : '#47bccc')
      leaf(x, y + 0.52, 1, 0.71, (x + y) % 2 ? '#e9fff4' : '#b9f6fa')
    }
  for (const s of sides) {
    for (let i = -13; i <= 13; i++) bloom(s * 9.03, i, 0.45, i % 3 === 0)
    for (let i = -8; i <= 8; i++) bloom(i, s * 14.06, 0.45, i % 3 === 0)
    for (const t of sides) {
      a.save()
      a.translate(s * 6.57, t * 10.98)
      a.scale(-s, t)
      turn(6, (i) => leaf(0, 0, 2.52, 0.95, i % 2 ? '#f6ce51' : '#91dd63'))
      bloom(0, 0, 1.32, true)
      a.restore()
    }
  }
  a.scale(1, 1.51)
  disk(8.5, '#ffcd57')
  disk(8.34, '#114971')
  disk(8.16, '#8be6e1')
  turn(16, (i) => {
    leaf(0, -0.58, 7.54, 1.75, i % 2 ? '#ffe591' : '#3ba6c9')
    leaf(0, -1.18, 6.81, 1.36, i % 2 ? '#87d557' : '#fff8cd')
    leaf(0, -2.67, 4.88, 0.67, i % 2 ? '#e6f97b' : '#ffd642')
    for (const s of sides) leaf(s * 0.29, -3.7, 3.9, 0.63, '#16ad94', s * 0.32)
    if (i % 2 === 0) bloom(0, -5.91, 1.57, i % 4 === 0)
    else bloom(0, -7.36, 0.43, true)
  })
  bloom(0, 0, 3.46, false)
  bloom(0, 0, 1.96, true)
  disk(0.81, '#fefce3')
  turn(16, () => {
    a.strokeStyle = '#173446'
    a.lineWidth = 0.044
    a.beginPath()
    a.moveTo(0, 0.82)
    a.lineTo(0, 8.58)
    a.stroke()
  })
  a.scale(1, 1 / 1.51)
  for (let i = 0; i < 16000; i++) {
    a.fillStyle = i % 2 ? '#ffffff36' : '#10256326'
    a.fillRect(rand() * 20 - 10, rand() * 30 - 15, 0.037 + rand() * 0.065, 0.092)
  }
  const art = new T.CanvasTexture(c)
  art.colorSpace = T.SRGBColorSpace
  art.anisotropy = 4
  return art
}

export function tesserae(a, rand) {
  for (let x = -22; x < 22; x++)
    for (let z = -29; z < 29; z++) {
      const pool = Math.abs(x + 0.5) < 5 && Math.abs(z + 0.5) < 11
      a.fillStyle = pool ? (rand() > 0.47 ? '#177877' : '#298883') : (x + z) % 2 ? '#a99a79' : '#e3d4ac'
      a.fillRect(x + 0.012, z + 0.012, 0.976, 0.976)
      a.fillStyle = pool ? '#113b405c' : '#2b29211f'
      for (let j = 0; j < 4; j++) {
        a.fillRect(x + j * 0.25, z, 0.013, 1)
        a.fillRect(x, z + j * 0.25, 1, 0.013)
      }
    }
  for (const [k, col] of [
    [0.99, '#21403e'],
    [0.83, '#c59648'],
    [0.72, '#275e56'],
    [0.28, '#fbd993'],
    [0.16, '#193633'],
  ]) {
    a.strokeStyle = col
    a.lineWidth = k
    a.strokeRect(-5.57, -11.57, 11.14, 23.14)
    a.strokeRect(-10.06, -15.06, 20.12, 30.12)
    a.beginPath()
    a.arc(0, 0, 3.92, 0, tau)
    a.stroke()
  }
  for (let i = 0; i < 16; i++) {
    a.save()
    a.rotate((tau * i) / 16)
    a.beginPath()
    a.moveTo(0, 0)
    a.quadraticCurveTo(0.69, 1.92, 0, 3.65)
    a.quadraticCurveTo(-0.69, 1.92, 0, 0)
    a.fillStyle = i % 2 ? '#be974c' : '#84ccba'
    a.fill()
    a.lineWidth = 0.075
    a.stroke()
    a.restore()
  }
}

function bath(root, cheap, glass) {
  const pool = mirrorPlane(root, 10, 22, 0.136, cheap ? 320 : 896, cheap ? 180 : 504, 0.12)
  const m = pool.material
  m.transparent = true
  m.depthWrite = false
  m.uniforms.time = { value: 0 }
  m.uniforms.waves = { value: noiseTexture() }
  m.uniforms.roseWindow = { value: glass }
  m.vertexShader =
    'varying vec2 basin;\n' + m.vertexShader.replace('void main() {', 'void main() {basin=position.xy;')
  m.fragmentShader = `
 varying vec4 vUv;
 varying vec2 basin;
 uniform sampler2D tDiffuse,waves,roseWindow;
 uniform float time;
 void main(){
   vec2 p=basin;
   vec3 worldPt=vec3(p.x,.136,-p.y);
   vec3 toEye=cameraPosition-worldPt;
   float dist=length(toEye);
   vec3 eye=toEye/max(dist,.001);
   float calm=1./(1.+dist*.065);
   // Layered slow swell + counter-drifting ripples + concentric fountain rings (smooth, alias-free).
   vec2 r1=texture2D(waves,p*vec2(.062,.092)+vec2(.012,.018)*time).ba-.5;
   vec2 r2=texture2D(waves,p*vec2(.16,.24)-vec2(.017,.011)*time).ba-.5;
   vec2 r3=texture2D(waves,p*vec2(.36,.48)+vec2(-.021,.014)*time).ba-.5;
   float d=length(vec2(p.x,11.-abs(p.y)));
   float ring=.14*sin(15.*d-3.8*time)/(1.+d*.42);
   vec2 ripple=(r1*.72+r2*.42+r3*.18*calm);
   ripple.y+=ring;
   vec2 shift=ripple*vec2(.022,.038)*(.42+.58*calm);
   vec2 uv=clamp(vUv.xy/vUv.w+shift,.002,.998);
   // Soft 4-tap water reflection sample eliminates shimmer while preserving stained-glass brilliance.
   vec2 blur=vec2(.0024,.0034)*(.5+.5*(1.-calm));
   vec3 sheen=(texture2D(tDiffuse,uv).rgb*.46
     +texture2D(tDiffuse,clamp(uv+vec2(blur.x,0.),.002,.998)).rgb*.18
     +texture2D(tDiffuse,clamp(uv-vec2(blur.x,0.),.002,.998)).rgb*.18
     +texture2D(tDiffuse,clamp(uv+vec2(0.,blur.y),.002,.998)).rgb*.18);
   vec3 N=normalize(vec3(ripple.x*.19,1.,ripple.y*.23));
   float ndv=max(dot(eye,N),0.);
   float f=.04+.96*pow(1.-ndv,3.6);
   // Shimmering underwater stained-glass caustics projected onto the turquoise basin.
   vec2 glassUV=(vec2(p.x,-p.y)+vec2(.32,-.19)*11.71+ripple*1.15)/vec2(20.,30.)+.5;
   vec3 glassTint=texture2D(roseWindow,clamp(glassUV,.01,.99),1.4).rgb;
   float c1=texture2D(waves,p*.28+vec2(.022,.017)*time+r1*.35).r;
   float c2=texture2D(waves,p*.34-vec2(.016,.024)*time-r2*.35).r;
   float caustic=pow(smoothstep(.35,.88,c1*c2*1.9),2.2)*(1.-f*.65);
   vec3 deep=vec3(.008,.118,.124)+glassTint*glassTint*caustic*.48;
   // Edge foam / meniscus catchlight along the raised marble coping.
   float rimEdge=1.-smoothstep(.04,.38,min(5.-abs(p.x),11.-abs(p.y)));
   // Crisp specular sparkle from skylight & golden sconces.
   vec3 sunDir=normalize(vec3(.32,1.,-.19));
   vec3 H=normalize(eye+sunDir);
   float spec=pow(max(dot(N,H),0.),96.)*1.65+pow(max(0.,ripple.y+.24),7.)*.22;
   vec3 water=mix(deep,sheen*vec3(.88,1.02,.97),.38+.58*f);
   water+=vec3(.78,.96,.92)*spec*(.45+.55*f)+vec3(.24,.44,.42)*rimEdge*.16;
   gl_FragColor=vec4(water,.64+.33*f);
   #include <colorspace_fragment>
 }`
  // Zero-extra-pass planar wet-marble reflection overlay on the bathhouse deck
  // surrounding the pool, reusing the pool's half-res planar reflection target!
  if (!cheap) {
    const deckMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        tDiffuse: m.uniforms.tDiffuse,
        textureMatrix: m.uniforms.textureMatrix,
        waves: m.uniforms.waves,
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 vUv;
        varying vec2 deck;
        void main(){
          deck=position.xy;
          vec4 wp=modelMatrix*vec4(position,1.);
          vUv=textureMatrix*wp;
          gl_Position=projectionMatrix*viewMatrix*wp;
        }`,
      fragmentShader: `
        uniform sampler2D tDiffuse,waves;
        varying vec4 vUv;
        varying vec2 deck;
        void main(){
          // Cut out the central pool basin itself; only wet stone surround reflects here.
          if(abs(deck.x)<5.06 && abs(deck.y)<11.06) discard;
          float dPool=length(max(abs(deck)-vec2(5.1,11.1),vec2(0.)));
          float dampZone=1.-smoothstep(.2,6.8,dPool);
          if(dampZone<.01) discard;
          vec4 n=texture2D(waves,deck*.19);
          vec4 fine=texture2D(waves,deck*.85);
          // Subtle tile grout breaks up the wet marble reflection.
          vec2 tile=abs(fract(deck)-.5);
          float grout=smoothstep(.465,.495,max(tile.x,tile.y));
          float puddle=smoothstep(.26,.78,n.r*.78+fine.r*.28+dampZone*.38)*dampZone*(1.-grout*.82);
          vec3 worldPt=vec3(deck.x,.011,-deck.y);
          vec3 eye=normalize(cameraPosition-worldPt);
          float fresnel=.08+.92*pow(1.-max(eye.y,0.),3.4);
          vec2 uv=vUv.xy/vUv.w+(fine.ba-.5)*.012;
          float s=.0075;
          vec3 r=texture2D(tDiffuse,clamp(uv,.003,.997)).rgb*.4
            +texture2D(tDiffuse,clamp(uv+vec2(s,0.),.003,.997)).rgb*.15
            +texture2D(tDiffuse,clamp(uv-vec2(s,0.),.003,.997)).rgb*.15
            +texture2D(tDiffuse,clamp(uv+vec2(0.,s*1.5),.003,.997)).rgb*.15
            +texture2D(tDiffuse,clamp(uv-vec2(0.,s*1.5),.003,.997)).rgb*.15;
          float alpha=puddle*fresnel*.36;
          gl_FragColor=vec4(r*vec3(.92,.97,.95),alpha);
          #include <colorspace_fragment>
        }`,
    })
    const deck = new T.Mesh(new T.PlaneGeometry(36, 48), deckMat)
    deck.rotation.x = -Math.PI / 2
    deck.position.y = 0.011
    deck.userData.wetOverlay = true
    root.add(deck)
  }
  return (t) => {
    m.uniforms.time.value = t
  }
}

// The sun crosses the roof at a slant. Trace each stone fragment back to
// that same piece of glass, including the flutes on the arcade columns.
export function illuminate(material, glass) {
  const finish = material.onBeforeCompile
  material.onBeforeCompile = (shader) => {
    finish(shader)
    shader.uniforms.roseWindow = { value: glass }
    shader.fragmentShader =
      'uniform sampler2D roseWindow;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
    vec2 room=abs(pp.xz);
    vec2 uv=(pp.xz+vec2(.32,-.19)*(11.85-pp.y))/vec2(20.,30.)+.5;
    float inside=1.-smoothstep(.486,.5,max(abs(uv.x-.5),abs(uv.y-.5)));
    vec3 tint=texture2D(roseWindow,uv,1.2).rgb;
    float light=inside*(.23+.8*max(0.,dot(faceN,normalize(vec3(.32,1.,-.19)))));
    vec2 nearest=vec2(abs(room.x-9.03),abs(mod(room.y+3.5,7.)-3.5));
    float sconce=exp(-.58*(dot(nearest,nearest)+pow(abs(pp.y-3.97),2.)));
    float gold=step(.29,diffuseColor.r-diffuseColor.b)*smoothstep(.34,.68,diffuseColor.r);
    float glimmer=pow(max(0.,dot(normal,normalize(vec3(-.38,.63,.68)))),12.);
    float shade=1.-.42*smoothstep(7.5,10.6,pp.y);
    outgoingLight*=vec3(.71,.73,.72)*shade;
    outgoingLight+=light*(.036+diffuseColor.rgb)*tint*tint*2.48;
    outgoingLight+=vec3(1.,.62,.21)*(sconce*(.124+.34*diffuseColor.r)+gold*(.114+.64*glimmer));
    #include <opaque_fragment>
   `,
      )
  }
}

export function rosewater({ root, solid, block, trim, pipe, collider, gravel, cheap, rand, sign }) {
  const gold = 0xe2ac52,
    brass = 0xa76b31,
    night = 0x173139,
    moss = 0x246258,
    marble = 0xe7d6ad,
    ash = 0x786b5c,
    jade = 0x619d91
  const form = (geo, color, x, y, z) => {
    const part = new T.Mesh(geo, new T.MeshStandardMaterial({ color }))
    part.position.set(x, y, z)
    solid.add(part)
    return part
  }
  const ring = (x, y, z, r, wire, c, angle = 0, span = tau) => {
    const part = form(new T.TorusGeometry(r, wire, 6, cheap ? 16 : 32, span), c, x, y, z)
    part.rotation.y = angle
    return part
  }
  const oval = (x, y, z, w, h, d, c, lean = 0) => {
    const part = form(new T.SphereGeometry(1, cheap ? 8 : 14, 9), c, x, y, z)
    part.scale.set(w, h, d)
    part.rotation.z = lean
  }
  const pillar = (x, z) => {
    collider(x, 0, z, 1.33, 8, 1.33)
    trim(x, 0.16, z, 1.66, 0.32, 1.66, night)
    trim(x, 0.34, z, 1.59, 0.085, 1.59, gold)
    const bands = [
      [0.39, 0.59, 0.8, 0.76, moss],
      [0.59, 0.67, 0.79, 0.81, gold],
      [0.67, 0.91, 0.73, 0.56, marble],
      [0.91, 1, 0.59, 0.57, brass],
      [1, 5.3, 0.54, 0.445, marble],
      [5.3, 5.41, 0.52, 0.54, gold],
      [5.41, 5.92, 0.52, 0.83, moss],
      [5.91, 6.02, 0.87, 0.87, gold],
    ]
    for (const [a, b, r, t, c] of bands) pipe([x, a, z], [x, b, z], r, c, t, cheap ? 12 : 20)
    trim(x, 6.08, z, 1.66, 0.17, 1.66, marble)
    trim(x, 6.21, z, 1.74, 0.09, 1.74, brass)
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12,
        dx = Math.sin(a),
        dz = Math.cos(a)
      if (!cheap)
        pipe(
          [x + 0.504 * dx, 1, z + 0.504 * dz],
          [x + 0.404 * dx, 5.3, z + 0.404 * dz],
          0.051,
          0xf5e8ca,
          0.051,
          5,
        )
      oval(x + 0.66 * dx, 5.72, z + 0.66 * dz, 0.104, 0.208, 0.104, gold)
    }
  }
  function arch(x, z, r, side = false) {
    const angle = side ? Math.PI / 2 : 0
    const shape = new T.Shape()
    shape.moveTo(-r, 0)
    shape.lineTo(-r, 4.65)
    shape.lineTo(r, 4.65)
    shape.lineTo(r, 0)
    shape.absarc(0, 0, r, 0, Math.PI, false)
    const geo = new T.ExtrudeGeometry(shape, { depth: 0.58, bevelEnabled: false, curveSegments: 12 })
    geo.translate(0, 0, -0.29)
    form(geo, ash, x, 6.23, z).rotation.y = angle
    for (const t of sides) {
      const a = x + (side ? t * 0.32 : 0),
        b = z + (side ? 0 : t * 0.32)
      ring(a, 6.23, b, r - 0.18, 0.21, night, angle, Math.PI)
      ring(a, 6.23, b, r - 0.33, 0.047, gold, angle, Math.PI)
      ring(a, 6.23, b, r + 0.076, 0.056, gold, angle, Math.PI)
      const badge = 6.23 + r + 0.48
      ring(a, badge, b, 0.274, 0.034, gold, angle)
      oval(a, badge, b, 0.14, 0.14, 0.14, gold)
    }
  }
  function fountain(z) {
    collider(0, 0, z, 3.14, 1.59, 3.14)
    collider(0, 1.45, z, 1.16, 2.15, 1)
    for (const [y, r, h, c, t] of [
      [0, 1.79, 0.18, night],
      [0.18, 1.68, 0.13, gold],
      [0.31, 1.52, 0.8, moss, 1.2],
      [1.11, 1.4, 0.09, gold],
      [1.2, 1.46, 0.33, marble, 1.78],
      [1.53, 1.81, 0.058, gold],
      [1.59, 1.62, 0.01, jade],
      [1.6, 0.51, 2.12, brass, 0.13],
    ])
      pipe([0, y, z], [0, y + h, z], r, c, t, 32)
    for (let j = 0; j < 24; j++) {
      const a = (tau * j) / 24,
        x = Math.sin(a),
        v = Math.cos(a)
      pipe([x * 1.51, 0.32, z + 1.51 * v], [x * 1.219, 1.09, z + 1.219 * v], 0.045, gold, 0.036, 5)
      if (j % 2 === 0) {
        const p = new T.Vector3(x, 0, v)
        const petal = form(
          new T.SphereGeometry(1, 10, 10),
          j % 4 ? gold : marble,
          0.66 * x,
          1.95,
          z + 0.66 * v,
        )
        petal.scale.set(0.25, 0.77, 0.25)
        petal.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), p.setY(0.74).normalize())
      }
    }
    for (const s of sides) {
      // Twin curled stems frame the luminous pearl.
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(0.14 * s, 1.62, z),
        new T.Vector3(0.92 * s, 2.61, z),
        new T.Vector3(0.78 * s, 3.74, z),
        new T.Vector3(0.41 * s, 3.95, z),
        new T.Vector3(0.22 * s, 3.72, z),
      ])
      form(new T.TubeGeometry(curve, 21, 0.104, 8), gold, 0, 0, 0)
      for (let i = 0; i < 5; i++)
        oval(
          s * (1.11 - i * 0.091),
          2.63 + i * 0.085,
          z,
          0.139,
          0.83 - i * 0.042,
          0.25,
          marble,
          -s * (0.49 - i * 0.16),
        )
      oval(s * 0.251, 3.72, z, 0.159, 0.146, 0.164, marble)
    }
    ring(0, 3.09, z, 0.42, 0.047, gold)
    oval(0, 3.09, z, 0.31, 0.31, 0.31, 0x8cf9ea)
    oval(0, 4.23, z, 0.174, 0.358, 0.174, gold)
  }
  block(0, -0.3, 0, 44, 0.3, 58, gravel, false)
  const glass = skylight(cheap, rand)
  root.userData.roseWindow = glass
  const roof = new T.Mesh(
    new T.PlaneGeometry(20, 30),
    new T.ShaderMaterial({
      uniforms: { map: { value: glass }, patina: { value: noiseTexture() } },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vWorld;
        void main(){
          vUv=uv;
          vec4 wp=modelMatrix*vec4(position,1.);
          vWorld=wp.xyz;
          gl_Position=projectionMatrix*viewMatrix*wp;
        }`,
      fragmentShader: `
        uniform sampler2D map,patina;
        varying vec2 vUv;
        varying vec3 vWorld;
        void main(){
          vec3 col=texture2D(map,vUv).rgb;
          float luma=dot(col,vec3(.2126,.7152,.0722));
          // Dark leaded cames stay crisp & slightly metallic; translucent glass glows richly with sun angle.
          float glassMask=smoothstep(.08,.28,luma);
          vec3 V=normalize(cameraPosition-vWorld);
          vec3 S=normalize(vec3(.32,1.,-.19));
          float sunAlign=pow(max(0.,dot(-V,S)),3.);
          vec4 n=texture2D(patina,vWorld.xz*.45);
          float ripple=.92+.16*n.r;
          vec3 lit=col*mix(.85,(1.48+.52*sunAlign)*ripple,glassMask);
          // Subtle warm golden lead-cane highlight at grazing angles
          float caneSpec=(1.-glassMask)*pow(1.-abs(V.y),2.5)*.22;
          gl_FragColor=vec4(lit+vec3(.9,.74,.45)*caneSpec,1.);
          #include <colorspace_fragment>
        }`,
    }),
  )
  roof.rotation.x = Math.PI / 2
  roof.position.y = 11.85
  root.add(roof)
  for (const s of sides) {
    block(21 * s, 0, 0, 1, 12.6, 56, ash, false)
    block(0, 0, 28 * s, 42, 12.6, 1, ash, false)
    trim(15.5 * s, 11.99, 0, 11, 0.32, 55, night)
    trim(0, 11.99, 21.25 * s, 20, 0.32, 12.5, night)
    for (const [h, w, c] of [
      [10.76, 0.62, brass],
      [10.91, 0.84, night],
      [11.06, 1, gold],
      [11.27, 1.26, ash],
      [11.51, 1.49, night],
      [11.69, 1.68, gold],
    ]) {
      trim(10 * s, h, 0, w, 0.174, 30, c)
      trim(0, h, 14.5 * s, 20, 0.174, w, c)
    }
    for (let i = -26; i <= 26; i++) {
      trim(9.41 * s, 11.34, i * 0.539, 0.21, 0.29, 0.24, marble)
      if (Math.abs(i) < 18) trim(i * 0.542, 11.34, 13.89 * s, 0.25, 0.29, 0.21, marble)
    }
    // A raised lip catches light at the waterline without obstructing footsteps.
    for (const [offset, width, c] of [
      [0.06, 0.12, marble],
      [0.15, 0.055, brass],
      [0.235, 0.1, night],
    ]) {
      trim(s * (5 + offset), 0.071, 0, width, 0.142, 22.52, c)
      trim(0, 0.071, s * (11 + offset), 10.52, 0.142, width, c)
    }
    for (let i = -2; i <= 2; i++) pillar(10 * s, i * 7)
    for (let i = -1.5; i < 2; i++) arch(10 * s, i * 7, 3.5, true)
    for (const t of sides) {
      pillar(t * 3.5, s * 14)
      arch(t * 6.75, s * 14, 3.25)
      // Cloister partitions break up the long flanks. Each bay has two exits.
      const x = 15.6 * t,
        z = s * 8
      block(x, 0, z, 4.5, 6.25, 2.1, moss)
      for (const h of [0.21, 1.05, 4.89, 6.23]) trim(x, h, z, 4.63, 0.137, 2.24, gold)
      block(t * 10.2, 0, s * 19.4, 7, 5.8, 1.27, ash)
      trim(t * 10.2, 1.17, s * 19.4, 7.12, 0.14, 1.41, gold)
      trim(t * 10.2, 5.81, s * 19.4, 7.26, 0.28, 1.57, night)
      block(t * 6.82, 0, s * 3.47, 2.53, 1.23, 1.45, moss)
      trim(t * 6.82, 1.21, s * 3.47, 2.69, 0.16, 1.58, marble)
      trim(t * 6.82, 0.94, s * 3.47, 2.61, 0.093, 1.53, gold)
      for (let i = -2; i <= 2; i++)
        oval(
          t * 6.82 + i * 0.39,
          1.45,
          s * 3.47,
          0.264,
          0.56 - 0.079 * Math.abs(i),
          0.29,
          jade,
          -i * 0.32,
        )
      for (const dz of [-0.23, 0.23]) {
        ring(t * 5.14, 0.39, s * 9.77 + dz, 0.46, 0.038, brass, 0, Math.PI)
        for (const dx of [-0.46, 0.46])
          pipe([t * 5.14 + dx, 0, s * 9.77 + dz], [t * 5.14 + dx, 0.4, s * 9.77 + dz], 0.039, brass)
      }
    }
    arch(0, 14 * s, 3.5)
    fountain(12.9 * s)
    block(0, 0, 18.42 * s, 7.4, 9.7, 0.91, night)
    for (const y of [0.22, 1, 5.14, 9.63]) trim(0, y, 18.42 * s, 7.6, 0.094, 1.05, gold)
    for (let i = 0; i <= 16; i++) {
      const a = (Math.PI * i) / 16
      pipe(
        [0, 5.14, 17.9 * s],
        [3.5 * Math.cos(a), 5.14 + 3.5 * Math.sin(a), 17.9 * s],
        0.038,
        brass,
        0.055,
        6,
      )
    }
    ring(0, 5.14, s * 17.9, 3.51, 0.104, gold, 0, Math.PI)
    sign(
      0,
      3.1,
      s * 18.91,
      5.5,
      1.16,
      'ROSEWATER',
      s > 0 ? '#106769' : '#a54631',
      '#fff3c9',
      s > 0 ? 0 : Math.PI,
    )
    for (const [h, c] of [
      [0.31, night],
      [1.33, gold],
      [7.41, night],
      [7.61, brass],
      [10.81, gold],
    ]) {
      trim(20.42 * s, h, 0, 0.22, 0.19, 55, c)
      trim(0, h, 27.42 * s, 41, 0.19, 0.22, c)
    }
    for (let i = -3; i <= 3; i++) {
      const z = i * 7
      trim(20.32 * s, 5.52, z, 0.46, 11, 1.22, night)
      for (let j = -2; j <= 2; j++) trim(20.06 * s, 4.34, z + j * 0.234, 0.105, 8.38, 0.057, brass)
      if (i < 3) {
        ring(20.25 * s, 3, z + 3.5, 2.71, 0.118, gold, Math.PI / 2, Math.PI)
        trim(20.35 * s, 2.12, z + 3.5, 0.29, 4.17, 4.22, moss)
      }
      if (Math.abs(i) <= 2) {
        pipe([10 * s, 3.52, z], [9.03 * s, 3.89, z], 0.06, brass)
        pipe([9.03 * s, 3.81, z], [9.03 * s, 4.22, z], 0.097, 0xffefaf, 0.225, 8)
        ring(9.07 * s, 4, z, 0.32, 0.031, gold, Math.PI / 2)
      }
    }
    block(17.91 * s, 0, 0, 5.18, 3.8, 2.3, night)
    trim(17.91 * s, 3.74, 0, 5.4, 0.2, 2.48, gold)
    for (const x of [-16, -8, 0, 8, 16]) {
      trim(x, 5.39, 27.33 * s, 1, 10.78, 0.44, night)
      ring(x, 5, 27.09 * s, 1.32, 0.095, gold)
      for (let i = -2; i <= 2; i++)
        oval(x + i * 0.217, 5, 26.96 * s, 0.153, 0.93, 0.123, marble, -i * 0.37)
    }
  }
  return bath(root, cheap, glass)
}
