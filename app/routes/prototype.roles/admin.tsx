// PROTOTYPE — 平台后台：物业公司（Agency）管理。
// 每家物业公司有自己的数据来源、Palace / Trade Me 凭证、成员、业主、租客、自带服务商和策略，数据彼此隔离。术语见 GLOSSARY.md。
import { useState, type ReactNode } from "react";
import { useT } from "./i18n";
import {
  AUTHORITY_SOURCE, INTEG_NAME, LANDLORDS, PROPERTIES, SUPPLIERS, TODAY, agencyOfOrder, authorityOf, orderPhase, useStore,
  type Agency, type DataSource, type IntegKind, type IntegStatus,
} from "./store";
import { Icon, type IconName } from "./icons";
import { Avatar, Badge, Btn, Card, Notice, PageHeader, Stat, TABLE, TD, TH, THEAD, TR, Workspace, nzd, type NavItem, type Tone } from "./ui";

type Tab = "tenants" | "integrations" | "people" | "settings" | "isolation";

const STATUS_META: Record<Agency["status"], { zh: string; en: string; tone: Tone }> = {
  active: { zh: "运营中", en: "Active", tone: "green" },
  onboarding: { zh: "接入中", en: "Onboarding", tone: "amber" },
  suspended: { zh: "已暂停", en: "Suspended", tone: "red" },
};
const INTEG_META: Record<IntegStatus, { zh: string; en: string; tone: Tone }> = {
  connected: { zh: "已连接", en: "Connected", tone: "green" },
  expiring: { zh: "即将过期", en: "Expiring", tone: "amber" },
  error: { zh: "异常", en: "Error", tone: "red" },
  paused: { zh: "已暂停", en: "Paused", tone: "neutral" },
  none: { zh: "未连接", en: "Not connected", tone: "neutral" },
};

function AgencyBadge({ status }: { status: Agency["status"] }) {
  const { t } = useT();
  const m = STATUS_META[status];
  return <Badge tone={m.tone} dot>{t(m.zh, m.en)}</Badge>;
}
function IntegBadge({ status }: { status: IntegStatus }) {
  const { t } = useT();
  const m = INTEG_META[status];
  return <Badge tone={m.tone} dot>{t(m.zh, m.en)}</Badge>;
}
function Swatch({ a, className = "h-8 w-8 text-xs" }: { a: Agency; className?: string }) {
  return <span className={`flex shrink-0 items-center justify-center rounded-lg font-semibold text-white ${className}`} style={{ background: a.brand }}>{a.short.slice(0, 2).toUpperCase()}</span>;
}

/** 需要平台管理员处理：凭证即将过期、同步出错、Palace 未连接 */
const needsAttention = (a: Agency) => a.status !== "suspended" && (Object.values(a.integrations).some((i) => i.status === "expiring" || i.status === "error") || !sourceReady(a));
/** 数据来源已就绪：选了手工 / CSV，或选了 Palace 且已连接 */
const sourceReady = (a: Agency) => a.dataSource === "manual" || (a.dataSource === "palace" && a.integrations.palace.status !== "none");
const SOURCE_LABEL: Record<DataSource, [string, string]> = { palace: ["Palace", "Palace"], manual: ["手工 / CSV", "Manual / CSV"], none: ["未设置", "Not set"] };

/** 一家物业公司在原型数据里的规模 */
function agencyScope(id: string) {
  const props = PROPERTIES.filter((p) => p.agencyId === id);
  const landlords = [...new Set(props.map((p) => p.landlordId))];
  const renters = props.filter((p) => !p.tenant.startsWith("（"));
  return { props, landlords, renters };
}

export function Admin() {
  const { state } = useStore();
  const { t } = useT();
  const [tab, setTab] = useState<Tab>("tenants");
  const [aid, setAid] = useState("A1");
  const a = state.agencies.find((x) => x.id === aid)!;
  const alerts = state.agencies.filter(needsAttention).length;
  const items: NavItem<Tab>[] = [
    { key: "tenants", label: t("物业公司", "Agencies"), icon: "building", count: state.agencies.length },
    { key: "integrations", label: t("集成与凭证", "Integrations"), icon: "plug", count: alerts, alert: true },
    { key: "people", label: t("成员 · 业主 · 租客", "People"), icon: "users" },
    { key: "settings", label: t("策略与品牌", "Policies & brand"), icon: "settings" },
    { key: "isolation", label: t("数据隔离与审计", "Isolation & audit"), icon: "shield" },
  ];
  const open = (id: string, k: Tab) => { setAid(id); setTab(k); };

  return (
    <Workspace
      title={t("平台后台", "Platform admin")}
      subtitle={t("物业公司管理", "Agency management")}
      items={items}
      current={tab}
      onChange={setTab}
      footer={<div className="flex items-center gap-2"><Avatar name="Platform Admin" className="h-7 w-7 text-[11px]" /><div><div className="font-medium text-slate-700">{t("平台管理员", "Platform admin")}</div><div>{t("仅平台员工 · 强制 2FA", "Staff only · 2FA enforced")}</div></div></div>}
    >
      {tab === "tenants" ? <Tenants open={open} /> : (
        <>
          <AgencySwitcher a={a} setAid={setAid} />
          {tab === "integrations" && <Integrations a={a} />}
          {tab === "people" && <People a={a} />}
          {tab === "settings" && <Settings a={a} />}
          {tab === "isolation" && <Isolation a={a} />}
        </>
      )}
    </Workspace>
  );
}

function AgencySwitcher({ a, setAid }: { a: Agency; setAid: (id: string) => void }) {
  const { state } = useStore();
  const { t } = useT();
  return (
    <div className="mb-6 flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
      <Swatch a={a} className="h-10 w-10 text-sm" />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2"><span className="text-base font-semibold text-slate-900">{a.name}</span><AgencyBadge status={a.status} /></div>
        <div className="text-xs text-slate-500">{a.id} · {a.region} · {t("签约", "Since")} {a.since} · <span className="font-mono">{a.slug}.psn.nz</span></div>
      </div>
      <label className="text-xs text-slate-500">{t("切换物业公司", "Switch agency")}
        <select value={a.id} onChange={(e) => setAid(e.target.value)} className="mt-1 block w-56 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-800">
          {state.agencies.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </label>
    </div>
  );
}

// ---------- 物业公司列表 ----------
function Tenants({ open }: { open: (id: string, k: Tab) => void }) {
  const { state } = useStore();
  const { t, s } = useT();
  const active = state.agencies.filter((a) => a.status === "active").length;
  const live = state.orders.filter((o) => !["Settled", "Rejected"].includes(o.status));
  const gmv = (id: string) => state.orders.filter((o) => agencyOfOrder(o) === id && ["Approved", "Settled"].includes(o.status)).reduce((x, o) => x + (o.quote?.subtotal ?? 0), 0);
  const onboarding = state.agencies.find((a) => a.status === "onboarding");
  return (
    <>
      <PageHeader title={t("物业公司", "Agencies")}
        desc={t("每家物业公司独立管理：自己的 Palace / Trade Me 凭证、成员、业主、租客和审批策略。平台调度、服务商、财务跨公司共享。", "Each agency has its own Palace / Trade Me credentials, members, owners, renters and approval policy. Dispatch, suppliers and finance are shared across agencies.")}
        actions={<Btn icon="plus" onClick={() => alert(s("原型：新建物业公司 → 填基本信息与合同 → 创建管理员 → 管理员连接数据来源（Palace 或手工 / CSV）", "Prototype: new agency → details & contract → create admin → the admin connects a data source (Palace or manual / CSV)"))}>{t("新增物业公司", "Add agency")}</Btn>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat icon="building" label={t("物业公司", "Agencies")} value={state.agencies.length} hint={t(`${active} 家运营中`, `${active} active`)} />
        <Stat icon="home" label={t("在管物业（原型数据）", "Properties (mock)")} value={PROPERTIES.length} hint={t("来自各公司的数据来源", "From each agency's data source")} />
        <Stat icon="clipboard" label={t("进行中订单", "Open orders")} value={live.length} hint={t("跨所有物业公司", "Across all agencies")} />
        <Stat icon="plug" label={t("集成待处理", "Integration alerts")} value={state.agencies.filter(needsAttention).length} tone="text-amber-600" hint={t("数据来源未就绪、凭证将过期或同步出错的公司", "Agencies with no data source yet, expiring credentials or sync errors")} />
      </div>
      <Card flush>
        <table className={TABLE}>
          <thead className={THEAD}><tr>
            <th className={TH}>{t("物业公司", "Agency")}</th><th className={TH}>{t("状态", "Status")}</th>
            <th className={`${TH} text-right`}>{t("物业", "Props")}</th><th className={`${TH} text-right`}>{t("业主", "Owners")}</th><th className={`${TH} text-right`}>{t("租客", "Renters")}</th><th className={`${TH} text-right`}>{t("成员", "Members")}</th>
            <th className={TH}>{t("数据来源", "Data source")}</th><th className={TH}>Trade Me</th><th className={`${TH} text-right`}>{t("已批准金额", "Approved")}</th><th className={TH} />
          </tr></thead>
          <tbody>
            {state.agencies.map((a) => {
              const sc = agencyScope(a.id);
              return (
                <tr key={a.id} className={`${TR} cursor-pointer`} onClick={() => open(a.id, "integrations")}>
                  <td className={TD}><div className="flex items-center gap-2.5"><Swatch a={a} /><div><div className="font-medium text-slate-900">{a.name}</div><div className="text-xs text-slate-500">{a.id} · {a.region}</div></div></div></td>
                  <td className={TD}><AgencyBadge status={a.status} /></td>
                  <td className={`${TD} text-right tabular-nums`}>{sc.props.length}</td>
                  <td className={`${TD} text-right tabular-nums`}>{sc.landlords.length}</td>
                  <td className={`${TD} text-right tabular-nums`}>{sc.renters.length}</td>
                  <td className={`${TD} text-right tabular-nums`}>{a.members.length}</td>
                  <td className={TD}><span className="inline-flex items-center gap-1.5"><span className="text-slate-700">{t(...SOURCE_LABEL[a.dataSource])}</span>{a.dataSource === "palace" && <IntegBadge status={a.integrations.palace.status} />}</span></td>
                  <td className={TD}><IntegBadge status={a.integrations.trademe.status} /></td>
                  <td className={`${TD} text-right tabular-nums`}>{nzd(gmv(a.id))}</td>
                  <td className={`${TD} text-right`}><span className="inline-flex items-center gap-0.5 text-xs font-medium text-brand-700">{t("管理", "Manage")}<Icon name="chevronRight" className="h-3.5 w-3.5" /></span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>

      {onboarding && <Onboarding a={onboarding} open={open} />}
    </>
  );
}

function Onboarding({ a, open }: { a: Agency; open: (id: string, k: Tab) => void }) {
  const { t } = useT();
  const ready = sourceReady(a);
  const steps: { done: boolean; label: ReactNode; hint: ReactNode; go?: Tab }[] = [
    { done: true, label: t("签约，填写公司信息与计费方案", "Contract signed, company details & pricing"), hint: a.since },
    { done: true, label: t("创建公司管理员账号（magic link 邀请）", "Create the agency admin (magic-link invite)"), hint: a.members[0]?.name },
    { done: ready, label: t("连接数据来源：Palace，或手工 / CSV", "Connect a data source: Palace, or manual / CSV"), hint: ready ? t(...SOURCE_LABEL[a.dataSource]) : t("等待公司管理员选择", "Waiting for the agency admin"), go: "integrations" },
    { done: false, label: t("首次导入：物业、业主、租约，人工抽查后确认", "First import: properties, owners, tenancies; spot-check then confirm"), hint: !ready ? "—" : a.dataSource === "palace" ? t("同步中：发现 112 套物业、87 位业主", "Syncing: 112 properties, 87 owners found") : t("已上传 CSV：64 套物业待抽查", "CSV uploaded: 64 properties to spot-check") },
    { done: false, label: t("邀请物业经理，分配负责的物业", "Invite managers and assign portfolios"), hint: "—", go: "people" },
    { done: true, label: t("设置默认授权额度、品牌与短信发件名", "Set default authority, branding and SMS sender"), hint: `${nzd(a.defaultAuthority)} · ${a.smsSender}`, go: "settings" },
    { done: false, label: t("引入自带服务商并提交平台审核（可选）", "Bring your own suppliers for platform vetting (optional)"), hint: t("按平台价格表计价", "Priced on the platform price list"), go: "settings" },
    { done: false, label: t("Trade Me 授权（可选，房源上架用）", "Trade Me authorisation (optional, for listings)"), hint: t("可上线后再做", "Can wait until after go-live"), go: "integrations" },
  ];
  const n = steps.filter((s) => s.done).length;
  return (
    <Card className="mt-6" title={<span className="flex items-center gap-2"><Swatch a={a} className="h-6 w-6 text-[10px]" />{t(`接入进度：${a.name}`, `Onboarding: ${a.name}`)}</span>}
      desc={t("新物业公司上线前的检查清单。数据导入确认之前，这家公司的经理、业主、租客都看不到物业数据。", "Go-live checklist. Until the first import is confirmed, this agency's managers, owners and renters see no property data.")}
      actions={<span className="text-sm tabular-nums text-slate-500">{n}/{steps.length}</span>}>
      <div className="mb-4 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-brand-600 transition-all" style={{ width: `${(n / steps.length) * 100}%` }} /></div>
      <ol className="space-y-1">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-3 rounded-lg px-2 py-1.5 text-sm hover:bg-slate-50">
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${s.done ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-500"}`}>{s.done ? <Icon name="check" className="h-3 w-3" strokeWidth={3} /> : i + 1}</span>
            <span className={`flex-1 ${s.done ? "text-slate-500" : "text-slate-800"}`}>{s.label}</span>
            <span className="text-xs text-slate-400">{s.hint}</span>
            {s.go && !s.done && <Btn small kind="ghost" onClick={() => open(a.id, s.go!)}>{t("去处理", "Open")}</Btn>}
          </li>
        ))}
      </ol>
    </Card>
  );
}

// ---------- 集成与凭证 ----------
const INTEG_INFO: Record<IntegKind, { icon: IconName; use: [string, string]; auth: [string, string]; scopes: [string, string][]; connect: [string, string] }> = {
  palace: {
    icon: "database",
    use: ["读取物业、租约、退租与巡检事件；回写工单状态、终检报告、供应商发票", "Read properties, tenancies, move-outs, inspections; write back job status, inspection reports, supplier bills"],
    auth: ["API 凭证，由物业公司在自己的 Palace 账号里授权（具体方式待 MRI 确认）", "API credential authorised in the agency's own Palace account (exact method to confirm with MRI)"],
    scopes: [["物业 / 业主 读", "Properties / owners read"], ["租约 读", "Tenancies read"], ["工单 读写", "Work orders read/write"], ["物业日志 写", "Property diary write"], ["发票 写", "Bills write"]],
    connect: ["录入 Palace API 凭证", "Enter Palace API credential"],
  },
  trademe: {
    icon: "globe",
    use: ["Rent Ready 摄影完成后，把照片与房源信息推送到这家公司的 Trade Me 房源", "After Rent Ready photos, push photos and listing details to this agency's Trade Me listings"],
    auth: ["OAuth：用物业公司自己的 Trade Me 账号授权，平台只拿到访问令牌", "OAuth with the agency's own Trade Me account; the platform only receives an access token"],
    scopes: [["房源 写", "Listings write"], ["照片 上传", "Photo upload"], ["会员信息 读", "Member profile read"]],
    connect: ["用 Trade Me 账号授权", "Authorise with Trade Me"],
  },
};

function Integrations({ a }: { a: Agency }) {
  const { t } = useT();
  return (
    <>
      <PageHeader title={t("集成与凭证", "Integrations & credentials")} desc={t("凭证按物业公司分别保存：A 公司的同步任务只能用 A 公司的凭证，各自排队、各自限流，一家出错不影响其他家。", "Credentials are stored per agency: agency A's sync jobs can only use agency A's credential, with their own queue and rate limit, so one agency's failure doesn't affect others.")} />
      <div className="mb-5"><Notice tone="brand" icon="lock">{t("凭证加密后存进密钥库（KMS），界面只显示末 4 位。包括平台管理员在内，没有人能查看明文；连接测试、轮换、断开都会写审计日志。", "Credentials are encrypted in a key vault (KMS) and only the last 4 characters are shown. Nobody, including platform admins, can view the plaintext; tests, rotations and disconnects are all audit-logged.")}</Notice></div>
      <DataSourceCard a={a} />
      <div className="grid gap-5 xl:grid-cols-2">
        <IntegrationCard a={a} kind="palace" />
        <IntegrationCard a={a} kind="trademe" />
      </div>
      <Card className="mt-5" title={t("平台级集成（不按物业公司区分）", "Platform-level integrations (shared)")}>
        <ul className="divide-y divide-slate-100 text-sm">
          {[
            ["Xero", t("平台自己的账套：给物业公司开发票、记服务商应付", "The platform's own books: invoices to agencies, supplier payables")],
            [t("短信 / 邮件", "SMS / email"), t("统一通道，但发件名和签名用各公司自己的（见“策略与品牌”）", "Shared channel, but each agency's own sender name and signature (see Policies & brand)")],
            [t("地图 / 地理编码", "Maps / geocoding"), t("平台统一账号", "One platform account")],
          ].map(([k, v], i) => <li key={i} className="flex gap-4 py-2.5"><span className="w-32 shrink-0 font-medium text-slate-700">{k}</span><span className="text-slate-500">{v}</span></li>)}
        </ul>
      </Card>
    </>
  );
}

function DataSourceCard({ a }: { a: Agency }) {
  const { dispatch } = useStore();
  const { t, s } = useT();
  const n = PROPERTIES.filter((p) => p.agencyId === a.id).length;
  const pick = (source: DataSource) => {
    if (a.dataSource === "manual" && source === "palace" && !confirm(s(`切换到 Palace？${n} 套已有物业会按地址匹配，人工确认后以 Palace 为准，手工记录锁定。`, `Switch to Palace? ${n} existing properties will be matched by address; after confirmation Palace becomes the source and manual records lock.`))) return;
    dispatch({ type: "SET_DATA_SOURCE", agencyId: a.id, source });
  };
  const opts: { k: DataSource; title: ReactNode; desc: ReactNode }[] = [
    { k: "palace", title: "Palace", desc: t("自动同步物业、业主、租约和退租事件，平台只读。需要这家公司的 Palace 凭证。", "Auto-sync properties, owners, tenancies and move-outs; the platform reads only. Needs the agency's Palace credential.") },
    { k: "manual", title: t("手工 / CSV", "Manual / CSV"), desc: t("适合用 PropertyMe、Console 或 Palace 接口未批下来的公司。公司自己维护物业和租约，需求由物业经理手动标记。", "For agencies on PropertyMe, Console, or still waiting for Palace API access. The agency maintains properties and tenancies; managers flag demand by hand.") },
  ];
  return (
    <Card className="mb-5" title={<span className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-slate-600"><Icon name="database" className="h-4 w-4" /></span>{t("数据来源", "Data source")}</span>}
      desc={t("每家公司选一种。Palace 不是接入前提（ADR-0002）。", "One per agency. Palace isn't a prerequisite (ADR-0002).")}>
      <div className="grid gap-3 md:grid-cols-2">
        {opts.map((o) => {
          const on = a.dataSource === o.k;
          return (
            <button key={o.k} disabled={a.status === "suspended"} onClick={() => pick(o.k)} className={`rounded-lg border p-3 text-left text-sm transition ${on ? "border-brand-600 bg-brand-50/60 ring-1 ring-brand-600" : "border-slate-200 hover:border-slate-300"}`}>
              <div className="flex items-center gap-2 font-medium text-slate-900"><span className={`h-3.5 w-3.5 rounded-full border ${on ? "border-4 border-brand-600" : "border-slate-300"}`} />{o.title}</div>
              <div className="mt-1 text-xs text-slate-500">{o.desc}</div>
            </button>
          );
        })}
      </div>
      {a.dataSource === "manual" && <div className="mt-3 flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600"><span>{t("物业和租约由公司管理员、物业经理维护；平台人员只读。以后可随时切换到 Palace。", "Properties and tenancies are maintained by the agency's admin and managers; platform staff read only. Can switch to Palace later.")}</span><Btn small kind="ghost" icon="plus" onClick={() => alert(s("原型：上传 CSV → 预览与校验 → 人工抽查后确认导入", "Prototype: upload CSV → preview & validate → spot-check then confirm"))}>{t("上传 CSV", "Upload CSV")}</Btn></div>}
    </Card>
  );
}

function IntegrationCard({ a, kind }: { a: Agency; kind: IntegKind }) {
  const { dispatch } = useStore();
  const { t, s, tx } = useT();
  const it = a.integrations[kind];
  const info = INTEG_INFO[kind];
  const on = it.status !== "none";
  const unused = kind === "palace" && a.dataSource !== "palace" && !on;
  const ids = { agencyId: a.id, kind };
  const daysLeft = it.expires ? Math.round((Date.parse(it.expires) - Date.parse(TODAY)) / 86400000) : null;
  const row = (k: ReactNode, v: ReactNode) => <div className="grid grid-cols-[7.5rem_1fr] gap-3 py-2"><dt className="text-slate-500">{k}</dt><dd className="min-w-0 text-slate-800">{v}</dd></div>;
  return (
    <Card title={<span className="flex items-center gap-2"><span className="flex h-7 w-7 items-center justify-center rounded-md bg-slate-100 text-slate-600"><Icon name={info.icon} className="h-4 w-4" /></span>{INTEG_NAME[kind]}<IntegBadge status={it.status} /></span>}
      actions={on ? (
        <div className="flex gap-2">
          <Btn small kind="ghost" icon="sync" disabled={it.status === "paused"} onClick={() => dispatch({ type: "INTEG_TEST", ...ids })}>{t("测试连接", "Test")}</Btn>
          <Btn small kind="ghost" icon="key" onClick={() => dispatch({ type: "INTEG_ROTATE", ...ids })}>{kind === "trademe" ? t("重新授权", "Re-authorise") : t("轮换凭证", "Rotate")}</Btn>
        </div>
      ) : <Btn small icon="link" disabled={a.status === "suspended" || unused} onClick={() => dispatch({ type: "INTEG_CONNECT", ...ids })}>{t(...info.connect)}</Btn>}>
      <p className="mb-2 text-sm text-slate-600">{t(...info.use)}</p>
      {unused && <div className="mb-2"><Notice tone="slate" icon="info">{t("数据来源不是 Palace，暂不需要连接。", "Data source isn't Palace, so no connection is needed.")}</Notice></div>}
      {it.status === "expiring" && daysLeft != null && <div className="mb-2"><Notice tone="amber" icon="clock">{t(`授权 ${daysLeft} 天后过期。已提前 14 天邮件提醒 ${a.name} 的管理员重新授权；过期后房源推送会暂停，其他功能不受影响。`, `Authorisation expires in ${daysLeft} days. ${a.name}'s admin was emailed 14 days ahead; listing pushes pause after expiry, nothing else is affected.`)}</Notice></div>}
      {it.status === "paused" && <div className="mb-2"><Notice tone="slate" icon="pause">{t("物业公司已暂停，同步任务已停止，凭证保留。", "Agency suspended; sync stopped, credential kept.")}</Notice></div>}
      <dl className="divide-y divide-slate-100 text-sm">
        {row(t("认证方式", "Auth"), <span className="text-slate-600">{t(...info.auth)}</span>)}
        {row(t("凭证", "Credential"), on ? <span className="font-mono text-slate-700">•••• •••• •••• {it.secretTail}</span> : <span className="text-slate-400">{t("未配置", "Not set")}</span>)}
        {row(t("权限范围", "Scopes"), <div className="flex flex-wrap gap-1">{info.scopes.map((s) => <Badge key={s[0]}>{t(...s)}</Badge>)}</div>)}
        {on && row(t("签发 / 到期", "Issued / expires"), <span className="tabular-nums">{it.issued} → {it.expires ?? t("不过期（定期轮换）", "No expiry (rotate regularly)")}</span>)}
        {on && row(t("最近同步", "Last sync"), <span className="tabular-nums">{it.lastSync ?? "—"} · {t("24 小时", "24 h")} {it.events24h ?? 0} {t("条事件", "events")}{it.errors24h ? <span className="text-amber-700"> · {it.errors24h} {t("次错误", "errors")}</span> : null}</span>)}
        {on && it.lastError && row(t("最近错误", "Last error"), <span className="text-amber-700">{tx(it.lastError)}</span>)}
        {kind === "palace" && row(t("事件回调", "Webhook"), <span className="break-all font-mono text-xs text-slate-600">https://hooks.psn.nz/palace/{a.slug}</span>)}
        {on && row(t("限流", "Rate limit"), <span className="text-slate-600">{t("独立队列，每家公司单独计数，429 自动退避", "Own queue and quota per agency; auto back-off on 429")}</span>)}
      </dl>
      {on && <div className="mt-3 flex justify-end"><button onClick={() => { if (confirm(s(`断开 ${a.name} 的 ${INTEG_NAME[kind]}？凭证会从密钥库删除。`, `Disconnect ${INTEG_NAME[kind]} for ${a.name}? The credential will be deleted.`))) dispatch({ type: "INTEG_DISCONNECT", ...ids }); }} className="text-xs text-rose-600 hover:underline">{t("断开连接", "Disconnect")}</button></div>}
    </Card>
  );
}

// ---------- 成员 · 业主 · 租客 ----------
function People({ a }: { a: Agency }) {
  const { state, dispatch } = useStore();
  const { t, s, tx } = useT();
  const sc = agencyScope(a.id);
  const src = a.dataSource === "manual" ? t("手工 / CSV", "manual / CSV") : "Palace";
  const noData = sc.props.length === 0;
  const admin = a.members.find((m) => m.role === "admin" && !m.revoked);
  const revoke = (name: string, props: number) => {
    const open = props ? state.orders.filter((o) => agencyOfOrder(o) === a.id && !["Settled", "Rejected"].includes(o.status)) : [];
    const list = open.map((o) => o.id).join(", ") || s("无", "none");
    if (confirm(s(`撤销 ${name} 的成员关系？\n\n名下进行中的订单（${open.length}）：${list}\n将转给公司管理员 ${admin?.name} 再分配。历史记录仍归本公司，${name} 不再可见。`, `Revoke ${name}'s membership?\n\nOpen orders (${open.length}): ${list}\nThey move to agency admin ${admin?.name} for reassignment. History stays with the agency and is hidden from ${name}.`)))
      dispatch({ type: "MEMBER_REVOKE", agencyId: a.id, name });
  };
  return (
    <>
      <PageHeader title={t("成员 · 业主 · 租客", "Members · owners · renters")} desc={t("三类人都通过关系挂在物业公司下面：成员关系、业主关系、租约。一个人只有一个登录身份，可以和多家公司有关系。", "All three relate to an agency through a membership, an ownership or a tenancy. Each person has one login and can relate to several agencies.")} />
      <div className="space-y-5">
        <Card flush title={t("公司成员", "Agency members")} desc={t("magic link 登录，权限只覆盖本公司。离职时撤销成员关系，进行中的订单转给公司管理员。", "Magic-link sign-in; access limited to this agency. On leaving, the membership is revoked and open orders move to the agency admin.")} actions={<Btn small kind="ghost" icon="plus" onClick={() => alert(s("原型：邀请邮件里的链接只能加入这一家公司", "Prototype: the invite link only joins this agency"))}>{t("邀请成员", "Invite")}</Btn>}>
          <table className={TABLE}>
            <thead className={THEAD}><tr><th className={TH}>{t("姓名", "Name")}</th><th className={TH}>{t("角色", "Role")}</th><th className={`${TH} text-right`}>{t("负责物业", "Properties")}</th><th className={TH}>{t("最近登录", "Last seen")}</th><th className={TH} /></tr></thead>
            <tbody>{a.members.map((m) => (
              <tr key={m.name} className={`${TR} ${m.revoked ? "opacity-50" : ""}`}>
                <td className={TD}><div className="flex items-center gap-2"><Avatar name={m.name} className="h-7 w-7 text-[11px]" />{m.name}{m.revoked && <Badge className="ml-1">{t(`已撤销 ${m.revoked}`, `Revoked ${m.revoked}`)}</Badge>}</div></td>
                <td className={TD}>{m.role === "admin" ? <Badge tone="brand">{t("公司管理员", "Agency admin")}</Badge> : <Badge>{t("物业经理", "Property manager")}</Badge>}</td>
                <td className={`${TD} text-right tabular-nums`}>{m.props}</td>
                <td className={`${TD} tabular-nums text-slate-500`}>{m.lastSeen}</td>
                <td className={`${TD} text-right`}>{m.role === "manager" && !m.revoked && <button onClick={() => revoke(m.name, m.props)} className="text-xs text-rose-600 hover:underline">{t("撤销成员关系", "Revoke")}</button>}</td>
              </tr>
            ))}</tbody>
          </table>
        </Card>

        <div className="grid gap-5 xl:grid-cols-2">
          <Card flush title={t("业主", "Owners")} desc={<>{t("来源", "Source")}：{src}{t("。授权额度按物业设置", ". Authority is set per property")}</>}>
            {noData ? <div className="p-4 text-sm text-slate-400">{t("数据来源未导入，尚无数据", "Nothing imported yet")}</div> : (
              <table className={TABLE}>
                <thead className={THEAD}><tr><th className={TH}>{t("业主", "Owner")}</th><th className={`${TH} text-right`}>{t("物业", "Props")}</th><th className={`${TH} text-right`}>{t("授权额度（按物业）", "Authority (per property)")}</th></tr></thead>
                <tbody>{sc.landlords.map((id) => {
                  const l = LANDLORDS.find((x) => x.id === id)!;
                  const elsewhere = PROPERTIES.some((p) => p.landlordId === id && p.agencyId !== a.id);
                  return (
                    <tr key={id} className={TR}>
                      <td className={TD}>{l.name}{elsewhere && <Badge tone="violet" className="ml-1.5">{t("也在别家公司", "Also with another agency")}</Badge>}</td>
                      <td className={`${TD} text-right tabular-nums`}>{sc.props.filter((p) => p.landlordId === id).length}</td>
                      <td className={`${TD} text-right tabular-nums`}>{sc.props.filter((p) => p.landlordId === id).map((p) => <div key={p.id} title={p.address}>{nzd(authorityOf(p.id).amount)} <span className="text-xs text-slate-400">{tx(AUTHORITY_SOURCE[authorityOf(p.id).source])}</span></div>)}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            )}
          </Card>
          <Card flush title={t("租客", "Renters")} desc={<>{t("来源", "Source")}：{src}{t("。租约结束后可查看 90 天，过期可经物业公司申请再看", ". Access lasts 90 days after the tenancy; after that, on request via the agency")}</>}>
            {noData ? <div className="p-4 text-sm text-slate-400">{t("数据来源未导入，尚无数据", "Nothing imported yet")}</div> : (
              <table className={TABLE}>
                <thead className={THEAD}><tr><th className={TH}>{t("租客", "Renter")}</th><th className={TH}>{t("物业", "Property")}</th><th className={TH}>{t("租约到期", "Lease ends")}</th></tr></thead>
                <tbody>{sc.props.map((p) => (
                  <tr key={p.id} className={TR}>
                    <td className={`${TD} ${p.tenant.startsWith("（") ? "text-slate-400" : ""}`}>{tx(p.tenant)}</td>
                    <td className={TD}>{p.address}</td>
                    <td className={`${TD} tabular-nums text-slate-500`}>{p.tenancyEnd ?? "—"}</td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </Card>
        </div>
        <Notice tone="slate" icon="users">{t("同一个人可能同时和两家公司有关系（例如 Mei Lin 在 Harbour 和 Southern Cross 都有物业，两边的授权额度不同）。系统里她是一个登录身份、两条关系记录：她自己看到合并视图（平台品牌，每条记录标明所属公司），每家物业公司只看到和自己有关的那部分。", "One person can relate to two agencies (e.g. Mei Lin has properties with both Harbour and Southern Cross, with different authority limits). She is one login with two relationship records: she sees a combined view (platform brand, each record tagged with its agency); each agency only sees its own part.")}</Notice>
      </div>
    </>
  );
}

// ---------- 策略与品牌 ----------
function Settings({ a }: { a: Agency }) {
  const { dispatch } = useStore();
  const { t, s, sx } = useT();
  const own = SUPPLIERS.filter((x) => x.ownerAgencyId === a.id);
  const row = (k: ReactNode, v: ReactNode, hint?: ReactNode) => (
    <div className="grid grid-cols-[12rem_1fr] gap-4 py-3 text-sm"><dt className="text-slate-500">{k}</dt><dd><div className="text-slate-800">{v}</div>{hint && <div className="mt-0.5 text-xs text-slate-500">{hint}</div>}</dd></div>
  );
  return (
    <>
      <PageHeader title={t("策略与品牌", "Policies & brand")} desc={t("每家公司各自设置，由公司管理员维护；平台管理员可以代改，改动写审计日志。", "Set per agency and maintained by the agency admin; platform admins can edit on their behalf, with an audit log entry.")} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t("审批与派单", "Approvals & dispatch")}>
          <dl className="divide-y divide-slate-100">
            {row(t("默认授权额度", "Default authority"), nzd(a.defaultAuthority), t("物业在 Palace 没有支出上限、平台里也没单独设置时使用。额度按物业生效（ADR-0001）", "Used when a property has no Palace spending limit and none set in the platform. Limits apply per property (ADR-0001)"))}
            {row(t("紧急维修自动批准", "Emergency auto-approve"), `≤ ${nzd(a.emergencyAuto)}`, t("电、燃气、漏水等，先修后通知业主", "Electrical, gas, leaks: fix first, then notify the owner"))}
            {row(t("服务商范围", "Supplier pool"), a.supplierPool === "all" ? t("全部网络服务商 + 本公司自带服务商", "All network suppliers + this agency's own") : t("本公司优选名单 + 自带服务商", "Agency's preferred list + its own suppliers"), t("调度推荐时按这个范围过滤；派单、质检仍由平台负责", "Dispatch recommendations are filtered by this; the platform still dispatches and QAs"))}
          </dl>
        </Card>
        <Card title={t("品牌与通知", "Brand & notifications")}>
          <dl className="divide-y divide-slate-100">
            {row(t("品牌", "Brand"), <span className="inline-flex items-center gap-2"><Swatch a={a} className="h-6 w-6 text-[10px]" /><span className="font-mono text-xs">{a.brand}</span></span>, t("业主、租客看到的页面和邮件使用这家公司的品牌", "Pages and emails seen by owners and renters use this agency's brand"))}
            {row(t("短信发件名", "SMS sender"), <span className="font-mono">{a.smsSender}</span>)}
            {row(t("访问地址", "URL"), <span className="font-mono text-xs">{a.slug}.psn.nz</span>, t("magic link 也从这个地址发出", "Magic links are sent from this domain too"))}
          </dl>
        </Card>
      </div>
      <Card className="mt-5" flush title={t("自带服务商", "Agency suppliers")}
        desc={t("物业公司自己引入的服务商：须通过平台资质审核，只为本公司接单，由平台派单和质检，按平台价格表向业主计价（ADR-0003）。", "Suppliers brought in by the agency: vetted by the platform, work only for this agency, dispatched and QA'd by the platform, priced to owners on the platform price list (ADR-0003).")}
        actions={<Btn small kind="ghost" icon="plus" onClick={() => alert(s("原型：填写服务商信息 → 上传资质与保险 → 平台审核 → 通过后可接本公司的单", "Prototype: supplier details → upload licences & insurance → platform vetting → takes this agency's jobs once approved"))}>{t("提交新服务商", "Submit supplier")}</Btn>}>
        {own.length === 0 ? <div className="p-4 text-sm text-slate-400">{t("暂无自带服务商", "No agency suppliers yet")}</div> : (
          <table className={TABLE}>
            <thead className={THEAD}><tr><th className={TH}>{t("服务商", "Supplier")}</th><th className={TH}>{t("资质", "Credential")}</th><th className={TH}>{t("审核", "Vetting")}</th><th className={TH}>{t("计价", "Pricing")}</th><th className={TH}>{t("接单范围", "Takes jobs from")}</th><th className={TH} /></tr></thead>
            <tbody>{own.map((x) => {
              const shared = a.sharedSuppliers.includes(x.id);
              return (
                <tr key={x.id} className={TR}>
                  <td className={TD}><div className="font-medium text-slate-900">{sx(x.name)}</div><div className="text-xs text-slate-500">{x.worker} · {x.areas.join(", ")}</div></td>
                  <td className={TD}>{x.credential ? sx(x.credential) : "—"}</td>
                  <td className={TD}><Badge tone="green" dot>{t("已通过", "Approved")}</Badge><div className="text-xs text-slate-500">{t("保险至", "Insured to")} {x.insuranceUntil}</div></td>
                  <td className={TD}>{t("平台价格表", "Platform price list")}</td>
                  <td className={TD}>{shared ? <Badge tone="brand">{t("全网络", "Whole network")}</Badge> : <Badge>{t(`仅 ${a.short}`, `${a.short} only`)}</Badge>}</td>
                  <td className={`${TD} text-right`}>{!shared && <Btn small kind="ghost" onClick={() => { if (confirm(s(`${a.name} 同意把 ${x.name} 开放给其他物业公司？此操作需要公司管理员同意。`, `Does ${a.name} agree to open ${x.name} to other agencies? This needs the agency admin's consent.`))) dispatch({ type: "SUPPLIER_SHARE", agencyId: a.id, supplierId: x.id }); }}>{t("公司同意开放给网络", "Agency consents to share")}</Btn>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </Card>
      <Card className="mt-5" title={<span className="text-rose-700">{t("暂停 / 启用", "Suspend / activate")}</span>}
        actions={a.status === "suspended"
          ? <Btn small kind="ok" onClick={() => dispatch({ type: "AGENCY_STATUS", agencyId: a.id, status: "active" })}>{t("重新启用", "Activate")}</Btn>
          : <Btn small kind="danger" onClick={() => dispatch({ type: "AGENCY_STATUS", agencyId: a.id, status: "suspended" })}>{t("暂停这家公司", "Suspend agency")}</Btn>}>
        <p className="text-sm text-slate-600">{t("暂停后：同步任务停止、成员不能提交新订单、进行中的工单照常完成和结算，数据保留。", "When suspended: sync stops, members can't submit new orders, in-flight work orders still finish and settle; data is kept.")}</p>
        <p className="mt-2 text-sm text-slate-600">{t("合同终止后：90 天内公司可导出全部数据；之后删除业主和租客的个人信息（Privacy Act 2020）；订单和发票匿名后保留 7 年，用于平台账务和税务。", "After termination: the agency can export everything for 90 days; then owner and renter personal data is deleted (Privacy Act 2020); orders and invoices are kept anonymised for 7 years for the platform's accounts and tax.")}</p>
      </Card>
    </>
  );
}

// ---------- 数据隔离与审计 ----------
function Isolation({ a }: { a: Agency }) {
  const { state } = useStore();
  const { t, tx } = useT();
  const ownOrders = state.orders.filter((o) => agencyOfOrder(o) === a.id);
  const log = state.log.filter((l) => l.agencyId === a.id || (l.orderId && ownOrders.some((o) => o.id === l.orderId)));
  const access = state.access.filter((r) => r.agencyId === a.id);
  const MATRIX: [ReactNode, ReactNode][] = [
    [t("物业经理", "Property manager"), t("只看本公司：物业、业主、租客、订单", "Own agency only: properties, owners, renters, orders")],
    [t("业主", "Owner"), t("只看自己的物业；在多家公司都有物业时看到合并视图", "Own properties only; combined view across agencies")],
    [t("租客", "Renter"), t("只看自己当前租约的物业和报修", "Only the current tenancy's property and requests")],
    [t("服务商", "Supplier"), t("跨公司接单，但只看派给自己的工单；门禁信息只在开工时段可见", "Works across agencies but only sees assigned jobs; access codes only during the job window")],
    [t("平台调度 / 财务", "Platform ops / finance"), t("看全部公司，用于派单和结算；每次查看须关联工单或原因，形成访问记录", "All agencies, for dispatch and settlement; each view must cite an order or reason and leaves an access record")],
    [t("租客（退租后）", "Renter (after move-out)"), t("90 天内仍可查看终检报告等记录，之后经物业公司申请", "Can still see the final inspection etc. for 90 days, then on request via the agency")],
  ];
  return (
    <>
      <PageHeader title={t("数据隔离与审计", "Isolation & audit")} desc={t("谁能看到什么、平台人员看过什么，以及这家公司的操作记录。", "Who can see what, what platform staff viewed, and this agency's activity log.")} />
      <div className="grid gap-5 xl:grid-cols-[1fr_1fr]">
        <Card flush title={t("可见范围", "Visibility")}>
          <table className={TABLE}><tbody>{MATRIX.map(([k, v], i) => <tr key={i} className={TR}><td className={`${TD} w-40 font-medium text-slate-700`}>{k}</td><td className={`${TD} text-slate-600`}>{v}</td></tr>)}</tbody></table>
        </Card>
        <Card title={t("怎么保证隔离", "How isolation is enforced")}>
          <ul className="space-y-2.5 text-sm text-slate-600">
            {[
              t("每条业务数据都带物业公司 ID，数据库行级安全（RLS）按登录身份强制过滤，不依赖前端", "Every record carries the agency ID; database row-level security (RLS) filters by the signed-in identity, not the front end"),
              t("Palace / Trade Me 同步任务按公司拆分：各自的凭证、队列、限流和错误告警", "Palace / Trade Me sync runs per agency: own credential, queue, rate limit and alerts"),
              t("Webhook 地址按公司区分并校验签名，收到事件先确认属于哪家公司再入库", "Per-agency webhook URL with signature check; events are matched to an agency before saving"),
              t("自动化测试：用 A 公司身份请求 B 公司的每个接口，必须全部返回 404", "Automated test: request every agency-B endpoint as agency A; all must return 404"),
            ].map((x, i) => <li key={i} className="flex gap-2"><Icon name="checkCircle" className="mt-0.5 h-4 w-4 text-emerald-600" /><span>{x}</span></li>)}
          </ul>
        </Card>
      </div>
      <Card className="mt-5" flush title={<>{t("访问记录", "Access records")} <span className="ml-1 font-normal text-slate-400">{a.name} · {access.length}</span></>}
        desc={t("平台人员查看这家公司客户数据的记录。公司管理员在自己的后台也能看到这张表。", "Platform staff views of this agency's client data. The agency admin sees this same table in their own console.")}>
        {access.length === 0 ? <div className="p-4 text-sm text-slate-400">{t("暂无记录", "No entries")}</div> : (
          <table className={TABLE}>
            <thead className={THEAD}><tr><th className={TH}>{t("时间", "Time")}</th><th className={TH}>{t("查看人", "Viewed by")}</th><th className={TH}>{t("原因", "Reason")}</th><th className={TH}>{t("订单", "Order")}</th></tr></thead>
            <tbody>{access.map((r, i) => (
              <tr key={i} className={TR}>
                <td className={`${TD} whitespace-nowrap font-mono text-xs text-slate-500`}>{r.t}</td>
                <td className={`${TD} whitespace-nowrap text-brand-700`}>{tx(r.who)}</td>
                <td className={`${TD} text-slate-700`}>{tx(r.reason)}</td>
                <td className={`${TD} font-mono text-xs text-slate-500`}>{r.orderId ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Card>
      <Card className="mt-5" flush title={<>{t("审计日志", "Audit log")} <span className="ml-1 font-normal text-slate-400">{a.name} · {log.length}</span></>}>
        {log.length === 0 ? <div className="p-4 text-sm text-slate-400">{t("暂无记录", "No entries")}</div> : (
          <table className={TABLE}>
            <thead className={THEAD}><tr><th className={TH}>{t("时间", "Time")}</th><th className={TH}>{t("操作人", "Actor")}</th><th className={TH}>{t("内容", "Event")}</th><th className={TH}>{t("订单", "Order")}</th></tr></thead>
            <tbody>{log.map((l, i) => (
              <tr key={i} className={TR}>
                <td className={`${TD} whitespace-nowrap font-mono text-xs text-slate-500`}>{l.t}</td>
                <td className={`${TD} whitespace-nowrap text-brand-700`}>{tx(l.actor)}</td>
                <td className={`${TD} text-slate-700`}>{tx(l.text)}</td>
                <td className={`${TD} font-mono text-xs text-slate-500`}>{l.orderId ?? "—"}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </Card>
      <div className="mt-3 text-xs text-slate-400">{t(`这家公司当前订单：${ownOrders.map((o) => `${o.id}（${orderPhase(o)}）`).join("、") || "无"}`, `This agency's orders: ${ownOrders.map((o) => `${o.id} (${orderPhase(o)})`).join(", ") || "none"}`)}</div>
    </>
  );
}
