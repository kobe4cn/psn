// PROTOTYPE — 退租终检：物业经理确认钥匙收回、逐项判定终检问题的责任。
// 平台只做客观记录（对照入住报告、带时间戳照片），责任和付款方由物业经理决定；押金由物业经理按押金流程处理。
import type { ReactNode } from "react";
import { useT } from "./i18n";
import { landlordOf, prop, useStore, type Order } from "./store";
import { Icon } from "./icons";
import { Badge, Btn, WOBadge, nzd } from "./ui";

export const needsInspectionAction = (o: Order) =>
  !!o.inspection && (!o.inspection.keysReturned || (o.inspection.findings.length > 0 && !o.inspection.decided));

export function InspectionPanel({ o, compact, mobile }: { o: Order; compact?: boolean; mobile?: boolean }) {
  const { dispatch } = useStore();
  const { t, tx } = useT();
  const ins = o.inspection!;
  const p = prop(o.propertyId);
  const inspect = o.workOrders.find((w) => w.skuId === "INSPECT");
  const sum = (l: "tenant" | "owner") => ins.findings.filter((f) => f.liability === l).reduce((a, f) => a + f.amount, 0);
  const allSet = ins.findings.every((f) => f.liability);
  const limit = landlordOf(o.propertyId).authorityLimit;

  const steps: [boolean, ReactNode][] = [
    [ins.keysReturned, t("钥匙收回", "Keys back")],
    [inspect?.status === "Completed", t("终检完成", "Inspected")],
    [ins.decided, t("责任判定", "Liability decided")],
  ];

  return (
    <div className={`rounded-xl border ${mobile ? "p-3.5" : "p-4"} ${compact ? "border-slate-200 bg-slate-50" : "border-brand-200 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)] ring-4 ring-brand-50"}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand"><Icon name="clipboard" className="h-3 w-3" />{t("退租终检", "Final inspection")}</Badge>
          {!compact && <span className="font-semibold text-slate-900">{p.address}, {p.suburb}</span>}
          <span className="font-mono text-xs text-slate-400">{o.id}{o.palaceJob ? ` · Palace ${o.palaceJob}` : ""}</span>
        </div>
        <ol className="flex items-center gap-1 text-xs">
          {steps.map(([done, label], i) => (
            <li key={i} className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 ${done ? "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20" : "bg-slate-100 text-slate-500"}`}>
              {done ? <Icon name="check" className="h-3 w-3" strokeWidth={3} /> : <span className="tabular-nums">{i + 1}</span>}{label}
            </li>
          ))}
        </ol>
      </div>

      {!ins.keysReturned && (
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          <span className="flex-1 text-slate-600">
            {t(
              `Palace 显示租客 ${p.tenancyEnd ?? ""} 搬离。钥匙收回后，终检才能开工；Palace 里没有这个信息，需要你确认。`,
              `Palace shows the tenant leaving on ${p.tenancyEnd ?? ""}. The inspection can only start once keys are back; Palace doesn't track this, so please confirm.`,
            )}
          </span>
          <Btn kind="ok" icon="key" full={mobile} onClick={() => dispatch({ type: "KEYS_RETURNED", orderId: o.id })}>{t("确认钥匙已收回、租客已搬离", "Confirm keys returned & tenant left")}</Btn>
        </div>
      )}

      {ins.keysReturned && ins.findings.length === 0 && (
        <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
          {t("等待检查员完成终检并通过平台质检。", "Waiting for the inspector to finish and pass platform QA.")}
          {inspect && <WOBadge status={inspect.status} />}
        </div>
      )}

      {ins.findings.length > 0 && (
        <div className="mt-3">
          {!ins.decided && (
            <p className="mb-2 text-sm text-slate-600">
              {t(
                "终检发现以下问题（已对照入住报告、附带时间戳照片，报告已写入 Palace 物业日志）。请逐项判定由谁承担：",
                "The inspection found these issues (checked against the move-in report with timestamped photos; report saved to the Palace diary). Decide who pays for each:",
              )}
            </p>
          )}
          {mobile ? (
            <ul className="space-y-2">
              {ins.findings.map((f) => (
                <li key={f.id} className="rounded-lg border border-slate-200 bg-white p-3 text-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div><div className="text-xs text-slate-500">{tx(f.room)}</div><div className="text-slate-800">{tx(f.item)}</div></div>
                    <span className="font-medium tabular-nums">{nzd(f.amount)}</span>
                  </div>
                  {ins.decided ? (
                    <div className="mt-1.5"><Badge tone={f.liability === "tenant" ? "amber" : "sky"}>{f.liability === "tenant" ? t("租客承担", "Tenant") : t("业主承担", "Owner")}</Badge></div>
                  ) : (
                    <div className="mt-2 grid grid-cols-2 gap-1.5">
                      {(["tenant", "owner"] as const).map((l) => (
                        <button key={l} onClick={() => dispatch({ type: "SET_LIABILITY", orderId: o.id, findingId: f.id, liability: l })}
                          className={`rounded-md py-2 text-xs font-medium ${f.liability === l ? (l === "tenant" ? "bg-amber-600 text-white" : "bg-sky-600 text-white") : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                          {l === "tenant" ? t("租客承担", "Tenant") : t("业主（正常损耗）", "Owner (fair wear)")}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          ) : (
          <table className="w-full overflow-hidden rounded-lg border border-slate-200 bg-white text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-500">
              <tr><th className="px-3 py-2">{t("位置", "Room")}</th><th className="px-3 py-2">{t("问题", "Issue")}</th><th className="px-3 py-2 text-right">{t("修复报价", "Fix quote")}</th><th className="px-3 py-2">{t("由谁承担", "Who pays")}</th></tr>
            </thead>
            <tbody>
              {ins.findings.map((f) => (
                <tr key={f.id} className="border-t border-slate-100">
                  <td className="px-3 py-2 whitespace-nowrap">{tx(f.room)}</td>
                  <td className="px-3 py-2">{tx(f.item)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{nzd(f.amount)}</td>
                  <td className="px-3 py-2">
                    {ins.decided ? (
                      <span className={f.liability === "tenant" ? "text-amber-700" : "text-sky-700"}>{f.liability === "tenant" ? t("租客", "Tenant") : t("业主", "Owner")}</span>
                    ) : (
                      <div className="flex gap-1">
                        {(["tenant", "owner"] as const).map((l) => (
                          <button key={l} onClick={() => dispatch({ type: "SET_LIABILITY", orderId: o.id, findingId: f.id, liability: l })}
                            className={`rounded-md px-2 py-1 text-xs font-medium ${f.liability === l ? (l === "tenant" ? "bg-amber-600 text-white" : "bg-sky-600 text-white") : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
                            {l === "tenant" ? t("租客承担", "Tenant") : t("业主承担（正常损耗）", "Owner (fair wear)")}
                          </button>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            <span>{t("租客承担", "Tenant")} <b className="tabular-nums">{nzd(sum("tenant"))}</b> · {t("业主承担", "Owner")} <b className="tabular-nums">{nzd(sum("owner"))}</b></span>
            {!ins.decided && (
              <>
                <span className={`text-xs ${sum("owner") <= limit ? "text-emerald-700" : "text-amber-700"}`}>
                  {sum("owner") <= limit
                    ? t(`业主承担部分在授权额度 ${nzd(limit)} 内，你可直接确认`, `Owner share is within the ${nzd(limit)} authority; you can confirm directly`)
                    : t(`业主承担部分超出授权额度 ${nzd(limit)}，正式版需业主审批`, `Owner share exceeds the ${nzd(limit)} authority; the real product would need landlord approval`)}
                </span>
                <Btn kind="ok" icon="check" full={mobile} disabled={!allSet} onClick={() => dispatch({ type: "CONFIRM_FINDINGS", orderId: o.id })}>{t("确认责任并生成报价新版本", "Confirm & create new quote version")}</Btn>
              </>
            )}
          </div>
          <p className="mt-2 text-xs text-slate-500">
            {t(
              "平台只做客观记录，不判定责任、不扣押金。租客承担的部分由你按押金流程向租客追偿；所有问题都会生成维修工单，赶在新租客入住前修好。",
              "The platform records facts only; it doesn't decide liability or touch the bond. You claim the tenant share through the bond process; every issue still becomes a repair work order so it's fixed before the next tenant moves in.",
            )}
          </p>
        </div>
      )}
    </div>
  );
}
