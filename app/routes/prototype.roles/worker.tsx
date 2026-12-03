// PROTOTYPE — 服务商/现场人员：手机 PWA。接单、清单、拍照、提交、对账。
import { useState } from "react";
import { useT } from "./i18n";
import { SKUS, SUPPLIERS, depsMet, prop, supplier, useStore, woEconomics, type Order, type WorkOrder } from "./store";
import { Btn, PhoneFrame, PhotoTiles, WOBadge, nzd } from "./ui";

export function Worker() {
  const { state } = useStore();
  const { t, s, tx, sx } = useT();
  const [sid, setSid] = useState("S1");
  const [tab, setTab] = useState<"tasks" | "money">("tasks");
  const [open, setOpen] = useState<string | null>(null);
  const me = supplier(sid)!;
  const mine = state.orders.flatMap((o) => o.workOrders.filter((w) => w.supplierId === sid).map((w) => ({ o, w })));
  const count = (id: string) => state.orders.flatMap((o) => o.workOrders).filter((w) => w.supplierId === id && !["Completed", "PendingQA"].includes(w.status)).length;
  const cur = mine.find((x) => x.w.id === open);

  const groups: [string, string, typeof mine][] = [
    ["待接单", "To accept", mine.filter((x) => x.w.status === "Assigned")],
    ["待执行", "To do", mine.filter((x) => ["Scheduled", "InProgress", "Rework"].includes(x.w.status))],
    ["已提交 / 完成", "Submitted / done", mine.filter((x) => ["PendingQA", "Completed"].includes(x.w.status))],
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 to-slate-100 px-4 py-8 pb-32">
      <div className="mx-auto mb-4 flex max-w-xl flex-wrap items-center justify-center gap-2 text-sm text-slate-600">
        <span>{t("以谁的身份登录：", "Signed in as:")}</span>
        <select value={sid} onChange={(e) => { setSid(e.target.value); setOpen(null); }} className="rounded border border-slate-300 bg-white px-2 py-1">
          {SUPPLIERS.map((x) => <option key={x.id} value={x.id}>{sx(x.name)}（{x.worker}）{count(x.id) ? ` · ${s(`${count(x.id)} 个待办`, `${count(x.id)} open`)}` : ""}</option>)}
        </select>
      </div>
      <PhoneFrame title={me.selfOp ? s("PSN 自营", "PSN In-house") : "PSN Partner"}>
        {cur ? <TaskDetail o={cur.o} w={cur.w} back={() => setOpen(null)} /> : (
          <div className="text-slate-800">
            <div className="bg-orange-600 p-4 text-white">
              <div className="text-xs opacity-80">{me.selfOp ? t("自营团队", "In-house team") : t("合作服务商", "Partner supplier")} · {t("离线可用", "works offline")} ●</div>
              <div className="text-lg font-semibold">{me.worker}</div>
              <div className="text-xs opacity-80">{tx(me.name)}</div>
            </div>
            <div className="flex border-b border-slate-200 text-sm">
              {(["tasks", "money"] as const).map((k) => (
                <button key={k} onClick={() => setTab(k)} className={`flex-1 py-2 ${tab === k ? "border-b-2 border-orange-600 font-semibold" : "text-slate-500"}`}>{k === "tasks" ? t("任务", "Jobs") : t("对账", "Earnings")}</button>
              ))}
            </div>
            {tab === "tasks" ? (
              <div className="space-y-4 p-4">
                {me.insuranceUntil < "2026-12-03" && <div className="rounded-lg bg-rose-50 p-3 text-xs text-rose-700">{t(`公共责任险已于 ${me.insuranceUntil} 过期，暂停接收新任务。请上传新保单。`, `Public liability insurance expired ${me.insuranceUntil}; new jobs are paused. Please upload a new policy.`)}</div>}
                {groups.map(([zh, en, list]) => (
                  <div key={zh}>
                    <div className="mb-2 text-xs font-semibold text-slate-500">{t(zh, en)}（{list.length}）</div>
                    {list.length === 0 && <div className="text-xs text-slate-400">—</div>}
                    {list.map(({ o, w }) => <TaskCard key={w.id} o={o} w={w} onOpen={() => setOpen(w.id)} />)}
                  </div>
                ))}
              </div>
            ) : <Money list={mine} selfOp={me.selfOp} />}
          </div>
        )}
      </PhoneFrame>
    </div>
  );
}

function TaskCard({ o, w, onOpen }: { o: Order; w: WorkOrder; onOpen: () => void }) {
  const { dispatch } = useStore();
  const { t, s, tx } = useT();
  const p = prop(o.propertyId);
  return (
    <div className="mb-2 rounded-xl border border-slate-200 p-3 text-sm">
      <div className="flex items-center justify-between"><b>{w.slot}</b><WOBadge status={w.status} /></div>
      <div className="mt-1">{tx(w.label)}</div>
      <div className="text-xs text-slate-500">{p.address}, {p.suburb} · {t("标准", "standard")} {SKUS[w.skuId].hours}h</div>
      {!depsMet(o, w) && <div className="mt-1 text-xs text-amber-700">🔒 {t("需等清洁和草坪验收后才能开工", "Can start only after cleaning and lawn pass QA")}</div>}
      {w.status === "Rework" && <div className="mt-1 text-xs text-orange-700">{t("返工原因", "Rework reason")}：{tx(w.qaNote)}</div>}
      <div className="mt-2 flex flex-wrap gap-2">
        {w.status === "Assigned" ? (
          <>
            <Btn small kind="ok" onClick={() => dispatch({ type: "WORKER_ACCEPT", orderId: o.id, woId: w.id })}>{t("接单", "Accept")}</Btn>
            <Btn small kind="ghost" onClick={() => alert(s("原型：拒单会退回调度台并记录原因", "Prototype: declining returns it to dispatch with a reason"))}>{t("无法接单", "Can't take it")}</Btn>
          </>
        ) : <Btn small kind="ghost" onClick={onOpen}>{t("打开任务", "Open job")} →</Btn>}
      </div>
    </div>
  );
}

function TaskDetail({ o, w, back }: { o: Order; w: WorkOrder; back: () => void }) {
  const { dispatch } = useStore();
  const { t, tx } = useT();
  const p = prop(o.propertyId);
  const active = w.status === "InProgress";
  const canStart = (w.status === "Scheduled" || w.status === "Rework") && depsMet(o, w);
  const allChecked = w.checklist.every((c) => c.done);
  const canSubmit = active && allChecked && w.photos.before > 0 && w.photos.after > 0 && !!w.hours;
  const ids = { orderId: o.id, woId: w.id };

  return (
    <div className="space-y-4 p-4 text-sm text-slate-800">
      <button onClick={back} className="text-slate-500">← {t("任务列表", "Job list")}</button>
      <div>
        <div className="flex items-center justify-between gap-2"><div className="text-lg font-semibold">{tx(w.label)}</div><WOBadge status={w.status} /></div>
        <div className="text-slate-500">{w.id} · {w.slot}</div>
      </div>
      <div className="h-24 rounded-lg bg-[linear-gradient(135deg,#e2e8f0_25%,#f1f5f9_25%,#f1f5f9_50%,#e2e8f0_50%,#e2e8f0_75%,#f1f5f9_75%)] bg-[length:20px_20px] p-2">
        <div className="inline-block rounded bg-white px-2 py-1 text-xs shadow">📍 {p.address}, {p.suburb} · {t("导航", "Navigate")}</div>
      </div>
      <div className="rounded-lg bg-slate-50 p-3">
        <div className="text-xs text-slate-500">{t("进入方式", "Access")}</div>
        {active
          ? <div>{t("钥匙盒密码", "Lockbox code")} <b className="text-lg tracking-widest">{p.lockbox}</b> <span className="text-xs text-slate-500">（{t("提交后自动失效", "expires on submit")}）</span></div>
          : <div className="text-slate-500">{t("开工后显示钥匙盒密码", "Lockbox code shows once you start")}</div>}
        <div className="mt-1 text-xs">{t("联系人", "Contact")}：{tx(p.tenant)} · 021 *** 4{p.lockbox.slice(0, 3)} {w.accessConfirmed ? <span className="text-emerald-700">· {t("已确认可进入", "access confirmed")}</span> : <span className="text-amber-700">· {t("租客未确认", "tenant not confirmed")}</span>}</div>
      </div>
      {w.status === "Rework" && <div className="rounded-lg bg-orange-50 p-3 text-orange-800">{t("质检拒收", "Rejected at QA")}：{tx(w.qaNote)}。{t("返工不另计费，成本计入原订单。", "Rework isn't billed again; the cost goes to the original order.")}</div>}

      {(w.status === "Scheduled" || w.status === "Rework") && (
        depsMet(o, w) ? <Btn kind="ok" disabled={!canStart} onClick={() => dispatch({ type: "WORKER_START", ...ids })}>{t("到场，开始工作", "On site, start work")}</Btn>
          : <div className="rounded-lg bg-amber-50 p-3 text-amber-800">🔒 {t(`前置工单（${w.dependsOn.join("、")}）尚未验收，暂不能开工`, `Earlier work orders (${w.dependsOn.join(", ")}) haven't passed QA yet; can't start`)}</div>
      )}

      <div>
        <div className="mb-1 font-semibold">{t("检查清单", "Checklist")}</div>
        {w.checklist.map((c, i) => (
          <label key={c.item} className={`flex items-center gap-2 border-b border-slate-100 py-2 ${!active ? "opacity-50" : ""}`}>
            <input type="checkbox" disabled={!active} checked={c.done} onChange={() => dispatch({ type: "TOGGLE_CHECK", ...ids, idx: i })} /><span>{tx(c.item)}</span>
          </label>
        ))}
      </div>

      <div>
        <div className="mb-1 font-semibold">{t("照片证据", "Photo evidence")}</div>
        <PhotoTiles before={w.photos.before} after={w.photos.after} />
        <div className="mt-2 flex gap-2">
          <Btn small kind="ghost" disabled={!active} onClick={() => dispatch({ type: "ADD_PHOTO", ...ids, kind: "before" })}>📷 {t("施工前", "Before")}</Btn>
          <Btn small kind="ghost" disabled={!active} onClick={() => dispatch({ type: "ADD_PHOTO", ...ids, kind: "after" })}>📷 {t("施工后", "After")}</Btn>
        </div>
        <div className="mt-1 text-xs text-slate-400">{t("照片带时间与定位水印，上传后不可静默修改", "Photos carry a time and location stamp and can't be silently edited after upload")}</div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-slate-500">{t("工时（小时）", "Hours")}<input disabled={!active} type="number" step={0.5} value={w.hours ?? ""} placeholder={String(SKUS[w.skuId].hours)} onChange={(e) => dispatch({ type: "SET_LOG", ...ids, hours: +e.target.value })} className="mt-1 w-full rounded border px-2 py-1 text-sm text-slate-800" /></label>
        <label className="text-xs text-slate-500">{t("材料（NZD）", "Materials (NZD)")}<input disabled={!active} type="number" value={w.materials ?? ""} placeholder="0" onChange={(e) => dispatch({ type: "SET_LOG", ...ids, materials: +e.target.value })} className="mt-1 w-full rounded border px-2 py-1 text-sm text-slate-800" /></label>
      </div>

      {active && (
        <div>
          <button disabled={!canSubmit} onClick={() => { dispatch({ type: "WORKER_SUBMIT", ...ids }); back(); }} className="w-full rounded-xl bg-orange-600 py-3 font-semibold text-white disabled:opacity-40">{t("提交验收", "Submit for QA")}</button>
          {!canSubmit && <div className="mt-1 text-center text-xs text-slate-500">{t("需完成全部清单、至少各 1 张施工前/后照片并填写工时", "Complete the checklist, add at least 1 before and 1 after photo, and enter hours")}</div>}
        </div>
      )}
    </div>
  );
}

function Money({ list, selfOp }: { list: { o: Order; w: WorkOrder }[]; selfOp: boolean }) {
  const { t, tx } = useT();
  const done = list.filter((x) => x.w.status === "Completed");
  const hours = done.reduce((a, x) => a + (x.w.hours ?? 0), 0);
  const payable = nzd(done.reduce((a, x) => a + woEconomics(x.w).payable, 0));
  return (
    <div className="space-y-3 p-4 text-sm text-slate-800">
      {selfOp ? (
        <div className="rounded-lg bg-teal-50 p-3 text-teal-900">{t(`自营人员：按工时计薪。本期已完成 ${done.length} 单，工时 ${hours} 小时。`, `In-house staff are paid by the hour. This period: ${done.length} jobs, ${hours} hours.`)}</div>
      ) : (
        <div className="rounded-lg bg-orange-50 p-3 text-orange-900">{t(<>应收合计 <b>{payable}</b>（订单金额扣除 12% 平台服务费），月底统一结算。</>, <>Total due <b>{payable}</b> (job value minus the 12% platform fee), paid at month end.</>)}</div>
      )}
      {done.map(({ o, w }) => (
        <div key={w.id} className="flex justify-between gap-2 border-b border-slate-100 py-2">
          <div><div>{tx(w.label)}</div><div className="text-xs text-slate-500">{prop(o.propertyId).address} · {w.slot}</div></div>
          <div className="shrink-0 text-right tabular-nums">{selfOp ? `${w.hours ?? 0}h` : nzd(woEconomics(w).payable)}{w.reworks > 0 && <div className="text-xs text-orange-700">{t(`返工 ${w.reworks} 次`, `${w.reworks} rework`)}</div>}</div>
        </div>
      ))}
      {!done.length && <div className="text-xs text-slate-400">{t("本期暂无已验收工单。", "No jobs passed QA this period yet.")}</div>}
    </div>
  );
}
