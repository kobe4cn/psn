// PROTOTYPE — throwaway. In-memory mock data + reducer for the role-portal prototype.
// Nothing here is persisted; refresh resets everything.
import { createContext, useContext, useReducer, type Dispatch, type ReactNode } from "react";
import { enOf, type Txt } from "./i18n";

export const TODAY = "2026-12-03";
export const GST = 0.15;
export const THIRD_PARTY_FEE = 0.12;
export const LABOUR_RATE = 85; // 对客人工单价 / 小时
export const LABOUR_COST = 45; // 自营人工成本 / 小时
export const REWORK_COST = 40;
export const PACKAGE_FEE = 57; // Rent Ready 协调与统一验收
export const COORD_LABEL = "套餐协调与统一验收报告";

// ---------- 主数据 ----------
export type Category = "检查" | "清洁" | "园艺" | "维修" | "摄影";

export interface Sku {
  id: string;
  name: string;
  category: Category;
  price: number;
  selfCost: number;
  hours: number;
  includes: string[];
  excludes: string[];
  checklist: string[];
}

export const SKUS: Record<string, Sku> = {
  INSPECT: {
    id: "INSPECT", name: "退租终检（对照入住报告）", category: "检查", price: 149, selfCost: 80, hours: 1.5,
    includes: ["对照入住检查报告逐间检查", "带时间戳的照片记录", "损坏与清洁问题清单", "钥匙、遥控器与水电表读数核对"],
    excludes: ["责任判定（由物业经理决定）", "押金索赔与仲裁材料提交"],
    checklist: ["对照入住报告逐间检查", "拍摄带时间戳照片", "记录损坏与清洁问题", "钥匙与遥控器核对", "水电表读数"],
  },
  "CLN-2BR": {
    id: "CLN-2BR", name: "两居室退租深度清洁", category: "清洁", price: 299, selfCost: 185, hours: 4,
    includes: ["厨房台面及烤箱除油", "卫浴除垢", "全屋吸尘拖地", "窗户内侧及窗轨", "橱柜内部"],
    excludes: ["地毯蒸汽清洗", "外墙及高处窗户", "霉菌处理"],
    checklist: ["厨房/烤箱", "卫生间/淋浴", "全屋地面", "窗户内侧及窗轨", "橱柜内部", "垃圾清运"],
  },
  "CLN-3BR": {
    id: "CLN-3BR", name: "三居室退租深度清洁", category: "清洁", price: 399, selfCost: 245, hours: 5.5,
    includes: ["厨房台面及烤箱除油", "卫浴除垢（2间）", "全屋吸尘拖地", "窗户内侧及窗轨", "橱柜内部"],
    excludes: ["地毯蒸汽清洗", "外墙及高处窗户", "霉菌处理"],
    checklist: ["厨房/烤箱", "卫生间×2", "全屋地面", "窗户内侧及窗轨", "橱柜内部", "垃圾清运"],
  },
  LAWN: {
    id: "LAWN", name: "草坪修剪及修边", category: "园艺", price: 55, selfCost: 30, hours: 1,
    includes: ["前后院割草", "步道修边", "草屑清理"], excludes: ["绿篱修剪", "园艺垃圾外运"],
    checklist: ["前院草坪", "后院草坪", "步道修边", "草屑清理"],
  },
  PHOTO: {
    id: "PHOTO", name: "房源专业摄影", category: "摄影", price: 199, selfCost: 120, hours: 1.5,
    includes: ["20 张精修照片", "平面图草图"], excludes: ["无人机航拍", "视频"],
    checklist: ["客厅/餐厅", "厨房", "所有卧室", "卫浴", "外观"],
  },
  "MNT-CALL": {
    id: "MNT-CALL", name: "维修上门评估", category: "维修", price: 89, selfCost: 55, hours: 1,
    includes: ["上门诊断", "30 分钟内小修", "维修评估报告"], excludes: ["材料费", "持证电工/燃气工作"],
    checklist: ["问题诊断", "照片记录", "小修完成或出具后续报价"],
  },
  GUTTER: {
    id: "GUTTER", name: "屋檐排水槽清理（含落水管）", category: "维修", price: 340, selfCost: 190, hours: 3,
    includes: ["单层排水槽清理", "落水管疏通", "检查报告"], excludes: ["二层以上需脚手架", "排水槽更换"],
    checklist: ["排水槽清理", "落水管疏通", "冲水测试", "检查照片"],
  },
  REPAIR: {
    id: "REPAIR", name: "维修工单（人工报价）", category: "维修", price: 0, selfCost: 0, hours: 2,
    includes: ["按报价范围维修"], excludes: ["报价范围外的追加项目（需新报价版本）"],
    checklist: ["确认故障点", "维修/更换部件", "功能测试", "现场清理"],
  },
};

export interface Supplier {
  id: string;
  name: string;
  worker: string;
  selfOp: boolean;
  categories: Category[];
  areas: string[];
  insuranceUntil: string;
  credential?: string;
  rating: number;
  scores: { price: number; quality: number; availability: number; distance: number; ontime: number; expertise: number };
  /** 自带服务商：由某家物业公司引入，只为该公司接单（ADR-0003） */
  ownerAgencyId?: string;
}

const CENTRAL = ["Mt Eden", "Epsom", "Sandringham", "Ponsonby", "Grey Lynn", "Takapuna"];

export const SUPPLIERS: Supplier[] = [
  { id: "S1", name: "自营清洁队", worker: "Mere Tane", selfOp: true, categories: ["清洁"], areas: ["Mt Eden", "Epsom", "Sandringham", "Grey Lynn", "Ponsonby"], insuranceUntil: "2027-06-30", rating: 4.8, scores: { price: 92, quality: 88, availability: 70, distance: 90, ontime: 96, expertise: 85 } },
  { id: "S2", name: "Sparkle Clean Ltd", worker: "Priya Patel", selfOp: false, categories: ["清洁"], areas: ["Mt Eden", "Takapuna", "Ponsonby", "Epsom", "Sandringham"], insuranceUntil: "2027-02-15", rating: 4.5, scores: { price: 75, quality: 82, availability: 95, distance: 70, ontime: 88, expertise: 80 } },
  { id: "S8", name: "North Shore Cleaners", worker: "Ben Hall", selfOp: false, categories: ["清洁"], areas: ["Takapuna", "Devonport"], insuranceUntil: "2027-04-01", rating: 4.6, scores: { price: 80, quality: 85, availability: 90, distance: 40, ontime: 90, expertise: 80 } },
  { id: "S3", name: "GreenEdge Gardens", worker: "Tom Rangi", selfOp: false, categories: ["园艺"], areas: CENTRAL, insuranceUntil: "2027-03-01", rating: 4.7, scores: { price: 85, quality: 85, availability: 90, distance: 80, ontime: 92, expertise: 85 } },
  { id: "S4", name: "自营维修 Ravi", worker: "Ravi Kumar", selfOp: true, categories: ["维修"], areas: CENTRAL, insuranceUntil: "2027-08-01", credential: "通用维修（非持证电工/水管工）", rating: 4.6, scores: { price: 90, quality: 80, availability: 60, distance: 85, ontime: 90, expertise: 70 } },
  { id: "S5", name: "FixIt Handyman", worker: "Jake Moore", selfOp: false, categories: ["维修"], areas: CENTRAL, insuranceUntil: "2026-11-30", rating: 4.2, scores: { price: 95, quality: 70, availability: 95, distance: 85, ontime: 75, expertise: 65 } },
  { id: "S6", name: "Kiwi Plumbing", worker: "Sam Lee", selfOp: false, categories: ["维修"], areas: CENTRAL, insuranceUntil: "2027-05-20", credential: "持证水管工 (PGDB)", rating: 4.9, scores: { price: 68, quality: 92, availability: 80, distance: 75, ontime: 92, expertise: 96 } },
  { id: "S10", name: "Shore Sparks Electrical", worker: "Kahu Wilson", selfOp: false, ownerAgencyId: "A2", categories: ["维修"], areas: ["Takapuna", "Devonport", "Ponsonby"], insuranceUntil: "2027-07-31", credential: "持证电工 (EWRB)", rating: 4.8, scores: { price: 78, quality: 90, availability: 85, distance: 80, ontime: 93, expertise: 92 } },
  { id: "S9", name: "自营检查员", worker: "Hana Wright", selfOp: true, categories: ["检查"], areas: CENTRAL, insuranceUntil: "2027-09-30", rating: 4.8, scores: { price: 90, quality: 90, availability: 75, distance: 85, ontime: 95, expertise: 88 } },
  { id: "S7", name: "LensUp Photo", worker: "Ana Silva", selfOp: false, categories: ["摄影"], areas: CENTRAL, insuranceUntil: "2027-01-31", rating: 4.9, scores: { price: 80, quality: 92, availability: 75, distance: 85, ontime: 95, expertise: 90 } },
];

export const WEIGHTS = { price: 25, quality: 20, availability: 20, distance: 15, ontime: 10, expertise: 10 } as const;
export const WEIGHT_LABEL: Record<keyof typeof WEIGHTS, string> = { price: "价格", quality: "质量", availability: "可用性", distance: "距离", ontime: "准时", expertise: "专业" };

export interface Landlord { id: string; name: string }
export const LANDLORDS: Landlord[] = [
  { id: "L1", name: "Sarah Chen" },
  { id: "L2", name: "David Smith" },
  { id: "L3", name: "Mei Lin" },
  { id: "L4", name: "Grace Liu" },
];

export interface Property {
  id: string; agencyId: string; address: string; suburb: string; bedrooms: 2 | 3; landlordId: string;
  tenant: string; tenancyEnd?: string; lockbox: string; nextTrigger?: string;
  /** 授权额度按物业设置（ADR-0001）：palace = 来自 Palace 支出上限（只读），platform = 在平台里设置。没有则取物业公司默认额度 */
  authority?: { amount: number; source: "palace" | "platform" };
}
export const PROPERTIES: Property[] = [
  { id: "P1", agencyId: "A1", address: "12 Kauri Road", suburb: "Mt Eden", bedrooms: 3, landlordId: "L1", tenant: "Aroha Ngata", tenancyEnd: "2026-12-20", lockbox: "4721", nextTrigger: "退租 12-20 → 终检 + Rent Ready（01-05 前完工）", authority: { amount: 300, source: "palace" } },
  { id: "P2", agencyId: "A1", address: "5/88 Dominion Road", suburb: "Mt Eden", bedrooms: 2, landlordId: "L2", tenant: "James Wilson", lockbox: "1180", authority: { amount: 500, source: "palace" } },
  { id: "P3", agencyId: "A1", address: "41 Lake Road", suburb: "Takapuna", bedrooms: 3, landlordId: "L1", tenant: "Chen Wei", lockbox: "9034", nextTrigger: "巡检异常：排水槽" },
  { id: "P4", agencyId: "A1", address: "7 Owens Road", suburb: "Epsom", bedrooms: 2, landlordId: "L3", tenant: "（空置）", lockbox: "5512", authority: { amount: 300, source: "platform" } },
  { id: "P5", agencyId: "A1", address: "23 Richmond Road", suburb: "Ponsonby", bedrooms: 2, landlordId: "L2", tenant: "Olivia Brown", lockbox: "2209", authority: { amount: 500, source: "palace" } },
  { id: "P6", agencyId: "A1", address: "9 Sandringham Road", suburb: "Sandringham", bedrooms: 3, landlordId: "L3", tenant: "（空置）", lockbox: "7765" },
  { id: "P7", agencyId: "A1", address: "3 Ash Street", suburb: "Grey Lynn", bedrooms: 2, landlordId: "L1", tenant: "Noah Williams", lockbox: "3321", nextTrigger: "Healthy Homes 合规复核 2027-01-15", authority: { amount: 300, source: "palace" } },
  { id: "P8", agencyId: "A1", address: "18 Hurstmere Road", suburb: "Takapuna", bedrooms: 3, landlordId: "L2", tenant: "Emma Taylor", tenancyEnd: "2027-01-31", lockbox: "6610", nextTrigger: "例行巡检 12-10", authority: { amount: 500, source: "palace" } },
  // 第二家物业公司 Southern Cross Rentals 的物业。Mei Lin 在两家公司都有物业，两边的授权额度不同（ADR-0001）。
  { id: "P9", agencyId: "A2", address: "14 Victoria Road", suburb: "Takapuna", bedrooms: 3, landlordId: "L4", tenant: "Liam Scott", lockbox: "8842", nextTrigger: "巡检异常：排水槽" },
  { id: "P10", agencyId: "A2", address: "2/60 Lake Road", suburb: "Takapuna", bedrooms: 2, landlordId: "L4", tenant: "Sophie Martin", lockbox: "1907", authority: { amount: 400, source: "palace" } },
  { id: "P11", agencyId: "A2", address: "31 Ponsonby Road", suburb: "Ponsonby", bedrooms: 2, landlordId: "L3", tenant: "Ethan Clarke", tenancyEnd: "2027-02-28", lockbox: "4410", authority: { amount: 600, source: "palace" } },
];

export const prop = (id: string) => PROPERTIES.find((p) => p.id === id)!;
export const supplier = (id?: string) => SUPPLIERS.find((s) => s.id === id);
export const landlordOf = (propertyId: string) => LANDLORDS.find((l) => l.id === prop(propertyId).landlordId)!;

// ---------- 物业公司（Agency） ----------
// 平台按物业公司隔离数据：物业、业主关系、租客、成员、数据来源与凭证都归属到某一家物业公司。术语见 GLOSSARY.md。
export type IntegKind = "palace" | "trademe";
export type IntegStatus = "connected" | "expiring" | "error" | "none" | "paused";
export interface Integration {
  status: IntegStatus; secretTail?: string; issued?: string; expires?: string;
  lastSync?: string; events24h?: number; errors24h?: number; lastCheck?: string; lastError?: Txt;
}
export interface Member { name: string; role: "admin" | "manager"; props: number; lastSeen: string; revoked?: string }
/** 数据来源（ADR-0002）：Palace，或手工 / CSV；none = 还没选 */
export type DataSource = "palace" | "manual" | "none";
export type AgencyStatus = "active" | "onboarding" | "suspended";
export interface Agency {
  id: string; name: string; short: string; region: string; status: AgencyStatus; since: string;
  slug: string; brand: string; smsSender: string; defaultAuthority: number; emergencyAuto: number;
  supplierPool: "all" | "preferred"; members: Member[]; integrations: Record<IntegKind, Integration>;
  dataSource: DataSource;
  /** 本公司同意转为网络服务商的自带服务商（ADR-0003） */
  sharedSuppliers: string[];
}

const AGENCY_SEED: Agency[] = [
  {
    id: "A1", name: "Harbour Property Mgmt", short: "Harbour", region: "Auckland Central", status: "active", since: "2026-10-15",
    slug: "harbour", brand: "#0F766E", smsSender: "HarbourPM", defaultAuthority: 300, emergencyAuto: 500, supplierPool: "all", dataSource: "palace", sharedSuppliers: [],
    members: [
      { name: "Rachel Moore", role: "admin", props: 0, lastSeen: "12-02 17:40" },
      { name: "Lisa Park", role: "manager", props: 8, lastSeen: "12-03 08:20" },
      { name: "Tom Reid", role: "manager", props: 0, lastSeen: "11-30 16:05" },
    ],
    integrations: {
      palace: { status: "connected", secretTail: "7F3A", issued: "2026-10-15", lastSync: "12-03 08:12", events24h: 14, errors24h: 0, lastCheck: "12-03 08:12" },
      trademe: { status: "connected", secretTail: "K29D", issued: "2026-10-20", expires: "2027-10-20", lastSync: "12-02 21:00", events24h: 2, errors24h: 0, lastCheck: "12-02 21:00" },
    },
  },
  {
    id: "A2", name: "Southern Cross Rentals", short: "Southern Cross", region: "North Shore", status: "active", since: "2026-11-20",
    slug: "southern-cross", brand: "#7C3AED", smsSender: "SXRentals", defaultAuthority: 250, emergencyAuto: 400, supplierPool: "preferred", dataSource: "palace", sharedSuppliers: [],
    members: [
      { name: "Ben Carter", role: "admin", props: 3, lastSeen: "12-03 07:55" },
      { name: "Ana Fifita", role: "manager", props: 0, lastSeen: "12-01 10:12" },
    ],
    integrations: {
      palace: { status: "connected", secretTail: "B81C", issued: "2026-11-20", lastSync: "12-03 08:05", events24h: 6, errors24h: 1, lastCheck: "12-03 08:05", lastError: ["12-03 03:00 一次 429 限流，已自动退避重试成功", "12-03 03:00 one 429 rate-limit, retried with back-off"] },
      trademe: { status: "expiring", secretTail: "Q4M8", issued: "2025-12-09", expires: "2026-12-09", lastSync: "12-01 20:00", events24h: 0, errors24h: 0, lastCheck: "12-01 20:00" },
    },
  },
  {
    id: "A3", name: "Kowhai Realty", short: "Kowhai", region: "West Auckland", status: "onboarding", since: "2026-12-01",
    slug: "kowhai", brand: "#B45309", smsSender: "KowhaiPM", defaultAuthority: 300, emergencyAuto: 500, supplierPool: "all", dataSource: "none", sharedSuppliers: [],
    members: [{ name: "Priya Shah", role: "admin", props: 0, lastSeen: "12-01 14:30" }],
    integrations: { palace: { status: "none" }, trademe: { status: "none" } },
  },
];

export const MANAGERS = [
  { id: "M1", name: "Lisa Park", agencyId: "A1" },
  { id: "M2", name: "Ben Carter", agencyId: "A2" },
];

export const agencyOfProp = (propertyId: string) => prop(propertyId).agencyId;
export const agencyOfOrder = (o: { propertyId: string }) => prop(o.propertyId).agencyId;
export const agencyById = (s: State, id: string) => s.agencies.find((a) => a.id === id)!;

/** 授权额度取值顺序：Palace（只读）→ 平台设置 → 物业公司默认额度（ADR-0001） */
export function authorityOf(propertyId: string): { amount: number; source: "palace" | "platform" | "default" } {
  const p = prop(propertyId);
  return p.authority ?? { amount: AGENCY_SEED.find((a) => a.id === p.agencyId)!.defaultAuthority, source: "default" };
}
export const AUTHORITY_SOURCE: Record<"palace" | "platform" | "default", Txt> = {
  palace: ["来自 Palace", "From Palace"], platform: ["平台设置", "Set in platform"], default: ["公司默认", "Agency default"],
};

const landlordActor = (propertyId: string): Txt => [`业主 ${landlordOf(propertyId).name}`, `Landlord ${landlordOf(propertyId).name}`];

// ---------- 交易数据 ----------
export type WOStatus = "Unassigned" | "Assigned" | "Scheduled" | "InProgress" | "PendingQA" | "Rework" | "Completed";
export type OrderStatus = "Demand" | "Quoted" | "PendingApproval" | "Approved" | "Rejected" | "Settled";
export type Phase = Exclude<OrderStatus, "Approved"> | "Approved" | "Assigned" | "Scheduled" | "InProgress" | "PendingQA" | "Rework" | "Completed";

export interface QuoteLine { label: Txt; amount: number; skuId?: string }
export interface Quote {
  version: number; lines: QuoteLine[]; subtotal: number; gst: number; total: number;
  validUntil: string; createdBy: string; manual?: boolean; estCost?: number;
}

export interface WorkOrder {
  id: string; skuId: string; label: Txt; amount: number; estCost: number;
  status: WOStatus; supplierId?: string; slot?: string; dependsOn: string[];
  checklist: { item: string; done: boolean }[];
  photos: { before: number; after: number };
  hours?: number; materials?: number; qaNote?: string; reworks: number;
  overrideReason?: string; accessConfirmed?: boolean; onTime?: boolean;
}

export type Source = "Palace 退租事件" | "租客报修" | "巡检异常" | "人工创建";

/** 终检发现的问题。责任由物业经理判定，平台只做客观记录 */
export interface Finding { id: string; room: Txt; item: Txt; amount: number; cost: number; liability?: "tenant" | "owner" }
export interface Inspection { keysReturned: boolean; findings: Finding[]; decided: boolean }

export interface Order {
  id: string; propertyId: string; source: Source; title: Txt; description: string;
  urgent: boolean; status: OrderStatus; createdAt: string;
  suggestion?: { agent: string; text: string; skuIds: string[]; packageFee?: boolean };
  triage?: { category: Txt; risk: string; missing: string[] };
  needsManualQuote?: boolean;
  quote?: Quote; workOrders: WorkOrder[]; rejectReason?: string; invoice?: Txt;
  inspection?: Inspection; palaceJob?: string;
}

export interface LogEntry { t: string; actor: Txt; text: Txt; orderId?: string; agencyId?: string }

/** 访问记录：平台人员查看某家物业公司客户数据的留痕，该公司管理员可查看 */
export interface AccessRecord { t: string; who: Txt; agencyId: string; orderId?: string; reason: Txt }
export interface State { orders: Order[]; log: LogEntry[]; clock: number; seq: number; agencies: Agency[]; access: AccessRecord[] }

// ---------- 派生 ----------
const PRE: OrderStatus[] = ["Demand", "Quoted", "PendingApproval", "Rejected", "Settled"];

export function orderPhase(o: Order): Phase {
  if (PRE.includes(o.status)) return o.status as Phase;
  const s = o.workOrders.map((w) => w.status);
  if (s.length && s.every((x) => x === "Completed")) return "Completed";
  if (s.includes("Rework")) return "Rework";
  if (s.includes("PendingQA")) return "PendingQA";
  if (s.includes("InProgress")) return "InProgress";
  if (s.includes("Unassigned")) return "Approved";
  if (s.includes("Assigned")) return "Assigned";
  if (s.includes("Scheduled")) return "Scheduled";
  return "Approved";
}

export const PHASE_RANK: Record<Phase, number> = {
  Demand: 0, Quoted: 1, PendingApproval: 2, Rejected: 2, Approved: 3, Assigned: 4, Scheduled: 5,
  InProgress: 6, Rework: 6, PendingQA: 7, Completed: 8, Settled: 9,
};

export function makeQuote(lines: QuoteLine[], createdBy: string, version = 1, extra: Partial<Quote> = {}): Quote {
  const subtotal = lines.reduce((a, l) => a + l.amount, 0);
  const gst = Math.round(subtotal * GST * 100) / 100;
  return { version, lines, subtotal, gst, total: subtotal + gst, validUntil: "2026-12-17", createdBy, ...extra };
}

export function rentReadySkus(bedrooms: 2 | 3) {
  return ["INSPECT", bedrooms === 3 ? "CLN-3BR" : "CLN-2BR", "LAWN", "MNT-CALL", "PHOTO"];
}

/** 为什么还不能开工；返回 null 表示可以开工 */
export function blockReason(o: Order, w: WorkOrder): Txt | null {
  const ins = o.inspection;
  if (ins && w.skuId === "INSPECT" && !ins.keysReturned) return ["等物业经理确认钥匙已收回、租客已搬离", "Waiting for the manager to confirm keys are back and the renter has left"];
  if (ins && w.skuId !== "INSPECT" && !ins.decided) {
    const inspect = o.workOrders.find((x) => x.skuId === "INSPECT");
    return inspect?.status === "Completed"
      ? ["等物业经理逐项判定终检问题的责任", "Waiting for the manager to decide liability for each inspection finding"]
      : ["等终检完成（终检必须先于清洁和维修，保留押金证据）", "Waiting for the final inspection (it must come before cleaning and repairs to keep bond evidence)"];
  }
  const pending = w.dependsOn.filter((d) => o.workOrders.find((x) => x.id === d)?.status !== "Completed");
  if (pending.length) return [`前置工单（${pending.join("、")}）尚未验收`, `Earlier work orders (${pending.join(", ")}) haven't passed QA`];
  return null;
}

export function depsMet(o: Order, w: WorkOrder) {
  return blockReason(o, w) === null;
}

/** 演示用：终检发现的问题（模拟检查员录入） */
const MOCK_FINDINGS: Omit<Finding, "id">[] = [
  { room: ["客厅", "Lounge"], item: ["墙面 3 处钉孔及挂画胶痕，需补洞补漆", "3 nail holes and adhesive marks on wall; patch & paint"], amount: 180, cost: 95 },
  { room: ["主卧", "Master bedroom"], item: ["地毯咖啡渍约 40cm，需局部蒸汽清洗", "~40 cm coffee stain on carpet; spot steam clean"], amount: 120, cost: 60 },
  { room: ["浴室", "Bathroom"], item: ["排风扇不转（入住报告记录为正常）", "Extractor fan not working (noted working at move-in)"], amount: 95, cost: 55 },
];

export function candidateRanking(o: Order, w: WorkOrder, agencies: Agency[] = AGENCY_SEED) {
  const sku = SKUS[w.skuId];
  const p = prop(o.propertyId);
  return SUPPLIERS.filter((s) => s.categories.includes(sku.category))
    .map((s) => {
      const excluded: Txt[] = [];
      const owner = s.ownerAgencyId && agencies.find((x) => x.id === s.ownerAgencyId);
      if (owner && owner.id !== p.agencyId && !owner.sharedSuppliers.includes(s.id))
        excluded.push([`${owner.short} 的自带服务商，未开放给其他物业公司`, `${owner.short}'s own supplier, not open to other agencies`]);
      if (s.insuranceUntil < TODAY) excluded.push([`公共责任险已于 ${s.insuranceUntil} 过期`, `Public liability insurance expired ${s.insuranceUntil}`]);
      if (!s.areas.includes(p.suburb)) excluded.push([`服务区域不含 ${p.suburb}`, `Does not cover ${p.suburb}`]);
      const score = Math.round(
        (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce((a, k) => a + (s.scores[k] * WEIGHTS[k]) / 100, 0),
      );
      return { s, excluded, score };
    })
    .sort((a, b) => (a.excluded.length - b.excluded.length) || b.score - a.score);
}

/** 单个工单的经营口径：自营看毛利，第三方看平台服务费 */
export function woEconomics(w: WorkOrder) {
  const sup = supplier(w.supplierId);
  const selfOp = !!sup?.selfOp;
  const reworkCost = w.reworks * REWORK_COST;
  if (selfOp) {
    const cost = w.estCost + reworkCost;
    return { selfOp, revenue: w.amount, cost, fee: 0, payable: 0, contribution: w.amount - cost };
  }
  const fee = Math.round(w.amount * THIRD_PARTY_FEE * 100) / 100;
  return { selfOp, revenue: fee, cost: reworkCost, fee, payable: w.amount - fee, contribution: fee - reworkCost };
}

export function orderEconomics(o: Order) {
  const gmv = o.quote?.subtotal ?? 0;
  const coord = o.quote?.lines.filter((l) => l.label === COORD_LABEL).reduce((a, l) => a + l.amount, 0) ?? 0;
  const parts = o.workOrders.map(woEconomics);
  const selfRevenue = parts.filter((p) => p.selfOp).reduce((a, p) => a + p.revenue, 0) + coord;
  const fee = parts.reduce((a, p) => a + p.fee, 0);
  const cost = parts.reduce((a, p) => a + p.cost, 0);
  const payable = parts.reduce((a, p) => a + p.payable, 0);
  const contribution = parts.reduce((a, p) => a + p.contribution, 0) + coord;
  return { gmv, selfRevenue, fee, cost, payable, contribution };
}

// ---------- 种子数据 ----------
function wo(orderId: string, n: number, skuId: string, patch: Partial<WorkOrder> = {}): WorkOrder {
  const sku = SKUS[skuId];
  return {
    id: `${orderId}-${n}`, skuId, label: sku.name, amount: sku.price, estCost: sku.selfCost,
    status: "Unassigned", dependsOn: [], reworks: 0, photos: { before: 0, after: 0 },
    checklist: sku.checklist.map((item) => ({ item, done: false })), ...patch,
  };
}
const allDone = (skuId: string) => SKUS[skuId].checklist.map((item) => ({ item, done: true }));

function seed(): State {
  const rr = rentReadySkus(3);
  const repairQuote = makeQuote(
    [{ label: "维修上门评估", amount: 89 }, { label: ["人工 1.5 小时 × $85", "Labour 1.5 h × $85"], amount: 127.5 }, { label: "材料：水龙头阀芯", amount: 38 }],
    "平台运营", 1, { manual: true, estCost: 55 + 68 + 38 },
  );
  const orders: Order[] = [
    {
      id: "O-1001", propertyId: "P1", source: "Palace 退租事件", createdAt: "12-03 08:12", urgent: false, status: "Demand",
      title: "租客 12-20 退租，需要 Rent Ready", description: "Palace 同步：租约 TEN-55821 终止日 2026-12-20（TenancyTerminationDate），新租约 2027-01-05 起租。",
      suggestion: { agent: "Demand Agent", skuIds: rr, packageFee: true, text: "三居室退租，建议 Rent Ready 套餐：先做退租终检（对照入住报告），物业经理判定责任后再清洁、草坪、维修评估，最后摄影。须在新租客 01-05 入住前完工。" },
      workOrders: [],
    },
    {
      id: "O-1002", propertyId: "P3", source: "巡检异常", createdAt: "12-02 15:40", urgent: false, status: "PendingApproval",
      title: "排水槽堵塞，外墙有溢水痕迹", description: "11-28 例行巡检记录：后侧排水槽积叶，落水管下方外墙有水渍。附 3 张巡检照片。",
      quote: makeQuote([{ label: SKUS.GUTTER.name, amount: 340, skuId: "GUTTER" }], "物业经理 Lisa Park"),
      workOrders: [],
    },
    {
      id: "O-1003", propertyId: "P4", source: "人工创建", createdAt: "12-01 10:05", urgent: false, status: "Approved",
      title: "空置房清洁 + 草坪", description: "新租客 12-06 入住前清洁。",
      quote: makeQuote([{ label: SKUS["CLN-2BR"].name, amount: 299, skuId: "CLN-2BR" }, { label: SKUS.LAWN.name, amount: 55, skuId: "LAWN" }], "物业经理 Lisa Park"),
      workOrders: [
        wo("O-1003", 1, "CLN-2BR", { status: "Scheduled", supplierId: "S1", slot: "12-03 13:00", accessConfirmed: true }),
        wo("O-1003", 2, "LAWN", { status: "Assigned", supplierId: "S3", slot: "12-04 09:00", accessConfirmed: true }),
      ],
    },
    {
      id: "O-1004", propertyId: "P5", source: "租客报修", createdAt: "12-02 19:22", urgent: false, status: "Approved",
      title: "热水器偶尔不出热水", description: "租客反馈：早上热水正常，晚上洗澡时经常变凉。",
      triage: { category: "维修 / 热水", risk: "中：非紧急，但影响居住", missing: [] },
      quote: makeQuote([{ label: SKUS["MNT-CALL"].name, amount: 89, skuId: "MNT-CALL" }], "物业经理 Lisa Park"),
      workOrders: [wo("O-1004", 1, "MNT-CALL")],
    },
    {
      id: "O-1005", propertyId: "P6", source: "Palace 退租事件", createdAt: "11-29 09:00", urgent: false, status: "Approved",
      title: "退租清洁", description: "租客 11-30 退租。",
      quote: makeQuote([{ label: SKUS["CLN-3BR"].name, amount: 399, skuId: "CLN-3BR" }], "物业经理 Lisa Park"),
      workOrders: [
        wo("O-1005", 1, "CLN-3BR", { status: "PendingQA", supplierId: "S2", slot: "12-02 09:00", checklist: allDone("CLN-3BR"), photos: { before: 4, after: 2 }, hours: 7.2, materials: 0, onTime: true }),
      ],
    },
    {
      id: "O-1006", propertyId: "P2", source: "租客报修", createdAt: "11-24 08:30", urgent: false, status: "Approved",
      title: "厨房水龙头漏水", description: "龙头关闭后仍滴水，水槽下柜有积水。",
      triage: { category: "维修 / 水管", risk: "中：持续漏水可能造成柜体损坏", missing: [] },
      quote: repairQuote,
      workOrders: [
        { ...wo("O-1006", 1, "REPAIR", { status: "Completed", supplierId: "S6", slot: "11-26 10:00", checklist: allDone("REPAIR"), photos: { before: 2, after: 2 }, hours: 1.5, materials: 38, accessConfirmed: true, onTime: true }), label: "厨房水龙头漏水维修", amount: repairQuote.subtotal, estCost: repairQuote.estCost! },
      ],
    },
    // Southern Cross Rentals（A2）的订单：只有这家公司的经理、业主能看到；平台调度跨公司统一派单。
    {
      id: "O-2001", propertyId: "P9", source: "巡检异常", createdAt: "12-02 11:20", urgent: false, status: "PendingApproval",
      title: ["排水槽积叶，雨天溢流", "Gutters full of leaves, overflowing in rain"], description: "12-01 例行巡检记录：前侧排水槽积叶。",
      quote: makeQuote([{ label: SKUS.GUTTER.name, amount: 340, skuId: "GUTTER" }], "物业经理 Ben Carter"),
      workOrders: [],
    },
    {
      id: "O-2002", propertyId: "P10", source: "人工创建", createdAt: "12-02 09:30", urgent: false, status: "Approved",
      title: ["草坪修剪", "Lawn mowing"], description: "业主要求每月一次。",
      quote: makeQuote([{ label: SKUS.LAWN.name, amount: 55, skuId: "LAWN" }], "物业经理 Ben Carter"),
      workOrders: [wo("O-2002", 1, "LAWN")],
    },
  ];
  return {
    orders, clock: 0, seq: 1007, agencies: structuredClone(AGENCY_SEED),
    access: [
      { t: "12-03 08:30", who: ["调度 Hemi W.", "Dispatcher Hemi W."], agencyId: "A2", orderId: "O-2002", reason: ["派单：查看地址与门禁", "Dispatch: address and access"] },
      { t: "12-02 17:05", who: ["财务 Alex Tan", "Finance Alex Tan"], agencyId: "A1", reason: ["月度对账：查看已结算订单", "Monthly reconciliation: settled orders"] },
      { t: "12-02 16:10", who: ["调度 Hemi W.", "Dispatcher Hemi W."], agencyId: "A1", orderId: "O-1002", reason: ["派单：查看地址与门禁", "Dispatch: address and access"] },
    ],
    log: [
      { t: "12-03 08:12", actor: "Palace Connector", text: ["同步到 P1 退租事件，Demand Agent 生成套餐建议", "Synced P1 move-out event; Demand Agent drafted a package suggestion"], orderId: "O-1001" },
      { t: "12-02 15:40", actor: "物业经理 Lisa Park", text: ["O-1002 报价 $340 超出业主授权额度 $300，已提交业主审批", "O-1002 quote $340 exceeds landlord authority $300; sent for landlord approval"], orderId: "O-1002" },
    ],
  };
}

// ---------- 历史订单（仅供财务看板） ----------
export interface HistoryRow { id: string; date: string; suburb: string; item: string; gmv: number; selfOp: boolean; cost: number; fee: number; contribution: number; onTime: boolean; firstPass: boolean }
export const HISTORY: HistoryRow[] = (() => {
  const items = [["CLN-2BR", 299], ["CLN-3BR", 399], ["LAWN", 55], ["PHOTO", 199], ["MNT-CALL", 89], ["Rent Ready", 799]] as const;
  const subs = ["Mt Eden", "Epsom", "Ponsonby", "Grey Lynn", "Sandringham", "Takapuna"];
  const rows: HistoryRow[] = [];
  let r = 7;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 31; i++) {
    const [item, gmv] = items[Math.floor(rnd() * items.length)];
    const selfOp = rnd() < 0.42;
    const firstPass = rnd() < 0.94;
    const cost = selfOp ? Math.round(gmv * (0.6 + rnd() * 0.15)) + (firstPass ? 0 : REWORK_COST) : firstPass ? 0 : REWORK_COST;
    const fee = selfOp ? 0 : Math.round(gmv * THIRD_PARTY_FEE * 100) / 100;
    const contribution = selfOp ? gmv - cost : fee - cost;
    rows.push({ id: `H-${900 + i}`, date: `11-${String(1 + Math.floor(i * 0.9)).padStart(2, "0")}`, suburb: subs[i % subs.length], item: item === "Rent Ready" ? "Rent Ready 套餐" : SKUS[item].name, gmv, selfOp, cost, fee, contribution, onTime: rnd() < 0.95, firstPass });
  }
  return rows;
})();

// ---------- Reducer ----------
export type Action =
  | { type: "SUBMIT_REPAIR"; propertyId: string; title: readonly [string, string]; description: string; urgent: boolean; category: string; photos: number }
  | { type: "CREATE_QUOTE"; orderId: string }
  | { type: "MANUAL_QUOTE"; orderId: string; hours: number; materials: number }
  | { type: "SEND_APPROVAL"; orderId: string }
  | { type: "MANAGER_APPROVE"; orderId: string }
  | { type: "LANDLORD_APPROVE"; orderId: string }
  | { type: "LANDLORD_REJECT"; orderId: string; reason: string }
  | { type: "ASSIGN"; orderId: string; woId: string; supplierId: string; slot: string; overrideReason?: string }
  | { type: "TENANT_CONFIRM"; orderId: string; woId: string }
  | { type: "WORKER_ACCEPT"; orderId: string; woId: string }
  | { type: "WORKER_START"; orderId: string; woId: string }
  | { type: "TOGGLE_CHECK"; orderId: string; woId: string; idx: number }
  | { type: "ADD_PHOTO"; orderId: string; woId: string; kind: "before" | "after" }
  | { type: "SET_LOG"; orderId: string; woId: string; hours?: number; materials?: number }
  | { type: "WORKER_SUBMIT"; orderId: string; woId: string }
  | { type: "QA_PASS"; orderId: string; woId: string }
  | { type: "QA_FAIL"; orderId: string; woId: string; reason: string }
  | { type: "SETTLE"; orderId: string }
  | { type: "KEYS_RETURNED"; orderId: string }
  | { type: "SET_LIABILITY"; orderId: string; findingId: string; liability: "tenant" | "owner" }
  | { type: "CONFIRM_FINDINGS"; orderId: string }
  | { type: "INTEG_TEST"; agencyId: string; kind: IntegKind }
  | { type: "INTEG_ROTATE"; agencyId: string; kind: IntegKind }
  | { type: "INTEG_CONNECT"; agencyId: string; kind: IntegKind }
  | { type: "INTEG_DISCONNECT"; agencyId: string; kind: IntegKind }
  | { type: "AGENCY_STATUS"; agencyId: string; status: AgencyStatus }
  | { type: "SET_DATA_SOURCE"; agencyId: string; source: DataSource }
  | { type: "SUPPLIER_SHARE"; agencyId: string; supplierId: string }
  | { type: "MEMBER_REVOKE"; agencyId: string; name: string }
  | { type: "ACCESS"; agencyId: string; orderId?: string; who: Txt; reason: Txt }
  | { type: "RESET" };

export const INTEG_NAME: Record<IntegKind, string> = { palace: "Palace", trademe: "Trade Me" };

function stamp(clock: number) {
  const m = 9 * 60 + clock;
  return `12-03 ${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

function reducer(state: State, a: Action): State {
  if (a.type === "RESET") return seed();
  if (a.type === "ACCESS") {
    // 只是留痕，不推进时钟；同一人连续查看同一订单只记一次
    const last = state.access[0];
    if (last && last.orderId === a.orderId && last.who[0] === a.who[0]) return state;
    return { ...state, access: [{ t: stamp(state.clock), who: a.who, agencyId: a.agencyId, orderId: a.orderId, reason: a.reason }, ...state.access] };
  }
  const s: State = structuredClone(state);
  s.clock += 7;
  const log = (actor: Txt, text: Txt, orderId?: string) => s.log.unshift({ t: stamp(s.clock), actor, text, orderId });
  const o = "orderId" in a ? s.orders.find((x) => x.id === a.orderId) : undefined;
  const w = o && "woId" in a ? o.workOrders.find((x) => x.id === a.woId) : undefined;

  const ag = "agencyId" in a ? s.agencies.find((x) => x.id === a.agencyId) : undefined;
  const adminLog = (text: Txt) => s.log.unshift({ t: stamp(s.clock), actor: ["平台管理员", "Platform admin"], text, agencyId: ag?.id });
  const tail = () => ((s.seq++ * 7919) % 1679616).toString(36).toUpperCase().padStart(4, "0");

  switch (a.type) {
    case "INTEG_TEST": {
      const it = ag?.integrations[a.kind];
      if (!ag || !it || it.status === "none") break;
      it.lastCheck = stamp(s.clock);
      adminLog([`${ag.name}：${INTEG_NAME[a.kind]} 连接测试通过（用该公司自己的凭证调用，未读取明文）`, `${ag.name}: ${INTEG_NAME[a.kind]} connection test passed (using the agency's own credential; plaintext never shown)`]);
      break;
    }
    case "INTEG_ROTATE": {
      const it = ag?.integrations[a.kind];
      if (!ag || !it) break;
      Object.assign(it, { status: "connected", secretTail: tail(), issued: TODAY, lastCheck: stamp(s.clock), lastError: undefined, ...(a.kind === "trademe" ? { expires: "2027-12-03" } : {}) });
      adminLog(a.kind === "trademe"
        ? [`${ag.name}：Trade Me 已重新授权（OAuth），新令牌有效期一年`, `${ag.name}: Trade Me re-authorised (OAuth); new token valid for a year`]
        : [`${ag.name}：Palace 凭证已轮换，新凭证写入密钥库，旧凭证 24 小时后失效`, `${ag.name}: Palace credential rotated; new one stored in the vault, old one revoked in 24 h`]);
      break;
    }
    case "INTEG_CONNECT": {
      const it = ag?.integrations[a.kind];
      if (!ag || !it) break;
      Object.assign(it, { status: "connected", secretTail: tail(), issued: TODAY, lastCheck: stamp(s.clock), lastSync: stamp(s.clock), events24h: 0, errors24h: 0, ...(a.kind === "trademe" ? { expires: "2027-12-03" } : {}) });
      adminLog(a.kind === "palace"
        ? [`${ag.name}：Palace 已连接，开始首次同步物业、业主、租约`, `${ag.name}: Palace connected; first sync of properties, owners and tenancies started`]
        : [`${ag.name}：已通过该公司 Trade Me 账号完成 OAuth 授权`, `${ag.name}: authorised via the agency's own Trade Me account (OAuth)`]);
      break;
    }
    case "INTEG_DISCONNECT": {
      if (!ag) break;
      ag.integrations[a.kind] = { status: "none" };
      adminLog([`${ag.name}：${INTEG_NAME[a.kind]} 已断开，凭证已从密钥库删除`, `${ag.name}: ${INTEG_NAME[a.kind]} disconnected; credential deleted from the vault`]);
      break;
    }
    case "AGENCY_STATUS": {
      if (!ag) break;
      ag.status = a.status;
      (Object.keys(ag.integrations) as IntegKind[]).forEach((k) => {
        const it = ag.integrations[k];
        if (a.status === "suspended" && it.status !== "none") it.status = "paused";
        if (a.status === "active" && it.status === "paused") it.status = "connected";
      });
      adminLog(a.status === "suspended"
        ? [`${ag.name}：已暂停。同步停止、新订单不能提交，数据保留`, `${ag.name}: suspended. Sync stopped and new orders blocked; data kept`]
        : [`${ag.name}：已启用`, `${ag.name}: activated`]);
      break;
    }
    case "SET_DATA_SOURCE": {
      if (!ag || ag.dataSource === a.source) break;
      const prev = ag.dataSource;
      ag.dataSource = a.source;
      const n = PROPERTIES.filter((p) => p.agencyId === ag.id).length;
      if (prev === "manual" && a.source === "palace")
        adminLog([`${ag.name}：数据来源切换为 Palace。按地址匹配 ${n} 套已有物业，人工确认后以 Palace 为准，手工记录锁定，订单历史挂到合并后的物业`, `${ag.name}: data source switched to Palace. ${n} existing properties matched by address; after manual confirmation Palace becomes the source, manual records lock and order history moves to the merged property`]);
      else if (a.source === "manual")
        adminLog([`${ag.name}：数据来源设为手工 / CSV。物业和租约由公司管理员和物业经理维护，平台人员只读`, `${ag.name}: data source set to manual / CSV. Properties and tenancies are maintained by the agency's admin and managers; platform staff read only`]);
      else adminLog([`${ag.name}：数据来源设为 Palace，等待连接`, `${ag.name}: data source set to Palace, waiting for connection`]);
      break;
    }
    case "SUPPLIER_SHARE": {
      if (!ag || ag.sharedSuppliers.includes(a.supplierId)) break;
      ag.sharedSuppliers.push(a.supplierId);
      const sup = supplier(a.supplierId)!;
      adminLog([`${ag.name} 同意把自带服务商 ${sup.name} 转为网络服务商，可为其他物业公司接单`, `${ag.name} agreed to open its supplier ${sup.name} to the network; it can now take jobs from other agencies`]);
      break;
    }
    case "MEMBER_REVOKE": {
      const m = ag?.members.find((x) => x.name === a.name);
      const admin = ag?.members.find((x) => x.role === "admin" && !x.revoked && x.name !== a.name);
      if (!ag || !m || !admin) break;
      const open = m.props ? s.orders.filter((x) => agencyOfOrder(x) === ag.id && !["Settled", "Rejected"].includes(x.status)).length : 0;
      admin.props += m.props;
      m.props = 0;
      m.revoked = TODAY;
      adminLog([`${ag.name}：撤销 ${m.name} 的成员关系。${open} 个进行中订单转给公司管理员 ${admin.name} 再分配；历史记录仍归本公司，本人不再可见`, `${ag.name}: revoked ${m.name}'s membership. ${open} open orders moved to agency admin ${admin.name} for reassignment; history stays with the agency and is hidden from them`]);
      break;
    }
    case "SUBMIT_REPAIR": {
      const id = `O-${s.seq++}`;
      const safety = /电|燃气/.test(a.category);
      s.orders.unshift({
        id, propertyId: a.propertyId, source: "租客报修", createdAt: stamp(s.clock), urgent: a.urgent || safety,
        status: "Demand", title: a.title, description: a.description, needsManualQuote: true, workOrders: [],
        triage: {
          category: [`维修 / ${a.category}`, `Repair / ${enOf(a.category)}`],
          risk: safety ? "高：涉及电/燃气安全，已人工升级" : a.urgent ? "高：租客标记紧急" : "中：非紧急",
          missing: a.photos === 0 ? ["请补充故障位置照片"] : [],
        },
      });
      log("租客", [`提交报修「${a.title[0]}」，Triage Agent 完成分类`, `Submitted repair "${a.title[1]}"; Triage Agent classified it`], id);
      break;
    }
    case "CREATE_QUOTE": {
      if (!o?.suggestion) break;
      const lines: QuoteLine[] = o.suggestion.skuIds.map((k) => ({ label: SKUS[k].name, amount: SKUS[k].price, skuId: k }));
      if (o.suggestion.packageFee) lines.push({ label: COORD_LABEL, amount: PACKAGE_FEE });
      o.quote = makeQuote(lines, "物业经理 Lisa Park");
      o.status = "Quoted";
      log("物业经理", ["按建议生成报价 v1（标准 SKU 锁定价格版本）", "Generated quote v1 from suggestion (standard SKUs, price version locked)"], o.id);
      break;
    }
    case "MANUAL_QUOTE": {
      if (!o) break;
      const labour = Math.round(a.hours * LABOUR_RATE * 100) / 100;
      o.quote = makeQuote(
        [{ label: "维修上门评估", amount: 89 }, { label: [`人工 ${a.hours} 小时 × $${LABOUR_RATE}`, `Labour ${a.hours} h × $${LABOUR_RATE}`] as const, amount: labour }, ...(a.materials ? [{ label: "材料（预估）", amount: a.materials }] : [])],
        "平台运营", (o.quote?.version ?? 0) + 1,
        { manual: true, estCost: 55 + a.hours * LABOUR_COST + a.materials },
      );
      o.status = "Quoted";
      log("平台运营", [`人工报价 v${o.quote.version}：${o.quote.subtotal} NZD（不含 GST）`, `Manual quote v${o.quote.version}: ${o.quote.subtotal} NZD (excl. GST)`], o.id);
      break;
    }
    case "SEND_APPROVAL":
      if (!o) break;
      o.status = "PendingApproval";
      log("物业经理", [`超出业主授权额度，提交业主 ${landlordOf(o.propertyId).name} 审批`, `Over landlord authority; sent to ${landlordOf(o.propertyId).name} for approval`], o.id);
      break;
    case "MANAGER_APPROVE":
    case "LANDLORD_APPROVE": {
      if (!o?.quote) break;
      o.status = "Approved";
      const q = o.quote;
      if (q.manual) {
        o.workOrders = [{ ...wo(o.id, 1, "REPAIR"), label: o.title, amount: q.subtotal, estCost: q.estCost ?? 0 }];
      } else {
        o.workOrders = q.lines.filter((l) => l.skuId).map((l, i) => wo(o.id, i + 1, l.skuId!, { amount: l.amount }));
        const photo = o.workOrders.find((x) => x.skuId === "PHOTO");
        if (photo) photo.dependsOn = o.workOrders.filter((x) => ["清洁", "园艺"].includes(SKUS[x.skuId].category)).map((x) => x.id);
        const inspect = o.workOrders.find((x) => x.skuId === "INSPECT");
        if (inspect) {
          o.workOrders.filter((x) => x !== inspect).forEach((x) => x.dependsOn.unshift(inspect.id));
          o.inspection = { keysReturned: false, findings: [], decided: false };
        }
      }
      log(a.type === "MANAGER_APPROVE" ? "物业经理" : landlordActor(o.propertyId), [`批准报价 v${q.version}，拆分为 ${o.workOrders.length} 个工单`, `Approved quote v${q.version}; split into ${o.workOrders.length} work orders`], o.id);
      o.palaceJob = `J${o.id.slice(2)}`;
      log("Palace Connector", [`工单镜像已写入 Palace（v2InsertWorkOrder → Job ${o.palaceJob}），物业经理在 Palace 里也能看到进度`, `Work order mirrored to Palace (v2InsertWorkOrder → Job ${o.palaceJob}); managers can see progress in Palace too`], o.id);
      break;
    }
    case "KEYS_RETURNED": {
      if (!o?.inspection) break;
      o.inspection.keysReturned = true;
      o.workOrders.forEach((x) => (x.accessConfirmed = true));
      log("物业经理", ["确认钥匙已收回、租客已搬离，终检可以开工", "Confirmed keys returned and renter moved out; final inspection can start"], o.id);
      break;
    }
    case "SET_LIABILITY": {
      const f = o?.inspection?.findings.find((x) => x.id === a.findingId);
      if (f) f.liability = a.liability;
      s.clock -= 7;
      break;
    }
    case "CONFIRM_FINDINGS": {
      const ins = o?.inspection;
      if (!o?.quote || !ins || ins.findings.some((f) => !f.liability)) break;
      const tag = (f: Finding): Txt => {
        const [rz, re] = typeof f.room === "string" ? [f.room, f.room] : f.room;
        const [iz, ie] = typeof f.item === "string" ? [f.item, f.item] : f.item;
        return f.liability === "tenant" ? [`【追加】${rz}：${iz}（租客承担）`, `[Added] ${re}: ${ie} (tenant)`] : [`【追加】${rz}：${iz}（业主承担）`, `[Added] ${re}: ${ie} (owner)`];
      };
      const extra = ins.findings.map((f) => ({ label: tag(f), amount: f.amount }));
      o.quote = makeQuote([...o.quote.lines, ...extra], "物业经理 Lisa Park", o.quote.version + 1);
      const n = o.workOrders.length;
      ins.findings.forEach((f, i) => o.workOrders.push({ ...wo(o.id, n + i + 1, "REPAIR", { accessConfirmed: true }), label: f.item, amount: f.amount, estCost: f.cost }));
      ins.decided = true;
      const sum = (l: "tenant" | "owner") => ins.findings.filter((f) => f.liability === l).reduce((x, f) => x + f.amount, 0);
      log("物业经理", [`判定终检问题责任：租客承担 $${sum("tenant")}、业主承担 $${sum("owner")}，确认报价 v${o.quote.version}，新增 ${ins.findings.length} 个维修工单`, `Decided liability: tenant $${sum("tenant")}, owner $${sum("owner")}; confirmed quote v${o.quote.version} with ${ins.findings.length} new repair work orders`], o.id);
      if (sum("tenant") > 0) log("物业经理", ["租客承担部分按押金流程自行向租客追偿，平台不扣押金", "Renter share is claimed by the manager through the bond process; the platform doesn't touch the bond"], o.id);
      break;
    }
    case "LANDLORD_REJECT":
      if (!o) break;
      o.status = "Rejected";
      o.rejectReason = a.reason;
      log(landlordActor(o.propertyId), [`拒绝报价：${a.reason}`, `Rejected quote: ${enOf(a.reason)}`], o.id);
      break;
    case "ASSIGN":
      if (!w) break;
      w.supplierId = a.supplierId;
      w.slot = a.slot;
      w.status = "Assigned";
      w.overrideReason = a.overrideReason;
      log("平台调度", [`${w.id} 指派给 ${supplier(a.supplierId)!.name}（${a.slot}）${a.overrideReason ? `，人工覆盖推荐：${a.overrideReason}` : ""}`, `${w.id} assigned to ${enOf(supplier(a.supplierId)!.name)} (${a.slot})${a.overrideReason ? `; overrode recommendation: ${enOf(a.overrideReason)}` : ""}`], o!.id);
      break;
    case "TENANT_CONFIRM":
      if (!w) break;
      w.accessConfirmed = true;
      log("租客", [`确认 ${w.slot} 可进入`, `Confirmed access for ${w.slot}`], o!.id);
      break;
    case "WORKER_ACCEPT":
      if (!w) break;
      w.status = "Scheduled";
      log(supplier(w.supplierId)!.name, [`接单并确认时间 ${w.slot}`, `Accepted job, time confirmed ${w.slot}`], o!.id);
      break;
    case "WORKER_START":
      if (!w) break;
      if (w.status === "Rework") w.checklist = w.checklist.map((c) => ({ ...c, done: false }));
      w.status = "InProgress";
      log(supplier(w.supplierId)!.name, [`开工 ${w.id}（门禁信息临时授权）`, `Started ${w.id} (temporary access granted)`], o!.id);
      break;
    case "TOGGLE_CHECK":
      if (w) w.checklist[a.idx].done = !w.checklist[a.idx].done;
      s.clock -= 7;
      break;
    case "ADD_PHOTO":
      if (w) w.photos[a.kind]++;
      s.clock -= 7;
      break;
    case "SET_LOG":
      if (w) {
        if (a.hours !== undefined) w.hours = a.hours;
        if (a.materials !== undefined) w.materials = a.materials;
      }
      s.clock -= 7;
      break;
    case "WORKER_SUBMIT":
      if (!w) break;
      w.status = "PendingQA";
      w.onTime = w.onTime ?? true;
      log(supplier(w.supplierId)!.name, [`提交 ${w.id} 证据：前 ${w.photos.before} / 后 ${w.photos.after} 张照片，${w.hours ?? "-"} 小时`, `Submitted ${w.id} evidence: ${w.photos.before} before / ${w.photos.after} after photos, ${w.hours ?? "-"} h`], o!.id);
      break;
    case "QA_PASS":
      if (!w) break;
      w.status = "Completed";
      log("平台质检", [`${w.id} 验收通过`, `${w.id} passed QA`], o!.id);
      if (w.skuId === "INSPECT" && o!.inspection) {
        o!.inspection.findings = MOCK_FINDINGS.map((f, i) => ({ ...f, id: `F${i + 1}` }));
        log("Palace Connector", ["终检报告（对照入住报告、带时间戳照片）已写入 Palace 物业日志（v2InsertExternalFile）", "Final inspection report (vs move-in report, timestamped photos) written to the Palace property diary (v2InsertExternalFile)"], o!.id);
        log("平台质检", [`终检发现 ${MOCK_FINDINGS.length} 项问题，等待物业经理判定责任`, `Inspection found ${MOCK_FINDINGS.length} issues; waiting for the manager to decide liability`], o!.id);
      }
      break;
    case "QA_FAIL":
      if (!w) break;
      w.status = "Rework";
      w.reworks++;
      w.qaNote = a.reason;
      log("平台质检", [`${w.id} 拒收：${a.reason}，生成返工（成本计入原单）`, `${w.id} rejected: ${enOf(a.reason)}; rework created (cost charged to original order)`], o!.id);
      break;
    case "SETTLE":
      if (!o) break;
      o.status = "Settled";
      const inv = `INV-${o.id.slice(2)}`;
      o.invoice = [`${inv}（Xero 草稿）`, `${inv} (Xero draft)`];
      log("财务", [`生成发票草稿 ${inv}，供应商账单已对账`, `Draft invoice ${inv} created; supplier bills reconciled`], o.id);
      if (o.workOrders.some((x) => !supplier(x.supplierId)?.selfOp)) log("Palace Connector", ["第三方供应商发票已推送 Palace（v2PropertyDiaryInvoiceFileValidated），由物业公司从业主账户支付，平台不经手", "Third-party supplier bills pushed to Palace (v2PropertyDiaryInvoiceFileValidated); the agency pays from the owner's account, the platform never holds the money"], o.id);
      if (o.palaceJob) log("Palace Connector", [`Palace 工单 ${o.palaceJob} 已更新为完成（v2UpdateWorkOrder）`, `Palace job ${o.palaceJob} marked complete (v2UpdateWorkOrder)`], o.id);
      break;
  }
  return s;
}

const Ctx = createContext<{ state: State; dispatch: Dispatch<Action> } | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, seed);
  return <Ctx.Provider value={{ state, dispatch }}>{children}</Ctx.Provider>;
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore outside StoreProvider");
  return v;
}
