// PROTOTYPE — 房东/业主：窄屏网页（邮件/短信链接进入）。审批、看证据、看支出。
import { useState } from "react";
import { useT } from "./i18n";
import { LANDLORDS, PROPERTIES, orderPhase, prop, supplier, useStore, PHASE_RANK } from "./store";
import { Btn, PhaseBadge, PhotoTiles, QuoteTable, SourceBadge, WOBadge, nzd } from "./ui";

const REASONS = ["价格高于预期", "想先自己找人", "暂不需要", "需要先和物业经理沟通"];

export function Landlord() {
  const { state, dispatch } = useStore();
  const { t, s, tx } = useT();
  const [lid, setLid] = useState("L1");
  const [rejecting, setRejecting] = useState<string | null>(null);
  const me = LANDLORDS.find((l) => l.id === lid)!;
  const myProps = PROPERTIES.filter((p) => p.landlordId === lid);
  const mine = state.orders.filter((o) => prop(o.propertyId).landlordId === lid);
  const pending = mine.filter((o) => o.status === "PendingApproval");
  const progress = mine.filter((o) => ["Approved", "Settled"].includes(o.status));
  const spent = progress.reduce((a, o) => a + (o.quote?.total ?? 0), 0);

  return (
    <div className="min-h-screen bg-stone-100 pb-32 text-slate-800">
      <div className="bg-stone-900 text-stone-100">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-5 py-4">
          <div><div className="text-xs text-stone-400">{t("业主中心", "Landlord portal")}</div><div className="text-lg font-semibold">{t(`你好，${me.name}`, `Hi ${me.name}`)}</div></div>
          <select value={lid} onChange={(e) => setLid(e.target.value)} className="rounded bg-stone-800 px-2 py-1 text-sm">
            {LANDLORDS.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
          </select>
        </div>
      </div>

      <div className="mx-auto max-w-2xl space-y-6 px-5 py-6">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl bg-white p-3"><div className="text-2xl font-semibold">{myProps.length}</div><div className="text-xs text-slate-500">{t("我的物业", "My properties")}</div></div>
          <div className="rounded-xl bg-white p-3"><div className="text-2xl font-semibold text-amber-600">{pending.length}</div><div className="text-xs text-slate-500">{t("待我审批", "Awaiting my approval")}</div></div>
          <div className="rounded-xl bg-white p-3"><div className="text-2xl font-semibold">{nzd(spent)}</div><div className="text-xs text-slate-500">{t("本年服务支出", "Service spend this year")}</div></div>
        </div>

        <section>
          <h2 className="mb-2 font-semibold">{t("待你审批", "Needs your approval")}</h2>
          {pending.length === 0 && <div className="rounded-xl bg-white p-4 text-sm text-slate-500">{t("暂无。", "Nothing right now.")}</div>}
          {pending.map((o) => (
            <div key={o.id} className="mb-3 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center gap-2"><SourceBadge source={o.source} /><span className="text-xs text-slate-400">{o.id}</span></div>
              <div className="mt-1 font-semibold">{prop(o.propertyId).address} · {tx(o.title)}</div>
              <p className="mb-3 text-sm text-slate-600">{tx(o.description)}</p>
              {o.quote && <QuoteTable quote={o.quote} />}
              <p className="mt-2 text-xs text-slate-500">
                {t(
                  `为什么需要你审批：金额 ${nzd(o.quote?.subtotal ?? 0)} 超过你授权物业经理自动审批的 ${nzd(me.authorityLimit)}。`,
                  `Why you're asked: ${nzd(o.quote?.subtotal ?? 0)} is above the ${nzd(me.authorityLimit)} your property manager can auto-approve.`,
                )}
                {o.quote && o.quote.lines.length > 2 && <> {t("批准后先做退租终检（对照入住报告），物业经理判定责任后再清洁、草坪、维修评估，最后摄影，完成后可在授权渠道上架。终检发现的追加项目会生成新的报价版本。", "Once approved: a final inspection against the move-in report first; after the manager decides liability, cleaning, lawn and maintenance check, then photos, then it can be listed on authorised channels. Extra items from the inspection get a new quote version.")}</>}
              </p>
              {rejecting === o.id ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {REASONS.map((r) => <Btn key={r} small kind="danger" onClick={() => { dispatch({ type: "LANDLORD_REJECT", orderId: o.id, reason: r }); setRejecting(null); }}>{tx(r)}</Btn>)}
                  <Btn small kind="ghost" onClick={() => setRejecting(null)}>{t("取消", "Cancel")}</Btn>
                </div>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Btn kind="ok" onClick={() => dispatch({ type: "LANDLORD_APPROVE", orderId: o.id })}>{t(`批准 ${nzd(o.quote?.total ?? 0)}（含 GST）`, `Approve ${nzd(o.quote?.total ?? 0)} (incl. GST)`)}</Btn>
                  <Btn kind="ghost" onClick={() => setRejecting(o.id)}>{t("拒绝", "Reject")}</Btn>
                  <Btn kind="ghost" onClick={() => alert(s("原型：会打开与物业经理的留言", "Prototype: opens a message thread with the property manager"))}>{t("提问", "Ask a question")}</Btn>
                </div>
              )}
            </div>
          ))}
        </section>

        <section>
          <h2 className="mb-2 font-semibold">{t("服务进度与证据", "Progress & evidence")}</h2>
          {progress.length === 0 && <div className="rounded-xl bg-white p-4 text-sm text-slate-500">{t("暂无进行中的服务。", "No services in progress.")}</div>}
          {[...progress].sort((a, b) => PHASE_RANK[orderPhase(a)] - PHASE_RANK[orderPhase(b)]).map((o) => (
            <div key={o.id} className="mb-3 rounded-2xl bg-white p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold">{prop(o.propertyId).address} · {tx(o.title)}</div>
                <PhaseBadge phase={orderPhase(o)} />
              </div>
              <div className="mt-3 space-y-3">
                {o.workOrders.map((w) => (
                  <div key={w.id} className="border-l-2 border-stone-200 pl-3">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span>{tx(w.label)}</span><WOBadge status={w.status} />
                    </div>
                    <div className="text-xs text-slate-500">
                      {supplier(w.supplierId) ? <>{tx(supplier(w.supplierId)!.name)} · {w.slot}</> : t("正在安排服务商", "Finding a supplier")}
                    </div>
                    {w.photos.before + w.photos.after > 0 && <div className="mt-2"><PhotoTiles before={w.photos.before} after={w.photos.after} size="h-12 w-12" /></div>}
                  </div>
                ))}
              </div>
              {o.invoice && <div className="mt-3 text-xs text-emerald-700">{t("发票", "Invoice")}：{tx(o.invoice)}</div>}
            </div>
          ))}
          {mine.filter((o) => o.status === "Rejected").map((o) => (
            <div key={o.id} className="mb-2 rounded-xl bg-white p-3 text-sm text-slate-500">{prop(o.propertyId).address} · {tx(o.title)} — {t("已拒绝", "Rejected")}（{tx(o.rejectReason)}）</div>
          ))}
        </section>

        <section className="rounded-2xl bg-white p-4 text-sm">
          <h2 className="font-semibold">{t("授权设置", "Approval settings")}</h2>
          <div className="mt-2 flex items-center justify-between gap-3">
            <span>{t("物业经理可自动批准的单笔金额上限", "Max single job your manager can auto-approve")}</span><b className="shrink-0">{nzd(me.authorityLimit)} {t("不含 GST", "excl. GST")}</b>
          </div>
          <div className="mt-1 text-xs text-slate-500">{t("紧急安全维修可先处理后通知；任何追加费用都会生成新报价版本请你重新批准。", "Urgent safety repairs may be done first and reported after; any extra cost creates a new quote version for you to approve.")}</div>
        </section>
      </div>
    </div>
  );
}
