import { formatTime } from './utils.js'

// Everything a timer surface needs to draw, derived from the store's raw state.
// Kept in one place so the inline timer, focus mode and the tab title never
// disagree about what the clock says.
export function deriveTimerView({ mode, plannedMins, elapsedSecs, running, overtime }) {
  const plannedSecs = mode === 'flow' ? 0 : plannedMins * 60
  const remaining = Math.max(0, plannedSecs - elapsedSecs)
  const overtimeSecs = Math.max(0, elapsedSecs - plannedSecs)
  const idle = !running && elapsedSecs === 0
  const progress = mode === 'flow' || plannedSecs === 0 ? 0 : Math.min(1, elapsedSecs / plannedSecs)

  const display = mode === 'flow'
    ? formatTime(elapsedSecs)
    : overtime ? `+${formatTime(overtimeSecs)}` : formatTime(remaining)

  let stateLabel
  if (idle) stateLabel = mode === 'flow' ? 'open ended' : 'ready'
  else if (!running) stateLabel = 'paused'
  else if (overtime) stateLabel = 'over time'
  else stateLabel = mode === 'flow' ? 'elapsed' : 'focusing'

  return { display, progress, idle, stateLabel, plannedSecs, remaining }
}
