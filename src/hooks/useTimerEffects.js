import { useEffect } from 'react'
import { useTimerStore } from '../store/timerStore.js'
import { deriveTimerView } from '../lib/timerView.js'

const BASE_TITLE = 'xFocus'

// Side effects that belong to the running clock rather than to any one screen:
// the browser tab shows the time, the screen stays awake, and the keyboard can
// drive the timer. Mount once, at page level, so they also work in focus mode.
export function useTimerEffects({ onComplete, onToggleFocusMode, blocked = false }) {
  const mode = useTimerStore(s => s.mode)
  const plannedMins = useTimerStore(s => s.plannedMins)
  const elapsedSecs = useTimerStore(s => s.elapsedSecs)
  const running = useTimerStore(s => s.running)
  const overtime = useTimerStore(s => s.overtime)

  // Tab title: "24:31 · xFocus" while a session exists, plain name otherwise.
  const { display, idle } = deriveTimerView({ mode, plannedMins, elapsedSecs, running, overtime })
  useEffect(() => {
    document.title = idle ? BASE_TITLE : `${running ? '' : 'Paused '}${display} · ${BASE_TITLE}`
    return () => { document.title = BASE_TITLE }
  }, [display, idle, running])

  // Keep the screen on while the clock runs. The lock is released by the
  // browser when the tab is hidden, so take it again when the tab comes back.
  useEffect(() => {
    if (!running || !('wakeLock' in navigator)) return
    let lock = null
    let cancelled = false
    const acquire = async () => {
      try {
        const l = await navigator.wakeLock.request('screen')
        if (cancelled) l.release().catch(() => {}); else lock = l
      } catch (_) { /* denied or unsupported: the timer still works */ }
    }
    const onVisible = () => { if (document.visibilityState === 'visible') acquire() }
    acquire()
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisible)
      lock?.release().catch(() => {})
    }
  }, [running])

  // Space starts, pauses and resumes. F toggles focus mode. Ignored while
  // typing, while a modal owns the screen, or when a button has focus (Space
  // already activates that button).
  useEffect(() => {
    const onKey = (e) => {
      if (blocked || e.metaKey || e.ctrlKey || e.altKey) return
      const t = e.target
      const tag = t?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || t?.isContentEditable) return
      const s = useTimerStore.getState()
      if (e.code === 'Space') {
        e.preventDefault()
        if (s.running) s.pause(); else s.start(onComplete)
      } else if ((e.key === 'f' || e.key === 'F') && onToggleFocusMode) {
        onToggleFocusMode()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onComplete, onToggleFocusMode, blocked])
}
