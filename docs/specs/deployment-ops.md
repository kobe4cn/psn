# 部署与运维基线

对应 issue #18（[部署与运维基线](https://github.com/kobe4cn/psn/issues/18)）。区域选择见 ADR-0007。输入和交界处：

- 应用形态（一个镜像起 `web`、`worker` 两个进程）、Postgres 17 + pg-boss、本地 Podman：`docs/specs/tech-stack.md`（#10）
- Palace 凭证信封加密、同步告警：`docs/specs/palace-sync.md`（#16）
- 照片直传、写入后不可覆盖、双端哈希：`docs/specs/worker-app.md`（#17）
- 隐私约束（境外子处理方、保留期、泄露通报）：`docs/research/nz-compliance.md`（#9）

## 1. 云厂商和区域

- **AWS 奥克兰（ap-southeast-6）**放所有主数据：数据库、照片、日志、链路追踪。
- **AWS 悉尼（ap-southeast-2）**只放加密的跨区域备份（第 8 节），并写进子处理方清单。
- 法律上不要求数据留在新西兰（平台作为物业公司代理，按 Privacy Act s 11），这是商业上的选择，理由见 ADR-0007。
- ap-southeast-6 是需要手动开通的区域。开发阶段只用本地和 Sandcastle 的 Postgres，用不到 AWS；到做基础设施 issue（第 12 节）时再开通区域，并用 `aws rds describe-db-engine-versions --engine postgres --region ap-southeast-6` 核实有 RDS PostgreSQL 17。没有的话，届时再决定改用 Aurora PostgreSQL 17（奥克兰可用）还是退回悉尼。
- 奥克兰没有 App Runner、RDS Proxy、Multi-AZ DB 集群，设计里都不依赖它们。

## 2. 环境

| 环境 | 用途 | 数据 |
|---|---|---|
| 本地 | 开发、Sandcastle | `compose.yml` 起的 Postgres 17 |
| `staging` | 迁移演练、冒烟、Palace 演示库验收、Trade Me 沙箱 | **只放合成数据，永远不放生产数据的副本** |
| `production` | 试点 | 真实数据 |

不做每个 PR 一套的预览环境。两套云端环境共用同一套 OpenTofu 模块，只换变量，并分属不同的 AWS 账户或至少不同的 VPC 和 KMS 密钥。

## 3. 计算和网络

- **ECS on Fargate，ARM（Graviton）**。`web`、`worker` 是同一个镜像的两个服务，用不同的启动命令。
  - production：web 2 个任务（0.5 vCPU / 1GB），挂在 ALB 后面；worker 1 个任务。
  - staging：web、worker 各 1 个任务（0.25 vCPU / 0.5GB）。
- 不用 NAT 网关：Fargate 任务放在公有子网，分配公网 IP，安全组只放行来自 ALB 的入站流量。RDS 放在私有子网，只允许 Fargate 的安全组访问。
- ALB 用 ACM 证书，强制 HTTPS；DNS 用 Route 53。
- 生产环境设 `ENABLE_PROTOTYPE` 为关闭（tech-stack.md）。

## 4. 数据库

- RDS for PostgreSQL 17。production **起步**用 db.t4g.small Multi-AZ（实例部署），staging 用 db.t4g.micro 单 AZ。规格随时可以在线调整，不算决策。
- 存储 gp3，开启存储自动扩展，静态加密用本环境的 KMS 密钥。

## 5. 基础设施即代码、CI/CD、迁移

- **OpenTofu** 管全部云资源，状态文件存在 S3。不在控制台手工改资源。
- **GitHub Actions** 通过 OIDC 扮演 AWS 角色，仓库里不存长期密钥。
- PR：`pnpm lint`、`pnpm test`（集成测试用 Postgres 17 service container）。
- 合并到 `main`：
  1. 构建镜像，以 commit SHA 为标签推到 ECR；
  2. staging 上先跑迁移任务（同一镜像的一次性 ECS 任务），成功后再滚动部署；
  3. 冒烟测试；
  4. **人工批准**（GitHub Environment 的 required reviewer），试点期间所有生产发布都要人工批准；
  5. production 用**同一个镜像**，同样先迁移、再部署。迁移失败就中止部署。
- **迁移只往前做**，不写 down 迁移。破坏性改动按"先扩展、后收缩"分两次发布，保证数据库始终兼容前一个版本的应用。
- **回滚**：只把 ECS 服务指回上一个镜像。真要回退数据时，用时间点恢复（第 8 节）。

## 6. 密钥

- **Secrets Manager**：数据库密码、better-auth 密钥、短信和邮件服务的 API key 等平台自己的密钥。ECS 启动时注入为环境变量。
- **KMS**：每个环境一把客户管理密钥（CMK），用于应用层**信封加密**，加密以下字段：
  - 按物业公司保存的 Palace 凭证（palace-sync.md）；
  - Trade Me 的 OAuth token；
  - 服务商银行账号。
- 这些字段在界面只显示末 4 位，平台管理员也看不到明文。只有 web 和 worker 的任务角色有解密权限；每次解密都要写进应用审计日志，CloudTrail 另有一份记录。

## 7. 照片存储和访问控制

- 每个环境一个**私有** S3 桶，禁止公开访问，用 KMS 加密。
- **写入后不可覆盖，但到期可以删**：
  - 开启版本控制；
  - 桶策略强制条件写入（`If-None-Match`）：已经存在的 key 不能再写；
  - **不用 Object Lock**。合规模式会让照片到期也删不掉，违反 IPP 9；治理模式能被管理员绕过，起不到保护作用。完整性靠双端哈希（worker-app.md）保证。
  - 只有保留期清理任务的专用角色有 `DeleteObject` / `DeleteObjectVersion` 权限，每次删除都写审计。
- 上传：应用签发预签名 PUT，工人端直传。
- 下载：应用先检查权限、写访问记录，再签发 **5 分钟**有效的预签名 GET。原图不经过 CDN。
- 缩略图、打码图等派生副本放在单独的前缀下，标明是副本，同样只能用预签名链接访问。

## 8. 备份恢复（目标：RPO ≤24h，RTO ≤8h）

- 开启 RDS 自动备份和时间点恢复（PITR），保留 **14 天**，实际 RPO 约 5 分钟。
- **跨区域**：把 RDS 自动备份复制到悉尼，在悉尼用另一把 KMS 密钥加密。照片桶跨区域复制到悉尼的加密桶，副本桶也开启版本控制。用途是奥克兰整个区域不可用时恢复。
- 对外的说法：主数据在新西兰，加密备份在澳洲。
- **恢复演练**：试点上线前做一次完整演练，在悉尼从备份恢复出一套可用的环境并量出实际 RTO；之后每季度一次，结果都要记录。
- 保留期到期删除照片时，副本桶要同步删除，旧版本由生命周期规则清掉。

## 9. 可观测性

- **全部留在 AWS**，不新增子处理方：OpenTelemetry SDK 把数据发给 ADOT collector（作为 sidecar），再分别进 CloudWatch（日志、指标）和 X-Ray（链路追踪）。
- **日志不得记录 PII**：结构化 JSON 日志只记 ID（订单、工单、物业公司、用户）。租客电话、地址、门禁码、凭证一律不进日志。写日志的地方统一经过一层脱敏，并用测试覆盖。
- 前端错误上报暂不做，P1 再评估。
- 业务指标作为 CloudWatch 自定义指标上报：每家公司的 Palace 同步延迟、pg-boss 队列深度和死信数、outbox 积压时长、紧急工单的等待派单时长。

## 10. 告警

试点期间不设 7×24 值班，平时在工作时间（8:00–19:00）处理。告警经 SNS 推到 Slack，并通过 Better Stack 或 PagerDuty 的免费档推送到手机。

| 级别 | 条件 |
|---|---|
| **下班也叫醒人** | ALB 健康检查失败或站点打不开；数据库不可用，或存储使用超过 85%；**紧急工单 15 分钟内没有派出**；worker 停止消费（pg-boss 心跳超时） |
| 工作时间处理 | 某家公司的 Palace 同步延迟超过 2 小时，或处于 401 暂停状态；死信队列非空；outbox 积压超过 15 分钟；5xx 比例超过 2%（5 分钟窗口）；资质到期提醒等定时任务失败 |

## 11. 试点成本估算

奥克兰，按需价，美元每月，2026-12 的价目：

| 项目 | production | staging |
|---|---|---|
| RDS PG17（含 20GB gp3） | 约 $84（t4g.small Multi-AZ） | 约 $21（t4g.micro） |
| Fargate ARM | 约 $57 | 约 $19 |
| ALB | 约 $25 | 约 $20 |
| 公网 IPv4 | 约 $22 | 约 $15 |
| CloudWatch / X-Ray | 约 $15 | 约 $5 |
| S3、KMS、Secrets Manager、跨区域备份、Route 53 | 约 $15 | 约 $3 |
| **合计** | **约 $218** | **约 $83** |

两套环境合计约 **US$300/月，约合 NZ$510**，在预算区间 NZ$300–800 以内。奥克兰比悉尼贵约 5%，Fargate 贵约 10%。不含短信和邮件费用，见 `docs/specs/notifications.md` 第 8 节。

## 12. 交给 P0 实施 issue 的事

- 第 0 号基建 issue：只修好 `Dockerfile`（tech-stack.md），不碰 AWS。
- 基础设施 issue（上线前做）：开通 ap-southeast-6 并核实 PG17；OpenTofu 模块（VPC、RDS、ECS、ALB、S3、KMS、Secrets Manager、跨区域备份）；GitHub Actions 流水线和 OIDC 角色；告警。
- 应用里的横切代码：OpenTelemetry 初始化、日志脱敏、信封加密工具、预签名上传/下载、照片的条件写入。
- 上线前检查清单：完成恢复演练；子处理方清单写明 AWS 奥克兰和悉尼。
