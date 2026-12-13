import * as T from 'three'

// Moving actors cast into a separate light-space atlas. The large, static
// environment shadow map is left untouched until the arena changes.
const depth = { value: null },
  transform = { value: new T.Matrix4() },
  texel = { value: 0 }
export function shadows(renderer) {
  const light = new T.OrthographicCamera(-36, 36, 36, -36, 1, 109)
  const silhouettes = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide })
  // Actors share their rig geometry. Send each part once with the world
  // transforms for its visible poses, including the first-person shadow.
  const casters = new T.Scene()
  const batches = []
  function cast(node, index) {
    // The light atlas only needs the silhouette, even close to the camera.
    // Both teams use the same shapes and joint order. The color attribute
    // differs, but the depth material has no use for it.
    let batch = batches[index]
    const shape = node.geometry.userData.distant ?? node.geometry
    if (!batch) {
      batch = new T.InstancedMesh(shape, silhouettes, 12) // up to 6v6
      batch.frustumCulled = false
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batch.count = 0
      batches[index] = batch
      casters.add(batch)
    }
    // A solo courier uses the same atlas with a different wardrobe.
    if (!batch.count && batch.geometry !== shape) batch.geometry = shape
    if (node.visible) batch.setMatrixAt(batch.count++, node.matrixWorld)
  }
  let atlas
  renderer.domElement.addEventListener('webglcontextlost', () => {
    atlas?.dispose()
    silhouettes.dispose()
    for (const batch of batches) {
      batch.geometry.dispose()
      batch.dispose()
    }
  })
  return function draw(people, sun, resolution) {
    texel.value = 0
    if (!resolution) return
    if (!atlas || atlas.width !== resolution) {
      atlas?.dispose()
      atlas = new T.WebGLRenderTarget(resolution, resolution, {
        format: T.RedFormat,
        depthTexture: new T.DepthTexture(resolution, resolution, T.UnsignedIntType),
      })
      depth.value = atlas.depthTexture
    }
    light.position.copy(sun.position).setLength(55)
    light.lookAt(0, 0, 0)
    light.updateMatrixWorld()
    transform.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    for (const batch of batches) batch.count = 0
    for (const actor of people) {
      if (!actor.hp && (actor.dying <= 0 || actor.proxy?.material.opacity < 0.4)) continue
      actor.root.updateMatrixWorld(true)
      actor.joints.forEach(cast)
    }
    for (const batch of batches) {
      batch.visible = batch.count > 0
      if (batch.visible) batch.instanceMatrix.needsUpdate = true
    }
    try {
      renderer.setRenderTarget(atlas)
      renderer.clear()
      renderer.render(casters, light)
      texel.value = 1 / resolution
    } finally {
      renderer.setRenderTarget(null)
    }
  }
}
export function receive(s) {
  s.uniforms.actors = depth
  s.uniforms.shadowClip = transform
  s.uniforms.shadowPixel = texel
  s.fragmentShader =
    `
    uniform mat4 shadowClip;
    uniform sampler2D actors;
    uniform float shadowPixel;
    float castFactor(vec3 pt){
      if(shadowPixel<=0.)return 0.;
      vec3 q=(shadowClip*vec4(pt,1.)).xyz*.5+.5;
      if(any(greaterThan(abs(q.xy-.5),vec2(.498))))return 0.;
      vec2 grid=q.xy/shadowPixel-.5;
      vec2 base=(floor(grid)+.5)*shadowPixel;
      vec2 f=fract(grid);
      vec2 d=vec2(shadowPixel,0.);
      vec4 depths=vec4(texture2D(actors,base).x,texture2D(actors,base+d.xy).x,texture2D(actors,base+d.yx).x,texture2D(actors,base+d.xx).x);
      vec4 dz=vec4(q.z)-depths;
      // Contact is strongest underfoot. Suppress projection through distant floors.
      vec4 occ=smoothstep(vec4(.00005),vec4(.00048),dz)*(1.-smoothstep(vec4(.024),vec4(.044),dz));
      return mix(mix(occ.x,occ.y,f.x),mix(occ.z,occ.w,f.x),f.y);
    }
  ` +
    s.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    vec3 groundPt=cameraPosition-vViewPosition*mat3(viewMatrix);
    float shadeHere=castFactor(groundPt);
    float powerHere=dot(outgoingLight,vec3(.28,.58,.14));
    outgoingLight*=1.-shadeHere*vec3(.68,.59,.49)*(.36+.64*smoothstep(.019,.18,powerHere));
    #include <opaque_fragment>
  `,
    )
}
