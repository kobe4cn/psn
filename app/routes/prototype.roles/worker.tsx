// PROTOTYPE — 服务商/现场人员：手机 PWA。接单、清单、拍照、提交、对账。
import { useState } from "react";
import { useT } from "./i18n";
import { SKUS, SUPPLIERS, blockReason, depsMet, prop, supplier, useStore, woEconomics, type Order, type WorkOrder, agencyById } from "./store";
import { Icon } from "./icons";
import { AppBar, Avatar, Btn, DeviceStage, MobileApp, PhoneFrame, PhotoTiles, SupplierTypeBadge, WOBadge, nzd } from "./ui";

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
    <DeviceStage
      icon="wrench"
      role={t("服务商 / 现场人员", "Supplier / field worker")}
      context={t("自营团队和第三方服务商共用的手机网页，弱网可离线填写，联网后同步。", "Mobile web shared by in-house staff and third-party suppliers. Works offline and syncs when back online.")}
      controls={
        <label className="block text-xs text-slate-500">{t("以谁的身份登录", "Signed in as")}
          <select value={sid} onChange={(e) => { setSid(e.target.value); setOpen(null); }} className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-800">
            {SUPPLIERS.map((x) => <option key={x.id} value={x.id}>{sx(x.name)}（{x.worker}）{count(x.id) ? ` · ${s(`${count(x.id)} 个待办`, `${count(x.id)} open`)}` : ""}</option>)}
          </select>
        </label>
      }
      points={[
        t("接单并确认时间，地址、钥匙、要求都在工单里", "Accept and confirm time; address, keys and specs are all in the job"),
        t("开工后才显示钥匙盒密码，提交后失效", "Lockbox code appears only after starting and expires on submit"),
        t("检查清单 + 前后照片 + 工时，缺一不能提交", "Checklist + before/after photos + hours, all required to submit"),
        t("对账自动生成", "Earnings statement is automatic"),
      ]}
    >
      <PhoneFrame title={me.selfOp ? s("PSN 自营", "PSN In-house") : "PSN Partner"}>
        {cur ? <TaskDetail o={cur.o} w={cur.w} back={() => setOpen(null)} /> : (
          <MobileApp
            bar={<AppBar title={me.worker} sub={<span className="inline-flex items-center gap-1.5">{tx(me.name)} <SupplierTypeBadge selfOp={me.selfOp} /></span>} right={<Avatar name={me.worker} />} />}
            tabs={[
              { key: "tasks" as const, label: t("任务", "Jobs"), icon: "listChecks", count: count(sid) },
              { key: "money" as const, label: t("对账", "Earnings"), icon: "wallet" },
            ]}
            current={tab}
            onChange={setTab}
          >
            {tab === "tasks" ? (
              <div className="space-y-5 p-3">
                {me.insuranceUntil < "2026-12-03" && <div className="flex gap-2 rounded-lg bg-rose-50 p-3 text-xs text-rose-700 ring-1 ring-inset ring-rose-200"><Icon name="alert" className="h-4 w-4" /><span>{t(`公共责任险已于 ${me.insuranceUntil} 过期，暂停接收新任务。请上传新保单。`, `Public liability insurance expired ${me.insuranceUntil}; new jobs are paused. Please upload a new policy.`)}</span></div>}
                {groups.map(([zh, en, list]) => (
                  <div key={zh}>
                    <div className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t(zh, en)} · {list.length}</div>
                    {list.length === 0 && <div className="px-1 text-xs text-slate-400">—</div>}
                    {list.map(({ o, w }) => <TaskCard key={w.id} o={o} w={w} onOpen={() => setOpen(w.id)} />)}
                  </div>
                ))}
              </div>
            ) : <Money list={mine} selfOp={me.selfOp} />}
          </MobileApp>
        )}
      </PhoneFrame>
    </DeviceStage>
  );
}

function TaskCard({ o, w, onOpen }: { o: Order; w: WorkOrder; onOpen: () => void }) {
  const { state, dispatch } = useStore();
  const { t, s, tx } = useT();
  const p = prop(o.propertyId);
  return (
    <div className="mb-2 rounded-xl border border-slate-200 bg-white p-3 text-sm">
      <div className="flex items-center justify-between gap-2"><span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500"><Icon name="clock" className="h-3.5 w-3.5" />{w.slot}</span><WOBadge status={w.status} /></div>
      <div className="mt-1.5 font-medium text-slate-900">{tx(w.label)}</div>
      <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500"><Icon name="pin" className="h-3.5 w-3.5" />{p.address}, {p.suburb} · {t("标准", "standard")} {SKUS[w.skuId].hours}h</div>
      <div className="mt-0.5 flex items-center gap-1 text-[11px] text-slate-400"><span className="h-2 w-2 rounded-full" style={{ background: agencyById(state, p.agencyId).brand }} />{t("委托方", "Client")} {agencyById(state, p.agencyId).name}</div>
      {!depsMet(o, w) && <div className="mt-2 flex items-center gap-1.5 rounded-md bg-amber-50 px-2 py-1.5 text-xs text-amber-800"><Icon name="lock" className="h-3.5 w-3.5" />{tx(blockReason(o, w))}</div>}
      {w.status === "Rework" && <div className="mt-1 text-xs text-orange-700">{t("返工原因", "Rework reason")}：{tx(w.qaNote)}</div>}
      <div className="mt-2 flex flex-wrap gap-2">
        {w.status === "Assigned" ? (
          <>
            <Btn small kind="ok" icon="check" onClick={() => dispatch({ type: "WORKER_ACCEPT", orderId: o.id, woId: w.id })}>{t("接单", "Accept")}</Btn>
            <Btn small kind="ghost" onClick={() => alert(s("原型：拒单会退回调度台并记录原因", "Prototype: declining returns it to dispatch with a reason"))}>{t("无法接单", "Can't take it")}</Btn>
          </>
        ) : <Btn small kind="ghost" onClick={onOpen}>{t("打开任务", "Open job")}<Icon name="chevronRight" className="h-3.5 w-3.5" /></Btn>}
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
    <MobileApp bar={<AppBar title={tx(w.label)} sub={`${w.id} · ${w.slot}`} back={back} right={<WOBadge status={w.status} />} />}>
    <div className="space-y-4 p-4 text-sm text-slate-800">
      <div className="relative h-28 overflow-hidden rounded-lg bg-slate-200 bg-[linear-gradient(90deg,rgba(255,255,255,.5)_1px,transparent_1px),linear-gradient(rgba(255,255,255,.5)_1px,transparent_1px)] bg-[length:22px_22px]">
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full text-brand-600"><Icon name="pin" className="h-7 w-7" /></span>
        <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2 rounded-md bg-white px-2.5 py-1.5 text-xs shadow">
          <span className="truncate">{p.address}, {p.suburb}</span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-brand-700"><Icon name="nav" className="h-3.5 w-3.5" />{t("导航", "Navigate")}</span>
        </div>
      </div>
      <div className="rounded-lg border border-slate-200 bg-white p-3">
        <div className="text-xs text-slate-500">{t("进入方式", "Access")}</div>
        {active
          ? <div>{t("钥匙盒密码", "Lockbox code")} <b className="text-lg tracking-widest">{p.lockbox}</b> <span className="text-xs text-slate-500">（{t("提交后自动失效", "expires on submit")}）</span></div>
          : <div className="text-slate-500">{t("开工后显示钥匙盒密码", "Lockbox code shows once you start")}</div>}
        <div className="mt-1 text-xs">{t("联系人", "Contact")}：{tx(p.tenant)} · 021 *** 4{p.lockbox.slice(0, 3)} {w.accessConfirmed ? <span className="text-emerald-700">· {t("已确认可进入", "access confirmed")}</span> : <span className="text-amber-700">· {t("租客未确认", "renter not confirmed")}</span>}</div>
      </div>
      {w.status === "Rework" && <div className="rounded-lg bg-orange-50 p-3 text-orange-800 ring-1 ring-inset ring-orange-200">{t("质检拒收", "Rejected at QA")}：{tx(w.qaNote)}。{t("返工不另计费，成本计入原订单。", "Rework isn't billed again; the cost goes to the original order.")}</div>}

      {(w.status === "Scheduled" || w.status === "Rework") && (
        depsMet(o, w) ? <Btn kind="ok" full icon="nav" disabled={!canStart} onClick={() => dispatch({ type: "WORKER_START", ...ids })}>{t("到场，开始工作", "On site, start work")}</Btn>
          : <div className="flex gap-2 rounded-lg bg-amber-50 p-3 text-amber-800 ring-1 ring-inset ring-amber-200"><Icon name="lock" className="mt-0.5 h-4 w-4" />{tx(blockReason(o, w))}，{t("暂不能开工", "can't start yet")}</div>
      )}

      <div>
        <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("检查清单", "Checklist")}</div>
        {w.checklist.map((c, i) => (
          <label key={c.item} className={`flex items-center gap-2 border-b border-slate-100 py-2 ${!active ? "opacity-50" : ""}`}>
            <input type="checkbox" className="h-4 w-4 accent-brand-600" disabled={!active} checked={c.done} onChange={() => dispatch({ type: "TOGGLE_CHECK", ...ids, idx: i })} /><span>{tx(c.item)}</span>
          </label>
        ))}
      </div>

      <div>
        <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("照片证据", "Photo evidence")}</div>
        <PhotoTiles before={w.photos.before} after={w.photos.after} />
        <div className="mt-2 flex gap-2">
          <Btn small kind="ghost" icon="camera" disabled={!active} onClick={() => dispatch({ type: "ADD_PHOTO", ...ids, kind: "before" })}>{t("施工前", "Before")}</Btn>
          <Btn small kind="ghost" icon="camera" disabled={!active} onClick={() => dispatch({ type: "ADD_PHOTO", ...ids, kind: "after" })}>{t("施工后", "After")}</Btn>
        </div>
        <div className="mt-1 text-xs text-slate-400">{t("照片带时间与定位水印，上传后不可静默修改", "Photos carry a time and location stamp and can't be silently edited after upload")}</div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-slate-500">{t("工时（小时）", "Hours")}<input disabled={!active} type="number" step={0.5} value={w.hours ?? ""} placeholder={String(SKUS[w.skuId].hours)} onChange={(e) => dispatch({ type: "SET_LOG", ...ids, hours: +e.target.value })} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50" /></label>
        <label className="text-xs text-slate-500">{t("材料（NZD）", "Materials (NZD)")}<input disabled={!active} type="number" value={w.materials ?? ""} placeholder="0" onChange={(e) => dispatch({ type: "SET_LOG", ...ids, materials: +e.target.value })} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100 disabled:bg-slate-50" /></label>
      </div>

      {active && (
        <div>
          <button disabled={!canSubmit} onClick={() => { dispatch({ type: "WORKER_SUBMIT", ...ids }); back(); }} className="w-full rounded-xl bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-40">{t("提交验收", "Submit for QA")}</button>
          {!canSubmit && <div className="mt-1 text-center text-xs text-slate-500">{t("需完成全部清单、至少各 1 张施工前/后照片并填写工时", "Complete the checklist, add at least 1 before and 1 after photo, and enter hours")}</div>}
        </div>
      )}
    </div>
    </MobileApp>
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
        <div className="rounded-lg bg-brand-50 p-3 text-brand-900 ring-1 ring-inset ring-brand-200">{t(`自营人员：按工时计薪。本期已完成 ${done.length} 单，工时 ${hours} 小时。`, `In-house staff are paid by the hour. This period: ${done.length} jobs, ${hours} hours.`)}</div>
      ) : (
        <div className="rounded-lg bg-brand-50 p-3 text-brand-900 ring-1 ring-inset ring-brand-200">{t(<>应收合计 <b>{payable}</b>（订单金额扣除 12% 平台服务费），月底统一结算。</>, <>Total due <b>{payable}</b> (job value minus the 12% platform fee), paid at month end.</>)}</div>
      )}
      {done.map(({ o, w }) => (
        <div key={w.id} className="flex justify-between gap-2 border-b border-slate-200 py-2.5">
          <div><div>{tx(w.label)}</div><div className="text-xs text-slate-500">{prop(o.propertyId).address} · {w.slot}</div></div>
          <div className="shrink-0 text-right tabular-nums">{selfOp ? `${w.hours ?? 0}h` : nzd(woEconomics(w).payable)}{w.reworks > 0 && <div className="text-xs text-orange-700">{t(`返工 ${w.reworks} 次`, `${w.reworks} rework`)}</div>}</div>
        </div>
      ))}
      {!done.length && <div className="text-xs text-slate-400">{t("本期暂无已验收工单。", "No jobs passed QA this period yet.")}</div>}
    </div>
  );
}
