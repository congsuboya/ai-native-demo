import type { ReactNode } from 'react';
import {
  CopilotKitProvider,
  defineToolCallRenderer,
  useAgentContext,
  useConfigureSuggestions,
} from '@copilotkitnext/react';
import { z } from 'zod';
import type { ThreadId } from './copilotConfig.ts';

type RendererStatus = 'inProgress' | 'executing' | 'complete' | string;

type SummarizeResult = {
  url: string;
  summary: string;
  keyPoints: string[];
  actions: string[];
};

type DataQueryResult = {
  query: string;
  summary: string;
  matches: Array<{
    id: string;
    title: string;
    department: string;
    highlights: string[];
  }>;
  metrics: string[];
};

type ResearchOutlineResult = {
  topic: string;
  summary: string;
  hypotheses: string[];
  focusAreas: string[];
};

type TripPlanResult = {
  destination: string;
  days: number;
  budget: string;
  overview: string;
  itinerary: Array<{
    day: number;
    title: string;
    plan: string[];
  }>;
  tips: string[];
};

function parseJsonResult<T>(fallback: T, result: unknown): T {
  if (!result) {
    return fallback;
  }

  if (typeof result === 'string') {
    try {
      return JSON.parse(result) as T;
    } catch {
      return fallback;
    }
  }

  return result as T;
}

function LoadingCard({ message }: { message: string }) {
  return (
    <div className="tool-card loading">
      <div className="loading-spinner" />
      <span>{message}</span>
    </div>
  );
}

function SummarizeCard({
  status,
  result,
}: {
  status: RendererStatus;
  result: SummarizeResult;
}) {
  if (status !== 'complete') {
    return <LoadingCard message={`正在抓取并分析 ${result.url || '网页'} ...`} />;
  }

  return (
    <div className="tool-card">
      <h3>网页摘要</h3>
      <p>
        <strong>URL：</strong>
        <a href={result.url} target="_blank" rel="noreferrer">
          {result.url}
        </a>
      </p>
      <p>
        <strong>摘要：</strong>
        {result.summary}
      </p>
      {result.keyPoints.length > 0 && (
        <>
          <strong>关键要点</strong>
          <ul>
            {result.keyPoints.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </>
      )}
      {result.actions.length > 0 && (
        <>
          <strong>建议动作</strong>
          <ul>
            {result.actions.map((action) => (
              <li key={action}>{action}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function DataQueryCard({
  status,
  result,
}: {
  status: RendererStatus;
  result: DataQueryResult;
}) {
  if (status !== 'complete') {
    return <LoadingCard message="正在检索内置数据集..." />;
  }

  return (
    <div className="tool-card">
      <h3>数据问答结果</h3>
      <p>
        <strong>查询：</strong>
        {result.query}
      </p>
      <p>
        <strong>结论：</strong>
        {result.summary}
      </p>
      {result.metrics.length > 0 && (
        <>
          <strong>关键指标</strong>
          <ul>
            {result.metrics.map((metric) => (
              <li key={metric}>{metric}</li>
            ))}
          </ul>
        </>
      )}
      {result.matches.length > 0 && (
        <>
          <strong>匹配条目</strong>
          <div className="inline-grid">
            {result.matches.map((item) => (
              <article key={item.id} className="mini-card">
                <h4>{item.title}</h4>
                <p>{item.department}</p>
                <ul>
                  {item.highlights.map((highlight) => (
                    <li key={highlight}>{highlight}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

function ResearchOutlineCard({
  status,
  result,
}: {
  status: RendererStatus;
  result: ResearchOutlineResult;
}) {
  if (status !== 'complete') {
    return <LoadingCard message="正在生成研究提纲..." />;
  }

  return (
    <div className="tool-card">
      <h3>研究提纲</h3>
      <p>
        <strong>主题：</strong>
        {result.topic}
      </p>
      <p>
        <strong>摘要：</strong>
        {result.summary}
      </p>
      <strong>待验证假设</strong>
      <ul>
        {result.hypotheses.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <strong>建议关注方向</strong>
      <ul>
        {result.focusAreas.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

function TripPlanCard({
  status,
  result,
}: {
  status: RendererStatus;
  result: TripPlanResult;
}) {
  if (status !== 'complete') {
    return <LoadingCard message="正在生成行程规划..." />;
  }

  return (
    <div className="tool-card">
      <h3>旅行规划</h3>
      <p>
        <strong>目的地：</strong>
        {result.destination}
      </p>
      <p>
        <strong>预算：</strong>
        {result.budget}
      </p>
      <p>
        <strong>概览：</strong>
        {result.overview}
      </p>
      <div className="timeline-list">
        {result.itinerary.map((item) => (
          <article key={item.day} className="timeline-card">
            <h4>
              Day {item.day}: {item.title}
            </h4>
            <ul>
              {item.plan.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </article>
        ))}
      </div>
      {result.tips.length > 0 && (
        <>
          <strong>出行建议</strong>
          <ul>
            {result.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

export function CopilotDemoProvider({
  threadId,
  children,
}: {
  threadId: ThreadId;
  children: ReactNode;
}) {
  const summarizeUrlRenderer = defineToolCallRenderer({
    name: 'summarizeUrl',
    args: z.object({ url: z.string() }),
    render: ({ args, result, status }) => {
      const parsed = parseJsonResult<SummarizeResult>(
        {
          url: args?.url || '',
          summary: '',
          keyPoints: [],
          actions: [],
        },
        result,
      );

      return <SummarizeCard status={status} result={parsed} />;
    },
  });

  const queryDemoDataRenderer = defineToolCallRenderer({
    name: 'queryDemoData',
    args: z.object({ query: z.string() }),
    render: ({ args, result, status }) => {
      const parsed = parseJsonResult<DataQueryResult>(
        {
          query: args?.query || '',
          summary: '',
          matches: [],
          metrics: [],
        },
        result,
      );

      return <DataQueryCard status={status} result={parsed} />;
    },
  });

  const researchOutlineRenderer = defineToolCallRenderer({
    name: 'generateResearchOutline',
    args: z.object({ topic: z.string() }),
    render: ({ args, result, status }) => {
      const parsed = parseJsonResult<ResearchOutlineResult>(
        {
          topic: args?.topic || '',
          summary: '',
          hypotheses: [],
          focusAreas: [],
        },
        result,
      );

      return <ResearchOutlineCard status={status} result={parsed} />;
    },
  });

  const tripPlanRenderer = defineToolCallRenderer({
    name: 'planTrip',
    args: z.object({
      destination: z.string(),
      days: z.number(),
      budget: z.string(),
      preferences: z.string(),
    }),
    render: ({ args, result, status }) => {
      const parsed = parseJsonResult<TripPlanResult>(
        {
          destination: args?.destination || '',
          days: args?.days || 0,
          budget: args?.budget || '',
          overview: '',
          itinerary: [],
          tips: [],
        },
        result,
      );

      return <TripPlanCard status={status} result={parsed} />;
    },
  });

  const wildcardRenderer = defineToolCallRenderer({
    name: '*',
    render: ({ name, args, result, status }) => (
      <div className="tool-card wildcard">
        <h4>{name}</h4>
        <pre>{JSON.stringify({ status, args, result }, null, 2)}</pre>
      </div>
    ),
  });

  return (
    <CopilotKitProvider
      key={threadId}
      runtimeUrl="http://localhost:8787/api/copilotkit"
      renderToolCalls={[
        summarizeUrlRenderer,
        queryDemoDataRenderer,
        researchOutlineRenderer,
        tripPlanRenderer,
        wildcardRenderer,
      ]}
    >
      {children}
    </CopilotKitProvider>
  );
}

export function PageCopilotContext({
  threadId,
  pageId,
  pageTitle,
  suggestionsInstruction,
  context,
}: {
  threadId: ThreadId;
  pageId: string;
  pageTitle: string;
  suggestionsInstruction: string;
  context: string;
}) {
  useConfigureSuggestions({
    instructions: suggestionsInstruction,
    available: 'always',
  });

  useAgentContext({
    description: '当前会话线程',
    value: threadId,
  });

  useAgentContext({
    description: '当前页面',
    value: `${pageId}: ${pageTitle}`,
  });

  useAgentContext({
    description: '当前页面上下文',
    value: context,
  });

  return null;
}

