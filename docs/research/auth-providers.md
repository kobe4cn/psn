# 认证服务选型：Clerk / Auth0 / WorkOS（AuthKit）/ Supabase Auth

对应 issue #8。依据 D4（magic link 加 6 位验证码）、`docs/03_Technical_Assessment.md` 第 3.2、3.3 节和第 8.2 节（一个身份可与多家物业公司有关系）。

调研日期：2026-12-03。价格为美元、按月，取自各厂商官方定价页当日内容。

标注说明：
- **[文档]**：官方文档或定价页原文能确认。
- **[推测]**：官方页面没写，按现有资料推断，落地前需要实测或向厂商确认。

> **未采用**：最终决定用自托管认证库 better-auth，不用第三方认证服务（ADR-0005）。本文保留作调研记录。

## 结论

**推荐 Supabase Auth，项目建在悉尼区域（ap-southeast-2）；身份与物业公司的关系（成员关系、业主关系、租约）放在我们自己的数据库里，不依赖认证服务的“组织”功能。**

理由：

1. **邮件登录完全贴合 D4**。邮件模板可以同时放链接和 6 位码；官方文档针对邮件预扫描直接给出“链接先进自己页面、用户按按钮才生效”的做法，和 3.2 节的对策一致。[文档]
2. **数据可放在澳大利亚**。四家里只有 Supabase（悉尼项目）和 Auth0（AU 租户）能把认证数据放在澳新附近；Clerk 和 WorkOS 只在美国。[文档]
3. **新西兰短信可用**。通过 Twilio、Vonage、MessageBird 发送，号码国家不受限。[文档]
4. **试点成本最低**。Pro $25/月含 10 万 MAU，加自定义域名 $10/月；短信费用由短信服务商另计。[文档]
5. **组织模型缺失影响不大**。我们的“关系”不止员工的成员关系，还有业主关系、租约，而且有租约宽限期、离职交接等业务规则，本来就必须建在自己的库里。认证服务的组织功能最多只能管成员关系，作用有限。[推测，基于 GLOSSARY 和 8.2 节]

需要自己做的：敏感操作再验证（按 JWT 的 `amr`/`aal` 声明判断，见下文）、运营和财务的强制两步验证、组织切换界面。

**备选：Auth0 AU 租户**。数据驻留、短信、组织、step-up 都有成熟方案，但 **Universal Login 不支持 magic link**，邮件只能用验证码或经典登录页；B2B 套餐在 1,000 MAU 时 $300–800/月。如果以后企业客户提出合规审查要求，再考虑迁移。

**不推荐**：
- **Clerk**：功能最全（多组织、内置再验证、短信可开新西兰），但数据只在美国，且无法选择区域。如果确认可以接受数据在美国，Clerk 是开发最快的选择。
- **WorkOS AuthKit**：邮件只有验证码、没有链接；不支持短信登录，SMS 两步验证只支持美国号码；数据只在美国。它的强项是企业 SSO，我们不需要。

## 对比表

| 需求 | Clerk | Auth0 | WorkOS AuthKit | Supabase Auth |
|---|---|---|---|---|
| 邮件 magic link | 有，10 分钟过期；可要求同一设备同一浏览器 [文档] | 有，但 **Universal Login 不支持**，只能用经典登录页，且要同一浏览器 [文档] | **没有链接**，只有 Magic Auth 验证码 [文档] | 有，一次性，默认 1 小时过期，可调 [文档] |
| 邮件 6 位验证码 | 有，10 分钟过期 [文档] | 有（passwordless email code）[文档] | 有，6 位，10 分钟过期 [文档] | 有，6 位 [文档] |
| 同一封邮件同时给链接和码 | 未写明 [推测：模板可定制，需实测] | 模板同时提供 `code` 和 `link` 变量 [文档]；但 Universal Login 下链接不可用 | 不适用（没有链接） | 可以，模板同时用 `{{ .ConfirmationURL }}`/`{{ .TokenHash }}` 和 `{{ .Token }}` [文档] |
| 链接先进确认页防扫描 | 未写明；“同一设备”选项可能部分缓解 [推测] | 未写明 [推测：需自建] | 不适用 | **官方推荐做法**：把链接指向自己页面，按按钮才验证 [文档] |
| 新西兰号码短信验证码 | 有，需 Pro；默认只开美国和加拿大，可在白名单里加国家；国际短信按市场价 [文档] | 有，需配置 Twilio 或自定义短信服务商 [文档] | **不支持短信登录**；SMS 两步验证 API 只支持美国号码 [文档] | 有，Twilio / Vonage / MessageBird / TextLocal [文档] |
| Google / Microsoft 登录 | 有（社交登录）[文档] | 有 [文档] | 有 [推测：社交登录为 AuthKit 标配，本次未单独核对] | 有（Google、Azure）[推测：本次未单独核对页面] |
| 两步验证 | Pro 起含；TOTP、短信、备用码 [文档] | Free 不含；Essentials 起含 [文档] | 只有 TOTP（和 passkey）[文档] | TOTP 免费；手机号作为第二因素 $75/月 [文档] |
| 敏感操作再验证 | **内置** `useReverification()` 和服务端 `auth.has({ reverification })`，窗口 1–10 分钟，可用邮件码、短信码 [文档] | 通过 Actions 触发 MFA 的 step-up 方案 [文档] | 未见内置 [推测：需自建] | 无现成组件；JWT 有 `aal`、`amr` 声明可做判断，RLS 可强制 `aal2` [文档]；按邮件码再验证需自建 [推测] |
| 一人多组织 | 支持，多组织、切换组件、按组织分角色 [文档] | 支持，按组织分角色 [文档] | 支持，成员关系有 pending/active/inactive [文档] | **没有组织功能**，自己建表 [文档：功能列表中无此项] |
| 数据驻留 | **只在美国**，不提供区域选择 [文档] | 可建 **AU（澳大利亚）** 租户，建后不能改区域 [文档] | **美国**（us-east-1）[来自 WorkOS 官方博客，非产品文档] | 可选 **悉尼 ap-southeast-2**；数据存在项目所在区域 [文档] |
| 作为 OIDC 提供方 | 支持 OAuth 应用，签发 ID token [文档] | 支持（核心能力）[文档] | WorkOS Connect，符合 OIDC [文档] | OAuth 2.1 / OIDC Server，**beta** [文档] |
| 试点价格（约 1,000 MAU） | Pro $25/月（含 5 万 MRU）；组织 100 个以内免费；短信另计 [文档] | Free 25,000 MAU 但无 MFA、只 5 个组织；B2C Essentials $70、B2B Essentials $300、B2B Professional $800 [文档] | 100 万 MAU 内免费；自定义域名 $99/月 [文档] | Pro $25/月（含 10 万 MAU）+ 自定义域名 $10/月；短信付给 Twilio 等 [文档] |

## 各家要点

### Supabase Auth

- 邮件：同一个 `signInWithOtp` 方法，发链接还是发码由邮件模板决定；模板里两个都放，用户可以点链接也可以输码。[文档]
- 防扫描：文档明确说扫描会用掉 `{{ .ConfirmationURL }}`，建议把确认链接作为参数传到自己的页面，由页面上的按钮触发验证；或者改用 `{{ .TokenHash }}` 拼自己的链接，在页面上按按钮后调用 `verifyOtp`。[文档]
- 过期时间：默认 1 小时，3.2 节要求 10–15 分钟，可在后台调整；注意这个设置同时影响确认、找回、邀请等其他邮件链接。[文档]
- 短信：6 位码，服务商自己选；有限流和 CAPTCHA 设置控制短信费用。[文档] 新西兰号码和发件名（每家物业公司用自己的发件名，见 8.1 节）取决于短信服务商，Supabase 的 Send SMS Hook 可以把发送交给我们自己的代码 [推测：本次未核对 Hook 文档]。
- 两步验证与再验证：`aal1` 是普通登录，`aal2` 是加了第二因素；可在 RLS 里用 restrictive policy 强制 `aal2`，用 `amr` 判断最近一次认证方式。[文档] 运营、财务用 Google/Microsoft 登录后再要求 TOTP 达到 `aal2`。大额审批、改银行账户前要求重新输邮件码：在后端检查 `amr` 里 otp 的时间戳是否在几分钟内 [推测：方案可行，需实测]。
- 区域：项目建在悉尼 ap-southeast-2；没有新西兰区域。[文档]
- OIDC：OAuth 2.1 Server 为 beta，只支持授权码加 PKCE，ID token 需要非对称签名。[文档] 如果计划书的 OIDC 要求是“平台作为身份提供方”，beta 状态是风险。
- 邮件发送：生产环境需要配置自己的 SMTP（内置发信有严格限额）[推测：基于常见经验，本次未核对页面]。

### Auth0

- AU 租户：域名为 `*.au.auth0.com`，建好后不能换区域。[文档]
- Magic link 在 Universal Login 下不支持，只能用经典登录页，并且请求和点击必须在同一浏览器——正好撞上 3.2 节 iOS 主屏幕网页的问题。[文档] 实际只能用邮件验证码。
- 组织：一个用户可以属于多个组织，按组织分角色；可按组织直达登录页，或让用户输入组织名。[文档] B2C 套餐组织数有上限（Free 5 个，Essentials/Professional 10 个），B2B 不限。[文档]
- Step-up：用 Actions 在请求敏感 scope 时触发 MFA。[文档]
- 价格：B2B Essentials 500/1,000/2,500 MAU 分别 $150/$300/$700；B2B Professional $800/$800/$1,200。[文档]

### Clerk

- 再验证是四家里最完整的：前端 hook 弹窗、服务端检查、可把一次验证绑定到一次操作（适合支付授权）。[文档] 但用户必须有邮件码等因素；如果只开邮件链接、关掉邮件码，就无法再验证。[文档]
- 短信默认只发美国和加拿大，新西兰要在白名单里手动开。[文档]
- 组织：用户可属于多个组织，每个浏览器标签页记住自己的当前组织；角色定义在应用层、按当前组织生效。[文档] 免费含 100 个月度留存组织，每个组织最多 20 名成员。[文档]
- 数据驻留：官方安全页原话 “Clerk does not offer regional data residency or region selection.”，生产环境在美国。[文档]

### WorkOS AuthKit

- 邮件只有 6 位 Magic Auth 码，没有链接。[文档]
- 内置两步验证只有 TOTP；“For SMS-based MFA, use the standalone MFA API, which supports US phone numbers only.” [文档] 现场工人的短信登录做不了。
- 多组织支持完善，但角色细节建议放在自己的库里。[文档]
- 价格：100 万 MAU 内免费；企业 SSO 每个连接 $125/月；自定义域名 $99/月。[文档]
- 数据在美国 AWS us-east-1。[WorkOS 官方博客，非产品文档]

## 对本项目的影响

- **身份与关系分开建模**：认证服务只负责“这个人是谁”（GLOSSARY 的“身份”）；成员关系、业主关系、租约、宽限期、离职交接都在我们自己的库里。这样换认证服务时只需迁移身份，业务关系不动。
- **品牌与发件名**：每家物业公司的品牌、短信发件名、子域名（8.1 节）需要我们自己控制邮件和短信发送。Supabase 用自有 SMTP 和短信服务商即可做到。[推测]
- **隐私**：数据放在悉尼比放在美国更容易向物业公司解释。新西兰《隐私法 2020》对跨境披露有要求，具体是否必须留在澳新需要法律意见。[推测]

## 待确认

1. 计划书里的 OIDC 要求指“平台作为身份提供方”还是“接入外部身份提供方”？前者用 Supabase 要接受 beta 状态。
2. Supabase 悉尼项目中，认证数据、邮件和短信日志是否都留在澳大利亚（短信服务商的数据处理地另算）。
3. 再验证方案原型：邮件码再登录后，后端用 `amr` 时间戳判断是否放行大额审批。
4. Twilio 等服务商对新西兰号码的字母发件名（alphanumeric sender ID）支持情况。（已查明：新西兰不支持，只能用专用短码，见 `docs/research/sms-email-providers.md`。）

## 来源

- Clerk 定价：https://clerk.com/pricing
- Clerk 登录方式：https://clerk.com/docs/guides/configure/auth-strategies/sign-up-sign-in-options
- Clerk 再验证：https://clerk.com/docs/guides/secure/reverification
- Clerk 组织：https://clerk.com/docs/guides/organizations/overview
- Clerk 安全与数据驻留：https://clerk.com/security.md
- Clerk OAuth/OIDC：https://clerk.com/docs/guides/configure/auth-strategies/oauth/how-clerk-implements-oauth
- Auth0 定价：https://auth0.com/pricing
- Auth0 租户与区域：https://auth0.com/docs/get-started/auth0-overview/create-tenants
- Auth0 邮件 magic link：https://auth0.com/docs/authenticate/passwordless/authentication-methods/email-magic-link
- Auth0 短信 OTP：https://auth0.com/docs/authenticate/passwordless/authentication-methods/sms-otp
- Auth0 step-up：https://auth0.com/docs/secure/multi-factor-authentication/step-up-authentication
- Auth0 组织：https://auth0.com/docs/manage-users/organizations/organizations-overview
- WorkOS 定价：https://workos.com/pricing
- WorkOS Magic Auth：https://workos.com/docs/authkit/magic-auth
- WorkOS MFA：https://workos.com/docs/authkit/mfa
- WorkOS 用户与组织：https://workos.com/docs/authkit/users-organizations
- WorkOS OAuth 应用（Connect）：https://workos.com/docs/authkit/connect/oauth
- WorkOS 托管位置：https://workos.com/blog/workos-security-review
- Supabase 定价：https://supabase.com/pricing
- Supabase 邮件免密登录：https://supabase.com/docs/guides/auth/auth-email-passwordless
- Supabase 邮件模板与预扫描：https://supabase.com/docs/guides/auth/auth-email-templates
- Supabase 手机登录：https://supabase.com/docs/guides/auth/phone-login
- Supabase MFA：https://supabase.com/docs/guides/auth/auth-mfa
- Supabase 区域：https://supabase.com/docs/guides/platform/regions
- Supabase OAuth 2.1 Server：https://supabase.com/docs/guides/auth/oauth-server
