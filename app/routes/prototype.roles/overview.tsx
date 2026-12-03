// PROTOTYPE — 总览：角色地图、订单生命周期、外部对接、AI 边界。
import type React from "react";
import { useT } from "./i18n";
import { orderPhase, useStore, type Phase } from "./store";
import { Icon, type IconName } from "./icons";
import { Badge, PhaseBadge } from "./ui";

type B = readonly [string, string];

export const ROLE_CARDS: { key: string; icon: IconName; name: B; device: B; who: B; pain: B; value: B; can: B[] }[] = [
  {
    key: "tenant", icon: "home", name: ["租客", "Renter"], device: ["手机 PWA / 短信链接", "Mobile PWA / SMS link"],
    who: ["租住房屋的人。是服务的协同参与者，默认不付费。", "Lives in the property. Takes part in the service but normally doesn't pay."],
    pain: ["报修打电话没人接、不知道进度、师傅突然上门。", "Repair calls go unanswered, no idea of progress, tradespeople turn up unannounced."],
    value: ["拍照报修 → 自动分类 → 看到上门时间并确认进入，全程透明。", "Photo report → auto-triage → see and confirm the visit time. Fully transparent."],
    can: [["拍照报修 + 紧急提示", "Photo repair report + safety prompts"], ["确认/改期上门时间", "Confirm / reschedule visits"], ["查看处理进度", "Track progress"]],
  },
  {
    key: "manager", icon: "clipboard", name: ["物业经理", "Property manager"], device: ["手机网页（另有桌面版）", "Mobile web (+ desktop)"],
    who: ["物业公司里管理几百套房的人，是主要的下单方。", "Manages hundreds of properties at an agency. The main buyer."],
    pain: ["退租、巡检、报修散落在 Palace、邮件、电话里，逐个找人询价。", "Move-outs, inspections and repairs are scattered across Palace, email and phone; quotes are chased one by one."],
    value: ["事件自动变成需求建议，一键套餐报价，额度内直接批，超额推给业主。", "Events become suggested jobs, packages are quoted in one click, approve within the limit, escalate above it."],
    can: [["需求收件箱（Palace 事件 / 报修 / 巡检）", "Demand inbox (Palace events / repairs / inspections)"], ["一键 Rent Ready 套餐报价", "One-click Rent Ready quote"], ["按授权额度审批", "Approve within authority limit"], ["物业组合与触发提醒", "Portfolio & trigger alerts"]],
  },
  {
    key: "landlord", icon: "key", name: ["房东 / 业主", "Landlord / owner"], device: ["手机网页 / 邮件链接", "Mobile web / email link"],
    who: ["房子的主人，最终付钱的人。", "Owns the property and ultimately pays."],
    pain: ["不知道钱花在哪、报价是否合理、活儿是否真做了。", "Doesn't know where money goes, whether quotes are fair, or whether work was really done."],
    value: ["收到清晰报价（含/不含、GST、有效期）一键批准，完工后看到前后对比照片。", "Gets a clear quote (inclusions, GST, validity), approves in one tap, sees before/after photos."],
    can: [["审批 / 拒绝报价", "Approve / reject quotes"], ["查看施工证据", "View work evidence"], ["设置物业经理自动审批额度", "Set the manager's auto-approval limit"], ["支出汇总", "Spend summary"]],
  },
  {
    key: "ops", icon: "route", name: ["平台运营 / 调度", "Platform ops / dispatch"], device: ["桌面（高密度）", "Desktop (dense)"],
    who: ["平台内部的调度员和质检员，是让订单“跑起来”的人。", "The platform's dispatchers and QA staff who keep orders moving."],
    pain: ["电话派单、反复协调时间、无法比较供应商、质量靠运气。", "Dispatch by phone, endless rescheduling, no way to compare suppliers, quality left to luck."],
    value: ["推荐派单（可解释评分 + 硬约束），日历排期，证据化验收与返工闭环。", "Recommended dispatch (explainable scores + hard rules), calendar, evidence-based QA and rework loop."],
    can: [["派单台（推荐 + 人工覆盖）", "Dispatch board (recommend + override)"], ["复杂维修人工报价", "Manual quotes for complex repairs"], ["质检验收 / 返工", "QA / rework"], ["排期日历", "Schedule calendar"], ["服务商资质管理", "Supplier compliance"]],
  },
  {
    key: "worker", icon: "wrench", name: ["服务商 / 现场人员", "Supplier / field worker"], device: ["手机 PWA（可离线）", "Mobile PWA (offline-capable)"],
    who: ["自营清洁队、维修师傅，或第三方清洁、园艺、摄影公司。", "In-house cleaners and handymen, or third-party cleaning, garden and photo firms."],
    pain: ["地址、钥匙、要求靠微信转述；做完没凭证；对账扯皮。", "Address, keys and specs passed on by chat; no proof of work; billing disputes."],
    value: ["接单 → 导航 → 检查清单 → 拍照留证 → 提交，账单自动生成。", "Accept → navigate → checklist → photo evidence → submit; billing is automatic."],
    can: [["接单与确认时间", "Accept & confirm time"], ["现场检查清单", "On-site checklist"], ["施工前后照片 / 工时 / 材料", "Before/after photos, hours, materials"], ["返工处理", "Handle rework"], ["对账", "Earnings"]],
  },
  {
    key: "finance", icon: "chart", name: ["财务 / 经营", "Finance / business"], device: ["桌面看板", "Desktop dashboard"],
    who: ["平台老板和财务，关心每一单赚不赚钱。", "Platform owner and finance, who care whether each order makes money."],
    pain: ["订单多但不知道亏没亏；自营和外包成本混在一起。", "Lots of orders but no idea of profit; in-house and outsourced costs mixed together."],
    value: ["逐单贡献利润、GMV 与平台收入分列、质量指标对照 Go/No-Go。", "Per-order contribution, GMV vs platform revenue split, quality metrics against Go/No-Go."],
    can: [["待结算 → Xero 发票草稿", "To settle → Xero draft invoice"], ["逐单利润明细", "Per-order profit"], ["质量指标 vs 门槛", "Quality vs gates"], ["单位经济测算器", "Unit economics calculator"]],
  },
  {
    key: "admin", icon: "settings", name: ["平台后台", "Platform admin"], device: ["桌面", "Desktop"],
    who: ["平台管理员，负责接入和管理物业公司。", "Platform admins who onboard and manage agencies."],
    pain: ["每家物业公司的 Palace、Trade Me 账号不同；经理、业主、租客必须按公司隔离。", "Every agency has its own Palace and Trade Me accounts; managers, owners and renters must be kept apart by agency."],
    value: ["一处管理所有物业公司：各自的凭证、成员、策略和品牌，接入有清单，隔离可审计。", "One place for every agency: own credentials, members, policies and brand, a go-live checklist and auditable isolation."],
    can: [["物业公司列表与接入清单", "Agency list & onboarding checklist"], ["数据来源（Palace 或手工）与凭证", "Data source (Palace or manual) & credentials"], ["自带服务商与访问记录", "Agency suppliers & access records"], ["成员、业主、租客", "Members, owners, renters"], ["审批策略与品牌", "Approval policy & brand"], ["隔离规则与审计日志", "Isolation rules & audit log"]],
  },
];

const FLOW: { phase: Phase; who: B; note: B }[] = [
  { phase: "Demand", who: ["Palace / 租客 / 巡检", "Palace / renter / inspection"], note: ["事件或报修生成需求", "Event or request creates demand"] },
  { phase: "Quoted", who: ["物业经理 / 运营", "Manager / ops"], note: ["标准价自动，复杂件人工", "Standard prices auto, complex jobs manual"] },
  { phase: "PendingApproval", who: ["业主", "Landlord"], note: ["超出授权额度才需要", "Only above the authority limit"] },
  { phase: "Approved", who: ["运营调度", "Dispatch"], note: ["订单拆为多个工单", "Order splits into work orders"] },
  { phase: "Assigned", who: ["服务商", "Supplier"], note: ["接单并确认时间", "Accepts and confirms time"] },
  { phase: "Scheduled", who: ["租客", "Renter"], note: ["确认可进入", "Confirms access"] },
  { phase: "InProgress", who: ["服务商", "Supplier"], note: ["清单 + 照片 + 工时", "Checklist + photos + hours"] },
  { phase: "PendingQA", who: ["运营质检", "Ops QA"], note: ["通过或返工", "Pass or rework"] },
  { phase: "Completed", who: ["财务", "Finance"], note: ["成本核对", "Cost check"] },
  { phase: "Settled", who: ["财务", "Finance"], note: ["Xero 发票草稿", "Xero draft invoice"] },
];

const INTEGRATIONS: { sys: B; pri: string; dir: B; where: B; risk: B }[] = [
  { sys: ["MRI Palace", "MRI Palace"], pri: "P0 读 / P1 写", dir: ["读：物业、租约、退租、巡检事件；写：工单状态回写", "Read: properties, tenancies, move-outs, inspections. Write: job status write-back"], where: ["物业经理收件箱里的「Palace 退租事件」", "\"Palace move-out event\" in the manager inbox"], risk: ["API 能力、费用与写入范围需与 MRI 书面确认；先只读，写回走草稿 + 回查。凭证按物业公司分别授权和保存", "API scope, cost and write rights need written confirmation from MRI. Read-only first; write-back as draft + read-back check. Credentials are authorised and stored per agency"] },
  { sys: ["Xero", "Xero"], pri: "P1", dir: ["写：发票草稿；读：付款状态、供应商账单", "Write: draft invoices. Read: payment status, supplier bills"], where: ["财务「生成 Xero 发票草稿」", "Finance \"Create Xero draft invoice\""], risk: ["幂等键防重复开票；退款人工审批", "Idempotency keys prevent duplicate invoices; refunds need human approval"] },
  { sys: ["支付网关", "Payment gateway"], pri: "P1", dir: ["读：付款回执", "Read: payment receipts"], where: ["（原型未展示）", "(not shown in prototype)"], risk: ["不托管资金，不默认向租客收费", "No holding of client funds; renters not charged by default"] },
  { sys: ["地图 / 地理编码", "Maps / geocoding"], pri: "P0", dir: ["读：地址坐标、距离、路线", "Read: geocodes, distance, routes"], where: ["派单评分里的「距离」、现场导航", "\"Distance\" in dispatch scoring, on-site navigation"], risk: ["按调用量计费；P2 才做路线优化", "Billed per call; route optimisation only in P2"] },
  { sys: ["短信 / 邮件", "SMS / email"], pri: "P0", dir: ["写：通知、确认链接", "Write: notifications, confirmation links"], where: ["租客确认上门、业主审批链接", "Renter visit confirmation, landlord approval link"], risk: ["隐私最小化，链接有时效", "Minimal personal data; links expire"] },
  { sys: ["Trade Me Property", "Trade Me Property"], pri: "P2", dir: ["写：自有房源上架（摄影完成后）", "Write: list own properties (after photos)"], where: ["业主 Rent Ready 进度最后一步", "Last step of Rent Ready for the landlord"], risk: ["仅授权房源，不爬取第三方房源获客。每家物业公司用自己的 Trade Me 账号 OAuth 授权", "Authorised listings only; no scraping others' listings for leads. Each agency authorises with its own Trade Me account (OAuth)"] },
];

const AGENTS: { name: string; io: B; lvl: B; where: B }[] = [
  { name: "Demand Agent", io: ["退租/巡检事件 → 服务建议", "Move-out / inspection event → service suggestion"], lvl: ["L2 建议", "L2 suggest"], where: ["物业经理", "Manager"] },
  { name: "Triage Agent", io: ["报修文字+照片 → 类别、风险、缺失资料", "Repair text + photos → category, risk, missing info"], lvl: ["L2 建议", "L2 suggest"], where: ["租客 / 调度", "Renter / dispatch"] },
  { name: "Quotation Agent", io: ["SKU 与范围 → 报价草稿（价格由确定性引擎算）", "SKUs & scope → draft quote (prices from a deterministic engine)"], lvl: ["L3 草稿", "L3 draft"], where: ["物业经理 / 调度", "Manager / dispatch"] },
  { name: "Dispatch Agent", io: ["合格供应商 + 日历 → 推荐安排", "Eligible suppliers + calendar → recommended booking"], lvl: ["L2 建议", "L2 suggest"], where: ["调度派单台", "Dispatch board"] },
  { name: "Quality Agent", io: ["证据 → 缺失照片、工时异常", "Evidence → missing photos, abnormal hours"], lvl: ["L2 建议", "L2 suggest"], where: ["调度质检", "Ops QA"] },
];

export function Overview({ go }: { go: (role: string) => void }) {
  const { state } = useStore();
  const { t } = useT();
  const counts = state.orders.reduce<Record<string, number>>((a, o) => {
    const p = orderPhase(o);
    a[p] = (a[p] ?? 0) + 1;
    return a;
  }, {});

  return (
    <div className="pb-20">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-10">
          <div className="flex items-center gap-2 text-xs font-medium text-brand-700"><span className="h-1.5 w-1.5 rounded-full bg-brand-600" />Property Service Network · {t("可点击原型", "Clickable prototype")}</div>
          <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">{t("物业服务供应链及智能履约平台", "Property service supply chain & smart fulfilment platform")}</h1>
          <p className="mt-3 max-w-3xl text-[15px] leading-relaxed text-slate-600">
            {t(
              <>把清洁、园艺、维修、摄影变成<b className="font-semibold text-slate-900">可定价、可派单、可验收</b>的标准商品。房东和物业公司是买方，平台用自营团队 + 精选第三方完成履约，按单核算利润。</>,
              <>Turns cleaning, gardening, maintenance and photography into standard products that can be <b className="font-semibold text-slate-900">priced, dispatched and quality-checked</b>. Landlords and property managers buy; the platform delivers with an in-house team plus vetted third parties, and tracks profit per order.</>,
            )}
          </p>
          <div className="mt-5 flex max-w-3xl gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
            <Icon name="info" className="mt-0.5 h-4 w-4 text-amber-600" />
            <span>{t(
              "所有数据均为模拟（奥克兰、NZD、测试价），状态只存在内存里，刷新即重置。用顶部导航或键盘 ←/→ 切换角色；点右上角「演示剧本」跟着走完一笔订单。",
              "All data is mock (Auckland, NZD, test prices) and lives in memory; refresh resets it. Switch roles from the top bar or with ←/→; click \"Demo script\" top right to walk an order end to end.",
            )}</span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-6 pt-10">
        <section>
          <SectionTitle title={t("六个角色，各自得到什么", "Six roles and what each one gets")} />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {ROLE_CARDS.map((r) => (
              <button key={r.key} onClick={() => go(r.key)} className="group flex flex-col rounded-xl border border-slate-200 bg-white p-5 text-left shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-[border-color,box-shadow] duration-200 hover:border-brand-300 hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600 ring-1 ring-inset ring-brand-100"><Icon name={r.icon} className="h-[18px] w-[18px]" /></span>
                    <span className="text-base font-semibold text-slate-900">{t(...r.name)}</span>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 text-xs text-slate-400"><Icon name={/手机|Mobile/.test(r.device[0] + r.device[1]) || r.device[0].includes("手机") ? "phone" : "monitor"} className="h-3.5 w-3.5" />{t(...r.device)}</span>
                </div>
                <p className="mt-3 text-sm text-slate-500">{t(...r.who)}</p>
                <dl className="mt-3 space-y-1.5 text-sm">
                  <div className="flex gap-2"><dt className="shrink-0 font-medium text-rose-600">{t("痛点", "Pain")}</dt><dd className="text-slate-600">{t(...r.pain)}</dd></div>
                  <div className="flex gap-2"><dt className="shrink-0 font-medium text-emerald-700">{t("价值", "Value")}</dt><dd className="text-slate-600">{t(...r.value)}</dd></div>
                </dl>
                <ul className="mt-4 flex flex-wrap gap-1.5">
                  {r.can.map((c) => <li key={c[0]}><Badge>{t(...c)}</Badge></li>)}
                </ul>
                <div className="mt-auto flex items-center gap-1 pt-4 text-sm font-medium text-brand-700">{t(`进入${r.name[0]}视图`, `Open ${r.name[1]} view`)}<Icon name="arrowRight" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" /></div>
              </button>
            ))}
          </div>
        </section>

        <section>
          <SectionTitle title={t("一笔订单的生命周期", "Lifecycle of an order")} desc={t(
            "订单 = 商业交易；工单 = 具体执行任务。一个 Rent Ready 订单会拆成终检、清洁、草坪、维修评估、摄影 5 个工单：终检最先做，物业经理判定责任后其他工单才能开工，终检发现的问题追加为新的维修工单；摄影排在清洁和草坪之后。Palace 只提供退租日期，工单镜像、终检报告和供应商发票都写回 Palace。数字为当前原型里处于该阶段的订单数。",
            "Order = the commercial deal; work order = a concrete task. A Rent Ready order splits into 5 work orders: the final inspection goes first, the rest unlock after the manager decides liability, and inspection findings become extra repair work orders; photos come after cleaning and lawn. Palace only supplies the move-out date; work order mirrors, the inspection report and supplier bills are written back to Palace. Numbers = orders currently in each stage.",
          )} />
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white p-4">
            <ol className="flex min-w-max items-stretch">
              {FLOW.map((f, i) => (
                <li key={f.phase} className="flex items-center">
                  <div className="w-36 rounded-lg border border-slate-200 bg-slate-50/50 p-3">
                    <div className="flex items-start justify-between gap-1">
                      <PhaseBadge phase={f.phase} />
                      <span className={`text-lg font-semibold tabular-nums ${counts[f.phase] ? "text-brand-700" : "text-slate-300"}`}>{counts[f.phase] ?? 0}</span>
                    </div>
                    <div className="mt-2 text-xs font-medium text-slate-800">{t(...f.who)}</div>
                    <div className="text-xs text-slate-500">{t(...f.note)}</div>
                  </div>
                  {i < FLOW.length - 1 && <Icon name="chevronRight" className="mx-1 h-4 w-4 text-slate-300" />}
                </li>
              ))}
            </ol>
          </div>
          <p className="mt-2 text-xs text-slate-500">{t("分支：拒绝、取消、改期、争议、返工。追加费用必须产生新报价版本并重新审批。", "Branches: reject, cancel, reschedule, dispute, rework. Any extra cost needs a new quote version and re-approval.")}</p>
        </section>

        <section>
          <SectionTitle title={t("需要对接的外部系统", "External systems to integrate")} desc={t(
            "原型里全部是假数据。真实接入前每一项都要先做授权 POC：拿测试账号、文档、字段、频率限制、删除语义，并书面确认商业用途。",
            "Everything here is fake data. Before going live, each one needs an authorised POC: test account, docs, fields, rate limits, deletion semantics, and written sign-off on commercial use.",
          )} />
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-sm">
              <thead className="border-b border-slate-200 bg-slate-50/80 text-left text-xs text-slate-500">
                <tr><th className="px-4 py-2.5 font-medium">{t("系统", "System")}</th><th className="px-4 py-2.5 font-medium">{t("优先级", "Priority")}</th><th className="px-4 py-2.5 font-medium">{t("数据方向", "Data flow")}</th><th className="px-4 py-2.5 font-medium">{t("原型中出现在", "Where in prototype")}</th><th className="px-4 py-2.5 font-medium">{t("关键风险 / 做法", "Key risk / approach")}</th></tr>
              </thead>
              <tbody>
                {INTEGRATIONS.map((x) => (
                  <tr key={x.sys[1]} className="border-b border-slate-100 align-top last:border-0">
                    <td className="px-4 py-3 font-medium text-slate-900">{x.sys[0] === x.sys[1] ? x.sys[0] : t(...x.sys)}</td>
                    <td className="px-4 py-3"><Badge tone={x.pri.startsWith("P0") ? "brand" : x.pri === "P1" ? "sky" : "neutral"}>{x.pri === "P0 读 / P1 写" ? t(x.pri, "P0 read / P1 write") : x.pri}</Badge></td>
                    <td className="px-4 py-3 text-slate-600">{t(...x.dir)}</td>
                    <td className="px-4 py-3 text-slate-600">{t(...x.where)}</td>
                    <td className="px-4 py-3 text-slate-600">{t(...x.risk)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid gap-8 lg:grid-cols-2">
          <div>
            <SectionTitle title={t("AI 放在哪、能做到哪一步", "Where AI sits and how far it goes")} desc={t(
              "首期只开 L1 只读 / L2 建议 / L3 草稿。价格计算走确定性引擎，不靠大模型；AI 不下单、不付款、不认证质量。原型里紫色卡片都是 AI 建议。",
              "Phase 1 enables only L1 read / L2 suggest / L3 draft. Prices come from a deterministic engine, not an LLM; AI never places orders, pays, or certifies quality. Purple cards in the prototype are AI suggestions.",
            )} />
            <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
              {AGENTS.map((a) => (
                <li key={a.name} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
                  <div className="flex items-start gap-2.5">
                    <span className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-md bg-violet-50 text-violet-600"><Icon name="sparkles" className="h-3.5 w-3.5" /></span>
                    <div><div className="font-medium text-slate-900">{a.name}</div><div className="text-xs text-slate-500">{t(...a.io)}</div></div>
                  </div>
                  <div className="shrink-0 text-right"><Badge tone="violet">{t(...a.lvl)}</Badge><div className="mt-1 text-xs text-slate-400">{t(...a.where)}</div></div>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <SectionTitle title={t("平台怎么赚钱", "How the platform makes money")} />
            <div className="space-y-2 text-sm text-slate-700">
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">{t(<><b className="text-slate-900">自营订单</b>：售价 − 人工 − 材料 − 差旅 = 贡献利润（假设毛利约 30%）</>, <><b className="text-slate-900">In-house orders</b>: price − labour − materials − travel = contribution (assumed ~30% margin)</>)}</div>
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">{t(<><b className="text-slate-900">第三方订单</b>：交易服务费（测试 5–15%，原型用 12%）− 平台直接成本</>, <><b className="text-slate-900">Third-party orders</b>: transaction fee (testing 5–15%, 12% here) − direct platform costs</>)}</div>
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">{t(<><b className="text-slate-900">后续</b>：企业 SaaS $99–999/月，实施费 $1,500–15,000</>, <><b className="text-slate-900">Later</b>: enterprise SaaS $99–999/month, setup fees $1,500–15,000</>)}</div>
              <div className="flex gap-2 rounded-lg bg-emerald-50 p-3.5 text-emerald-900 ring-1 ring-inset ring-emerald-200"><Icon name="checkCircle" className="mt-0.5 h-4 w-4 text-emerald-600" /><span>{t(<><b>Go / No-Go</b>：≥100 笔真实付费订单，准时率 ≥95%，首次验收 ≥95%，返工 ≤5%，逐单贡献为正</>, <><b>Go / No-Go</b>: ≥100 real paid orders, on-time ≥95%, first-pass QA ≥95%, rework ≤5%, positive contribution per order</>)}</span></div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

function SectionTitle({ title, desc }: { title: React.ReactNode; desc?: React.ReactNode }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-semibold tracking-tight text-slate-900">{title}</h2>
      {desc && <p className="mt-1 max-w-4xl text-sm text-slate-500">{desc}</p>}
    </div>
  );
}
