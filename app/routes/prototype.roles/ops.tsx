// PROTOTYPE — 平台运营/调度：高密度桌面。派单、人工报价、质检、日历、服务商。
import { useState, type ReactNode } from "react";
import { useT } from "./i18n";
import {
  LABOUR_COST, LABOUR_RATE, SKUS, SUPPLIERS, TODAY, WEIGHTS, WEIGHT_LABEL,
  candidateRanking, depsMet, prop, supplier, useStore, type Order, type WorkOrder,
} from "./store";
import { AiCard, Badge, Btn, PhotoTiles, SourceBadge, nzd } from "./ui";

type Tab = "dispatch" | "quote" | "qa" | "calendar" | "suppliers";
const SLOTS = ["12-04 09:00", "12-04 13:00", "12-05 09:00", "12-07 10:00", "12-08 09:00"];
const OVERRIDES = ["租客指定时间只有该服务商可约", "该物业历史由其服务，熟悉现场", "推荐服务商电话确认无法接单", "业主指定"];
const QA_FAIL = ["施工后照片不完整", "厨房/烤箱未达标", "现场遗留垃圾", "超出工时未说明原因"];
const WKEYS = Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[];

function SelfOpBadge({ selfOp }: { selfOp: boolean }) {
  const { t } = useT();
  return selfOp ? <Badge cls="bg-teal-100 text-teal-800">{t("自营", "In-house")}</Badge> : <Badge>{t("第三方", "Third-party")}</Badge>;
}

export function Ops() {
  const { state } = useStore();
  const { t } = useT();
  const [tab, setTab] = useState<Tab>("dispatch");
  const toDispatch = state.orders.filter((o) => o.status === "Approved").flatMap((o) => o.workOrders.filter((w) => w.status === "Unassigned").map((w) => ({ o, w })));
  const toQuote = state.orders.filter((o) => o.status === "Demand" && o.needsManualQuote);
  const toQA = state.orders.flatMap((o) => o.workOrders.filter((w) => w.status === "PendingQA").map((w) => ({ o, w })));
  const TABS: [Tab, string, string, number?][] = [
    ["dispatch", "派单台", "Dispatch", toDispatch.length],
    ["quote", "人工报价", "Manual quote", toQuote.length],
    ["qa", "质检验收", "QA review", toQA.length],
    ["calendar", "排期日历", "Calendar"],
    ["suppliers", "服务商", "Suppliers"],
  ];

  return (
    <div className="flex min-h-screen bg-zinc-100 pb-24 text-[13px] text-zinc-800">
      <aside className="w-52 shrink-0 bg-zinc-900 p-3 text-zinc-300">
        <div className="mb-5 px-2 font-bold text-white">PSN Ops</div>
        {TABS.map(([k, zh, en, n]) => (
          <button key={k} onClick={() => setTab(k)} className={`mb-0.5 flex w-full items-center justify-between gap-2 rounded px-2 py-1.5 text-left ${tab === k ? "bg-zinc-700 text-white" : "hover:bg-zinc-800"}`}>
            <span>{t(zh, en)}</span>{n ? <span className="rounded bg-amber-500 px-1.5 text-[11px] font-semibold text-zinc-900">{n}</span> : null}
          </button>
        ))}
        <div className="mt-6 space-y-1 px-2 text-[11px] text-zinc-500">
          <div>{t("今日", "Today")} {TODAY}</div><div>{t("调度员", "Dispatcher")}：Hemi W.</div><div>{t("区域：奥克兰中区", "Area: Central Auckland")}</div>
        </div>
      </aside>
      <main className="flex-1 p-4">
        {tab === "dispatch" && <Dispatch items={toDispatch} />}
        {tab === "quote" && <ManualQuote orders={toQuote} />}
        {tab === "qa" && <QA items={toQA} />}
        {tab === "calendar" && <Calendar />}
        {tab === "suppliers" && <Suppliers />}
      </main>
    </div>
  );
}

function Dispatch({ items }: { items: { o: Order; w: WorkOrder }[] }) {
  const { dispatch } = useStore();
  const { t, s, tx, sx } = useT();
  const [sel, setSel] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [slot, setSlot] = useState(SLOTS[0]);
  const [reason, setReason] = useState("");
  const cur = items.find((x) => x.w.id === sel) ?? items[0];
  if (!cur) return <Empty text={t("没有待派单的工单。", "No work orders to dispatch.")} />;
  const { o, w } = cur;
  const ranked = candidateRanking(o, w);
  const eligible = ranked.filter((r) => !r.excluded.length);
  const top = eligible[0];
  const chosen = pick && eligible.find((r) => r.s.id === pick) ? pick : top?.s.id;
  const isOverride = chosen !== top?.s.id;
  const blocked = !depsMet(o, w);

  return (
    <div className="grid h-full grid-cols-[300px_1fr] gap-4">
      <div className="space-y-1.5">
        <div className="mb-2 font-semibold">{t("待派单工单", "Work orders to dispatch")} ({items.length})</div>
        {items.map(({ o, w }) => (
          <button key={w.id} onClick={() => { setSel(w.id); setPick(null); setReason(""); }} className={`w-full rounded border p-2 text-left ${w.id === cur.w.id ? "border-zinc-900 bg-white" : "border-zinc-200 bg-white/60 hover:bg-white"}`}>
            <div className="flex justify-between"><b>{w.id}</b><span className="text-zinc-500">{tx(SKUS[w.skuId].category)}</span></div>
            <div>{tx(w.label)}</div>
            <div className="text-zinc-500">{prop(o.propertyId).address}, {prop(o.propertyId).suburb}</div>
            {!depsMet(o, w) && <div className="text-amber-700">⏳ {t("依赖前置工单完成（可先排期）", "Waits on earlier work orders (can book now)")}</div>}
            {o.urgent && <Badge cls="bg-red-600 text-white">{t("紧急", "Urgent")}</Badge>}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="rounded border border-zinc-200 bg-white p-3">
          <div className="flex flex-wrap items-center gap-2"><b className="text-base">{tx(w.label)}</b><SourceBadge source={o.source} /><span className="text-zinc-500">{o.id} · {t("售价", "Price")} {nzd(w.amount)} · {t("标准工时", "Standard hours")} {SKUS[w.skuId].hours}h</span></div>
          <div className="text-zinc-600">{prop(o.propertyId).address}, {prop(o.propertyId).suburb} · {t("租客", "Tenant")} {tx(prop(o.propertyId).tenant)}</div>
          {blocked && <div className="mt-1 text-amber-700">{t(`依赖：${w.dependsOn.join("、")} 完成后才能开工。可以先预约，服务商端会显示锁定。`, `Depends on ${w.dependsOn.join(", ")} finishing first. You can book now; the supplier app shows it as locked.`)}</div>}
        </div>

        {top && (
          <AiCard agent="Dispatch Agent" level="L2">
            {t(
              <>推荐 <b>{tx(top.s.name)}</b>（综合 {top.score} 分）：{top.s.selfOp ? "自营团队，毛利更高；" : "第三方，平台收 12% 服务费；"}准时率评分 {top.s.scores.ontime}，距离评分 {top.s.scores.distance}。先过滤硬约束（资质、保险、区域），再按权重打分。</>,
              <>Recommends <b>{sx(top.s.name)}</b> (score {top.score}): {top.s.selfOp ? "in-house team, higher margin; " : "third-party, platform takes a 12% fee; "}on-time score {top.s.scores.ontime}, distance score {top.s.scores.distance}. Hard constraints (credentials, insurance, area) are filtered first, then weighted scoring.</>,
            )}
          </AiCard>
        )}

        <div className="overflow-hidden rounded border border-zinc-200 bg-white">
          <table className="w-full">
            <thead className="bg-zinc-50 text-left text-[11px] text-zinc-500">
              <tr><th className="px-2 py-1.5" /><th className="px-2">{t("候选", "Candidate")}</th><th className="px-2">{t("类型", "Type")}</th><th className="px-2">{t("得分构成", "Score breakdown")}（{WKEYS.map((k) => `${sx(WEIGHT_LABEL[k])} ${WEIGHTS[k]}%`).join(" · ")}）</th><th className="px-2 text-right">{t("总分", "Total")}</th></tr>
            </thead>
            <tbody>
              {ranked.map(({ s: sup, excluded, score }) => (
                <tr key={sup.id} className={`border-t border-zinc-100 ${excluded.length ? "bg-zinc-50 text-zinc-400" : ""}`}>
                  <td className="px-2 py-1.5"><input type="radio" disabled={!!excluded.length} checked={chosen === sup.id} onChange={() => setPick(sup.id)} /></td>
                  <td className="px-2"><div className="font-medium">{tx(sup.name)}</div><div className="text-[11px]">{sup.worker} · ★{sup.rating}{sup.credential ? <> · {tx(sup.credential)}</> : null}</div></td>
                  <td className="px-2"><SelfOpBadge selfOp={sup.selfOp} /></td>
                  <td className="px-2">
                    {excluded.length ? <span className="text-rose-600">✗ {t("排除", "Excluded")}：{excluded.map((e, i) => <span key={i}>{i > 0 && "；"}{tx(e)}</span>)}</span> : (
                      <div className="flex h-3 w-72 overflow-hidden rounded bg-zinc-100">
                        {WKEYS.map((k, i) => (
                          <div key={k} title={`${sx(WEIGHT_LABEL[k])} ${sup.scores[k]}`} style={{ width: `${(sup.scores[k] * WEIGHTS[k]) / 100}%` }} className={["bg-sky-500", "bg-emerald-500", "bg-amber-400", "bg-violet-500", "bg-rose-400", "bg-zinc-500"][i]} />
                        ))}
                      </div>
                    )}
                  </td>
                  <td className="px-2 text-right font-semibold tabular-nums">{excluded.length ? "—" : score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {eligible.length === 0 ? (
          <div className="rounded bg-red-50 p-3 text-red-700">{t("无合格候选 → 升级给运营主管（扩大区域或临时外采）。", "No eligible candidate → escalate to the ops lead (widen area or source ad hoc).")}</div>
        ) : (
          <div className="flex flex-wrap items-center gap-3 rounded border border-zinc-200 bg-white p-3">
            <span>{t("时段", "Slot")}</span>
            <select value={slot} onChange={(e) => setSlot(e.target.value)} className="rounded border px-2 py-1">{SLOTS.map((x) => <option key={x}>{x}</option>)}</select>
            {isOverride && (
              <select value={reason} onChange={(e) => setReason(e.target.value)} className="rounded border border-amber-400 px-2 py-1">
                <option value="">{s("未选推荐第一名，请说明原因…", "Not the top pick, give a reason…")}</option>
                {OVERRIDES.map((x) => <option key={x} value={x}>{sx(x)}</option>)}
              </select>
            )}
            <Btn disabled={isOverride && !reason} onClick={() => { dispatch({ type: "ASSIGN", orderId: o.id, woId: w.id, supplierId: chosen!, slot, overrideReason: isOverride ? reason : undefined }); setSel(null); setPick(null); setReason(""); }}>
              {t("指派给", "Assign to")} {tx(supplier(chosen)?.name)}
            </Btn>
            <span className="text-[11px] text-zinc-500">{t("指派后服务商需接单确认，租客会收到进入确认短信。系统会检查双重预约。", "After assigning, the supplier must accept and the tenant gets an access SMS. Double bookings are checked.")}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function ManualQuote({ orders }: { orders: Order[] }) {
  const { dispatch } = useStore();
  const { t, tx } = useT();
  const [hours, setHours] = useState(1.5);
  const [materials, setMaterials] = useState(45);
  if (!orders.length) return <Empty text={t("没有需要人工报价的需求。去租客视图提交一个报修试试。", "Nothing needs a manual quote. Try submitting a repair from the Tenant view.")} />;
  const o = orders[0];
  const price = 89 + hours * LABOUR_RATE + materials;
  const cost = 55 + hours * LABOUR_COST + materials;
  const margin = (price - cost) / price;
  return (
    <div className="max-w-3xl space-y-3">
      <div className="font-semibold">{t("人工报价队列", "Manual quote queue")} ({orders.length})</div>
      <div className="rounded border border-zinc-200 bg-white p-3">
        <div className="flex flex-wrap items-center gap-2"><b className="text-base">{tx(o.title)}</b><SourceBadge source={o.source} />{o.urgent && <Badge cls="bg-red-600 text-white">{t("紧急", "Urgent")}</Badge>}</div>
        <div className="text-zinc-600">{prop(o.propertyId).address} · {tx(o.description)}</div>
      </div>
      {o.triage && (
        <AiCard agent="Triage Agent" level="L2">
          {t("类别", "Category")} {tx(o.triage.category)}；{t("风险", "Risk")} {tx(o.triage.risk)}
          {o.triage.missing.length > 0 && <>；{t("缺失", "Missing")}：{o.triage.missing.map((m) => <span key={m}>{tx(m)}</span>)}</>}
        </AiCard>
      )}
      <div className="grid grid-cols-3 gap-3 rounded border border-zinc-200 bg-white p-3">
        <label>{t("上门评估（固定）", "Call-out (fixed)")}<div className="mt-1 font-semibold">{nzd(89)}</div></label>
        <label>{t(`预估人工（小时，×${nzd(LABOUR_RATE)}）`, `Est. labour (hours × ${nzd(LABOUR_RATE)})`)}<input type="number" step={0.5} value={hours} onChange={(e) => setHours(+e.target.value)} className="mt-1 w-full rounded border px-2 py-1" /></label>
        <label>{t("材料（NZD）", "Materials (NZD)")}<input type="number" value={materials} onChange={(e) => setMaterials(+e.target.value)} className="mt-1 w-full rounded border px-2 py-1" /></label>
      </div>
      <div className={`rounded p-3 ${margin < 0.2 ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>
        {t(
          `报价 ${nzd(price)}（不含 GST）· 预估自营成本 ${nzd(cost)} · 毛利率 ${(margin * 100).toFixed(0)}%`,
          `Quote ${nzd(price)} (excl. GST) · est. in-house cost ${nzd(cost)} · margin ${(margin * 100).toFixed(0)}%`,
        )}
        {margin < 0.2 && <> — {t("低于 20% 利润底线，需运营主管审批", "below the 20% margin floor, needs ops lead approval")}</>}
      </div>
      <Btn onClick={() => dispatch({ type: "MANUAL_QUOTE", orderId: o.id, hours, materials })}>{t("发出报价 → 物业经理", "Send quote → property manager")}</Btn>
    </div>
  );
}

function QA({ items }: { items: { o: Order; w: WorkOrder }[] }) {
  const { dispatch } = useStore();
  const { t, tx } = useT();
  const [failing, setFailing] = useState<string | null>(null);
  if (!items.length) return <Empty text={t("没有待验收的工单。", "Nothing waiting for QA.")} />;
  return (
    <div className="space-y-3">
      <div className="font-semibold">{t("质检验收", "QA review")} ({items.length})</div>
      {items.map(({ o, w }) => {
        const sku = SKUS[w.skuId];
        const flags: [string, string][] = [];
        if (w.photos.after < Math.ceil(w.checklist.length / 2)) flags.push([`施工后照片 ${w.photos.after} 张，少于清单项的一半（${w.checklist.length} 项）`, `Only ${w.photos.after} after-photos, fewer than half the checklist items (${w.checklist.length})`]);
        if (w.photos.before === 0) flags.push(["缺少施工前照片", "No before-photos"]);
        if (w.hours && w.hours > sku.hours * 1.25) flags.push([`工时 ${w.hours}h 超出标准 ${sku.hours}h 的 25%`, `${w.hours}h is more than 25% over the ${sku.hours}h standard`]);
        return (
          <div key={w.id} className="grid grid-cols-[1fr_340px] gap-4 rounded border border-zinc-200 bg-white p-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2"><b className="text-base">{tx(w.label)}</b><span className="text-zinc-500">{w.id} · {prop(o.propertyId).address} · {tx(supplier(w.supplierId)?.name)}{w.reworks ? <> · {t(`已返工 ${w.reworks} 次`, `reworked ${w.reworks}×`)}</> : null}</span></div>
              <div className="grid grid-cols-2 gap-1">
                {w.checklist.map((c) => <div key={c.item} className={c.done ? "text-emerald-700" : "text-rose-600"}>{c.done ? "✓" : "✗"} {tx(c.item)}</div>)}
              </div>
              <PhotoTiles before={w.photos.before} after={w.photos.after} />
              <div className="text-zinc-500">{t("工时", "Hours")} {w.hours ?? "-"}h（{t("标准", "standard")} {sku.hours}h）· {t("材料", "Materials")} {nzd(w.materials ?? 0)}</div>
            </div>
            <div className="space-y-2">
              <AiCard agent="Quality Agent" level="L2">
                {flags.length ? <ul className="list-disc pl-4">{flags.map((f) => <li key={f[0]}>{t(...f)}</li>)}</ul> : t("未发现明显异常。", "No obvious issues found.")}
                <div className="mt-1 text-[11px] text-zinc-500">{t("AI 不替代人工验收或持证检查。", "AI does not replace human QA or licensed inspection.")}</div>
              </AiCard>
              {failing === w.id ? (
                <div className="flex flex-wrap gap-1.5">
                  {QA_FAIL.map((r) => <Btn key={r} small kind="danger" onClick={() => { dispatch({ type: "QA_FAIL", orderId: o.id, woId: w.id, reason: r }); setFailing(null); }}>{tx(r)}</Btn>)}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Btn kind="ok" onClick={() => dispatch({ type: "QA_PASS", orderId: o.id, woId: w.id })}>{t("验收通过", "Pass")}</Btn>
                  <Btn kind="danger" onClick={() => setFailing(w.id)}>{t("拒收 → 返工", "Reject → rework")}</Btn>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Calendar() {
  const { state } = useStore();
  const { t, tx } = useT();
  const days = ["12-03", "12-04", "12-05", "12-06", "12-07", "12-08", "12-09"];
  const wos = state.orders.flatMap((o) => o.workOrders.filter((w) => w.slot && w.supplierId).map((w) => ({ o, w })));
  return (
    <div>
      <div className="mb-2 font-semibold">{t("排期日历（按服务商）", "Schedule by supplier")}</div>
      <div className="overflow-x-auto rounded border border-zinc-200 bg-white">
        <table className="w-full table-fixed">
          <thead className="bg-zinc-50 text-[11px] text-zinc-500"><tr><th className="w-48 px-2 py-1.5 text-left">{t("服务商", "Supplier")}</th>{days.map((d) => <th key={d} className="px-1">{d}{d === "12-03" && <>（{t("今天", "today")}）</>}</th>)}</tr></thead>
          <tbody>
            {SUPPLIERS.map((sup) => (
              <tr key={sup.id} className="border-t border-zinc-100 align-top">
                <td className="px-2 py-1.5"><div className="font-medium">{tx(sup.name)}</div><div className="text-[11px] text-zinc-500">{sup.categories.map((c) => <span key={c}>{tx(c)}</span>)}</div></td>
                {days.map((d) => (
                  <td key={d} className="h-14 border-l border-zinc-100 p-1">
                    {wos.filter(({ w }) => w.supplierId === sup.id && w.slot!.startsWith(d)).map(({ o, w }) => (
                      <div key={w.id} className={`mb-1 rounded px-1 py-0.5 text-[11px] ${w.status === "Completed" ? "bg-emerald-100" : w.status === "Assigned" ? "bg-violet-100" : "bg-cyan-100"}`}>
                        {w.slot!.slice(6)} {tx(SKUS[w.skuId].category)} · {prop(o.propertyId).suburb}
                      </div>
                    ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="mt-2 text-[11px] text-zinc-500">{t("P2 阶段会在这里做同区域合并与路线优化。", "In P2 this is where same-area batching and route optimisation go.")}</div>
    </div>
  );
}

function Suppliers() {
  const { t, tx } = useT();
  return (
    <div>
      <div className="mb-2 font-semibold">{t("服务商档案", "Supplier register")}</div>
      <table className="w-full overflow-hidden rounded border border-zinc-200 bg-white">
        <thead className="bg-zinc-50 text-left text-[11px] text-zinc-500"><tr><th className="px-2 py-1.5">{t("名称", "Name")}</th><th>{t("类型", "Type")}</th><th>{t("品类", "Category")}</th><th>{t("区域", "Areas")}</th><th>{t("资质", "Credentials")}</th><th>{t("公共责任险", "Public liability")}</th><th>{t("评分", "Rating")}</th><th>{t("银行信息", "Bank details")}</th></tr></thead>
        <tbody>
          {SUPPLIERS.map((sup) => {
            const expired = sup.insuranceUntil < TODAY;
            return (
              <tr key={sup.id} className="border-t border-zinc-100">
                <td className="px-2 py-1.5 font-medium">{tx(sup.name)}<div className="text-[11px] font-normal text-zinc-500">{sup.worker}</div></td>
                <td><SelfOpBadge selfOp={sup.selfOp} /></td>
                <td>{sup.categories.map((c) => <span key={c}>{tx(c)}</span>)}</td>
                <td className="text-[11px]">{sup.areas.join(", ")}</td>
                <td className="text-[11px]">{sup.credential ? tx(sup.credential) : "—"}</td>
                <td>{expired ? <Badge cls="bg-rose-100 text-rose-700">{t(`已过期 ${sup.insuranceUntil} · 停止派单`, `Expired ${sup.insuranceUntil} · dispatch paused`)}</Badge> : sup.insuranceUntil}</td>
                <td>★{sup.rating}</td>
                <td className="text-[11px] text-zinc-400">••••{sup.id.slice(1)}12 · {t("变更需二次审核", "changes need second approval")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Empty({ text }: { text: ReactNode }) {
  return <div className="rounded border border-dashed border-zinc-300 p-8 text-center text-zinc-500">{text}</div>;
}
