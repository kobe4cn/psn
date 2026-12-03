// PROTOTYPE — 财务/经营：结算、逐单利润、质量指标 vs Go/No-Go、单位经济测算。
import { useState, type ReactNode } from "react";
import { useT } from "./i18n";
import { HISTORY, agencyById, orderEconomics, orderPhase, prop, supplier, useStore } from "./store";
import { Icon } from "./icons";
import { Avatar, Badge, Btn, Card, Empty, PageHeader, Stat, SupplierTypeBadge, TABLE, TD, TH, THEAD, TR, Workspace, nzd, type NavItem } from "./ui";

type Tab = "settle" | "quality" | "ledger" | "model";

export function Finance() {
  const { state, dispatch } = useStore();
  const { t, tx } = useT();
  const [tab, setTab] = useState<Tab>("settle");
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
  const selfB = <SupplierTypeBadge selfOp />;
  const thirdB = <SupplierTypeBadge selfOp={false} />;
  const items: NavItem<Tab>[] = [
    { key: "settle", label: t("待结算", "To settle"), icon: "receipt", count: toSettle.length, alert: true },
    { key: "quality", label: t("质量门槛", "Quality gates"), icon: "shield" },
    { key: "ledger", label: t("逐单利润", "Per-order profit"), icon: "file" },
    { key: "model", label: t("单位经济测算", "Unit economics"), icon: "calculator" },
  ];

  return (
    <Workspace
      title={t("财务与经营", "Finance & business")}
      subtitle={t("奥克兰试点 · 2026-11-01 起", "Auckland pilot · since 2026-11-01")}
      items={items}
      current={tab}
      onChange={setTab}
      footer={<div className="flex items-center gap-2"><Avatar name="Finance Ops" className="h-7 w-7 text-[11px]" /><div><div className="font-medium text-slate-700">{t("财务", "Finance")}</div><div className="inline-flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />{t("Xero 已连接", "Xero connected")}</div></div></div>}
    >
        <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-5">
          <Stat icon="trend" label={t("GMV（不含 GST）", "GMV (excl. GST)")} value={nzd(Math.round(gmv))} hint={t(`${n} 笔已结算`, `${n} settled`)} />
          <Stat icon="users" label={t("自营收入", "In-house revenue")} value={nzd(Math.round(selfRev))} hint={t("计入平台收入", "Counts as platform revenue")} />
          <Stat icon="wallet" label={t("第三方服务费", "Third-party fees")} value={nzd(Math.round(fees))} hint={t("仅费用计入平台收入，不重复确认 GMV", "Only the fee is platform revenue; GMV isn't double-counted")} />
          <Stat icon="chart" label={t("直接贡献利润", "Direct contribution")} value={nzd(Math.round(contrib))} tone={contrib > 0 ? "text-emerald-600" : "text-rose-600"} hint={t("未扣固定成本", "Before fixed costs")} />
          <Stat icon="checkCircle" label={t("试点进度", "Pilot progress")} value={`${n} / 100`} hint={<div className="mt-1.5 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${Math.min(100, n)}%` }} /></div>} />
        </div>

        {tab === "quality" && <section>
          <PageHeader title={t("质量指标 vs Go / No-Go 门槛", "Quality metrics vs Go / No-Go gates")} desc={t("全部达标才扩张区域或品类。", "Expand areas or categories only when every gate is met.")} />
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <Gate label={t("准时率", "On-time rate")} v={onTime} target={0.95} />
            <Gate label={t("首次验收通过率", "First-pass QA rate")} v={firstPass} target={0.95} />
            <Gate label={t("返工率", "Rework rate")} v={rework} target={0.05} lower />
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <div className="text-xs font-medium text-slate-500">{t("结论", "Verdict")}</div>
              <div className={`mt-2 flex items-start gap-1.5 font-semibold ${go ? "text-emerald-700" : "text-amber-700"}`}><Icon name={go ? "checkCircle" : "pause"} className="mt-0.5 h-4 w-4" />{go ? t("可以扩张", "Ready to expand") : t("继续试点，暂不扩区域/品类", "Keep piloting; don't add areas or categories yet")}</div>
              <div className="mt-1 text-xs text-slate-500">{t("需同时满足：≥100 单、准时 ≥95%、首验 ≥95%、返工 ≤5%、贡献为正", "All required: ≥100 orders, on-time ≥95%, first-pass ≥95%, rework ≤5%, positive contribution")}</div>
            </div>
          </div>
        </section>}

        {tab === "settle" && <section>
          <PageHeader title={t("待结算", "To settle")} desc={t("全部工单验收通过后进入结算：生成 Xero 发票草稿，供应商账单推送 Palace。", "Orders whose work orders all passed QA. Settling creates a Xero draft invoice and pushes supplier bills to Palace.")} />
          {toSettle.length === 0 && <Empty text={t("暂无待结算订单。", "Nothing to settle.")} />}
          {toSettle.map((o) => {
            const e = orderEconomics(o);
            return (
              <Card key={o.id} className="mb-4" flush
                title={<><span className="font-mono text-xs font-normal text-slate-400">{o.id}</span> {tx(o.title)}</>}
                desc={`${prop(o.propertyId).address} · ${agencyById(state, prop(o.propertyId).agencyId).name}`}
                actions={<Btn icon="receipt" onClick={() => dispatch({ type: "SETTLE", orderId: o.id })}>{t("生成 Xero 发票草稿并结算", "Create Xero draft invoice & settle")}</Btn>}>
                <table className={TABLE}>
                  <thead className={THEAD}><tr><th className={TH}>{t("工单", "Work order")}</th><th className={TH}>{t("履约方", "Supplier")}</th><th className={`${TH} text-right`}>{t("售价", "Price")}</th><th className={`${TH} text-right`}>{t("直接成本", "Direct cost")}</th><th className={`${TH} text-right`}>{t("应付服务商", "Payable")}</th><th className={`${TH} text-right`}>{t("平台服务费", "Platform fee")}</th><th className={`${TH} text-right`}>{t("返工", "Rework")}</th></tr></thead>
                  <tbody>
                    {o.workOrders.map((w) => {
                      const sup = supplier(w.supplierId);
                      const self = !!sup?.selfOp;
                      return (
                        <tr key={w.id} className={TR}>
                          <td className={TD}>{tx(w.label)}</td>
                          <td className={TD}><span className="mr-1.5">{tx(sup?.name)}</span>{self ? selfB : thirdB}</td>
                          <td className={`${TD} text-right tabular-nums`}>{nzd(w.amount)}</td>
                          <td className={`${TD} text-right tabular-nums`}>{self ? nzd(w.estCost) : "—"}</td>
                          <td className={`${TD} text-right tabular-nums`}>{self ? "—" : nzd(w.amount * 0.88)}</td>
                          <td className={`${TD} text-right tabular-nums`}>{self ? "—" : nzd(w.amount * 0.12)}</td>
                          <td className={`${TD} text-right tabular-nums`}>{w.reworks ? t(`${w.reworks} 次 / ${nzd(w.reworks * 40)}`, `${w.reworks}× / ${nzd(w.reworks * 40)}`) : "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <div className="flex flex-wrap justify-end gap-8 border-t border-slate-200 bg-slate-50/60 px-4 py-3 text-sm">
                  <span>{t("开票（含 GST）", "Invoice (incl. GST)")} <b>{nzd(o.quote?.total ?? 0)}</b></span>
                  <span>{t("应付服务商", "Payable to suppliers")} <b>{nzd(e.payable)}</b></span>
                  <span>{t("本单贡献", "Order contribution")} <b className={e.contribution > 0 ? "text-emerald-600" : "text-rose-600"}>{nzd(e.contribution)}</b></span>
                </div>
              </Card>
            );
          })}
        </section>}

        {tab === "ledger" && <section>
          <PageHeader title={t("逐单贡献明细", "Contribution by order")} desc={t("GMV 与平台收入分列：第三方订单只有服务费计入平台收入。", "GMV and platform revenue are split: for third-party orders only the fee counts as platform revenue.")} />
          <Card flush>
          <div className="max-h-[calc(100vh-20rem)] overflow-y-auto">
            <table className={TABLE}>
              <thead className={`sticky top-0 ${THEAD}`}><tr><th className={TH}>{t("订单", "Order")}</th><th className={TH}>{t("日期", "Date")}</th><th className={TH}>{t("区域", "Suburb")}</th><th className={TH}>{t("服务", "Service")}</th><th className={TH}>{t("模式", "Model")}</th><th className={`${TH} text-right`}>GMV</th><th className={`${TH} text-right`}>{t("平台收入", "Platform revenue")}</th><th className={`${TH} text-right`}>{t("直接成本", "Direct cost")}</th><th className={`${TH} text-right`}>{t("贡献", "Contribution")}</th></tr></thead>
              <tbody>
                {live.map(({ o, e }) => (
                  <tr key={o.id} className={`${TR} bg-emerald-50/50`}>
                    <td className={`${TD} font-medium`}>{o.id} <Badge tone="green">{t("刚结算", "Just settled")}</Badge></td><td className={TD}>12-03</td><td className={TD}>{prop(o.propertyId).suburb}</td><td className={TD}>{tx(o.title)}</td><td className={TD}>{t("混合", "Mixed")}</td>
                    <td className={`${TD} text-right tabular-nums`}>{nzd(e.gmv)}</td><td className={`${TD} text-right tabular-nums`}>{nzd(e.selfRevenue + e.fee)}</td><td className={`${TD} text-right tabular-nums`}>{nzd(e.cost)}</td><td className={`${TD} text-right tabular-nums`}>{nzd(e.contribution)}</td>
                  </tr>
                ))}
                {[...hist].reverse().map((h) => (
                  <tr key={h.id} className={TR}>
                    <td className={`${TD} font-mono text-xs text-slate-500`}>{h.id}</td><td className={`${TD} tabular-nums`}>{h.date}</td><td className={TD}>{h.suburb}</td><td className={TD}>{tx(h.item)}{!h.firstPass && <Badge tone="orange" className="ml-1.5">{t("返工", "Rework")}</Badge>}</td>
                    <td className={TD}><SupplierTypeBadge selfOp={h.selfOp} /></td>
                    <td className={`${TD} text-right tabular-nums`}>{nzd(h.gmv)}</td><td className={`${TD} text-right tabular-nums`}>{nzd(h.selfOp ? h.gmv : h.fee)}</td><td className={`${TD} text-right tabular-nums`}>{nzd(h.cost)}</td>
                    <td className={`${TD} text-right tabular-nums ${h.contribution < 0 ? "text-rose-600" : ""}`}>{nzd(h.contribution)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </Card>
        </section>}

        {tab === "model" && <UnitEconomics />}
    </Workspace>
  );
}

function Gate({ label, v, target, lower }: { label: ReactNode; v: number; target: number; lower?: boolean }) {
  const { t } = useT();
  const ok = lower ? v <= target : v >= target;
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between text-xs font-medium text-slate-500">{label}<Badge tone={ok ? "green" : "amber"} dot>{ok ? t("达标", "met") : t("未达标", "not met")}</Badge></div>
      <div className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-slate-900">{(v * 100).toFixed(1)}%</div>
      <div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className={`h-1.5 rounded-full ${ok ? "bg-emerald-500" : "bg-amber-500"}`} style={{ width: `${Math.min(100, v * 100)}%` }} /></div>
      <div className="mt-1.5 text-xs text-slate-500">{t("门槛", "Gate")} {lower ? "≤" : "≥"} {(target * 100).toFixed(0)}%</div>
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
    <section>
      <PageHeader title={t("单位经济测算器", "Unit economics calculator")} desc={t("默认值取自商业计划示例，均为假设。", "Defaults from the business plan example; all assumptions.")} />
      <Card title={t("假设", "Assumptions")}>
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {fields.map(([k, zh, en]) => (
          <label key={k} className="text-xs font-medium text-slate-500">{t(zh, en)}
            <input type="number" value={x[k]} onChange={(e) => setX({ ...x, [k]: +e.target.value })} className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm tabular-nums text-slate-800 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" />
          </label>
        ))}
      </div>
      </Card>
      <div className="mt-4 grid grid-cols-3 gap-4">
        <Stat label={t("年 GMV", "Annual GMV")} value={nzd(Math.round(gmv))} />
        <Stat label={t("直接贡献", "Direct contribution")} value={nzd(Math.round(contrib))} />
        <Stat label={t("扣固定成本后", "After fixed costs")} value={nzd(Math.round(net))} tone={net > 0 ? "text-emerald-600" : "text-rose-600"} hint={t("尚未扣支付、返工、获客等成本", "Excludes payment, rework and acquisition costs")} />
      </div>
    </section>
  );
}
