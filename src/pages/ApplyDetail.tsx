import { Link, useLocation, useParams } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import StatusTag from '../components/StatusTag'
import { MOCK_USERS } from '../lib/currentUser'
import { canViewApply } from '../lib/rules'
import type { Role } from '../types'

function show(value: string | number | null | undefined): string {
  if (value == null || value === '') return '—'
  return String(value)
}

function amountText(amount: number | null | undefined): string {
  if (amount == null) return '—'
  return `${amount} 万元`
}

function termText(months: number | null | undefined): string {
  if (months == null) return '—'
  return `${months} 个月`
}

function formatTime(time: string | null | undefined): string {
  if (!time) return '—'
  return new Date(time).toLocaleString('zh-CN')
}

export default function ApplyDetail() {
  const { pathname } = useLocation()
  const role = (pathname.split('/')[1] || 'enterprise') as Role
  const me = MOCK_USERS[role]
  const { id } = useParams()
  const applies = useAppStore((state) => state.applies)
  const events = useAppStore((state) => state.events)
  const apply = applies.find((item) => item.applyId === id)
  const visible = apply && me && canViewApply(apply, me).ok ? apply : undefined

  if (!visible) {
    return (
      <div className="mx-auto max-w-3xl rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-slate-700">单号不存在或无查看权限</p>
        <Link to={`/${role}`} className="mt-4 inline-block text-sm text-blue-600">
          返回待办
        </Link>
      </div>
    )
  }

  const records = events
    .filter((event) => event.applyId === visible.applyId)
    .sort((a, b) => a.time.localeCompare(b.time))

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-xl font-bold text-slate-900">{visible.applyId}</h1>
          <StatusTag status={visible.status} closedResult={visible.closedResult} />
        </div>
        <Link to={`/${role}`} className="text-sm text-blue-600">
          返回待办
        </Link>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">申请信息</h2>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 text-sm">
          <div>
            <dt className="text-slate-500">企业ID</dt>
            <dd className="mt-1 text-slate-900">{show(visible.enterpriseId)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">联系人</dt>
            <dd className="mt-1 text-slate-900">{show(visible.contactName)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">申请金额</dt>
            <dd className="mt-1 text-slate-900">{amountText(visible.amount)}</dd>
          </div>
          <div>
            <dt className="text-slate-500">期限</dt>
            <dd className="mt-1 text-slate-900">{termText(visible.termMonths)}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">借款用途</dt>
            <dd className="mt-1 text-slate-900">{show(visible.purpose)}</dd>
          </div>
        </dl>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">附件</h2>
        {(visible.attachments ?? []).length === 0 ? (
          <p className="mt-4 text-sm text-slate-900">—</p>
        ) : (
          <ul className="mt-4 space-y-1 text-sm text-slate-900">
            {(visible.attachments ?? []).map((name, index) => (
              <li key={`${name}-${index}`}>{show(name)}</li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">流转记录</h2>
        {records.length === 0 ? (
          <p className="mt-4 text-sm text-slate-900">—</p>
        ) : (
          <ul className="mt-4 space-y-3 text-sm">
            {records.map((event) => (
              <li key={event.eventId} className="border-b border-slate-100 pb-3">
                <div className="text-slate-900">
                  {show(event.stage)} / {show(event.action)} / {show(event.operatorId)} /{' '}
                  {show(event.opinion)} / {formatTime(event.time)}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div id="actions" />
    </div>
  )
}
