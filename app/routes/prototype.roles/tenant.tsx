// PROTOTYPE — 租客：手机 PWA。报修、确认上门、看进度。
import { useState } from "react";
import { enOf, useT } from "./i18n";
import { agencyById, orderPhase, prop, supplier, useStore, PHASE_RANK, type Order } from "./store";
import { Icon } from "./icons";
import { AiCard, AppBar, Avatar, Btn, DeviceStage, MobileApp, PhoneFrame } from "./ui";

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
    <DeviceStage
      icon="home"
      role={t("租客", "Tenant")}
      context={t(`${ME.name} · 从短信链接打开手机网页，无需下载 App，也不需要注册。`, `${ME.name} · opens mobile web from an SMS link; no app or sign-up needed.`)}
      points={[
        t("拍照报修，AI 自动分类并提示缺失信息", "Photo repair report; AI triages and flags missing info"),
        t("涉及电 / 燃气时先给安全提示", "Safety prompt first for electrical / gas"),
        t("确认或改期上门时间", "Confirm or reschedule visits"),
        t("只看到与自己相关的进度，看不到费用", "Sees only their own progress, never costs"),
      ]}
    >
      <PhoneFrame title={s("PSN 租客", "PSN Tenant")}>
        <MobileApp bar={screen === "home" ? <AppBar title={p.address} sub={`${agencyById(state, p.agencyId).name} · ${s("物业经理", "Manager")} Lisa Park`} right={<Avatar name={ME.name} />} /> : <AppBar title={screen === "new" ? t("新报修", "New request") : screen === "done" ? t("已提交", "Submitted") : t("报修详情", "Request details")} back={() => setScreen("home")} />}>
        {screen === "home" && (
          <div className="space-y-4 p-4 text-slate-800">
            <button onClick={() => setScreen("new")} className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 py-4 text-base font-semibold text-white shadow-sm hover:bg-brand-700"><Icon name="camera" className="h-5 w-5" />{t("拍照报修", "Report a repair")}</button>
            <div className="flex gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-800 ring-1 ring-inset ring-rose-200"><Icon name="alert" className="h-4 w-4 text-rose-600" /><span>{t(<>燃气泄漏、火灾、触电：先离开并拨打 <b>111</b>，再拨物业 24h 热线 0800 PSN 247</>, <>Gas leak, fire or electric shock: get out and call <b>111</b> first, then the 24h line 0800 PSN 247</>)}</span></div>

            {visits.length > 0 && (
              <div>
                <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("需要你确认的上门安排", "Visits waiting for your OK")}</div>
                {visits.map(({ o, w }) => (
                  <div key={w.id} className="mb-2 rounded-xl border border-brand-200 bg-brand-50 p-3 text-sm">
                    <div className="font-medium">{tx(w.label)}</div>
                    <div className="text-xs text-slate-600">{w.slot} · {tx(supplier(w.supplierId)?.name)}（{supplier(w.supplierId)?.worker}）</div>
                    <div className="mt-2 flex gap-2">
                      <Btn small kind="ok" icon="check" onClick={() => dispatch({ type: "TENANT_CONFIRM", orderId: o.id, woId: w.id })}>{t("可以进入", "Access OK")}</Btn>
                      <Btn small kind="ghost" icon="calendar" onClick={() => alert(s("原型：会提供 3 个替代时段，改期记录会同步给调度", "Prototype: offers 3 alternative slots; the change is synced to dispatch"))}>{t("申请改期", "Reschedule")}</Btn>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div>
              <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("我的报修", "My requests")}</div>
              {mine.filter((o) => o.source === "租客报修").map((o) => (
                <button key={o.id} onClick={() => setScreen(o.id)} className="mb-2 w-full rounded-xl border border-slate-200 bg-white p-3 text-left text-sm hover:border-slate-300">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{tx(o.title)}</span>
                    <span className="shrink-0 text-xs font-medium text-brand-700">{t(...STAGES[tenantStage(o)])}</span>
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
            <div>
              <div className="mb-1 text-xs text-slate-500">{t("问题类别", "Category")}</div>
              <div className="flex flex-wrap gap-2">
                {CATS.map((c) => (
                  <button key={c} onClick={() => setCat(c)} className={`rounded-full px-3 py-1 text-sm ${c === cat ? "bg-brand-600 text-white" : "bg-white text-slate-700 ring-1 ring-inset ring-slate-200"}`}>{tx(c)}</button>
                ))}
              </div>
            </div>
            {safety && <div className="flex gap-2 rounded-lg bg-rose-600 p-3 text-sm text-white"><Icon name="alert" className="mt-0.5 h-4 w-4" />{t("涉及电/燃气：如有气味、冒烟、火花，请立即离开并拨 111。本报修将自动标记为紧急并由人工跟进。", "Electrical/gas: if you smell gas or see smoke or sparks, leave now and call 111. This request is auto-marked urgent and followed up by a person.")}</div>}
            <div>
              <div className="mb-1 text-xs text-slate-500">{t("描述", "Description")}</div>
              <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={4} className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" />
            </div>
            <div>
              <div className="mb-1 text-xs text-slate-500">{t(`照片（${photos} 张）`, `Photos (${photos})`)}</div>
              <div className="flex gap-2">
                {Array.from({ length: photos }, (_, i) => <div key={i} className="flex h-16 w-16 items-center justify-center rounded-lg bg-slate-200 text-slate-400"><Icon name="camera" className="h-5 w-5" /></div>)}
                <button onClick={() => setPhotos(photos + 1)} aria-label="Add photo" className="flex h-16 w-16 items-center justify-center rounded-lg border-2 border-dashed border-slate-300 text-slate-400 hover:border-brand-400 hover:text-brand-600"><Icon name="plus" className="h-5 w-5" /></button>
              </div>
            </div>
            <label className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white p-3 text-sm">
              <span>{t("这是紧急情况（影响安全或无法居住）", "This is urgent (unsafe or unliveable)")}</span>
              <input type="checkbox" className="h-4 w-4 accent-brand-600" checked={urgent} onChange={(e) => setUrgent(e.target.checked)} />
            </label>
            <button onClick={submit} className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700">{t("提交", "Submit")}</button>
          </div>
        )}

        {screen === "done" && latest && (
          <div className="space-y-4 p-4 text-slate-800">
            <div className="flex justify-center pt-6"><span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600"><Icon name="check" className="h-7 w-7" strokeWidth={2.5} /></span></div>
            <div className="text-center text-lg font-semibold">{t("已提交", "Submitted")} {latest.id}</div>
            <AiCard agent="Triage Agent" level="L2">
              <div>{t("类别", "Category")}：{tx(latest.triage?.category)}</div>
              <div>{t("风险", "Risk")}：{tx(latest.triage?.risk)}</div>
              {latest.triage?.missing.length ? <div className="text-amber-700">{t("补充", "Please add")}：{latest.triage.missing.map((m) => <span key={m}>{tx(m)}</span>)}</div> : <div className="text-emerald-700">{t("资料完整", "Information complete")}</div>}
            </AiCard>
            <p className="text-sm text-slate-600">{t("物业经理会尽快处理。安排好上门时间后，你会收到短信请你确认是否可以进入。", "Your property manager will handle it soon. Once a visit is booked you'll get an SMS asking you to confirm access.")}</p>
            <Btn full onClick={() => setScreen("home")}>{t("回到首页", "Back to home")}</Btn>
          </div>
        )}

        {mine.some((o) => o.id === screen) && (() => {
          const o = mine.find((x) => x.id === screen)!;
          const st = tenantStage(o);
          const w = o.workOrders[0];
          return (
            <div className="space-y-4 p-4 text-slate-800">
              <div className="text-lg font-semibold">{tx(o.title)}</div>
              <div className="text-sm text-slate-600">{tx(o.description)}</div>
              <ol className="space-y-3 border-l-2 border-brand-100 pl-4">
                {STAGES.map((stg, i) => (
                  <li key={stg[0]} className={i <= st ? "text-slate-900" : "text-slate-400"}>
                    <span className={`-ml-[1.4rem] mr-2 inline-block h-3 w-3 rounded-full ${i <= st ? "bg-brand-600" : "bg-slate-200"}`} />
                    {t(...stg)}
                    {i === 2 && w?.slot && i <= st && <div className="text-xs text-slate-500">{w.slot} · {supplier(w.supplierId)?.worker}（{tx(supplier(w.supplierId)?.name)}）</div>}
                  </li>
                ))}
              </ol>
              <div className="text-xs text-slate-400">{t("你只会看到与你相关的进度；报价与费用仅业主和物业可见。", "You only see progress relevant to you; quotes and costs are visible to the landlord and manager only.")}</div>
            </div>
          );
        })()}
        </MobileApp>
      </PhoneFrame>
    </DeviceStage>
  );
}
