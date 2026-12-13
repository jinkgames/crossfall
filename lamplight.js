import * as T from 'three'

// The couriers' copy of a location shares its geometry with quick
// matches. Only those materials draw the still hour. Normal matches
// use the original shader, without an extra pass or texture sample.
export function lamplight(root, enabled) {
  const wick = { value: new T.Vector4(0, 0, 0, 0) }
  const wave = { value: new T.Vector4(0, 0, 0, -10) }
  const ink = { value: new T.Vector4(0, 0, 0, 0) }
  function shade(s) {
    Object.assign(s.uniforms, { wick, wave, ink })
    s.fragmentShader =
      'uniform vec4 wick,wave,ink;\n' +
      s.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
  // Ink clings to the flecks of the building's grain. A gold leading
  // edge picks out the point where the paper gets its color back.
  {
  vec3 lampVector = probe-wick.xyz;
  float radius = length(lampVector);
  float pinLight = 1./(1.+.74*radius*radius);
  float curl = (grain.g-.5)*.76+(coarse.r-.5)*.97;
  float tide = length(probe-wave.xyz)+curl-wave.w;
  float lampPool = 1.-smoothstep(1.16,3.35+wick.w*3.,radius+.53*curl);
  float clear = max(ink.x,lampPool*.78);
  clear = max(clear,ink.y*(1.-smoothstep(-1.3,.53,tide)));
  float gleam = max(0.,1.-abs(tide)*1.4);
  float grey = dot(outgoingLight,vec3(.279,.65,.071));
  vec3 dusk = grey*vec3(.151,.276,.683)+vec3(.006,.009,.026);
  dusk += vec3(.086,.064,.103)*pow(max(grey,.0),.76);
  vec3 parchmentColor = mix(outgoingLight,dusk,.893);
  vec3 warmth = vec3(1.,.456,.087);
  outgoingLight = mix(parchmentColor,outgoingLight,clear);
  outgoingLight += (diffuseColor.rgb+.018)*pinLight*warmth*(1.51+2.57*wick.w);
  outgoingLight += ((diffuseColor.rgb+.1)*.7+.24)*gleam*warmth*ink.z;
  }
  #include <opaque_fragment>`,
      )
  }
  root.traverse(({ material: m }) => {
    if (!m?.userData.landscape || !!m.userData.illumination === enabled) return
    // needsUpdate alone can restore a program with an old uniform list.
    m.dispose()
    if (enabled) m.userData.illumination = shade
    else delete m.userData.illumination
  })
  if (!enabled) return null
  return {
    light(x, y, z, strength) {
      wick.value.set(x, y, z, strength)
    },
    spread(from, distance, fraction, filled, gleam) {
      wave.value.set(from.x, from.y, from.z, distance)
      ink.value.set(fraction, filled, gleam, 0)
    },
  }
}
