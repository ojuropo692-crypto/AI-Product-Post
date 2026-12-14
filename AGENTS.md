# 担保线上无纸化业务系统 · 前端交互原型

<!-- v0.2 / 2026-12-08 -->



## 0. 我是谁，你怎么回我

我不会写代码。我是业务与方向的决策者，你是实现者。



每条回复按这个顺序，不要打乱：

① 改了哪几个文件（列表，一行一个）

② 为什么这样放（每个文件一句话）

③ 我该怎么验证（1-3 步，写成"点哪里 → 应该看到什么"）



单次改动不超过 3 个文件，超了先停下来问我。

业务口径不确定时先问我，不要自己编一个填上。



## 1. 技术栈（已定，不要替换）

Vite + React 18 + TypeScript + Tailwind CSS v3（钉死 v3，不升级 v4）

路由：React Router，必须用 HashRouter（要部署到 GitHub Pages）

数据：zustand + persist，存 localStorage，key 前缀 gz_

不许引入新的第三方库



## 2. 领域事实（代码里读不出来，只能从这读）
资产总索引：docs/00-index.md（每份文件是什么、覆盖 PRD 哪一节、原型图映射）



三个角色：企业端 enterprise / 担保端 guarantor / 银行端 bank。

权限是「角色级」：同角色所有人可见同批单据。不做人员指派、不做待办分派。

主流程：企业提交 → 担保初审 → 银行风控 → 担保开单 → 放款登记 → 业务结束。



状态机与迁移表：见 docs/state-machine.md —— 改任何状态相关代码前必须先读。

实体与字段：见 docs/main_field.txt —— 12 张表，其中 user_role / role /

role_permission / permission 属二期，本期不建模、不实现（角色级权限只用

  types/index.ts 里的 Role 联合类型表达）。

范围契约：见 docs/scope.md —— 26 项功能的 must/option 是唯一依据。



术语一律用 PRD 原词，不许自造同义词：

初审、驳回（担保方用语）、退回（银行用语）、开单、放款登记、终止 —— 这六个词

  各自对应不同状态和不同责任方，不许互换。




原型图资产：docs/Prototype1.png ~ Prototype4.png，共 4 张关系图，覆盖原型

01-05 共 5 个页面。01-05 是页面编号，不是文件张数。


## 3. 代码纪律（防呆与状态不许散落）

- 状态 → 文案/颜色：只在 components/StatusTag.tsx

- 业务校验（金额上限、理由必填、可见性、单笔在途限制）：只在 lib/rules.ts，

  纯函数，不 import React

- 状态迁移：只在 store/useAppStore.ts 的 action 里发生。页面与组件只做「显示 +

  调 action」两件事，不许自己改业务字段、不许自己算状态

- 类型定义：只在 types/index.ts，字段名对齐 docs/main_field.txt

- 列表页不存数据，一律从 store 派生（filter），不许复制一份列表

- 防连点要做两层：按钮点击后禁用 2 秒（组件层）+ store 里校验幂等（数据层）。

  只做一层不算完成

-「已开单待贷款」的超时天数用常量 ISSUED_TIMEOUT_DAYS 表示（具体天数待业务

  确认）。禁止在代码任何位置写死数字。

- 金额一律 number，单位万元；时间一律 string（ISO 8601）
- CLOSED 用 closedResult 区分 'done' | 'terminated'；终止必存
  closedReason / closedBy / closedAt
- SysUser.enterpriseId 仅企业用户有值，担保方/银行用户为 undefined

- 改完代码后，先把 Cursor 面板里的「Keep All」确认掉，
  再用 Select-String / npx tsc 贴出验证输出。未确认的改动不算完成。

- 阶段名、动作名只许用 lib/rules.ts 的 STAGE / ACTION，禁止裸字符串

- 当前操作者只用 lib/currentUser.ts 的 MOCK_USERS，不做登录/token/持久化，不写进 store

- Tailwind 钉死 v3（tailwindcss@^3），禁止 v4 写法（@import "tailwindcss" / @tailwindcss/vite）

- 企业名称本期无主数据表，界面上显示「—」，禁止编造企业名

- 类型检查一律用 npx tsc -b --force（根 tsconfig.json 是解决方案文件，
  --noEmit 不检查任何源文件，会假性通过）

- 改 GuaranteeApply 等持久化类型后，必须同时升 persist 的 version 并在 migrate 中丢弃
  旧结构；验证方式是清 localStorage('gz_app') 后刷新看数据是否为新种子

  - 唯一允许的构建期依赖例外：gh-pages（仅部署用，不进产物）

- 部署基路径不写死在 vite.config.ts：base 默认 '/'（本地与 EdgeOne），
  发 GitHub Pages 只用 npm run build:gh 或 npm run deploy，禁止手动改 base

## 4. 边界（本期明确不做）

不做：登录与密码修改、真实接口、并发处理、微信手机端（功能 6-9）、

  沟通信息记录（17-18）、管理员系统管理（23-26）、多企业多租户、

  注销（功能 13 的一部分，本期不设计）

可简化：附件上传只做「选择文件 + 显示文件名」，不真上传

允许的「假」：数据全部 mock + localStorage；时间用 new Date(); 

  操作者用固定 mock 用户名；金额单位为万元



## 5. 验收与止损

每完成一个模块，主动给我一份验收清单：3-5 条「点哪里 → 应该看到什么」。

同一个报错连续两次没修好 → 停下，给我两条不同的实现路径让我选，不要继续试。

我让你回滚时，直接回到上一个 commit 的实现，不要在别处保留半成品。

改完一个模块，顺手告诉我「这条改动里有哪条规则应该补进 AGENTS.md」。

单次改动不超过 3 个文件、且不超过 3 处修改。

