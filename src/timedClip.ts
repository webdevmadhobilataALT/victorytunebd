import { limit } from './game'

export type ClipStatus = 'loading' | 'playing' | 'paused' | 'blocked' | 'error' | 'interrupted' | 'finished'

/** One playback, one monotonic deadline. The uploaded clip also ends at the limit. */
export function bindTimedClip(audio: HTMLAudioElement, sourceUrl: string, callbacks: {
  status: (status: ClipStatus) => void
  tick: (remaining: number) => void
  resolve: (choice: number, deadline: number, now: number) => void
}) {
  let status: ClipStatus | 'disposed' = 'blocked'
  let timer: number | undefined
  let deadline = 0
  let attempt = 0

  function setStatus(value: ClipStatus) {
    status = value
    callbacks.status(value)
  }

  function unload() {
    audio.pause()
    audio.removeAttribute('src')
    audio.load()
  }

  function resolve(choice: number, interrupted = false) {
    if (status !== 'playing') return
    const now = performance.now()
    const remaining = Math.max(0, (deadline - now) / 1000)
    const outcome = choice === -1 || remaining === 0 ? -1 : choice
    window.clearTimeout(timer)
    setStatus(interrupted && remaining > 0 ? 'interrupted' : 'finished')
    unload()
    callbacks.tick(outcome === -1 ? 0 : remaining)
    callbacks.resolve(outcome, deadline, now)
  }

  function tick() {
    if (status !== 'playing') return
    window.clearTimeout(timer)
    const ms = deadline - performance.now()
    if (ms <= 0 || audio.ended) { resolve(-1); return }
    callbacks.tick(ms / 1000)
    timer = window.setTimeout(tick, Math.min(50, ms))
  }

  function playing() {
    if (status !== 'loading') {
      if (status === 'playing') tick()
      else audio.pause()
      return
    }
    window.clearTimeout(timer)
    // Account for media already played if the browser delivers `playing` late.
    deadline = performance.now() + (limit - audio.currentTime) * 1000
    setStatus('playing')
    tick()
  }

  function loadFailed(value: 'blocked' | 'error') {
    if (status !== 'loading') return
    window.clearTimeout(timer)
    setStatus(value)
    unload()
  }

  function mediaError() {
    if (status === 'loading') loadFailed('error')
    else resolve(-1, true)
  }

  function ended() { resolve(-1) }
  function interrupted(event: Event) {
    if (status === 'playing' && !audio.ended && (event.type === 'pause' ? audio.paused : audio.readyState < 3)) resolve(-1, true)
  }

  /** Stop the clip and the clock together; the remaining time is kept. */
  function pause() {
    if (status !== 'playing') return
    window.clearTimeout(timer)
    const remaining = Math.max(0, (deadline - performance.now()) / 1000)
    if (remaining === 0) { resolve(-1); return }
    // Set the status first so the `pause` event is not treated as an interruption.
    setStatus('paused')
    audio.pause()
    callbacks.tick(remaining)
  }

  /** Continue from where the clip stopped; `playing()` recomputes the deadline from currentTime. */
  function resume() {
    if (status !== 'paused') return
    const request = ++attempt
    setStatus('loading')
    timer = window.setTimeout(() => loadFailed('error'), 8000)
    void audio.play().catch((error: unknown) => {
      if (request !== attempt) return
      loadFailed(error instanceof DOMException && error.name === 'NotAllowedError' ? 'blocked' : 'error')
    })
  }

  function start() {
    if (status !== 'blocked' && status !== 'error') return
    const request = ++attempt
    setStatus('loading')
    callbacks.tick(limit)
    try {
      audio.src = sourceUrl
      timer = window.setTimeout(() => loadFailed('error'), 8000)
      void audio.play().catch((error: unknown) => {
        if (request !== attempt) return
        loadFailed(error instanceof DOMException && error.name === 'NotAllowedError' ? 'blocked' : 'error')
      })
    } catch {
      loadFailed('error')
    }
  }

  audio.addEventListener('playing', playing)
  audio.addEventListener('ended', ended)
  audio.addEventListener('error', mediaError)
  audio.addEventListener('waiting', interrupted)
  audio.addEventListener('pause', interrupted)
  document.addEventListener('visibilitychange', tick)
  start()

  return {
    answer: (choice: number) => resolve(choice),
    retry: start,
    pause,
    resume,
    dispose() {
      status = 'disposed'
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', tick)
      audio.removeEventListener('playing', playing)
      audio.removeEventListener('ended', ended)
      audio.removeEventListener('error', mediaError)
      audio.removeEventListener('waiting', interrupted)
      audio.removeEventListener('pause', interrupted)
      unload()
    },
  }
}
