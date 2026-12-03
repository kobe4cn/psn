# 短信与邮件服务商选型：新西兰短信、AWS SES 奥克兰

依据 ADR-0005（better-auth 自托管，短信、邮件自己发）、ADR-0007（主数据在奥克兰 ap-southeast-6，备份在悉尼）和 `docs/research/nz-compliance.md`（进入通知规则）。

调研日期：2026-12-03。价格取自各厂商官方定价页或价格文件当日内容；未写币种的地方按原页面。

标注说明：
- **[文档]**：官方文档、定价页、法条原文能确认。
- **[推测]**：官方页面没写，按现有资料推断，落地前需要实测或向厂商确认。

## 结论

**短信推荐 AWS End User Messaging SMS，在奥克兰区域（ap-southeast-6）发送，申请一个平台专用的新西兰短码（dedicated short code）；邮件用 SES 奥克兰区域，走 API 不走 SMTP。**

理由：

1. **新西兰不能用字母发件名**。Twilio、ClickSend、Sinch 都写明新西兰不支持字母发件名（alphanumeric sender ID），运营商要求 A2P 短信只能从专用短码发出；LINK Mobility 的说法是发件名会被改写成短码。[文档] 所以“每家物业公司一个发件名（如 HarcourtsPN）”做不到，物业公司名称只能写在短信正文开头（ClickSend 也要求“发件方必须在正文开头写清楚”）。[文档]
2. **不管选哪家都要申请专用短码**，选厂商主要看价格、数据位置和对接成本。短码开通 4–6 周（ClickSend、LINK）或 5–6 周（Twilio），12 月到 1 月中运营商冻结开通。[文档] 这是试点上线的关键路径，要尽早提交。
3. **AWS 短信在奥克兰区域可用**，和 ADR-0007 一致；发送记录、事件都在同一个账号、同一个区域。[文档] 每条 USD 0.09416，比 Twilio（USD 0.105）便宜。[文档]
4. **登录短信带链接，必须用专用短码**。AWS 文档写明：没有专用短码时走共享短码池，只能尽力投递，含 URL 的短信必须通过专用短码流程加白名单。[文档]
5. **进入通知可以用短信送达**。RTA s 13AB(3) 把“手机号码”列为电子送达地址，s 136(1)(d) 允许发到对方给出的电子送达地址，s 136(10) 只需证明“正确发送到该地址”。[文档] 所以我们自己要保存短信正文和发送、投递记录，不能依赖短信商。
6. **交易类短信不受《反垃圾信息法》同意和退订条款约束**。UEMA s 6(b) 把确认交易、账户或类似关系的事实通知、雇佣关系信息等排除在“商业电子信息”之外。[文档] 但短码申请时运营商和短信商仍会要求 STOP 退订和帮助热线。[文档]

**邮件**：SES 在 ap-southeast-6 有 API 端点、DKIM、退信反馈端点和点击跟踪域名，但**没有 SMTP 端点，也没有收信（inbound）端点**。[文档] 我们用 API 发送就行；如果以后要收邮件（如租客回复），要放到悉尼区域。

**备选**：Modica（新西兰本地公司，新西兰工作时间支持，一份文件说数据只在 AWS 澳大利亚）。如果 AWS 短码申请被拒或拖得太久，再找 Modica 或 One NZ multiTXT 询价。[推测]

**不推荐**：
- **Twilio**：短信数据在美国（AU1 区域不含短信产品）；新西兰短码要发邮件申请，最短 3 个月合约；价格最高。[文档]
- **Sinch Engage（原 MessageMedia）**：按月套餐，附加短信每条 $0.108–0.13，短码另报价；面向营销群发，API 对接不是重点。[文档]

## 对比表

| 项目 | AWS End User Messaging SMS | Twilio | Sinch Engage（原 MessageMedia） | ClickSend | Kudosity（原 Burst SMS） | Modica |
|---|---|---|---|---|---|---|
| 新西兰字母发件名 | 不支持（国家表“Supports Sender IDs: No”）[文档] | 不支持，“只能用专用短码” [文档] | 不支持；字母发件名只列澳、英、法、西、新加坡 [文档] | 不支持，“只能用短码” [文档] | 未见新西兰说明；帮助页说 A2P 必须用短码 [文档：搜索摘要] | 解决方案页写“新西兰短码登记、澳大利亚发件名登记”[文档] |
| 共享短码 | 有共享短码池，**尽力投递**；含 URL 必须用专用短码 [文档] | 未见 | 文档说新老客户都要有自己的专用短码 [文档：搜索摘要，页面 403 未打开] | 未写；要求“发任何短信前必须先登记短码” [文档] | 未知 | 未知 |
| 专用短码开通时间 | 无 SLA；新西兰要开支持工单 [文档] | 5–6 周，最短合约 3 个月，12 月到 1 月中冻结 [文档] | 未公开 | 最长 4–6 周 [文档] | 未知 | 未公开 |
| 专用短码费用 | 新西兰不在价格表，“开工单评估” [文档] | 未公开 [文档] | 页面只写美国短码 $1,000/月起 [文档] | 定价页：月费 NZD 302.31、开通 NZD 632.66；帮助页：4 位码开通 600/月 350，5 位码 85/85，6 位码 65/65（NZD）[文档，两处不一致] | 未知 | 未公开 [文档] |
| 双向短信 | 支持（要有专用短码）[文档] | 支持（短码）[文档] | 支持；入站可能收费 [文档] | 支持（短码）；入站免费 [文档] | 有双向功能 [推测] | 支持 [文档] |
| 出站价格（每段） | USD 0.09416 [文档] | USD 0.105 [文档] | 套餐 $39–699/月含 300–6,500 条，超出 $0.108–0.13 [文档] | 250–2,500 条档 NZD 0.1215；充值 $200 以上 NZD 0.1152；另加运营商费 [文档] | 未公开新西兰价 [文档] | 未公开 [文档] |
| 入站价格 | USD 0.0904/条 [文档：AWS 价格 JSON] | 未列 | 视短码类型 [文档] | 免费 [文档] | 未知 | 未知 |
| 投递回执（DLR） | 有，事件含 DELIVERED、FAILED 等，最终状态可能要 72 小时 [文档]；新西兰各运营商是否回传手机端回执未写明 [推测] | 有 [推测：Twilio 通用功能，新西兰页未单列] | 未核对 | 未核对 | 未核对 | 有（Status reports / DLR）[文档] |
| 数据位置 | 选哪个区域就在哪里处理；**ap-southeast-6 可用** [文档] | 美国；AU1 区域只有语音，没有短信 [文档] | 未公开 [推测：澳大利亚] | 子处理方列 AWS 澳大利亚，个人数据 120 天后删除 [文档] | 定价页写“数据驻留 AU 和 NZ” [文档] | AWS，一份安全文件说“只在 AWS 澳大利亚” [文档]，另一份只说 AWS 多可用区 |
| 正文留存与删除 | 事件记录不含正文 [文档]；服务内部留存期未公开 [推测] | 默认保留 13 个月，可缩短；可开启正文脱敏（ContentRetention=discard）；DELETE 后备份最多留 30 天 [文档] | 未核对 | 120 天后删除个人数据 [文档] | 未核对 | 未公开 |
| 是否把客户数据用于自身目的 | AWS 客户协议：不在未经同意的情况下访问或使用客户内容 [推测：通用条款，本次未逐条核对] | DPA 中 Twilio 是处理者；AI 功能另有附录，可能用于改进该功能 [文档] | 未核对 | 未核对 | 未核对 | 未核对 |

## 各家要点

### AWS End User Messaging SMS

- **区域**：SMS and Voice V2 API 在 Asia Pacific (New Zealand) ap-southeast-6 有端点 `sms-voice.ap-southeast-6.amazonaws.com`，悉尼也有。[文档] 可以和主库同区域。
- **新西兰支持情况**：国家表里新西兰“短码 Yes、长号码 No、发件名 No、双向 Yes”。[文档] 脚注 6 原文：没有专用短码时，用共享短码池“best-effort”发送，“highly recommends procuring a dedicated short code for all traffic being sent to New Zealand. Messages containing URLs must be allow-listed through the dedicated short code process.” [文档]
- **短码申请**：新西兰不在控制台自助列表，要开 Service Quotas 工单，类型选“Transactional/Notifications/OTP/2FA”；没有开通时间 SLA；**向运营商提交后就开始计费，哪怕还没开通**。[文档] 一个国家一个短码，只能发本国号码。[文档]
- **价格**：出站 NZ 所有运营商 USD 0.09416/段，运营商费 0；入站 USD 0.0904/条。[文档：AWS 价格 CSV 和 `TextMessageOutbound/Inbound/prices.json`] 短码月费需工单报价。[文档]
- **默认限制**：新账号每月花费上限 USD 1，要申请提高；短信沙箱里只能发给 10 个验证过的号码；同一号码每秒最多 1 条。[文档]
- **投递事件**：配置集（configuration set）把事件推到 CloudWatch Logs、Firehose、SNS 等；字段有 messageStatus（DELIVERED、FAILED、CARRIER_BLOCKED、SPAM 等）、mcc/mnc、计费段数和价格，**不含短信正文**。运营商事件最多要 72 小时，超时记为 UNKNOWN。[文档] 支持在发送时带 `context` 自定义字段（可放通知 ID）。[文档]
- **单点故障**：AWS 文档提醒每个国家只通过一家运营商合作方发号，建议关键消息有备用渠道（邮件、推送）。[文档] 对“即将到达”这类紧急通知，可以邮件或应用内推送兜底。[推测]

### Twilio

- 新西兰页：字母发件名“Not Supported”；国内长号码不支持；国际长号码 Twilio 支持但运营商不支持、发件名不保留；短码支持，开通 5–6 周。[文档] 运营商要求每条短信写“Reply to this SMS will be charged”。[文档]
- 短码申请发邮件到 sc@twilio.com，要提供 0800/0508 帮助热线、帮助邮箱、样例短信、退订流程、发送量；最短合约 3 个月，退租提前 1 个月；明确要求事先同意，样例文案含“Text STOP to opt-out”。[文档]
- 价格：USD 0.105/段；失败消息处理费 USD 0.001；国际号码 USD 1.15/月起；短码价格不公开。[文档]
- 数据：AU1 区域只开放 Programmable Voice 和 Elastic SIP Trunking，短信只能在美国（US1）或爱尔兰（IE1）。[文档]
- 正文：默认保存 13 个月，可在设置里缩短；可开“Message Body Redaction”，或单条设 `ContentRetention=discard`；DELETE 后备份最多保留 30 天。[文档]

### Sinch Engage（原 MessageMedia）与 ClickSend

- MessageMedia 已改名为 Sinch Engage。[文档] ClickSend 的子处理方列表里有多家 Sinch 实体，说明 ClickSend 也属于 Sinch。[文档：子处理方页；所有权关系为推测]
- Sinch Engage 定价页：“In New Zealand, A2P regulations require a dedicated short code rather than a long code”；新西兰入站是否收费取决于短码类型。[文档] 页面价格币种未标明。
- ClickSend 新西兰页：所有短信必须经短码发送，不支持字母发件名；发任何短信（包括测试）之前必须先登记短码；标准资费短码适合交易类，回复按普通短信计费；零资费短码适合营销。[文档]
- ClickSend 短码费用两处不一致：定价页月费 NZD 302.31、开通费 NZD 632.66；帮助页按位数 4 位 600/350、5 位 85/85、6 位 65/65（NZD）。[文档] 以合同报价为准。
- ClickSend 数据：AWS 澳大利亚，个人数据 120 天后删除；Google Analytics、Datadog 在北美。[文档]

### Kudosity（原 Burst SMS）

- burstsms.co.nz 的定价页已 301 跳到 kudosity.com。[文档] 定价页只有澳元、澳大利亚价格，新西兰价格要询价；页面写“数据驻留 AU 和 NZ”。[文档]
- 帮助页（域名已无法解析，只见搜索摘要）：“New Zealand Telco companies require the use of a short code when sending/receiving from Application to Person (A2P). You cannot send messages without one.” [文档：搜索摘要]

### Modica

- 新西兰公司（惠灵顿），新西兰工作时间免费技术支持；接口有 REST、SOAP、HTTPS、SMPP；有双向和投递报告（DLR）。[文档] 价格和短码费用不公开。[文档]
- 数据：安全页只说“Hosted securely in AWS across multiple zones”，有 IRAP 和 SOC 2；另一份安全说明写“Your data resides only in AWS Australia”。[文档] 没有新西兰区域的说法。
- 合规页：信息类、交易类短信“no need to obtain consent”；营销短信要同意；代其他机构发送需要提供授权（对应我们代物业公司发送的情况）。[文档]
- 2023 年澳大利亚 ACMA 曾认定 Modica 违反反诈短信行业守则并发出整改指令。[文档] 结果未核对。

### 运营商直连参考：One NZ multiTXT

- 专用短码开通 $750、月费 $300 加每账号 $20；短信按当月总量计价：2,000 条以内 12c，2,001–5,000 条 11c（不含 GST）。[文档] 是否有 API 页面未写。

## 新西兰法规

### 《反垃圾信息法》（UEMA 2007）

- 同意（s 9）、发件人信息（s 10）、退订（s 11）都只适用于“商业电子信息”。[文档]
- s 6(a)：商业电子信息指推销商品、服务、土地等的信息。s 6(b) 排除：(ii) 促成、完成或确认收件人已同意的交易；(iv) 关于订阅、会员、账户或类似持续关系的事实通知；(v) 与收件人当前雇佣关系直接相关的信息；(vi) 按已有交易交付商品或服务等。[文档]
- 对本项目：进入通知、到达提醒、工单状态不推销任何东西，本来就不属于 s 6(a)；工人登录验证码同理。[推测，按法条措辞] 前提是这些短信里不夹带营销内容（如推广其他服务的链接）。
- 新西兰号码（+64）都算有“新西兰关联”，适用本法。[文档：s 4(2)(f)]

### TCF 行业守则

- **TCF Mobile Messaging Services Code 2021**（第 8 版，2023 年 10 月）：自愿性守则，适用于内容提供方、A2P 短信合作方和运营商；把发预约提醒的企业明确列为“Content Provider”。[文档] 短码申请表要填“标准资费还是免费（FTEU）”，标准资费要说明如何符合 UEMA s 11(2) 和守则条款。[文档] STOP 关键字不分大小写，退订不能收费。[文档]
- **TCF Scam Prevention Code**（2022 年 11 月第 4 版）：运营商拦截诈骗短信的守则，2025 年宣布复审，结果未核对。[文档：搜索摘要]
- 没有找到新西兰类似澳大利亚 ACMA“短信发件名登记册”的制度；短码本身就起登记作用。[推测]

### 《住宅租赁法》（RTA 1986）送达规则

- s 13AB(3)：电子地址指“an email address, facsimile number, mobile telephone number, or instant messaging account through which information transmitted is readily accessible for subsequent reference”。[文档] 2025 年 3 月 20 日起生效。
- s 136(1)(d)：通知可以发到对方作为送达地址给出的电子地址。[文档] 所以短信只能发到租客在租约里给出的送达手机号，不是随便哪个号码。
- s 136(8)：17:00 以后发出的，视为下一个工作日送达。s 136(10)：证明送达只需证明“properly transmitted to that address”。[文档]
- 对本项目：要保存发送时间、目标号码、正文、短信商消息 ID 和投递事件，作为送达证据；短信商那边开了正文脱敏也没关系。[推测]

## AWS SES（奥克兰）

| 项目 | ap-southeast-6 情况 |
|---|---|
| API 发送端点 | 有，`email.ap-southeast-6.amazonaws.com` [文档] |
| SMTP 端点 | **没有**（SMTP 端点表里没有新西兰）[文档] |
| 收信（inbound） | **没有**（收信端点表里没有新西兰；悉尼有）[文档] |
| Easy DKIM | 有，专用 DKIM 域 `dkim.ap-southeast-6.amazonses.com` [文档] |
| 自定义 MAIL FROM 反馈端点 | 有，`feedback-smtp.ap-southeast-6.amazonses.com` [文档] |
| 打开/点击跟踪域名 | 有，`r.ap-southeast-6.awstrack.me` [文档] |
| Mail Manager | 端点文档列了 ap-southeast-6 的 Mail Manager SMTP 中继 IP 段 [文档]，推断可用 [推测] |
| Virtual Deliverability Manager、专用 IP | 未找到按区域的说明 [推测：需在控制台确认] |
| 事件通知 | 配置集事件可发到 CloudWatch、Firehose、EventBridge、SNS 等，事件含发送、投递、退信、投诉、延迟等 [文档]；用于反馈的 SNS 主题必须和 SES 在同一区域 [文档] |
| 价格 | USD 0.10 / 1,000 封；附件流量 USD 0.12/GB；页面未列区域差价 [文档] |

- **沙箱**：每个区域单独计算；沙箱内只能发给已验证地址，每 24 小时 200 封、每秒 1 封。在控制台或 `aws sesv2 put-account-details` 申请，选“Transactional”，填网站 URL；AWS 在 96 小时内初步回复。[文档]
- **多域名**：每个区域默认最多 10,000 个已验证身份（可提高）；每个域名在每个区域单独做 Easy DKIM。[文档] 所以以后物业公司用自己的发件域名，可以在同一账号里逐个验证、各自 DKIM。[推测：方案可行] SES 还有“tenant”配额（默认 10,000），可能适合按物业公司隔离发信信誉，未细看。[文档：配额表；用法为推测]
- **better-auth 发信**：因为奥克兰没有 SMTP 端点，邮件发送要用 SES API（AWS SDK），不能配 SMTP。[推测]

## 对本项目的影响

- **发件名**：GLOSSARY 或 8.1 节里“每家物业公司用自己的短信发件名”在新西兰做不到，需要改成“正文开头写物业公司名”。邮件不受影响，可以按物业公司换显示名和发件域名。
- **上线关键路径**：短码申请要提供 0800/0508 帮助热线、帮助邮箱、网站、样例短信（含登录链接和进入通知）、退订方式、发送量。[文档：Twilio、TCF 申请表] 建议在试点前至少 8 周提交，避开 12 月到 1 月中的冻结期。[推测]
- **回复**：标准资费短码收到回复要按普通短信收费，正文可能要写“回复按标准短信计费”。[文档：Twilio 运营商说明] 进入通知的回复（如租客说“那天不方便”）可以走双向短码，也可以只引导到链接。[推测]
- **送达证据**：平台自己保存短信正文和投递事件，至少保存到租约结束后的申诉期。[推测，保存期限待律师确认]
- **子处理方**：选 AWS 短信和 SES 都在奥克兰，子处理方清单不新增；短信经运营商传输不在我们控制范围。[推测]

## 待确认

1. AWS 新西兰专用短码的月费、开通费和实际开通时间（开支持工单）。
2. 新西兰运营商是否回传“已到手机”的投递回执（DELIVERED），还是只到 SUCCESSFUL（运营商已接收）。
3. 登录短信里的链接域名：短码申请时要把每家物业公司的子域名都加进白名单，还是只用平台一个域名。
4. SES 在 ap-southeast-6 是否支持 VDM、专用 IP（托管）和 EventBridge 事件目的地（控制台确认）。
5. 短信正文写物业公司名是否需要该物业公司书面授权（Modica 要求代发要授权）。

## 来源

- AWS 短信国家支持表：https://docs.aws.amazon.com/sms-voice/latest/userguide/phone-numbers-sms-by-country.html
- AWS End User Messaging 端点与配额：https://docs.aws.amazon.com/general/latest/gr/end-user-messaging.html
- AWS 申请专用短码：https://docs.aws.amazon.com/sms-voice/latest/userguide/phone-numbers-request-short-code.html
- AWS 短信事件格式：https://docs.aws.amazon.com/sms-voice/latest/userguide/configuration-sets-event-format.html
- AWS End User Messaging 定价：https://aws.amazon.com/end-user-messaging/pricing/
- AWS 短信价格 CSV：https://d1.awsstatic.com/onedam/marketing-channels/website/aws/en_US/business-applications/approved/documents/End-User-Messaging-SMS-Prices.ebc340b4d416d90832dd59629c4792b0deb6f8bc.csv
- AWS 出站/入站价格 JSON：https://s3.amazonaws.com/aws-messaging-pricing-information/TextMessageOutbound/prices.json ，https://s3.amazonaws.com/aws-messaging-pricing-information/TextMessageInbound/prices.json
- Twilio 新西兰短信指南：https://www.twilio.com/en-us/guidelines/nz/sms
- Twilio 新西兰短码指南：https://www.twilio.com/en-us/guidelines/nz/short-code
- Twilio 新西兰短信价格：https://www.twilio.com/en-us/sms/pricing/nz
- Twilio 区域产品可用性：https://www.twilio.com/docs/global-infrastructure/regional-product-and-feature-availability
- Twilio 消息脱敏：https://www.twilio.com/docs/messaging/guides/privacy-message-redaction
- Twilio 短信存储与删除：https://support.twilio.com/hc/en-us/articles/223181008-Twilio-SMS-message-and-traffic-storage ，https://support.twilio.com/hc/en-us/articles/223133687-Deleting-messages-message-media-or-message-bodies
- Twilio AI 附录：https://www.twilio.com/en-us/legal/ai-terms/predictive-generative-ai-features
- Sinch Engage 定价：https://sinch.com/engage/pricing/
- Sinch 新西兰短码概览（403，未能打开）：https://support.app.sinch.com/hc/en-us/articles/15858937660431-New-Zealand-Short-codes-overview
- ClickSend 新西兰规则：https://help.clicksend.com/en/articles/43924-new-zealand-64
- ClickSend 新西兰定价：https://www.clicksend.com/nz/pricing/nz/
- ClickSend 子处理方：https://www.clicksend.com/au/legal/subprocessors/
- Kudosity 定价：https://kudosity.com/pricing
- Burst SMS 新西兰短码说明（域名已失效）：https://help2.burstsms.com/support/solutions/articles/44001077012-new-zealand-short-code-options
- Modica SMS API：https://www.modicagroup.com/sms-api
- Modica 安全概览：https://www.modicagroup.com/security-overview
- Modica 安全说明（AWS 澳大利亚）：https://omni.modicagroup.com/docs/attachments/safe-secure/ss-safe-secure-modica.pdf
- Modica 合规说明：https://omni.modicagroup.com/docs/en/useful-information/message-compliance-and-regulatory-information/
- ACMA 对 Modica 的整改指令：https://www.acma.gov.au/sites/default/files/2023-02/Direction%20to%20Comply%20-%20Modica.pdf
- LINK Mobility 新西兰发件名规则：https://docs.linkmobility.com/regulatory-guidelines/sender-id/new-zealand
- One NZ multiTXT：https://one.nz/multitxt
- Unsolicited Electronic Messages Act 2007：https://www.legislation.govt.nz/act/public/2007/0007/latest/whole.html
- Residential Tenancies Act 1986（s 13AB、s 48、s 136）：https://www.legislation.govt.nz/act/public/1986/0120/latest/whole.html
- TCF Mobile Messaging Services Code：https://www.tcf.org.nz/wp-content/uploads/TCF-Mobile-Messaging-Services-Code.pdf
- TCF Scam Prevention Code：https://www.tcf.org.nz/wp-content/uploads/Documents-TCF-Scam-Prevention-Code-Approved-10-November-2022.pdf
- SES 端点与配额：https://docs.aws.amazon.com/general/latest/gr/ses.html
- SES 区域说明：https://docs.aws.amazon.com/ses/latest/dg/regions.html
- SES 定价：https://aws.amazon.com/ses/pricing/
- SES 申请生产权限：https://docs.aws.amazon.com/ses/latest/dg/request-production-access.html
- SES 事件目的地：https://docs.aws.amazon.com/ses/latest/dg/event-destinations-manage.html
