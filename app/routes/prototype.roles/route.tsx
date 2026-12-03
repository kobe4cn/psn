// PROTOTYPE — throwaway. 按角色切换的可点击原型：/prototype/roles?role=<key>&lang=zh|en|bi
// 问题：这个平台对每个角色长什么样、提供什么价值？所有角色共享一份内存状态，一笔订单可以跨角色走完。
import { useState } from "react";
import { useSearchParams } from "react-router";
import { PrototypeSwitcher } from "../../components/PrototypeSwitcher";
import { Finance } from "./finance";
import { LangProvider, useT, type Lang } from "./i18n";
import { Landlord } from "./landlord";
import { Manager } from "./manager";
import { Ops } from "./ops";
import { Overview } from "./overview";
import { StoreProvider, orderPhase, useStore, PHASE_RANK, type State } from "./store";
import { Tenant } from "./tenant";
import { PhaseBadge, WOBadge } from "./ui";
import { Worker } from "./worker";

export function meta() {
  return [{ title: "PSN 角色原型 · Role prototype" }];
}

const ROLES: { key: string; zh: string; en: string }[] = [
  { key: "overview", zh: "总览", en: "Overview" },
  { key: "tenant", zh: "租客", en: "Tenant" },
  { key: "manager", zh: "物业经理", en: "Manager" },
  { key: "landlord", zh: "业主", en: "Landlord" },
  { key: "ops", zh: "平台调度", en: "Ops" },
  { key: "worker", zh: "服务商", en: "Supplier" },
  { key: "finance", zh: "财务", en: "Finance" },
];
const LANGS: { key: Lang; label: string }[] = [{ key: "zh", label: "中" }, { key: "bi", label: "中/EN" }, { key: "en", label: "EN" }];

type Step = { role: string; zh: string; en: string; done: (s: State) => boolean };

const rank = (s: State, id: string | undefined) => {
  const o = s.orders.find((x) => x.id === id);
  return o ? PHASE_RANK[orderPhase(o)] : -1;
};
const rr = (s: State) => s.orders.find((o) => o.id === "O-1001")!;
const base = (s: State) => rr(s).workOrders.filter((w) => w.skuId !== "REPAIR");
const insp = (s: State) => rr(s).workOrders.find((w) => w.skuId === "INSPECT");
const newRepair = (s: State) => s.orders.find((o) => o.source === "租客报修" && !["O-1004", "O-1006"].includes(o.id))?.id;

const STORIES: { zh: string; en: string; steps: Step[] }[] = [
  {
    zh: "剧本 A：退租 → Rent Ready（12 Kauri Rd）", en: "Script A: move-out → Rent Ready (12 Kauri Rd)",
    steps: [
      { role: "manager", zh: "物业经理：在收件箱看到 Palace 退租事件，按 AI 建议生成套餐报价", en: "Manager: see the Palace move-out event in the inbox and create a package quote from the AI suggestion", done: (s) => rank(s, "O-1001") >= 1 },
      { role: "manager", zh: "物业经理：套餐超出业主额度 $300，提交业主审批", en: "Manager: the package is over the landlord's $300 limit, send for approval", done: (s) => rank(s, "O-1001") >= 2 },
      { role: "landlord", zh: "业主 Sarah：查看含/不含项目并批准（批准后工单镜像写入 Palace）", en: "Landlord Sarah: check inclusions/exclusions and approve (work orders are mirrored to Palace)", done: (s) => rank(s, "O-1001") >= 3 },
      { role: "manager", zh: "物业经理：在收件箱确认钥匙已收回、租客已搬离", en: "Manager: confirm in the inbox that keys are back and the tenant has left", done: (s) => !!rr(s).inspection?.keysReturned },
      { role: "ops", zh: "平台调度：给 5 个工单派单（终检给自营检查员；FixIt 因保险过期被排除）", en: "Ops: dispatch the 5 work orders (inspection to the in-house inspector; FixIt is excluded for expired insurance)", done: (s) => base(s).length > 0 && base(s).every((w) => w.supplierId) },
      { role: "worker", zh: "服务商 Hana（自营检查员）：接单 → 终检 → 清单 + 照片 → 提交（其他工单此时都锁定）", en: "Supplier Hana (in-house inspector): accept → inspect → checklist + photos → submit (everything else is locked)", done: (s) => ["PendingQA", "Completed"].includes(insp(s)?.status ?? "") },
      { role: "ops", zh: "平台调度：验收终检报告（报告写入 Palace 物业日志，生成问题清单）", en: "Ops: QA the inspection report (saved to the Palace diary; findings created)", done: (s) => insp(s)?.status === "Completed" },
      { role: "manager", zh: "物业经理：逐项判定租客或业主承担 → 生成报价新版本和追加维修工单", en: "Manager: decide tenant or owner for each finding → new quote version and extra repair work orders", done: (s) => !!rr(s).inspection?.decided },
      { role: "ops", zh: "平台调度：给追加的维修工单派单", en: "Ops: dispatch the extra repair work orders", done: (s) => !!rr(s).inspection?.decided && rr(s).workOrders.every((w) => w.supplierId) },
      { role: "worker", zh: "服务商：清洁、草坪、维修分别接单 → 执行 → 提交（摄影仍锁定）", en: "Suppliers: cleaning, lawn and repairs accept → do → submit (photos still locked)", done: (s) => !!rr(s).inspection?.decided && rr(s).workOrders.filter((w) => w.skuId !== "PHOTO").every((w) => ["PendingQA", "Completed"].includes(w.status)) },
      { role: "ops", zh: "平台调度：质检验收（可以试一次拒收 → 返工）", en: "Ops: QA review (try one reject → rework)", done: (s) => !!rr(s).inspection?.decided && rr(s).workOrders.filter((w) => w.skuId !== "PHOTO").every((w) => w.status === "Completed") },
      { role: "worker", zh: "服务商 LensUp：摄影解锁，完成并提交", en: "Supplier LensUp: photos unlocked, complete and submit", done: (s) => ["PendingQA", "Completed"].includes(rr(s).workOrders.find((w) => w.skuId === "PHOTO")?.status ?? "") },
      { role: "ops", zh: "平台调度：验收摄影", en: "Ops: QA the photos", done: (s) => rank(s, "O-1001") >= 8 },
      { role: "finance", zh: "财务：核对成本，生成 Xero 发票草稿并结算（供应商发票推送 Palace）", en: "Finance: check costs, create the Xero draft invoice and settle (supplier bills pushed to Palace)", done: (s) => rank(s, "O-1001") >= 9 },
    ],
  },
  {
    zh: "剧本 B：租客报修（5/88 Dominion Rd）", en: "Script B: tenant repair (5/88 Dominion Rd)",
    steps: [
      { role: "tenant", zh: "租客 James：拍照报修，看到 AI 分类", en: "Tenant James: report with a photo, see the AI triage", done: (s) => !!newRepair(s) },
      { role: "ops", zh: "平台调度 › 人工报价：填人工与材料，看利润底线", en: "Ops › Manual quote: enter labour and materials, watch the margin floor", done: (s) => rank(s, newRepair(s)) >= 1 },
      { role: "manager", zh: "物业经理：在授权额度内直接批准", en: "Manager: approve directly within the authority limit", done: (s) => rank(s, newRepair(s)) >= 3 },
      { role: "ops", zh: "平台调度：派单（Kiwi Plumbing 持证、Ravi 自营更便宜）", en: "Ops: dispatch (Kiwi Plumbing is licensed; Ravi is in-house and cheaper)", done: (s) => rank(s, newRepair(s)) >= 4 },
      { role: "tenant", zh: "租客：确认上门时间可以进入", en: "Tenant: confirm access for the visit", done: (s) => !!s.orders.find((o) => o.id === newRepair(s))?.workOrders[0]?.accessConfirmed },
      { role: "worker", zh: "服务商：接单、执行、提交", en: "Supplier: accept, do the job, submit", done: (s) => rank(s, newRepair(s)) >= 7 },
      { role: "ops", zh: "平台调度：验收", en: "Ops: QA", done: (s) => rank(s, newRepair(s)) >= 8 },
      { role: "finance", zh: "财务：结算", en: "Finance: settle", done: (s) => rank(s, newRepair(s)) >= 9 },
    ],
  },
];

export default function PrototypeRoles() {
  const [params] = useSearchParams();
  const raw = params.get("lang");
  const lang: Lang = raw === "zh" || raw === "en" ? raw : "bi";
  return (
    <LangProvider value={lang}>
      <StoreProvider>
        <Body lang={lang} />
      </StoreProvider>
    </LangProvider>
  );
}

function Body({ lang }: { lang: Lang }) {
  const [params, setParams] = useSearchParams();
  const { s } = useT();
  const role = params.get("role") ?? "overview";
  const [panel, setPanel] = useState<null | "guide" | "state" | "log">(null);
  const setParam = (k: string, v: string) => setParams((p) => { p.set(k, v); return p; }, { replace: true });
  const go = (k: string) => { setParam("role", k); window.scrollTo(0, 0); };

  return (
    <>
      {role === "overview" && <Overview go={go} />}
      {role === "tenant" && <Tenant />}
      {role === "manager" && <Manager />}
      {role === "landlord" && <Landlord />}
      {role === "ops" && <Ops />}
      {role === "worker" && <Worker />}
      {role === "finance" && <Finance />}
      {panel && <Panel kind={panel} close={() => setPanel(null)} go={go} setKind={setPanel} role={role} />}
      <PrototypeSwitcher
        options={ROLES.map((r) => ({ key: r.key, label: lang === "zh" ? r.zh : lang === "en" ? r.en : `${r.zh} ${r.en}` }))}
        current={role}
        onChange={go}
        extra={
          <>
            <div className="ml-1 flex rounded-full bg-white/10 p-0.5" title={s("界面语言", "Interface language")}>
              {LANGS.map((l) => (
                <button key={l.key} onClick={() => setParam("lang", l.key)} className={`rounded-full px-2.5 py-1 text-xs ${lang === l.key ? "bg-white font-semibold text-black" : "text-white/70 hover:bg-white/15"}`}>{l.label}</button>
              ))}
            </div>
            <button onClick={() => setPanel(panel ? null : "guide")} className="ml-1 whitespace-nowrap rounded-full bg-teal-500 px-3 py-1.5 font-semibold text-black hover:bg-teal-400">{lang === "en" ? "Demo script" : lang === "zh" ? "演示剧本" : "演示剧本 Demo"}</button>
          </>
        }
      />
    </>
  );
}

function Panel({ kind, close, go, setKind, role }: { kind: "guide" | "state" | "log"; close: () => void; go: (k: string) => void; setKind: (k: "guide" | "state" | "log") => void; role: string }) {
  const { state, dispatch } = useStore();
  const { t, tx } = useT();
  const TABS: ["guide" | "state" | "log", string, string][] = [["guide", "剧本", "Script"], ["state", "订单状态", "Order state"], ["log", "审计日志", "Audit log"]];
  return (
    <div className="fixed bottom-20 right-4 z-50 flex max-h-[70vh] w-[460px] flex-col overflow-hidden rounded-xl bg-zinc-950 text-sm text-zinc-100 shadow-2xl ring-1 ring-white/10">
      <div className="flex items-center gap-1 border-b border-white/10 p-2">
        {TABS.map(([k, zh, en]) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded px-2.5 py-1 ${kind === k ? "bg-white text-black" : "text-zinc-400 hover:bg-white/10"}`}>{t(zh, en)}</button>
        ))}
        <button onClick={() => dispatch({ type: "RESET" })} className="ml-auto rounded px-2 py-1 text-xs text-rose-300 hover:bg-white/10">{t("重置数据", "Reset")}</button>
        <button onClick={close} className="rounded px-2 py-1 text-zinc-400 hover:bg-white/10">✕</button>
      </div>
      <div className="overflow-y-auto p-3">
        {kind === "guide" && STORIES.map((st) => {
          const next = st.steps.findIndex((x) => !x.done(state));
          return (
            <div key={st.zh} className="mb-4">
              <div className="mb-2 font-semibold">{t(st.zh, st.en)}</div>
              <ol className="space-y-1.5">
                {st.steps.map((x, i) => {
                  const done = x.done(state);
                  return (
                    <li key={i} className={`flex items-start gap-2 rounded p-1.5 ${i === next ? "bg-teal-500/15 ring-1 ring-teal-500/40" : ""}`}>
                      <span className={done ? "text-teal-400" : "text-zinc-600"}>{done ? "✓" : i + 1}</span>
                      <span className={`flex-1 ${done ? "text-zinc-500 line-through" : ""}`}>{t(x.zh, x.en)}</span>
                      {i === next && x.role !== role && <button onClick={() => go(x.role)} className="shrink-0 rounded bg-teal-500 px-2 py-0.5 text-xs font-semibold text-black">{t("前往", "Go")}</button>}
                    </li>
                  );
                })}
              </ol>
            </div>
          );
        })}
        {kind === "state" && (
          <div className="space-y-2">
            {state.orders.map((o) => (
              <div key={o.id} className="rounded bg-white/5 p-2">
                <div className="flex items-center justify-between gap-2"><span>{o.id} · {tx(o.title)}</span><PhaseBadge phase={orderPhase(o)} /></div>
                <div className="mt-1 flex flex-wrap gap-1">{o.workOrders.map((w) => <span key={w.id} className="text-xs">{w.id.split("-").pop()}:{w.skuId} <WOBadge status={w.status} /></span>)}</div>
              </div>
            ))}
          </div>
        )}
        {kind === "log" && (
          <ul className="space-y-1.5 font-mono text-xs">
            {state.log.map((l, i) => <li key={i}><span className="text-zinc-500">{l.t}</span> <span className="text-teal-300">{tx(l.actor)}</span> {l.orderId && <span className="text-zinc-400">[{l.orderId}]</span>} {tx(l.text)}</li>)}
          </ul>
        )}
      </div>
    </div>
  );
}
