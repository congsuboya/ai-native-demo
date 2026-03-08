# CopilotKit v2 Agent UI Demo — summarizeUrl

基于 **CopilotKit v2 + React (Vite) + 通义千问 (DashScope Coding Plan)** 的网页摘要 Agent Demo。

## 功能演示

参考 [CopilotKit v2 React Demo](https://github.com/CopilotKit/CopilotKit/tree/main/examples/v2/react/demo)，实现以下功能：

| # | 功能 | 说明 |
|---|------|------|
| 1 | **三种 UI 模式** | Chat（全屏）/ Popup（浮动弹窗）/ Sidebar（侧边栏）Tab 切换 |
| 2 | **Frontend Tool** | `sayHello` — 前端定义的工具，弹窗打招呼 |
| 3 | **Backend Tool** | `summarizeUrl` — 后端抓取网页 + AI 生成摘要 |
| 4 | **Tool Renderer** | `defineToolCallRenderer` 自定义摘要卡片 + Wildcard 渲染器 |
| 5 | **HITL** | 摘要卡片上的"确认执行下一步"按钮 |
| 6 | **Suggestions** | `useConfigureSuggestions` AI 自动建议 |
| 7 | **Agent Context** | `useAgentContext` 共享当前线程 ID |
| 8 | **Thread 切换** | Thread A / B / C 多会话线程 |
| 9 | **InMemoryAgentRunner** | 后端使用 v2 agent runner |

## 架构

```
┌────────────────────────────────────────┐
│  Frontend (React + Vite :5173)         │
│  ┌──────────────────────────────────┐  │
│  │  <CopilotKitProvider>            │  │
│  │    Tab: Chat / Popup / Sidebar   │  │
│  │    useFrontendTool(sayHello)     │  │
│  │    defineToolCallRenderer(*)     │  │
│  │    useConfigureSuggestions       │  │
│  │    useAgentContext(threadId)     │  │
│  └──────────────────────────────────┘  │
└───────────────┬────────────────────────┘
                │ AG-UI Protocol
┌───────────────▼────────────────────────┐
│  Backend (Express :8787)               │
│  ┌──────────────────────────────────┐  │
│  │  CopilotRuntime                  │  │
│  │  + BuiltInAgent (qwen3.5-plus)  │  │
│  │  + InMemoryAgentRunner           │  │
│  │  + summarizeUrl action           │  │
│  │  /api/copilotkit (multi-route)  │  │
│  │  /api/copilotkit-single          │  │
│  └──────────────────────────────────┘  │
└────────────────────────────────────────┘
```

## 启动

```bash
cp .env.example .env
# 填入 DashScope Coding Plan API Key
npm install
npm run dev:all
```

- 前端：http://localhost:5173
- API：http://localhost:8787

## 使用

1. 在 **Chat** 模式中输入网页 URL（如 `请总结 https://react.dev`）
2. AI 调用 `summarizeUrl` 后端工具 → 自定义摘要卡片渲染
3. 切换到 **Popup** 或 **Sidebar** 模式体验不同交互方式
4. 使用 **Thread 切换** 管理多个独立对话
5. AI 可调用 `sayHello` 前端工具弹窗打招呼

## 技术栈

| 层 | 技术 |
|---|---|
| 前端 | React 19, TypeScript, Vite 7 |
| AI UI | @copilotkitnext/react (v2) |
| 后端 | Express 5, @copilotkitnext/runtime (v2) |
| Agent | @copilotkitnext/agent (BuiltInAgent) |
| 模型 | 通义千问 qwen3.5-plus (DashScope Coding Plan) |
