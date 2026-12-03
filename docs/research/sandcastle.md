# Sandcastle 对 issue 的要求

> 调研工单：#6。资料来源：`mattpocock/sandcastle` 源码与文档，固定在提交 [`37de17e`](https://github.com/mattpocock/sandcastle/tree/37de17ed91d14db13d99ac96f7364b3df1fcf4cf)（2026-12-02，npm 包 `@ai-hero/sandcastle` 0.18.0）。下文链接里的 `SC/` 都是 `https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/` 的简写。

## 一句话结论

Sandcastle 本身不规定 issue 格式。它是一个 TypeScript 库（`sandcastle.run()`），负责把编码 agent 关进沙箱、在分支上提交、再合并回来。**怎样发现 issue、怎样领取、怎样判断依赖、什么时候关闭**，全写在 `sandcastle init` 生成到 `.sandcastle/` 的 prompt 和 `main.mts` 里，由我们自己改。所以"Sandcastle 的要求"其实就是：默认模板对 issue 有哪些隐含假设，以及我们打算把模板改成什么样。

## 1. 它是什么

- "A TypeScript library for orchestrating AI coding agents in isolated sandboxes"：调用 `sandcastle.run()`，按分支策略隔离，再把分支上的提交合并回来（[SC/README.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/README.md)）。
- `sandcastle init` 让你选三样东西：沙箱（macOS 上是 seatbelt，也可以选 Docker/Podman）、issue tracker（GitHub Issues / Beads / Custom）、模板（[SC/docs/guide/init.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/docs/guide/init.md)）。
- 术语：**task** 是 agent 从 tracker 里领的一项工作；**iteration** 是 agent 在沙箱里跑一次，"making at most one commit for one task"（[SC/docs/guide/glossary.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/docs/guide/glossary.md)）。

## 2. 怎么发现和领取 issue

### 2.1 发现：一条 `gh issue list` 加标签过滤

选 GitHub Issues 时，init 往 prompt 里填的列表命令是（[SC/src/InitService.ts](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/src/InitService.ts) 中的 `ISSUE_TRACKER_REGISTRY`）：

```
gh issue list --state open --label Sandcastle --limit 100 \
  --json number,title,body,labels,comments \
  --jq '[.[] | {number, title, body, labels: [.labels[].name], comments: [.comments[].body]}]'
```

- 默认过滤标签是 **`Sandcastle`**。init 会问要不要创建这个标签（`--create-label`）；回答 no 就把所有 prompt 里的 ` --label Sandcastle` 删掉，变成"所有 open issue 都算"（同文件 `rewritePromptFiles`，以及 [SC/src/cli.ts](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/src/cli.ts)）。
- 这条命令写在 prompt 里，形式是 shell 表达式 `` !`...` ``，每次 iteration 开始时在沙箱里执行，把输出替换进 prompt（[SC/docs/guide/prompts.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/docs/guide/prompts.md)）。因此把标签改成 `ready-for-agent`，只需要改 prompt 里的这一行。
- **Sandcastle 仓库自己就是这么做的**：它的 `.sandcastle/plan-prompt.md` 用的是 `--label ready-for-agent`（[SC/.sandcastle/plan-prompt.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/.sandcastle/plan-prompt.md)），它的 [triage 标签表](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/docs/agents/triage.md) 和本仓库用的是同一套五个角色：`ready-for-agent` = "Fully specified, ready for an AFK agent"。
- prompt 明确告诉 agent："The list above has already been filtered to issues ready for work and is the sole source of truth… Do not run your own unfiltered query"（[SC/src/templates/simple-loop/prompt.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/src/templates/simple-loop/prompt.md)）。**有没有这个标签，决定了 issue 会不会被领取。**

**agent 能看到的字段只有 `number, title, body, labels, comments`。** 它看不到 assignee、milestone，也看不到 GitHub 原生的 sub-issue / blocked-by 关系。

### 2.2 领取：按模板分两种

| 模板 | 领取方式 | 来源 |
| --- | --- | --- |
| `simple-loop` / `sequential-reviewer` | 一个 agent 读完列表，自己挑"优先级最高、没有被其他 open issue 阻塞"的一个。每个 iteration 只做一个，做完提交、自己关 issue | [simple-loop/prompt.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/src/templates/simple-loop/prompt.md) |
| `parallel-planner(-with-review)` | 先由 planner（opus）读全部 issue、画依赖图，输出 `<plan>` JSON，只列出未被阻塞的 issue，分支名固定为 `sandcastle/issue-{id}`。然后每个 issue 开一个沙箱并行实现（with-review 版实现完还会过一轮 review），最后由 merger 合并并关 issue。外层循环最多 10 轮，所以被阻塞的 issue 会在下一轮解锁 | [plan-prompt.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/src/templates/parallel-planner-with-review/plan-prompt.md)、[main.mts](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/src/templates/parallel-planner-with-review/main.mts)、[merge-prompt.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/src/templates/parallel-planner/merge-prompt.md) |

simple-loop 的优先级顺序是：Bug fixes → **Tracer bullets**（打通端到端的薄切片）→ Polish → Refactors。

### 2.3 关闭

- simple-loop：agent 在提交且测试通过之后执行 `gh issue close <ID> --comment "Completed by Sandcastle"`。如果卡住了，就"leave a comment on the issue and move on — do not close it"。
- parallel 模板：实现 agent **不关** issue（"Do not close the issue - this will be done later"），由 merger 合并成功后关闭。
- 完成信号是 `<promise>COMPLETE</promise>`。这个约定写在 prompt 里，引擎不会自动注入（[SC/docs/guide/iterations.md](https://github.com/mattpocock/sandcastle/blob/37de17ed91d14db13d99ac96f7364b3df1fcf4cf/docs/guide/iterations.md)）。

注意：默认模板**不会**移除 `ready-for-agent` 标签，也不会打"进行中"标签。它靠"issue 被关掉就不再出现在 open 列表里"来防止重复领取。并行模式靠固定分支名 `sandcastle/issue-{id}` 保留上一轮做到一半的进度。

## 3. 依赖怎么处理

- 判断依赖**完全由 agent 读 issue 文本完成**。planner 认定 B 被 A 阻塞的三种情况：B 需要 A 引入的代码或基础设施；A 和 B 改动重叠的文件/模块（并行会冲突）；B 依赖 A 将要确定的决策或 API 形状（plan-prompt.md 原文）。
- 列表命令不拉 GitHub 原生的依赖关系，所以**依赖必须写在 body 里**，比如 `Blocked by #12`。被依赖的 issue 关闭后就不在 open 列表里了，planner 自然会把依赖它的 issue 当作已解锁。
- 如果所有 issue 都被阻塞，planner 会挑"依赖最少或最弱"的一个硬做。所以**不要循环依赖，也不要依赖一个没有 `ready-for-agent` 标签的 issue**（那个 issue 永远不会被领取，依赖它的 issue 就会被硬做或卡死）。
- PRD 和子 issue：模板让 agent 读 issue 时"If it has a parent PRD, pull that in too"。Sandcastle 自己的 planner 还加了一条："If the issue appears to be a PRD and it has implementation issues which link to it, the PRD cannot be worked on"。所以 **PRD / 地图类 issue 不能带 `ready-for-agent`**。

## 4. 单个 issue 该多大

上游没有给出数字上限，但模板对大小有这几条约束：

- simple-loop 是一个 iteration（一次 agent 会话，一个上下文窗口）做完一个 issue 并提交一次："Work on **one issue per iteration**"，"Keep the change as small as possible"。
- 并行模板给实现 agent 最多 100 个 iteration，但仍然要求"ONLY WORK ON A SINGLE TASK"。并且最后要由**一个** merger agent 在一个会话里合并本轮所有分支、解决冲突、跑测试，所以单个 issue 的 diff 越小、文件重叠越少越好。
- 工作流是：Explore（读 issue、PRD、相关源码和测试）→ RGR（先写失败测试再实现）→ `typecheck` + `test` → 提交。issue 的大小要让 agent 在**一个会话里**完成全部这些步骤。

由此推出的经验尺度（推论，不是上游原文）：一个 issue 是一条可验证的垂直薄切片，大约改 3–10 个文件，最多一个数据库迁移，有 1–3 个新测试文件。

## 5. 怎么写验收条件和测试要求，它才能自治完成

模板要求 agent "Do not close an issue until you have committed the fix and verified tests pass"，反馈环固定是 `npm run typecheck` 和 `npm run test`。由此得出：

1. **验收条件必须能用命令检查**。每一条都要对应一个测试或一条命令，不要写"体验良好"这类无法自动判断的话。
2. **把测试的位置和形式写出来**：例如"在 `xxx.test.ts` 里新增用例，断言……"。模板默认用 RGR，agent 会先写测试。
3. **给足上下文，但只写在 body 里**：领域术语指向 `GLOSSARY.md`，决策指向 `docs/adr/NNNN`、规格文档的具体段落。agent 会自己去读仓库，不需要粘贴大段原文。
4. **明确范围之外的内容**（Out of scope），防止 agent 越界改动。
5. **不能依赖人工步骤**：凭据、外部账号、需要人点击的操作都不能出现在 `ready-for-agent` issue 里。这类工作打 `ready-for-human`。沙箱里只有 `.sandcastle/.env` 提供的令牌（init 文档：沙箱会隐藏宿主机的 `gh` 登录，需要 `GH_TOKEN`）。

## 6. 和本仓库 triage 标签怎么配合

| 状态 | 标签 | Sandcastle 行为 |
| --- | --- | --- |
| 草稿 / 待评估 | `needs-triage` | 不领 |
| 缺信息 | `needs-info` | 不领 |
| 可自治执行 | **`ready-for-agent`** | 列表命令按它过滤，会被领取 |
| 需要人做（凭据、外部沟通、验收演示） | `ready-for-human` | 不领 |
| 地图 / PRD / research / grilling | `wayfinder:*`，**不加** `ready-for-agent` | 不领 |

需要做的本地化改动（在 #19 产出 issue 之前或同时完成）：

- `sandcastle init --issue-tracker github-issues --create-label false`，然后把 prompt 里的列表命令改成 `--label ready-for-agent`，做法和 Sandcastle 仓库自己一样。
- 本仓库用 **pnpm**，而且 `package.json` **还没有 `test` 脚本**。模板写死了 `npm install` / `npm run typecheck` / `npm run test`，必须改成 pnpm，并且**第一批 P0 issue 里要有一个建立测试基建的 issue**（vitest 加 `pnpm test`）。否则其他 issue 的验收环节都跑不起来。
- 推荐用 `parallel-planner-with-review`（或者先用 `sequential-reviewer` 起步）：每个 issue 都过一遍 review，CODING_STANDARDS.md 可以放进跨物业公司隔离这类横切规则。
- 地图 #2 已定"不走 `/prep-ticket`"，所以 issue body 本身就必须是完整的实现说明，不能指望后续补一份 Implementation guide。

## 7. P0 实施 issue 推荐模板

```markdown
## 目标
<一句话：完成后用户/系统能做什么。对应计划书阶段 & 规格文档链接>

## 背景与决策
- 术语：见 GLOSSARY.md「<术语>」
- 相关决策：docs/adr/NNNN-xxx.md；规格：docs/<spec>.md#<段落>
- Parent: #2（地图，仅供上下文，不要实现地图本身）

## 范围
- 要做：<具体改动，点名模块/路由/表>
- 不做：<明确排除项>

## 验收条件（每条都必须由测试或命令验证）
- [ ] <行为 1> —— 测试：`app/.../xxx.test.ts` 断言 ……
- [ ] <行为 2> —— 测试：……
- [ ] 跨物业公司隔离：以 Agency A 身份无法读/写 Agency B 的 <资源>（测试）
- [ ] `pnpm typecheck` 与 `pnpm test` 通过

## 依赖
Blocked by #<n>[, #<m>]   ← 没有就写“无”。只能引用同样是 ready-for-agent 的 issue

## 实现提示（可选）
<已知的入口文件、可复用的现有代码、需要遵守的约定>
```

标签：`ready-for-agent`（准备好时才加；在那之前打 `needs-triage`）。标题用祈使句加具体对象，例如"实现物业级授权额度校验"。

## 8. 拆分约束（交给 #19 使用）

1. **一个 issue = 一条可测试的垂直薄切片**，一次 agent 会话就能完成 Explore → RGR → typecheck/test → commit。经验尺度：3–10 个文件、≤1 个迁移、1–3 个测试文件。超出就拆。
2. **先放 tracer bullet**：先有一条贯通 DB → 服务 → 路由/UI 的最薄路径，后续切片在上面加厚。上游的优先级顺序也是这样排的。
3. **第 0 号 issue 是测试与工具基建**（vitest、`pnpm test`、测试用的多物业公司 fixture），其他 issue 全部 `Blocked by` 它。
4. **依赖只写在 body 的 `Blocked by #n` 里**，不能有环，被依赖方也必须是 `ready-for-agent`。GitHub 原生依赖关系可以同时设置，但 agent 看不到。
5. **避免并行切片改同一批文件**：共享 schema 或公共模块的改动单独做成前置 issue，否则 planner 会把它们串行化，或者在合并时冲突。
6. **横切要求（跨物业公司隔离、审计记录）写进每个相关 issue 的验收条件**，同时写进 `.sandcastle/CODING_STANDARDS.md` 供 reviewer 检查。不要单独开一个"最后统一补隔离"的 issue。
7. **不能自治的工作不加 `ready-for-agent`**，例如 Palace / Trade Me 真实凭据、外部账号开通、试点验收演示，改打 `ready-for-human`。外部 API 在 agent issue 里一律用 mock/契约测试。
8. **地图、PRD、research、grilling 类 issue 永远不加 `ready-for-agent`。**
