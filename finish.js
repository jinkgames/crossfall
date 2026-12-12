import * as T from 'three'
// A tileable noise atlas. Every octave is periodic and computed just once.
let atlas
export function noiseTexture() {
  if (atlas) return atlas
  let n = 512,
    b = new Uint8Array(n * n * 4),
    sum = new Float32Array(n * n),
    seed = 54321
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let k = 4; k <= 512; k *= 2) {
    let a = Float32Array.from({ length: k * k }, random),
      amp = 0.31 * Math.pow(4 / k, 0.48)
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
          ((1 - v) * (a[t + i] + h * (a[t + e] - a[t + i])) + v * (a[u + i] + h * (a[u + e] - a[u + i])))
      }
    }
  }
  for (let i = 0; i < n * n; i++) {
    b[i * 4] = Math.min(255, Math.max(0, (sum[i] - 0.42) * 380 + 110))
    b[i * 4 + 1] = random() * 255
    b[i * 4 + 2] = 128 + (sum[i] - sum[(i + 1) % (n * n)]) * 2280
    b[i * 4 + 3] = 128 + (sum[i] - sum[(i + n) % (n * n)]) * 2280
  }
  atlas = new T.DataTexture(b, n, n)
  atlas.wrapS = atlas.wrapT = T.RepeatWrapping
  atlas.generateMipmaps = true
  atlas.minFilter = T.LinearMipmapLinearFilter
  atlas.magFilter = T.LinearFilter
  atlas.needsUpdate = true
  return atlas
}
export function finish(material, style) {
  let actor = style == 'agent',
    held = style == 'hand',
    world = !actor && !held
  material.roughness = held ? 0.46 : 0.82
  material.metalness = held ? 0.36 : 0.04
  material.customProgramCacheKey = () => style
  material.onBeforeCompile = (s) => {
    s.uniforms.patina = { value: noiseTexture() }
    s.vertexShader =
      'varying vec3 rawPoint; varying vec3 faceN; varying vec2 localUV;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `
 #include <begin_vertex>
 rawPoint=position; faceN=normal;localUV=uv;
 `,
      )
    s.fragmentShader =
      'uniform sampler2D patina;varying vec3 rawPoint;varying vec3 faceN;varying vec2 localUV;\n' +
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
 float tone=.74+grain.r*.23+coarse.r*.38+(speck-.5)*.32;
 tone*=1.-.31*stain-.31*lower*vertical-.13*dirt;
 vec3 paint=diffuseColor.rgb*tone;
 paint=mix(paint,vec3(.114,.063,.031),.46*chipping);
 if(pp.y<.002&&an.y>.8){
 vec4 fine=texture2D(patina,panelUV*.91);
 paint*=.64+coarse.r*.64+fine.g*.4;
 float seam=min(abs(fract(pp.x/5.)-.5),abs(fract(pp.z/5.)-.5));
 float fw=fwidth(seam);
 paint*=.57+.43*smoothstep(.0001,.0018+fw,seam);
 paint=mix(paint,vec3(.067,.059,.051),smoothstep(.57,.81,coarse.r+grain.r*.24)*.72);
 }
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
 float fibre=sin(fabricUV.x*1330.)*sin(fabricUV.y*1120.);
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
 float cloth=step(.096,-pp.x);
 float weave=sin(940.*p.x)*sin(1250.*p.y);
 float fabric=.68+smoothstep(.36,.41,grain.r)*.4+smoothstep(.59,.64,grain.r)*.32;
 diffuseColor.rgb*=.92+grit*.42+.26*pat.r;
 diffuseColor.rgb*=mix(1.,fabric+.11*weave,cloth);
 float bevel=smoothstep(.008,.29,1.-max(max(an.x,an.y),an.z));
 vec4 wear=texture2D(patina,p*vec2(1.7,33.));
 vec4 freckles=texture2D(patina,p*vec2(18.,16.));
 float chips=smoothstep(.54,.73,pat.r+.29*wear.r+.23*freckles.g);
 float cut=smoothstep(.75,.84,wear.r+grain.g*.32);
 diffuseColor.rgb*=.63+.67*texture2D(patina,p*6.4).r+.46*(grain.g-.5);
 diffuseColor.rgb+=vec3(.26,.249,.226)*(scuff*(.34+.56*edge)+(.037*cut+.53*bevel*chips+.073*chips)*(1.-cloth));
 diffuseColor.rgb+=vec3(.024,.029,.03)*pow(abs(sin(1060.*p.y)),12.)*(1.-cloth);
 diffuseColor.rgb*=.7+.34*smoothstep(-.085,.12,pp.y);
 `),
        )
        .replace(
          '#include <normal_fragment_maps>',
          `
 #include <normal_fragment_maps>
 normal=normalize(normal+vec3(grain.ba-.5,0.)*${held ? '.18' : actor ? '.155' : '.29'});
 roughnessFactor=clamp(roughnessFactor+(grain.r-.5)*.32,.25,.99);
 `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
 ${
   style === 'wet'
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
 vec2 shadeUV=(pp.xz+pp.y*vec2(.754,.46))*.065;
 float speckle=texture2D(patina,shadeUV).r+.43*texture2D(patina,shadeUV*3.76).r;
 outgoingLight*=mix(vec3(.59,.69,.81),vec3(1.24,1.17,1.),smoothstep(.56,.76,speckle));
 `
       : style === 'hall'
         ? `
 // Diffuse secondary light under the lanterns and bands through the clerestory.
 vec3 pos=rawPoint;
 vec2 cell=vec2(abs(pos.x)-12.,mod(pos.z+6.,12.)-6.);
 float pool=exp(-.085*dot(cell,cell))*clamp(1.33-.12*pos.y,.0,1.);
 vec2 projection=vec2(pos.x-(10.8-pos.y)*.757,pos.z-(10.8-pos.y)*.459);
 float bay=abs(mod(projection.y+3.,6.)-3.);
 float shaft=(1.-smoothstep(1.55,2.8,abs(projection.x+1.6)))*(1.-smoothstep(2.01,2.8,bay));
 outgoingLight+=diffuseColor.rgb*(vec3(1.02,.631,.281)*pool+vec3(.62,.57,.42)*shaft);
 `
         : ''
 }
 float facing=clamp(dot(normal,normalize(vViewPosition)),0.,1.);
 float grazing=pow(1.-facing,3.);
 outgoingLight+=grazing*vec3(.19,.23,.26)*${held ? '.64' : actor ? '.31' : '.055'};
 ${held ? 'outgoingLight+=vec3(.17,.196,.219)*pow(max(dot(normal,normalize(vec3(-.4,.7,.6))),0.),7.)*.46;outgoingLight+=vec3(.16,.18,.19)*bevel*chips*(1.-cloth)*(.25+.76*grazing);' : ''}
 #include <opaque_fragment>
 `,
        )
  }
  return material
}
