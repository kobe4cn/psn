# 全栈 React Router 单应用，不拆 NestJS 后端

计划书写的是 React + NestJS 模块化单体。我们改成**一个 React Router 应用**：页面在 `app/routes/`，所有后台代码在 `app/.server/` 下按模块组织；后台任务由同一仓库的第二个入口 `app/worker.server.ts` 以独立进程运行。原因是团队小、实施主要交给 Sandcastle 的 agent，一个功能切片只改一个应用最简单。

## Consequences

- 模块边界不靠服务拆分，靠目录约定加 dependency-cruiser 规则（放进 `pnpm lint`）：路由和其他模块只能引用模块的 `index.ts`；任何代码不得引用原型的 `store.tsx`。
- `.server` 目录保证后台代码不进浏览器包；误引用会构建失败。
- 若以后要独立扩容 API 或开放给第三方，再把 `app/.server/modules` 抽出去；模块只经 `index.ts` 对外，就是为这一步留的缝。
