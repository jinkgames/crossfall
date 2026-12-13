import * as T from 'three'

// A short ring of planted soles drives one batch, including the ripples.
// Only the contact position, time and impulse cross to the GPU.
export function scatter(root, clock, mirror) {
  const wet = !!mirror
  const geometry = new T.InstancedBufferGeometry()
  const origin = new T.InstancedBufferAttribute(new Float32Array(16 * 4), 4)
  origin.setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('origin', origin)
  geometry.instanceCount = 0
  let next = 0
  root.userData.contact = (p, force) => {
    if (root.userData.sheltered?.(p)) force *= 0.44
    origin.setXYZW(next, p.x, p.z, clock.value, force)
    origin.needsUpdate = true
    geometry.instanceCount = Math.min(origin.count, geometry.instanceCount + 1)
    next = (next + 1) % origin.count
  }

  const vertices = [],
    indices = []
  for (let i = 0; i < (wet ? 13 : 5); i++) {
    const n = vertices.length / 3
    vertices.push(-1, -1, i, 1, -1, i, 1, 1, i, -1, 1, i)
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    uniforms: wet ? mirror.material.uniforms : { clock },
    defines: wet ? { PUDDLE: 1 } : {},
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    vertexShader: `
      uniform float clock;
      #ifdef PUDDLE
        uniform mat4 textureMatrix;
        varying vec4 reflected;
      #endif
      attribute vec4 origin;
      varying vec4 ink;
      varying vec3 shape;
      void main(){
        float t=clock-origin.z;
        if(t<0. || t>.68){gl_Position=vec4(2.,0.,0.,1.);return;}
        float kick=origin.w;
        vec3 p=vec3(origin.x,.027,origin.y);
        vec2 q=position.xy;
        float seed=position.z+float(gl_InstanceID)*13.;
        float a=seed*2.4+origin.x;
        vec2 dir=vec2(sin(a),cos(a));
        float r=fract(seed*.618+.28);
        float h=fract(seed*.414+.13);
        shape=vec3(q,0.);
        #ifdef PUDDLE
        if(position.z==0.){
          p.xz+=q*(.116+(.52+.19*kick)*t);
          reflected=textureMatrix*vec4(p.x,-p.z,0.,1.);
          shape.z=1.;
          ink=vec4(p.xz,t,.67*kick*(1.-smoothstep(.03,.61,t)));
        }else{
          p.xz+=dir*(.085+t*(.42+r)*kick);
          p.y+=t*((.83+h*1.28)*kick-4.91*t);
          p+=vec3(dir.x*q.x,0.,dir.y*q.x)*.009+vec3(0.,.014*q.y,0.);
          ink=vec4(.39,.68,.83,.72*smoothstep(0.,.06,p.y));
        }
        #else
          float life=min(1.,t*(2.1+r*.71)/kick);
          float lift=4.*life*(1.-life);
          p.xz+=dir*(.068+(.23+.45*h)*kick*life*(2.-life));
          p.y+=.007+(.074+.13*r)*kick*lift;
          float roll=lift*(a+t*12.);
          p.xz+=dir*q.x*.051+vec2(-dir.y,dir.x)*q.y*.031*cos(roll);
          p.y+=.031*q.y*sin(roll)+.007*q.x;
          ink=vec4(mix(vec3(.073,.024,.009),vec3(.49,.23,.031),h)*(.59+.65*lift),1.-smoothstep(.45,.67,t));
        #endif
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      #ifdef PUDDLE
        uniform sampler2D grit,tDiffuse;
        varying vec4 reflected;
      #endif
      varying vec4 ink;
      varying vec3 shape;
      void main(){
        vec3 color=ink.rgb;
        float r=length(shape.xy);
        #ifdef PUDDLE
          float mask=1.-smoothstep(.2,.99,r);
          if(shape.z>.5){
            vec4 grain=texture2D(grit,ink.xy*.46);
            float band=r-.74+(grain.r-.5)*.19;
            float slope=sin(band*(35.+ink.z*32.))*exp(-abs(band)*8.);
            vec2 uv=reflected.xy/reflected.w;
            vec2 tilt=shape.xy*.04+(grain.ba-.5)*.013;
            color=texture2D(tDiffuse,uv+tilt*slope).rgb+.088*max(0.,slope);
            mask=min(1.,abs(slope)*1.73)*(1.-smoothstep(.82,1.,r));
          }
        #else
          float edge=abs(shape.x)+.85*abs(shape.y-.14*shape.x*shape.x);
          float mask=1.-smoothstep(.83,.99,edge);
          color*=.59+.42*smoothstep(-.21,.09,shape.y)+.22*(1.-smoothstep(0.,.1,abs(shape.y)));
        #endif
        gl_FragColor=vec4(color,ink.a*mask);
        #include <colorspace_fragment>
      }`,
  })
  material.forceSinglePass = true
  const batch = new T.Mesh(geometry, material)
  batch.frustumCulled = false
  batch.renderOrder = 1
  // The reflector hides its children when rendering the offscreen view.
  // This keeps its texture out of the pass that writes to it.
  const parent = mirror || root
  parent.add(batch)
}
