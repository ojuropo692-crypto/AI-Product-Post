import { ACTION } from '../lib/rules'
import type { ApplyEvent } from '../types'

function show(value: string | number | null | undefined): string {
  if (value == null || value === '') return '—'
  return String(value)
}

function formatTime(time: string | null | undefined): string {
  if (!time) return '—'
  return new Date(time).toLocaleString('zh-CN')
}

function isDangerAction(action: string): boolean {
  return (
    action === ACTION.REJECT ||
    action === ACTION.RETURN ||
    action === ACTION.TERMINATE ||
    action === '超时终止'
  )
}

interface TimelineProps {
  events: ApplyEvent[]
}

export default function Timeline({ events }: TimelineProps) {
  const records = [...events].sort((a, b) => a.time.localeCompare(b.time))

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="text-base font-bold text-slate-900">流转记录</h2>
      {records.length === 0 ? (
        <p className="mt-4 text-sm text-slate-900">—</p>
      ) : (
        <ul className="mt-4 space-y-3 text-sm">
          {records.map((event) => (
            <li key={event.eventId} className="border-b border-slate-100 pb-3">
              <div className={isDangerAction(event.action) ? 'text-red-600' : 'text-slate-900'}>
                {show(event.stage)} / {show(event.action)} / {show(event.operatorId)} /{' '}
                {show(event.opinion)} / {formatTime(event.time)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
