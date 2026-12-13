import * as T from 'three'
import { lightProbe, noiseTexture } from './finish.js'

// Two strips per window. The rear is opaque, the counter in front has
// transparent gaps so the two can move independently in perspective.
function display(a, name) {
  const red = '#c34829',
    gold = '#efb742',
    cream = '#ffecc3',
    ink = '#152638'
  const fruit = name === 'LIMONE' || name === 'MERCATO',
    metro = name === 'TICKETS'
  const cafe = name === 'CAFE 24'
  let seed = name.length * 27
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function rect(x, y, w, h, color) {
    a.fillStyle = color
    a.fillRect(x, y, w, h)
  }
  function oval(x, y, w, h, fill, angle = 0) {
    a.fillStyle = fill
    a.beginPath()
    a.ellipse(x, y, w, h, angle, 0, Math.PI * 2)
    a.fill()
  }
  rect(0, 0, 768, 256, fruit ? '#483428' : ink)
  for (let i = 0; i < 24; i++) rect(i * 32, 0, 31, 256, i % 3 ? '#fff4c010' : '#fff8cc07')
  function title(text, x, y, size, color = cream) {
    a.fillStyle = color
    a.font = size + 'px Barlow'
    a.fillText(text, x, y)
  }
  if (metro) {
    rect(40, 31, 688, 202, '#597482')
    rect(43, 34, 682, 196, '#0d1b2b')
    for (const [color, ...stops] of [
      [
        '#53e6f0',
        [73, 84],
        [172, 84],
        [284, 84],
        [338, 138],
        [447, 138],
        [500, 85],
        [589, 85],
        [690, 85],
      ],
      [gold, [192, 209], [244, 157], [319, 157], [338, 138], [398, 78], [494, 78]],
      ['#ff6959', [295, 45], [338, 88], [338, 138], [397, 197], [506, 197], [568, 135], [690, 135]],
    ]) {
      a.strokeStyle = color
      a.lineWidth = 6
      a.beginPath()
      for (const [x, y] of stops) a.lineTo(x, y)
      a.stroke()
      for (const [x, y] of stops) {
        oval(x, y, 5, 5, cream)
        oval(x, y, 2.6, 2.6, ink)
      }
    }
    oval(338, 138, 12, 12, cream)
    oval(338, 138, 7, 7, ink)
    title('CENTRAL', 274, 130, 19)
    title('Spillway', 141, 70, 18)
    title('Foundry', 410, 63, 18)
    title('Alder Mill', 559, 71, 18)
    title('Sunport', 464, 183, 18)
  } else if (cafe) {
    for (const x of [55, 430]) {
      rect(x, 38, 283, 182, '#8e613e')
      rect(x + 5, 43, 273, 172, '#252320')
      title(x < 100 ? 'HOT COFFEE' : 'PASTRIES', x + 82, 76, 25, gold)
      rect(x + 25, 85, 232, 2, '#f6df976e')
      const items =
        x < 100
          ? ['Espresso', 'Flat white', 'Cortado', 'Mocha']
          : ['Almond croissant', 'Cinnamon bun', 'Lemon loaf', 'Brownie']
      items.forEach((text, i) => {
        title(text, x + 24, 115 + i * 26, 19)
        title(['2.50', '3.20', '3.00', '3.50'][i], x + 212, 115 + i * 26, 19)
      })
    }
  } else {
    const labels = fruit ? ['#d97e32', '#76933a', '#dda435'] : [red, gold, '#4fbdb7', '#dda5e0']
    for (let row = 0; row < 2; row++) {
      const y = 112 + row * 89
      for (let j = 0; j < 25; j++) {
        if (r() < 0.12) continue
        const x = 24 + j * 29,
          shade = labels[Math.floor(j / 5 + row) % labels.length]
        const h = 29 + (Math.floor(j / 4) % 3) * 9 + 7 * r()
        rect(x + 6, y - h - 19, 9, 26, shade)
        rect(x + 5, y - h - 20, 11, 6, cream)
        oval(x + 10.5, y - h + 1, 10.5, 8, shade)
        rect(x, y - h, 21, h, shade)
        rect(x, y - h + 9, 21, h * 0.44, cream)
        rect(x + 2, y - h + 11, 17, 2, '#32180672')
        oval(x + 11, y - h + 18, 4, 4, shade)
        rect(x + 13, y - h - 4, 8, h + 4, '#240f0666')
        rect(x + 18, y - h, 3, h, '#130b0878')
        rect(x, y - 4, 21, 4, '#240f0675')
        rect(x + 2, y - h, 3, h * 0.87, '#fffadd66')
      }
      rect(0, y, 768, 21, '#130d0b99')
      rect(0, y, 768, 8, fruit ? '#b47e4d' : '#577279')
      rect(0, y, 768, 2, cream)
    }
  }
  rect(32, 12, 704, 7, fruit ? '#e7c399' : cafe ? '#ffbd6e' : '#9bf9ff')
  a.translate(0, 256)
  rect(0, 234, 768, 22, fruit ? '#52341c' : ink)
  if (fruit) {
    const bins =
      name === 'LIMONE'
        ? ['#fcc033', '#97af47', '#ffd647', '#fbaf20']
        : ['#f69623', '#c74627', '#98b73e', '#ffb629']
    for (let i = 0; i < 4; i++) {
      const x = 16 + i * 184
      rect(x, 160, 170, 81, '#462a1e')
      for (let j = 0; j < 30; j++) {
        const u = x + 13 + (j % 10) * 16 + r() * 6,
          v = 137 + Math.floor(j / 10) * 18 + Math.abs(u - x - 85) * 0.09 + r() * 12
        const g = a.createRadialGradient(u - 4, v - 4, 0, u, v, 13)
        g.addColorStop(0, '#fff6c4')
        g.addColorStop(0.26, bins[i])
        g.addColorStop(0.6, bins[i])
        g.addColorStop(1, '#422514')
        oval(u, v + 4, 13, 11, '#25170693')
        oval(u, v, name === 'LIMONE' ? 14 : 12, 11, g, 1.2 * r() - 0.6)
        if (r() < 0.18) {
          oval(u + 4, v - 11, 10, 3.5, '#30471b', -0.47)
          oval(u + 4, v - 12, 10, 1.5, '#7d9f31', -0.47)
        }
      }
      for (let j = 0; j < 3; j++) {
        rect(x, 184 + 20 * j, 170, 17, j === 1 ? '#a96235' : '#cd834a')
        rect(x, 184 + 20 * j, 170, 2, '#f9c084')
      }
      for (let k = 0; k < 110; k++)
        rect(x + r() * 157, 183 + r() * 56, 12 * r(), 2, k % 2 ? '#21140635' : '#fff2c528')
      for (let k of [3, 153]) {
        rect(x + k + 3, 184, 15, 57, '#210a066e')
        rect(x + k, 183, 15, 57, '#935728')
        oval(x + k + 8, 191, 3, 3, ink)
        oval(x + k + 8, 229, 3, 3, ink)
      }
      rect(x + 19, 193, 60, 36, cream)
      rect(x + 21, 195, 56, 32, ink)
      title(['2.50', '1.90', '3.20', '2.80'][i], x + 29, 219, 23)
    }
  } else {
    for (const x of [88, 527]) {
      if (cafe) {
        for (let i = 0; i < 4; i++) {
          rect(x + 34 * i, 191, 28, 45, cream)
          rect(x + 34 * i, 202, 28, 18, red)
          rect(x + 34 * i - 2, 188, 32, 6, '#412719')
          rect(x + 34 * i + 19, 194, 9, 41, '#240f0672')
          oval(x + 34 * i + 12, 211, 5, 5, cream)
        }
      } else {
        rect(x + 55, 166, 22, 70, '#4a5961')
        rect(x + 34, 226, 65, 10, '#253844')
        rect(x + 63, 172, 14, 55, '#162334')
        rect(x, 120, 135, 85, '#2a3943')
        rect(x, 120, 135, 3, '#728587')
        rect(x + 7, 126, 121, 68, '#071727')
        rect(x + 16, 136, 103, 12, metro ? '#8ef4ec' : gold)
        for (let i = 0; i < 4; i++) {
          rect(x + 16, 155 + 9 * i, 43 + r() * 40, 4, '#8ba1b8')
          rect(x + 108, 155 + 9 * i, 11, 4, cream)
        }
      }
    }
    rect(0, 235, 768, 20, '#54636a')
    rect(0, 235, 768, 3, cream)
  }
}

// One instanced draw for both sides of every kiosk. Intersect the view
// with the two recessed planes in metres. At oblique angles the jamb
// hides the display, and a grazing view picks up more of the street.
export function storefronts(root, panels, night, cheap) {
  const names = [...new Set(panels.map((p) => p.name))]
  const c = document.createElement('canvas')
  const scale = cheap ? 0.5 : 1
  c.width = 768 * scale
  c.height = 512 * names.length * scale
  const a = c.getContext('2d')
  a.scale(scale, scale)
  names.forEach((name, i) => {
    a.save()
    a.translate(0, i * 512)
    display(a, name)
    a.restore()
  })
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 2
  const material = new T.ShaderMaterial({
    uniforms: {
      ...T.UniformsUtils.clone(T.UniformsLib.fog),
      environment: lightProbe,
      grit: { value: noiseTexture() },
      art: { value: map },
      strip: { value: 0.5 / names.length },
      gain: { value: night ? 1.15 : 0.65 },
    },
    fog: true,
    vertexShader: `
      attribute float row;
      varying vec4 st;
      varying vec3 eye;
      varying float width;
      #include <fog_pars_vertex>
      void main(){
        vec4 p=instanceMatrix*vec4(position,1.);
        vec4 mvPosition=modelViewMatrix*p;
        st=vec4(uv,row,instanceMatrix[2].z);
        width=abs(instanceMatrix[0].x);
        eye=cameraPosition-p.xyz;
        eye.x*=st.w;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }
    `,
    fragmentShader: `
      varying vec4 st;
      varying vec3 eye;
      varying float width;
      uniform samplerCube environment;
      uniform sampler2D grit,art;
      uniform float strip,gain;
      #include <fog_pars_fragment>
      vec4 layer(vec2 p,float index){
        vec2 edge=min(p,1.-p);
        float inside=smoothstep(.0,.024,min(edge.x,edge.y));
        vec2 uv=clamp(p,.007,.993);
        vec4 color=texture2D(art,vec2(uv.x,1.-(index+1.-uv.y)*strip));
        return color*inside;
      }
      void main(){
        vec3 V=normalize(eye);
        vec2 d=V.xy/max(abs(V.z),.02)/vec2(width,1.18);
        vec4 back=layer(st.xy-d*.65,st.z);
        vec4 front=layer(st.xy-d*.18,st.z+1.);
        vec2 exitPlane=mix(1.-st.xy,st.xy,step(vec2(0.),d))/max(abs(d),vec2(.0001));
        float depth=min(exitPlane.x,exitPlane.y);
        vec3 reveal=vec3(.05,.037,.027)*max(.0,1.-depth*1.42);
        vec3 color=mix(back.rgb*.72+reveal,front.rgb,front.a)*gain;
        vec2 edge=min(st.xy,1.-st.xy)*vec2(width,1.18);
        float rim=1.-smoothstep(.01,.18,min(edge.x,edge.y));
        vec4 dust=texture2D(grit,st.xy*vec2(1.5,.46));
        vec3 R=vec3(-V.x*st.w,-V.y,V.z);
        R.xy+=(dust.ba-.5)*.022;
        vec3 scene=textureLod(environment,R,.4+.76*dust.r).rgb;
        float f=.062+.58*pow(1.-abs(V.z),3.)+.058*dust.r;
        color*=.78+.42*dust.g;
        color+=vec3(.006,.009,.013);
        color=mix(color,scene*vec3(.68,.89,1.)+vec3(.01,.035,.05),f);
        gl_FragColor=vec4(color*(1.-.55*rim),1.);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }
    `,
  })
  material.addEventListener('dispose', () => map.dispose())
  const g = new T.PlaneGeometry()
  const rows = new T.InstancedBufferAttribute(new Float32Array(panels.length), 1)
  g.setAttribute('row', rows)
  const pane = new T.InstancedMesh(g, material, panels.length),
    matrix = new T.Matrix4()
  panels.forEach(({ x, z, w, j, name }, i) => {
    rows.setX(i, 2 * names.indexOf(name))
    pane.setMatrixAt(i, matrix.makeScale(j * w, 1.18, j).setPosition(x, 1.76, z))
  })
  root.add(pane)
}
