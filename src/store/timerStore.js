import { create } from 'zustand'

const DEFAULT_POMODORO = 25
const DEFAULT_CUSTOM = 50

// mode: 'pomodoro' | 'flow' | 'custom'
//  - pomodoro/custom: count DOWN from plannedMins; at 0 either auto-stop (strict)
//    or chime + continue into overtime (soft).
//  - flow: count UP, open-ended, until the user stops.

// Session snapshot survives reloads. Elapsed time is derived from wall-clock
// timestamps (not a tick counter) so a throttled background tab stays accurate.
const STORAGE_KEY = 'xfocus.timer.v1'
const MAX_RESTORE_SECS = 12 * 3600

function loadSnapshot() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')
    if (!raw || !raw.sessionStartedAt) return null
    let elapsed = Number(raw.elapsedSecs) || 0
    // It was running when the page went away: count the gap, resume paused.
    if (raw.running && raw.savedAt) elapsed += Math.max(0, Math.floor((Date.now() - raw.savedAt) / 1000))
    if (elapsed > MAX_RESTORE_SECS) return null
    return { ...raw, elapsedSecs: elapsed, running: false }
  } catch (_) { return null }
}

function saveSnapshot(s) {
  try {
    if (!s.sessionStartedAt) { localStorage.removeItem(STORAGE_KEY); return }
    const keys = ['mode', 'strict', 'plannedMins', 'elapsedSecs', 'running', 'overtime', 'warningFired',
      'sessionStartedAt', 'activeBlockId', 'activeBlockTitle', 'activeTaskNames', 'activeTaskIds',
      'selectedTaskId', 'selectedTaskName']
    const out = { savedAt: Date.now() }
    for (const k of keys) out[k] = s[k]
    localStorage.setItem(STORAGE_KEY, JSON.stringify(out))
  } catch (_) { /* storage unavailable */ }
}

export const useTimerStore = create((set, get) => ({
  mode: 'pomodoro',
  strict: false,             // strict = hard stop at 0; soft = overtime allowed
  plannedMins: DEFAULT_POMODORO,
  elapsedSecs: 0,            // seconds elapsed since start (source of truth)
  running: false,
  overtime: false,          // soft mode: past planned, still counting
  intervalId: null,
  warningFired: false,
  sessionStartedAt: null,
  segmentStart: null,        // ms timestamp the current run segment began
  baseSecs: 0,               // exact (fractional) seconds banked before it

  // Focus context
  activeBlockId: null,
  activeBlockTitle: null,
  activeTaskNames: [],
  activeTaskIds: [],
  selectedTaskId: null,
  selectedTaskName: null,

  // ── Derived helpers ───────────────────────────────────────────
  plannedSecs() {
    const { mode, plannedMins } = get()
    return mode === 'flow' ? 0 : plannedMins * 60
  },
  secsLeft() {
    const { mode, elapsedSecs } = get()
    if (mode === 'flow') return elapsedSecs
    return Math.max(0, get().plannedSecs() - elapsedSecs)
  },
  progress() {
    const { mode, elapsedSecs } = get()
    if (mode === 'flow') return 0
    const total = get().plannedSecs()
    return total > 0 ? Math.min(1, elapsedSecs / total) : 0
  },

  // ── Config (only when idle) ───────────────────────────────────
  setMode(mode) {
    if (get().running) return
    const planned = mode === 'pomodoro' ? DEFAULT_POMODORO : mode === 'custom' ? DEFAULT_CUSTOM : 0
    set({ mode, plannedMins: planned, elapsedSecs: 0, overtime: false, warningFired: false })
  },
  setDuration(mins) {
    if (get().running) return
    // Picking a duration implies a fixed-length timer (custom).
    set({ mode: 'custom', plannedMins: mins, elapsedSecs: 0, overtime: false, warningFired: false })
  },
  setStrict(strict) { set({ strict }) },

  setActiveBlock(block) {
    set({
      activeBlockId: block?.id || null,
      activeBlockTitle: block?.title || null,
      activeTaskNames: block?.task_names || [],
      // Blocks already carry task_ids (see DayPlanner/BlockTasks) — without
      // this, a block session's task_ids always saved empty, so xCompass had
      // no id to trace back to xPM even after a task got linked to a project.
      activeTaskIds: block?.task_ids || [],
    })
  },
  setSelectedTask(task) {
    set({ selectedTaskId: task?.id || null, selectedTaskName: task?.title || null })
  },

  // ── Run control ───────────────────────────────────────────────
  start(onComplete) {
    const { running, intervalId } = get()
    if (running) return
    if (intervalId) clearInterval(intervalId)
    // Ask once, from a user gesture, so completion can reach a background tab.
    try { if (typeof Notification !== 'undefined' && Notification.permission === 'default') Notification.requestPermission() } catch (_) { /* ignore */ }
    const startedAt = get().sessionStartedAt || new Date().toISOString()
    // Resume from the exact fraction so repeated pauses don't shave off seconds.
    const { elapsedSecs, baseSecs } = get()
    const baseElapsed = Math.floor(baseSecs) === elapsedSecs ? baseSecs : elapsedSecs
    const segmentStart = Date.now()
    const id = setInterval(() => {
      const { mode, plannedMins, strict, warningFired, overtime } = get()
      const next = Math.floor(baseElapsed + (Date.now() - segmentStart) / 1000)
      if (next === get().elapsedSecs) return
      const plannedSecs = mode === 'flow' ? 0 : plannedMins * 60

      // 5-minute warning (countdown modes)
      if (mode !== 'flow' && !warningFired && plannedSecs > 5 * 60 && next >= plannedSecs - 5 * 60 && next < plannedSecs) {
        import('../lib/utils.js').then(m => { m.playChime('warning'); m.notifyTimer('5 minutes left', 'Wrap up the thought you are on.') })
        set({ warningFired: true })
      }

      // Reached planned end (countdown modes)
      if (mode !== 'flow' && !overtime && next >= plannedSecs) {
        import('../lib/utils.js').then(m => {
          m.playChime('complete')
          m.notifyTimer('Time is up', strict ? 'Session saved. Log how it went.' : 'Keep going or stop when you are ready.')
        })
        if (strict) {
          clearInterval(id)
          set({ running: false, intervalId: null, elapsedSecs: plannedSecs })
          onComplete?.({
            durationMins: Math.max(1, Math.round(plannedSecs / 60)),
            mode, startedAt, endedAt: new Date().toISOString(), autoStopped: true,
          })
          return
        }
        // soft: enter overtime, keep counting
        set({ overtime: true, elapsedSecs: next })
        return
      }

      set({ elapsedSecs: next })
    }, 200)
    set({ running: true, intervalId: id, sessionStartedAt: startedAt, segmentStart, baseSecs: baseElapsed })
  },

  pause() {
    const { intervalId } = get()
    if (intervalId) clearInterval(intervalId)
    const exact = exactElapsed()
    set({ running: false, intervalId: null, baseSecs: exact, elapsedSecs: Math.floor(exact), segmentStart: null })
  },

  // Stop = finish the session (flow stop, or manual stop in any mode).
  stop(onComplete) {
    const { intervalId, elapsedSecs, mode, sessionStartedAt } = get()
    if (intervalId) clearInterval(intervalId)
    const durationMins = Math.max(1, Math.round(elapsedSecs / 60))
    const startedAt = sessionStartedAt || new Date().toISOString()
    set({ running: false, intervalId: null })
    onComplete?.({ durationMins, mode, startedAt, endedAt: new Date().toISOString(), autoStopped: false })
  },

  reset() {
    const { intervalId } = get()
    if (intervalId) clearInterval(intervalId)
    set({ running: false, intervalId: null, elapsedSecs: 0, baseSecs: 0, segmentStart: null, overtime: false, warningFired: false, sessionStartedAt: null })
  },

  // Extend the planned length (countdown modes) — pushes the finish line out.
  extend(mins) {
    const { mode } = get()
    if (mode === 'flow') return
    set(s => ({ plannedMins: s.plannedMins + mins, overtime: false }))
  },
}))

// Elapsed seconds with the fraction, for animation. `elapsedSecs` stays the
// whole-second value everything else reads.
export function exactElapsed() {
  const { running, segmentStart, baseSecs, elapsedSecs } = useTimerStore.getState()
  if (!running || !segmentStart) return Math.floor(baseSecs) === elapsedSecs ? baseSecs : elapsedSecs
  return baseSecs + (Date.now() - segmentStart) / 1000
}

// Restore after a reload, then keep the snapshot in sync.
const restored = loadSnapshot()
if (restored) useTimerStore.setState(restored)
useTimerStore.subscribe(saveSnapshot)
