import { useEffect, useRef, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { useAppStore } from '../store/useAppStore'
import ReasonDialog from '../components/ReasonDialog'
import StatusTag from '../components/StatusTag'
import { MOCK_USERS } from '../lib/currentUser'
import {
  assertOperator,
  canViewApply,
  MIN_REASON_LENGTH,
  validateApprovedAmount,
  validateIssueAmount,
  validateLoanInfo,
  type CheckResult,
} from '../lib/rules'
import type { GuaranteeApply, Role, SysUser } from '../types'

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

function asAmount(value: number | ''): number {
  return typeof value === 'number' ? value : Number.NaN
}

type ReasonKind = 'reject' | 'return' | 'terminate' | 'timeout'

const REASON_TITLE: Record<ReasonKind, string> = {
  reject: '驳回',
  return: '退回',
  terminate: '终止',
  timeout: '超时终止',
}

function DetailActions({ apply, me }: { apply: GuaranteeApply; me: SysUser }) {
  const approveByGuarantor = useAppStore((state) => state.approveByGuarantor)
  const rejectByGuarantor = useAppStore((state) => state.rejectByGuarantor)
  const approveByBank = useAppStore((state) => state.approveByBank)
  const returnByBank = useAppStore((state) => state.returnByBank)
  const issueOrder = useAppStore((state) => state.issueOrder)
  const registerLoan = useAppStore((state) => state.registerLoan)
  const terminate = useAppStore((state) => state.terminate)
  const terminateTimeout = useAppStore((state) => state.terminateTimeout)

  const guarantorOk = assertOperator(me, 'guarantor', apply).ok
  const bankOk = assertOperator(me, 'bank', apply).ok
  const showReview = guarantorOk && apply.status === 'PENDING_GUARANTOR'
  const showBank = bankOk && apply.status === 'BANK_REVIEWING'
  const showIssue = guarantorOk && apply.status === 'PENDING_ISSUE'
  const showLoan = guarantorOk && apply.status === 'ISSUED_PENDING_LOAN'

  const [opinion, setOpinion] = useState('')
  const [approved, setApproved] = useState<number | ''>(apply.amount ?? '')
  const [issueOpen, setIssueOpen] = useState(false)
  const [issueAmount, setIssueAmount] = useState<number | ''>(apply.approvedAmount ?? '')
  const [loanOpen, setLoanOpen] = useState(false)
  const [loanDate, setLoanDate] = useState('')
  const [loanAmount, setLoanAmount] = useState<number | ''>('')
  const [loanBank, setLoanBank] = useState('')
  const [reasonKind, setReasonKind] = useState<ReasonKind | null>(null)
  const [error, setError] = useState('')
  const [locked, setLocked] = useState(false)
  const lockedRef = useRef(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const approvedCheck = validateApprovedAmount(asAmount(approved))
  const issueCheck = validateIssueAmount(asAmount(issueAmount), apply.approvedAmount)
  const loanCheck = validateLoanInfo(loanDate, asAmount(loanAmount), loanBank)

  function run(action: () => CheckResult) {
    if (lockedRef.current) return
    lockedRef.current = true
    setLocked(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      lockedRef.current = false
      setLocked(false)
    }, 2000)
    const result = action()
    setError(result.ok ? '' : (result.message ?? ''))
  }

  function onReason(reason: string) {
    const kind = reasonKind
    setReasonKind(null)
    if (kind === 'reject') run(() => rejectByGuarantor(apply.applyId, me, reason))
    if (kind === 'return') run(() => returnByBank(apply.applyId, me, reason))
    if (kind === 'terminate') run(() => terminate(apply.applyId, me, reason))
    if (kind === 'timeout') run(() => terminateTimeout(apply.applyId, me, reason))
  }

  if (!showReview && !showBank && !showIssue && !showLoan) return null

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
      {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

      {showReview ? (
        <div className="space-y-3">
          <label className="block text-sm text-slate-600">
            意见（可选）
            <input
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={opinion}
              onChange={(event) => setOpinion(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
              disabled={locked}
              onClick={() => run(() => approveByGuarantor(apply.applyId, me, opinion))}
            >
              初审通过
            </button>
            <button
              type="button"
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={locked}
              onClick={() => setReasonKind('reject')}
            >
              驳回
            </button>
          </div>
        </div>
      ) : null}

      {showBank ? (
        <div className="space-y-3">
          <label className="block text-sm text-slate-600">
            审批额度（万元）
            <input
              type="number"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={approved}
              onChange={(event) =>
                setApproved(event.target.value === '' ? '' : Number(event.target.value))
              }
            />
          </label>
          {approvedCheck.ok ? null : (
            <p className="text-sm text-red-600">{approvedCheck.message}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
              disabled={locked || !approvedCheck.ok}
              onClick={() =>
                run(() => approveByBank(apply.applyId, me, asAmount(approved)))
              }
            >
              风控通过
            </button>
            <button
              type="button"
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={locked}
              onClick={() => setReasonKind('return')}
            >
              退回
            </button>
          </div>
        </div>
      ) : null}

      {showIssue ? (
        <div className="space-y-3">
          <p className="text-sm text-slate-700">
            银行审批额度：{amountText(apply.approvedAmount)}
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
              disabled={locked}
              onClick={() => {
                setIssueAmount(apply.approvedAmount ?? '')
                setIssueOpen(true)
              }}
            >
              开具担保单
            </button>
            <button
              type="button"
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
              disabled={locked}
              onClick={() => setReasonKind('terminate')}
            >
              终止
            </button>
          </div>
        </div>
      ) : null}

      {showLoan ? (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
            disabled={locked}
            onClick={() => setLoanOpen(true)}
          >
            登记放款
          </button>
          <button
            type="button"
            className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700 disabled:cursor-not-allowed disabled:opacity-50"
            disabled={locked}
            onClick={() => setReasonKind('timeout')}
          >
            超时终止
          </button>
        </div>
      ) : null}

      <ReasonDialog
        open={reasonKind !== null}
        title={reasonKind ? REASON_TITLE[reasonKind] : ''}
        placeholder={`请填写理由，至少 ${MIN_REASON_LENGTH} 个字`}
        minLength={MIN_REASON_LENGTH}
        onCancel={() => setReasonKind(null)}
        onConfirm={onReason}
      />

      {issueOpen ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">开具担保单</h2>
            <p className="mt-2 text-sm text-slate-700">
              银行审批额度：{amountText(apply.approvedAmount)}
            </p>
            <label className="mt-4 block text-sm text-slate-600">
              担保金额（万元）
              <input
                type="number"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
                value={issueAmount}
                onChange={(event) =>
                  setIssueAmount(event.target.value === '' ? '' : Number(event.target.value))
                }
              />
            </label>
            {issueCheck.ok ? null : (
              <p className="mt-2 text-sm text-red-600">{issueCheck.message}</p>
            )}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
                onClick={() => setIssueOpen(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
                disabled={locked || !issueCheck.ok}
                onClick={() => {
                  setIssueOpen(false)
                  run(() => issueOrder(apply.applyId, me, asAmount(issueAmount)))
                }}
              >
                确认
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {loanOpen ? (
        <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-md rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900">登记放款</h2>
            <label className="mt-4 block text-sm text-slate-600">
              放款日期
              <input
                type="date"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
                value={loanDate}
                onChange={(event) => setLoanDate(event.target.value)}
              />
            </label>
            <label className="mt-4 block text-sm text-slate-600">
              放款金额（万元）
              <input
                type="number"
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
                value={loanAmount}
                onChange={(event) =>
                  setLoanAmount(event.target.value === '' ? '' : Number(event.target.value))
                }
              />
            </label>
            <label className="mt-4 block text-sm text-slate-600">
              放款银行
              <input
                className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
                value={loanBank}
                onChange={(event) => setLoanBank(event.target.value)}
              />
            </label>
            {loanCheck.ok ? null : (
              <p className="mt-2 text-sm text-red-600">{loanCheck.message}</p>
            )}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
                onClick={() => setLoanOpen(false)}
              >
                取消
              </button>
              <button
                type="button"
                className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
                disabled={locked || !loanCheck.ok}
                onClick={() => {
                  setLoanOpen(false)
                  run(() =>
                    registerLoan(apply.applyId, me, loanDate, asAmount(loanAmount), loanBank),
                  )
                }}
              >
                确认
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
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

  if (!visible || !me) {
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

      <div id="actions">
        <DetailActions key={visible.applyId} apply={visible} me={me} />
      </div>
    </div>
  )
}
