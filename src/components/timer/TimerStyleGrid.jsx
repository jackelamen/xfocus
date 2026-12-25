import { TIMER_STYLES } from '../../lib/timerStyles.js'
import TimerFace from './TimerFace.jsx'

/* Every timer style as a thumbnail of the real face, drawn once and still. */
const THUMB = 220      // drawn large, then scaled, so strokes keep their proportions
const SHOWN = 66

export default function TimerStyleGrid({ value, onChange, theme = 'light' }) {
  const dark = theme === 'dark'
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {TIMER_STYLES.map(s => {
        const active = value === s.id
        return (
          <button
            key={s.id}
            onClick={() => onChange(s.id)}
            aria-pressed={active}
            className="flex flex-col items-center gap-1.5 pt-2.5 pb-2 rounded-xl text-[12px] font-semibold transition-colors"
            style={{
              background: active ? (dark ? 'rgba(255,255,255,0.10)' : 'var(--canvas)') : 'transparent',
              boxShadow: active ? 'inset 0 0 0 2px var(--coral)' : 'none',
              color: active ? (dark ? '#fff' : 'var(--ink)') : (dark ? 'rgba(255,255,255,0.6)' : 'var(--ink-2)'),
            }}
          >
            <span aria-hidden className="block overflow-hidden pointer-events-none" style={{ width: SHOWN, height: SHOWN }}>
              <span className="block" style={{ width: THUMB, height: THUMB, transform: `scale(${SHOWN / THUMB})`, transformOrigin: '0 0' }}>
                <TimerFace style={s.id} display="15:00" elapsedSecs={900} plannedSecs={1800} running theme={theme} size={THUMB} still />
              </span>
            </span>
            {s.label}
          </button>
        )
      })}
    </div>
  )
}
