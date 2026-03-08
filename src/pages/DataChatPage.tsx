import { CopilotChat } from '@copilotkitnext/react';
import { DATASET_OVERVIEW } from '../lib/demoData.ts';
import { PageCopilotContext } from '../components/copilot/CopilotPrimitives.tsx';
import {
  createChatLabels,
  type ThreadId,
} from '../components/copilot/copilotConfig.ts';

export function DataChatPage({ threadId }: { threadId: ThreadId }) {
  return (
    <section className="page-stack">
      <PageCopilotContext
        threadId={threadId}
        pageId="chat-with-data"
        pageTitle="Chat With Your Data"
        suggestionsInstruction="优先根据用户问题调用 queryDemoData，对内置业务数据做检索、提炼和总结。"
        context={JSON.stringify(DATASET_OVERVIEW)}
      />

      <div className="page-title-row">
        <div>
          <p className="eyebrow">Chat With Your Data</p>
          <h3>围绕内置业务数据做问答、总结和洞察</h3>
        </div>
        <div className="status-pill">{DATASET_OVERVIEW.length} 份数据摘要</div>
      </div>

      <div className="page-grid two-columns">
        <div className="stack-column">
          <article className="feature-card">
            <h3>数据集概览</h3>
            <div className="inline-grid">
              {DATASET_OVERVIEW.map((item) => (
                <article key={item.id} className="mini-card">
                  <p className="eyebrow">{item.department}</p>
                  <h4>{item.title}</h4>
                  <p>{item.summary}</p>
                  <ul>
                    {item.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </article>

          <article className="feature-card">
            <h3>适合尝试的问题</h3>
            <ul>
              <li>增长和销售团队分别最关注什么？</li>
              <li>哪些条目反映了企业客户的核心诉求？</li>
              <li>帮我总结支持团队当前最大的效率瓶颈。</li>
            </ul>
          </article>
        </div>

        <div className="chat-wrapper panel-chat">
          <CopilotChat
            labels={createChatLabels(
              '数据助手',
              '你可以围绕左侧内置数据提问，我会先检索再给出结构化结论。',
              '例如：请总结企业客户最在意的采购因素',
            )}
          />
        </div>
      </div>
    </section>
  );
}
