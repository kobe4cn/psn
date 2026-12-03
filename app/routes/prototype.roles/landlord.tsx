// PROTOTYPE — 房东/业主：窄屏网页（邮件/短信链接进入）。审批、看证据、看支出。
import { useState } from "react";
import { useT } from "./i18n";
import { LANDLORDS, PROPERTIES, AUTHORITY_SOURCE, authorityOf, agencyById, orderPhase, prop, supplier, useStore, PHASE_RANK } from "./store";
import { Icon } from "./icons";
import { AppBar, Avatar, Btn, DeviceStage, MobileApp, Notice, PhaseBadge, PhoneFrame, PhotoTiles, QuoteTable, SourceBadge, WOBadge, nzd } from "./ui";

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
  const agencies = [...new Set(myProps.map((p) => p.agencyId))].map((id) => agencyById(state, id));
  const agOf = (propertyId: string) => agencyById(state, prop(propertyId).agencyId);

  const [tab, setTab] = useState<"approve" | "progress" | "settings">("approve");
  return (
    <DeviceStage
      icon="key"
      role={t("业主 / 房东", "Landlord / owner")}
      context={t("从邮件或短信里的审批链接打开手机网页，Magic link 登录，无需注册或下载。", "Opens mobile web from the approval link in an email or SMS. Magic-link sign-in; no sign-up or download.")}
      controls={
        <label className="block text-xs text-slate-500">{t("以谁的身份查看", "View as")}
          <select value={lid} onChange={(e) => setLid(e.target.value)} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800">
            {LANDLORDS.map((l) => <option key={l.id} value={l.id}>{l.name} · {[...new Set(PROPERTIES.filter((p) => p.landlordId === l.id).map((p) => agencyById(state, p.agencyId).short))].join(" + ")}</option>)}
          </select>
        </label>
      }
      points={[
        t("报价写清包含 / 不包含、GST 和有效期", "Quotes spell out inclusions, exclusions, GST and validity"),
        t("超出授权额度才需要你审批，一键批准或拒绝", "You're only asked above the authority limit; approve or reject in one tap"),
        t("完工后看到施工前后照片", "See before / after photos once done"),
        t("自己设置物业经理的自动审批额度", "Set your manager's auto-approval limit yourself"),
      ]}
    >
      <PhoneFrame title="PSN Owner">
        <MobileApp
          bar={<AppBar title={t(`你好，${me.name}`, `Hi ${me.name}`)} sub={agencies.length > 1 ? t(`业主中心 · ${agencies.length} 家物业公司`, `Owner portal · ${agencies.length} agencies`) : `${s("业主中心", "Owner portal")} · ${agencies[0]?.name ?? ""}`} right={<Avatar name={me.name} />} />}
          tabs={[
            { key: "approve" as const, label: t("待审批", "Approvals"), icon: "checkCircle", count: pending.length },
            { key: "progress" as const, label: t("进度", "Progress"), icon: "clipboard" },
            { key: "settings" as const, label: t("设置", "Settings"), icon: "shield" },
          ]}
          current={tab}
          onChange={setTab}
        >
      <div className="space-y-5 p-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-lg border border-slate-200 bg-white py-2"><div className="text-lg font-semibold tabular-nums text-slate-900">{myProps.length}</div><div className="text-[11px] text-slate-500">{t("我的物业", "Properties")}</div></div>
          <div className="rounded-lg border border-slate-200 bg-white py-2"><div className="text-lg font-semibold tabular-nums text-amber-600">{pending.length}</div><div className="text-[11px] text-slate-500">{t("待我审批", "To approve")}</div></div>
          <div className="rounded-lg border border-slate-200 bg-white py-2"><div className="text-lg font-semibold tabular-nums text-slate-900">{nzd(spent)}</div><div className="text-[11px] text-slate-500">{t("本年支出", "Spend YTD")}</div></div>
        </div>

        {tab === "approve" && <section>
          <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("待你审批", "Needs your approval")}</h2>
          {pending.length === 0 && <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500"><Icon name="checkCircle" className="mx-auto mb-2 h-6 w-6 text-slate-300" />{t("暂无。", "Nothing right now.")}</div>}
          {pending.map((o) => (
            <div key={o.id} className="mb-3 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-center gap-2"><SourceBadge source={o.source} /><span className="font-mono text-xs text-slate-400">{o.id}</span><span className="ml-auto inline-flex items-center gap-1 text-[11px] text-slate-500"><span className="h-2 w-2 rounded-full" style={{ background: agOf(o.propertyId).brand }} />{agOf(o.propertyId).short}</span></div>
              <div className="mt-1.5 font-semibold text-slate-900">{prop(o.propertyId).address} · {tx(o.title)}</div>
              <p className="mb-3 text-sm text-slate-600">{tx(o.description)}</p>
              {o.quote && <QuoteTable quote={o.quote} />}
              <p className="mt-2 text-xs text-slate-500">
                {t(
                  `为什么需要你审批：金额 ${nzd(o.quote?.subtotal ?? 0)} 超过这套物业的授权额度 ${nzd(authorityOf(o.propertyId).amount)}。`,
                  `Why you're asked: ${nzd(o.quote?.subtotal ?? 0)} is above this property's ${nzd(authorityOf(o.propertyId).amount)} authority limit.`,
                )}
                {o.quote && o.quote.lines.length > 2 && <> {t("批准后先做退租终检（对照入住报告），物业经理判定责任后再清洁、草坪、维修评估，最后摄影，完成后可在授权渠道上架。终检发现的追加项目会生成新的报价版本。", "Once approved: a final inspection against the move-in report first; after the manager decides liability, cleaning, lawn and maintenance check, then photos, then it can be listed on authorised channels. Extra items from the inspection get a new quote version.")}</>}
              </p>
              {rejecting === o.id ? (
                <div className="mt-3 grid gap-2">
                  {REASONS.map((r) => <Btn key={r} small kind="danger" onClick={() => { dispatch({ type: "LANDLORD_REJECT", orderId: o.id, reason: r }); setRejecting(null); }}>{tx(r)}</Btn>)}
                  <Btn small kind="ghost" onClick={() => setRejecting(null)}>{t("取消", "Cancel")}</Btn>
                </div>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <div className="col-span-2"><Btn kind="ok" icon="check" full onClick={() => dispatch({ type: "LANDLORD_APPROVE", orderId: o.id })}>{t(`批准 ${nzd(o.quote?.total ?? 0)}（含 GST）`, `Approve ${nzd(o.quote?.total ?? 0)} (incl. GST)`)}</Btn></div>
                  <Btn kind="ghost" icon="x" onClick={() => setRejecting(o.id)}>{t("拒绝", "Reject")}</Btn>
                  <Btn kind="ghost" icon="message" onClick={() => alert(s("原型：会打开与物业经理的留言", "Prototype: opens a message thread with the property manager"))}>{t("提问", "Ask a question")}</Btn>
                </div>
              )}
            </div>
          ))}
        </section>}

        {tab === "progress" && <section>
          <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("服务进度与证据", "Progress & evidence")}</h2>
          {progress.length === 0 && <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-500">{t("暂无进行中的服务。", "No services in progress.")}</div>}
          {[...progress].sort((a, b) => PHASE_RANK[orderPhase(a)] - PHASE_RANK[orderPhase(b)]).map((o) => (
            <div key={o.id} className="mb-3 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><div className="font-semibold text-slate-900">{prop(o.propertyId).address} · {tx(o.title)}</div><div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-500"><span className="h-2 w-2 rounded-full" style={{ background: agOf(o.propertyId).brand }} />{t("物业公司", "Agency")} {agOf(o.propertyId).name}</div></div>
                <PhaseBadge phase={orderPhase(o)} />
              </div>
              <div className="mt-3 space-y-3">
                {o.workOrders.map((w) => (
                  <div key={w.id} className="border-l-2 border-slate-200 pl-3">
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
              {o.invoice && <div className="mt-3 flex items-center gap-1 text-xs text-emerald-700"><Icon name="receipt" className="h-3.5 w-3.5" />{t("发票", "Invoice")}：{tx(o.invoice)}</div>}
            </div>
          ))}
          {mine.filter((o) => o.status === "Rejected").map((o) => (
            <div key={o.id} className="mb-2 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-500">{prop(o.propertyId).address} · {tx(o.title)} — {t("已拒绝", "Rejected")}（{tx(o.rejectReason)}）</div>
          ))}
        </section>}

        {tab === "settings" && <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
          <h2 className="font-semibold text-slate-900">{t("授权设置", "Approval settings")}</h2>
          <div className="mt-1 text-xs text-slate-500">{t("物业经理可自动批准的单笔金额上限，按物业设置，不含 GST。", "Max single job your manager can auto-approve, set per property, excl. GST.")}</div>
          <ul className="mt-3 divide-y divide-slate-100">
            {myProps.map((p) => {
              const a = authorityOf(p.id);
              return (
                <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                  <span className="min-w-0"><span className="block truncate">{p.address}</span><span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><span className="h-2 w-2 rounded-full" style={{ background: agOf(p.id).brand }} />{agOf(p.id).short} · {tx(AUTHORITY_SOURCE[a.source])}</span></span>
                  <b className="shrink-0 tabular-nums">{nzd(a.amount)}</b>
                </li>
              );
            })}
          </ul>
          <div className="mt-2 text-xs text-slate-500">{t("来自 Palace 的额度以你和物业公司的管理协议为准，要调整请联系物业经理在 Palace 里修改。", "Limits from Palace follow your management agreement; ask your property manager to change them in Palace.")}</div>
          <div className="mt-1 text-xs text-slate-500">{t("紧急安全维修可先处理后通知；任何追加费用都会生成新报价版本请你重新批准。", "Urgent safety repairs may be done first and reported after; any extra cost creates a new quote version for you to approve.")}</div>
        </section>}
      </div>
        </MobileApp>
      </PhoneFrame>
    </DeviceStage>
  );
}
