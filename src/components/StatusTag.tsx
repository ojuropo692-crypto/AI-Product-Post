import type { ApplyStatus } from '../types'

const STATUS_META: Record<ApplyStatus, { label: string; className: string }> = {
  DRAFT: {
    label: '草稿',
    className: 'bg-slate-100 text-slate-700',
  },
  PENDING_GUARANTOR: {
    label: '待担保初审',
    className: 'bg-blue-100 text-blue-700',
  },
  NEED_SUPPLEMENT: {
    label: '待补充资料',
    className: 'bg-orange-100 text-orange-700',
  },
  BANK_REVIEWING: {
    label: '银行风控中',
    className: 'bg-purple-100 text-purple-700',
  },
  PENDING_ISSUE: {
    label: '已通过待开担保单',
    className: 'bg-indigo-100 text-indigo-700',
  },
  ISSUED_PENDING_LOAN: {
    label: '已开单待贷款',
    className: 'bg-yellow-100 text-yellow-800',
  },
  CLOSED: {
    label: '业务结束',
    className: 'bg-green-100 text-green-700',
  },
  WITHDRAWN: {
    label: '已撤回',
    className: 'bg-gray-200 text-gray-600',
  },
}

const CLOSED_RESULT_META: Record<
  'done' | 'terminated',
  { label: string; className: string }
> = {
  done: {
    label: '业务结束（完成）',
    className: 'bg-green-100 text-green-700',
  },
  terminated: {
    label: '业务结束（终止）',
    className: 'bg-red-100 text-red-700',
  },
}

interface StatusTagProps {
  status: ApplyStatus
  closedResult?: 'done' | 'terminated'
}

export default function StatusTag({ status, closedResult }: StatusTagProps) {
  const meta =
    status === 'CLOSED' && closedResult
      ? CLOSED_RESULT_META[closedResult]
      : STATUS_META[status]

  return (
    <span
      className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${meta.className}`}
    >
      {meta.label}
    </span>
  )
}
