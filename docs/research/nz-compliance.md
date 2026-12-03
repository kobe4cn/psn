# 新西兰合规约束：进入通知、隐私法、执照登记册

> 对应 issue #9。调研日期 2026-12-03。
>
> **这是产品调研，不是法律意见。** 结论来自法规原文和监管机构公开指引，用于约束产品设计。上线前应由合规负责人或新西兰执业律师复核，尤其是标注“待确认”的部分。

## 结论速览

1. **进入物业**：维修必须提前至少 24 小时通知并写明原因，只能在 8:00–19:00 进入；例行检查要提前 48 小时到 14 天通知，每 4 周最多一次；紧急情况不需要通知。通知送达有“视为送达”的规则：邮件或短信 17:00 以后发出算下一个工作日，邮寄算第 4 个工作日，投进信箱或贴门上算第 2 个工作日。违规进入属于违法行为（unlawful act），惩罚性赔偿最高 $1,500。
2. **隐私法**：平台如果只替物业公司保管和处理租客信息、自己不另作他用，信息在法律上视为由物业公司持有（s 11），这时把信息放到境外云上不算 IPP 12 所说的跨境披露。一旦平台把信息用于自己的目的（如训练 AI、跨物业公司分析），这条保护就不再适用。照片不能拍人，也不能特意拍租客私人物品；检查报告和往来通信在租期内及租约结束后 12 个月内必须保留，此后没有合法理由就应删除；泄露可能造成严重伤害时，要“尽快”通报隐私专员（专员期望不超过 72 小时），不通报最高罚款 $10,000。
3. **执照登记册**：EWRB 和 PGDB 都没有公开 API，也没有开放数据集。法律规定只能按法规列明的条件、为法定目的查询，不按规定查询构成侵犯隐私（Electricity Act s 141，PGD Act s 87）。“核实某人是否持有有效执照”属于法定目的，但批量抓取或调用未公开接口不在许可范围内。产品上做“人工核验加留档，到期前提醒复核”。
4. **终检证据**：仲裁庭按“可能性权衡”（balance of probabilities）裁决，由提出索赔的一方举证。房东必须证明损坏**不是**正常磨损（RTA s 49B(8)）。仲裁庭会重点看入住和退租两份检查报告以及照片，但照片单独拿出来也可能不够。提交的所有证据都会给对方看。仲裁庭还专门警告 AI 生成或修改的图片会削弱证据可信度。

---

## 1. 《1986 年住宅租赁法》：进入物业

### 1.1 法条要点

**一手来源**：[Residential Tenancies Act 1986 s 48](https://www.legislation.govt.nz/act/public/1986/0120/latest/DLM95213.html)（现行合并版，含 2024 年修正案）。

s 48(1)：租期内房东不得进入，除非 (a) 租客在进入时或进入前一刻自愿同意，或 (b) 属于 (2)–(3) 列出的情形。法律对“房东”的定义包括房东的代理人（s 2 “landlord … includes … (e) an agent of a landlord”），所以物业公司和它派出的工人都受这条约束。

| 目的 | 条款 | 最短通知 | 最长提前 | 时段 | 其他 |
|---|---|---|---|---|---|
| 紧急情况 | 48(2)(a) | 不需要 | — | 不限 | 法律没有定义“紧急” |
| 例行检查 | 48(2)(b) | 48 小时，通知中写明日期 | 14 天 | 8:00–19:00 | 每 4 周最多一次 |
| 复查租客整改 | 48(2)(c) | 48 小时 | 14 天 | 8:00–19:00 | 只能在整改期满后 |
| 污染物检测（如甲基苯丙胺） | 48(2)(ba) | 48 小时，写明原因和检测项目 | 14 天 | 8:00–19:00 | 7 天内书面告知结果（48(3B)） |
| 烟雾报警器合规 | 48(2)(ca) | 24 小时，写明原因 | — | 8:00–19:00 | |
| Healthy Homes 合规 | 48(2)(cb) | 24 小时，写明原因 | — | 8:00–19:00 | |
| 去污工程 | 48(2)(cc) | 24 小时，写明原因 | — | 8:00–19:00 | |
| **必要的维修或保养** | **48(2)(d)** | **24 小时，写明原因** | — | **8:00–19:00** | |
| 租约中约定的服务 | 48(2)(da) | 按租约条件 | — | 按租约 | 如约定的草坪养护 |
| 仲裁庭命令 | 48(2)(e) | — | — | — | |
| 带看（买家、租客、估价师等） | 48(3) | 须**事先征得同意** | — | 合理时间 | 租客不得无理拒绝，可附合理条件 |

其他条款：

- **违法与处罚**：不按上述规定进入属于违法行为（48(4)(a)），惩罚性赔偿最高 **$1,500**（Schedule 1A，“48(4)(a) Unlawful entry by landlord 1,500”）。租客无合理理由拒绝合法进入同样违法（48(4)(b)）。租客或其允许的人在屋内时，以武力或武力威胁进入构成刑事犯罪，最高监禁 3 个月或罚款 $3,000（48(5)–(6)）。
- **范围**：s 48 的 premises 不包括 land or facilities（48(7)）。Tenancy Services 的解释是，进入院子做约定或必要的维护（洗外墙、清理排水槽、清除危险物）不需要通知，但不能影响租客安宁（[Tenancy Services – Access](https://www.tenancy.govt.nz/maintenance-and-inspections/access/)）。
- **非必要工程**（如外观翻新）不属于 48(2)(d)，要和租客商定时间（同上）。

### 1.2 通知的形式与送达

**一手来源**：RTA s 136（Service of documents）、s 13AB（address for service），同上合并版。

- 送达方式：当面交付；寄到对方提供的送达地址；投进送达地址的信箱或醒目地贴在门上；**发送到对方提供的电子地址**（s 136(1)(d)）。“电子地址”包括电子邮件、传真号、**手机号码**或即时通讯账号，前提是传过去的信息“便于日后查阅”。手机号码和即时通讯账号是 2025-03-20 起由 2024 年修正案加入的。
- 对租客还可以：寄到或投进租赁物业本身；交给物业里看起来满 16 岁的住户；交给通常付租的人或租客授权的代理人（s 136(2)）。
- **视为送达时间**（没有反证时）：
  - 邮寄：寄出后**第 4 个工作日**（s 136(6)）
  - 投信箱或贴门：**第 2 个工作日**（s 136(7)）
  - 电子地址：**17:00 以后**发出的，算**下一个工作日**（s 136(8)）
  - 证明电子送达时，证明已正确发到该地址即可（s 136(10)）
- **当面口头同意**：只有“进入时或进入前一刻自愿给出的同意”能替代通知（48(1)(a)）。几天前在 App 里点的“确认时段”在法律上不等于 48(1)(a) 的同意，不能用来代替法定通知。（这是根据法条措辞做的推断，待律师确认。）

### 1.3 记录保留

RTA s 123A：房东在租期内及**租约终止后 12 个月**内必须保留以下材料：租约、**租期内的检查报告**、**规定的电气工作、卫生管道、燃气等维修保养记录**、专业技工的报告、Healthy Homes 合规记录，以及**房东（或其代理）与租客的往来通知和通信**。在这 12 个月内，MBIE 首席执行官可以书面要求出示。

### 1.4 对产品的直接约束

- **E1. 预约必须经过法定通知这一步，不能跳过。** 工单类型对应进入目的：维修对应 48(2)(d)，Healthy Homes 对应 (cb)，烟雾报警器对应 (ca)，例行检查和退租前检查对应 (b)，复查整改对应 (c)。系统按目的自动定最短通知期和时段：
  - 可选时段只能落在 8:00–19:00 之内，**到场时间加上预计工时**都要在这个窗口里。
  - 最早可约时间 = 通知的**视为送达时间** + 24 或 48 小时，而不是从点击发送那一刻算。例如 17:00 以后发的短信或邮件从下一个工作日起算，邮寄要加 4 个工作日。
  - 检查类：通知最多提前 14 天；同一租约 4 周内只能有一次例行检查，系统按物业和租约计数，超出就拦截。
- **E2. 通知内容**：维修类通知必须写明“进入的原因”（法条原文 “the reason for it”）；检查类必须写明具体日期。模板要包含物业地址、日期、时段、目的或原因、进入人员（物业公司或工人所属公司），以及改期联系方式。
- **E3. 送达渠道**：只发到租客登记的 address for service（邮箱、手机号）。没有登记电子地址时，退回线下送达，系统相应延后最早可约时间。要留存发送记录（时间戳、渠道、收件地址、内容快照）作为送达证明（s 136(10)）。
- **E4. 紧急工单**：允许不通知直接派单，但要记录紧急原因、发现时间和现场照片，事后通知租客。由于“紧急”没有法定定义，产品要限定哪些类别可以走紧急通道，例如漏水、火灾后、断电、燃气泄漏、安全风险，并由物业经理确认。
- **E5. 改期**：改到更早的时间要重新满足通知期；租客当场口头同意时，工人在 App 里记录“租客当场同意”，附时间和地点，作为 48(1)(a) 的依据。
- **E6. 带看和拍摄宣传照**属于 48(3)，必须事先征得同意，不能只发通知。平台如果承接摄影 SKU，在租期内拍摄要走“征得同意”流程。
- **E7. 终检时间**：终检在**租约终止、钥匙交回之后**做，这时已不在租期内，不受 s 48 限制（这与 docs/03 第 7.2 节“物业经理确认钥匙已收回”一致）。如果需要在租客搬出前做“退租前检查”，那属于 48(2)(b)：48 小时到 14 天通知，并占用 4 周一次的额度。
- **E8. 保留期限**：进入通知、往来消息、检查报告、电气和管道工单记录，至少保留到租约终止后 12 个月（s 123A），保留策略要按租约终止日计算。

---

## 2. 《2020 年隐私法》

**一手来源**：[Privacy Act 2020](https://www.legislation.govt.nz/act/public/2020/0031/latest/LMS23223.html)（现行合并版，含 Privacy Amendment Act 2025）；隐私专员办公室（OPC）指引 [Privacy Act guidance for landlords and property managers (2025-02)](https://www.privacy.org.nz/assets/New-order/Resources-/Publications/Guidance-resources/Rental-guidance/2025_02_14-Privacy-Act-guidance-for-landlords-A1050761.pdf)。

### 2.1 平台的法律地位：代理还是独立持有者（s 11）

- s 11(1)–(2)：A 为 B 持有信息（作为代理人，或为保管、处理），信息**视为由 B 持有**，不算 A 持有。
- s 11(3)：**A 一旦把信息用于自己的目的或另行披露，就视为 A 和 B 共同持有**。
- s 11(4)：A 是否在新西兰境外、信息是否存放在境外，都不影响上述认定。
- s 11(5)：B 交给 A、A 把信息及处理结果交还 B，都不算“使用”或“披露”。
- OPC 指引：房东把租客信息存放在云服务商等其他企业，**仍然要对这些信息负责**；存储方发生泄露时，房东要负责应对（landlords guidance p.8）。物业经理和房东可能同时持有同一份信息，两者都要保证安全。

### 2.2 跨境处理（IPP 12）

- IPP 12 只管把信息**披露**给境外主体。允许披露的条件包括：当事人在被明确告知风险后授权；对方在新西兰经营且受本法约束；对方所在法域有可比的保护；对方参加了规定的约束性机制；对方位于规定的国家；或通过合同等方式提供可比的保护（IPP 12(1)(a)–(f)）。OPC 提供了合同范本（[IPP 12 Model Clauses](https://www.privacy.org.nz/assets/New-order/Your-responsibilities/Sending-information-overseas/2.-IPP-12-Model-Clauses-Guidance-Document-web-Oct.pdf)）。
- OPC 的 IPP 12 指引：使用境外云服务或代理来存储、处理数据，**只要对方不把信息用于自己的目的，就不算 IPP 12 意义上的披露**（[Disclosing personal information outside New Zealand](https://www.privacy.org.nz/responsibilities/disclosing-personal-information-outside-new-zealand/)；[Principle 12 guidance PDF](https://www.privacy.org.nz/assets/New-order/Your-responsibilities/Sending-information-overseas/2020-10-23-Principle-12-Guidance-A715314.pdf)）。

### 2.3 收集、照片与告知

- **IPP 1、4**：只为合法且必要的目的收集，手段要合法、公平，不能不合理地侵扰。
- OPC 对检查照片的指引（landlords guidance p.4）：检查时收集的信息不应超过评估房屋维护状况所需；**照片里不应有人，也不应特意拍租客的私人物品**，除非这些物品违反租约；为管理租约拍的照片**未经租客同意不得用于出售物业**。
- OPC 案例：中介员工未按 RTA s 48 进入并拍照，被认定为以违法手段收集信息（[Case note 5421 (1995)](https://www.privacy.org.nz/resources-and-learning/case-notes-and-court-decisions/case-note-5421-1995-a-real-estate-agent-s-employee-entered-complainant-s-flat-and-took-photographs/)）。**也就是说，违规进入时拍的照片，本身还会构成隐私违法。**
- **IPP 3A**（2026-05-01 起生效，Privacy Amendment Act 2025）：从当事人以外的渠道间接收集信息时，要采取合理措施让当事人知道收集了什么、目的、接收方、收集方和持有方的名称地址、查阅和更正权。如果收集方之前已经告知过，可以免除（IPP 3A(3)）。
- **IPP 6、7**：租客有权查阅和更正含有其个人信息的照片和记录（OPC landlords guidance 也明确了照片的查阅权）。

### 2.4 安全与保留（IPP 5、9）

- IPP 5：采取合理的安全措施防止丢失、未经授权的访问、使用、修改、披露；交给服务提供方时，要尽力防止对方滥用。
- IPP 9：保留期限不得超过合法用途所需。
- OPC 指引（landlords guidance p.10–11）：没有合法理由后就要安全删除；其他法律要求保留的，按那些法律执行。例如 RTA 要求租约结束后保留 12 个月，部分业务记录要保留 7 个税务年度。

### 2.5 隐私泄露通报（Part 6 subpart 1）

- s 112：privacy breach 包括未经授权或意外的访问、披露、修改、丢失、销毁，以及导致机构无法访问信息的情况（如勒索软件），不论是否持续。
- s 113：判断是否“可能造成严重伤害”时须考虑：已采取的补救措施、信息的敏感程度、可能的伤害、获取者是谁、是否有安全措施保护。
- s 114、115：发生可通报的泄露后，要**尽快（as soon as practicable）**通知隐私专员和受影响的个人；无法逐一通知时，改为发公告。
- s 118：无合理理由不通知隐私专员，最高罚款 **$10,000**。
- OPC 的期望：**知悉后不超过 72 小时**（landlords guidance p.12；[NotifyUs](https://www.privacy.org.nz/responsibilities/privacy-breaches/notify-us/)；[Breach management](https://www.privacy.org.nz/responsibilities/poupou-matatapu-doing-privacy-well/breach-management/)）。可以先报已知信息，之后补充。
- s 201：每个机构都必须任命隐私官（privacy officer）。

### 2.6 对产品的直接约束

- **P1. 法律定位**：平台与物业公司的条款要写明平台是物业公司的代理或处理方，按 s 11 处理；**平台不得把租客信息用于自己的目的**，否则就成为独立持有者，承担全部 IPP 责任，境外传输也可能变成 IPP 12 意义上的披露。具体包括：不拿租客数据或照片训练模型；不做跨物业公司的租客画像；不做营销。这与 ADR-0002 的“按物业公司隔离”一致，应写进 ADR 或服务条款。
- **P2. 境外子处理方**：云托管、LLM API、短信网关等如果在境外，要确认对方合同条款**不把数据用于自身目的**（如不用于训练、不留存）。做不到这一点时，要按 IPP 12(1)(f) 签合同条款（可用 OPC 范本）。最好维护一份子处理方清单，供物业公司查看。
- **P3. 照片规范**：工人和检查员的拍照指引及 App 提示里要写明：不拍人、不特意拍私人物品、不拍抽屉内部（只在需要记录损坏时拍衣柜内部）。可以考虑在 AI 质检环节检测人脸并提示重拍或打码，但**原图要单独保留作为证据**（见 4.3）。租期内拍的照片要标明“仅限租约管理用途”，不能直接流入摄影或营销 SKU。
- **P4. 告知**：给物业公司准备隐私告知模板（供写入租约或租客通知），说明平台会收到哪些信息、用途、保存在哪里、查阅渠道，以满足 IPP 3 和 3A(3) 的“事先已告知”豁免。
- **P5. 最小授权**：租客电话、门禁码、钥匙信息按工单授权给工人，完工后收回，并记录访问（与 docs/03 第 2.6 节、GLOSSARY“访问记录”一致）。门禁码泄露属于 s 113 的“敏感信息”，评估时风险较高。
- **P6. 保留策略**：按租约终止日计算。检查报告、进入通知、通信、电气和管道维修记录至少保留 12 个月（RTA s 123A）。进入争议或仲裁程序的案卷保留到结案。其余照片和联系方式到期删除，并在物业公司层面可配置。租客查看终检报告的 90 天窗口（GLOSSARY）是访问权限设计，与保留期是两回事。
- **P7. 泄露响应**：平台要在合同里承诺**发现后尽快（建议 24 小时内）通知物业公司**，以便物业公司在 72 小时内向 OPC 通报。平台要准备事件响应流程、审计日志和影响范围查询（按物业公司、租约、个人），并任命隐私官（s 201）。
- **P8. 查阅请求**：要能按租客导出其个人信息（含照片），供物业公司处理 IPP 6 请求。

---

## 3. 执照登记册：EWRB（电工）与 PGDB（水管、燃气、排水工）

### 3.1 法律框架

两部法律的结构几乎相同：

| | 电工 | 水管、燃气、排水工 |
|---|---|---|
| 法律 | [Electricity Act 1992](https://www.legislation.govt.nz/act/public/1992/0122/latest/whole.html) Part 10 | [Plumbers, Gasfitters, and Drainlayers Act 2006](https://www.legislation.govt.nz/act/public/2006/0074/latest/whole.html) Part 2 |
| 登记册目的 | s 126 | s 72 |
| 只能按法规规定的条件查询 | s 139 | s 85 |
| 只能为法定目的查询 | s 140 | s 86 |
| 违反上述规定的查询构成侵犯隐私（Privacy Act s 69） | s 141 | s 87 |

法定目的（s 126 和 s 72 基本一致）：让公众**确认某人是否注册或持有执业执照，以及执照状态和历史**；挑选合适的人来做相关工作；知道如何联系；了解过去 3 年的纪律处分。另外还用于服务监管机构自身的职能。

### 3.2 查询入口与条款

- **EWRB**：[Find Electrical Workers（MBIE Kete）](https://kete.mbie.govt.nz/EW/EWPRSearch/)。页面写明：“Under section 140 of the Electricity Act 1992, you cannot use the information in this register for any other purpose. If you do, you are breaching the Privacy Act 2020.” 可以按姓名（支持 `%` 通配）、城镇、执照类型、注册类别查询，也可以按注册号查询（格式如 `E 123456`、`EST 123456`），注册号印在执照卡或电子执照上。
- **PGDB**：[Search the register](https://www.pgdb.co.nz/for-consumers/search-the-register) 链接到单页应用 `www2.pgdb.co.nz/public-register`。页面上的“Privacy notice for practitioner register”列出的查询方式只有：按姓名或部分姓名、城镇或邮编、公司名、注册类别。并写明：“Any search of the register for any purpose or by any means not set out above may be an interference with a person’s privacy and is prohibited.”
- **API 与开放数据**：两个机构都**没有公开文档化的 API**，也没有在 data.govt.nz 等处发布数据集（检索未发现）。PGDB 前端代码里调用了一个内部后端 `pgdb-api.pgdb.co.nz/v1`，但它没有公开文档和使用条款，**不应当作集成接口使用**。（另一个相关系统是 WorkSafe 的 [Electricity and Gas High-Risk Database](https://www.worksafe.govt.nz/topic-and-industry/energy-safety/electricity-and-gas-high-risk-database/what-is-the-eghr/)，它记录的是高风险工作，不是执照登记册。）

### 3.3 结论：能否程序化查询

**不能把它当作开放 API 用。** “核实我们平台上的工人是否持有有效执照”属于法定目的，但：

1. 查询必须按法规规定的条件进行（s 139 / s 85），而 PGDB 列出的方式里没有“自动化或批量”。
2. 违规查询本身就构成 Privacy Act 下的侵犯隐私（s 141 / s 87），责任在查询方。
3. 没有公开 API 和条款，抓取网页或调用内部接口既有法律风险，页面改版后也会失效。

如果确实需要自动化（例如工人很多、要定期批量复核），应**书面向 EWRB 或 MBIE 以及 PGDB 申请数据访问**，明确目的和频率。这一点待联系确认。

### 3.4 对产品的直接约束

- **L1. 入驻核验**：服务商或工人登记执照类别和注册号；平台运营人员或服务商管理员在官方登记册**逐个人工查询**，把查询结果（截图或 PDF、查询时间、操作人、执照类型、到期日）存为核验记录。
- **L2. 到期提醒**：按记录的到期日提前提醒复核；过期前未复核的，自动停止派发需要该执照的工单类型。
- **L3. 工单类型与执照绑定**：需要执照的工作（规定的电气工作、卫生管道、燃气、排水）只能派给持有对应类别有效执照的人。
- **L4. 只为核验而查**：查询结果只用于核验，不能用来建立“行业人员目录”或拉新营销。
- **L5. 工作记录**：完工记录（谁做的、执照号、做了什么、合规证书如 CoC 或 ESC 等的附件）要能导出给物业公司，以满足 RTA s 123A(1)(c) 的保留要求。（具体证书种类不在本次调研范围内。）

---

## 4. 终检报告作为押金争议证据：Tenancy Tribunal 的实践

### 4.1 法律规则

- **举证责任与标准**：按民事标准，由申请方以“可能性权衡”证明自己的主张；“独立证人、佐证文件和**照片**可能是完成举证的重要部分”（[[2024] NZTT 4551975](https://forms.justice.govt.nz/search/Documents/TTV2/PDF/10458189-Tribunal_Order_Redacted.pdf), paras 3–4）。
- **损坏责任的分配**（RTA s 49A–49B，2019 年起施行）：租客**在任何情况下都不对正常磨损（fair wear and tear）负责**（s 49A(2)）。租客过失造成的损坏，赔偿上限为保险免赔额与 4 周租金中的较低者，没有保险的为 4 周租金（s 49B(3)）。**房东必须证明损坏不是正常磨损**（s 49B(8)(a)(i)）；租客则要证明损坏不是故意、不是过失造成，也不是宠物造成（s 49B(8)(b)，其中宠物一项自 2025-12-01 起施行）。
- **清洁标准**：租客退租时要让房屋“合理清洁、合理整洁”（RTA s 40(1)(e)(iii)），不要求一尘不染。仲裁庭的说法是：“There is no scientific way to determine what is reasonably clean and tidy, and the Tribunal must evaluate the evidence available, and in particular inspection reports and photographs”（[[2026] NZTT 5360141](https://forms.justice.govt.nz/search/Documents/TTV2/PDF/13214786-Tribunal_Order_Redacted.pdf), para 27）。该案中，仲裁庭根据退租照片和清洁发票，只支持了厨房部分的清洁费（$80），其余与租期内霉菌问题相关的清洁被认定为房东的责任（para 28）。

### 4.2 程序要求

**一手来源**：[Practice Direction 4/2026 – Applications to the Tribunal](https://www.justice.govt.nz/assets/Documents/Publications/Tenancy-Practice-note-4-Applications-to-the-Tribunal.pdf)（2026-03-18 修订）。

- 申请时“应当”提交的相关证据包括：证明损失或损坏性质和程度的**发票、保险信息和照片**（para 14(e)）。
- **所有证据都会给对方看**（para 17）。与案件无关的个人信息（地址、出生日期、银行记录等）可以涂黑，涂黑部分不会被考虑（para 19）。**与案件相关的信息不得涂黑**，只能申请禁止公开（para 21）。
- [Guidance to Tribunal users on the use of AI](https://www.justice.govt.nz/assets/Documents/Publications/Guidance-to-Tribunal-users-on-the-use-of-AI.pdf)：AI 可能“create fake or altered material … realistic images”；提交不准确的材料会降低可信度，严重时会被驳回。**仲裁庭询问时，必须披露是否使用了 AI**。
- Tenancy Services 的建议：入住时双方一起检查并签署检查报告；检查时拍照，避免拍到租客物品；退租前双方一起检查，最终检查报告要双方认可（[Inspections](https://www.tenancy.govt.nz/maintenance-and-inspections/inspections/)；[Preventing problems with bonds](https://www.tenancy.govt.nz/rent-bond-and-bills/bond/preventing-problems-with-bonds/)；[Property inspection report 模板](https://www.tenancy.govt.nz/assets/forms-templates/property-inspection-report-fillable.pdf)）。
- 仲裁庭的裁决会在 [justice.govt.nz 公开](https://www.justice.govt.nz/tribunals/tenancy/orders/)，可以按需申请禁止公开当事人姓名（RTA s 95A）。

### 4.3 对产品的直接约束

- **T1. 逐项对照入住报告**：终检要按入住报告的同一结构（房间加项目）逐项记录，每项都有“入住状态”和“退租状态”两栏，再加照片。没有入住报告的物业要提示物业经理：举证会很弱。
- **T2. 照片要能证明“何时、何地、未被修改”**：
  - 只允许 App 内拍摄，或至少标记“相册导入”。由服务端记录拍摄时间、上传时间、GPS（如有）、设备和操作人。
  - 原图不可修改：存储原始字节和哈希，写入后禁止覆盖。AI 处理（打码、增强、标注）只能生成**派生副本**，并明确标注。提交证据时给出原图，并能说明 AI 用在了哪里（应对仲裁庭的 AI 披露要求）。
  - 同一位置先拍全景再拍特写，以便判断损坏程度。
- **T3. 平台只记录，不判定责任**（docs/03 第 7.2 节）：对正常磨损和租客损坏的判定由物业经理逐项做出，平台记录判定人和时间。报告中避免使用带结论的措辞（如“租客损坏”），改用“与入住记录不符”。
- **T4. 证据包导出**：一键导出 PDF 加原图压缩包，包括入住和退租对照表、照片（含元数据）、清洁和维修发票、通知和通信记录（以证明进入合法）。导出时可以选择涂黑与案件无关的个人信息，但不能涂黑相关内容（PD 4 paras 19–21）。
- **T5. 终检必须在清洁和维修之前**（docs/03 第 7.2 节已定），并且系统要强制这个顺序。否则房东无法证明“不是正常磨损”，s 49B(8) 的举证会落空。
- **T6. 租客参与**：支持租客在线查看和确认终检报告，或提出异议并上传自己的照片（与 GLOSSARY 的 90 天查看窗口相衔接）。
- **T7. 保留**：终检报告和照片至少保留到租约终止后 12 个月（s 123A），发生争议的保留到结案。

---

## 5. 待确认事项

1. 在 App 里事先确认的时段，能否算作 48(1)(a) 的“同意”（本文的推断是不能）。请律师确认。
2. “紧急”的边界：哪些工单类别可以走免通知通道，需要和物业公司以及律师一起定清单。
3. 向 EWRB 或 MBIE 以及 PGDB 书面询问：是否提供程序化核验（API、批量查询或数据共享协议）。
4. 平台作为 s 11 代理的合同条款，以及境外子处理方（云、LLM、短信）清单的 IPP 12 评估。
5. 照片和联系方式在 12 个月之后的具体保留期限，由物业公司配置还是平台统一规定。

## 来源

- Residential Tenancies Act 1986（s 2、13AB、40、48、49A、49B、95A、123A、136、Schedule 1A）：https://www.legislation.govt.nz/act/public/1986/0120/latest/DLM95213.html
- Privacy Act 2020（s 11、69、112–118、201；IPP 1–13，含 IPP 3A）：https://www.legislation.govt.nz/act/public/2020/0031/latest/LMS23223.html
- Electricity Act 1992（s 126、136–141）：https://www.legislation.govt.nz/act/public/1992/0122/latest/whole.html
- Plumbers, Gasfitters, and Drainlayers Act 2006（s 72、84–87）：https://www.legislation.govt.nz/act/public/2006/0074/latest/whole.html
- Tenancy Services – Access：https://www.tenancy.govt.nz/maintenance-and-inspections/access/
- Tenancy Services – Inspections：https://www.tenancy.govt.nz/maintenance-and-inspections/inspections/
- Tenancy Services – Preventing problems with bonds：https://www.tenancy.govt.nz/rent-bond-and-bills/bond/preventing-problems-with-bonds/
- OPC – Privacy Act guidance for landlords and property managers (2025-02)：https://www.privacy.org.nz/assets/New-order/Resources-/Publications/Guidance-resources/Rental-guidance/2025_02_14-Privacy-Act-guidance-for-landlords-A1050761.pdf
- OPC – Disclosing personal information outside New Zealand：https://www.privacy.org.nz/responsibilities/disclosing-personal-information-outside-new-zealand/
- OPC – NotifyUs：https://www.privacy.org.nz/responsibilities/privacy-breaches/notify-us/
- OPC – Case note 5421 (1995)：https://www.privacy.org.nz/resources-and-learning/case-notes-and-court-decisions/case-note-5421-1995-a-real-estate-agent-s-employee-entered-complainant-s-flat-and-took-photographs/
- EWRB 公共登记册（MBIE Kete）：https://kete.mbie.govt.nz/EW/EWPRSearch/
- PGDB – Search the register：https://www.pgdb.co.nz/for-consumers/search-the-register
- Tenancy Tribunal Practice Direction 4/2026：https://www.justice.govt.nz/assets/Documents/Publications/Tenancy-Practice-note-4-Applications-to-the-Tribunal.pdf
- Tenancy Tribunal – Guidance on the use of AI：https://www.justice.govt.nz/assets/Documents/Publications/Guidance-to-Tribunal-users-on-the-use-of-AI.pdf
- [2024] NZTT 4551975：https://forms.justice.govt.nz/search/Documents/TTV2/PDF/10458189-Tribunal_Order_Redacted.pdf
- [2026] NZTT 5360141：https://forms.justice.govt.nz/search/Documents/TTV2/PDF/13214786-Tribunal_Order_Redacted.pdf
