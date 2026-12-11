/**
 * Minimal WebGL engine (V2): one full-screen quad + one fragment shader.
 * No Three.js: 2D shader effects (backgrounds, image distortion) do not need
 * a scene graph, and this keeps the cost around 2 KB instead of ~150 KB.
 *
 * Handles: DPR cap, resize (ResizeObserver), pause off-screen
 * (IntersectionObserver) and in hidden tabs (rAF), context loss / restore,
 * full cleanup (program, buffers, textures, listeners, context released).
 * Uniforms always available to the shader:
 *   u_time (s), u_res (px), u_pointer (0…1, y up), u_pointer_speed,
 *   plus any custom float / vec2 / vec3 uniform returned by `uniforms()`.
 */
export interface GLSurfaceOptions {
  fragment: string
  dprMax?: number
  /** Render-resolution multiplier (0.5 = half resolution, upscaled by CSS: ideal for soft backgrounds). */
  resolution?: number
  /** Called every frame; return extra uniforms (numbers or number arrays). */
  uniforms?: () => Record<string, number | number[]>
  /** Images bound as sampler2D uniforms (u_tex0, u_tex1…). */
  textures?: (HTMLImageElement | HTMLCanvasElement)[]
  /** Render a single frame then stop (static fallback / reduced motion). */
  still?: boolean
  onContextLost?: () => void
  /** Called when a lost context has been restored and drawing resumed (audit M6). */
  onRestored?: () => void
  onError?: (error: Error) => void
}

const VERTEX = `attribute vec2 a_pos;varying vec2 v_uv;void main(){v_uv=a_pos*.5+.5;gl_Position=vec4(a_pos,0.,1.);}`

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) throw new Error("WebGL: cannot create shader")
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader)
    gl.deleteShader(shader)
    throw new Error(`WebGL shader: ${log}`)
  }
  return shader
}

export function createGLSurface(canvas: HTMLCanvasElement, options: GLSurfaceOptions) {
  const { fragment, dprMax = 1.5, resolution = 1, uniforms, textures = [], still = false } = options
  let gl: WebGLRenderingContext | null = null
  let program: WebGLProgram | null = null
  let buffer: WebGLBuffer | null = null
  let glTextures: WebGLTexture[] = []
  let locations = new Map<string, WebGLUniformLocation | null>()
  let frame = 0
  let visible = true
  let destroyed = false
  const start = performance.now()
  const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, speed: 0 }

  const location = (name: string) => {
    if (!gl || !program) return null
    if (!locations.has(name)) locations.set(name, gl.getUniformLocation(program, name))
    return locations.get(name) ?? null
  }

  /** Releases GPU resources, including those of a partial init (audit M6). Idempotent. */
  function releaseGpu({ loseContext = false } = {}) {
    if (gl && !gl.isContextLost()) {
      glTextures.forEach((texture) => gl!.deleteTexture(texture))
      if (buffer) gl.deleteBuffer(buffer)
      if (program) gl.deleteProgram(program)
      if (loseContext) gl.getExtension("WEBGL_lose_context")?.loseContext()
    }
    glTextures = []
    buffer = null
    program = null
    locations = new Map()
  }

  function init() {
    try {
      setup()
    } catch (error) {
      releaseGpu()
      throw error
    }
  }

  function setup() {
    gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true, powerPreference: "low-power" })
    if (!gl) throw new Error("WebGL unavailable")
    const vs = compile(gl, gl.VERTEX_SHADER, VERTEX)
    const fs = compile(gl, gl.FRAGMENT_SHADER, fragment)
    program = gl.createProgram()
    if (!program) throw new Error("WebGL: cannot create program")
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    gl.deleteShader(vs)
    gl.deleteShader(fs)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`WebGL link: ${gl.getProgramInfoLog(program)}`)
    gl.useProgram(program)
    buffer = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, "a_pos")
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    locations = new Map()
    glTextures = textures.map((source, index) => {
      const texture = gl!.createTexture()!
      gl!.activeTexture(gl!.TEXTURE0 + index)
      gl!.bindTexture(gl!.TEXTURE_2D, texture)
      gl!.pixelStorei(gl!.UNPACK_FLIP_Y_WEBGL, true)
      gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA, gl!.RGBA, gl!.UNSIGNED_BYTE, source)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_S, gl!.CLAMP_TO_EDGE)
      gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_WRAP_T, gl!.CLAMP_TO_EDGE)
      gl!.uniform1i(location(`u_tex${index}`), index)
      return texture
    })
    resize()
  }

  function resize() {
    if (!gl) return
    const dpr = Math.min(window.devicePixelRatio || 1, dprMax) * resolution
    const width = Math.max(1, Math.round(canvas.clientWidth * dpr))
    const height = Math.max(1, Math.round(canvas.clientHeight * dpr))
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width
      canvas.height = height
      gl.viewport(0, 0, width, height)
    }
    if (still) render(performance.now())
  }

  function setUniform(name: string, value: number | number[]) {
    if (!gl) return
    const at = location(name)
    if (!at) return
    if (typeof value === "number") gl.uniform1f(at, value)
    else if (value.length === 2) gl.uniform2fv(at, value)
    else if (value.length === 3) gl.uniform3fv(at, value)
    else if (value.length === 4) gl.uniform4fv(at, value)
  }

  function render(now: number) {
    if (!gl || !program || gl.isContextLost()) return
    pointer.x += (pointer.tx - pointer.x) * 0.06
    pointer.y += (pointer.ty - pointer.y) * 0.06
    pointer.speed *= 0.92
    setUniform("u_time", (now - start) / 1000)
    setUniform("u_res", [canvas.width, canvas.height])
    setUniform("u_pointer", [pointer.x, pointer.y])
    setUniform("u_pointer_speed", Math.min(1, pointer.speed))
    if (uniforms) for (const [name, value] of Object.entries(uniforms())) setUniform(name, value)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }

  function loop(now: number) {
    frame = 0
    if (destroyed || !visible) return
    render(now)
    frame = requestAnimationFrame(loop)
  }
  const play = () => {
    if (!still && !frame && !destroyed && visible) frame = requestAnimationFrame(loop)
  }

  const onPointer = (event: PointerEvent) => {
    const rect = canvas.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = 1 - (event.clientY - rect.top) / rect.height
    pointer.speed += Math.hypot(x - pointer.tx, y - pointer.ty) * 4
    pointer.tx = x
    pointer.ty = y
  }
  const onLost = (event: Event) => {
    event.preventDefault()
    cancelAnimationFrame(frame)
    frame = 0
    options.onContextLost?.()
  }
  const onRestored = () => {
    if (destroyed) return
    try {
      init()
      if (still) render(performance.now())
      else play()
      options.onRestored?.()
    } catch (error) {
      options.onError?.(error as Error)
    }
  }

  const resizeObserver = new ResizeObserver(resize)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible) play()
  })

  try {
    init()
  } catch (error) {
    releaseGpu({ loseContext: true })
    gl = null
    options.onError?.(error as Error)
    return { destroy() {}, ok: false as const }
  }
  resizeObserver.observe(canvas)
  visibility.observe(canvas)
  window.addEventListener("pointermove", onPointer, { passive: true })
  canvas.addEventListener("webglcontextlost", onLost)
  canvas.addEventListener("webglcontextrestored", onRestored)
  if (still) render(performance.now())
  else play()

  return {
    ok: true as const,
    /** Renders one frame now (e.g. after a uniform changed while still). */
    render: () => render(performance.now()),
    destroy() {
      destroyed = true
      cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      visibility.disconnect()
      window.removeEventListener("pointermove", onPointer)
      canvas.removeEventListener("webglcontextlost", onLost)
      canvas.removeEventListener("webglcontextrestored", onRestored)
      releaseGpu({ loseContext: true })
      gl = null
    },
  }
}
