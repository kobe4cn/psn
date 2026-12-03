// PROTOTYPE — 双语支持。三种模式：zh / en / bi（中英对照）。
// 视图里的界面文案直接写成 t("中文", "English")；来自 store 的数据字符串走 tx()：
// 普通字符串按 DICT 查英文，动态拼接的文本在 store 里直接存成 [zh, en] 二元组。
import { createContext, useContext, type ReactNode } from "react";

export type Lang = "zh" | "en" | "bi";
export type Txt = string | readonly [string, string];

const LangCtx = createContext<Lang>("bi");
export const LangProvider = LangCtx.Provider;

export const DICT: Record<string, string> = {
  // 品类
  检查: "Inspection", 清洁: "Cleaning", 园艺: "Garden", 维修: "Repair", 摄影: "Photography",
  // SKU
  "退租终检（对照入住报告）": "Final inspection (vs move-in report)",
  对照入住检查报告逐间检查: "Room-by-room check against the move-in report",
  带时间戳的照片记录: "Timestamped photo record",
  损坏与清洁问题清单: "List of damage and cleaning issues",
  "钥匙、遥控器与水电表读数核对": "Keys, remotes and meter readings",
  "责任判定（由物业经理决定）": "Liability decisions (made by the property manager)",
  押金索赔与仲裁材料提交: "Bond claims and Tribunal filings",
  对照入住报告逐间检查: "Check each room against the move-in report",
  拍摄带时间戳照片: "Take timestamped photos",
  记录损坏与清洁问题: "Record damage and cleaning issues",
  钥匙与遥控器核对: "Check keys and remotes",
  水电表读数: "Meter readings",
  自营检查员: "In-house Inspector",
  两居室退租深度清洁: "2-bed end-of-tenancy deep clean",
  三居室退租深度清洁: "3-bed end-of-tenancy deep clean",
  草坪修剪及修边: "Lawn mowing & edging",
  房源专业摄影: "Professional listing photography",
  维修上门评估: "Maintenance call-out & assessment",
  "屋檐排水槽清理（含落水管）": "Gutter clean (incl. downpipes)",
  "维修工单（人工报价）": "Repair job (manual quote)",
  厨房台面及烤箱除油: "Degrease benches & oven",
  卫浴除垢: "Descale bathroom",
  "卫浴除垢（2间）": "Descale bathrooms (×2)",
  全屋吸尘拖地: "Vacuum & mop all floors",
  窗户内侧及窗轨: "Interior windows & tracks",
  橱柜内部: "Inside cupboards",
  地毯蒸汽清洗: "Carpet steam clean",
  外墙及高处窗户: "Exterior walls & high windows",
  霉菌处理: "Mould treatment",
  "厨房/烤箱": "Kitchen / oven",
  "卫生间/淋浴": "Bathroom / shower",
  "卫生间×2": "Bathrooms ×2",
  全屋地面: "All floors",
  垃圾清运: "Rubbish removal",
  前后院割草: "Mow front & back lawns",
  步道修边: "Edge paths",
  草屑清理: "Clear clippings",
  绿篱修剪: "Hedge trimming",
  园艺垃圾外运: "Green waste removal",
  前院草坪: "Front lawn",
  后院草坪: "Back lawn",
  "20 张精修照片": "20 edited photos",
  平面图草图: "Floor-plan sketch",
  无人机航拍: "Drone shots",
  视频: "Video",
  "客厅/餐厅": "Living / dining",
  厨房: "Kitchen",
  所有卧室: "All bedrooms",
  卫浴: "Bathrooms",
  外观: "Exterior",
  上门诊断: "On-site diagnosis",
  "30 分钟内小修": "Minor fix within 30 min",
  维修评估报告: "Assessment report",
  材料费: "Materials",
  "持证电工/燃气工作": "Licensed electrical / gas work",
  问题诊断: "Diagnose issue",
  照片记录: "Photo record",
  小修完成或出具后续报价: "Minor fix done or follow-up quote",
  单层排水槽清理: "Single-storey gutter clean",
  落水管疏通: "Clear downpipes",
  检查报告: "Inspection report",
  二层以上需脚手架: "Scaffolding above 1 storey",
  排水槽更换: "Gutter replacement",
  排水槽清理: "Clean gutters",
  冲水测试: "Flush test",
  检查照片: "Inspection photos",
  按报价范围维修: "Repair within quoted scope",
  "报价范围外的追加项目（需新报价版本）": "Extras outside scope (need a new quote version)",
  确认故障点: "Locate fault",
  "维修/更换部件": "Repair / replace parts",
  功能测试: "Function test",
  现场清理: "Site clean-up",
  "套餐协调与统一验收报告": "Package coordination & unified QA report",
  "Rent Ready 套餐": "Rent Ready package",
  // 服务商
  自营清洁队: "In-house Cleaning Crew",
  "自营维修 Ravi": "In-house Handyman Ravi",
  "通用维修（非持证电工/水管工）": "General handyman (not a licensed electrician/plumber)",
  "持证水管工 (PGDB)": "Licensed plumber (PGDB)",
  "持证电工 (EWRB)": "Licensed electrician (EWRB)",
  // 权重
  价格: "Price", 质量: "Quality", 可用性: "Availability", 距离: "Distance", 准时: "On-time", 专业: "Expertise",
  // 物业
  "退租 12-20 → 终检 + Rent Ready（01-05 前完工）": "Move-out 12-20 → final inspection + Rent Ready (done by 01-05)",
  "巡检异常：排水槽": "Inspection issue: gutters",
  "（空置）": "(vacant)",
  "Healthy Homes 合规复核 2027-01-15": "Healthy Homes compliance review 2027-01-15",
  "例行巡检 12-10": "Routine inspection 12-10",
  // 来源
  "Palace 退租事件": "Palace move-out event",
  租客报修: "Renter repair request",
  巡检异常: "Inspection issue",
  人工创建: "Created manually",
  // 角色 / 操作人
  物业经理: "Property manager",
  "物业经理 Lisa Park": "Property manager Lisa Park",
  "物业经理 Ben Carter": "Property manager Ben Carter",
  "12-01 例行巡检记录：前侧排水槽积叶。": "12-01 routine inspection: front gutters full of leaves.",
  "业主要求每月一次。": "Owner wants it monthly.",
  平台运营: "Platform ops",
  平台调度: "Platform dispatch",
  平台质检: "Platform QA",
  租客: "Renter",
  财务: "Finance",
  // 种子订单
  "租客 12-20 退租，需要 Rent Ready": "Renter moving out 12-20, needs Rent Ready",
  "Palace 同步：租约 TEN-55821 终止日 2026-12-20（TenancyTerminationDate），新租约 2027-01-05 起租。": "Synced from Palace: tenancy TEN-55821 terminates 2026-12-20 (TenancyTerminationDate); next tenancy starts 2027-01-05.",
  "三居室退租，建议 Rent Ready 套餐：先做退租终检（对照入住报告），物业经理判定责任后再清洁、草坪、维修评估，最后摄影。须在新租客 01-05 入住前完工。":
    "3-bed move-out. Suggest the Rent Ready package: final inspection first (vs the move-in report), then cleaning, lawn and maintenance check once the manager decides liability, and photos last. Must finish before the new renter moves in on 01-05.",
  "排水槽堵塞，外墙有溢水痕迹": "Blocked gutters, overflow stains on exterior wall",
  "11-28 例行巡检记录：后侧排水槽积叶，落水管下方外墙有水渍。附 3 张巡检照片。": "11-28 routine inspection: leaves in rear gutters, water stains on the wall under the downpipe. 3 inspection photos attached.",
  "空置房清洁 + 草坪": "Vacant clean + lawn",
  "新租客 12-06 入住前清洁。": "Clean before new renter moves in on 12-06.",
  热水器偶尔不出热水: "Hot water cylinder sometimes runs cold",
  "租客反馈：早上热水正常，晚上洗澡时经常变凉。": "Renter: hot water is fine in the morning but often goes cold during evening showers.",
  "维修 / 热水": "Repair / hot water",
  "中：非紧急，但影响居住": "Medium: not urgent, but affects living",
  退租清洁: "Move-out clean",
  "租客 11-30 退租。": "Renter moved out 11-30.",
  厨房水龙头漏水: "Leaking kitchen tap",
  "龙头关闭后仍滴水，水槽下柜有积水。": "Tap drips when closed; water pooling in the cupboard under the sink.",
  "维修 / 水管": "Repair / plumbing",
  "中：持续漏水可能造成柜体损坏": "Medium: ongoing leak may damage the cabinet",
  厨房水龙头漏水维修: "Kitchen tap leak repair",
  "材料：水龙头阀芯": "Materials: tap cartridge",
  "材料（预估）": "Materials (estimate)",
  // 租客报修类别
  "水管 / 漏水": "Plumbing / leak",
  热水: "Hot water",
  "电器 / 电路": "Appliance / electrical",
  燃气: "Gas",
  "门窗 / 门锁": "Doors, windows / locks",
  "通风 / 霉菌": "Ventilation / mould",
  其他: "Other",
  "高：涉及电/燃气安全，已人工升级": "High: electrical/gas safety, escalated to a human",
  "高：租客标记紧急": "High: renter marked urgent",
  "中：非紧急": "Medium: not urgent",
  请补充故障位置照片: "Please add a photo of the fault",
  // 预设原因
  价格高于预期: "Price higher than expected",
  想先自己找人: "I'd like to find someone myself",
  暂不需要: "Not needed for now",
  需要先和物业经理沟通: "Need to talk to the property manager first",
  租客指定时间只有该服务商可约: "Only this supplier is free at the renter's time",
  "该物业历史由其服务，熟悉现场": "Has serviced this property before, knows the site",
  推荐服务商电话确认无法接单: "Top pick confirmed by phone they can't take it",
  业主指定: "Landlord's choice",
  施工后照片不完整: "After-photos incomplete",
  "厨房/烤箱未达标": "Kitchen / oven not up to standard",
  现场遗留垃圾: "Rubbish left on site",
  超出工时未说明原因: "Hours over standard without explanation",
};

export const enOf = (zh: string) => DICT[zh] ?? zh;

export function useT() {
  const lang = useContext(LangCtx);
  /** 界面文案：对照模式下英文以小号灰字跟在中文后面 */
  const t = (zh: ReactNode, en: ReactNode): ReactNode =>
    lang === "zh" ? zh : lang === "en" ? en : (
      <>{zh}<span className="ml-1 text-[0.85em] font-normal opacity-60">{en}</span></>
    );
  /** 纯字符串版本（placeholder、option、title、alert 等不能放元素的地方） */
  const s = (zh: string, en: string): string => (lang === "zh" ? zh : lang === "en" ? en : `${zh} / ${en}`);
  const pair = (v: Txt): [string, string] => (typeof v === "string" ? [v, enOf(v)] : [v[0], v[1]]);
  /** store 数据：字符串查字典，二元组直接取 */
  const tx = (v: Txt | undefined | null): ReactNode => {
    if (v == null) return null;
    const [zh, en] = pair(v);
    return zh === en ? zh : t(zh, en);
  };
  const sx = (v: Txt | undefined | null): string => {
    if (v == null) return "";
    const [zh, en] = pair(v);
    return zh === en ? zh : s(zh, en);
  };
  return { lang, t, s, tx, sx };
}
