import React, { useState, useCallback } from 'react'
import FocusTimer from '../components/timer/FocusTimer.jsx'
import PostSessionModal from '../components/timer/PostSessionModal.jsx'
import IntentionBar from '../components/focus/IntentionBar.jsx'
import ActiveBlockCard from '../components/focus/ActiveBlockCard.jsx'
import MomentumCard from '../components/focus/MomentumCard.jsx'
import CelebrationOverlay from '../components/focus/CelebrationOverlay.jsx'
import ImmersiveMode from '../components/focus/ImmersiveMode.jsx'
import DistractionLog from '../components/secondary/DistractionLog.jsx'
import EditSessionModal from '../components/session/EditSessionModal.jsx'
import { useFocusStore } from '../store/focusStore.js'
import { useTimerStore } from '../store/timerStore.js'
import { formatMinutes } from '../lib/utils.js'
import { useMediaQuery } from '../hooks/useMediaQuery.js'
import { useTimerEffects } from '../hooks/useTimerEffects.js'

export default function FocusPage({ user }) {
  const [sessionMeta, setSessionMeta] = useState(null)
  const [reward, setReward] = useState(null)
  const wide = useMediaQuery('(min-width: 768px)')
  const [immersive, setImmersive] = useState(false)
  const [editingSession, setEditingSession] = useState(null)
  const sessions = useFocusStore(s => s.sessions)
  const streak = useFocusStore(s => s.streak)
  const { activeBlockTitle, activeTaskNames } = useTimerStore()

  const todayMins = sessions.reduce((sum, s) => sum + (s.duration_mins || 0), 0)

  const handleTimerComplete = useCallback((meta) => {
    setImmersive(false)
    setSessionMeta(meta)
  }, [])

  function handleModalClose(r) {
    setSessionMeta(null)
    if (r && r.gainedXp > 0) setReward(r)
  }

  const toggleImmersive = useCallback(() => setImmersive(v => !v), [])
  useTimerEffects({
    onComplete: handleTimerComplete,
    onToggleFocusMode: toggleImmersive,
    blocked: Boolean(sessionMeta || reward || editingSession),
  })

  const dateLabel = new Date()
    .toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
    .replace(',', ' ·')

  // ── Shared building blocks (rendered into both mobile + desktop layouts) ──

  const header = (
    <div className="flex items-center justify-between gap-3 flex-wrap">
      <p className="text-[13px] font-semibold min-w-0" style={{ color: 'var(--ink-3)' }}>
        {dateLabel}
      </p>
      <div className="flex gap-2 flex-shrink-0 text-[13px] font-semibold">
        {streak > 0 && (
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--ink)' }}>
            <span className="material-symbols-rounded" style={{ fontSize: 16, color: 'var(--coral)', fontVariationSettings: "'FILL' 1" }}>local_fire_department</span>
            {streak} day{streak === 1 ? '' : 's'}
          </span>
        )}
        {todayMins > 0 && (
          <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-full tabular-nums" style={{ background: 'var(--surface)', border: '1px solid var(--line)', color: 'var(--ink)' }}>
            {formatMinutes(todayMins)} today
          </span>
        )}
      </div>
    </div>
  )

  const activeBlockLabel = activeBlockTitle && (
    <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl" style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
      <span className="material-symbols-rounded" style={{ fontSize: 17, color: 'var(--coral-deep)' }}>calendar_view_day</span>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-bold truncate" style={{ color: 'var(--ink)' }}>{activeBlockTitle}</p>
        {activeTaskNames.length > 0 && (
          <p className="text-[10px] truncate" style={{ color: 'var(--ink-3)' }}>{activeTaskNames.join(', ')}</p>
        )}
      </div>
      <button onClick={() => useTimerStore.getState().setActiveBlock(null)} style={{ color: 'var(--ink-3)' }}>
        <span className="material-symbols-rounded" style={{ fontSize: 16 }}>close</span>
      </button>
    </div>
  )

  const timerCard = (
    <div className="rounded-[28px] p-6 sm:p-8 flex flex-col items-center" style={{ background: 'var(--surface)', border: '1px solid var(--line)', boxShadow: 'var(--shadow)' }}>
      <FocusTimer onComplete={handleTimerComplete} onFocusMode={toggleImmersive} user={user} covered={immersive} />
    </div>
  )

  const sessionsCard = sessions.length > 0 && (
    <div className="rounded-3xl overflow-hidden" style={{ background: 'var(--surface)', border: '1px solid var(--line)' }}>
      <div className="px-5 pt-4 pb-2 flex items-center gap-2">
        <span className="material-symbols-rounded" style={{ fontSize: 15, color: 'var(--ink-3)' }}>history</span>
        <span className="text-[13px] font-semibold" style={{ color: 'var(--ink-2)' }}>Today's sessions</span>
      </div>
      <div>
        {sessions.map((s, i) => (
          <div key={s.id} className="px-5 py-3 flex items-center gap-3" style={i > 0 ? { borderTop: '1px solid var(--line)' } : undefined}>
            <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-[12px] font-bold tabular-nums" style={{ background: 'var(--canvas)', color: 'var(--ink)' }}>
              {s.duration_mins}<span style={{ color: 'var(--ink-3)', fontWeight: 600 }}>m</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-[13px] font-semibold truncate" style={{ color: 'var(--ink)' }}>
                {s.task_names?.join(', ') || s.focus_type || 'Deep work'}
              </p>
              {s.felt_score > 0 && (
                <p className="text-[12px]" style={{ color: 'var(--ink-3)' }}>Focus {s.felt_score} of 5</p>
              )}
            </div>
            {s.completed && (
              <span className="material-symbols-rounded" style={{ fontSize: 17, color: 'var(--sky-deep)' }}>check_circle</span>
            )}
            <button
              onClick={() => setEditingSession(s)}
              className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 opacity-50 hover:opacity-100 transition-opacity"
              style={{ color: 'var(--ink-3)' }}
              aria-label="Edit session"
            >
              <span className="material-symbols-rounded" style={{ fontSize: 15 }}>edit</span>
            </button>
          </div>
        ))}
      </div>
    </div>
  )

  return (
    <div className="h-screen overflow-y-auto flex flex-col">
      <div className="flex-1 w-full max-w-lg md:max-w-5xl mx-auto px-6 sm:px-8 py-8 md:py-10 pb-24 sm:pb-10 flex flex-col">

        {/* Header — full width on both */}
        <div className="mb-8">{header}</div>

        {/* One layout at a time: mounting both ran two timers at once. */}
        {!wide ? (
        <div className="flex flex-col">
          <div className="mb-6"><IntentionBar user={user} /></div>
          <div className="mb-5">{timerCard}</div>
          <ActiveBlockCard wrapClass="mb-5" />
          {activeBlockLabel && <div className="mb-5">{activeBlockLabel}</div>}
          <MomentumCard />
          <div className="mt-5"><DistractionLog user={user} /></div>
          {sessionsCard && <div className="mt-5">{sessionsCard}</div>}
        </div>
        ) : (
        <div className="grid gap-8 items-start" style={{ gridTemplateColumns: '1fr 1.05fr' }}>
          {/* Left: timer hero (centered in its column) */}
          <div className="flex flex-col gap-6 sticky top-0">
            {timerCard}
          </div>

          {/* Right: intention + plan + momentum + distractions */}
          <div className="flex flex-col gap-6">
            <IntentionBar user={user} />
            <ActiveBlockCard />
            {activeBlockLabel}
            {sessionsCard}
            <MomentumCard />
            <DistractionLog user={user} />
          </div>
        </div>
        )}

      </div>

      {immersive && (
        <ImmersiveMode onExit={() => setImmersive(false)} onComplete={handleTimerComplete} />
      )}
      {sessionMeta && (
        <PostSessionModal user={user} sessionMeta={sessionMeta} onClose={handleModalClose} />
      )}
      {reward && (
        <CelebrationOverlay reward={reward} onDone={() => setReward(null)} />
      )}
      {editingSession && (
        <EditSessionModal
          user={user}
          session={editingSession}
          onClose={() => setEditingSession(null)}
        />
      )}
    </div>
  )
}
