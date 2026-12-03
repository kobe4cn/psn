// PROTOTYPE — 财务/经营：结算、逐单利润、质量指标 vs Go/No-Go、单位经济测算。
import { useState, type ReactNode } from "react";
import { useT } from "./i18n";
import { HISTORY, orderEconomics, orderPhase, prop, supplier, useStore } from "./store";
import { Badge, Btn, Stat, nzd } from "./ui";

export function Finance() {
  const { state, dispatch } = useStore();
  const { t, tx } = useT();
  const toSettle = state.orders.filter((o) => orderPhase(o) === "Completed");
  const settled = state.orders.filter((o) => o.status === "Settled");
  const live = settled.map((o) => ({ o, e: orderEconomics(o) }));

  const hist = HISTORY;
  const gmv = hist.reduce((a, h) => a + h.gmv, 0) + live.reduce((a, x) => a + x.e.gmv, 0);
  const selfRev = hist.filter((h) => h.selfOp).reduce((a, h) => a + h.gmv, 0) + live.reduce((a, x) => a + x.e.selfRevenue, 0);
  const fees = hist.reduce((a, h) => a + h.fee, 0) + live.reduce((a, x) => a + x.e.fee, 0);
  const contrib = hist.reduce((a, h) => a + h.contribution, 0) + live.reduce((a, x) => a + x.e.contribution, 0);
  const n = hist.length + settled.length;
  const wos = state.orders.flatMap((o) => o.workOrders).filter((w) => w.status === "Completed");
  const onTime = (hist.filter((h) => h.onTime).length + wos.filter((w) => w.onTime !== false).length) / (hist.length + wos.length);
  const firstPass = (hist.filter((h) => h.firstPass).length + wos.filter((w) => w.reworks === 0).length) / (hist.length + wos.length);
  const rework = 1 - firstPass;
  const go = n >= 100 && onTime >= 0.95 && firstPass >= 0.95 && contrib > 0;
  const selfB = <Badge cls="bg-teal-100 text-teal-800">{t("自营", "In-house")}</Badge>;
  const thirdB = <Badge>{t("第三方", "Third-party")}</Badge>;

  return (
    <div className="min-h-screen bg-white pb-28 text-slate-800">
      <header className="border-b border-slate-200 px-8 py-5">
        <div className="text-xs font-semibold uppercase tracking-widest text-slate-400">{t("经营看板 · 奥克兰试点 · 2026-11-01 至今", "Business dashboard · Auckland pilot · since 2026-11-01")}</div>
        <h1 className="text-2xl font-bold">{t("每一单都要算清楚", "Every order must add up")}</h1>
      </header>
      <main className="space-y-8 px-8 py-6">
        <div className="grid grid-cols-5 gap-4">
          <Stat label={t("GMV（不含 GST）", "GMV (excl. GST)")} value={nzd(Math.round(gmv))} hint={t(`${n} 笔已结算`, `${n} settled`)} />
          <Stat label={t("自营收入", "In-house revenue")} value={nzd(Math.round(selfRev))} hint={t("计入平台收入", "Counts as platform revenue")} />
          <Stat label={t("第三方服务费", "Third-party fees")} value={nzd(Math.round(fees))} hint={t("仅费用计入平台收入，不重复确认 GMV", "Only the fee is platform revenue; GMV isn't double-counted")} />
          <Stat label={t("直接贡献利润", "Direct contribution")} value={nzd(Math.round(contrib))} tone={contrib > 0 ? "text-emerald-600" : "text-rose-600"} hint={t("未扣固定成本", "Before fixed costs")} />
          <Stat label={t("试点进度", "Pilot progress")} value={`${n} / 100`} hint={<div className="mt-1 h-1.5 rounded bg-slate-100"><div className="h-1.5 rounded bg-teal-500" style={{ width: `${Math.min(100, n)}%` }} /></div>} />
        </div>

        <section>
          <h2 className="mb-3 text-lg font-semibold">{t("质量指标 vs Go / No-Go 门槛", "Quality metrics vs Go / No-Go gates")}</h2>
          <div className="grid grid-cols-4 gap-4">
            <Gate label={t("准时率", "On-time rate")} v={onTime} target={0.95} />
            <Gate label={t("首次验收通过率", "First-pass QA rate")} v={firstPass} target={0.95} />
            <Gate label={t("返工率", "Rework rate")} v={rework} target={0.05} lower />
            <div className="rounded-xl border border-slate-200 p-4 text-sm">
              <div className="text-xs text-slate-500">{t("结论", "Verdict")}</div>
              <div className="mt-1 font-semibold">{go ? <>✅ {t("可以扩张", "Ready to expand")}</> : <>⏸ {t("继续试点，暂不扩区域/品类", "Keep piloting; don't add areas or categories yet")}</>}</div>
              <div className="mt-1 text-xs text-slate-500">{t("需同时满足：≥100 单、准时 ≥95%、首验 ≥95%、返工 ≤5%、贡献为正", "All required: ≥100 orders, on-time ≥95%, first-pass ≥95%, rework ≤5%, positive contribution")}</div>
            </div>
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">{t("待结算", "To settle")} <span className="text-sm font-normal text-slate-500">（{t("全部工单验收通过", "all work orders passed QA")}）</span></h2>
          {toSettle.length === 0 && <div className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-sm text-slate-500">{t("暂无待结算订单。", "Nothing to settle.")}</div>}
          {toSettle.map((o) => {
            const e = orderEconomics(o);
            return (
              <div key={o.id} className="mb-3 rounded-xl border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-3">
                  <div><b>{o.id}</b> · {prop(o.propertyId).address} · {tx(o.title)}</div>
                  <Btn onClick={() => dispatch({ type: "SETTLE", orderId: o.id })}>{t("生成 Xero 发票草稿并结算", "Create Xero draft invoice & settle")}</Btn>
                </div>
                <table className="mt-3 w-full text-sm">
                  <thead className="text-left text-xs text-slate-500"><tr><th className="py-1">{t("工单", "Work order")}</th><th>{t("履约方", "Supplier")}</th><th className="text-right">{t("售价", "Price")}</th><th className="text-right">{t("直接成本", "Direct cost")}</th><th className="text-right">{t("应付服务商", "Payable")}</th><th className="text-right">{t("平台服务费", "Platform fee")}</th><th className="text-right">{t("返工", "Rework")}</th></tr></thead>
                  <tbody>
                    {o.workOrders.map((w) => {
                      const sup = supplier(w.supplierId);
                      const self = !!sup?.selfOp;
                      return (
                        <tr key={w.id} className="border-t border-slate-100">
                          <td className="py-1.5">{tx(w.label)}</td>
                          <td>{tx(sup?.name)} {self ? selfB : thirdB}</td>
                          <td className="text-right tabular-nums">{nzd(w.amount)}</td>
                          <td className="text-right tabular-nums">{self ? nzd(w.estCost) : "—"}</td>
                          <td className="text-right tabular-nums">{self ? "—" : nzd(w.amount * 0.88)}</td>
                          <td className="text-right tabular-nums">{self ? "—" : nzd(w.amount * 0.12)}</td>
                          <td className="text-right tabular-nums">{w.reworks ? t(`${w.reworks} 次 / ${nzd(w.reworks * 40)}`, `${w.reworks}× / ${nzd(w.reworks * 40)}`) : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="mt-2 flex flex-wrap gap-6 text-sm">
                  <span>{t("开票（含 GST）", "Invoice (incl. GST)")} <b>{nzd(o.quote?.total ?? 0)}</b></span>
                  <span>{t("应付服务商", "Payable to suppliers")} <b>{nzd(e.payable)}</b></span>
                  <span>{t("本单贡献", "Order contribution")} <b className={e.contribution > 0 ? "text-emerald-600" : "text-rose-600"}>{nzd(e.contribution)}</b></span>
                </div>
              </div>
            );
          })}
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">{t("逐单贡献明细", "Contribution by order")}</h2>
          <div className="max-h-80 overflow-y-auto rounded-xl border border-slate-200">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-slate-50 text-left text-xs text-slate-500"><tr><th className="px-3 py-2">{t("订单", "Order")}</th><th>{t("日期", "Date")}</th><th>{t("区域", "Suburb")}</th><th>{t("服务", "Service")}</th><th>{t("模式", "Model")}</th><th className="text-right">GMV</th><th className="text-right">{t("平台收入", "Platform revenue")}</th><th className="text-right">{t("直接成本", "Direct cost")}</th><th className="px-3 text-right">{t("贡献", "Contribution")}</th></tr></thead>
              <tbody>
                {live.map(({ o, e }) => (
                  <tr key={o.id} className="border-t border-slate-100 bg-emerald-50/40">
                    <td className="px-3 py-1.5 font-medium">{o.id} <Badge cls="bg-emerald-100 text-emerald-700">{t("刚结算", "Just settled")}</Badge></td><td>12-03</td><td>{prop(o.propertyId).suburb}</td><td>{tx(o.title)}</td><td>{t("混合", "Mixed")}</td>
                    <td className="text-right tabular-nums">{nzd(e.gmv)}</td><td className="text-right tabular-nums">{nzd(e.selfRevenue + e.fee)}</td><td className="text-right tabular-nums">{nzd(e.cost)}</td><td className="px-3 text-right tabular-nums">{nzd(e.contribution)}</td>
                  </tr>
                ))}
                {[...hist].reverse().map((h) => (
                  <tr key={h.id} className="border-t border-slate-100">
                    <td className="px-3 py-1.5">{h.id}</td><td>{h.date}</td><td>{h.suburb}</td><td>{tx(h.item)}{!h.firstPass && <Badge cls="ml-1 bg-orange-100 text-orange-700">{t("返工", "Rework")}</Badge>}</td>
                    <td>{h.selfOp ? t("自营", "In-house") : t("第三方", "Third-party")}</td>
                    <td className="text-right tabular-nums">{nzd(h.gmv)}</td><td className="text-right tabular-nums">{nzd(h.selfOp ? h.gmv : h.fee)}</td><td className="text-right tabular-nums">{nzd(h.cost)}</td>
                    <td className={`px-3 text-right tabular-nums ${h.contribution < 0 ? "text-rose-600" : ""}`}>{nzd(h.contribution)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <UnitEconomics />
      </main>
    </div>
  );
}

function Gate({ label, v, target, lower }: { label: ReactNode; v: number; target: number; lower?: boolean }) {
  const { t } = useT();
  const ok = lower ? v <= target : v >= target;
  return (
    <div className={`rounded-xl border p-4 ${ok ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
      <div className="text-xs text-slate-500">{label}</div>
      <div className="mt-1 text-2xl font-semibold tabular-nums">{(v * 100).toFixed(1)}%</div>
      <div className="text-xs">{lower ? "≤" : "≥"} {(target * 100).toFixed(0)}% {ok ? <>✓ {t("达标", "met")}</> : <>✗ {t("未达标", "not met")}</>}</div>
    </div>
  );
}

function UnitEconomics() {
  const { t } = useT();
  const [x, setX] = useState({ units: 3000, times: 4, coverage: 60, price: 220, selfShare: 40, margin: 30, fee: 12, fixed: 180000 });
  const gmv = x.units * x.times * (x.coverage / 100) * x.price;
  const contrib = gmv * (x.selfShare / 100) * (x.margin / 100) + gmv * (1 - x.selfShare / 100) * (x.fee / 100);
  const net = contrib - x.fixed;
  const fields: [keyof typeof x, string, string][] = [
    ["units", "管理套数", "Managed properties"], ["times", "每套每年服务次数", "Services per property / year"], ["coverage", "覆盖率 %", "Coverage %"], ["price", "平均客单价 $", "Avg order value $"],
    ["selfShare", "自营占比 %", "In-house share %"], ["margin", "自营毛利率 %", "In-house margin %"], ["fee", "第三方费率 %", "Third-party fee %"], ["fixed", "固定及其他成本 $", "Fixed & other costs $"],
  ];
  return (
    <section className="rounded-xl border border-slate-200 p-5">
      <h2 className="text-lg font-semibold">{t("单位经济测算器", "Unit economics calculator")} <span className="text-sm font-normal text-slate-500">（{t("默认值取自商业计划示例，均为假设", "defaults from the business plan example; all assumptions")}）</span></h2>
      <div className="mt-3 grid grid-cols-4 gap-3">
        {fields.map(([k, zh, en]) => (
          <label key={k} className="text-xs text-slate-500">{t(zh, en)}
            <input type="number" value={x[k]} onChange={(e) => setX({ ...x, [k]: +e.target.value })} className="mt-1 w-full rounded border border-slate-300 px-2 py-1 text-sm text-slate-800" />
          </label>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-3 gap-4">
        <Stat label={t("年 GMV", "Annual GMV")} value={nzd(Math.round(gmv))} />
        <Stat label={t("直接贡献", "Direct contribution")} value={nzd(Math.round(contrib))} />
        <Stat label={t("扣固定成本后", "After fixed costs")} value={nzd(Math.round(net))} tone={net > 0 ? "text-emerald-600" : "text-rose-600"} hint={t("尚未扣支付、返工、获客等成本", "Excludes payment, rework and acquisition costs")} />
      </div>
    </section>
  );
}
