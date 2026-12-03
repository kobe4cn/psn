// PROTOTYPE — 租客：手机 PWA。报修、确认上门、看进度。
import { useState } from "react";
import { enOf, useT } from "./i18n";
import { orderPhase, prop, supplier, useStore, PHASE_RANK, type Order } from "./store";
import { AiCard, Btn, PhoneFrame } from "./ui";

const ME = { name: "James Wilson", propertyId: "P2" };
const CATS = ["水管 / 漏水", "热水", "电器 / 电路", "燃气", "门窗 / 门锁", "通风 / 霉菌", "其他"];

function tenantStage(o: Order) {
  const r = PHASE_RANK[orderPhase(o)];
  if (r >= 8) return 3;
  if (r >= 4) return 2;
  if (r >= 1) return 1;
  return 0;
}
const STAGES: [string, string][] = [["已提交", "Submitted"], ["物业处理中", "Being handled"], ["已安排上门", "Visit booked"], ["已完成", "Done"]];

export function Tenant() {
  const { state, dispatch } = useStore();
  const { t, s, tx } = useT();
  const [screen, setScreen] = useState<"home" | "new" | "done" | string>("home");
  const [cat, setCat] = useState(CATS[0]);
  const [desc, setDesc] = useState("浴室洗手盆下方水管接口漏水，地面有积水。 / Pipe joint under the bathroom basin is leaking; water on the floor.");
  const [urgent, setUrgent] = useState(false);
  const [photos, setPhotos] = useState(1);
  const p = prop(ME.propertyId);
  const mine = state.orders.filter((o) => o.propertyId === ME.propertyId);
  const visits = mine.flatMap((o) => o.workOrders.filter((w) => (w.status === "Assigned" || w.status === "Scheduled") && !w.accessConfirmed).map((w) => ({ o, w })));
  const safety = /电|燃气/.test(cat);
  const latest = state.orders.find((o) => o.propertyId === ME.propertyId && o.source === "租客报修");

  const submit = () => {
    const [zh, en = zh] = desc.split(" / ");
    const title = [`${cat.split(" ")[0]}：${zh.slice(0, 14)}…`, `${enOf(cat).split(" ")[0]}: ${en.slice(0, 32)}…`] as const;
    dispatch({ type: "SUBMIT_REPAIR", propertyId: ME.propertyId, title, description: desc, urgent, category: cat, photos });
    setScreen("done");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 to-slate-100 px-4 py-8 pb-32">
      <div className="mx-auto mb-4 max-w-md text-center text-sm text-slate-600">{t("租客视角", "Tenant view")} · <b>{ME.name}</b> · {t("通过短信链接打开，无需下载 App", "opened from an SMS link, no app install")}</div>
      <PhoneFrame title={s("PSN 租客", "PSN Tenant")}>
        {screen === "home" && (
          <div className="space-y-4 p-4 text-slate-800">
            <div>
              <div className="text-xs text-slate-500">{t("你好，James", "Hi James")}</div>
              <div className="text-lg font-semibold">{p.address}</div>
              <div className="text-xs text-slate-500">{p.suburb} · {t("物业经理", "Property manager")} Lisa Park</div>
            </div>
            <button onClick={() => setScreen("new")} className="w-full rounded-2xl bg-pink-600 py-5 text-lg font-semibold text-white shadow-lg">📷 {t("拍照报修", "Report a repair")}</button>
            <div className="rounded-xl bg-red-50 p-3 text-xs text-red-800">⚠️ {t(<>燃气泄漏、火灾、触电：先离开并拨打 <b>111</b>，再拨物业 24h 热线 0800 PSN 247</>, <>Gas leak, fire or electric shock: get out and call <b>111</b> first, then the 24h line 0800 PSN 247</>)}</div>

            {visits.length > 0 && (
              <div>
                <div className="mb-2 text-sm font-semibold">{t("需要你确认的上门安排", "Visits waiting for your OK")}</div>
                {visits.map(({ o, w }) => (
                  <div key={w.id} className="mb-2 rounded-xl border border-cyan-200 bg-cyan-50 p-3 text-sm">
                    <div className="font-medium">{tx(w.label)}</div>
                    <div className="text-xs text-slate-600">{w.slot} · {tx(supplier(w.supplierId)?.name)}（{supplier(w.supplierId)?.worker}）</div>
                    <div className="mt-2 flex gap-2">
                      <Btn small kind="ok" onClick={() => dispatch({ type: "TENANT_CONFIRM", orderId: o.id, woId: w.id })}>{t("可以进入", "Access OK")}</Btn>
                      <Btn small kind="ghost" onClick={() => alert(s("原型：会提供 3 个替代时段，改期记录会同步给调度", "Prototype: offers 3 alternative slots; the change is synced to dispatch"))}>{t("申请改期", "Reschedule")}</Btn>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <div className="mb-2 text-sm font-semibold">{t("我的报修", "My requests")}</div>
              {mine.filter((o) => o.source === "租客报修").map((o) => (
                <button key={o.id} onClick={() => setScreen(o.id)} className="mb-2 w-full rounded-xl border border-slate-200 p-3 text-left text-sm">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{tx(o.title)}</span>
                    <span className="shrink-0 text-xs text-pink-700">{t(...STAGES[tenantStage(o)])}</span>
                  </div>
                  <div className="text-xs text-slate-500">{o.createdAt} · {o.id}</div>
                </button>
              ))}
            </div>
            <div className="text-center text-xs text-slate-400">{t("维修费用由业主承担，平台不会向租客收费", "Repairs are paid by the landlord; tenants are never charged")}</div>
          </div>
        )}

        {screen === "new" && (
          <div className="space-y-4 p-4 text-slate-800">
            <button onClick={() => setScreen("home")} className="text-sm text-slate-500">← {t("返回", "Back")}</button>
            <div className="text-lg font-semibold">{t("新报修", "New request")}</div>
            <div>
              <div className="mb-1 text-xs text-slate-500">{t("问题类别", "Category")}</div>
              <div className="flex flex-wrap gap-2">
                {CATS.map((c) => (
                  <button key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1 text-sm ${c === cat ? "bg-pink-600 text-white" : "bg-slate-100"}`}>{tx(c)}</button>
                ))}
              </div>
            </div>
            {safety && <div className="rounded-lg bg-red-600 p-3 text-sm text-white">{t("涉及电/燃气：如有气味、冒烟、火花，请立即离开并拨 111。本报修将自动标记为紧急并由人工跟进。", "Electrical/gas: if you smell gas or see smoke or sparks, leave now and call 111. This request is auto-marked urgent and followed up by a person.")}</div>}
            <div>
              <div className="mb-1 text-xs text-slate-500">{t("描述", "Description")}</div>
              <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} className="w-full rounded-lg border border-slate-300 p-2 text-sm" />
            </div>
            <div>
              <div className="mb-1 text-xs text-slate-500">{t(`照片（${photos} 张）`, `Photos (${photos})`)}</div>
              <div className="flex gap-2">
                {Array.from({ length: photos }, (_, i) => <div key={i} className="h-16 w-16 rounded-lg bg-gradient-to-br from-sky-200 to-blue-300" />)}
                <button onClick={() => setPhotos(photos + 1)} className="h-16 w-16 rounded-lg border-2 border-dashed border-slate-300 text-2xl text-slate-400">+</button>
              </div>
            </div>
            <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-50 p-3 text-sm">
              <span>{t("这是紧急情况（影响安全或无法居住）", "This is urgent (unsafe or unliveable)")}</span>
              <input type="checkbox" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
            </label>
            <button onClick={submit} className="w-full rounded-xl bg-pink-600 py-3 font-semibold text-white">{t("提交", "Submit")}</button>
          </div>
        )}

        {screen === "done" && latest && (
          <div className="space-y-4 p-4 text-slate-800">
            <div className="pt-6 text-center text-4xl">✅</div>
            <div className="text-center text-lg font-semibold">{t("已提交", "Submitted")} {latest.id}</div>
            <AiCard agent="Triage Agent" level="L2">
              <div>{t("类别", "Category")}：{tx(latest.triage?.category)}</div>
              <div>{t("风险", "Risk")}：{tx(latest.triage?.risk)}</div>
              {latest.triage?.missing.length ? <div className="text-amber-700">{t("补充", "Please add")}：{latest.triage.missing.map((m) => <span key={m}>{tx(m)}</span>)}</div> : <div className="text-emerald-700">{t("资料完整", "Information complete")}</div>}
            </AiCard>
            <p className="text-sm text-slate-600">{t("物业经理会尽快处理。安排好上门时间后，你会收到短信请你确认是否可以进入。", "Your property manager will handle it soon. Once a visit is booked you'll get an SMS asking you to confirm access.")}</p>
            <Btn onClick={() => setScreen("home")}>{t("回到首页", "Back to home")}</Btn>
          </div>
        )}

        {mine.some((o) => o.id === screen) && (() => {
          const o = mine.find((x) => x.id === screen)!;
          const st = tenantStage(o);
          const w = o.workOrders[0];
          return (
            <div className="space-y-4 p-4 text-slate-800">
              <button onClick={() => setScreen("home")} className="text-sm text-slate-500">← {t("返回", "Back")}</button>
              <div className="text-lg font-semibold">{tx(o.title)}</div>
              <div className="text-sm text-slate-600">{tx(o.description)}</div>
              <ol className="space-y-3 border-l-2 border-pink-200 pl-4">
                {STAGES.map((stg, i) => (
                  <li key={stg[0]} className={i <= st ? "text-slate-900" : "text-slate-400"}>
                    <span className={`-ml-[1.4rem] mr-2 inline-block h-3 w-3 rounded-full ${i <= st ? "bg-pink-600" : "bg-slate-200"}`} />
                    {t(...stg)}
                    {i === 2 && w?.slot && i <= st && <div className="text-xs text-slate-500">{w.slot} · {supplier(w.supplierId)?.worker}（{tx(supplier(w.supplierId)?.name)}）</div>}
                  </li>
                ))}
              </ol>
              <div className="text-xs text-slate-400">{t("你只会看到与你相关的进度；报价与费用仅业主和物业可见。", "You only see progress relevant to you; quotes and costs are visible to the landlord and manager only.")}</div>
            </div>
          );
        })()}
      </PhoneFrame>
    </div>
  );
}
