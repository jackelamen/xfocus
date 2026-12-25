import React, { useState, useEffect, useRef } from 'react'
import { useFocusStore } from '../../store/focusStore.js'
import { useTimerStore } from '../../store/timerStore.js'
import { useSpaces, getLastSpaceId, setLastSpaceId } from '../../hooks/useSpaces.js'
import { resolveSpaceForTasks } from '../../lib/spaceLinks.js'
import { todayStr, FOCUS_TYPES } from '../../lib/utils.js'
import toast from 'react-hot-toast'

const STARS = [1, 2, 3, 4, 5]

export default function PostSessionModal({ user, sessionMeta, onClose }) {
  const saveSession = useFocusStore(s => s.saveSession)
  const { activeBlockId, activeBlockTitle, activeTaskNames, activeTaskIds, selectedTaskId, selectedTaskName } = useTimerStore()
  const { spaces } = useSpaces(user?.id)

  // Task names = the picked Pulse task (if any) plus any block tasks.
  const taskNames = [selectedTaskName, ...activeTaskNames].filter(Boolean)
  // Task ids = the picked Pulse task (if any) plus the block's own tasks —
  // both feed resolveSpaceForTasks below and get saved onto the session, so
  // a block session can be traced back to xPM the same as a single-task one.
  const taskIds = [...new Set([selectedTaskId, ...activeTaskIds].filter(Boolean))]
  const taskIdsKey = taskIds.join(',')

  const [feltScore, setFeltScore] = useState(0)
  const [spaceId, setSpaceId] = useState(getLastSpaceId)
  const [spaceSuggested, setSpaceSuggested] = useState(false)
  const spaceTouched = useRef(false) // true once the user picks a company manually

  // If any task in this session is linked to an xPM project (via the same
  // bridge xPM/Pulse use to sync completion), suggest that company
  // automatically — more reliable than guessing from free-text tags. Never
  // overwrites a company the user already picked by hand.
  useEffect(() => {
    if (taskIds.length === 0) return
    let cancelled = false
    resolveSpaceForTasks(taskIds).then((map) => {
      if (cancelled || spaceTouched.current) return
      const resolved = taskIds.map((id) => map.get(String(id))).find(Boolean)
      if (resolved) {
        setSpaceId(resolved)
        setSpaceSuggested(true)
      }
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskIdsKey])
  const [gotDistracted, setGotDistracted] = useState(null)
  const [distractionCount, setDistractionCount] = useState(0)
  const [taskCompleted, setTaskCompleted] = useState(null)
  const [wouldRepeat, setWouldRepeat] = useState(null)
  const [focusType, setFocusType] = useState('Other')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (feltScore === 0) { toast.error('Please rate your focus level'); return }
    setSaving(true)
    const payload = {
      date: todayStr(),
      started_at: sessionMeta?.startedAt || null,
      ended_at: sessionMeta?.endedAt || new Date().toISOString(),
      duration_mins: sessionMeta?.durationMins || 0,
      mode: sessionMeta?.mode || 'custom',
      task_id: taskIds[0] || null,
      task_ids: taskIds,
      focus_type: focusType,
      task_names: taskNames,
      completed: taskCompleted === 'yes',
      time_block_id: activeBlockId || null,
      notes: notes || null,
      felt_score: feltScore,
      got_distracted: gotDistracted === true,
      distraction_count: gotDistracted ? distractionCount : 0,
      task_completed: taskCompleted,
      would_repeat: wouldRepeat,
      space_id: spaceId || null,
    }
    const { error, reward } = await saveSession(user.id, payload)
    setSaving(false)
    if (error) { toast.error('Failed to save session'); return }
    setLastSpaceId(spaceId)
    onClose(reward)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(28,31,51,0.45)' }}>
      <div className="w-full max-w-md rounded-[26px] overflow-hidden" style={{ background: 'var(--surface)', boxShadow: '0 30px 70px rgba(28,31,51,0.30)' }}>

        {/* Header */}
        <div className="px-6 pt-6 pb-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold mb-0.5" style={{ color: 'var(--ink-3)' }}>
              Session finished{sessionMeta?.durationMins ? `, ${sessionMeta.durationMins} min` : ''}
            </p>
            <h3 className="text-[22px] font-bold" style={{ fontFamily: 'var(--font-display)', color: 'var(--ink)', letterSpacing: '-0.02em' }}>
              How did it go?
            </h3>
            {activeBlockTitle && (
              <p className="text-[13px] mt-0.5 truncate" style={{ color: 'var(--ink-3)' }}>{activeBlockTitle}</p>
            )}
          </div>
          <button onClick={onClose} aria-label="Close" className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0" style={{ background: 'var(--canvas)', color: 'var(--ink-2)' }}>
            <span className="material-symbols-rounded" style={{ fontSize: 18 }}>close</span>
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-5 space-y-5 max-h-[70vh] overflow-y-auto">

          {/* Focus quality */}
          <div>
            <label className="block text-[13px] font-semibold mb-2.5" style={{ color: 'var(--ink-2)' }}>
              How focused did you feel?
            </label>
            <div className="flex gap-2">
              {STARS.map(n => (
                <button
                  key={n}
                  onClick={() => setFeltScore(n)}
                  className="flex-1 py-2.5 rounded-xl font-bold text-[15px] tabular-nums transition-all"
                  aria-label={`${n} of 5`}
                  aria-pressed={feltScore === n}
                  style={
                    feltScore === n
                      ? { background: 'var(--ink)', color: '#fff', border: '1.5px solid var(--ink)' }
                      : { background: 'var(--canvas)', color: 'var(--ink-4)', border: '1.5px solid transparent' }
                  }
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="flex justify-between mt-1.5 px-1">
              <span className="text-[12px]" style={{ color: 'var(--ink-3)' }}>Scattered</span>
              <span className="text-[12px]" style={{ color: 'var(--ink-3)' }}>Locked in</span>
            </div>
          </div>

          {/* Distracted? */}
          <div>
            <label className="block text-[13px] font-semibold mb-2.5" style={{ color: 'var(--ink-2)' }}>
              Did you get distracted?
            </label>
            <div className="flex gap-2">
              {[{ v: false, label: 'No' }, { v: true, label: 'Yes' }].map(({ v, label }) => (
                <button
                  key={String(v)}
                  onClick={() => setGotDistracted(v)}
                  className="flex-1 py-2.5 rounded-xl font-bold text-sm transition-all"
                  style={
                    gotDistracted === v
                      ? { background: 'var(--ink)', color: '#fff', border: '1.5px solid var(--ink)' }
                      : { background: 'var(--canvas)', color: 'var(--ink-3)', border: '1.5px solid transparent' }
                  }
                >
                  {label}
                </button>
              ))}
            </div>
            {gotDistracted && (
              <div className="mt-2 flex items-center gap-2">
                <span className="text-xs" style={{ color: 'var(--ink-3)' }}>How many times?</span>
                <input
                  type="number" min="1" max="20"
                  value={distractionCount}
                  onChange={e => setDistractionCount(parseInt(e.target.value) || 0)}
                  className="w-16 rounded-lg px-3 py-1.5 text-sm text-center font-bold"
                  style={{ background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid var(--line-2)' }}
                />
              </div>
            )}
          </div>

          {/* Task completed? */}
          <div>
            <label className="block text-[13px] font-semibold mb-2.5" style={{ color: 'var(--ink-2)' }}>
              Did you complete the task?
            </label>
            <div className="flex gap-2">
              {[{ v: 'yes', label: 'Yes' }, { v: 'partial', label: 'Partly' }, { v: 'no', label: 'No' }].map(({ v, label }) => (
                <button
                  key={v}
                  onClick={() => setTaskCompleted(v)}
                  className="flex-1 py-2.5 rounded-xl font-bold text-sm transition-all"
                  style={
                    taskCompleted === v
                      ? { background: 'var(--ink)', color: '#fff', border: '1.5px solid var(--ink)' }
                      : { background: 'var(--canvas)', color: 'var(--ink-3)', border: '1.5px solid transparent' }
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Would repeat? */}
          <div>
            <label className="block text-[13px] font-semibold mb-2.5" style={{ color: 'var(--ink-2)' }}>
              Would you repeat this block?
            </label>
            <div className="flex gap-2">
              {[{ v: true, label: 'Yes' }, { v: false, label: 'No' }].map(({ v, label }) => (
                <button
                  key={String(v)}
                  onClick={() => setWouldRepeat(v)}
                  className="flex-1 py-2.5 rounded-xl font-bold text-sm transition-all"
                  style={
                    wouldRepeat === v
                      ? { background: 'var(--ink)', color: '#fff', border: '1.5px solid var(--ink)' }
                      : { background: 'var(--canvas)', color: 'var(--ink-3)', border: '1.5px solid transparent' }
                  }
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Focus type */}
          <div>
            <label className="block text-[13px] font-semibold mb-2" style={{ color: 'var(--ink-2)' }}>
              Focus type
            </label>
            <select
              value={focusType}
              onChange={e => setFocusType(e.target.value)}
              className="w-full rounded-xl px-4 py-2.5 text-sm font-medium"
              style={{ background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid var(--line-2)' }}
            >
              {FOCUS_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          {/* Company / space — used by xCompass to attribute this time */}
          {spaces.length > 0 && (
            <div>
              <label className="flex items-center gap-1.5 text-[13px] font-semibold mb-2" style={{ color: 'var(--ink-2)' }}>
                Company
                {spaceSuggested && (
                  <span className="font-normal" style={{ color: 'var(--ink-3)' }}>
                    from the linked task
                  </span>
                )}
              </label>
              <select
                value={spaceId}
                onChange={e => {
                  spaceTouched.current = true
                  setSpaceSuggested(false)
                  setSpaceId(e.target.value)
                }}
                className="w-full rounded-xl px-4 py-2.5 text-sm font-medium"
                style={{ background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid var(--line-2)' }}
              >
                <option value="">Unassigned</option>
                {spaces.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}

          {/* Notes */}
          <div>
            <label className="block text-[13px] font-semibold mb-2" style={{ color: 'var(--ink-2)' }}>
              Notes
            </label>
            <textarea
              value={notes}
              onChange={e => setNotes(e.target.value)}
              placeholder="Wins, blockers, what is next"
              rows={3}
              className="w-full rounded-xl px-4 py-3 text-sm resize-none"
              style={{ background: 'var(--canvas)', color: 'var(--ink)', border: '1px solid var(--line-2)' }}
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 pb-5 flex gap-3">
          <button
            onClick={handleSave}
            disabled={saving || feltScore === 0}
            className="flex-1 py-3 rounded-xl font-bold text-[15px] text-white flex items-center justify-center gap-2 transition-all disabled:opacity-40"
            style={{ background: 'var(--coral)', boxShadow: 'var(--shadow-coral)' }}
          >
            {saving
              ? <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
              : <>Save session</>
            }
          </button>
          <button
            onClick={onClose}
            className="px-5 py-3 rounded-xl font-bold text-sm transition-all"
            style={{ background: 'var(--canvas)', color: 'var(--ink-2)' }}
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  )
}
