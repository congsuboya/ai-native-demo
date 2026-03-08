import { useState } from 'react';
import {
  CopilotChat,
  CopilotPopup,
  CopilotSidebar,
  useFrontendTool,
} from '@copilotkitnext/react';
import { z } from 'zod';
import { PageCopilotContext } from '../components/copilot/CopilotPrimitives.tsx';
import {
  createChatLabels,
  type ThreadId,
} from '../components/copilot/copilotConfig.ts';

type UIMode = 'chat' | 'popup' | 'sidebar';

const UI_MODES: { id: UIMode; label: string; desc: string }[] = [
  { id: 'chat', label: 'Chat', desc: '全屏嵌入式聊天' },
  { id: 'popup', label: 'Popup', desc: '右下角浮动弹窗' },
  { id: 'sidebar', label: 'Sidebar', desc: '右侧边栏面板' },
];

function PlaygroundHooks({ threadId }: { threadId: ThreadId }) {
  useFrontendTool({
    name: 'sayHello',
    description: '向用户打招呼并返回一个简短确认消息。',
    parameters: z.object({
      name: z.string().describe('要打招呼的人名'),
    }),
    handler: async ({ name }) => {
      alert(`Hello ${name}! 欢迎来到 Playground。`);
      return `已完成对 ${name} 的问候。`;
    },
  });

  return (
    <PageCopilotContext
      threadId={threadId}
      pageId="playground"
      pageTitle="Playground"
      suggestionsInstruction="根据 Playground 页面内容给出可演示的聊天建议，优先覆盖 summarizeUrl、sayHello、thread 切换和三种 UI 模式。"
      context="此页面用于展示通用 Copilot UI 模式，不需要复杂业务流程。"
    />
  );
}

export function PlaygroundPage({ threadId }: { threadId: ThreadId }) {
  const [mode, setMode] = useState<UIMode>('chat');

  return (
    <section className="page-stack">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Playground</p>
          <h3>保留通用 Chat / Popup / Sidebar 演示</h3>
        </div>
        <div className="tabs">
          {UI_MODES.map(({ id, label, desc }) => (
            <button
              key={id}
              className={`tab ${mode === id ? 'active' : ''}`}
              onClick={() => setMode(id)}
              title={desc}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <PlaygroundHooks threadId={threadId} />

      {mode === 'chat' && (
        <div className="chat-wrapper tall">
          <CopilotChat
            labels={createChatLabels(
              'Playground 助手',
              '你好，可以试试发送一个网页链接，或者让我调用 sayHello。',
              '输入网页 URL、任务或问题...',
            )}
          />
        </div>
      )}

      {mode === 'popup' && (
        <div className="demo-surface">
          <div className="content-card">
            <h4>Popup 弹窗模式</h4>
            <p>
              页面主内容保持完全可交互，聊天窗口通过右下角入口展开，适合嵌入
              dashboard 或文档类产品。
            </p>
          </div>
          <div className="inline-grid">
            {Array.from({ length: 4 }).map((_, index) => (
              <article key={index} className="mini-card">
                <h4>任务卡片 {index + 1}</h4>
                <p>边浏览内容，边用 Copilot 发起总结和提问。</p>
              </article>
            ))}
          </div>
          <CopilotPopup
            labels={createChatLabels(
              'Popup 助手',
              '发送网页链接，我会调用 summarizeUrl 来总结内容。',
              '输入网页 URL 或任务...',
            )}
          />
        </div>
      )}

      {mode === 'sidebar' && (
        <div className="split-layout">
          <div className="content-card">
            <h4>Sidebar 侧边栏模式</h4>
            <p>
              对于需要持续上下文的辅助场景，可以把 Copilot 固定在右侧，让主内容区根据侧边栏自动收缩。
            </p>
            <ul>
              <li>保持页面滚动与操作连续性</li>
              <li>共享所有 tool renderers</li>
              <li>适合复杂工作流和多轮修改</li>
            </ul>
          </div>
          <CopilotSidebar
            labels={createChatLabels(
              'Sidebar 助手',
              '你可以让我总结页面、打招呼，或者解释当前演示差异。',
              '输入网页 URL 或问题...',
            )}
          />
        </div>
      )}
    </section>
  );
}
