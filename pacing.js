// Explicit frame rates can exceed the browser's display callback rate.
// Yield between frames for input and presentation, and never let a fast
// CPU build an unbounded queue of work for the GPU.
export function pacer(gl, frame) {
  const { port1, port2 } = new MessageChannel()
  const pending = []
  const post = () => port2.postMessage(0)
  let deadline = 0
  port1.onmessage = () => {
    if (pending.length === 2) {
      if (gl.clientWaitSync(pending[0], 0, 0) === gl.TIMEOUT_EXPIRED) {
        setTimeout(post, 1)
        return
      }
      gl.deleteSync(pending.shift())
    }
    frame(performance.now())
  }
  return {
    next(start, rate) {
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (fence) pending.push(fence)
      gl.flush()
      // Advance the deadline, rather than adding the render cost to each
      // interval. Drop missed frames instead of trying to replay a stall.
      const period = rate > 0 ? 1000 / rate : 0
      if (Math.abs(start - deadline) > period / 2) deadline = start
      deadline += period
      const delay = Math.round(deadline - performance.now())
      if (delay > 0) setTimeout(post, delay)
      else post()
    },
    reset() {
      for (const fence of pending) gl.deleteSync(fence)
      pending.length = 0
      deadline = 0
    },
  }
}
