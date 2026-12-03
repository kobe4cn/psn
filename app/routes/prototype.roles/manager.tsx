// PROTOTYPE — 物业经理：手机网页为主（D3），另保留桌面版用于批量处理。需求收件箱、套餐报价、授权审批、物业组合。
import { useState, type ReactNode } from "react";
import { useT } from "./i18n";
import { SKUS, MANAGERS, PROPERTIES, AUTHORITY_SOURCE, authorityOf, agencyById, agencyOfOrder, landlordOf, orderPhase, prop, useStore, type Order, type State } from "./store";
import { Icon } from "./icons";
import { InspectionPanel, needsInspectionAction } from "./inspection";
import { AiCard, AppBar, DeviceStage, DeviceToggle, MobileApp, PhoneFrame, Avatar, Badge, Btn, Card, Empty, Notice, PageHeader, PhaseBadge, QuoteTable, SourceBadge, Stat, TABLE, TD, TH, THEAD, TR, WOBadge, Workspace, nzd, type NavItem } from "./ui";

type Tab = "inbox" | "portfolio" | "orders";

/** 物业经理只看到自己公司的数据（按物业公司隔离） */
type Me = { name: string; agencyId: string; agency: string };
function scoped(state: State, me: Me) {
  const orders = state.orders.filter((o) => agencyOfOrder(o) === me.agencyId);
  const props = PROPERTIES.filter((p) => p.agencyId === me.agencyId);
  return { orders, props };
}

export function Manager() {
  const { state } = useStore();
  const [device, setDevice] = useState<"mobile" | "desktop">("mobile");
  const [mid, setMid] = useState("M1");
  const { t } = useT();
  const m = MANAGERS.find((x) => x.id === mid)!;
  const me: Me = { name: m.name, agencyId: m.agencyId, agency: agencyById(state, m.agencyId).name };
  const who = (
    <label className="block text-xs text-slate-500">{t("以谁的身份查看", "View as")}
      <select value={mid} onChange={(e) => setMid(e.target.value)} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800">
        {MANAGERS.map((x) => <option key={x.id} value={x.id}>{x.name} · {agencyById(state, x.agencyId).name}</option>)}
      </select>
      <span className="mt-1 block">{t("切换公司后只能看到那家公司的物业和订单", "Each agency only sees its own properties and orders")}</span>
    </label>
  );
  if (device === "desktop") return <ManagerDesktop me={me} toggle={<div className="flex items-end gap-3"><div className="w-64">{who}</div><DeviceToggle value={device} onChange={setDevice} /></div>} />;
  return (
    <DeviceStage
      icon="clipboard"
      role={t("物业经理", "Property manager")}
      context={t(`${me.name} · ${me.agency}。手机网页，Magic link 登录，不用装 App。`, `${me.name} · ${me.agency}. Mobile web with magic-link sign-in; no app to install.`)}
      controls={<div className="space-y-3">{who}<DeviceToggle value={device} onChange={setDevice} /></div>}
      points={[
        t("Palace 退租事件自动变成待办，按 AI 建议一键报价", "Palace move-outs become to-dos; quote from the AI suggestion in one tap"),
        t("授权额度内直接批准，超额推给业主", "Approve within the authority limit; escalate above it"),
        t("在现场确认钥匙收回、逐项判定终检责任", "Confirm keys and decide inspection liability on site"),
        t("随时查看每个工单的进度", "Check every work order's progress anytime"),
      ]}
    >
      <PhoneFrame title="PSN Manager"><ManagerMobile key={me.agencyId} me={me} /></PhoneFrame>
    </DeviceStage>
  );
}

function ManagerMobile({ me }: { me: Me }) {
  const { state: all, dispatch } = useStore();
  const { orders, props: PROPS } = scoped(all, me);
  const state = { orders };
  const { t, tx } = useT();
  const [tab, setTab] = useState<Tab>("inbox");
  const inbox = state.orders.filter((o) => ["Demand", "Quoted", "PendingApproval"].includes(o.status));
  const inspectTodo = state.orders.filter(needsInspectionAction);
  const tracked = state.orders.filter((o) => ["Approved", "Settled", "Rejected"].includes(o.status));
  const title = { inbox: t("待办", "Inbox"), portfolio: t("物业", "Properties"), orders: t("订单", "Orders") }[tab];
  return (
    <MobileApp
      bar={<AppBar title={title} sub={`${me.name} · ${me.agency}`} right={<Avatar name={me.name} />} />}
      tabs={[
        { key: "inbox" as Tab, label: t("待办", "Inbox"), icon: "inbox", count: inbox.length + inspectTodo.length },
        { key: "portfolio" as Tab, label: t("物业", "Properties"), icon: "building" },
        { key: "orders" as Tab, label: t("订单", "Orders"), icon: "clipboard" },
      ]}
      current={tab}
      onChange={setTab}
    >
      {tab === "inbox" && (
        <div className="space-y-3 p-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              [state.orders.filter((o) => o.status === "Demand").length, t("待处理", "Open")],
              [state.orders.filter((o) => o.status === "PendingApproval").length, t("待业主批", "With landlord")],
              [state.orders.filter((o) => o.status === "Approved" && orderPhase(o) !== "Completed").length, t("执行中", "In progress")],
            ].map(([n, l], i) => (
              <div key={i} className="rounded-lg border border-slate-200 bg-white py-2"><div className="text-lg font-semibold tabular-nums text-slate-900">{n}</div><div className="text-[11px] text-slate-500">{l}</div></div>
            ))}
          </div>
          {inspectTodo.map((o) => <InspectionPanel key={o.id} o={o} mobile />)}
          {inbox.length === 0 && inspectTodo.length === 0 && <Empty text={t("全部处理完了", "All clear")} />}
          {inbox.map((o) => <InboxCard key={o.id} o={o} dispatch={dispatch} mobile />)}
        </div>
      )}
      {tab === "portfolio" && (
        <ul className="divide-y divide-slate-100 bg-white">
          {PROPS.map((p) => {
            const l = landlordOf(p.id);
            return (
              <li key={p.id} className="px-4 py-3">
                <div className="flex items-start justify-between gap-2">
                  <div><div className="font-medium text-slate-900">{p.address}</div><div className="text-xs text-slate-500">{p.suburb} · {t(`${p.bedrooms} 居`, `${p.bedrooms} bed`)} · {l.name} ≤ {nzd(authorityOf(p.id).amount)}</div></div>
                </div>
                <div className="mt-1 text-xs text-slate-500">{tx(p.tenant)}{p.tenancyEnd && <> · {t("租约至", "Lease ends")} {p.tenancyEnd}</>}</div>
                {p.nextTrigger && <div className="mt-1.5"><Badge tone="amber">{tx(p.nextTrigger)}</Badge></div>}
              </li>
            );
          })}
        </ul>
      )}
      {tab === "orders" && (
        <div className="space-y-3 p-3">
          {tracked.map((o) => (
            <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><div className="truncate font-medium text-slate-900">{tx(o.title)}</div><div className="text-xs text-slate-500">{prop(o.propertyId).address} · {nzd(o.quote?.total ?? 0)}</div></div>
                <PhaseBadge phase={orderPhase(o)} />
              </div>
              {o.rejectReason && <div className="mt-2 text-xs text-rose-600">{t("业主拒绝", "Landlord rejected")}：{tx(o.rejectReason)}</div>}
              {o.inspection && <div className="mt-2"><InspectionPanel o={o} compact mobile /></div>}
              <ul className="mt-2 space-y-1.5">
                {o.workOrders.map((w) => <li key={w.id} className="flex items-center justify-between gap-2 text-xs text-slate-600"><span className="truncate">{tx(w.label)}</span><WOBadge status={w.status} /></li>)}
              </ul>
            </div>
          ))}
          {!tracked.length && <Empty text={t("还没有下单的订单", "No orders yet")} />}
        </div>
      )}
    </MobileApp>
  );
}

function ManagerDesktop({ toggle, me }: { toggle: ReactNode; me: Me }) {
  const { state: all, dispatch } = useStore();
  const { orders, props: PROPS } = scoped(all, me);
  const state = { orders };
  const { t, tx } = useT();
  const [tab, setTab] = useState<Tab>("inbox");
  const inbox = state.orders.filter((o) => ["Demand", "Quoted", "PendingApproval"].includes(o.status));
  const inspectTodo = state.orders.filter(needsInspectionAction);
  const active = state.orders.filter((o) => o.status === "Approved");
  const spend = state.orders.filter((o) => ["Approved", "Settled"].includes(o.status)).reduce((a, o) => a + (o.quote?.total ?? 0), 0);
  const items: NavItem<Tab>[] = [
    { key: "inbox", label: t("需求收件箱", "Demand inbox"), icon: "inbox", count: inbox.length + inspectTodo.length, alert: true },
    { key: "portfolio", label: t("物业组合", "Portfolio"), icon: "building", count: PROPS.length },
    { key: "orders", label: t("订单跟踪", "Order tracking"), icon: "clipboard", count: active.length },
  ];

  return (
    <Workspace
      title={t("物业工作台", "Manager workspace")}
      subtitle={me.agency}
      items={items}
      current={tab}
      onChange={setTab}
      footer={
        <>
          <div className="mb-2 flex items-center gap-2"><Avatar name={me.name} className="h-7 w-7 text-[11px]" /><div><div className="font-medium text-slate-700">{me.name}</div><div>{t("物业经理", "Property manager")}</div></div></div>
          <div className="space-y-1">
            <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t(`Palace 已同步 ${agencyById(all, me.agencyId).integrations.palace.lastSync?.slice(6) ?? "—"}`, `Palace synced ${agencyById(all, me.agencyId).integrations.palace.lastSync?.slice(6) ?? "—"}`)}</div>
            <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t("租客报修 PWA", "Renter repair PWA")}</div>
            <div className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t("巡检记录", "Inspection records")}</div>
          </div>
        </>
      }
    >
      <div className="mb-4 flex justify-end">{toggle}</div>
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat icon="inbox" label={t("待处理需求", "Open demands")} value={state.orders.filter((o) => o.status === "Demand").length} hint={t("含 Palace 事件与报修", "Palace events and repair requests")} />
        <Stat icon="clock" label={t("等待业主审批", "Awaiting landlord")} value={state.orders.filter((o) => o.status === "PendingApproval").length} />
        <Stat icon="wrench" label={t("执行中订单", "Orders in progress")} value={active.filter((o) => orderPhase(o) !== "Completed").length} />
        <Stat icon="wallet" label={t("本月已批准服务（含 GST）", "Approved this month (incl. GST)")} value={nzd(spend)} />
      </div>

      {tab === "inbox" && (
        <>
          <PageHeader title={t("需求收件箱", "Demand inbox")} desc={t("Palace 事件、租客报修和巡检异常汇总到这里，按 AI 建议报价，额度内直接批准。", "Palace events, renter repairs and inspection issues land here. Quote from the AI suggestion and approve within your limit.")} />
          <div className="space-y-4">
            {inspectTodo.map((o) => <InspectionPanel key={o.id} o={o} />)}
            {inbox.length === 0 && inspectTodo.length === 0 && <Empty text={t("全部处理完了", "All clear")} />}
            {inbox.map((o) => <InboxCard key={o.id} o={o} dispatch={dispatch} />)}
          </div>
        </>
      )}

      {tab === "portfolio" && (
        <>
          <PageHeader title={t("物业组合", "Portfolio")} desc={t("平台根据租约、巡检、合规到期主动发现服务需求，而不是等出问题再打电话。", "The platform spots service needs from tenancies, inspections and compliance dates, instead of waiting for a phone call when something breaks.")} />
          <Card flush>
            <table className={TABLE}>
              <thead className={THEAD}>
                <tr><th className={TH}>{t("物业", "Property")}</th><th className={TH}>{t("户型", "Beds")}</th><th className={TH}>{t("业主 / 授权额度", "Landlord / authority")}</th><th className={TH}>{t("租客", "Renter")}</th><th className={TH}>{t("即将触发", "Upcoming trigger")}</th><th className={`${TH} text-right`}>{t("进行中", "Open")}</th></tr>
              </thead>
              <tbody>
                {PROPS.map((p) => {
                  const l = landlordOf(p.id);
                  const n = state.orders.filter((o) => o.propertyId === p.id && !["Settled", "Rejected"].includes(o.status)).length;
                  return (
                    <tr key={p.id} className={TR}>
                      <td className={TD}><div className="font-medium text-slate-900">{p.address}</div><div className="text-xs text-slate-500">{p.suburb}</div></td>
                      <td className={TD}>{t(`${p.bedrooms} 居`, `${p.bedrooms} bed`)}</td>
                      <td className={TD}>{l.name} <div className="text-xs text-slate-500">≤ {nzd(authorityOf(p.id).amount)} · {tx(AUTHORITY_SOURCE[authorityOf(p.id).source])}</div></td>
                      <td className={TD}>{tx(p.tenant)}{p.tenancyEnd && <div className="text-xs text-slate-500">{t("租约至", "Lease ends")} {p.tenancyEnd}</div>}</td>
                      <td className={TD}>{p.nextTrigger ? <Badge tone="amber">{tx(p.nextTrigger)}</Badge> : <span className="text-xs text-slate-400">—</span>}</td>
                      <td className={`${TD} text-right tabular-nums`}>{n || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </Card>
        </>
      )}

      {tab === "orders" && (
        <>
          <PageHeader title={t("订单跟踪", "Order tracking")} desc={t("已下单的订单和其中每个工单的执行状态。", "Ordered jobs and the status of each work order.")} />
          <div className="space-y-3">
            {state.orders.filter((o) => ["Approved", "Settled", "Rejected"].includes(o.status)).map((o) => (
              <Card key={o.id}>
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0"><span className="font-mono text-xs text-slate-400">{o.id}</span> <span className="font-medium text-slate-900">{prop(o.propertyId).address}</span> <span className="text-slate-500">· {tx(o.title)}</span></div>
                  <div className="flex shrink-0 items-center gap-3"><span className="text-sm font-medium tabular-nums">{nzd(o.quote?.total ?? 0)}</span><PhaseBadge phase={orderPhase(o)} /></div>
                </div>
                {o.rejectReason && <div className="mt-2"><Notice tone="red" icon="xCircle">{t("业主拒绝", "Landlord rejected")}：{tx(o.rejectReason)}</Notice></div>}
                {o.inspection && <div className="mt-3"><InspectionPanel o={o} compact /></div>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {o.workOrders.map((w) => (
                    <div key={w.id} className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700">
                      {tx(w.label)}<WOBadge status={w.status} />
                    </div>
                  ))}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </Workspace>
  );
}

function InboxCard({ o, dispatch, mobile }: { o: Order; dispatch: ReturnType<typeof useStore>["dispatch"]; mobile?: boolean }) {
  const { t, tx, sx } = useT();
  const p = prop(o.propertyId);
  const l = landlordOf(o.propertyId);
  const lim = authorityOf(o.propertyId);
  const within = o.quote && (o.quote.subtotal <= lim.amount || o.urgent);
  return (
    <div className={`rounded-xl border bg-white ${mobile ? "p-3.5" : "p-5"} shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${o.urgent ? "border-rose-300 ring-4 ring-rose-50" : "border-slate-200"}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge source={o.source} />
            {o.urgent && <Badge tone="solidRed">{t("紧急", "Urgent")}</Badge>}
            <span className="font-mono text-xs text-slate-400">{o.id}</span><span className="text-xs text-slate-400">· {o.createdAt}</span>
            {mobile && <PhaseBadge phase={orderPhase(o)} />}
          </div>
          <div className="mt-1.5 text-base font-semibold text-slate-900">{tx(o.title)}</div>
          <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><Icon name="pin" className="h-3.5 w-3.5" />{p.address}, {p.suburb}</div>
          <div className="mt-2 text-sm text-slate-600">{tx(o.description)}</div>
        </div>
        {!mobile && <PhaseBadge phase={orderPhase(o)} />}
      </div>

      <div className={`mt-4 grid gap-3 ${mobile ? "" : "lg:grid-cols-2"}`}>
        {o.suggestion && (
          <AiCard agent={o.suggestion.agent} level="L2" actions={o.status === "Demand" && <Btn small icon="sparkles" onClick={() => dispatch({ type: "CREATE_QUOTE", orderId: o.id })}>{t("按建议生成报价", "Create quote from suggestion")}</Btn>}>
            {tx(o.suggestion.text)}
            <div className="mt-1 text-xs text-slate-500">{o.suggestion.skuIds.map((k) => `${sx(SKUS[k].name)} ${nzd(SKUS[k].price)}`).join(" · ")}</div>
          </AiCard>
        )}
        {o.triage && (
          <AiCard agent="Triage Agent" level="L2">
            {t("类别", "Category")}：{tx(o.triage.category)}；{t("风险", "Risk")}：{tx(o.triage.risk)}
            {o.triage.missing.length > 0 && <div className="text-amber-700">{t("缺失", "Missing")}：{o.triage.missing.map((m) => <span key={m}>{tx(m)}</span>)}</div>}
          </AiCard>
        )}
        {o.status === "Demand" && o.needsManualQuote && (
          <Notice tone="slate" icon="clock">
            {t("非标准维修，已转平台运营人工报价（需上门评估 + 人工 + 材料）。", "Non-standard repair, sent to platform ops for a manual quote (call-out + labour + materials).")}
            <div className="mt-1 text-xs text-slate-500">{t("切到「平台调度 › 人工报价」处理。", "Switch to Platform dispatch › Manual quote.")}</div>
          </Notice>
        )}
        {o.quote && <QuoteTable quote={o.quote} />}
      </div>

      {o.status === "Quoted" && o.quote && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
          <span className="flex-1">
            {t(
              <>审批规则：这套物业的授权额度 ≤ {nzd(lim.amount)}（不含 GST，{tx(AUTHORITY_SOURCE[lim.source])}），业主 <b>{l.name}</b>。本单 {nzd(o.quote.subtotal)}</>,
              <>Approval rule: this property's authority is up to {nzd(lim.amount)} (excl. GST, {tx(AUTHORITY_SOURCE[lim.source])}), landlord <b>{l.name}</b>. This order is {nzd(o.quote.subtotal)}</>,
            )}
            {within
              ? <b className="text-emerald-700"> → {o.urgent ? t("紧急，你可直接批准", "urgent, you can approve directly") : t("在额度内，你可直接批准", "within your limit, you can approve directly")}</b>
              : <b className="text-amber-700"> → {t("超出额度，需业主审批", "over the limit, needs landlord approval")}</b>}
          </span>
          {within ? <Btn kind="ok" icon="check" full={mobile} onClick={() => dispatch({ type: "MANAGER_APPROVE", orderId: o.id })}>{t("批准并下单", "Approve & order")}</Btn>
            : <Btn icon="send" full={mobile} onClick={() => dispatch({ type: "SEND_APPROVAL", orderId: o.id })}>{t("提交业主审批（发送邮件/短信链接）", "Send to landlord (email / SMS link)")}</Btn>}
        </div>
      )}
      {o.status === "PendingApproval" && <div className="mt-4"><Notice tone="amber" icon="clock">{t(`已发送给业主 ${l.name}，等待审批。报价 ${o.quote?.validUntil} 过期后不可下单。`, `Sent to landlord ${l.name}, awaiting approval. The quote can't be ordered after ${o.quote?.validUntil}.`)}</Notice></div>}
    </div>
  );
}
