---
status: accepted（修订 D4）
---

# 认证用自托管库 better-auth，不用第三方认证服务

D4 原定“使用成熟的认证服务，不自己实现”，调研推荐过 Supabase Auth（`docs/research/auth-providers.md`）。改为用**自托管认证库 better-auth**：用户、会话、验证码存在我们自己的 Postgres（Drizzle 适配器），不依赖第三方服务、没有额外账单，认证数据和业务数据在同一处。仍不从零手写 token、哈希、限流、会话轮换等安全逻辑，由库提供。

## Consequences

- magic link 加 6 位验证码、短信验证码、Google / Microsoft 登录都用 better-auth 的插件实现；第 3.2 节的对策（确认页再生效、10–15 分钟过期、一次性）照旧，要在集成测试里覆盖。
- 发邮件和短信的服务商要自己选（见地图“通知渠道”）。
- 成员关系、业主关系、租约关系、step-up 二次验证仍按原计划由我们自己实现，不用库的“组织”功能。
- 认证数据的存放位置随数据库托管一起：AWS 奥克兰（ADR-0007）。
