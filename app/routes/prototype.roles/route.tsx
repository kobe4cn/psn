// PROTOTYPE — throwaway. 按角色切换的可点击原型：/prototype/roles?role=<key>&lang=zh|en|bi
// 问题：这个平台对每个角色长什么样、提供什么价值？所有角色共享一份内存状态，一笔订单可以跨角色走完。
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { Admin } from "./admin";
import { Finance } from "./finance";
import { LangProvider, useT, type Lang } from "./i18n";
import { Landlord } from "./landlord";
import { Manager } from "./manager";
import { Ops } from "./ops";
import { Overview } from "./overview";
import { StoreProvider, orderPhase, useStore, PHASE_RANK, type State } from "./store";
import { Tenant } from "./tenant";
import { Icon, type IconName } from "./icons";
import { PhaseBadge, WOBadge } from "./ui";
import { Worker } from "./worker";

export function meta() {
  return [{ title: "PSN 角色原型 · Role prototype" }];
}

const ROLES: { key: string; zh: string; en: string; icon: IconName }[] = [
  { key: "overview", zh: "总览", en: "Overview", icon: "grid" },
  { key: "tenant", zh: "租客", en: "Renter", icon: "home" },
  { key: "manager", zh: "物业经理", en: "Manager", icon: "clipboard" },
  { key: "landlord", zh: "业主", en: "Landlord", icon: "key" },
  { key: "ops", zh: "平台调度", en: "Ops", icon: "route" },
  { key: "worker", zh: "服务商", en: "Supplier", icon: "wrench" },
  { key: "finance", zh: "财务", en: "Finance", icon: "chart" },
  { key: "admin", zh: "平台后台", en: "Admin", icon: "settings" },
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
      { role: "manager", zh: "物业经理：在收件箱确认钥匙已收回、租客已搬离", en: "Manager: confirm in the inbox that keys are back and the renter has left", done: (s) => !!rr(s).inspection?.keysReturned },
      { role: "ops", zh: "平台调度：给 5 个工单派单（终检给自营检查员；FixIt 因保险过期被排除）", en: "Ops: dispatch the 5 work orders (inspection to the in-house inspector; FixIt is excluded for expired insurance)", done: (s) => base(s).length > 0 && base(s).every((w) => w.supplierId) },
      { role: "worker", zh: "服务商 Hana（自营检查员）：接单 → 终检 → 清单 + 照片 → 提交（其他工单此时都锁定）", en: "Supplier Hana (in-house inspector): accept → inspect → checklist + photos → submit (everything else is locked)", done: (s) => ["PendingQA", "Completed"].includes(insp(s)?.status ?? "") },
      { role: "ops", zh: "平台调度：验收终检报告（报告写入 Palace 物业日志，生成问题清单）", en: "Ops: QA the inspection report (saved to the Palace diary; findings created)", done: (s) => insp(s)?.status === "Completed" },
      { role: "manager", zh: "物业经理：逐项判定租客或业主承担 → 生成报价新版本和追加维修工单", en: "Manager: decide renter or owner for each finding → new quote version and extra repair work orders", done: (s) => !!rr(s).inspection?.decided },
      { role: "ops", zh: "平台调度：给追加的维修工单派单", en: "Ops: dispatch the extra repair work orders", done: (s) => !!rr(s).inspection?.decided && rr(s).workOrders.every((w) => w.supplierId) },
      { role: "worker", zh: "服务商：清洁、草坪、维修分别接单 → 执行 → 提交（摄影仍锁定）", en: "Suppliers: cleaning, lawn and repairs accept → do → submit (photos still locked)", done: (s) => !!rr(s).inspection?.decided && rr(s).workOrders.filter((w) => w.skuId !== "PHOTO").every((w) => ["PendingQA", "Completed"].includes(w.status)) },
      { role: "ops", zh: "平台调度：质检验收（可以试一次拒收 → 返工）", en: "Ops: QA review (try one reject → rework)", done: (s) => !!rr(s).inspection?.decided && rr(s).workOrders.filter((w) => w.skuId !== "PHOTO").every((w) => w.status === "Completed") },
      { role: "worker", zh: "服务商 LensUp：摄影解锁，完成并提交", en: "Supplier LensUp: photos unlocked, complete and submit", done: (s) => ["PendingQA", "Completed"].includes(rr(s).workOrders.find((w) => w.skuId === "PHOTO")?.status ?? "") },
      { role: "ops", zh: "平台调度：验收摄影", en: "Ops: QA the photos", done: (s) => rank(s, "O-1001") >= 8 },
      { role: "finance", zh: "财务：核对成本，生成 Xero 发票草稿并结算（供应商发票推送 Palace）", en: "Finance: check costs, create the Xero draft invoice and settle (supplier bills pushed to Palace)", done: (s) => rank(s, "O-1001") >= 9 },
    ],
  },
  {
    zh: "剧本 B：租客报修（5/88 Dominion Rd）", en: "Script B: renter repair (5/88 Dominion Rd)",
    steps: [
      { role: "tenant", zh: "租客 James：拍照报修，看到 AI 分类", en: "Renter James: report with a photo, see the AI triage", done: (s) => !!newRepair(s) },
      { role: "ops", zh: "平台调度 › 人工报价：填人工与材料，看利润底线", en: "Ops › Manual quote: enter labour and materials, watch the margin floor", done: (s) => rank(s, newRepair(s)) >= 1 },
      { role: "manager", zh: "物业经理：在授权额度内直接批准", en: "Manager: approve directly within the authority limit", done: (s) => rank(s, newRepair(s)) >= 3 },
      { role: "ops", zh: "平台调度：派单（Kiwi Plumbing 持证、Ravi 自营更便宜）", en: "Ops: dispatch (Kiwi Plumbing is licensed; Ravi is in-house and cheaper)", done: (s) => rank(s, newRepair(s)) >= 4 },
      { role: "tenant", zh: "租客：确认上门时间可以进入", en: "Renter: confirm access for the visit", done: (s) => !!s.orders.find((o) => o.id === newRepair(s))?.workOrders[0]?.accessConfirmed },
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
  const { state } = useStore();
  const { s } = useT();
  const role = params.get("role") ?? "overview";
  const [panel, setPanel] = useState<null | "guide" | "state" | "log">(null);
  const setParam = (k: string, v: string) => setParams((p) => { p.set(k, v); return p; }, { replace: true });
  const go = (k: string) => { setParam("role", k); window.scrollTo(0, 0); };
  const idx = Math.max(0, ROLES.findIndex((r) => r.key === role));

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "ArrowLeft") go(ROLES[(idx + ROLES.length - 1) % ROLES.length].key);
      if (e.key === "ArrowRight") go(ROLES[(idx + 1) % ROLES.length].key);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });

  const nextStep = STORIES.flatMap((st) => st.steps).find((x) => !x.done(state));

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 antialiased" style={{ colorScheme: "light" }}>
      <header className="sticky top-0 z-40 flex h-14 items-center gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur">
        <button onClick={() => go("overview")} className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white"><Icon name="logo" className="h-[18px] w-[18px]" /></span>
          <span className="text-left leading-tight">
            <span className="block text-sm font-semibold text-slate-900">PSN</span>
            <span className="block text-[11px] text-slate-500">Property Service Network</span>
          </span>
        </button>
        <span className="h-6 w-px bg-slate-200" />
        <nav className="flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto" aria-label={s("角色", "Roles")}>
          {ROLES.map((r) => {
            const on = r.key === role;
            return (
              <button key={r.key} onClick={() => go(r.key)} aria-current={on ? "page" : undefined}
                className={`relative flex h-14 shrink-0 items-center gap-1.5 px-3 text-sm transition-colors ${on ? "font-medium text-brand-700" : "text-slate-500 hover:text-slate-900"}`}>
                <Icon name={r.icon} className={`h-4 w-4 ${on ? "text-brand-600" : "text-slate-400"}`} />
                {lang === "en" ? r.en : r.zh}
                {lang === "bi" && <span className="text-xs opacity-60">{r.en}</span>}
                {on && <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-brand-600" />}
              </button>
            );
          })}
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden items-center gap-1 rounded-md bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-600/20 xl:inline-flex">
            {s("原型 · 模拟数据", "Prototype · mock data")}
          </span>
          <div className="flex items-center rounded-md bg-slate-100 p-0.5" title={s("界面语言", "Interface language")}>
            <Icon name="globe" className="mx-1.5 h-3.5 w-3.5 text-slate-400" />
            {LANGS.map((l) => (
              <button key={l.key} onClick={() => setParam("lang", l.key)} className={`rounded px-2 py-1 text-xs ${lang === l.key ? "bg-white font-semibold text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>{l.label}</button>
            ))}
          </div>
          <button onClick={() => setPanel(panel ? null : "guide")}
            className={`inline-flex h-8 items-center gap-1.5 rounded-md px-3 text-sm font-medium transition-colors ${panel ? "bg-brand-700 text-white" : "bg-brand-600 text-white hover:bg-brand-700"}`}>
            <Icon name="listChecks" className="h-4 w-4" />
            {lang === "en" ? "Demo script" : "演示剧本"}
          </button>
        </div>
      </header>

      {role === "overview" && <Overview go={go} />}
      {role === "tenant" && <Tenant />}
      {role === "manager" && <Manager />}
      {role === "landlord" && <Landlord />}
      {role === "ops" && <Ops />}
      {role === "worker" && <Worker />}
      {role === "finance" && <Finance />}
      {role === "admin" && <Admin />}

      {panel ? <Panel kind={panel} close={() => setPanel(null)} go={go} setKind={setPanel} role={role} />
        : nextStep && (
          <button onClick={() => setPanel("guide")} className="fixed bottom-5 right-5 z-30 flex max-w-sm items-center gap-3 rounded-xl border border-slate-200 bg-white py-2.5 pl-3 pr-4 text-left text-sm shadow-lg hover:border-brand-300">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600"><Icon name="arrowRight" className="h-4 w-4" /></span>
            <span className="min-w-0">
              <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-400">{s("下一步", "Next step")}</span>
              <span className="line-clamp-2 text-slate-700">{lang === "en" ? nextStep.en : nextStep.zh}</span>
            </span>
          </button>
        )}
    </div>
  );
}

function Panel({ kind, close, go, setKind, role }: { kind: "guide" | "state" | "log"; close: () => void; go: (k: string) => void; setKind: (k: "guide" | "state" | "log") => void; role: string }) {
  const { state, dispatch } = useStore();
  const { t, tx } = useT();
  const TABS: ["guide" | "state" | "log", string, string][] = [["guide", "剧本", "Script"], ["state", "订单状态", "Order state"], ["log", "审计日志", "Audit log"]];
  return (
    <aside className="fixed bottom-0 right-0 top-14 z-30 flex w-[440px] flex-col border-l border-slate-200 bg-white text-sm shadow-xl">
      <div className="flex items-center gap-1 border-b border-slate-200 px-3 py-2">
        {TABS.map(([k, zh, en]) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-md px-2.5 py-1.5 text-sm ${kind === k ? "bg-slate-100 font-medium text-slate-900" : "text-slate-500 hover:text-slate-900"}`}>{t(zh, en)}</button>
        ))}
        <button onClick={() => dispatch({ type: "RESET" })} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-xs text-rose-600 hover:bg-rose-50"><Icon name="reset" className="h-3.5 w-3.5" />{t("重置数据", "Reset")}</button>
        <button onClick={close} aria-label="Close" className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><Icon name="x" className="h-4 w-4" /></button>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {kind === "guide" && STORIES.map((st) => {
          const next = st.steps.findIndex((x) => !x.done(state));
          const doneN = st.steps.filter((x) => x.done(state)).length;
          return (
            <div key={st.zh} className="mb-6">
              <div className="mb-1 font-semibold text-slate-900">{t(st.zh, st.en)}</div>
              <div className="mb-3 flex items-center gap-2 text-xs text-slate-500">
                <div className="h-1.5 flex-1 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-brand-600 transition-all" style={{ width: `${(doneN / st.steps.length) * 100}%` }} /></div>
                <span className="tabular-nums">{doneN}/{st.steps.length}</span>
              </div>
              <ol className="space-y-1">
                {st.steps.map((x, i) => {
                  const done = x.done(state);
                  const cur = i === next;
                  return (
                    <li key={i} className={`flex items-start gap-2.5 rounded-lg p-2 ${cur ? "bg-brand-50 ring-1 ring-inset ring-brand-200" : ""}`}>
                      <span className={`mt-px flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${done ? "bg-emerald-500 text-white" : cur ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-500"}`}>
                        {done ? <Icon name="check" className="h-3 w-3" strokeWidth={3} /> : i + 1}
                      </span>
                      <span className={`flex-1 ${done ? "text-slate-400" : "text-slate-700"}`}>{t(x.zh, x.en)}</span>
                      {cur && x.role !== role && <button onClick={() => go(x.role)} className="inline-flex shrink-0 items-center gap-0.5 rounded-md bg-brand-600 px-2 py-1 text-xs font-medium text-white hover:bg-brand-700">{t("前往", "Go")}<Icon name="chevronRight" className="h-3 w-3" /></button>}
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
              <div key={o.id} className="rounded-lg border border-slate-200 p-3">
                <div className="flex items-center justify-between gap-2"><span className="text-slate-700"><span className="font-mono text-xs text-slate-400">{o.id}</span> {tx(o.title)}</span><PhaseBadge phase={orderPhase(o)} /></div>
                <div className="mt-2 flex flex-wrap gap-1.5">{o.workOrders.map((w) => <span key={w.id} className="inline-flex items-center gap-1 text-xs text-slate-500"><span className="font-mono">{w.skuId}</span><WOBadge status={w.status} /></span>)}</div>
              </div>
            ))}
          </div>
        )}
        {kind === "log" && (
          <ul className="divide-y divide-slate-100 text-xs">
            {state.log.map((l, i) => (
              <li key={i} className="py-2">
                <div className="flex items-center gap-2 text-slate-400"><span className="font-mono">{l.t}</span><span className="font-medium text-brand-700">{tx(l.actor)}</span>{l.orderId && <span className="font-mono">{l.orderId}</span>}</div>
                <div className="mt-0.5 text-slate-700">{tx(l.text)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}
