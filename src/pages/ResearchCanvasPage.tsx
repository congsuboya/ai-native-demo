import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { CopilotChat, useFrontendTool } from '@copilotkitnext/react';
import { z } from 'zod';
import { SAMPLE_RESEARCH_URLS } from '../lib/demoData.ts';
import { PageCopilotContext } from '../components/copilot/CopilotPrimitives.tsx';
import {
  createChatLabels,
  type ThreadId,
} from '../components/copilot/copilotConfig.ts';

type ResearchCanvasState = {
  topic: string;
  summary: string;
  sources: string[];
  findings: string[];
  todos: string[];
};

function ResearchTools({
  threadId,
  canvas,
  setCanvas,
}: {
  threadId: ThreadId;
  canvas: ResearchCanvasState;
  setCanvas: Dispatch<SetStateAction<ResearchCanvasState>>;
}) {
  useFrontendTool({
    name: 'getResearchCanvas',
    description: '读取当前研究画布的全部内容。',
    parameters: z.object({}),
    handler: async () => JSON.stringify(canvas),
  });

  useFrontendTool({
    name: 'setResearchTopic',
    description: '设置研究主题。',
    parameters: z.object({ topic: z.string() }),
    handler: async ({ topic }) => {
      setCanvas((current) => ({ ...current, topic }));
      return `已设置研究主题：${topic}`;
    },
  });

  useFrontendTool({
    name: 'appendResearchSummary',
    description: '更新研究摘要内容。',
    parameters: z.object({ summary: z.string() }),
    handler: async ({ summary }) => {
      setCanvas((current) => ({ ...current, summary }));
      return '已更新研究摘要';
    },
  });

  useFrontendTool({
    name: 'addResearchSource',
    description: '向研究画布追加一个来源链接或来源说明。',
    parameters: z.object({ source: z.string() }),
    handler: async ({ source }) => {
      setCanvas((current) => ({
        ...current,
        sources: current.sources.includes(source)
          ? current.sources
          : [...current.sources, source],
      }));
      return `已添加来源：${source}`;
    },
  });

  useFrontendTool({
    name: 'addResearchFinding',
    description: '向画布中添加一条研究发现。',
    parameters: z.object({ finding: z.string() }),
    handler: async ({ finding }) => {
      setCanvas((current) => ({
        ...current,
        findings: [...current.findings, finding],
      }));
      return '已加入研究发现';
    },
  });

  useFrontendTool({
    name: 'addResearchTodo',
    description: '向画布中添加后续研究任务。',
    parameters: z.object({ todo: z.string() }),
    handler: async ({ todo }) => {
      setCanvas((current) => ({
        ...current,
        todos: [...current.todos, todo],
      }));
      return '已加入研究待办';
    },
  });

  return (
    <PageCopilotContext
      threadId={threadId}
      pageId="research-canvas"
      pageTitle="Research Canvas"
      suggestionsInstruction="优先帮助用户建立研究主题、调用 generateResearchOutline 或 summarizeUrl，然后使用研究画布相关 frontend tools 将结论写入页面。"
      context={JSON.stringify(canvas)}
    />
  );
}

export function ResearchCanvasPage({ threadId }: { threadId: ThreadId }) {
  const [canvas, setCanvas] = useState<ResearchCanvasState>({
    topic: '评估 AI Copilot 在企业软件中的最佳落地方式',
    summary: '',
    sources: [],
    findings: [],
    todos: [],
  });

  return (
    <section className="page-stack">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Research Canvas</p>
          <h3>把网页摘要和研究过程沉淀成结构化画布</h3>
        </div>
        <div className="status-pill">{canvas.findings.length} 条发现</div>
      </div>

      <ResearchTools threadId={threadId} canvas={canvas} setCanvas={setCanvas} />

      <div className="page-grid two-columns">
        <div className="stack-column">
          <article className="feature-card">
            <h3>研究画布</h3>
            <div className="field-block">
              <span>研究主题</span>
              <input
                value={canvas.topic}
                onChange={(event) =>
                  setCanvas((current) => ({
                    ...current,
                    topic: event.target.value,
                  }))
                }
              />
            </div>
            <div className="field-block">
              <span>摘要</span>
              <textarea
                rows={5}
                value={canvas.summary}
                onChange={(event) =>
                  setCanvas((current) => ({
                    ...current,
                    summary: event.target.value,
                  }))
                }
              />
            </div>
          </article>

          <article className="feature-card">
            <h3>推荐起手式</h3>
            <ul>
              <li>让助手调用 `generateResearchOutline` 生成研究框架</li>
              <li>再让它用 `summarizeUrl` 总结下方任一来源</li>
              <li>最后要求它把结论写入研究画布</li>
            </ul>
            <div className="inline-grid">
              {SAMPLE_RESEARCH_URLS.map((url) => (
                <article key={url} className="mini-card">
                  <h4>示例来源</h4>
                  <a href={url} target="_blank" rel="noreferrer">
                    {url}
                  </a>
                </article>
              ))}
            </div>
          </article>

          <div className="page-grid two-columns compact">
            <article className="feature-card">
              <h3>来源</h3>
              <ul>
                {canvas.sources.length > 0 ? (
                  canvas.sources.map((source) => <li key={source}>{source}</li>)
                ) : (
                  <li>还没有沉淀来源。</li>
                )}
              </ul>
            </article>
            <article className="feature-card">
              <h3>发现</h3>
              <ul>
                {canvas.findings.length > 0 ? (
                  canvas.findings.map((finding) => <li key={finding}>{finding}</li>)
                ) : (
                  <li>还没有研究发现。</li>
                )}
              </ul>
            </article>
          </div>

          <article className="feature-card">
            <h3>待办</h3>
            <ul>
              {canvas.todos.length > 0 ? (
                canvas.todos.map((todo) => <li key={todo}>{todo}</li>)
              ) : (
                <li>还没有后续任务。</li>
              )}
            </ul>
          </article>
        </div>

        <div className="chat-wrapper panel-chat">
          <CopilotChat
            labels={createChatLabels(
              '研究助手',
              '我可以先生成研究提纲，再抓取网页并把结论写入画布。',
              '例如：请围绕企业 AI Copilot 生成研究提纲，并总结 https://react.dev',
            )}
          />
        </div>
      </div>
    </section>
  );
}
