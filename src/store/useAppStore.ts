import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  ACTION,
  STAGE,
  assertOperator,
  canWithdraw,
  guarantorOpinionSubmitted,
  hasActiveApply,
  validateApprovedAmount,
  validateIssueAmount,
  validateIssuedTimeout,
  validateLoanInfo,
  validateReason,
  validateSubmit,
  type CheckResult,
} from '../lib/rules'
import type {
  ApplyEvent,
  GuaranteeApply,
  GuaranteeOrder,
  LoanRecord,
  SysUser,
} from '../types'

// 状态只在这些 action 里改。页面以后只负责显示和调用。

export interface AppState {
  applies: GuaranteeApply[]
  events: ApplyEvent[]
  orders: GuaranteeOrder[]
  loanRecords: LoanRecord[]
  createApply: (operator: SysUser) => CheckResult
  saveDraft: (applyId: string, operator: SysUser) => CheckResult
  updateDraft: (applyId: string, operator: SysUser,
    patch: Partial<Pick<GuaranteeApply,
      'contactName'|'amount'|'purpose'|'termMonths'|'attachments'>>) => CheckResult
  submit: (applyId: string, operator: SysUser) => CheckResult
  approveByGuarantor: (applyId: string, operator: SysUser, opinion?: string) => CheckResult
  rejectByGuarantor: (applyId: string, operator: SysUser, reason: string) => CheckResult
  resubmit: (applyId: string, operator: SysUser) => CheckResult
  withdraw: (applyId: string, operator: SysUser, reason: string) => CheckResult
  approveByBank: (
    applyId: string,
    operator: SysUser,
    approvedAmount: number,
    opinion?: string,
  ) => CheckResult
  returnByBank: (applyId: string, operator: SysUser, reason: string) => CheckResult
  issueOrder: (applyId: string, operator: SysUser, amount: number) => CheckResult
  registerLoan: (
    applyId: string,
    operator: SysUser,
    loanDate: string,
    loanAmount: number,
    loanBank: string,
  ) => CheckResult
  terminate: (applyId: string, operator: SysUser, reason: string) => CheckResult
  terminateTimeout: (applyId: string, operator: SysUser, reason: string) => CheckResult
}

const SEED_APPLIES: GuaranteeApply[] = [
  {
    applyId: 'apply-draft',
    enterpriseId: 'ent-001',
    status: 'DRAFT',
    version: 1,
    contactName: '张三',
    amount: 50,
    purpose: '采购原材料',
    termMonths: 6,
    attachments: ['营业执照.pdf', '财务报表.pdf'],
    createdAt: '2026-12-08T02:00:00.000Z',
    updatedAt: '2026-12-08T02:00:00.000Z',
  },
  {
    applyId: 'apply-pending',
    enterpriseId: 'ent-002',
    status: 'PENDING_GUARANTOR',
    version: 1,
    contactName: '李四',
    amount: 80,
    purpose: '补充流动资金',
    termMonths: 12,
    attachments: ['营业执照.pdf', '财务报表.pdf'],
    createdAt: '2026-12-07T02:00:00.000Z',
    updatedAt: '2026-12-07T03:00:00.000Z',
  },
  {
    applyId: 'apply-issued',
    enterpriseId: 'ent-003',
    status: 'ISSUED_PENDING_LOAN',
    version: 1,
    approvedAmount: 100,
    contactName: '王五',
    amount: 100,
    purpose: '设备采购',
    termMonths: 9,
    attachments: ['营业执照.pdf', '财务报表.pdf'],
    everPushedToBank: true,
    createdAt: '2026-12-01T01:00:00.000Z',
    updatedAt: '2026-12-03T02:00:00.000Z',
  },
]

const SEED_EVENTS: ApplyEvent[] = [
  {
    eventId: 'evt-issued-1',
    applyId: 'apply-issued',
    operatorId: 'u-ent-003',
    stage: '企业申请',
    action: '提交',
    opinion: '',
    time: '2026-12-01T02:00:00.000Z',
  },
  {
    eventId: 'evt-issued-2',
    applyId: 'apply-issued',
    operatorId: 'u-gua',
    stage: '初审',
    action: '通过',
    opinion: '资料齐全',
    time: '2026-12-02T02:00:00.000Z',
  },
  {
    eventId: 'evt-issued-2b',
    applyId: 'apply-issued',
    operatorId: 'u-bank',
    stage: '银行风控',
    action: '通过',
    opinion: '风控通过，额度 100 万元',
    time: '2026-12-02T08:00:00.000Z',
  },
  {
    eventId: 'evt-issued-3',
    applyId: 'apply-issued',
    operatorId: 'u-gua',
    stage: '开单',
    action: '开具担保单',
    opinion: '',
    time: '2026-12-03T02:00:00.000Z',
  },
]

const SEED_ORDERS: GuaranteeOrder[] = [
  {
    guaranteeOrderId: 'order-issued',
    applyId: 'apply-issued',
    status: '已开单',
    amount: 80,
    time: '2026-12-03T02:00:00.000Z',
  },
]

function reject(message = '操作被拒绝'): CheckResult {
  console.warn(message)
  return { ok: false, message }
}

function ok(): CheckResult {
  return { ok: true }
}

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`
}

function makeEvent(
  applyId: string,
  operatorId: string,
  stage: string,
  action: string,
  opinion: string,
  time: string,
): ApplyEvent {
  return {
    eventId: uid('evt'),
    applyId,
    operatorId,
    stage,
    action,
    opinion,
    time,
  }
}

function findApply(applies: GuaranteeApply[], applyId: string): GuaranteeApply | undefined {
  return applies.find((apply) => apply.applyId === applyId)
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      applies: SEED_APPLIES,
      events: SEED_EVENTS,
      orders: SEED_ORDERS,
      loanRecords: [],

      createApply: (operator) => {
        const who = assertOperator(operator, 'enterprise')
        if (!who.ok) return reject(who.message)
        const active = hasActiveApply(get().applies, operator.enterpriseId ?? '')
        if (!active.ok) return reject(active.message)
        const now = new Date().toISOString()
        const apply: GuaranteeApply = {
          applyId: uid('apply'),
          enterpriseId: operator.enterpriseId ?? '',
          status: 'DRAFT',
          version: 1,
          contactName: '',
          amount: 0,
          purpose: '',
          termMonths: 0,
          attachments: [],
          createdAt: now,
          updatedAt: now,
        }
        let applied = false
        set((state) => {
          if (!hasActiveApply(state.applies, apply.enterpriseId).ok) return state
          applied = true
          return {
            ...state,
            applies: [...state.applies, apply],
            events: [
              ...state.events,
              makeEvent(apply.applyId, operator.userId, '企业申请', '保存', '', now),
            ],
          }
        })
        if (!applied) return reject('已在进行申请')
        return ok()
      },

      saveDraft: (applyId, operator) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'enterprise', apply)
        if (!who.ok) return reject(who.message)
        if (apply.status !== 'DRAFT') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'DRAFT') return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId ? { ...item, updatedAt: now } : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '企业申请', '保存', '', now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      updateDraft: (applyId, operator, patch) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'enterprise', apply)
        if (!who.ok) return reject(who.message)
        if (apply.status !== 'DRAFT' && apply.status !== 'NEED_SUPPLEMENT') {
          return reject('该单据已被处理')
        }
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || (current.status !== 'DRAFT' && current.status !== 'NEED_SUPPLEMENT')) {
            return state
          }
          const still = assertOperator(operator, 'enterprise', current)
          if (!still.ok) return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId ? { ...item, ...patch, updatedAt: now } : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, STAGE.APPLY, ACTION.SAVE, '', now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      submit: (applyId, operator) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'enterprise', apply)
        if (!who.ok) return reject(who.message)
        const form = validateSubmit(apply)
        if (!form.ok) return reject(form.message)
        if (apply.status !== 'DRAFT') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'DRAFT') return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? { ...item, status: 'PENDING_GUARANTOR', updatedAt: now }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '企业申请', '提交', '', now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      approveByGuarantor: (applyId, operator, opinion = '') => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'guarantor', apply)
        if (!who.ok) return reject(who.message)
        if (apply.status !== 'PENDING_GUARANTOR') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'PENDING_GUARANTOR') return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? { ...item, status: 'BANK_REVIEWING', everPushedToBank: true, updatedAt: now }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '初审', '通过', opinion, now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      rejectByGuarantor: (applyId, operator, reason) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'guarantor', apply)
        if (!who.ok) return reject(who.message)
        const reasonCheck = validateReason(reason)
        if (!reasonCheck.ok) return reject(reasonCheck.message)
        if (apply.status !== 'PENDING_GUARANTOR') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'PENDING_GUARANTOR') return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? { ...item, status: 'NEED_SUPPLEMENT', updatedAt: now }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '初审', '驳回', reason.trim(), now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      resubmit: (applyId, operator) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'enterprise', apply)
        if (!who.ok) return reject(who.message)
        const form = validateSubmit(apply)
        if (!form.ok) return reject(form.message)
        if (apply.status !== 'NEED_SUPPLEMENT') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'NEED_SUPPLEMENT') return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? {
                    ...item,
                    status: 'PENDING_GUARANTOR',
                    version: item.version + 1,
                    updatedAt: now,
                  }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '企业申请', '重新提交', '', now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      withdraw: (applyId, operator, reason) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'enterprise', apply)
        if (!who.ok) return reject(who.message)
        const allowed = canWithdraw(
          apply,
          guarantorOpinionSubmitted(get().events, applyId),
        )
        if (!allowed.ok) return reject(allowed.message)
        const reasonCheck = validateReason(reason)
        if (!reasonCheck.ok) return reject(reasonCheck.message)
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current) return state
          const still = canWithdraw(current, guarantorOpinionSubmitted(state.events, applyId))
          if (!still.ok) return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? { ...item, status: 'WITHDRAWN', updatedAt: now }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '企业申请', '撤回', reason.trim(), now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      approveByBank: (applyId, operator, approvedAmount, opinion = '') => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'bank', apply)
        if (!who.ok) return reject(who.message)
        const amountCheck = validateApprovedAmount(approvedAmount)
        if (!amountCheck.ok) return reject(amountCheck.message)
        if (apply.status !== 'BANK_REVIEWING') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'BANK_REVIEWING') return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? {
                    ...item,
                    status: 'PENDING_ISSUE',
                    approvedAmount,
                    updatedAt: now,
                  }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '银行风控', '通过', opinion, now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      returnByBank: (applyId, operator, reason) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'bank', apply)
        if (!who.ok) return reject(who.message)
        const reasonCheck = validateReason(reason)
        if (!reasonCheck.ok) return reject(reasonCheck.message)
        if (apply.status !== 'BANK_REVIEWING') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'BANK_REVIEWING') return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? { ...item, status: 'PENDING_GUARANTOR', updatedAt: now }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '银行风控', '退回', reason.trim(), now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      issueOrder: (applyId, operator, amount) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'guarantor', apply)
        if (!who.ok) return reject(who.message)
        const amountCheck = validateIssueAmount(amount, apply.approvedAmount)
        if (!amountCheck.ok) return reject(amountCheck.message)
        if (apply.status !== 'PENDING_ISSUE') return reject('该单据已被处理')
        const now = new Date().toISOString()
        const order: GuaranteeOrder = {
          guaranteeOrderId: uid('order'),
          applyId,
          status: '已开单',
          amount,
          time: now,
        }
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'PENDING_ISSUE') return state
          const again = validateIssueAmount(amount, current.approvedAmount)
          if (!again.ok) return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? { ...item, status: 'ISSUED_PENDING_LOAN', updatedAt: now }
                : item,
            ),
            orders: [...state.orders, order],
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '开单', '开具担保单', '', now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      registerLoan: (applyId, operator, loanDate, loanAmount, loanBank) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'guarantor', apply)
        if (!who.ok) return reject(who.message)
        const loanCheck = validateLoanInfo(loanDate, loanAmount, loanBank)
        if (!loanCheck.ok) return reject(loanCheck.message)
        const order = get().orders.find((item) => item.applyId === applyId)
        if (!order) return reject('未找到担保单，不能登记放款')
        if (apply.status !== 'ISSUED_PENDING_LOAN') return reject('该单据已被处理')
        const now = new Date().toISOString()
        const record: LoanRecord = {
          loanRecordId: uid('loan'),
          guaranteeOrderId: order.guaranteeOrderId,
          loanDate: loanDate.trim(),
          loanAmount,
          loanBank: loanBank.trim(),
        }
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          const currentOrder = state.orders.find((item) => item.applyId === applyId)
          if (!current || current.status !== 'ISSUED_PENDING_LOAN' || !currentOrder) return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? { ...item, status: 'CLOSED', closedResult: 'done', updatedAt: now }
                : item,
            ),
            loanRecords: [
              ...state.loanRecords,
              { ...record, guaranteeOrderId: currentOrder.guaranteeOrderId },
            ],
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '放款登记', '登记放款', '', now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      terminate: (applyId, operator, reason) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'guarantor', apply)
        if (!who.ok) return reject(who.message)
        const reasonCheck = validateReason(reason)
        if (!reasonCheck.ok) return reject(reasonCheck.message)
        if (apply.status !== 'PENDING_ISSUE') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          if (!current || current.status !== 'PENDING_ISSUE') return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? {
                    ...item,
                    status: 'CLOSED',
                    closedResult: 'terminated',
                    closedReason: reason.trim(),
                    closedBy: operator.userId,
                    closedAt: now,
                    updatedAt: now,
                  }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '开单', '终止', reason.trim(), now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },

      terminateTimeout: (applyId, operator, reason) => {
        const apply = findApply(get().applies, applyId)
        if (!apply) return reject('单据不存在')
        const who = assertOperator(operator, 'guarantor', apply)
        if (!who.ok) return reject(who.message)
        const reasonCheck = validateReason(reason)
        if (!reasonCheck.ok) return reject(reasonCheck.message)
        const order = get().orders.find((item) => item.applyId === applyId)
        if (!order) return reject('未找到担保单，不能超时终止')
        const timeout = validateIssuedTimeout(order.time, new Date().toISOString())
        if (!timeout.ok) return reject(timeout.message)
        if (apply.status !== 'ISSUED_PENDING_LOAN') return reject('该单据已被处理')
        const now = new Date().toISOString()
        let applied = false
        set((state) => {
          const current = findApply(state.applies, applyId)
          const currentOrder = state.orders.find((item) => item.applyId === applyId)
          if (!current || current.status !== 'ISSUED_PENDING_LOAN' || !currentOrder) return state
          const still = validateIssuedTimeout(currentOrder.time, now)
          if (!still.ok) return state
          applied = true
          return {
            ...state,
            applies: state.applies.map((item) =>
              item.applyId === applyId
                ? {
                    ...item,
                    status: 'CLOSED',
                    closedResult: 'terminated',
                    closedReason: reason.trim(),
                    closedBy: operator.userId,
                    closedAt: now,
                    updatedAt: now,
                  }
                : item,
            ),
            events: [
              ...state.events,
              makeEvent(applyId, operator.userId, '开单', '超时终止', reason.trim(), now),
            ],
          }
        })
        if (!applied) return reject('该单据已被处理')
        return ok()
      },
    }),
    {
      name: 'gz_app',
      version: 1,
      migrate: (persisted: any, version: number) => {
        if (version !== 1) return undefined   // 丢弃旧结构，回落种子数据
        return persisted
      },
    },
  ),
)
