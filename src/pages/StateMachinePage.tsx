import { useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { CopilotChat, useFrontendTool } from '@copilotkitnext/react';
import { z } from 'zod';
import { PageCopilotContext } from '../components/copilot/CopilotPrimitives.tsx';
import {
  createChatLabels,
  type ThreadId,
} from '../components/copilot/copilotConfig.ts';

type WorkflowState =
  | 'collectInput'
  | 'confirmScope'
  | 'generatePlan'
  | 'reviewResult'
  | 'complete';

const STATE_LABELS: Record<WorkflowState, string> = {
  collectInput: '收集输入',
  confirmScope: '确认范围',
  generatePlan: '生成方案',
  reviewResult: '人工审核',
  complete: '完成交付',
};

const STATE_FLOW: Record<WorkflowState, WorkflowState[]> = {
  collectInput: ['confirmScope'],
  confirmScope: ['generatePlan', 'collectInput'],
  generatePlan: ['reviewResult', 'confirmScope'],
  reviewResult: ['complete', 'generatePlan'],
  complete: ['collectInput'],
};

function WorkflowTools({
  threadId,
  currentState,
  notes,
  setCurrentState,
  setNotes,
}: {
  threadId: ThreadId;
  currentState: WorkflowState;
  notes: string[];
  setCurrentState: Dispatch<SetStateAction<WorkflowState>>;
  setNotes: Dispatch<SetStateAction<string[]>>;
}) {
  const allowedNextStates = useMemo(
    () => STATE_FLOW[currentState],
    [currentState],
  );

  useFrontendTool({
    name: 'getWorkflowState',
    description: '获取当前工作流状态和可用迁移。',
    parameters: z.object({}),
    handler: async () =>
      JSON.stringify({
        currentState,
        allowedNextStates,
        notes,
      }),
  });

  useFrontendTool({
    name: 'advanceWorkflowState',
    description: '将工作流推进到下一个合法状态。',
    parameters: z.object({
      nextState: z.enum([
        'collectInput',
        'confirmScope',
        'generatePlan',
        'reviewResult',
        'complete',
      ]),
      reason: z.string(),
    }),
    handler: async ({ nextState, reason }) => {
      if (!STATE_FLOW[currentState].includes(nextState)) {
        return `非法迁移：${STATE_LABELS[currentState]} 不能直接跳到 ${STATE_LABELS[nextState]}`;
      }

      setCurrentState(nextState);
      setNotes((current) => [
        `状态从 ${STATE_LABELS[currentState]} 转到 ${STATE_LABELS[nextState]}：${reason}`,
        ...current,
      ]);
      return `已切换到 ${STATE_LABELS[nextState]}`;
    },
  });

  useFrontendTool({
    name: 'recordWorkflowNote',
    description: '记录当前工作流中的观察、风险或审核意见。',
    parameters: z.object({ note: z.string() }),
    handler: async ({ note }) => {
      setNotes((current) => [note, ...current]);
      return '已记录工作流备注';
    },
  });

  return (
    <PageCopilotContext
      threadId={threadId}
      pageId="state-machine"
      pageTitle="State Machine"
      suggestionsInstruction="优先使用 getWorkflowState 查看当前状态，再按照 allowedNextStates 推进状态机，并在关键节点记录审核意见。"
      context={JSON.stringify({
        currentState,
        allowedNextStates,
        notes,
      })}
    />
  );
}

export function StateMachinePage({ threadId }: { threadId: ThreadId }) {
  const [currentState, setCurrentState] =
    useState<WorkflowState>('collectInput');
  const [notes, setNotes] = useState<string[]>([
    '等待助手或用户开始采集目标与限制条件。',
  ]);

  return (
    <section className="page-stack">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">State Machine</p>
          <h3>把复杂会话流程收敛成显式状态迁移</h3>
        </div>
        <div className="status-pill">{STATE_LABELS[currentState]}</div>
      </div>

      <WorkflowTools
        threadId={threadId}
        currentState={currentState}
        notes={notes}
        setCurrentState={setCurrentState}
        setNotes={setNotes}
      />

      <div className="page-grid two-columns">
        <div className="stack-column">
          <article className="feature-card">
            <h3>状态流程</h3>
            <div className="timeline-list">
              {(Object.keys(STATE_LABELS) as WorkflowState[]).map((state) => (
                <article
                  key={state}
                  className={`timeline-card ${
                    currentState === state ? 'active' : ''
                  }`}
                >
                  <h4>{STATE_LABELS[state]}</h4>
                  <p>允许跳转到：{STATE_FLOW[state].map((item) => STATE_LABELS[item]).join('、')}</p>
                </article>
              ))}
            </div>
          </article>

          <article className="feature-card">
            <h3>审核备注</h3>
            <ul>
              {notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </article>
        </div>

        <div className="chat-wrapper panel-chat">
          <CopilotChat
            labels={createChatLabels(
              '工作流助手',
              '我会严格按照状态机推进，不会直接跳过审核步骤。',
              '例如：先查看当前状态，然后推进到确认范围阶段',
            )}
          />
        </div>
      </div>
    </section>
  );
}
