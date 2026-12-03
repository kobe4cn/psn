// PROTOTYPE — 平台运营/调度：高密度桌面。派单、人工报价、质检、日历、服务商。
import { useEffect, useState, type ReactNode } from "react";
import { useT } from "./i18n";
import {
  LABOUR_COST, LABOUR_RATE, SKUS, SUPPLIERS, TODAY, WEIGHTS, WEIGHT_LABEL,
  agencyById, blockReason, candidateRanking, depsMet, prop, supplier, useStore, type Order, type WorkOrder,
} from "./store";
import { Icon } from "./icons";
import { AiCard, Avatar, Badge, Btn, Card, Empty as EmptyBox, Notice, PageHeader, PhotoTiles, SourceBadge, SupplierTypeBadge, TABLE, TD, TH, THEAD, TR, Workspace, nzd, type NavItem } from "./ui";

type Tab = "dispatch" | "quote" | "qa" | "calendar" | "suppliers";
const SLOTS = ["12-04 09:00", "12-04 13:00", "12-05 09:00", "12-07 10:00", "12-08 09:00"];
const OVERRIDES = ["租客指定时间只有该服务商可约", "该物业历史由其服务，熟悉现场", "推荐服务商电话确认无法接单", "业主指定"];
const QA_FAIL = ["施工后照片不完整", "厨房/烤箱未达标", "现场遗留垃圾", "超出工时未说明原因"];
const WKEYS = Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[];

const SelfOpBadge = SupplierTypeBadge;

export function Ops() {
  const { state } = useStore();
  const { t } = useT();
  const [tab, setTab] = useState<Tab>("dispatch");
  const toDispatch = state.orders.filter((o) => o.status === "Approved").flatMap((o) => o.workOrders.filter((w) => w.status === "Unassigned").map((w) => ({ o, w })));
  const toQuote = state.orders.filter((o) => o.status === "Demand" && o.needsManualQuote);
  const toQA = state.orders.flatMap((o) => o.workOrders.filter((w) => w.status === "PendingQA").map((w) => ({ o, w })));
  const items: NavItem<Tab>[] = [
    { key: "dispatch", label: t("派单台", "Dispatch"), icon: "route", count: toDispatch.length, alert: true },
    { key: "quote", label: t("人工报价", "Manual quote"), icon: "calculator", count: toQuote.length, alert: true },
    { key: "qa", label: t("质检验收", "QA review"), icon: "shield", count: toQA.length, alert: true },
    { key: "calendar", label: t("排期日历", "Calendar"), icon: "calendar" },
    { key: "suppliers", label: t("服务商", "Suppliers"), icon: "users" },
  ];
  const head: Record<Tab, [ReactNode, ReactNode]> = {
    dispatch: [t("派单台", "Dispatch"), t("先过滤硬约束（资质、保险、区域），再按权重打分推荐；改选非第一名需要写原因。", "Hard constraints (credentials, insurance, area) filter first, then weighted scoring; picking anyone but the top needs a reason.")],
    quote: [t("人工报价", "Manual quote"), t("非标准维修：上门评估 + 人工 + 材料，低于利润底线需主管审批。", "Non-standard repairs: call-out + labour + materials; below the margin floor needs lead approval.")],
    qa: [t("质检验收", "QA review"), t("对照清单、照片和工时验收；拒收会退回返工，不另计费。", "Check against checklist, photos and hours; rejecting sends it back for unbilled rework.")],
    calendar: [t("排期日历", "Calendar"), t("按服务商查看本周安排。", "This week's bookings by supplier.")],
    suppliers: [t("服务商档案", "Supplier register"), t("资质和保险到期会自动停止派单。", "Expired credentials or insurance pause dispatch automatically.")],
  };

  return (
    <Workspace
      title={t("运营调度台", "Ops console")}
      subtitle={t(`奥克兰 · 服务 ${state.agencies.filter((a) => a.status !== "onboarding").length} 家物业公司`, `Auckland · serving ${state.agencies.filter((a) => a.status !== "onboarding").length} agencies`)}
      items={items}
      current={tab}
      onChange={setTab}
      footer={<div className="flex items-center gap-2"><Avatar name="Hemi W" className="h-7 w-7 text-[11px]" /><div><div className="font-medium text-slate-700">Hemi W.</div><div>{t("调度员", "Dispatcher")} · {TODAY}</div></div></div>}
    >
      <PageHeader title={head[tab][0]} desc={head[tab][1]} />
      {tab === "dispatch" && <Dispatch items={toDispatch} />}
      {tab === "quote" && <ManualQuote orders={toQuote} />}
      {tab === "qa" && <QA items={toQA} />}
      {tab === "calendar" && <Calendar />}
      {tab === "suppliers" && <Suppliers />}
    </Workspace>
  );
}

function AgencyTag({ o }: { o: Order }) {
  const { state } = useStore();
  const a = agencyById(state, prop(o.propertyId).agencyId);
  return <span className="inline-flex items-center gap-1 text-[11px] text-slate-500"><span className="h-2 w-2 rounded-full" style={{ background: a.brand }} />{a.short}</span>;
}

function Dispatch({ items }: { items: { o: Order; w: WorkOrder }[] }) {
  const { state, dispatch } = useStore();
  const { t, s, tx, sx } = useT();
  const [sel, setSel] = useState<string | null>(null);
  const [pick, setPick] = useState<string | null>(null);
  const [slot, setSlot] = useState(SLOTS[0]);
  const [reason, setReason] = useState("");
  const cur = items.find((x) => x.w.id === sel) ?? items[0];
  // 查看客户数据（地址、门禁）即留痕，物业公司管理员可在后台看到
  const curOrder = cur?.o.id;
  useEffect(() => {
    if (!curOrder) return;
    dispatch({ type: "ACCESS", agencyId: prop(cur!.o.propertyId).agencyId, orderId: curOrder, who: ["调度 Hemi W.", "Dispatcher Hemi W."], reason: ["派单：查看地址与门禁", "Dispatch: address and access"] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [curOrder]);
  if (!cur) return <Empty text={t("没有待派单的工单。", "No work orders to dispatch.")} />;
  const { o, w } = cur;
  const ranked = candidateRanking(o, w, state.agencies);
  const eligible = ranked.filter((r) => !r.excluded.length);
  const top = eligible[0];
  const chosen = pick && eligible.find((r) => r.s.id === pick) ? pick : top?.s.id;
  const isOverride = chosen !== top?.s.id;
  const blocked = !depsMet(o, w);

  return (
    <div className="grid grid-cols-[300px_1fr] items-start gap-5">
      <Card title={<>{t("待派单", "To dispatch")} <span className="ml-1 font-normal text-slate-400">{items.length}</span></>} flush>
        <ul className="max-h-[calc(100vh-15rem)] divide-y divide-slate-100 overflow-y-auto">
          {items.map(({ o, w }) => {
            const on = w.id === cur.w.id;
            return (
              <li key={w.id}>
                <button onClick={() => { setSel(w.id); setPick(null); setReason(""); }} className={`w-full border-l-2 px-3 py-2.5 text-left text-sm ${on ? "border-brand-600 bg-brand-50/60" : "border-transparent hover:bg-slate-50"}`}>
                  <div className="flex items-center justify-between gap-2"><span className="font-mono text-xs text-slate-400">{w.id}</span><span className="text-xs text-slate-500">{tx(SKUS[w.skuId].category)}</span></div>
                  <div className="mt-0.5 font-medium text-slate-900">{tx(w.label)}</div>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500"><span>{prop(o.propertyId).address}, {prop(o.propertyId).suburb}</span><AgencyTag o={o} /></div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {!depsMet(o, w) && <Badge tone="amber"><Icon name="lock" className="h-3 w-3" />{t("前置未完成，可先排期", "Blocked; can book now")}</Badge>}
                    {o.urgent && <Badge tone="solidRed">{t("紧急", "Urgent")}</Badge>}
                  </div>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <div className="space-y-4">
        <Card>
          <div className="flex flex-wrap items-center gap-2"><span className="text-base font-semibold text-slate-900">{tx(w.label)}</span><SourceBadge source={o.source} /></div>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
            <span className="font-mono">{o.id}</span>
            <span className="inline-flex items-center gap-1"><Icon name="pin" className="h-3.5 w-3.5" />{prop(o.propertyId).address}, {prop(o.propertyId).suburb}</span>
            <span>{t("租客", "Renter")} {tx(prop(o.propertyId).tenant)}</span>
            <AgencyTag o={o} />
            <span>{t("售价", "Price")} <b className="font-medium text-slate-700">{nzd(w.amount)}</b></span>
            <span>{t("标准工时", "Standard hours")} {SKUS[w.skuId].hours}h</span>
          </div>
          {blocked && <div className="mt-3"><Notice tone="amber" icon="lock">{tx(blockReason(o, w))}。{t("可以先预约，服务商端会显示锁定。", "You can book now; the supplier app shows it as locked.")}</Notice></div>}
        </Card>

        {top && (
          <AiCard agent="Dispatch Agent" level="L2">
            {t(
              <>推荐 <b>{tx(top.s.name)}</b>（综合 {top.score} 分）：{top.s.selfOp ? "自营团队，毛利更高；" : "第三方，平台收 12% 服务费；"}准时率评分 {top.s.scores.ontime}，距离评分 {top.s.scores.distance}。先过滤硬约束（资质、保险、区域），再按权重打分。</>,
              <>Recommends <b>{sx(top.s.name)}</b> (score {top.score}): {top.s.selfOp ? "in-house team, higher margin; " : "third-party, platform takes a 12% fee; "}on-time score {top.s.scores.ontime}, distance score {top.s.scores.distance}. Hard constraints (credentials, insurance, area) are filtered first, then weighted scoring.</>,
            )}
          </AiCard>
        )}

        <Card title={t("候选服务商", "Candidates")} desc={<>{t("权重", "Weights")}：{WKEYS.map((k, i) => <span key={k} className="mr-2 inline-flex items-center gap-1"><span className={`h-2 w-2 rounded-sm ${BAR[i]}`} />{sx(WEIGHT_LABEL[k])} {WEIGHTS[k]}%</span>)}</>} flush>
          <table className={TABLE}>
            <thead className={THEAD}>
              <tr><th className="w-10 px-4 py-2.5" /><th className={TH}>{t("候选", "Candidate")}</th><th className={TH}>{t("类型", "Type")}</th><th className={TH}>{t("得分构成", "Score breakdown")}</th><th className={`${TH} text-right`}>{t("总分", "Total")}</th></tr>
            </thead>
            <tbody>
              {ranked.map(({ s: sup, excluded, score }) => (
                <tr key={sup.id} onClick={() => !excluded.length && setPick(sup.id)} className={`${TR} ${excluded.length ? "bg-slate-50/60 text-slate-400" : "cursor-pointer"} ${chosen === sup.id ? "bg-brand-50/50" : ""}`}>
                  <td className="px-4 py-2.5"><input type="radio" className="h-4 w-4 accent-brand-600" disabled={!!excluded.length} checked={chosen === sup.id} onChange={() => setPick(sup.id)} /></td>
                  <td className={TD}><div className={`font-medium ${excluded.length ? "" : "text-slate-900"}`}>{tx(sup.name)}</div><div className="inline-flex items-center gap-1 text-xs text-slate-500">{sup.worker} · <Icon name="star" className="h-3 w-3 fill-amber-400 text-amber-400" />{sup.rating}{sup.credential ? <> · {tx(sup.credential)}</> : null}</div></td>
                  <td className={TD}><SelfOpBadge selfOp={sup.selfOp} /></td>
                  <td className={TD}>
                    {excluded.length ? <span className="inline-flex items-center gap-1 text-xs text-rose-600"><Icon name="xCircle" className="h-3.5 w-3.5" />{t("排除", "Excluded")}：{excluded.map((e, i) => <span key={i}>{i > 0 && "；"}{tx(e)}</span>)}</span> : (
                      <div className="flex h-2.5 w-64 overflow-hidden rounded-full bg-slate-100">
                        {WKEYS.map((k, i) => (
                          <div key={k} title={`${sx(WEIGHT_LABEL[k])} ${sup.scores[k]}`} style={{ width: `${(sup.scores[k] * WEIGHTS[k]) / 100}%` }} className={BAR[i]} />
                        ))}
                      </div>
                    )}
                  </td>
                  <td className={`${TD} text-right font-semibold tabular-nums ${excluded.length ? "" : "text-slate-900"}`}>{excluded.length ? "—" : score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        {eligible.length === 0 ? (
          <Notice tone="red" icon="alert">{t("无合格候选 → 升级给运营主管（扩大区域或临时外采）。", "No eligible candidate → escalate to the ops lead (widen area or source ad hoc).")}</Notice>
        ) : (
          <Card>
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-slate-600"><Icon name="calendar" className="h-4 w-4 text-slate-400" />{t("时段", "Slot")}
            <select value={slot} onChange={(e) => setSlot(e.target.value)} className={SELECT}>{SLOTS.map((x) => <option key={x}>{x}</option>)}</select></label>
            {isOverride && (
              <select value={reason} onChange={(e) => setReason(e.target.value)} className={`${SELECT} border-amber-400 ring-2 ring-amber-100`}>
                <option value="">{s("未选推荐第一名，请说明原因…", "Not the top pick, give a reason…")}</option>
                {OVERRIDES.map((x) => <option key={x} value={x}>{sx(x)}</option>)}
              </select>
            )}
            <Btn icon="send" disabled={isOverride && !reason} onClick={() => { dispatch({ type: "ASSIGN", orderId: o.id, woId: w.id, supplierId: chosen!, slot, overrideReason: isOverride ? reason : undefined }); setSel(null); setPick(null); setReason(""); }}>
              {t("指派给", "Assign to")} {tx(supplier(chosen)?.name)}
            </Btn>
          </div>
          <p className="mt-2 text-xs text-slate-500">{t("指派后服务商需接单确认，租客会收到进入确认短信。系统会检查双重预约。", "After assigning, the supplier must accept and the renter gets an access SMS. Double bookings are checked.")}</p>
          </Card>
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
  if (!orders.length) return <Empty text={t("没有需要人工报价的需求。去租客视图提交一个报修试试。", "Nothing needs a manual quote. Try submitting a repair from the Renter view.")} />;
  const o = orders[0];
  const price = 89 + hours * LABOUR_RATE + materials;
  const cost = 55 + hours * LABOUR_COST + materials;
  const margin = (price - cost) / price;
  return (
    <div className="max-w-3xl space-y-4">
      <Card title={<>{t("队列", "Queue")} <span className="ml-1 font-normal text-slate-400">{orders.length}</span></>}>
        <div className="flex flex-wrap items-center gap-2"><span className="text-base font-semibold text-slate-900">{tx(o.title)}</span><SourceBadge source={o.source} />{o.urgent && <Badge tone="solidRed">{t("紧急", "Urgent")}</Badge>}</div>
        <div className="mt-1 text-sm text-slate-600">{prop(o.propertyId).address} · {tx(o.description)}</div>
      </Card>
      {o.triage && (
        <AiCard agent="Triage Agent" level="L2">
          {t("类别", "Category")} {tx(o.triage.category)}；{t("风险", "Risk")} {tx(o.triage.risk)}
          {o.triage.missing.length > 0 && <>；{t("缺失", "Missing")}：{o.triage.missing.map((m) => <span key={m}>{tx(m)}</span>)}</>}
        </AiCard>
      )}
      <Card title={t("报价明细", "Quote build-up")}>
      <div className="grid grid-cols-3 gap-4">
        <label className={LABEL}>{t("上门评估（固定）", "Call-out (fixed)")}<div className="mt-1 py-1.5 text-sm font-semibold text-slate-900">{nzd(89)}</div></label>
        <label className={LABEL}>{t(`预估人工（小时，×${nzd(LABOUR_RATE)}）`, `Est. labour (hours × ${nzd(LABOUR_RATE)})`)}<input type="number" step={0.5} value={hours} onChange={(e) => setHours(+e.target.value)} className={INPUT} /></label>
        <label className={LABEL}>{t("材料（NZD）", "Materials (NZD)")}<input type="number" value={materials} onChange={(e) => setMaterials(+e.target.value)} className={INPUT} /></label>
      </div>
      <div className="mt-4"><Notice tone={margin < 0.2 ? "amber" : "green"} icon={margin < 0.2 ? "alert" : "trend"}>
        {t(
          `报价 ${nzd(price)}（不含 GST）· 预估自营成本 ${nzd(cost)} · 毛利率 ${(margin * 100).toFixed(0)}%`,
          `Quote ${nzd(price)} (excl. GST) · est. in-house cost ${nzd(cost)} · margin ${(margin * 100).toFixed(0)}%`,
        )}
        {margin < 0.2 && <> — {t("低于 20% 利润底线，需运营主管审批", "below the 20% margin floor, needs ops lead approval")}</>}
      </Notice></div>
      <div className="mt-4 flex justify-end"><Btn icon="send" onClick={() => dispatch({ type: "MANUAL_QUOTE", orderId: o.id, hours, materials })}>{t("发出报价 → 物业经理", "Send quote → property manager")}</Btn></div>
      </Card>
    </div>
  );
}

function QA({ items }: { items: { o: Order; w: WorkOrder }[] }) {
  const { dispatch } = useStore();
  const { t, tx } = useT();
  const [failing, setFailing] = useState<string | null>(null);
  if (!items.length) return <Empty text={t("没有待验收的工单。", "Nothing waiting for QA.")} />;
  return (
    <div className="space-y-4">
      {items.map(({ o, w }) => {
        const sku = SKUS[w.skuId];
        const flags: [string, string][] = [];
        if (w.photos.after < Math.ceil(w.checklist.length / 2)) flags.push([`施工后照片 ${w.photos.after} 张，少于清单项的一半（${w.checklist.length} 项）`, `Only ${w.photos.after} after-photos, fewer than half the checklist items (${w.checklist.length})`]);
        if (w.photos.before === 0) flags.push(["缺少施工前照片", "No before-photos"]);
        if (w.hours && w.hours > sku.hours * 1.25) flags.push([`工时 ${w.hours}h 超出标准 ${sku.hours}h 的 25%`, `${w.hours}h is more than 25% over the ${sku.hours}h standard`]);
        return (
          <div key={w.id} className="grid grid-cols-[1fr_360px] gap-5 rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
            <div className="space-y-3">
              <div><div className="text-base font-semibold text-slate-900">{tx(w.label)}</div><div className="text-xs text-slate-500">{w.id} · {prop(o.propertyId).address} · {tx(supplier(w.supplierId)?.name)}{w.reworks ? <> · {t(`已返工 ${w.reworks} 次`, `reworked ${w.reworks}×`)}</> : null}</div></div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                {w.checklist.map((c) => <div key={c.item} className={`flex items-center gap-1.5 ${c.done ? "text-slate-700" : "text-rose-600"}`}><Icon name={c.done ? "checkCircle" : "xCircle"} className={`h-4 w-4 ${c.done ? "text-emerald-500" : "text-rose-500"}`} />{tx(c.item)}</div>)}
              </div>
              <PhotoTiles before={w.photos.before} after={w.photos.after} />
              <div className="text-xs text-slate-500">{t("工时", "Hours")} {w.hours ?? "-"}h（{t("标准", "standard")} {sku.hours}h）· {t("材料", "Materials")} {nzd(w.materials ?? 0)}</div>
            </div>
            <div className="space-y-2">
              <AiCard agent="Quality Agent" level="L2">
                {flags.length ? <ul className="list-disc pl-4">{flags.map((f) => <li key={f[0]}>{t(...f)}</li>)}</ul> : t("未发现明显异常。", "No obvious issues found.")}
                <div className="mt-1 text-[11px] text-slate-500">{t("AI 不替代人工验收或持证检查。", "AI does not replace human QA or licensed inspection.")}</div>
              </AiCard>
              {failing === w.id ? (
                <div className="flex flex-wrap gap-1.5">
                  {QA_FAIL.map((r) => <Btn key={r} small kind="danger" onClick={() => { dispatch({ type: "QA_FAIL", orderId: o.id, woId: w.id, reason: r }); setFailing(null); }}>{tx(r)}</Btn>)}
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <Btn kind="ok" icon="check" onClick={() => dispatch({ type: "QA_PASS", orderId: o.id, woId: w.id })}>{t("验收通过", "Pass")}</Btn>
                  <Btn kind="danger" icon="x" onClick={() => setFailing(w.id)}>{t("拒收 → 返工", "Reject → rework")}</Btn>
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
      <Card flush>
        <div className="overflow-x-auto">
        <table className="w-full table-fixed text-sm">
          <thead className={THEAD}><tr><th className={`${TH} w-52`}>{t("服务商", "Supplier")}</th>{days.map((d) => <th key={d} className={`px-2 py-2.5 text-center font-medium ${d === "12-03" ? "text-brand-700" : ""}`}>{d}{d === "12-03" && <div className="text-[10px] font-normal">{t("今天", "today")}</div>}</th>)}</tr></thead>
          <tbody>
            {SUPPLIERS.map((sup) => (
              <tr key={sup.id} className="border-b border-slate-100 align-top last:border-0">
                <td className="px-4 py-2"><div className="font-medium text-slate-900">{tx(sup.name)}</div><div className="text-xs text-slate-500">{sup.categories.map((c) => <span key={c}>{tx(c)}</span>)}</div></td>
                {days.map((d) => (
                  <td key={d} className={`h-16 border-l border-slate-100 p-1 ${d === "12-03" ? "bg-brand-50/40" : ""}`}>
                    {wos.filter(({ w }) => w.supplierId === sup.id && w.slot!.startsWith(d)).map(({ o, w }) => (
                      <div key={w.id} className={`mb-1 rounded border-l-2 px-1.5 py-1 text-[11px] leading-tight ${w.status === "Completed" ? "border-emerald-500 bg-emerald-50 text-emerald-900" : w.status === "Assigned" ? "border-violet-500 bg-violet-50 text-violet-900" : "border-brand-500 bg-brand-50 text-brand-900"}`}>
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
      </Card>
      <div className="mt-2 text-xs text-slate-500">{t("P2 阶段会在这里做同区域合并与路线优化。", "In P2 this is where same-area batching and route optimisation go.")}</div>
    </div>
  );
}

function Suppliers() {
  const { t, tx } = useT();
  return (
    <Card flush>
      <table className={TABLE}>
        <thead className={THEAD}><tr><th className={TH}>{t("名称", "Name")}</th><th className={TH}>{t("类型", "Type")}</th><th className={TH}>{t("品类", "Category")}</th><th className={TH}>{t("区域", "Areas")}</th><th className={TH}>{t("资质", "Credentials")}</th><th className={TH}>{t("公共责任险", "Public liability")}</th><th className={TH}>{t("评分", "Rating")}</th><th className={TH}>{t("银行信息", "Bank details")}</th></tr></thead>
        <tbody>
          {SUPPLIERS.map((sup) => {
            const expired = sup.insuranceUntil < TODAY;
            return (
              <tr key={sup.id} className={TR}>
                <td className={TD}><div className="font-medium text-slate-900">{tx(sup.name)}</div><div className="text-xs text-slate-500">{sup.worker}</div></td>
                <td className={TD}><SelfOpBadge selfOp={sup.selfOp} /></td>
                <td className={TD}><div className="flex flex-wrap gap-1">{sup.categories.map((c) => <Badge key={c}>{tx(c)}</Badge>)}</div></td>
                <td className={`${TD} text-xs text-slate-600`}>{sup.areas.join(", ")}</td>
                <td className={`${TD} text-xs text-slate-600`}>{sup.credential ? tx(sup.credential) : "—"}</td>
                <td className={TD}>{expired ? <Badge tone="red" dot>{t(`已过期 ${sup.insuranceUntil} · 停止派单`, `Expired ${sup.insuranceUntil} · dispatch paused`)}</Badge> : <span className="tabular-nums text-slate-600">{sup.insuranceUntil}</span>}</td>
                <td className={TD}><span className="inline-flex items-center gap-1 tabular-nums"><Icon name="star" className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />{sup.rating}</span></td>
                <td className={`${TD} text-xs text-slate-400`}>••••{sup.id.slice(1)}12 · {t("变更需二次审核", "changes need second approval")}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

function Empty({ text }: { text: ReactNode }) {
  return <EmptyBox text={text} />;
}

const BAR = ["bg-sky-500", "bg-emerald-500", "bg-amber-400", "bg-violet-500", "bg-rose-400", "bg-slate-500"];
const SELECT = "rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";
const INPUT = "mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100";
const LABEL = "text-xs font-medium text-slate-500";
