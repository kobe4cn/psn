// PROTOTYPE — throwaway. Small shared display primitives (no shared layouts on purpose).
import { useState, type ReactNode } from "react";
import { useT } from "./i18n";
import { SKUS, type Phase, type Quote, type WOStatus } from "./store";

export const nzd = (n: number) =>
  "$" + n.toLocaleString("en-NZ", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 });

export const PHASE_META: Record<Phase, { label: string; en: string; cls: string }> = {
  Demand: { label: "需求", en: "Demand", cls: "bg-slate-100 text-slate-700" },
  Quoted: { label: "已报价", en: "Quoted", cls: "bg-sky-100 text-sky-700" },
  PendingApproval: { label: "待业主审批", en: "Awaiting landlord", cls: "bg-amber-100 text-amber-800" },
  Rejected: { label: "已拒绝", en: "Rejected", cls: "bg-rose-100 text-rose-700" },
  Approved: { label: "待派单", en: "To dispatch", cls: "bg-indigo-100 text-indigo-700" },
  Assigned: { label: "待接单", en: "Awaiting accept", cls: "bg-violet-100 text-violet-700" },
  Scheduled: { label: "已预约", en: "Scheduled", cls: "bg-cyan-100 text-cyan-800" },
  InProgress: { label: "执行中", en: "In progress", cls: "bg-blue-100 text-blue-700" },
  Rework: { label: "返工中", en: "Rework", cls: "bg-orange-100 text-orange-800" },
  PendingQA: { label: "待验收", en: "Pending QA", cls: "bg-fuchsia-100 text-fuchsia-700" },
  Completed: { label: "已完成·待结算", en: "Done · to settle", cls: "bg-emerald-100 text-emerald-700" },
  Settled: { label: "已结算", en: "Settled", cls: "bg-emerald-600 text-white" },
};

export const WO_META: Record<WOStatus, { label: string; en: string; cls: string }> = {
  Unassigned: { label: "待派单", en: "Unassigned", cls: "bg-indigo-100 text-indigo-700" },
  Assigned: { label: "待接单", en: "Awaiting accept", cls: "bg-violet-100 text-violet-700" },
  Scheduled: { label: "已预约", en: "Scheduled", cls: "bg-cyan-100 text-cyan-800" },
  InProgress: { label: "执行中", en: "In progress", cls: "bg-blue-100 text-blue-700" },
  Rework: { label: "返工", en: "Rework", cls: "bg-orange-100 text-orange-800" },
  PendingQA: { label: "待验收", en: "Pending QA", cls: "bg-fuchsia-100 text-fuchsia-700" },
  Completed: { label: "已完成", en: "Completed", cls: "bg-emerald-100 text-emerald-700" },
};

export function Badge({ children, cls = "bg-slate-100 text-slate-700" }: { children: ReactNode; cls?: string }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${cls}`}>{children}</span>;
}

export function PhaseBadge({ phase }: { phase: Phase }) {
  const { t } = useT();
  return <Badge cls={PHASE_META[phase].cls}>{t(PHASE_META[phase].label, PHASE_META[phase].en)}</Badge>;
}

export function WOBadge({ status }: { status: WOStatus }) {
  const { t } = useT();
  return <Badge cls={WO_META[status].cls}>{t(WO_META[status].label, WO_META[status].en)}</Badge>;
}

export function SourceBadge({ source }: { source: string }) {
  const { tx } = useT();
  const cls = source.startsWith("Palace") ? "bg-teal-100 text-teal-800" : source === "租客报修" ? "bg-pink-100 text-pink-700" : source === "巡检异常" ? "bg-yellow-100 text-yellow-800" : "bg-slate-100 text-slate-600";
  return <Badge cls={cls}>{tx(source)}</Badge>;
}

export function AiCard({ agent, level, children, actions }: { agent: string; level: string; children: ReactNode; actions?: ReactNode }) {
  const { t } = useT();
  return (
    <div className="rounded-lg border border-violet-200 bg-violet-50/70 p-3 text-sm text-slate-800">
      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-violet-700">
        <span>✦ {agent}</span>
        <Badge cls="bg-violet-200 text-violet-800">{level}</Badge>
        <span className="font-normal text-violet-500">{t("建议仅供参考 · 需人工确认", "Suggestion only · needs human confirmation")}</span>
      </div>
      <div>{children}</div>
      {actions && <div className="mt-2 flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Btn({ children, onClick, kind = "primary", disabled, small }: { children: ReactNode; onClick?: () => void; kind?: "primary" | "ghost" | "danger" | "ok"; disabled?: boolean; small?: boolean }) {
  const k = {
    primary: "bg-slate-900 text-white hover:bg-slate-700",
    ok: "bg-emerald-600 text-white hover:bg-emerald-500",
    danger: "bg-white text-rose-700 ring-1 ring-rose-300 hover:bg-rose-50",
    ghost: "bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50",
  }[kind];
  return (
    <button disabled={disabled} onClick={onClick} className={`${small ? "px-2.5 py-1 text-xs" : "px-3.5 py-2 text-sm"} rounded-md font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${k}`}>
      {children}
    </button>
  );
}

export function QuoteTable({ quote, compact }: { quote: Quote; compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const { t, tx } = useT();
  const skus = quote.lines.map((l) => l.skuId && SKUS[l.skuId]).filter(Boolean) as (typeof SKUS)[string][];
  return (
    <div className="rounded-lg border border-slate-200 bg-white text-sm text-slate-800">
      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2 text-xs text-slate-500">
        <span>{t("报价", "Quote")} v{quote.version} · {tx(quote.createdBy)} · {quote.manual ? t("人工询价", "Manual quote") : t("标准价格版本 2026-Q4", "Standard price book 2026-Q4")}</span>
        <span>{t("有效期至", "Valid until")} {quote.validUntil}</span>
      </div>
      <table className="w-full">
        <tbody>
          {quote.lines.map((l, i) => (
            <tr key={i} className="border-b border-slate-50">
              <td className="px-3 py-1.5">{tx(l.label)}{l.skuId && <span className="ml-1 text-xs text-slate-400">{l.skuId}</span>}</td>
              <td className="px-3 py-1.5 text-right tabular-nums">{nzd(l.amount)}</td>
            </tr>
          ))}
          <tr className="text-slate-500"><td className="px-3 py-1">{t("小计（不含 GST）", "Subtotal (excl. GST)")}</td><td className="px-3 py-1 text-right tabular-nums">{nzd(quote.subtotal)}</td></tr>
          <tr className="text-slate-500"><td className="px-3 py-1">GST 15%</td><td className="px-3 py-1 text-right tabular-nums">{nzd(quote.gst)}</td></tr>
          <tr className="font-semibold"><td className="px-3 py-1.5">{t("合计（含 GST）", "Total (incl. GST)")}</td><td className="px-3 py-1.5 text-right tabular-nums">{nzd(quote.total)}</td></tr>
        </tbody>
      </table>
      {!compact && skus.length > 0 && (
        <div className="border-t border-slate-100 px-3 py-2 text-xs">
          <button className="text-sky-700 underline" onClick={() => setOpen(!open)}>{open ? t("收起包含 / 不包含项目", "Hide what's included / excluded") : t("查看包含 / 不包含项目", "Show what's included / excluded")}</button>
          {open && (
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {skus.map((s) => (
                <div key={s.id} className="rounded bg-slate-50 p-2">
                  <div className="font-medium">{tx(s.name)}</div>
                  <ul className="text-emerald-700">{s.includes.map((x) => <li key={x}>✓ {tx(x)}</li>)}</ul>
                  <ul className="text-rose-600">{s.excludes.map((x) => <li key={x}>✗ {tx(x)}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

const PHOTO_COLORS = ["from-amber-200 to-orange-300", "from-sky-200 to-blue-300", "from-emerald-200 to-teal-300", "from-rose-200 to-pink-300"];
export function PhotoTiles({ before, after, size = "h-14 w-14" }: { before: number; after: number; size?: string }) {
  const { t, lang } = useT();
  const tiles = [
    ...Array.from({ length: before }, (_, i) => ({ k: lang === "en" ? "Before" : "前", i })),
    ...Array.from({ length: after }, (_, i) => ({ k: lang === "en" ? "After" : "后", i })),
  ];
  if (!tiles.length) return <div className="text-xs text-slate-400">{t("暂无照片", "No photos yet")}</div>;
  return (
    <div className="flex flex-wrap gap-1.5">
      {tiles.map((tile, j) => (
        <div key={j} className={`${size} flex items-end rounded bg-gradient-to-br ${PHOTO_COLORS[j % 4]} p-1 text-[10px] font-semibold text-slate-700`}>
          {lang === "en" ? "" : "施工"}{tile.k}·{tile.i + 1}
        </div>
      ))}
    </div>
  );
}

export function PhoneFrame({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="mx-auto h-[780px] w-[390px] overflow-hidden rounded-[2.5rem] border-[10px] border-slate-900 bg-white shadow-2xl">
      <div className="flex h-7 items-center justify-between bg-slate-900 px-6 text-[11px] text-white">
        <span>9:41</span><span>{title}</span><span>5G ▮▮▮</span>
      </div>
      <div className="h-[calc(100%-1.75rem)] overflow-y-auto pb-16">{children}</div>
    </div>
  );
}

export function Stat({ label, value, hint, tone = "text-slate-900" }: { label: ReactNode; value: ReactNode; hint?: ReactNode; tone?: string }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="text-xs text-slate-500">{label}</div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${tone}`}>{value}</div>
      {hint && <div className="mt-1 text-xs text-slate-500">{hint}</div>}
    </div>
  );
}
