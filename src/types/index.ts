// types/index.ts
// 本期只做角色级权限；RBAC 授权关系（user_role / role / role_permission / permission）
// 属二期，见 docs/scope.md No.23-26，本期不建类型、不建文件
export type Role = 'enterprise' | 'guarantor' | 'bank';

/** 申请状态。CODE 与 docs/state-machine.md「一、状态清单」一致，顺序不改。 */
export type ApplyStatus =
  | 'DRAFT'
  | 'PENDING_GUARANTOR'
  | 'NEED_SUPPLEMENT'
  | 'BANK_REVIEWING'
  | 'PENDING_ISSUE'
  | 'ISSUED_PENDING_LOAN'
  | 'CLOSED'
  | 'WITHDRAWN';

/** 企业表 enterprise */
export interface Enterprise {
  enterpriseId: string; // 企业ID（PK）
  enterpriseName: string; // 企业名
}

/** 用户表 sys_user */
export interface SysUser {
  userId: string; // 用户ID（PK）
  enterpriseId?: string; // 仅企业用户有值，担保方/银行用户为 undefined
  userType: Role; // 用户类型
}

/**
 * 申请表 guarantee_apply。
 * 「业务结束」在状态机里只有 CLOSED 一个状态，用 closedResult 区分完成 / 终止。
 */
export interface GuaranteeApply {
  applyId: string; // 申请ID（PK）
  enterpriseId: string; // 企业ID（FK）
  status: ApplyStatus; // 状态
  version: number; // 版本
  closedResult?: 'done' | 'terminated'; // 业务结束结果：完成 done / 终止 terminated
  closedReason?: string; // 停止原因（终止时必存）
  closedBy?: string; // 决定人（终止时必存）
  closedAt?: string; // 决定时刻，ISO 字符串（终止时必存）
  approvedAmount?: number; // 银行审批通过金额，单位万元，即开单金额上限
  contactName: string; // 联系人姓名
  amount: number; // 申请金额（万元）
  purpose: string; // 借款用途
  termMonths: number; // 期望期限（月）
  attachments: string[]; // 附件文件名（原型不上传，只存名字）
  everPushedToBank?: boolean; // 是否曾被推送到银行（已撤回时银行可见性依据）
  createdAt: string; // 创建时间，ISO 字符串
  updatedAt: string; // 更新时间，ISO 字符串
}

/** 事件表 apply_event */
export interface ApplyEvent {
  eventId: string; // 事件ID（PK）
  applyId: string; // 申请ID（FK）
  operatorId: string; // 操作者ID（FK）
  stage: string; // 环节
  action: string; // 动作
  opinion: string; // 意见
  time: string; // 时间，ISO 字符串
}

/** 担保单 guarantee_order。金额不在 main_field.txt 原列，按本期开单口径补上。 */
export interface GuaranteeOrder {
  guaranteeOrderId: string; // 担保单ID（PK）
  applyId: string; // 申请ID（FK）
  status: string; // 状态
  amount: number; // 金额，单位万元
  time: string; // 时间，ISO 字符串
}

/**
 * 贷款记录 loan_record。
 * loanDate / loanAmount / loanBank 不在 main_field.txt 原列，登记放款时必填。
 */
export interface LoanRecord {
  loanRecordId: string; // 登记ID（PK）
  guaranteeOrderId: string; // 担保单ID（FK）
  loanDate: string; // 实际放款日期，ISO 字符串
  loanAmount: number; // 实际放款金额，单位万元
  loanBank: string; // 放款银行
}
