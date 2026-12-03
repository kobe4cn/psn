// PROTOTYPE — throwaway. 共享设计系统：状态徽章、按钮、卡片、页头、侧栏、表格样式、手机外壳。
import { useState, type ReactNode } from "react";
import { useT } from "./i18n";
import { Icon, type IconName } from "./icons";
import { SKUS, type Phase, type Quote, type WOStatus } from "./store";

export const nzd = (n: number) =>
  "$" + n.toLocaleString("en-NZ", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

/* ---------- 徽章 ---------- */
export type Tone = "neutral" | "brand" | "green" | "amber" | "red" | "violet" | "cyan" | "orange" | "sky" | "solidRed" | "solidGreen";
const TONE: Record<Tone, string> = {
  neutral: "bg-slate-50 text-slate-700 ring-slate-500/20",
  brand: "bg-brand-50 text-brand-700 ring-brand-600/20",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-800 ring-amber-600/25",
  red: "bg-rose-50 text-rose-700 ring-rose-600/20",
  violet: "bg-violet-50 text-violet-700 ring-violet-600/20",
  cyan: "bg-cyan-50 text-cyan-800 ring-cyan-600/20",
  orange: "bg-orange-50 text-orange-800 ring-orange-600/20",
  sky: "bg-sky-50 text-sky-700 ring-sky-600/20",
  solidRed: "bg-rose-600 text-white ring-rose-600",
  solidGreen: "bg-emerald-600 text-white ring-emerald-600",
};
const DOT: Partial<Record<Tone, string>> = {
  neutral: "bg-slate-400", brand: "bg-brand-500", green: "bg-emerald-500", amber: "bg-amber-500", red: "bg-rose-500",
  violet: "bg-violet-500", cyan: "bg-cyan-500", orange: "bg-orange-500", sky: "bg-sky-500",
};

export function Badge({ children, tone = "neutral", dot, className = "" }: { children: ReactNode; tone?: Tone; dot?: boolean; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${TONE[tone]} ${className}`}>
      {dot && DOT[tone] && <span className={`h-1.5 w-1.5 rounded-full ${DOT[tone]}`} />}
      {children}
    </span>
  );
}

export const PHASE_META: Record<Phase, { label: string; en: string; tone: Tone }> = {
  Demand: { label: "需求", en: "Demand", tone: "neutral" },
  Quoted: { label: "已报价", en: "Quoted", tone: "sky" },
  PendingApproval: { label: "待业主审批", en: "Awaiting landlord", tone: "amber" },
  Rejected: { label: "已拒绝", en: "Rejected", tone: "red" },
  Approved: { label: "待派单", en: "To dispatch", tone: "brand" },
  Assigned: { label: "待接单", en: "Awaiting accept", tone: "violet" },
  Scheduled: { label: "已预约", en: "Scheduled", tone: "cyan" },
  InProgress: { label: "执行中", en: "In progress", tone: "brand" },
  Rework: { label: "返工中", en: "Rework", tone: "orange" },
  PendingQA: { label: "待验收", en: "Pending QA", tone: "violet" },
  Completed: { label: "已完成·待结算", en: "Done · to settle", tone: "green" },
  Settled: { label: "已结算", en: "Settled", tone: "solidGreen" },
};

export const WO_META: Record<WOStatus, { label: string; en: string; tone: Tone }> = {
  Unassigned: { label: "待派单", en: "Unassigned", tone: "neutral" },
  Assigned: { label: "待接单", en: "Awaiting accept", tone: "violet" },
  Scheduled: { label: "已预约", en: "Scheduled", tone: "cyan" },
  InProgress: { label: "执行中", en: "In progress", tone: "brand" },
  Rework: { label: "返工", en: "Rework", tone: "orange" },
  PendingQA: { label: "待验收", en: "Pending QA", tone: "violet" },
  Completed: { label: "已完成", en: "Completed", tone: "green" },
};

export function PhaseBadge({ phase }: { phase: Phase }) {
  const { t } = useT();
  const m = PHASE_META[phase];
  return <Badge tone={m.tone} dot>{t(m.label, m.en)}</Badge>;
}

export function WOBadge({ status }: { status: WOStatus }) {
  const { t } = useT();
  const m = WO_META[status];
  return <Badge tone={m.tone} dot>{t(m.label, m.en)}</Badge>;
}

export function SourceBadge({ source }: { source: string }) {
  const { tx } = useT();
  const tone: Tone = source.startsWith("Palace") ? "brand" : source === "租客报修" ? "orange" : source === "巡检异常" ? "amber" : "neutral";
  return <Badge tone={tone}>{tx(source)}</Badge>;
}

export function SupplierTypeBadge({ selfOp }: { selfOp: boolean }) {
  const { t } = useT();
  return selfOp ? <Badge tone="brand">{t("自营", "In-house")}</Badge> : <Badge>{t("第三方", "Third-party")}</Badge>;
}

/* ---------- AI 建议卡 ---------- */
export function AiCard({ agent, level, children, actions }: { agent: string; level: string; children: ReactNode; actions?: ReactNode }) {
  const { t } = useT();
  return (
    <div className="rounded-lg border border-violet-200 bg-gradient-to-b from-violet-50 to-white p-3 text-sm text-slate-700">
      <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs">
        <span className="inline-flex items-center gap-1 font-semibold text-violet-700"><Icon name="sparkles" className="h-3.5 w-3.5" />{agent}</span>
        <Badge tone="violet">{level}</Badge>
        <span className="text-slate-500">{t("建议仅供参考 · 需人工确认", "Suggestion only · needs human confirmation")}</span>
      </div>
      <div>{children}</div>
      {actions && <div className="mt-2.5 flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

/* ---------- 按钮 ---------- */
export function Btn({ children, onClick, kind = "primary", disabled, small, icon, full }: {
  children: ReactNode; onClick?: () => void; kind?: "primary" | "ghost" | "danger" | "ok" | "subtle"; disabled?: boolean; small?: boolean; icon?: IconName; full?: boolean;
}) {
  const k = {
    primary: "bg-brand-600 text-white shadow-sm hover:bg-brand-700",
    ok: "bg-emerald-600 text-white shadow-sm hover:bg-emerald-700",
    danger: "bg-white text-rose-700 ring-1 ring-inset ring-rose-300 hover:bg-rose-50",
    ghost: "bg-white text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 hover:bg-slate-50",
    subtle: "text-brand-700 hover:bg-brand-50",
  }[kind];
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className={`${small ? "h-8 px-2.5 text-xs" : "h-9 px-3.5 text-sm"} ${full ? "w-full" : ""} inline-flex items-center justify-center gap-1.5 rounded-md font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-40 ${k}`}
    >
      {icon && <Icon name={icon} className={small ? "h-3.5 w-3.5" : "h-4 w-4"} />}
      {children}
    </button>
  );
}

/* ---------- 布局 ---------- */
export function Card({ title, desc, actions, children, className = "", flush }: { title?: ReactNode; desc?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; flush?: boolean }) {
  return (
    <section className={`rounded-xl border border-slate-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <div>
            {title && <h3 className="text-sm font-semibold text-slate-900">{title}</h3>}
            {desc && <p className="mt-0.5 text-xs text-slate-500">{desc}</p>}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={flush ? "" : "p-4"}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, desc, actions, eyebrow }: { title: ReactNode; desc?: ReactNode; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <div className="mb-1 text-xs font-medium text-slate-500">{eyebrow}</div>}
        <h1 className="text-xl font-semibold tracking-tight text-slate-900">{title}</h1>
        {desc && <p className="mt-1 max-w-3xl text-sm text-slate-500">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export type NavItem<K extends string> = { key: K; label: ReactNode; icon: IconName; count?: number; alert?: boolean };

/** 桌面端左侧导航 + 内容区。top-14 对齐全局顶栏。 */
export function Workspace<K extends string>({ title, subtitle, items, current, onChange, footer, children }: {
  title: ReactNode; subtitle: ReactNode; items: NavItem<K>[]; current: K; onChange: (k: K) => void; footer?: ReactNode; children: ReactNode;
}) {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)]">
      <aside className="sticky top-14 flex h-[calc(100vh-3.5rem)] w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-4 py-3.5">
          <div className="text-sm font-semibold text-slate-900">{title}</div>
          <div className="mt-0.5 text-xs text-slate-500">{subtitle}</div>
        </div>
        <nav className="flex-1 space-y-0.5 p-2">
          {items.map((it) => {
            const on = it.key === current;
            return (
              <button key={it.key} onClick={() => onChange(it.key)} aria-current={on ? "page" : undefined}
                className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm transition-colors ${on ? "bg-brand-50 font-medium text-brand-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"}`}>
                <Icon name={it.icon} className={`h-4 w-4 ${on ? "text-brand-600" : "text-slate-400"}`} />
                <span className="flex-1">{it.label}</span>
                {it.count != null && it.count > 0 && (
                  <span className={`min-w-5 rounded-full px-1.5 text-center text-[11px] font-semibold tabular-nums ${it.alert ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600"}`}>{it.count}</span>
                )}
              </button>
            );
          })}
        </nav>
        {footer && <div className="border-t border-slate-100 p-3 text-xs text-slate-500">{footer}</div>}
      </aside>
      <main className="min-w-0 flex-1 px-8 py-6">{children}</main>
    </div>
  );
}

/** 手机端界面的展示台：左侧说明使用场景，右侧手机。 */
export function DeviceStage({ icon, role, context, points, controls, children }: {
  icon: IconName; role: ReactNode; context: ReactNode; points: ReactNode[]; controls?: ReactNode; children: ReactNode;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-3.5rem)] max-w-5xl flex-wrap items-start justify-center gap-12 px-6 py-10">
      <div className="w-72 pt-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-600 text-white"><Icon name={icon} className="h-5 w-5" /></div>
        <h1 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">{role}</h1>
        <p className="mt-1 text-sm text-slate-500">{context}</p>
        {controls && <div className="mt-5">{controls}</div>}
        <ul className="mt-6 space-y-2.5 border-t border-slate-200 pt-5 text-sm text-slate-600">
          {points.map((p, i) => <li key={i} className="flex gap-2"><Icon name="check" className="mt-0.5 h-4 w-4 text-brand-600" /><span>{p}</span></li>)}
        </ul>
      </div>
      {children}
    </div>
  );
}

export function PhoneFrame({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="relative h-[800px] w-[392px] shrink-0 rounded-[3rem] bg-slate-900 p-3 shadow-[0_30px_60px_-20px_rgba(15,23,42,0.45)] ring-1 ring-slate-700">
      <div className="relative h-full overflow-hidden rounded-[2.4rem] bg-slate-50">
        <div className="absolute left-1/2 top-2 z-20 h-6 w-24 -translate-x-1/2 rounded-full bg-slate-900" />
        <div className="relative z-10 flex h-11 items-center justify-between bg-white/90 px-7 pt-1 text-[12px] font-semibold text-slate-900 backdrop-blur">
          <span>9:41</span>
          <span className="sr-only">{title}</span>
          <span className="flex items-center gap-1">
            <svg viewBox="0 0 18 12" className="h-2.5 w-4" fill="currentColor" aria-hidden="true"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5" width="3" height="7" rx="1" /><rect x="10" y="2.5" width="3" height="9.5" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
            <svg viewBox="0 0 26 12" className="h-2.5 w-6" fill="none" aria-hidden="true"><rect x="0.5" y="0.5" width="22" height="11" rx="3" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="17" height="8" rx="1.5" fill="currentColor" /><rect x="24" y="4" width="1.5" height="4" rx=".75" fill="currentColor" opacity=".4" /></svg>
          </span>
        </div>
        <div className="h-[calc(100%-2.75rem)] overflow-y-auto">{children}</div>
        <div className="pointer-events-none absolute bottom-2 left-1/2 h-1 w-32 -translate-x-1/2 rounded-full bg-slate-900/80" />
      </div>
    </div>
  );
}

/** 手机端应用的顶部条 */
export function AppBar({ title, sub, back, right }: { title: ReactNode; sub?: ReactNode; back?: () => void; right?: ReactNode }) {
  return (
    <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-slate-200 bg-white px-4 py-3">
      {back && <button onClick={back} aria-label="Back" className="-ml-1 rounded-md p-1 text-slate-500 hover:bg-slate-100"><Icon name="chevronLeft" className="h-5 w-5" /></button>}
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-semibold text-slate-900">{title}</div>
        {sub && <div className="truncate text-xs text-slate-500">{sub}</div>}
      </div>
      {right}
    </div>
  );
}

/* ---------- 数据展示 ---------- */
export function Stat({ label, value, hint, tone = "text-slate-900", icon }: { label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: string; icon?: IconName }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
        <span>{label}</span>
        {icon && <Icon name={icon} className="h-4 w-4 text-slate-400" />}
      </div>
      <div className={`mt-2 text-2xl font-semibold tracking-tight tabular-nums ${tone}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}

/** 表格统一样式 */
export const TABLE = "w-full text-sm";
export const THEAD = "border-b border-slate-200 bg-slate-50/80 text-left text-xs font-medium text-slate-500";
export const TH = "px-4 py-2.5 font-medium";
export const TR = "border-b border-slate-100 last:border-0 hover:bg-slate-50/60";
export const TD = "px-4 py-2.5";

export function Empty({ text, icon = "checkCircle" }: { text: ReactNode; icon?: IconName }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500">
      <Icon name={icon} className="h-6 w-6 text-slate-300" />
      {text}
    </div>
  );
}

export function Notice({ tone = "amber", icon = "info", children }: { tone?: "amber" | "red" | "green" | "brand" | "slate"; icon?: IconName; children: ReactNode }) {
  const c = {
    amber: "bg-amber-50 text-amber-900 ring-amber-200",
    red: "bg-rose-50 text-rose-800 ring-rose-200",
    green: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    brand: "bg-brand-50 text-brand-900 ring-brand-200",
    slate: "bg-slate-50 text-slate-700 ring-slate-200",
  }[tone];
  return (
    <div className={`flex gap-2 rounded-lg p-3 text-sm ring-1 ring-inset ${c}`}>
      <Icon name={icon} className="mt-0.5 h-4 w-4 opacity-80" />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

export function Avatar({ name, className = "h-8 w-8 text-xs" }: { name: string; className?: string }) {
  const ini = name.split(/\s+/).map((x) => x[0]).slice(0, 2).join("").toUpperCase();
  return <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-slate-200 font-semibold text-slate-700 ${className}`}>{ini}</span>;
}

/* ---------- 报价单 ---------- */
export function QuoteTable({ quote, compact }: { quote: Quote; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { t, tx } = useT();
  const skus = quote.lines.map((l) => l.skuId && SKUS[l.skuId]).filter(Boolean) as (typeof SKUS)[string][];
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white text-sm text-slate-800">
      <div className="border-b border-slate-100 bg-slate-50/80 px-3 py-2 text-xs text-slate-500">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700"><Icon name="file" className="h-3.5 w-3.5 text-slate-400" />{t("报价", "Quote")} v{quote.version}</span>
          <span>{t("有效期至", "Valid until")} {quote.validUntil}</span>
        </div>
        <div className="mt-0.5">{tx(quote.createdBy)} · {quote.manual ? t("人工询价", "Manual quote") : t("标准价格版本 2026-Q4", "Standard price book 2026-Q4")}</div>
      </div>
      <table className="w-full">
        <tbody>
          {quote.lines.map((l, i) => (
            <tr key={i} className="border-b border-slate-100">
              <td className="px-3 py-2">{tx(l.label)}{l.skuId && <span className="ml-1.5 font-mono text-[11px] text-slate-400">{l.skuId}</span>}</td>
              <td className="px-3 py-2 text-right tabular-nums">{nzd(l.amount)}</td>
            </tr>
          ))}
          <tr className="text-slate-500"><td className="px-3 pt-2 pb-0.5">{t("小计（不含 GST）", "Subtotal (excl. GST)")}</td><td className="px-3 pt-2 pb-0.5 text-right tabular-nums">{nzd(quote.subtotal)}</td></tr>
          <tr className="text-slate-500"><td className="px-3 py-0.5">GST 15%</td><td className="px-3 py-0.5 text-right tabular-nums">{nzd(quote.gst)}</td></tr>
          <tr className="font-semibold text-slate-900"><td className="px-3 pt-1 pb-2.5">{t("合计（含 GST）", "Total (incl. GST)")}</td><td className="px-3 pt-1 pb-2.5 text-right tabular-nums">{nzd(quote.total)}</td></tr>
        </tbody>
      </table>
      {!compact && skus.length > 0 && (
        <div className="border-t border-slate-100 px-3 py-2 text-xs">
          <button className="inline-flex items-center gap-1 font-medium text-brand-700 hover:text-brand-800" onClick={() => setOpen(!open)}>
            <Icon name="chevronDown" className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
            {open ? t("收起包含 / 不包含项目", "Hide what's included / excluded") : t("查看包含 / 不包含项目", "Show what's included / excluded")}
          </button>
          {open && (
            <div className="mt-2 grid gap-2">
              {skus.map((s) => (
                <div key={s.id} className="rounded-md bg-slate-50 p-2.5">
                  <div className="mb-1 font-medium text-slate-800">{tx(s.name)}</div>
                  <ul className="space-y-0.5 text-slate-600">{s.includes.map((x) => <li key={x} className="flex gap-1.5"><Icon name="check" className="mt-0.5 h-3 w-3 text-emerald-600" />{tx(x)}</li>)}</ul>
                  <ul className="mt-1 space-y-0.5 text-slate-500">{s.excludes.map((x) => <li key={x} className="flex gap-1.5"><Icon name="x" className="mt-0.5 h-3 w-3 text-rose-500" />{tx(x)}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------- 照片占位 ---------- */
export function PhotoTiles({ before, after, size = "h-14 w-14" }: { before: number; after: number; size?: string }) {
  const { t, lang } = useT();
  const tiles = [...Array.from({ length: before }, (_, i) => ({ after: false, i })), ...Array.from({ length: after }, (_, i) => ({ after: true, i }))];
  if (!tiles.length) return <div className="text-xs text-slate-400">{t("暂无照片", "No photos yet")}</div>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tiles.map((tile, j) => (
        <div key={j} className={`${size} relative flex items-center justify-center overflow-hidden rounded-md bg-slate-200 text-slate-400`}>
          <Icon name="camera" className="h-4 w-4" />
          <span className={`absolute bottom-0 left-0 right-0 py-px text-center text-[9px] font-semibold text-white ${tile.after ? "bg-emerald-600/90" : "bg-slate-600/80"}`}>
            {lang === "en" ? (tile.after ? "After" : "Before") : tile.after ? "后" : "前"} {tile.i + 1}
          </span>
        </div>
      ))}
    </div>
  );
}

/** 手机 / 桌面 切换 */
export function DeviceToggle({ value, onChange }: { value: "mobile" | "desktop"; onChange: (v: "mobile" | "desktop") => void }) {
  const { t } = useT();
  const opts: ["mobile" | "desktop", IconName, ReactNode][] = [["mobile", "phone", t("手机版", "Mobile")], ["desktop", "monitor", t("桌面版", "Desktop")]];
  return (
    <div className="inline-flex rounded-md bg-slate-100 p-0.5 text-xs">
      {opts.map(([k, ic, label]) => (
        <button key={k} onClick={() => onChange(k)} className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 ${value === k ? "bg-white font-semibold text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-900"}`}>
          <Icon name={ic} className="h-3.5 w-3.5" />{label}
        </button>
      ))}
    </div>
  );
}

/** 手机应用骨架：顶部条 + 内容 + 底部标签栏 */
export function MobileApp<K extends string>({ bar, tabs, current, onChange, children }: {
  bar: ReactNode; tabs?: { key: K; label: ReactNode; icon: IconName; count?: number }[]; current?: K; onChange?: (k: K) => void; children: ReactNode;
}) {
  return (
    <div className="flex min-h-full flex-col">
      {bar}
      <div className="flex-1 pb-6">{children}</div>
      {tabs && (
        <nav className="sticky bottom-0 z-10 grid border-t border-slate-200 bg-white/95 pb-4 pt-1.5 backdrop-blur" style={{ gridTemplateColumns: `repeat(${tabs.length}, 1fr)` }}>
          {tabs.map((tb) => {
            const on = tb.key === current;
            return (
              <button key={tb.key} onClick={() => onChange?.(tb.key)} className={`relative flex flex-col items-center gap-0.5 py-1 text-[11px] ${on ? "font-semibold text-brand-600" : "text-slate-500"}`}>
                <Icon name={tb.icon} className="h-5 w-5" />
                {tb.label}
                {!!tb.count && <span className="absolute right-[calc(50%-1.4rem)] top-0 min-w-4 rounded-full bg-rose-500 px-1 text-[10px] font-semibold leading-4 text-white">{tb.count}</span>}
              </button>
            );
          })}
        </nav>
      )}
    </div>
  );
}
