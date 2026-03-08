import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { CopilotChat, useFrontendTool } from '@copilotkitnext/react';
import { z } from 'zod';
import { PageCopilotContext } from '../components/copilot/CopilotPrimitives.tsx';
import {
  createChatLabels,
  type ThreadId,
} from '../components/copilot/copilotConfig.ts';

type TravelForm = {
  destination: string;
  days: string;
  budget: string;
  preferences: string;
};

function TravelTools({
  threadId,
  form,
  setForm,
}: {
  threadId: ThreadId;
  form: TravelForm;
  setForm: Dispatch<SetStateAction<TravelForm>>;
}) {
  useFrontendTool({
    name: 'getTripPreferences',
    description: '读取当前旅行规划的输入参数。',
    parameters: z.object({}),
    handler: async () => JSON.stringify(form),
  });

  useFrontendTool({
    name: 'updateTripPreferences',
    description: '更新旅行规划表单。',
    parameters: z
      .object({
        destination: z.string().optional(),
        days: z.string().optional(),
        budget: z.string().optional(),
        preferences: z.string().optional(),
      })
      .partial(),
    handler: async (patch) => {
      setForm((current) => ({ ...current, ...patch }));
      return '已更新旅行偏好';
    },
  });

  return (
    <PageCopilotContext
      threadId={threadId}
      pageId="travel-planner"
      pageTitle="Travel Planner"
      suggestionsInstruction="先读取当前行程偏好，再在合适时调用 planTrip 生成结构化旅行规划，必要时用 updateTripPreferences 帮用户改写输入参数。"
      context={JSON.stringify(form)}
    />
  );
}

export function TravelPlannerPage({ threadId }: { threadId: ThreadId }) {
  const [form, setForm] = useState<TravelForm>({
    destination: '东京',
    days: '4',
    budget: '中等预算',
    preferences: '喜欢城市漫步、设计商店、咖啡馆和轻松节奏，不想赶行程。',
  });

  return (
    <section className="page-stack">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Travel Planner</p>
          <h3>根据偏好生成并调整结构化行程</h3>
        </div>
        <div className="status-pill">{form.destination}</div>
      </div>

      <TravelTools threadId={threadId} form={form} setForm={setForm} />

      <div className="page-grid two-columns">
        <div className="stack-column">
          <article className="feature-card">
            <h3>旅行输入</h3>
            <div className="form-grid compact">
              <label className="field-block">
                <span>目的地</span>
                <input
                  value={form.destination}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      destination: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="field-block">
                <span>天数</span>
                <input
                  value={form.days}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      days: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="field-block">
                <span>预算</span>
                <input
                  value={form.budget}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      budget: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="field-block field-span-full">
                <span>偏好</span>
                <textarea
                  rows={5}
                  value={form.preferences}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      preferences: event.target.value,
                    }))
                  }
                />
              </label>
            </div>
          </article>

          <article className="feature-card">
            <h3>建议玩法</h3>
            <ul>
              <li>先读取当前偏好，再调用 `planTrip` 生成 4 天行程</li>
              <li>要求助手把节奏改慢或改成亲子/美食主题</li>
              <li>让助手保留预算约束并重新规划第 2 天</li>
            </ul>
          </article>
        </div>

        <div className="chat-wrapper panel-chat">
          <CopilotChat
            labels={createChatLabels(
              '旅行助手',
              '我会根据当前输入参数生成 itinerary，并支持继续微调。',
              '例如：根据当前表单规划一个 4 天东京慢旅行程',
            )}
          />
        </div>
      </div>
    </section>
  );
}
