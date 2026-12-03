// PROTOTYPE — 平台后台：多租户（物业公司）管理。
// 平台的“租户”是物业公司：每家公司有自己的 Palace / Trade Me 凭证、成员、业主、租客和策略，数据彼此隔离。
import { useState, type ReactNode } from "react";
import { useT } from "./i18n";
import {
  INTEG_NAME, LANDLORDS, PROPERTIES, TODAY, agencyOfOrder, orderPhase, useStore,
  type Agency, type IntegKind, type IntegStatus,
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
const needsAttention = (a: Agency) => a.status !== "suspended" && (Object.values(a.integrations).some((i) => i.status === "expiring" || i.status === "error") || a.integrations.palace.status === "none");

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
      subtitle={t("多租户管理", "Multi-tenant management")}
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
      <PageHeader title={t("物业公司（租户）", "Agencies (tenants)")}
        desc={t("每家物业公司是一个独立租户：自己的 Palace / Trade Me 凭证、成员、业主、租客和审批策略。平台调度、服务商、财务跨公司共享。", "Each agency is a separate tenant with its own Palace / Trade Me credentials, members, owners, tenants and approval policy. Dispatch, suppliers and finance are shared across agencies.")}
        actions={<Btn icon="plus" onClick={() => alert(s("原型：新建物业公司 → 填基本信息与合同 → 创建管理员 → 管理员自行连接 Palace", "Prototype: new agency → details & contract → create admin → the admin connects Palace"))}>{t("新增物业公司", "Add agency")}</Btn>} />
      <div className="mb-6 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat icon="building" label={t("物业公司", "Agencies")} value={state.agencies.length} hint={t(`${active} 家运营中`, `${active} active`)} />
        <Stat icon="home" label={t("在管物业（原型数据）", "Properties (mock)")} value={PROPERTIES.length} hint={t("从各公司 Palace 同步", "Synced from each agency's Palace")} />
        <Stat icon="clipboard" label={t("进行中订单", "Open orders")} value={live.length} hint={t("跨所有物业公司", "Across all agencies")} />
        <Stat icon="plug" label={t("集成待处理", "Integration alerts")} value={state.agencies.filter(needsAttention).length} tone="text-amber-600" hint={t("凭证将过期、未连接或同步出错的公司", "Agencies with expiring, missing or failing credentials")} />
      </div>
      <Card flush>
        <table className={TABLE}>
          <thead className={THEAD}><tr>
            <th className={TH}>{t("物业公司", "Agency")}</th><th className={TH}>{t("状态", "Status")}</th>
            <th className={`${TH} text-right`}>{t("物业", "Props")}</th><th className={`${TH} text-right`}>{t("业主", "Owners")}</th><th className={`${TH} text-right`}>{t("租客", "Tenants")}</th><th className={`${TH} text-right`}>{t("成员", "Members")}</th>
            <th className={TH}>Palace</th><th className={TH}>Trade Me</th><th className={`${TH} text-right`}>{t("已批准金额", "Approved")}</th><th className={TH} />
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
                  <td className={TD}><IntegBadge status={a.integrations.palace.status} /></td>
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
  const palace = a.integrations.palace.status !== "none";
  const steps: { done: boolean; label: ReactNode; hint: ReactNode; go?: Tab }[] = [
    { done: true, label: t("签约，填写公司信息与计费方案", "Contract signed, company details & pricing"), hint: a.since },
    { done: true, label: t("创建公司管理员账号（magic link 邀请）", "Create the agency admin (magic-link invite)"), hint: a.members[0]?.name },
    { done: palace, label: t("连接 Palace（用这家公司自己的 API 凭证）", "Connect Palace (with the agency's own API credential)"), hint: palace ? t("已连接", "Connected") : t("等待公司管理员授权", "Waiting for the agency admin"), go: "integrations" },
    { done: false, label: t("首次同步：物业、业主、租约，人工抽查后确认导入", "First sync: properties, owners, tenancies; spot-check then confirm"), hint: palace ? t("同步中：发现 112 套物业、87 位业主", "Syncing: 112 properties, 87 owners found") : "—" },
    { done: false, label: t("邀请物业经理，分配负责的物业", "Invite managers and assign portfolios"), hint: "—", go: "people" },
    { done: true, label: t("设置默认授权额度、品牌与短信发件名", "Set default authority, branding and SMS sender"), hint: `${nzd(a.defaultAuthority)} · ${a.smsSender}`, go: "settings" },
    { done: false, label: t("Trade Me 授权（可选，房源上架用）", "Trade Me authorisation (optional, for listings)"), hint: t("可上线后再做", "Can wait until after go-live"), go: "integrations" },
  ];
  const n = steps.filter((s) => s.done).length;
  return (
    <Card className="mt-6" title={<span className="flex items-center gap-2"><Swatch a={a} className="h-6 w-6 text-[10px]" />{t(`接入进度：${a.name}`, `Onboarding: ${a.name}`)}</span>}
      desc={t("新物业公司上线前的检查清单。Palace 连上之前，这家公司的经理、业主、租客都看不到数据。", "Go-live checklist. Until Palace is connected, this agency's managers, owners and tenants see no data.")}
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

function IntegrationCard({ a, kind }: { a: Agency; kind: IntegKind }) {
  const { dispatch } = useStore();
  const { t, s, tx } = useT();
  const it = a.integrations[kind];
  const info = INTEG_INFO[kind];
  const on = it.status !== "none";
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
      ) : <Btn small icon="link" disabled={a.status === "suspended"} onClick={() => dispatch({ type: "INTEG_CONNECT", ...ids })}>{t(...info.connect)}</Btn>}>
      <p className="mb-2 text-sm text-slate-600">{t(...info.use)}</p>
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
  const { t, s, tx } = useT();
  const sc = agencyScope(a.id);
  return (
    <>
      <PageHeader title={t("成员 · 业主 · 租客", "Members · owners · tenants")} desc={t("三类人都挂在物业公司下面。物业经理是公司员工；业主和租客从这家公司的 Palace 同步，只在这家公司范围内可见。", "All three belong to an agency. Managers are staff; owners and tenants are synced from that agency's Palace and only visible within it.")} />
      <div className="space-y-5">
        <Card flush title={t("公司成员", "Agency members")} desc={t("magic link 登录，权限只覆盖本公司", "Magic-link sign-in; access limited to this agency")} actions={<Btn small kind="ghost" icon="plus" onClick={() => alert(s("原型：邀请邮件里的链接只能加入这一家公司", "Prototype: the invite link only joins this agency"))}>{t("邀请成员", "Invite")}</Btn>}>
          <table className={TABLE}>
            <thead className={THEAD}><tr><th className={TH}>{t("姓名", "Name")}</th><th className={TH}>{t("角色", "Role")}</th><th className={`${TH} text-right`}>{t("负责物业", "Properties")}</th><th className={TH}>{t("最近登录", "Last seen")}</th></tr></thead>
            <tbody>{a.members.map((m) => (
              <tr key={m.name} className={TR}>
                <td className={TD}><div className="flex items-center gap-2"><Avatar name={m.name} className="h-7 w-7 text-[11px]" />{m.name}</div></td>
                <td className={TD}>{m.role === "admin" ? <Badge tone="brand">{t("公司管理员", "Agency admin")}</Badge> : <Badge>{t("物业经理", "Property manager")}</Badge>}</td>
                <td className={`${TD} text-right tabular-nums`}>{m.props}</td>
                <td className={`${TD} tabular-nums text-slate-500`}>{m.lastSeen}</td>
              </tr>
            ))}</tbody>
          </table>
        </Card>

        <div className="grid gap-5 xl:grid-cols-2">
          <Card flush title={t("业主", "Owners")} desc={t("来源：Palace 业主档案", "Source: Palace owner records")}>
            {sc.landlords.length === 0 ? <div className="p-4 text-sm text-slate-400">{t("Palace 未连接，尚无数据", "Palace not connected; no data yet")}</div> : (
              <table className={TABLE}>
                <thead className={THEAD}><tr><th className={TH}>{t("业主", "Owner")}</th><th className={`${TH} text-right`}>{t("物业", "Props")}</th><th className={`${TH} text-right`}>{t("授权额度", "Authority")}</th></tr></thead>
                <tbody>{sc.landlords.map((id) => {
                  const l = LANDLORDS.find((x) => x.id === id)!;
                  const elsewhere = PROPERTIES.some((p) => p.landlordId === id && p.agencyId !== a.id);
                  return (
                    <tr key={id} className={TR}>
                      <td className={TD}>{l.name}{elsewhere && <Badge tone="violet" className="ml-1.5">{t("也在别家公司", "Also with another agency")}</Badge>}</td>
                      <td className={`${TD} text-right tabular-nums`}>{sc.props.filter((p) => p.landlordId === id).length}</td>
                      <td className={`${TD} text-right tabular-nums`}>{nzd(l.authorityLimit)}</td>
                    </tr>
                  );
                })}</tbody>
              </table>
            )}
          </Card>
          <Card flush title={t("租客", "Tenants")} desc={t("来源：Palace 租约；租约结束 90 天后停止访问", "Source: Palace tenancies; access ends 90 days after the tenancy")}>
            {sc.props.length === 0 ? <div className="p-4 text-sm text-slate-400">{t("Palace 未连接，尚无数据", "Palace not connected; no data yet")}</div> : (
              <table className={TABLE}>
                <thead className={THEAD}><tr><th className={TH}>{t("租客", "Tenant")}</th><th className={TH}>{t("物业", "Property")}</th><th className={TH}>{t("租约到期", "Lease ends")}</th></tr></thead>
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
        <Notice tone="slate" icon="users">{t("同一个人可能同时和两家公司有关系（例如 Mei Lin 在 Harbour 和 Southern Cross 都有物业）。系统里她是一个登录身份、两条关系记录：她自己看到合并视图，每家物业公司只看到和自己有关的那部分。", "One person can relate to two agencies (e.g. Mei Lin has properties with both Harbour and Southern Cross). She is one login with two relationship records: she sees a combined view, each agency only sees its own part.")}</Notice>
      </div>
    </>
  );
}

// ---------- 策略与品牌 ----------
function Settings({ a }: { a: Agency }) {
  const { dispatch } = useStore();
  const { t } = useT();
  const row = (k: ReactNode, v: ReactNode, hint?: ReactNode) => (
    <div className="grid grid-cols-[12rem_1fr] gap-4 py-3 text-sm"><dt className="text-slate-500">{k}</dt><dd><div className="text-slate-800">{v}</div>{hint && <div className="mt-0.5 text-xs text-slate-500">{hint}</div>}</dd></div>
  );
  return (
    <>
      <PageHeader title={t("策略与品牌", "Policies & brand")} desc={t("每家公司各自设置，由公司管理员维护；平台管理员可以代改，改动写审计日志。", "Set per agency and maintained by the agency admin; platform admins can edit on their behalf, with an audit log entry.")} />
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title={t("审批与派单", "Approvals & dispatch")}>
          <dl className="divide-y divide-slate-100">
            {row(t("默认业主授权额度", "Default owner authority"), nzd(a.defaultAuthority), t("新业主的默认值，业主可以自己调整", "Default for new owners; owners can change it"))}
            {row(t("紧急维修自动批准", "Emergency auto-approve"), `≤ ${nzd(a.emergencyAuto)}`, t("电、燃气、漏水等，先修后通知业主", "Electrical, gas, leaks: fix first, then notify the owner"))}
            {row(t("服务商范围", "Supplier pool"), a.supplierPool === "all" ? t("全平台服务商", "All platform suppliers") : t("仅本公司优选名单", "Agency's preferred list only"), t("调度推荐时按这家公司的名单过滤", "Dispatch recommendations are filtered by this list"))}
          </dl>
        </Card>
        <Card title={t("品牌与通知", "Brand & notifications")}>
          <dl className="divide-y divide-slate-100">
            {row(t("品牌", "Brand"), <span className="inline-flex items-center gap-2"><Swatch a={a} className="h-6 w-6 text-[10px]" /><span className="font-mono text-xs">{a.brand}</span></span>, t("业主、租客看到的页面和邮件使用这家公司的品牌", "Pages and emails seen by owners and tenants use this agency's brand"))}
            {row(t("短信发件名", "SMS sender"), <span className="font-mono">{a.smsSender}</span>)}
            {row(t("访问地址", "URL"), <span className="font-mono text-xs">{a.slug}.psn.nz</span>, t("magic link 也从这个地址发出", "Magic links are sent from this domain too"))}
          </dl>
        </Card>
      </div>
      <Card className="mt-5" title={<span className="text-rose-700">{t("暂停 / 启用", "Suspend / activate")}</span>}
        actions={a.status === "suspended"
          ? <Btn small kind="ok" onClick={() => dispatch({ type: "AGENCY_STATUS", agencyId: a.id, status: "active" })}>{t("重新启用", "Activate")}</Btn>
          : <Btn small kind="danger" onClick={() => dispatch({ type: "AGENCY_STATUS", agencyId: a.id, status: "suspended" })}>{t("暂停这家公司", "Suspend agency")}</Btn>}>
        <p className="text-sm text-slate-600">{t("暂停后：同步任务停止、成员不能提交新订单、进行中的工单照常完成和结算。数据不删除；合同终止后按约定期限导出并清除。", "When suspended: sync stops, members can't submit new orders, in-flight work orders still finish and settle. Data is kept; after termination it's exported and purged on the agreed schedule.")}</p>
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
  const MATRIX: [ReactNode, ReactNode][] = [
    [t("物业经理", "Property manager"), t("只看本公司：物业、业主、租客、订单", "Own agency only: properties, owners, tenants, orders")],
    [t("业主", "Owner"), t("只看自己的物业；在多家公司都有物业时看到合并视图", "Own properties only; combined view across agencies")],
    [t("租客", "Tenant"), t("只看自己当前租约的物业和报修", "Only the current tenancy's property and requests")],
    [t("服务商", "Supplier"), t("跨公司接单，但只看派给自己的工单；门禁信息只在开工时段可见", "Works across agencies but only sees assigned jobs; access codes only during the job window")],
    [t("平台调度 / 财务", "Platform ops / finance"), t("看全部公司，用于派单和结算；每次查看客户数据都留痕", "All agencies, for dispatch and settlement; every view of client data is logged")],
  ];
  return (
    <>
      <PageHeader title={t("数据隔离与审计", "Isolation & audit")} desc={t("谁能看到什么，以及这家公司的操作记录。", "Who can see what, and this agency's activity log.")} />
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
