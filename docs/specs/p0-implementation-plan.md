# P0 实施方案：怎么拆、按什么顺序

> 决策工单：#19。本文锁定 P0 实施 issue 的**拆分方案**：切法、顺序、里程碑、issue 模板和横切规则。真正生成 issue 由「按方案生成 P0 实施 issue」工单完成，它照本文逐项写出自包含、可由 Sandcastle 领取的 issue。
>
> 前提：`docs/research/sandcastle.md`（领取机制、模板、拆分约束 §8），`docs/specs/tech-stack.md`（目录结构、测试基线、第 0 号 issue），各模块规格见下文每项的链接。

## 1. 范围边界

P0 实施 = 计划书 P0 需求表的全部条目，以 `docs/specs/` 下的规格为准。以下**不在** P0 实施 issue 里：

| 不做 | 原因 / 去向 |
|---|---|
| AI 辅助（L1–L3） | Palace API 条款禁止汇总和数据挖掘，豁免前 Palace 来源数据不进 LLM；试点不靠 AI 也能跑 100 单。移到 P1 迷雾 |
| Trade Me 发布房源 | 多中介软件商模式待 #20 确认。P0 摄影只把照片交给物业经理，由物业经理自行发布。移到 P1 |
| 质量指标（准时率、首验通过率、返工率） | 计划书归 P1「服务质量经营」 |
| 推荐派单、离线缓存、周期服务、多供应商报价、Xero API、门户 | P1 |

P0 里原有两块规格没锁，已分别锁定：**终检与 Rent Ready 检查清单**（`final-inspection.md`）、**P0 利润报表口径**（`profit-report.md`）。

## 2. 切法

- **垂直切片**，不按层拆。一个 issue = 一条一次 agent 会话能完成、测试可验证的薄切片（经验尺度：3–10 个文件、≤1 个迁移、1–3 个测试文件）。
- **先走全流程骨架（tracer bullet）**：物业经理手动建服务需求 → 单个标准 SKU 报价 → 额度内批准 → 人工派给一名工人 → 工人上传照片并完工 → 质检通过 → 开票、已结算、CSV 导出。每一步做最薄的版本。状态机、`transition()`、`agencyId` 隔离、审计、`notify()` 的写法在骨架上定型，后续切片照着写。
- 骨架之后**按计划书阶段顺序加厚**：交易 → 现场履约 → 事件集成 → 经营闭环 → 上线准备。

## 3. 里程碑与依赖

- 用 GitHub Milestones 分组：**M0 基建与骨架 / M1 交易 / M2 现场履约 / M3 事件集成 / M4 经营闭环 / M5 上线准备**。issue body 里也写上里程碑名（Sandcastle 看不到 milestone）。
- 里程碑**只给人看进度，不互相阻塞**。阻塞关系只写真实的代码依赖：body 里写 `Blocked by #n`（agent 看得到），同时设 GitHub 原生依赖（人看得到）。依赖不能成环，被依赖的 issue 也必须是 `ready-for-agent`。
- 阶段顺序体现在依赖和 issue 编号上：planner 在其他条件相同时按编号先挑。
- 每个里程碑末尾放一张 `ready-for-human` 的**验收演示 issue**，写明人工走查脚本，被该里程碑全部切片阻塞。

## 4. 执行模板

- **M0 用 `sequential-reviewer`**：基建和骨架阶段 schema、公共模块冲突多。
- 骨架合并后，由 H1 检查点手动切到 **`parallel-planner-with-review`**。
- Sandcastle 本身的 init 和本地化是 `ready-for-human`（H0），排在所有 agent issue 之前。

## 5. 基础数据与登录

- **seed**：骨架用可重复执行的 `pnpm db:seed` 造数据：两家物业公司（越权测试用）、计划书的 5 个测试价 SKU（CLN-2BR $299、CLN-3BR $399、草坪 $55、摄影 $199、维修上门 $89）和价格表、一个服务商带一名工人、一名自营工人。骨架不做管理界面。试点首批真实数据也用同一机制导入（M5）。
- **登录从骨架起就是真的**：better-auth，办公室角色用邮件链接+验证码，工人用短信验证码+链接，邮件和短信走记录型 fake；会话解析出成员 → 物业公司 / 服务商的角色。step-up 二次验证、会话时长调优、STOP/HELP 是后续切片。
- **UI**：骨架只求功能可用，用 Tailwind 原生样式，验收靠 loader/action 集成测试；所有文案从第一行起走 i18n，P0 只有英文。原型 UI 基础组件的搬迁是骨架之后的独立切片（S13）。

## 6. 横切规则

以下写进每个相关 issue 的验收条件，同时写进 `.sandcastle/CODING_STANDARDS.md` 供 reviewer 检查。**不单独开"最后统一补"的 issue。**

1. **物业公司隔离**：每个触及物业公司作用域数据的切片，都要有「以物业公司 A 的身份读写不到 B 的 <资源>」的集成测试（tech-stack 隔离规则）。
2. **状态变更**一律走 `transition()`：校验合法跳转、乐观锁、写状态历史（`order-workorder-state.md` 第 9 节）。
3. **通知**：触发通知的切片自己接 `notify()`，验收条件里必须有「事务内写了 X 通知记录」的测试（`notifications.md` 第 6–7 节）。
4. **外部集成**一律放在端口后面，issue 里只用 fake 和契约测试：
   - Palace：按公开文档手写 XML fixture，注明「待 #22 账号验证」，M3 起用仓库内的假 Palace 服务（`palace-sync.md` 第 10 节）；
   - 邮件、短信：用记录型 fake 断言发了什么；
   - KMS、S3：本地 fake。
5. **待验证假设**：凡依赖暂缓人工验证（#4、#5、#20、#21、#22）的行为，issue 里注明「待验证 #n」，实现时做成可配置或集中在一处，方便以后改。
6. **人工步骤**（真实凭据、外部账号、AWS apply、验收演示）不进 `ready-for-agent` issue，一律打 `ready-for-human`。

## 7. issue 模板

用 `docs/research/sandcastle.md` 第 7 节的模板（目标 / 背景与决策 / 范围 / 验收条件 / 依赖 / 实现提示），另加一行 `里程碑：Mx`。不走 `/prep-ticket`，body 本身就必须是完整的实现说明。

## 8. 切片清单

编号是方案内的临时编号，生成 issue 时换成真实编号。S = agent 切片（`ready-for-agent`），H = 人工（`ready-for-human`）。M1 起每个「·」大约是一张 issue。标 ⚠ 的项可能超出尺度，生成时按第 2 节的尺度再拆。

### M0 基建与骨架（sequential）

| # | 切片 | 依赖 | 规格 |
|---|---|---|---|
| H0 | 跑 `sandcastle init`（GitHub Issues，`--create-label false`），列表命令改为 `--label ready-for-agent`，npm 改 pnpm，配 `GH_TOKEN` 和 Postgres 服务；选 `sequential-reviewer` | — | sandcastle.md §6 |
| S0 | 测试与工具基建：`test`/`lint`/`dev:worker` 脚本，Vitest、dependency-cruiser、Drizzle、pg-boss 配置，`compose.yml`，修 Dockerfile，`ENABLE_PROTOTYPE` 开关 | H0 | tech-stack「第 0 号」 |
| S1 | 物业公司、物业、成员表；`pnpm db:seed`（两家公司）；越权测试辅助函数 | S0 | tech-stack 隔离规则 |
| S2 | 状态机通用件：`transition()`、状态历史、`version` 乐观锁 | S1 | order-workorder-state §9 |
| S3 | 通知内核：`notify()` 在事务内写记录，pg-boss 发送，邮件和短信 fake | S1 | notifications §7 |
| S4 | 办公室登录：better-auth 邮件链接+验证码，会话 → 角色解析 | S3 | tech-stack、ADR-0005 |
| S5 | 工人登录：短信验证码+链接 | S3 | worker-app §2 |
| S6 | 物业经理人工创建服务需求 → 分诊转订单 | S2、S4 | order-workorder-state §2–3 |
| S7 | seed SKU 和价格表；为订单出标准 SKU 报价版本（快照、GST、14 天有效期） | S6 | catalog-pricing-quote §1–3、§7 |
| S8 | 物业经理在额度内批准 → 按报价行生成工单 | S7 | approval-rules §2、§4；order-workorder-state §4 |
| S9 | 调度员人工派单 + 约定时段（暂不做硬约束） | S8、S5 | supplier-dispatch §9–10 |
| S10 | 工人任务列表 → 开工 → 上传照片（存储用 fake）→ 提交完工 | S9 | worker-app §4、§7、§9 |
| S11 | 质检通过 → 工单已完工 → 订单已完工 | S10 | order-workorder-state §3–4 |
| S12 | 开对客发票（最简：编号 + 金额）→ 订单已结算 → CSV 导出 | S11 | settlement §3、§5、§10 |
| H1 | 骨架验收演示；切到 `parallel-planner-with-review` | S0–S12 | — |
| S13 | 搬原型 UI 基础组件和 i18n 外壳 | S12 | tech-stack「原型」 |

### M1 交易

- 目录维护（服务项目 / SKU）· 价格表版本、价格区域、物业公司例外价 · 成本与利润底线审批 — catalog-pricing-quote §1–4、§6
- Rent Ready 套餐报价（按阶段组合）· 复杂服务人工询价两条路径 · 报价过期任务 — catalog-pricing-quote §5、§7；approval-rules §5
- 授权额度解析（物业 → 公司默认；Palace 字段待 #22）· 送业主审批（平台内审批 + 线下同意记录 + 第 3/7 天提醒）· 业主登录与审批页 — approval-rules §1–4
- step-up 二次验证 · 追加费用 · 紧急确认、自动批准上限、止损单拆分 — approval-rules §6–8
- 服务需求合并、驳回、来源键幂等 · 订单拒绝 / 取消、工单取消 — order-workorder-state §2–4
- 物业公司接入、物业手工维护 · CSV 导入（物业 / 业主 / 租约）— palace-sync §9；ADR-0002
- 信封加密工具（本地 fake KMS）· 服务商档案与入驻 · 资质核验与到期提醒 · 保险（最低保额待 #21）· 银行信息变更回拨 · 服务区域和公司服务商范围 — supplier-dispatch §1–8；deployment-ops §6
- ⚠ 派单七条硬约束 + 候选排序 + 派单决策记录 · 重复预约、不可用期、调度日历 · 自营排班模板 · 改期记录与退单 — supplier-dispatch §7、§9–12；order-workorder-state §4
- **H** M1 验收演示：标准订单和 Rent Ready 订单可以完整走通

### M2 现场履约

- 进入通知（提前量、视为送达、夜间延后、无联系方式拦排期）· 完整的开工检查 — notifications §4；order-workorder-state §5
- 进入信息可见窗口 + 访问记录 · 检查清单三态 · ⚠ 照片管道（预签名、条件写入、双端哈希、离线排队重试）— worker-app §5–8；deployment-ops §7
- 现场上报 / 计价前提不符 → 调度队列 · 自营工时材料 · 服务商管理员指定工人、退单 — worker-app §4、§9–10
- 返工记录、部分完工 · 争议及其结论 · 物业经理自行完成的工单 — order-workorder-state §4、§8
- 入住报告上传与缺失确认 · 终检模板 seed 与清单展开 · 终检清单组件（三态对照、固定段）· 问题项与逐项判定 → 子订单 · 物业经理自检入口 · 终检质检、报告 PDF 与版本、写回 Palace、证据包 · Rent Ready 统一验收与交付报告 — final-inspection §1–8
- **H** M2 验收演示：完成真实订单并记录成本

### M3 事件集成

- 假 Palace 服务 + fixture · 凭证、拉取调度、白名单快照、日期解析 · ⚠ 事件推断、基线同步 → 服务需求 — palace-sync §1–4、§10
- 退租撤回暂停与确认 · 401/429/死信 · 每日对账 · 写回 outbox · 手工 → Palace 切换 — palace-sync §5–9；order-workorder-state §7
- 投递事件（SNS/SQS）、停发名单、STOP/HELP — notifications §2、§7
- **H** M3 验收演示：无重复订单、事件可追溯；Palace 演示库验收（#22）

### M4 经营闭环

- 成本记录（BCTI 行、自营成本）· 发票编号、PDF、哈希、邮件送达 · 推送发票到 Palace · 贷项通知单 — settlement §2–5、§7
- 月度 BCTI + 付款批次文件 + 标记已付 · 服务商扣款 · 空跑费 · 付款状态与 30 天未付提醒 · Xero CSV — settlement §6–8、§10
- 利润报表（发票行粒度、四个指标、全额 / 净额并排、开票后调整记录、在途提示、负贡献利润列表、CSV）· 贷项通知单按行开 — profit-report §2–8
- **H** 100 单试点 Go/No-Go 数据检查

### M5 上线准备

- OTel 与日志脱敏 · OpenTofu 模块（VPC、RDS、ECS、ALB、S3、KMS、Secrets Manager、跨区域备份，验收 `tofu validate`）· Actions + OIDC 流水线 · 告警 · Playwright 两条冒烟（骨架主流程、Rent Ready 主流程）· 试点真实数据 seed — deployment-ops §2–10、§12
- **H** 开通 ap-southeast-6、核实 PG17、apply · **H** 恢复演练与上线检查清单（子处理方清单）
