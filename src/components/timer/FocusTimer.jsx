import React, { useState, useEffect, useRef } from 'react'
import { useTimerStore, exactElapsed } from '../../store/timerStore.js'
import { deriveTimerView } from '../../lib/timerView.js'
import TaskSelector from './TaskSelector.jsx'
import TimerFace from './TimerFace.jsx'
import { TIMER_STYLES, STYLE_STORAGE_KEY, savedStyle } from '../../lib/timerStyles.js'
import TimerStyleGrid from './TimerStyleGrid.jsx'

const MODES = [
  { id: 'pomodoro', label: 'Pomodoro', hint: '25 min' },
  { id: 'flow', label: 'Flow', hint: 'no limit' },
  { id: 'custom', label: 'Custom', hint: 'you set it' },
]
const PRESETS = [15, 30, 45, 60, 90]

const primaryBtn = {
  background: 'var(--coral)', color: '#fff', boxShadow: 'var(--shadow-coral)',
  fontFamily: 'var(--font-display)',
}
const quietBtn = {
  background: 'var(--surface)', color: 'var(--ink)', border: '1px solid var(--line-2)', fontFamily: 'var(--font-display)',
}
const inkBtn = {
  background: 'var(--ink)', color: '#fff', fontFamily: 'var(--font-display)',
}

// Phones get a smaller face so Start stays within reach of the first screen.
function useFaceSize() {
  const pick = () => (typeof window !== 'undefined' && window.innerWidth < 640 ? 232 : 288)
  const [size, setSize] = useState(pick)
  useEffect(() => {
    const onResize = () => setSize(pick())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  return size
}

export default function FocusTimer({ onComplete, onFocusMode, user, covered = false }) {
  const {
    mode, strict, plannedMins, elapsedSecs, running, overtime,
    start, pause, stop, reset, extend, setMode, setDuration, setStrict,
  } = useTimerStore()

  const faceSize = useFaceSize()
  const [tStyle, setTStyle] = useState(savedStyle)
  const pickStyle = (id) => {
    setTStyle(id)
    try { localStorage.setItem(STYLE_STORAGE_KEY, id) } catch { /* ignore */ }
  }

  const [styleOpen, setStyleOpen] = useState(false)
  const styleRef = useRef(null)
  useEffect(() => {
    if (!styleOpen) return
    const onDown = (e) => { if (styleRef.current && !styleRef.current.contains(e.target)) setStyleOpen(false) }
    const onKey = (e) => { if (e.key === 'Escape') setStyleOpen(false) }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey) }
  }, [styleOpen])

  const activeStyleLabel = TIMER_STYLES.find(t => t.id === tStyle)?.label || 'Ring'
  const { display, plannedSecs, idle, stateLabel } = deriveTimerView({ mode, plannedMins, elapsedSecs, running, overtime })
  const started = !idle
  const countdown = mode !== 'flow'

  return (
    <div className="flex flex-col items-center gap-6 w-full">
      {/* Mode: fixed once a session has started */}
      <div role="tablist" aria-label="Timer mode" className="flex rounded-[14px] p-1 self-stretch" style={{ background: 'var(--canvas)' }}>
        {MODES.map(m => {
          const on = mode === m.id
          return (
            <button
              key={m.id}
              role="tab"
              aria-selected={on}
              onClick={() => setMode(m.id)}
              disabled={started}
              title={m.hint}
              className="flex-1 py-2 rounded-[10px] text-[13px] font-semibold transition-colors disabled:cursor-default"
              style={on
                ? { background: 'var(--surface)', color: 'var(--ink)', boxShadow: 'var(--shadow-sm)' }
                : { color: started ? 'var(--ink-4)' : 'var(--ink-3)' }}
            >
              {m.label}
            </button>
          )
        })}
      </div>

      {user && <TaskSelector user={user} disabled={!idle} />}

      {/* The hook: the clock is the biggest thing on the screen */}
      <div aria-live="off" role="timer" aria-label={`${display} ${stateLabel}`}>
        {/* Focus mode draws its own face, so this one stops while covered. */}
        {covered ? <div style={{ width: faceSize, height: faceSize }} /> : (
          <TimerFace
            style={tStyle}
            display={display}
            elapsedSecs={elapsedSecs}
            plannedSecs={plannedSecs}
            flow={mode === 'flow'}
            getElapsed={exactElapsed}
            running={running}
            overtime={overtime}
            stateLabel={stateLabel}
            theme="light"
            size={faceSize}
          />
        )}
      </div>

      {/* Length: presets plus a field, only where a length exists to choose */}
      {mode === 'custom' && idle && (
        <div className="flex items-center gap-1.5 flex-wrap justify-center">
          {PRESETS.map(m => (
            <button
              key={m}
              onClick={() => setDuration(m)}
              className="h-9 px-3 rounded-[11px] text-[13px] font-semibold tabular-nums transition-colors"
              style={plannedMins === m
                ? { background: 'var(--ink)', color: '#fff' }
                : { background: 'var(--canvas)', color: 'var(--ink-2)' }}
            >
              {m}
            </button>
          ))}
          <label className="h-9 flex items-center gap-1.5 pl-3 pr-2.5 rounded-[11px] text-[13px]" style={{ background: 'var(--canvas)', color: 'var(--ink-3)' }}>
            <input
              type="number" min={1} max={240} aria-label="Minutes"
              value={plannedMins}
              onChange={e => setDuration(Math.max(1, Math.min(240, Number(e.target.value) || 1)))}
              className="w-9 bg-transparent text-right outline-none font-semibold tabular-nums"
              style={{ color: 'var(--ink)' }}
            />
            min
          </label>
        </div>
      )}

      {overtime && (
        <p className="text-[13px] px-3 py-1.5 rounded-xl text-center" style={{ background: 'rgba(255,106,61,0.10)', color: 'var(--coral-deep)' }}>
          Planned time is up. Keep going or finish when you're ready.
        </p>
      )}

      {/* Controls: one obvious next action */}
      <div className="flex items-center gap-2.5 w-full max-w-[320px]">
        {idle ? (
          <>
            <button
              onClick={() => start(onComplete)}
              className="flex-1 h-[54px] rounded-[17px] text-[16px] font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
              style={primaryBtn}
            >
              <span className="material-symbols-rounded" style={{ fontSize: 22 }}>play_arrow</span>
              Start
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => (running ? pause() : start(onComplete))}
              className="flex-1 h-[54px] rounded-[17px] text-[16px] font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
              style={running ? quietBtn : primaryBtn}
            >
              <span className="material-symbols-rounded" style={{ fontSize: 22 }}>{running ? 'pause' : 'play_arrow'}</span>
              {running ? 'Pause' : 'Resume'}
            </button>
            <button
              onClick={() => stop(onComplete)}
              className="flex-1 h-[54px] rounded-[17px] text-[16px] font-bold flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
              style={inkBtn}
            >
              <span className="material-symbols-rounded" style={{ fontSize: 20 }}>check</span>
              Finish
            </button>
          </>
        )}
      </div>

      {!idle && !running && (
        <button
          onClick={() => { if (window.confirm('Discard this session without saving it?')) reset() }}
          className="-mt-2 text-[12px] font-medium underline underline-offset-2"
          style={{ color: 'var(--ink-3)' }}
        >
          Discard session
        </button>
      )}

      {running && countdown && (
        <div className="flex items-center gap-1.5 -mt-2">
          <span className="text-[12px] mr-1" style={{ color: 'var(--ink-3)' }}>Add time</span>
          {[5, 10, 15].map(m => (
            <button
              key={m}
              onClick={() => extend(m)}
              className="h-8 px-2.5 rounded-[10px] text-[13px] font-semibold tabular-nums"
              style={{ background: 'var(--canvas)', color: 'var(--ink-2)' }}
            >
              +{m}
            </button>
          ))}
        </div>
      )}

      {/* Quiet settings row */}
      <div className="relative w-full flex items-center justify-center gap-1 flex-wrap text-[12px] font-medium" style={{ color: 'var(--ink-3)' }}>
        <div ref={styleRef}>
          <button
            onClick={() => setStyleOpen(o => !o)}
            className="h-8 px-2.5 rounded-[10px] flex items-center gap-1.5 hover:bg-[var(--canvas)]"
            aria-expanded={styleOpen}
            aria-haspopup="dialog"
          >
            <span className="material-symbols-rounded" style={{ fontSize: 16 }}>palette</span>
            {activeStyleLabel}
          </button>
          {styleOpen && (
            <div
              role="dialog" aria-label="Timer style"
              className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-30 p-3 rounded-2xl"
              style={{ width: 'min(372px, 88vw)', background: 'var(--surface)', boxShadow: 'var(--shadow)', border: '1px solid var(--line)' }}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider mb-2 px-1" style={{ color: 'var(--ink-3)' }}>Timer style</p>
              <TimerStyleGrid value={tStyle} onChange={(id) => { pickStyle(id); setStyleOpen(false) }} theme="light" />
            </div>
          )}
        </div>

        {countdown && (
          <button
            onClick={() => setStrict(!strict)}
            disabled={running}
            className="h-8 px-2.5 rounded-[10px] flex items-center gap-1.5 hover:bg-[var(--canvas)] disabled:opacity-50 disabled:hover:bg-transparent"
            title={strict ? 'The session ends and saves when the time runs out' : 'A chime plays and the clock keeps counting'}
          >
            <span className="material-symbols-rounded" style={{ fontSize: 16 }}>{strict ? 'stop_circle' : 'all_inclusive'}</span>
            At zero: {strict ? 'stop' : 'keep going'}
          </button>
        )}

        {onFocusMode && (
          <button
            onClick={onFocusMode}
            className="h-8 px-2.5 rounded-[10px] flex items-center gap-1.5 hover:bg-[var(--canvas)]"
          >
            <span className="material-symbols-rounded" style={{ fontSize: 16 }}>open_in_full</span>
            Focus mode
            <kbd className="hidden md:inline text-[10px] px-1.5 py-px rounded" style={{ background: 'var(--canvas)', border: '1px solid var(--line-2)', fontFamily: 'inherit' }}>F</kbd>
          </button>
        )}
      </div>
    </div>
  )
}
