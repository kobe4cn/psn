# Trade Me Property API 调研：能做什么、商业审批要求

> 对应 issue #7。调研日期 2026-12-03。资料全部来自 Trade Me 开发者官网 developer.trademe.co.nz（一手资料）。
> 标注说明：**[文档确认]** 表示官方文档原文写明；**[推测]** 表示根据文档推断、尚未向 Trade Me 核实。

## 结论速览

1. 发布、编辑、下架、照片上传、读取房源状态都有对应接口。房源类目（category 350）**只允许“已注册的地产 / 租赁中介会员”发布和编辑**，普通会员调用返回 HTTP 400。[文档确认]
2. 授权采用 **OAuth 1.0a**，没有 refresh token。access token 没有固定有效期，**连续 6 个月不用会被删除**；会员也可以随时撤销，改密码或被管理员处理时同样会失效，失效后返回 401。[文档确认]
3. 商业审批：生产环境的应用注册后会自动提交给 Trade Me 人工审核，审核时限没有公开。获批后**不收 API 访问费**，但房源本身的刊登费按会员账户的计费方式照常收取。默认限流为**每个应用、每个用户每小时 1000 次**认证调用，超限返回 429。[文档确认]
4. 按物业公司各自授权：OAuth 本来就按会员授权，条款也允许“经该用户授权后代其操作”，所以每家物业公司用自己的中介会员账号授权，PSN 作为一个应用代为推送，**和条款方向一致**。但 Approved Purpose 要在注册时如实写明“作为 SaaS 代多家中介推送其自有房源”，能否获批由 Trade Me 自行决定。[部分文档确认，部分推测]
5. 对 ADR-0002 的影响：“到期前 14 天提醒”不适用，因为 token 没有到期日。应改为两件事：一是按 401 判定失效并提醒公司管理员重新授权；二是对超过约 5 个月没有调用的公司，提醒他们 token 将因闲置被删除。

## 1. 接口能力

| 操作 | 接口 | 权限 | 备注 | 来源 |
|---|---|---|---|---|
| 上传照片 | `POST v1/photos/Add` | MyTradeMeWrite | 图片放在 `PhotoData` 字段，base64 编码；支持 BMP/GIF/JPG/JPEG/PNG；返回 `PhotoId`。文档没写大小上限 | [upload-a-photo][photo] |
| 照片挂到已有房源 | `POST v1/photos/{photoId}/Add/{listingId}` | MyTradeMeWrite | | [api-index][index] |
| 校验 / 估算费用 | `POST v1/Selling/Validate`、`POST v1/Selling/Fees` | MyTradeMeWrite | Validate 对房源类目同样只限注册中介 | [api-index][index] |
| 草稿 | `POST/GET/DELETE v1/Selling/Drafts...` | MyTradeMeWrite | | [api-index][index] |
| 发布 | `POST v1/Selling` | MyTradeMeWrite | 见下文“房源限制” | [list-an-item][list] |
| 编辑 | `POST v1/Selling/Edit` | MyTradeMeWrite | 未传的字段会被重置为默认值，所以要带全 PhotoIds；Coming soon 状态的房源不能编辑；每天编辑次数有上限 | [edit-an-item][edit] |
| 下架 | `POST v1/Selling/Withdraw` | MyTradeMeWrite | `Type`=1 表示已成交（需填 SalePrice），=2 表示未成交（需填 Reason）；只能下架在线房源；可能产生费用，可先调 `WithdrawFees` 查询 | [withdraw][withdraw] |
| 续期 / 重新上架 | `POST v1/Selling/Extend`、`Relist`、`RelistWithEdits` | MyTradeMeWrite | | [api-index][index] |
| 读取单条房源（卖家视角） | `GET v1/Selling/Listings/{listingId}` | MyTradeMeWrite | | [api-index][index] |
| 读取在售列表 | `GET v1/mytrademe/sellingitems/{filter}` | MyTradeMeRead | 返回 `ViewCount`、`EndDate`、`IsComingSoon` 等，**没有统一的 status 字段** | [selling-items][selling] |
| 读取未成交 / 已成交 | `GET v1/mytrademe/unsolditems/{filter}`、`solditems/{filter}` | MyTradeMeRead | 结合在售列表可推导出房源状态 | [api-index][index] |
| 房源统计（中介） | `GET v1/Property/Office/ListingStatistics`、`v1/Property/Agents/{memberId}/LiveListingStatistics` | MyTradeMeRead | | [api-index][index] |
| 租客咨询 | `GET v1/listings/{listingId}/enquiries`、`v1/Property/Enquiries/Office` | | | [api-index][index] |

### 房源发布的限制 [文档确认，来源 [list-an-item][list]]

- 原文：“Listing properties (category 350) and businesses for sale (category 36) is supported, but only for members who are registered property or rental agents.” 非中介会员调用返回 400，错误信息为 “The category ... is not supported for your membership type”。
- 房源价格用 `PropertyPricePrice` 属性传，不用 `StartPrice`。卧室数、卫生间数、物业类型等属性的取值从 category details API 获取。
- `Contacts`（经纪人联系方式，含 REAA 号、AgencyName、BrandingImageId）只对开通了相应计费方式的中介生效。原文：“to add contact details in the residential for rent category the agent must have residential for rent billing enabled.”
- 支持开放看房时间 `OpenHomes`（必须是 56 天以内的未来时间）和 `IsComingSoon`。
- 照片要先上传再按 `PhotoIds` 引用。闲置太久的照片可能被删除，建议每条新房源都重新上传。
- 业务规则失败时 HTTP 状态是 **200**，但 `Success=false`。调用方必须检查 `Success` 字段。

### 状态变化通知 [文档确认]

开发者官网的 Notifications 页面只讲“破坏性变更会邮件通知开发者”，**没有房源成交、过期、下架的 webhook**。房源状态需要 PSN 自己定时轮询 sellingitems、unsolditems、solditems。来源：[notifications][notif]

## 2. OAuth 与 token

- **OAuth 1.0a**（RFC 5849），签名方式支持 PLAINTEXT 和 HMAC-SHA1，官方推荐 PLAINTEXT（必须走 HTTPS）。[文档确认，[authorisation][authz]]
- 授权流程：RequestToken（`https://api.trademe.co.nz/Oauth/RequestToken?scope=...`）→ 用户在 `https://trademe.co.nz/Oauth/Authorize` 登录并同意 → 回调带回 verifier → AccessToken。scope 有 `MyTradeMeRead`、`MyTradeMeWrite`、`BiddingAndBuying` 三种，PSN 需要前两种。[文档确认，[authentication][authn]]
- **有效期**：原文 “access tokens are deleted if they are not used for at least six months”。会员可以随时删除 token，改密码或 Trade Me 管理员操作也会让 token 失效，之后调用返回 401。**没有 refresh token，也没有固定过期时间。**[文档确认，[authentication][authn]]
- 应用和 token 都不得索取或保存会员的 Trade Me 密码（条款第 23 条）。[文档确认]
- 沙箱 tmsandbox.co.nz 的应用自动获批，会员体系和 key 都和生产环境分开。[文档确认，[registering][reg]]

## 3. 商业审批、费用、限制

- **审批**：除 Catalogue 方法以外，其他接口都要注册并获批（条款第 1–3 条）。“Registration on our production environment is subject to a review process”，在生产环境注册后会自动提交审核。注册时填写的用途就是 **Approved Purpose**（第 4 条），之后只能在这个用途内使用。**审核时长没有公开。**[文档确认，[terms][terms]、[registering][reg]]
- **Trade Me 有自主拒绝权**：“We retain the right to approve or decline applications for API access at our discretion.” 也可以随时限制或终止访问（第 44 条）。[文档确认，[use-cases][uc]]
- **费用**：第 5 条原文 “you will not have to pay Trade Me an access fee”。房源刊登费按会员（物业公司）的计费方式收取，包括 residential for rent billing 和 rental premium packages。[文档确认]。各套餐的具体价格不在开发者文档里，需要向 Trade Me Property 询价。[推测]
- **限流**：认证调用每小时 1000 次，按“每个应用 × 每个用户”分别计数，按自然小时清零，超限返回 HTTP 429。获批应用可以申请提高限额，是否批准由 Trade Me 决定（条款第 7–8 条）。[文档确认，[rate-limiting][rate]]。按每家公司一个账号来算，PSN 的推送量远低于这个上限。[推测]
- **数据使用限制**：只能用于 Approved Purpose（第 28 条）；不得把数据转售或提供给第三方（第 32–33 条）；不得把 Trade Me 数据和其他网站的房源合并展示（business rules）；房源过期后不得保留其任何部分（business rules）；协议终止后须删除数据（第 27 条）；应用名称里不得含 “Trade Me”（第 38 条）。[文档确认，[terms][terms]、[business-rules][br]]
- **应用归属**：“Registered apps belong to the member that created them and cannot be transferred”，建议用公司的组邮箱注册平台应用。[文档确认，[registering][reg]]
- **联系方式**：Property 相关事宜联系 api@trademe.co.nz。[文档确认，[首页][home]]

## 4. 按物业公司各自授权、代理第三方 listing

| 问题 | 结论 | 依据 |
|---|---|---|
| 一个应用能否让多个会员分别授权？ | 可以，OAuth 本来就是“应用代会员操作”，限流也按每个用户单独计算 | [文档确认] [authentication][authn]、[rate-limiting][rate] |
| 条款是否允许代他人操作？ | 允许，但必须经该用户授权。第 20 条：“must not do anything on behalf of a User unless it is authorised by that User”；第 22 条：只能用于执行该用户的指令 | [文档确认] [terms][terms] |
| 应用方承担什么责任？ | 第 14 条：对通过你的 key 或应用发生的一切活动负责 | [文档确认] |
| 房源挂在谁名下？ | 挂在授权的物业公司中介会员名下，刊登费也计在这个会员账户上，因为发布接口要求调用者本身就是注册中介 | [文档确认]（发布限制）+ [推测]（费用归属） |
| PSN 这类“为多家中介服务的软件商”能否获批？ | 文档没有直接说明。use-cases 页明确不支持的是“为非 in-trade 用户服务的工具”。物业公司都是 in-trade 的持牌中介，所以方向上符合。在 Marketplace 部分，Trade Me 也接受“vehicle management system integrators”这类集成商。最终仍取决于审核 | [推测]，依据 [use-cases][uc]、[首页][home] |
| 物业公司没有 Trade Me 中介会员资格怎么办？ | 无法通过 API 发布房源。这类公司需要先在 Trade Me Property 开通中介账户和租赁计费 | [文档确认]（400 限制）+ [推测]（开户流程） |

## 5. 对 PSN 的建议

1. 现在就用公司组邮箱注册**一个**平台应用，在 Approved Purpose 里写明：“Rent Ready 摄影完成后，代已授权的物业公司（注册租赁中介）把其自有出租房源和照片推送到 Trade Me，并读取状态和统计数据，不做聚合展示”。同时发邮件给 api@trademe.co.nz，确认软件商模式、审核周期和测试账号。
2. 接入物业公司时增加一项前置检查：该公司的 Trade Me 账号是否为注册租赁中介、是否已开通 residential for rent 计费。可以在沙箱或生产环境调 `Selling/Validate` 来验证。
3. 修订 ADR-0002 和技术评估 8.4 节：把“到期前 14 天提醒”改为“遇到 401 即标记失效并通知公司管理员”，再加上“闲置超过约 150 天时提醒”，或者定期发一次轻量的读调用来保活。保活是否违反条款精神需要和 Trade Me 确认。[推测]
4. 推送实现要点：先上传照片，再调 Validate 和 Fees，然后调 Selling 发布。编辑时带全字段。判断成功看 `Success` 字段。房源状态靠轮询获取。遇到 429 按自然小时退避。

## 6. 未解决、需要向 Trade Me 确认的问题

- 生产环境审核周期，以及软件商（多中介）模式需要哪些材料。
- 租赁房源刊登费、premium package 的价格，以及能否通过 API 选择套餐。
- 照片大小和数量上限（发布文档写普通类目免费 20 张，房源类目要看 category details）。
- 用定期调用来保活 token 是否被允许。

[home]: https://developer.trademe.co.nz/
[authn]: https://developer.trademe.co.nz/api-overview/authentication
[authz]: https://developer.trademe.co.nz/api-overview/authorisation
[reg]: https://developer.trademe.co.nz/api-overview/registering-an-application
[rate]: https://developer.trademe.co.nz/api-overview/rate-limiting
[uc]: https://developer.trademe.co.nz/api-overview/use-cases
[terms]: https://developer.trademe.co.nz/terms-and-conditions
[br]: https://developer.trademe.co.nz/terms-and-conditions/business-rules
[notif]: https://developer.trademe.co.nz/notifications
[index]: https://developer.trademe.co.nz/api-reference/api-index
[list]: https://developer.trademe.co.nz/api-reference/selling-methods/list-an-item
[edit]: https://developer.trademe.co.nz/api-reference/selling-methods/edit-an-item
[withdraw]: https://developer.trademe.co.nz/api-reference/selling-methods/withdraw-an-auction-or-classified
[photo]: https://developer.trademe.co.nz/api-reference/photo-methods/upload-a-photo
[selling]: https://developer.trademe.co.nz/api-reference/my-trade-me-methods/retrieve-your-items-currently-for-sale
