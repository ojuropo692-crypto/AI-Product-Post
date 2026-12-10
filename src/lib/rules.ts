import type {
  ApplyEvent,
  ApplyStatus,
  GuaranteeApply,
  Role,
  SysUser,
} from '../types'

export interface CheckResult {
  ok: boolean
  message?: string
}

// PRD（六）2.5 R5：已开单待贷款的时限。具体天数业务未确认，15 只是占位。
export const ISSUED_TIMEOUT_DAYS = 15
export const MIN_REASON_LENGTH = 5

export const STAGE = {
  APPLY: '企业申请',
  REVIEW: '初审',
  BANK: '银行风控',
  ISSUE: '开单',
  LOAN: '放款登记',
} as const

export const ACTION = {
  SAVE: '保存',
  SUBMIT: '提交',
  RESUBMIT: '重新提交',
  PASS: '通过',
  REJECT: '驳回',
  RETURN: '退回',
  WITHDRAW: '撤回',
  ISSUE: '开具担保单',
  TERMINATE: '终止',
  LOAN: '登记放款',
} as const

const BANK_VISIBLE: ApplyStatus[] = [
  'BANK_REVIEWING',
  'PENDING_ISSUE',
  'ISSUED_PENDING_LOAN',
  'CLOSED',
]

// PRD（五）1.3.2、流转表第 1/5 条：企业与联系人、金额/用途/期限、执照与报表齐全才可提交。
export function validateSubmit(apply: GuaranteeApply): CheckResult {
  const attachments = apply.attachments ?? []
  if (
    !apply.enterpriseId.trim() ||
    !apply.contactName.trim() ||
    !(apply.amount > 0) ||
    !apply.purpose.trim() ||
    !(apply.termMonths > 0) ||
    attachments.length < 2
  ) {
    return { ok: false, message: '必填项不齐全' }
  }
  return { ok: true }
}

// PRD（六）2.3 R3：驳回、退回、撤回、终止的意见必填。PRD 未写死字数，本期最低 5 个字。
export function validateReason(reason: string): CheckResult {
  if (reason.trim().length < MIN_REASON_LENGTH) {
    return { ok: false, message: `理由至少 ${MIN_REASON_LENGTH} 个字` }
  }
  return { ok: true }
}

// PRD（五）4.3.1、（六）2.1 R1：担保金额不得超过银行审批通过金额。
export function validateIssueAmount(
  amount: number,
  approvedAmount?: number,
): CheckResult {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, message: '担保金额须大于 0' }
  }
  if (approvedAmount == null || !Number.isFinite(approvedAmount)) {
    return { ok: false, message: '缺少银行审批通过金额' }
  }
  if (amount > approvedAmount) {
    return { ok: false, message: '担保金额不能超过银行审批通过金额' }
  }
  return { ok: true }
}

// PRD（五）5.3.1：实际放款日期、实际放款金额、放款银行三项必填。
export function validateLoanInfo(
  loanDate: string,
  loanAmount: number,
  loanBank: string,
): CheckResult {
  if (!loanDate.trim() || !loanBank.trim() || !Number.isFinite(loanAmount) || loanAmount <= 0) {
    return { ok: false, message: '请填写实际放款日期、实际放款金额和放款银行' }
  }
  return { ok: true }
}

// PRD（五）3.3.3：银行审批通过金额是后续开单上限，通过时必须给出。
export function validateApprovedAmount(amount: number): CheckResult {
  if (!Number.isFinite(amount) || amount <= 0) {
    return { ok: false, message: '请填写银行审批通过金额' }
  }
  return { ok: true }
}

// PRD（六）2.5 R5、状态机补充迁移第 12 条：超过 ISSUED_TIMEOUT_DAYS 未推进才可超时终止。
export function validateIssuedTimeout(sinceIso: string, nowIso: string): CheckResult {
  const since = new Date(sinceIso).getTime()
  const now = new Date(nowIso).getTime()
  if (Number.isNaN(since) || Number.isNaN(now)) {
    return { ok: false, message: '无法计算已开单待贷款时长' }
  }
  const days = (now - since) / (24 * 60 * 60 * 1000)
  if (days <= ISSUED_TIMEOUT_DAYS) {
    return { ok: false, message: `未超过 ${ISSUED_TIMEOUT_DAYS} 天，不能超时终止` }
  }
  return { ok: true }
}

// PRD（四）流转第 4 条、（一）7.3：看本轮初审是否已有「通过」或「驳回」。重新提交之后另起一轮。
export function guarantorOpinionSubmitted(events: ApplyEvent[], applyId: string): boolean {
  const mine = events
    .filter((event) => event.applyId === applyId)
    .sort((a, b) => (a.time < b.time ? 1 : a.time > b.time ? -1 : 0))
  for (const event of mine) {
    if (event.action === ACTION.SUBMIT || event.action === ACTION.RESUBMIT) return false
    if (event.stage === STAGE.REVIEW && (event.action === ACTION.PASS || event.action === ACTION.REJECT)) {
      return true
    }
  }
  return false
}

// PRD（五）1.3.3、（四）5：待担保初审且担保方未出意见，或待补充资料，才可撤回。
export function canWithdraw(
  apply: GuaranteeApply,
  hasGuarantorOpinion: boolean,
): CheckResult {
  if (apply.status === 'NEED_SUPPLEMENT') return { ok: true }
  if (apply.status === 'PENDING_GUARANTOR') {
    if (hasGuarantorOpinion) {
      return { ok: false, message: '担保方已提交审批意见，不能撤回' }
    }
    return { ok: true }
  }
  if (BANK_VISIBLE.includes(apply.status)) {
    return {
      ok: false,
      message: '已进入银行风控环节，如需中止请联系担保方申请终止',
    }
  }
  return { ok: false, message: '当前状态不可撤回' }
}

// PRD（四）状态清单可见范围、（五）6.2。已撤回是否「曾推送至本行」单据上看不出来，银行暂不可见已撤回。
export function canViewApply(apply: GuaranteeApply, user: SysUser): CheckResult {
  if (user.userType === 'enterprise') {
    if (user.enterpriseId && user.enterpriseId === apply.enterpriseId) return { ok: true }
    return { ok: false, message: '无查看权限' }
  }
  if (user.userType === 'guarantor') {
    if (apply.status === 'DRAFT') return { ok: false, message: '无查看权限' }
    return { ok: true }
  }
  if (BANK_VISIBLE.includes(apply.status)) return { ok: true }
  return { ok: false, message: '无查看权限' }
}

// PRD（五）1.3.4：同一企业有未结束单据时不允许新申请。未结束 = 不是业务结束，也不是已撤回。
export function hasActiveApply(applies: GuaranteeApply[], enterpriseId: string): CheckResult {
  const active = applies.some(
    (apply) =>
      apply.enterpriseId === enterpriseId &&
      apply.status !== 'CLOSED' &&
      apply.status !== 'WITHDRAWN',
  )
  if (active) return { ok: false, message: '已在进行申请' }
  return { ok: true }
}

// PRD（四）5.禁止动作：非本角色操作拒绝。企业用户还须是本企业单据。
export function assertOperator(
  operator: SysUser,
  role: Role,
  apply?: GuaranteeApply,
): CheckResult {
  if (operator.userType !== role) {
    return { ok: false, message: '非本角色操作' }
  }
  if (role === 'enterprise') {
    if (!operator.enterpriseId || (apply && operator.enterpriseId !== apply.enterpriseId)) {
      return { ok: false, message: '只能操作本企业单据' }
    }
  }
  return { ok: true }
}
