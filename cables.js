import * as T from 'three'

// One ribbon per span. A round cable can be much thinner than a pixel at
// the far end of a lane. Expand it by a pixel on each side and integrate
// the coverage in the fragment shader instead of dropping whole segments.
export function cables(root, spans, color) {
  if (!spans.length) return
  const positions = [],
    directions = [],
    radii = [],
    indices = []
  for (const [[x, y, z], [u, v, w], sag, r] of spans) {
    const dx = u - x,
      dy = v - y,
      dz = w - z
    const steps = Math.ceil(Math.hypot(dx, dy, dz))
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        a = radii.length
      for (const side of [-1, 1]) {
        positions.push(x + dx * t, y + dy * t - 4 * sag * t * (1 - t), z + dz * t)
        directions.push(dx, dy - 4 * sag * (1 - 2 * t), dz)
        radii.push(r * side)
      }
      if (i) indices.push(a - 2, a - 1, a, a, a - 1, a + 1)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('along', new T.Float32BufferAttribute(directions, 3))
  geometry.setAttribute('radius', new T.Float32BufferAttribute(radii, 1))
  geometry.setIndex(indices)
  const material = new T.MeshBasicMaterial({
    color,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    forceSinglePass: true,
  })
  const viewport = new T.Vector4()
  material.onBeforeCompile = (s) => {
    s.uniforms.viewport = { value: viewport }
    s.vertexShader =
      `
      uniform vec4 viewport;
      attribute vec3 along;
      attribute float radius;
      varying vec2 cable;
      ` +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
        vec4 mvPosition = modelViewMatrix*vec4(position,1.);
        vec3 side = cross(mvPosition.xyz,mat3(modelViewMatrix)*along);
        float pad = max(0.,-mvPosition.z)*2.3/(viewport.w*projectionMatrix[1][1]);
        cable = vec2(radius+sign(radius)*pad,abs(radius));
        mvPosition.xyz += side*inversesqrt(max(dot(side,side),1e-8))*cable.x;
        gl_Position = projectionMatrix*mvPosition;
      `,
      )
    s.fragmentShader =
      'varying vec2 cable;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
       float pixel = max(1e-5,length(vec2(dFdx(cable.x),dFdy(cable.x))));
       float overlap = min(2.*cable.y,cable.y+.5*pixel-abs(cable.x));
       diffuseColor.a *= clamp(overlap/pixel,0.,1.);
    `,
      )
  }
  const mesh = new T.Mesh(geometry, material)
  // Reflections and the environment probe have their own pixel scales.
  mesh.onBeforeRender = (renderer) => renderer.getCurrentViewport(viewport)
  root.add(mesh)
}
