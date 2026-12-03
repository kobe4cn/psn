# 技术栈与仓库形态

对应 issue #10（[技术栈与仓库形态](https://github.com/kobe4cn/psn/issues/10)）。架构决定见 ADR-0004、ADR-0005。

## 总览

| 项 | 选择 |
|---|---|
| 应用形态 | 一个全栈 React Router 应用（ADR-0004），单仓、单 `package.json`，pnpm |
| 后台任务 | 同仓库第二个入口 `app/worker.server.ts`，独立进程；同一个镜像起 `web` 和 `worker` 两个进程 |
| 数据库 | PostgreSQL 17 |
| ORM / 迁移 | Drizzle；迁移是普通 SQL 文件，提交进仓库 |
| 队列 / 定时 | pg-boss（纯 Postgres）。网页进程只入队，worker 消费；入队和业务写入放同一事务 |
| 认证 | better-auth 自托管，数据在自家库（ADR-0005） |
| 校验 | zod，在 loader / action 入口处校验输入 |
| 测试 | Vitest；集成测试连真 Postgres 17 |
| 边界检查 | dependency-cruiser，作为 `pnpm lint` 的一部分 |

## 目录结构

```
app/
  routes/            页面：解析请求 → 调用模块 → 渲染
  components/        前端组件
  .server/
    db/              Drizzle schema、迁移、连接
    modules/<模块>/  ordering、quoting、approval、dispatch、settlement、
                     palace-sync、agency、auth……每个模块只通过 index.ts 对外
    jobs/            pg-boss 任务定义
  worker.server.ts   worker 进程入口
```

规则（dependency-cruiser 强制）：

- `app/routes` 只能引用 `app/.server/modules/*/index.ts`，不能直接引用模块内部文件或 `db/`。
- 模块之间只能经对方的 `index.ts`。
- 任何代码不得引用 `app/routes/prototype.roles/store.tsx`。
- 按物业公司隔离由应用层保证：模块内凡是物业公司作用域的查询都必须带 `agencyId`，并有跨公司越权的集成测试。RLS 不作为主防线，P1 再评估是否加一层兜底。

## 原型

`app/routes/prototype.roles/` 冻结作参考，不再演进；正式代码从零写，需要时搬 UI 基础组件和 i18n 词条。生产环境用 `ENABLE_PROTOTYPE` 环境变量关掉这组路由。

## 本地开发

- 仓库根目录放 `compose.yml`，`podman compose up -d` 起本项目自己的 Postgres 17：本机端口 5433，独立数据卷。不复用机器上其他项目（Sandcastle 沙箱）的 Postgres 容器。
- `pnpm dev` 起网页，`pnpm dev:worker` 起 worker。
- 生产托管（AWS 奥克兰、ECS Fargate、RDS PostgreSQL 17）、CI/CD、迁移策略：`docs/specs/deployment-ops.md`（#18），区域选择见 ADR-0007。

## 测试基线

- **单元**：纯领域逻辑（状态机、报价、审批规则），不连库。
- **集成**：模块连真 Postgres 17。本机用 `compose.yml` 的库，Sandcastle 用其 Postgres 服务容器，CI 用 service container。每个测试文件用独立 schema 或事务回滚隔离；pg-boss 也连真库跑。
- **端到端**：Playwright，只做少量冒烟，P0 后期再加。
- 测试数据 fixture 至少包含两家物业公司，用于越权测试。

## 第 0 号 P0 issue 要做的事

- 加 `test`、`lint`、`dev:worker` 脚本；Vitest、dependency-cruiser、Drizzle、pg-boss 的基础配置。
- `compose.yml`（Postgres 17，端口 5433）和 Sandcastle 的 Postgres 服务配置。
- 修复 `Dockerfile`：现在用的是 npm 和 `package-lock.json`，改成 pnpm 和 `pnpm-lock.yaml`，并能起 `web`、`worker` 两个进程。
- 两家物业公司的测试 fixture。
