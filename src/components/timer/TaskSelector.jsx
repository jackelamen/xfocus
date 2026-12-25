import React from 'react'
import { usePulseTasks } from '../../hooks/usePulseTasks.js'
import { useTimerStore } from '../../store/timerStore.js'

export default function TaskSelector({ user, disabled }) {
  const { tasks } = usePulseTasks(user.id)
  const selectedTaskId = useTimerStore(s => s.selectedTaskId)
  const setSelectedTask = useTimerStore(s => s.setSelectedTask)

  return (
    <label className="relative block w-full">
      <span className="sr-only">Focus task</span>
      <span className="material-symbols-rounded absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style={{ fontSize: 18, color: 'var(--ink-3)' }}>
        task_alt
      </span>
      <select
        value={selectedTaskId || ''}
        disabled={disabled}
        onChange={e => {
          const t = tasks.find(x => x.id === e.target.value)
          setSelectedTask(t || null)
        }}
        className="w-full h-11 appearance-none rounded-xl pl-10 pr-9 text-[14px] font-medium truncate disabled:opacity-60"
        style={{ background: 'var(--surface)', color: selectedTaskId ? 'var(--ink)' : 'var(--ink-2)', border: '1px solid var(--line-2)' }}
      >
        <option value="">No task, just focus</option>
        {tasks.map(t => (
          <option key={t.id} value={t.id}>
            {t.title}{t.priority === 'urgent' ? ' (urgent)' : ''}
          </option>
        ))}
      </select>
      <span className="material-symbols-rounded absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ fontSize: 18, color: 'var(--ink-3)' }}>
        expand_more
      </span>
    </label>
  )
}
