# Palace 12 个待确认问题：公开资料能回答到哪一步

> 对应 issue #3，回答 `docs/03_Technical_Assessment.md` 6.3 节的 12 个问题。调研日期 2026-12-03。
> **我们没有真实 Palace 账号**，以下结论全部来自公开资料。一手来源按可信度排序：
> 1. SwaggerHub 上 owner=Palace 的 8 份规格原始 JSON（[列表][specs]；Agreement、CRM、Maintenance、Mobile 四份最后更新到 2025-12-18）。
> 2. Palace 支持中心（support.getpalace.com）的开发者文章。该站点直连时 TLS 握手失败，内容取自 Wayback Machine 2024-06～09 的快照，链接见文末。
> 3. MRI 官网（Palace 产品页、集成页、合作伙伴页、2022 年支持更新公告）。
>
> 置信度标注：**[文档确认]** 表示一手资料原文写明；**[合理推测]** 表示根据一手资料推断，尚未核实；**[无法回答]** 表示公开资料里没有，必须用账号验证或向 Palace / MRI 询问。

## 结论速览

1. **认证**：HTTP Basic（用户名 + 密码），凭证**由 Palace 发放、绑定到一家物业公司的数据库**，不是物业公司在 Palace 界面里自助生成。规格本身没有写 `securityDefinitions`。[文档确认]
2. **合作伙伴级费用**：确认“第三方方案商做合作伙伴级集成”要收费，但金额和条款不公开，写在双方另签的 Specific Terms 里。现在的入口是 MRI 的 Partner Connect 合作伙伴计划。[部分文档确认，金额无法回答]
3. **限流 / 分页**：标准接口**没有分页**，都是全量返回。限流由 Palace 按合作伙伴单独书面通知，超限可额外收费或暂停访问。具体数值和响应时间公开资料没有。[部分文档确认]
4. **Palace Liquid**：没有官方文字明确说明。API 规格 2025 年仍在更新，主机始终是 `api.getpalace.com`，看起来是同一个后端数据库。[合理推测]
5. **测试环境**：Palace 有“开发者账号”和“演示数据库”，现在通过 MRI 合作伙伴申请。[文档确认，具体形态无法回答]
6. **数据使用条款**：《Palace API Terms of Use》**字面上禁止汇总（aggregate）和数据挖掘 Palace 数据，禁止明示许可以外的数据分析，也禁止用它做与 Palace 服务“类似或竞争”的产品**。AI 没有提到。这是 12 条里风险最大的一条。[文档确认]
7. **`TenancyStatus`**：规格里没有 enum，更新说明三次提到 Active、Inactive、Debtor(s)。[文档确认取值，是否完整无法回答]
8. **`TenancyTerminationReason`**：类型是普通 string，没有 enum，也没有提供选项列表的接口。示例值看起来来自固定选项。[合理推测：Palace 里是下拉选项，对接时按自由文本处理]
9. **ChangeCode**：官方原文是“每次更新加 1，可用来判断记录自上次请求以来是否改过”。但**服务端不能按 ChangeCode 过滤**，仍然要全量拉取，只是本地可以跳过没变的记录。[文档确认]
10. **退租撤回时的字段变化**：公开资料只说明 `v2PreviousAvailableProperty` 会给出撤回原因；租约上的 `TenancyTerminationDate` 等字段会不会清空，没有写。[无法回答]
11. **日期格式**：已整理出至少 6 种格式，**同一个字段在不同接口里格式也不一样**，而且没有时区。需要一个按字段配置、能容错的解析器。[文档确认]
12. **入住检查报告**：第三方检查 App 按官方建议把报告作为物业日志附件写入（Diary Group `SYS001`）。标准接口能列出附件，**下载文件内容要 Premium**。Palace 自家检查 App 的历史也在 Premium 接口里。[文档确认]

---

## 逐条结论

### 1. 认证方式与凭证发放

**结论：HTTP Basic Auth，凭证由 Palace 按公司发放。** [文档确认]

- 8 份规格 JSON 都没有 `securityDefinitions` 和 `security` 字段，401、429 响应也没有定义（我们逐个检查过）。所以规格本身不能说明认证方式。
- 支持中心《Other - Power BI Connection》（2021-09）原文：选择 “Basic”，然后 “type in an API 'Username' and 'Password' provided by Palace as well as the base URL (https://api.getpalace.com). If you do not have authentication details, please request one at api-feeds@getpalace.com **for your company**.” [来源][pbi]
- 旧版 SOAP 文档原文：“This service uses an SSL Certificate for Transport Security with Basic Authentication.” [来源][wcf]
- 条款里对凭证的定义：“the unique licence key or other credentials **issued by Palace** to the Partner”。[来源][terms]
- CRM 规格里有 `GET /v2GetCompanyDetailsByAPICredentials/JSON`，按调用用的凭证返回**一家**公司（Id、CompanyName、AdminEmail 等）。说明一套凭证对应一家公司的数据库。[来源][crm]
- 旁证：WordPress 插件 *Integrate Palace Properties* 的说明里写着要填 “Palace API username and password”，并以 “an HTTP Basic authorization header with every request” 发送。[来源][wp]（第三方资料，只作佐证）
- 申请渠道有变化：支持中心开发者分类页在 2024-09 的快照里已改为 “For All API Account Setup (Including Developer Accounts) & Queries please visit the Become an MRI Partner page”。[来源][cat]

**仍需确认（问 MRI / Palace）**：
- 合作伙伴模式下，是“每家物业公司一套凭证、由我们集中保管”，还是有“一套合作伙伴凭证 + 各公司授权”的机制？物业公司要怎样授权（书面同意，还是在 Palace 里开启）？
- 凭证会不会过期，能不能轮换，物业公司能不能自行吊销？

### 2. 合作伙伴级集成的费用和条款

**结论：确认要收费，金额不公开。** [部分文档确认]

- 规格和支持中心原文：“There is a NO cost involved in using these contracts **unless you are a 3rd Party solution provider wanting to integrate at a partner level**.”（CRM、Maintenance、Mobile、Agreement、Advertising 各组都这样写）[来源][maint-kb]
- 条款 1.3：“The Partner will pay the Palace API Fees (if any)”，30 天书面通知后可以调价。费用写在 Specific Terms 里，Palace 开给合作伙伴的发票也算 Specific Terms。[来源][terms]
- Premium Insights 另外收费：“This upgrade incurs a cost … contact Palace Support to obtain a 'Premium' API license.” [来源][premium]
- MRI 合作伙伴计划 Partner Connect 的流程：在线申请 → 一周左右安排介绍电话 → 签 NDA 后审阅合同 → 签约后启动。页面没有写费用和档位。[来源][partner]

**仍需确认**：合作伙伴费用的计价方式（固定年费、按接入公司数，还是按调用量）；Premium 的价格，以及能不能只对部分物业公司开通；Specific Terms 范本；Approved Purposes 要怎样写才能覆盖我们的用途（见第 6 条）。

### 3. 频率限制、分页、全量接口的响应时间

**结论：没有分页；限流按合作伙伴单独约定，没有公开数值。** [部分文档确认]

- 分页：标准组的 `v2ViewAll*` 接口没有任何分页参数，只有少量过滤参数（例如 `?current=yes` 排除已归档租约，`v3ViewAllDetailedPropertyBy{Status|Owner|…}` 按维度过滤）。[来源][crm]
- 只有 Premium 有批量限制：交易接口每次最多返回 20,000 条，按交易号递增翻页；巡检历史和变更日志按 `{DateFrom}` 增量查询，最多回溯 5 年；巡检复核最多 3 年。[来源][premium]
- 性能提示：`v2ViewAllDetailedPropertyExtended` 最多只能带 5 个自定义字段参数，原因是 “to keep the performance of large datasets in an acceptable range for both 'payload size' and 'time to run'”；图片 Base64 接口 “Do not use this contract to render images per request as the resulting request will be too slow”。[来源][crm] [来源][adv]
- 条款 3.4（Restrictions on API calls）：Palace 可以书面通知限制调用次数（“including by throttling”），限额由 Palace 自行决定；超限可以另外收费，或暂停访问直到问题解决。[来源][terms]
- 条款 1.2：Palace 可以在 3 个工作日通知后变更或停用接口；如果合作伙伴系统 “fail to operate in the manner reasonably expected by Palace”，可以立即暂停访问。[来源][terms]

**仍需确认（用账号实测 + 询问）**：我们会被分配的调用限额；超限时返回什么（HTTP 状态码、有没有 Retry-After）；一家有 1,000～3,000 套物业的公司，`v2ViewAllDetailedTenancy/JSON?current=yes` 和 `v2ViewAllDetailedProperty/JSON` 的响应时间和体积；有没有建议的调用时段（条款 3.6 提到维护窗口安排在工作时间以外）。

### 4. 是否适用于 Palace Liquid

**结论：大概率适用，但没有官方明文。** [合理推测]

- 在 MRI 和 Palace 的公开资料里，Palace Liquid 是 Palace 的新版云端界面和新版（粉色）检查 App。MRI 在 2022-11 和 2022-12 的支持公告中说：“The pink Palace Liquid app will be the only supported app moving forward”，旧的蓝色和白色 App 在 2022-12-31 或 2023-01 底停用；升级属于 “database upgrade”。[来源][nov22] [来源][dec22]
- 推测依据：
  - API 主机始终是 `api.getpalace.com`，规格在 2024–2025 年仍在加字段，例如 `TenancyStatus`（2025-03）和 `TenancyPetBondRequired`（2025-12）。此时 Liquid 已经是主力产品，看不出有另一套 Liquid API。[来源][crm]
  - MRI 新西兰 Palace 集成页列出 52 家集成伙伴，没有区分 Live 和 Liquid。[来源][mri-int]
  - 旧的 Live 界面和 Liquid 共用同一个公司数据库（升级的是数据库，不是迁移到另一个系统）。
- 公开资料里也看到集成伙伴为 Live 和 Liquid 分别写了操作说明（例如 Tapi 的发票处理）。这些差异在界面操作层面，不在 API 层面。（第三方资料，我们没有抓取到原文）

**仍需确认**：直接问 MRI：“REST JSON API（api.getpalace.com）是否对 Palace Liquid 客户完全可用，有没有 Liquid 专属的端点或字段差异？Palace Live 还在运行吗，有没有停用时间表？”

### 5. 测试或沙箱环境

**结论：有开发者账号和演示数据库，现在通过 MRI 合作伙伴流程申请。** [文档确认存在；具体形态无法回答]

- 旧 SOAP 文档原文：“Please contact development@realbaselive.com for a developer username and password to a **Demonstration database** to test your integration.” [来源][wcf]
- 2024-09 开发者分类页原文：“For All API Account Setup (**Including Developer Accounts**) & Queries please visit the Become an MRI Partner page”。[来源][cat]
- MRI 合作伙伴页把 “Development and demo center” 列为合作伙伴权益之一，但没有细节。[来源][partner]

**仍需确认**：演示数据库是不是独立主机（还是同一个 `api.getpalace.com`，只是用户名不同）；能不能在演示库里模拟退租、撤回、归档等操作（需要 Palace 界面的登录权限，不只是 API 权限）；写回接口（`v2InsertWorkOrder`、`v2PropertyDiaryInvoiceFileValidated`）能不能在演示库里随意调用；有没有 Premium 的演示权限。

### 6. 数据使用条款：存储、跨客户汇总、AI 处理

**结论：条款本身对我们不利，必须在 Specific Terms 里明确豁免。** [文档确认]

来源：《Palace API Terms of Use》，最后更新 2020-06-15，Wayback 快照 2024-06。[来源][terms]

- **存储**：没有禁止为 Approved Purposes 存储数据。但 Palace Data 属于 Confidential Information（第 11 节定义）。终止时必须 “immediately cease using the Palace APIs and Palace Data”，并按 Palace 的指示交还或删除副本（条款 10.3）。
- **跨客户汇总**：条款 3.1 禁止 “**data mine, scrape, crawl, aggregate**, copy, extract or attempt to harvest the Palace Data **for any purpose**”，也禁止 “use Palace Data for any **data analytics** other than as expressly permitted under the Agreement”。按字面理解，把多家物业公司的数据汇总做基准分析或派单模型都会踩线。
- **竞争条款**：条款 3.1 禁止 “use the Palace API or Palace Data to develop or create any **competing or analogous product or service** to the Palace Services”。MRI 自己有 Maintenance Plus，Palace 也有 Work Order 模块，平台的定位（见技术评估 5.4 节）要能经得起这一条的审视。条款 4 还写明 Palace 可以自由做竞争产品，并取得合作伙伴建议的知识产权。
- **个人信息**：条款 7.2 禁止用 Palace Data “to identify or attempt to identify any individual, whether in combination with Partner Data or any other information”。条款援引的是已经被取代的 Privacy Act 1993（现行为 Privacy Act 2020）。
- **Generated Data**：条款 3.2 要求合作伙伴向 Palace 报告由 Palace Data 产生的数据，Palace 要求时还要提供副本。
- **AI**：条款没有提到 AI、机器学习或第三方模型处理。条款 3.1 中“明示许可以外的数据分析”和条款 7.2 中“识别个人”都可能被解读为覆盖 AI 处理。
- 其他：Palace 的赔偿责任上限为 NZD 100；Palace 可以在 3 个工作日通知后变更接口；任何一方可以提前 5 个工作日通知终止。

**仍需确认（写进 Specific Terms）**：
1. Approved Purposes 明确包括“为该物业公司提供维修和 Rent Ready 服务交付，包括本地缓存、工单写回和发票写回”。
2. 允许**按物业公司隔离**存储（我们本来就按公司隔离，见技术评估第 8 节）。是否允许**去标识化后跨公司汇总**用于定价和派单，要明确书面同意，否则就不做。
3. 允许把工单描述、照片等交给 LLM 处理，说明供应商和数据驻留地。
4. 平台不被视为“competing or analogous product”的书面确认。
5. 终止后的数据删除期限，以及平台自有数据（订单、证据、成本）不属于 Palace Data 的确认。

### 7. `TenancyStatus` 的取值

**结论：已知 Active、Inactive、Debtor(s)，规格没有 enum。** [文档确认取值，完整性无法回答]

- 字段定义：`TenancyStatus: {type: string, example: "Active"}`，没有 enum 和 description。[来源][crm]
- 更新说明（2025-03-11）在不同规格里写法略有不同：“to check for Active, Inactive **and Debtors**”（Agreement、Maintenance、Mobile）和 “Active, Inactive **or Debtor** status”（CRM）。[来源][crm] [来源][maint]
- 同一个模型里另有布尔字段 `TenancyDebtor` 和 `TenancyArchived`。Debtor 状态和 `TenancyDebtor` 的关系不清楚。[来源][crm]
- 已归档（archived）和状态是两个维度：`v2ViewAllDetailedTenancy/JSON` 返回当前和已归档的全部租约，加 `?current=yes` 只返回当前租约（2025-09 的说明）。

**仍需用账号确认**：调用 `v2ViewAllDetailedTenancy/JSON`，统计 `TenancyStatus` 实际出现过的值（拼写是 `Debtor` 还是 `Debtors`，有没有空值）；退租以后状态什么时候从 Active 变成 Inactive（在搬离日当天，还是物业经理手动结束时）；状态和 `TenancyArchived` 的先后关系。

### 8. `TenancyTerminationReason` 是固定选项还是自由文本

**结论：API 层面是自由字符串；业务上很可能是 Palace 里配置的下拉选项。** [合理推测]

- 字段定义：`{type: string, example: "Short Term Care - refuge/care/rehab/family"}`，同时新增的 `TenancyTerminationNextHoused` 示例是 `"Family/friends"`。都没有 enum。[来源][crm]
- 物业的启用和停用原因有专门的选项接口（`v2ViewAllDetailedPropertyActiveReasons/JSON`、`…InactiveReasons/JSON`），**终止原因没有对应的选项接口**。[来源][crm]
- 示例值的措辞像社会住房的离租统计分类（“refuge/care/rehab/family”），同一批规格里还有社会住房空置相关的 Premium 接口。推测这两个字段是为社会和保障性住房的报告需求加的，选项可能是系统预设，也可能由公司自己配置。

**仍需确认**：问 Palace 选项列表是系统级固定还是公司可配置，有没有完整清单。在没有确认前，适配层按自由文本保存原值，只用 `TenancyTerminationDate` 是否有值来判断退租，不依赖原因的取值。

### 9. `TenancyChangeCode`、`PropertyChangeCode` 是否每次修改都递增

**结论：是，每次更新加 1。但只能用于本地跳过，不能用于服务端增量拉取。** [文档确认]

- Advertising 规格对 `PropertyChangeCode` 的描述原文：“Code indicating how many times this record has been updated. **The code is incremented by 1 on each update.** This can also be used to track if the record has been updated since the last request.” [来源][adv]
- 旧 SOAP 文档对 Owner、Property、Tenancy、WorksOrder 都有 ChangeCode（类型 LONG），并说明：“'OwnerChangeCode' allows developers to only update changed records … If this information has not changed for a previous sync. then no update is required within the 3rd party system.” [来源][wcf]
- 所有 `v2ViewAll*` 接口都**没有** “changed since” 类参数，所以每次仍要全量拉取，ChangeCode 只能减少本地比对和写库的工作量。
- Premium “变更日志” 的范围比技术评估 4.1 节写的窄：只有 `ChangeLogArchived`（归档）和 `ChangeLogActiveInactive`（物业启用和停用）两个接口，**不是通用的字段级变更日志**，不能用来获得租约字段的精确变更时间。[来源][premium]

**仍需用账号确认**：以下变化会不会让 `TenancyChangeCode` 加 1：
- 子表（`TenancyTenants` 中的租客增减）的变化；
- 系统计算字段（`TenancyRentOwing`、`TenancyRentPaidToDate`、`TenancyLastPaymentDate`）随收租自动变化。

如果后者也会加 1，ChangeCode 会频繁跳动，对“退租相关字段是否变化”的判断帮助不大，仍需对关心的字段做字段级比对。

### 10. 退租撤回时各字段如何变化

**结论：公开资料只覆盖了物业侧（`v2PreviousAvailableProperty`），租约侧无法回答。** [无法回答]

- 已确认：物业的“可租日期”被撤下后，`v2PreviousAvailableProperty/JSON/{PropertyCode}` 返回 `PropertyDateAvailableRemoved`（yyyy-MM-dd）和 `PropertyDateAvailableRemovedReason`。后者是多行文本，用冒号分隔，例如 `"Property Date Available Removed\r\nReason : Withdrawn\r\nComments : Tenant not vacating"`。说明原文：“If a property is no longer showing in the latest call that existed in previous calls you can use the /v2PreviousAvailableProperty/JSON/ contract to get information regarding the leased or withdrawn status”。[来源][adv]
- 没有确认的：租客撤回退租通知后，`TenancyTerminationDate`、`TenancyTerminationReason`、`TenancyDateEnded`、`TenancyStatus` 会被清空、保留，还是改值；`PropertyDateAvailable` 会不会清空。

**仍需用演示库验证**（脚本化步骤）：在 Palace 界面录入退租 → 拉取快照 A → 撤回退租 → 拉取快照 B → 对比 tenancy 和 property 两组字段，以及两次的 ChangeCode。同时观察 `v2PreviousAvailableProperty` 是不是只在撤下可租日期时才有记录。

### 11. 日期格式

**结论：至少 6 种格式，按字段而不是按接口区分，都没有时区。** [文档确认]

规格示例里出现的格式（[crm] [adv] [premium] [hh] [ins]）：

| 格式 | 示例 | 出现位置 |
|---|---|---|
| `yyyy-MM-dd` | `2019-08-14` | 租约日期（`TenancyDateStarted/Ended`、`TenancyLeaseDateEnded`、`TenancyTerminationDate`、`TenancyCommencement`）、工单 `WorkOrderDateScheduled`、所有 Insert/Update 请求体；Advertising 规格明确写了 “formatted as yyyy-MM-dd” |
| `d/MM/yyyy h:mm:ss a.m.` | `21/07/2011 12:00:00 a.m.` | CRM、Agreement、Maintenance 的物业 `PropertyDateAvailable`、`PropertyStartDate`；Agent、Owner 的日期 |
| `d/M/yyyy hh:mm:ss AM` | `24/8/2021 12:00:00 AM`、`14/12/2022 01:42:00 AM` | Insurance / Body Corp、Healthy Homes 的合规日期 |
| `dd/MM/yyyy` | `12/12/2018` | `OwnerEndDate` |
| `yyyy-MM-dd HH:mm:ss` | `2018-08-24 02:48:16` | Premium 的变更日志、导入时间、社会住房空置记录 |
| 拼写不一致 | `10/11/2017 12:00:00 a.m`（缺末尾句点） | `SupplierLastTransactionDate` |

- **同一字段在不同接口格式不同**：`PropertyDateAvailable` 在 CRM、Agreement 的 `v2ViewAllDetailedProperty` 里是 `21/07/2011 12:00:00 a.m.`，在 Mobile 的 `v2ViewAllDetailedPropertyInspection` 和 Advertising 里是 `yyyy-MM-dd`。
- `a.m.` / `AM` 的写法和是否补零，像是服务端按 .NET 的 en-NZ 区域设置直接 ToString 的结果。推测实际返回可能随服务器区域设置变化，示例不一定准确。[合理推测]
- 都不带时区。推测为新西兰当地时间（Pacific/Auckland），澳洲客户可能是当地时间。[合理推测]
- 工单的 `last_modified_date` 在更新说明（2024-08）里提到了，但没有出现在响应 schema 中，格式未知。[来源][maint]

**仍需用账号确认**：实际返回的每个日期字段的真实格式（尤其是 `last_modified_date`）；时间是否为 NZ 当地时间；空值返回 `""`、`null`，还是 `01/01/0001`。

### 12. 入住检查报告从哪里获取

**结论：报告文件以物业日志附件的形式存在。能列出来，但下载内容要 Premium。** [文档确认]

- 写入约定：`v2InsertExternalFile` 的字段说明写明，检查 App 提交报告时 `DiaryType` 用 `property`，`DiaryGroupCode` 用 **`SYS001`**（“a system code that relates to inspections within Palace”），描述建议写 `Inspection Report`。第三方检查 App（MRI 集成页列出 Inspection Express、Inspection Manager、Property Inspection Manager、Bricks and Agent 等）按这个约定把报告推进 Palace。[来源][crm] [来源][mri-int]
- 列出附件（Standard，免费）：`GET v2ViewAllDetailedDiary/JSON/{property|tenancy}/{code}/externalfiles` 返回 `DiaryCode`、`DiaryDateEntered`、`DiaryDescription`、`DiaryGroupCode`、`DiaryGroupDescription`（例如 `Inspections`）、`DiaryFileExtension`，**不含文件内容**。[来源][crm]
- 下载内容（Premium）：`GET Prev3DetailedDiaryExternalFile/JSON/{DiaryCode}` 返回 Base64 格式的 `DiaryTypeContent`。[来源][premium]
- Palace 自家检查 App：Premium `Prev3ViewAllDetailedInspectionHistory` 只收录 “conducted using the 'Palace Mobile Inspection' App … Inspections performed by third-party apps or other means will not be included”，只有类型和日期，没有结构化结果。[来源][premium]
- 所以“入住报告在哪”取决于每家物业公司用什么检查工具：
  - Palace 自家 App：日志附件，加 Premium 巡检历史；
  - 第三方 App：日志附件（如果对方遵守 `SYS001` 约定），或者在第三方 App 自己的系统里；
  - 纸质或扫描件：物业经理手动上传的附件，分组不确定。

**仍需确认**：
- 向 Palace 确认：Palace 自家 App 的入住报告是否也写成 `SYS001` 日志附件；`InspectionType` 的取值里有没有 “Ingoing”。
- 向每家物业公司确认：他们用哪个检查 App。

---

## 对 #16「Palace 同步架构」的直接影响

1. **凭证模型按“每家物业公司一套 Basic 凭证”设计**，加密存储，可以独立吊销，符合 ADR-0002 的按公司集成凭证。接入时调用 `v2GetCompanyDetailsByAPICredentials` 校验凭证属于哪家公司，防止填错。凭证有没有过期机制未知，先按 401 判定失效，提醒公司管理员处理，不做定时到期提醒。
2. **租约只能全量拉取，再做字段级比对。** 不能依赖服务端增量接口，也不能依赖 Premium 变更日志（它只覆盖归档和物业启用、停用）。ChangeCode 用作本地快速跳过的提示：没变就跳过，变了再逐字段比对。退租判断以 `TenancyTerminationDate` 等字段的实际变化为准，不以 ChangeCode 为准。
3. **拉取频率要保守、可配置。** 没有公开限额，Palace 可以单方面限流，异常调用还可能被暂停访问。默认每家公司每小时一次全量租约拉取，不同公司错开执行，按 429 和 5xx 指数退避。全量接口没有分页，要为大载荷设置较长的超时和流式解析。拿到实际限额前不要上线高频拉取。
4. **撤回检测：在租约字段规则确认前，同时看两个来源。** 一是租约终止字段被清空或改变，二是 `v2PreviousAvailableProperty` 的 `Reason : Withdrawn`。后者只查有待执行 Rent Ready 订单的物业。撤回原因要解析冒号分隔的多行文本。
5. **日期解析在适配层集中处理**：按“接口 + 字段”配置格式，兼容 `a.m.`、`AM` 和缺句点等写法，统一按 Pacific/Auckland 转为 UTC 存储，原始字符串一并保留，便于排查。
6. **`TenancyStatus` 和 `TenancyTerminationReason` 不做 enum 映射。** 适配层保留原值，未知值记录日志但不报错。状态机只依赖日期字段和 `TenancyArchived`。
7. **入住报告不作为同步的硬依赖。** 标准权限下只同步 `SYS001` 附件的元数据（列出有哪些报告）。下载内容需要 Premium，作为物业公司可选的升级项；否则由物业经理在平台里手动上传。这和第 7 节“终检由平台承接”一致。
8. **数据隔离和汇总是合规前提，不只是工程选择。** 在 Specific Terms 明确许可之前，所有跨公司分析（定价基准、派单模型训练）都**不能使用 Palace 来源的数据**，只能用平台自有数据（订单、履约、成本）。LLM 处理 Palace 来源字段（租客姓名、联系方式、钥匙信息）也要先取得许可，或者先做脱敏。
9. **上线前要拿到演示库**，用来跑通第 7、9、10、11 条的验证脚本（退租 → 撤回 → 搬离 → 归档全过程的快照对比）。在此之前，#16 的事件推断规则先标为“待验证”。

## 向 MRI / Palace 提问清单（可以直接用于 Partner Connect 介绍电话）

1. 合作伙伴级集成的费用模型和 Specific Terms 范本；Premium 的价格，以及能否按公司开通。
2. 凭证模型：每家公司一套，还是合作伙伴凭证加授权；有没有过期和轮换机制；物业公司怎样授权和吊销。
3. 我们的调用限额，超限时的响应（状态码、Retry-After），建议的调用时段。
4. API 对 Palace Liquid 客户是否完全可用；Palace Live 的停用时间表。
5. 演示数据库的访问方式，能否同时获得 Palace 界面权限，用来模拟退租和撤回。
6. 数据条款豁免：本地缓存、按公司隔离存储、去标识化汇总、LLM 处理；确认平台不属于“competing or analogous product”。
7. `TenancyStatus` 的完整取值；`TenancyTerminationReason` 和 `TenancyTerminationNextHoused` 的选项清单，以及能否由公司配置。
8. 哪些变化会让 `TenancyChangeCode` 加 1（子表变化、收租引起的计算字段变化）。
9. 退租撤回时租约字段的行为。
10. 日期字段的权威格式和时区；`last_modified_date` 的格式。
11. Palace 自家检查 App 的入住报告存放位置；`InspectionType` 的取值。

## 来源

- [specs]: SwaggerHub 规格列表（owner=Palace），<https://api.swaggerhub.com/specs?specType=API&owner=Palace>
- [crm]: CRM Integration 2.0.0，<https://api.swaggerhub.com/apis/Palace/CRM_Integration/2.0.0>
- [maint]: Maintenance Integration 2.0.0，<https://api.swaggerhub.com/apis/Palace/Maintenance_Integration/2.0.0>
- [adv]: Advertising Integration 2.0.0，<https://api.swaggerhub.com/apis/Palace/Advertising_Integration/2.0.0>
- [premium]: Premium Insights 1.0.0，<https://api.swaggerhub.com/apis/Palace/Premium_Insights/1.0.0>
- [hh]: Healthy Homes / Safety 2.0.0，<https://api.swaggerhub.com/apis/Palace/Healthy_Homes_Safety/2.0.0>
- [ins]: Insurance / Body Corp. & Strata 2.0.0，<https://api.swaggerhub.com/apis/Palace/Insurance_BodyCorp_Strata/2.0.0>
- 另外两份（Agreement、Mobile）：<https://api.swaggerhub.com/apis/Palace/Agreement_Integration/2.0.0>、<https://api.swaggerhub.com/apis/Palace/Mobile_Integration/2.0.0>
- [terms]: Palace API Terms of Use（最后更新 2020-06-15），<https://support.getpalace.com/hc/en-us/articles/360049546414-Palace-API-Terms-of-Use>（快照 <https://web.archive.org/web/20240617020539/https://support.getpalace.com/hc/en-us/articles/360049546414-Palace-API-Terms-of-Use>）
- [pbi]: Other - Power BI Connection，<https://support.getpalace.com/hc/en-us/articles/360042665173-Other-PowerBI-Connection>（Wayback 快照）
- [wcf]: WCF (SOAP) / REST (With XML) - CRM integration，<https://support.getpalace.com/hc/en-us/articles/205160010-WCF-SOAP-REST-With-XML-CRM-integration>（快照 <https://web.archive.org/web/20240624001905/https://support.getpalace.com/hc/en-us/articles/205160010-WCF-SOAP-REST-With-XML-CRM-integration>）
- [cat]: Developer - Web services & integration 分类页，<https://support.getpalace.com/hc/en-us/categories/200280384-Developer-Web-services-integration>（快照 <https://web.archive.org/web/20240913050658/https://support.getpalace.com/hc/en-us/categories/200280384-Developer-Web-services-integration>）
- [maint-kb]: Standard - Maintenance Integration，<https://support.getpalace.com/hc/en-us/articles/360048749034-Standard-Maintenance-Integration>（快照 2024-06-20）
- [partner]: MRI Become a Partner（Partner Connect），<https://www.mrisoftware.com/become-a-partner/>
- [mri-int]: MRI Palace 集成页（NZ），<https://www.mrisoftware.com/nz/products/palace/integrations/>；产品页 <https://www.mrisoftware.com/nz/products/palace/>
- [nov22]: November Updates from Palace Support（2022-11-20），<https://www.mrisoftware.com/nz/news/november-updates-from-palace-support/>
- [dec22]: December Updates from Palace Support（2022-12-14），<https://www.mrisoftware.com/nz/news/december-updates-from-palace-support/>
- [wp]: WordPress 插件 Integrate Palace Properties（第三方，仅作佐证），<https://wordpress.org/plugins/integrate-palace-properties/>

[specs]: https://api.swaggerhub.com/specs?specType=API&owner=Palace
[crm]: https://api.swaggerhub.com/apis/Palace/CRM_Integration/2.0.0
[maint]: https://api.swaggerhub.com/apis/Palace/Maintenance_Integration/2.0.0
[adv]: https://api.swaggerhub.com/apis/Palace/Advertising_Integration/2.0.0
[premium]: https://api.swaggerhub.com/apis/Palace/Premium_Insights/1.0.0
[hh]: https://api.swaggerhub.com/apis/Palace/Healthy_Homes_Safety/2.0.0
[ins]: https://api.swaggerhub.com/apis/Palace/Insurance_BodyCorp_Strata/2.0.0
[terms]: https://web.archive.org/web/20240617020539/https://support.getpalace.com/hc/en-us/articles/360049546414-Palace-API-Terms-of-Use
[pbi]: https://web.archive.org/web/2026/https://support.getpalace.com/hc/en-us/articles/360042665173-Other-PowerBI-Connection
[wcf]: https://web.archive.org/web/20240624001905/https://support.getpalace.com/hc/en-us/articles/205160010-WCF-SOAP-REST-With-XML-CRM-integration
[cat]: https://web.archive.org/web/20240913050658/https://support.getpalace.com/hc/en-us/categories/200280384-Developer-Web-services-integration
[maint-kb]: https://web.archive.org/web/20240620123530/https://support.getpalace.com/hc/en-us/articles/360048749034-Standard-Maintenance-Integration
[partner]: https://www.mrisoftware.com/become-a-partner/
[mri-int]: https://www.mrisoftware.com/nz/products/palace/integrations/
[nov22]: https://www.mrisoftware.com/nz/news/november-updates-from-palace-support/
[dec22]: https://www.mrisoftware.com/nz/news/december-updates-from-palace-support/
[wp]: https://wordpress.org/plugins/integrate-palace-properties/
