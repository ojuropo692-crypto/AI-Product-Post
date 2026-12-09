import { useEffect, useRef, useState } from 'react'
import ReasonDialog from '../../components/ReasonDialog'
import { MOCK_USERS } from '../../lib/currentUser'
import { MIN_REASON_LENGTH } from '../../lib/rules'
import { useAppStore } from '../../store/useAppStore'

export default function ApplyForm() {
  const me = MOCK_USERS.enterprise
  const [contactName, setContactName] = useState('')
  const [amount, setAmount] = useState<number | ''>('')
  const [purpose, setPurpose] = useState('')
  const [termMonths, setTermMonths] = useState<number | ''>('')
  // 下标 0 是营业执照，下标 1 是财务报表。只存文件名。
  const [attachments, setAttachments] = useState<string[]>(['', ''])
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [reasonOpen, setReasonOpen] = useState(false)
  const submitTimer = useRef<number | undefined>(undefined)

  const applies = useAppStore((state) => state.applies)
  const updateDraft = useAppStore((state) => state.updateDraft)
  const submit = useAppStore((state) => state.submit)
  const createApply = useAppStore((state) => state.createApply)
  const withdraw = useAppStore((state) => state.withdraw)

  const openApply = applies.find(
    (apply) =>
      apply.enterpriseId === me.enterpriseId &&
      apply.status !== 'CLOSED' &&
      apply.status !== 'WITHDRAWN',
  )

  useEffect(() => {
    const current = useAppStore.getState().applies.find(
      (apply) =>
        apply.enterpriseId === me.enterpriseId &&
        apply.status !== 'CLOSED' &&
        apply.status !== 'WITHDRAWN',
    )
    if (!current) {
      const result = createApply(me)
      if (!result.ok) setError(result.message ?? '')
      return
    }
    setContactName(current.contactName ?? '')
    setAmount(typeof current.amount === 'number' ? current.amount : '')
    setPurpose(current.purpose ?? '')
    setTermMonths(typeof current.termMonths === 'number' ? current.termMonths : '')
    setAttachments([current.attachments?.[0] ?? '', current.attachments?.[1] ?? ''])
  }, [createApply, me, openApply?.applyId, openApply?.updatedAt])

  useEffect(() => {
    return () => window.clearTimeout(submitTimer.current)
  }, [])

  function setAttachment(index: 0 | 1, fileName: string) {
    setAttachments((current) => {
      const next = [current[0] ?? '', current[1] ?? '']
      next[index] = fileName
      return next
    })
  }

  function readNumber(value: string): number | '' {
    return value === '' ? '' : Number(value)
  }

  function draftPatch() {
    return {
      contactName,
      amount: typeof amount === 'number' ? amount : 0,
      purpose,
      termMonths: typeof termMonths === 'number' ? termMonths : 0,
      attachments,
    }
  }

  function onSave() {
    if (!openApply) return
    const result = updateDraft(openApply.applyId, me, draftPatch())
    setError(result.ok ? '' : (result.message ?? ''))
  }

  function onSubmit() {
    if (!openApply || submitting) return
    setSubmitting(true)
    window.clearTimeout(submitTimer.current)
    submitTimer.current = window.setTimeout(() => setSubmitting(false), 2000)
    const saved = updateDraft(openApply.applyId, me, draftPatch())
    if (!saved.ok) {
      setError(saved.message ?? '')
      return
    }
    const result = submit(openApply.applyId, me)
    setError(result.ok ? '' : (result.message ?? ''))
  }

  function onWithdraw(reason: string) {
    setReasonOpen(false)
    if (!openApply) return
    const result = withdraw(openApply.applyId, me, reason)
    setError(result.ok ? '' : (result.message ?? ''))
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <h1 className="text-xl font-bold text-slate-900">担保业务申请</h1>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">1. 企业与联系人信息</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-sm text-slate-600">企业名称</div>
            <p className="mt-1 text-sm text-slate-900">—</p>
          </div>
          <label className="block text-sm text-slate-600">
            联系人
            <input
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={contactName}
              onChange={(event) => setContactName(event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">2. 担保申请详情</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-slate-600">
            申请金额（万元）
            <input
              type="number"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={amount}
              onChange={(event) => setAmount(readNumber(event.target.value))}
            />
          </label>
          <label className="block text-sm text-slate-600">
            期望期限（月）
            <input
              type="number"
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={termMonths}
              onChange={(event) => setTermMonths(readNumber(event.target.value))}
            />
          </label>
          <label className="block text-sm text-slate-600 sm:col-span-2">
            借款用途
            <input
              className="mt-1 w-full rounded border border-slate-300 px-3 py-2 text-slate-900"
              value={purpose}
              onChange={(event) => setPurpose(event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-base font-bold text-slate-900">3. 资质与报表上传</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <div className="text-sm text-slate-600">营业执照</div>
            <label className="mt-1 inline-block cursor-pointer rounded border border-slate-300 px-3 py-2 text-sm text-slate-700">
              选择文件
              <input
                type="file"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) setAttachment(0, file.name)
                }}
              />
            </label>
            {attachments[0] ? (
              <p className="mt-2 text-sm text-slate-900">{attachments[0]}</p>
            ) : null}
          </div>
          <div>
            <div className="text-sm text-slate-600">财务报表</div>
            <label className="mt-1 inline-block cursor-pointer rounded border border-slate-300 px-3 py-2 text-sm text-slate-700">
              选择文件
              <input
                type="file"
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) setAttachment(1, file.name)
                }}
              />
            </label>
            {attachments[1] ? (
              <p className="mt-2 text-sm text-slate-900">{attachments[1]}</p>
            ) : null}
          </div>
        </div>
      </section>

      {error ? <p className="text-right text-sm text-red-600">{error}</p> : null}

      <div className="flex justify-end gap-3">
        <button
          type="button"
          className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
          onClick={onSave}
        >
          保存草稿
        </button>
        <button
          type="button"
          className="rounded bg-blue-600 px-4 py-2 text-sm text-white disabled:cursor-not-allowed disabled:opacity-50"
          disabled={submitting}
          onClick={onSubmit}
        >
          提交
        </button>
        <button
          type="button"
          className="rounded border border-slate-300 bg-white px-4 py-2 text-sm text-slate-700"
          onClick={() => setReasonOpen(true)}
        >
          撤回
        </button>
      </div>

      <ReasonDialog
        open={reasonOpen}
        title="撤回"
        placeholder="请填写撤回原因"
        minLength={MIN_REASON_LENGTH}
        onCancel={() => setReasonOpen(false)}
        onConfirm={onWithdraw}
      />
    </div>
  )
}
