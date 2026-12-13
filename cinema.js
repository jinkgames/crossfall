// WebGL 2 bridge for scripts/renderer.cpp. All passes share a single context.
// Fail open to direct rendering on WebViews without Wasm or linear HDR targets.
import * as T from 'three'
import { arenas } from './arenas.js'
import { weapons } from './armory.js'
import { multisample, visibility, lightProbe, eyeSpace, canopy, cameraToLight } from './finish.js'

// Use the same rasterizer for the build and for early clicks or browsers
// without a decompression stream. Keep the 2x2x2 average, the finest
// resolution the hand shader ever samples.
export const volumeSize = 48 * 48 * 96
export function handVolume(engine, g) {
  const src = g.attributes.position.array,
    indices = g.index.array
  const scratch = new Float32Array(engine.memory.buffer, engine.model_begin(), 8192 * 9)
  for (let base = 0; base < indices.length; base += 8192 * 3) {
    const n = Math.min(8192 * 3, indices.length - base)
    for (let i = 0; i < n; i++) {
      const a = indices[base + i] * 3
      scratch[i * 3] = src[a]
      scratch[i * 3 + 1] = src[a + 1]
      scratch[i * 3 + 2] = src[a + 2]
    }
    engine.model_add(n / 3)
  }
  return new Uint8Array(engine.memory.buffer, engine.model_finish(), volumeSize).slice()
}
let volumes
export async function warmVolumes() {
  if (!globalThis.WebAssembly || !globalThis.DecompressionStream) return
  try {
    const data = Uint8Array.from(atob('@hand_volumes'), (c) => c.charCodeAt(0))
    const unpack = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate'))
    const fields = new Uint8Array(await new Response(unpack).arrayBuffer())
    if (fields.length !== weapons.length * volumeSize) return
    // Keep one contiguous view per item and release the interleaved input.
    volumes = weapons.map((_, index) => {
      const data = new Uint8Array(volumeSize)
      for (let i = 0, src = index; i < data.length; i++, src += weapons.length) data[i] = fields[src]
      return data
    })
  } catch {
    /* Use the live rasterizer instead. */
  }
}

function loadRenderer(gpu) {
  const bytes = Uint8Array.from(atob('@renderer_binary'), (x) => x.charCodeAt(0))
  return new WebAssembly.Instance(new WebAssembly.Module(bytes), { gpu }).exports
}
export function cinema(renderer, world, camera, hands, closeup) {
  const sun = world.children.find((x) => x.isDirectionalLight)
  const targets = [null],
    shaders = []
  const postScene = new T.Scene(),
    eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  const plane = new T.BufferGeometry()
  plane.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const triangle = new T.Mesh(plane, null)
  triangle.frustumCulled = false
  postScene.add(triangle)
  const vertexShader = `varying vec2 uv0;
  void main(){uv0=.5+.5*position.xy; gl_Position=vec4(position.xy,0.,1.);}`
  const header = `uniform sampler2D src,aux1,aux2,aux3;
    uniform vec2 texel;uniform float gain,param;varying vec2 uv0;\n`
  const env = new T.WebGLCubeRenderTarget(64, {
    // No mip chain until the cube camera has rendered all six faces.
    generateMipmaps: false,
    minFilter: T.LinearMipmapLinearFilter,
  })
  const capture = new T.CubeCamera(0.12, 140, env)
  const gl = renderer.getContext()
  const canvasMSAA = !!gl.getContextAttributes()?.antialias
  let hdr = renderer.extensions.has('EXT_color_buffer_float')
  const explicitResolve = !renderer.extensions.has('WEBGL_multisampled_render_to_texture')
  const msaa =
    hdr &&
    Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES) || []).some(
      (n) => n >= 2,
    )
  let medium = null,
    engine,
    mode = 0,
    allocated = false
  function target(id, width, height, depth, samples) {
    const old = targets[id]
    if (
      old &&
      old.width === width &&
      old.height === height &&
      old.samples === samples &&
      !!old.depthTexture === (depth === 2)
    )
      return
    old?.dispose()
    // Bright through Wing in renderer.cpp carry positive light only.
    // Pack each texel in 32 bits. Keep World at full precision and
    // Medium in RGBA so its depth in alpha survives the bilateral pass.
    const glow = id >= 2 && id <= 6
    targets[id] = new T.WebGLRenderTarget(width, height, {
      type: glow ? T.UnsignedInt101111Type : T.HalfFloatType,
      format: glow ? T.RGBFormat : T.RGBAFormat,
      depthBuffer: !!depth,
      resolveDepthBuffer: depth === 2,
      depthTexture: depth === 2 ? new T.DepthTexture(width, height, T.UnsignedIntType) : null,
      samples,
    })
    allocated = true
  }
  function geometry(id, foreground) {
    const surface = targets[id]
    renderer.setRenderTarget(surface)
    renderer.clear()
    // Three resolves MSAA at the end of each render(). The arena and the
    // hands share one framebuffer, so defer the first copy. Only suppress
    // the resolve after binding it and when no nested pass can rebind it.
    // The mirror and moving shadows run before geometry().
    const samples = surface?.samples
    const defer =
      samples &&
      foreground &&
      explicitResolve &&
      !renderer.shadowMap.needsUpdate &&
      !renderer.shadowMap.autoUpdate
    multisample.value = surface ? !!samples : canvasMSAA
    if (defer) surface.samples = 0
    try {
      renderer.render(world, camera)
    } finally {
      if (defer) surface.samples = samples
      multisample.value = false
    }
    const depth = sun.shadow.map?.depthTexture
    canopy.value = depth?.compareFunction ? depth : null
    if (canopy.value) cameraToLight.value.multiplyMatrices(sun.shadow.matrix, camera.matrixWorld)
    if (foreground) {
      eyeSpace.value.setFromMatrix4(camera.matrixWorld)
      if (surface?.depthTexture) {
        // The nearest 0.3 percent of clip depth belongs to the hands. Keep
        // world depth for the light pass without allocating a second HDR image.
        gl.depthRange(0, 0.003)
        try {
          renderer.render(hands, closeup)
        } finally {
          gl.depthRange(0, 1)
        }
      } else {
        renderer.clearDepth()
        renderer.render(hands, closeup)
      }
    }
  }
  function pass(index, id, a, b, c, d, param, gain) {
    const shader = shaders[index],
      u = shader.uniforms
    u.src.value = targets[a].texture
    u.aux1.value = targets[b]?.texture || null
    u.aux2.value = targets[c]?.texture || null
    u.aux3.value = targets[d]?.texture || null
    u.texel.value.set(1 / targets[a].width, 1 / targets[a].height)
    u.gain.value = gain
    u.param.value = param
    if (index === 4) {
      if (!canopy.value) return
      u.eyeInverse.value.copy(camera.projectionMatrixInverse)
      u.sunInEye.value.copy(sun.position).transformDirection(camera.matrixWorldInverse)
      const zone = arenas[world.userData.district.value].grade
      u.sunlight.value.copy(sun.color).multiplyScalar(zone === 2 ? 0.0095 : zone === 1 ? 0.005 : 0.0023)
      u.sceneZ.value = targets[a].depthTexture
      medium = targets[id]
    }
    if (index === 3) {
      u.fogLight.value = medium ? 1 : 0
      u.mediumTex.value = medium?.texture || null
      u.sceneZ.value = medium ? targets[a].depthTexture : null
      if (medium) u.mediumPixel.value.set(1 / medium.width, 1 / medium.height)
    }
    triangle.material = shader
    renderer.setRenderTarget(targets[id])
    renderer.render(postScene, eye)
  }
  function release() {
    for (const target of targets) target?.dispose()
    targets.length = 1
    allocated = false
  }
  renderer.domElement.addEventListener('webglcontextlost', () => {
    release()
    env.dispose()
    env.texture.generateMipmaps = false
    lightProbe.value = null
    plane.dispose()
    visibility.value.dispose()
    for (const shader of shaders) shader.dispose()
  })
  try {
    engine = loadRenderer({ target, geometry, pass })
    const data = new Uint8Array(engine.memory.buffer)
    const decoder = new TextDecoder()
    for (let i = 0; i < 5; i++) {
      const start = engine.shader(i)
      shaders.push(
        new T.ShaderMaterial({
          uniforms: {
            src: { value: null },
            aux1: { value: null },
            aux2: { value: null },
            aux3: { value: null },
            texel: { value: new T.Vector2() },
            cameraToLight,
            eyeInverse: { value: new T.Matrix4() },
            sunInEye: { value: new T.Vector3() },
            sunlight: { value: new T.Color() },
            sceneZ: { value: null },
            canopy,
            mediumTex: { value: null },
            mediumPixel: { value: new T.Vector2() },
            fogLight: { value: 0 },
            rain: { value: new T.Vector2() },
            param: { value: 1 },
            gain: { value: 1 },
          },
          vertexShader,
          fragmentShader: header + decoder.decode(data.subarray(start, data.indexOf(0, start))),
          depthTest: false,
          depthWrite: false,
          blending: T.NoBlending,
        }),
      )
    }
  } catch (e) {
    console.warn('Direct rendering selected', e.message)
    engine = null
  }
  return {
    get mode() {
      return mode
    },
    get supported() {
      return !!engine && hdr
    },
    prepare(film) {
      // Start program links in parallel with baking the visibility field.
      if (!renderer.extensions.has('KHR_parallel_shader_compile')) return
      renderer.setRenderTarget(env)
      renderer.compile(world, camera)
      // Fast and lens-off draw straight to the sRGB canvas. Its programs
      // differ from the linear probe's. Queue both sets before the first
      // synchronous draw, including the hands in their actual target space.
      if (!film || !this.supported) {
        renderer.setRenderTarget(null)
        renderer.compile(world, camera)
      }
      renderer.compile(hands, closeup)
      renderer.setRenderTarget(null)
    },
    capture(district, people) {
      // A six-face, mip-filtered local light probe, refreshed at level changes.
      const hidden = []
      function hide(m) {
        if (m.visible) {
          hidden.push(m)
          m.visible = false
        }
      }
      for (const a of people) {
        hide(a.root)
        hide(a.blob)
      }
      world.traverse((o) => {
        if (o.isReflector || o.material?.uniforms?.environment === lightProbe) hide(o)
      })
      capture.position.set(district === 3 ? -1 : 0, 2.23, 17.6)
      const auto = renderer.autoClear
      renderer.autoClear = true
      try {
        // The direct fallback can reach capture before prepare allocates the cube.
        renderer.initRenderTarget(env)
        env.texture.generateMipmaps = true
        capture.update(renderer, world)
        lightProbe.value = env.texture
      } finally {
        renderer.autoClear = auto
        for (const m of hidden) m.visible = true
      }
    },
    model(group, index) {
      if (!engine) return group
      const { geometry: g, material: m } = group.children[0]
      const data = volumes?.[index] ?? handVolume(engine, g)
      const micro = new T.Data3DTexture(data, 48, 48, 96)
      micro.format = T.RedFormat
      micro.minFilter = T.LinearMipmapLinearFilter
      micro.magFilter = T.LinearFilter
      micro.generateMipmaps = true
      micro.needsUpdate = true
      renderer.initTexture(micro)
      m.userData.micro = micro
      return group
    },
    bake(blocks) {
      if (!engine) return
      engine.clear()
      for (const { min: l, max: h } of blocks) engine.solid(l.x, l.y, l.z, h.x, h.y, h.z)
      const data = new Uint8Array(engine.memory.buffer, engine.bake(), 144 * 192 * 36 * 2)
      const texture = new T.Data3DTexture(data, 144, 192, 36)
      texture.format = T.RGFormat
      texture.minFilter = texture.magFilter = T.LinearFilter
      texture.needsUpdate = true
      visibility.value.dispose()
      visibility.value = texture
    },
    draw(foreground, zone, quality, lens, mobile, low, time, water) {
      const w = gl.drawingBufferWidth,
        h = gl.drawingBufferHeight
      mode =
        !this.supported || quality === 1 || !lens || low
          ? 0
          : mobile
            ? 1
            : quality === 2 && msaa && w * h <= 1700000
              ? 3
              : 2
      if (!mode) {
        if (allocated) release()
        geometry(0, foreground)
        return
      }
      try {
        shaders[3].uniforms.rain.value.set(time, zone === 3 && lens === 2 ? water : 0)
        medium = null
        engine.frame(w, h, mode, arenas[zone].grade, +foreground, lens === 2 ? 1 : 0.35)
      } catch (e) {
        console.warn('GPU fallback', e.message)
        hdr = false
        mode = 0
        release()
        geometry(0, foreground)
      }
    },
  }
}
