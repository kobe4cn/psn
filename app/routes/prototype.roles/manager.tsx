// PROTOTYPE — 物业经理：桌面工作台。需求收件箱、套餐报价、授权审批、物业组合。
import { useState } from "react";
import { useT } from "./i18n";
import { SKUS, PROPERTIES, landlordOf, orderPhase, prop, useStore, type Order } from "./store";
import { InspectionPanel, needsInspectionAction } from "./inspection";
import { AiCard, Btn, PhaseBadge, QuoteTable, SourceBadge, Stat, WOBadge, nzd } from "./ui";

type Tab = "inbox" | "portfolio" | "orders";

export function Manager() {
  const { state, dispatch } = useStore();
  const { t, tx } = useT();
  const [tab, setTab] = useState<Tab>("inbox");
  const inbox = state.orders.filter((o) => ["Demand", "Quoted", "PendingApproval"].includes(o.status));
  const inspectTodo = state.orders.filter(needsInspectionAction);
  const active = state.orders.filter((o) => o.status === "Approved");
  const spend = state.orders.filter((o) => ["Approved", "Settled"].includes(o.status)).reduce((a, o) => a + (o.quote?.total ?? 0), 0);
  const TABS: [Tab, string, string, number][] = [
    ["inbox", "需求收件箱", "Demand inbox", inbox.length + inspectTodo.length],
    ["portfolio", "物业组合", "Portfolio", PROPERTIES.length],
    ["orders", "订单跟踪", "Order tracking", active.length],
  ];

  return (
    <div className="flex min-h-screen bg-slate-50 pb-24 text-slate-800">
      <aside className="w-60 shrink-0 border-r border-slate-200 bg-white p-4">
        <div className="mb-1 text-sm font-bold text-teal-700">PSN · {t("物业工作台", "Manager workspace")}</div>
        <div className="mb-6 text-xs text-slate-500">Lisa Park · Harbour Property Mgmt</div>
        {TABS.map(([k, zh, en, n]) => (
          <button key={k} onClick={() => setTab(k)} className={`mb-1 flex w-full items-center justify-between gap-2 rounded-md px-3 py-2 text-left text-sm ${tab === k ? "bg-teal-50 font-medium text-teal-800" : "hover:bg-slate-50"}`}>
            <span>{t(zh, en)}</span><span className="rounded-full bg-slate-100 px-2 text-xs">{n}</span>
          </button>
        ))}
        <div className="mt-8 rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
          <div className="font-medium text-slate-700">{t("数据来源", "Data sources")}</div>
          <div className="mt-1">● {t("Palace（只读）上次同步 08:12", "Palace (read-only), last sync 08:12")}</div>
          <div>● {t("租客报修 PWA", "Tenant repair PWA")}</div>
          <div>● {t("巡检记录", "Inspection records")}</div>
        </div>
      </aside>

      <main className="flex-1 space-y-6 p-6">
        <div className="grid grid-cols-4 gap-4">
          <Stat label={t("待处理需求", "Open demands")} value={state.orders.filter((o) => o.status === "Demand").length} hint={t("含 Palace 事件与报修", "Palace events and repair requests")} />
          <Stat label={t("等待业主审批", "Awaiting landlord")} value={state.orders.filter((o) => o.status === "PendingApproval").length} />
          <Stat label={t("执行中订单", "Orders in progress")} value={active.filter((o) => orderPhase(o) !== "Completed").length} />
          <Stat label={t("本月已批准服务（含 GST）", "Approved this month (incl. GST)")} value={nzd(spend)} />
        </div>

        {tab === "inbox" && (
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">{t("需求收件箱", "Demand inbox")}</h2>
            {inspectTodo.map((o) => <InspectionPanel key={o.id} o={o} />)}
            {inbox.length === 0 && inspectTodo.length === 0 && <div className="text-sm text-slate-500">{t("全部处理完了", "All clear")} 🎉</div>}
            {inbox.map((o) => <InboxCard key={o.id} o={o} dispatch={dispatch} />)}
          </section>
        )}

        {tab === "portfolio" && (
          <section>
            <h2 className="mb-3 text-lg font-semibold">{t("物业组合 · 生命周期触发", "Portfolio · lifecycle triggers")}</h2>
            <p className="mb-3 text-sm text-slate-500">{t("平台根据租约、巡检、合规到期主动发现服务需求，而不是等出问题再打电话。", "The platform spots service needs from tenancies, inspections and compliance dates, instead of waiting for a phone call when something breaks.")}</p>
            <table className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white text-sm">
              <thead className="bg-slate-50 text-left text-xs text-slate-500">
                <tr><th className="px-4 py-2">{t("物业", "Property")}</th><th className="px-4 py-2">{t("户型", "Beds")}</th><th className="px-4 py-2">{t("业主 / 授权额度", "Landlord / authority")}</th><th className="px-4 py-2">{t("租客", "Tenant")}</th><th className="px-4 py-2">{t("即将触发", "Upcoming trigger")}</th><th className="px-4 py-2">{t("进行中", "Open")}</th></tr>
              </thead>
              <tbody>
                {PROPERTIES.map((p) => {
                  const l = landlordOf(p.id);
                  const n = state.orders.filter((o) => o.propertyId === p.id && !["Settled", "Rejected"].includes(o.status)).length;
                  return (
                    <tr key={p.id} className="border-t border-slate-100">
                      <td className="px-4 py-2"><div className="font-medium">{p.address}</div><div className="text-xs text-slate-500">{p.suburb}</div></td>
                      <td className="px-4 py-2">{t(`${p.bedrooms} 居`, `${p.bedrooms} bed`)}</td>
                      <td className="px-4 py-2">{l.name} <span className="text-xs text-slate-500">≤{nzd(l.authorityLimit)}</span></td>
                      <td className="px-4 py-2">{tx(p.tenant)}{p.tenancyEnd && <div className="text-xs text-slate-500">{t("租约至", "Lease ends")} {p.tenancyEnd}</div>}</td>
                      <td className="px-4 py-2">{p.nextTrigger ? <span className="rounded bg-amber-50 px-2 py-0.5 text-xs text-amber-800">{tx(p.nextTrigger)}</span> : <span className="text-xs text-slate-400">—</span>}</td>
                      <td className="px-4 py-2">{n || "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>
        )}

        {tab === "orders" && (
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("订单跟踪", "Order tracking")}</h2>
            {state.orders.filter((o) => ["Approved", "Settled", "Rejected"].includes(o.status)).map((o) => (
              <div key={o.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center justify-between gap-3">
                  <div><span className="font-medium">{o.id}</span> · {prop(o.propertyId).address} · {tx(o.title)}</div>
                  <div className="flex shrink-0 items-center gap-2"><span className="text-sm tabular-nums">{nzd(o.quote?.total ?? 0)}</span><PhaseBadge phase={orderPhase(o)} /></div>
                </div>
                {o.rejectReason && <div className="mt-1 text-sm text-rose-600">{t("业主拒绝", "Landlord rejected")}：{tx(o.rejectReason)}</div>}
                {o.inspection && <div className="mt-3"><InspectionPanel o={o} compact /></div>}
                <div className="mt-3 flex flex-wrap gap-2">
                  {o.workOrders.map((w) => (
                    <div key={w.id} className="rounded-lg bg-slate-50 px-3 py-1.5 text-xs">
                      <span className="mr-2">{tx(w.label)}</span><WOBadge status={w.status} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}

function InboxCard({ o, dispatch }: { o: Order; dispatch: ReturnType<typeof useStore>["dispatch"] }) {
  const { t, tx, sx } = useT();
  const p = prop(o.propertyId);
  const l = landlordOf(o.propertyId);
  const within = o.quote && (o.quote.subtotal <= l.authorityLimit || o.urgent);
  return (
    <div className={`rounded-xl border bg-white p-5 ${o.urgent ? "border-red-300 ring-2 ring-red-100" : "border-slate-200"}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <SourceBadge source={o.source} />
            {o.urgent && <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-semibold text-white">{t("紧急", "Urgent")}</span>}
            <span className="text-xs text-slate-400">{o.id} · {o.createdAt}</span>
          </div>
          <div className="mt-1 text-base font-semibold">{p.address}, {p.suburb} — {tx(o.title)}</div>
          <div className="text-sm text-slate-600">{tx(o.description)}</div>
        </div>
        <PhaseBadge phase={orderPhase(o)} />
      </div>

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        {o.suggestion && (
          <AiCard agent={o.suggestion.agent} level="L2" actions={o.status === "Demand" && <Btn small onClick={() => dispatch({ type: "CREATE_QUOTE", orderId: o.id })}>{t("按建议生成报价", "Create quote from suggestion")}</Btn>}>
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
          <div className="rounded-lg border border-dashed border-slate-300 p-3 text-sm text-slate-500">
            {t("非标准维修，已转平台运营人工报价（需上门评估 + 人工 + 材料）。", "Non-standard repair, sent to platform ops for a manual quote (call-out + labour + materials).")}<br />
            → {t("切到「平台调度 › 人工报价」处理。", "Switch to Platform dispatch › Manual quote.")}
          </div>
        )}
        {o.quote && <QuoteTable quote={o.quote} />}
      </div>

      {o.status === "Quoted" && o.quote && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 p-3 text-sm">
          <span>
            {t(
              <>审批规则：业主 <b>{l.name}</b> 授权你自动审批 ≤ {nzd(l.authorityLimit)}（不含 GST）。本单 {nzd(o.quote.subtotal)}</>,
              <>Approval rule: landlord <b>{l.name}</b> lets you auto-approve up to {nzd(l.authorityLimit)} (excl. GST). This order is {nzd(o.quote.subtotal)}</>,
            )}
            {within
              ? <b className="text-emerald-700"> → {o.urgent ? t("紧急，你可直接批准", "urgent, you can approve directly") : t("在额度内，你可直接批准", "within your limit, you can approve directly")}</b>
              : <b className="text-amber-700"> → {t("超出额度，需业主审批", "over the limit, needs landlord approval")}</b>}
          </span>
          {within ? <Btn kind="ok" onClick={() => dispatch({ type: "MANAGER_APPROVE", orderId: o.id })}>{t("批准并下单", "Approve & order")}</Btn>
            : <Btn onClick={() => dispatch({ type: "SEND_APPROVAL", orderId: o.id })}>{t("提交业主审批（发送邮件/短信链接）", "Send to landlord (email / SMS link)")}</Btn>}
        </div>
      )}
      {o.status === "PendingApproval" && <div className="mt-3 text-sm text-amber-700">{t(`已发送给业主 ${l.name}，等待审批。报价 ${o.quote?.validUntil} 过期后不可下单。`, `Sent to landlord ${l.name}, awaiting approval. The quote can't be ordered after ${o.quote?.validUntil}.`)}</div>}
    </div>
  );
}
