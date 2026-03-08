import { useMemo, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { CopilotChat, useFrontendTool } from '@copilotkitnext/react';
import { z } from 'zod';
import { PageCopilotContext } from '../components/copilot/CopilotPrimitives.tsx';
import {
  createChatLabels,
  type ThreadId,
} from '../components/copilot/copilotConfig.ts';

type ProjectBriefForm = {
  fullName: string;
  email: string;
  company: string;
  role: string;
  budget: string;
  timeline: string;
  goals: string;
  risks: string;
};

const EMPTY_FORM: ProjectBriefForm = {
  fullName: '',
  email: '',
  company: '',
  role: '',
  budget: '',
  timeline: '',
  goals: '',
  risks: '',
};

const FIELD_LABELS: Record<keyof ProjectBriefForm, string> = {
  fullName: '联系人姓名',
  email: '联系邮箱',
  company: '公司',
  role: '角色',
  budget: '预算',
  timeline: '时间线',
  goals: '项目目标',
  risks: '主要风险',
};

function FormTools({
  threadId,
  form,
  setForm,
  addHistory,
}: {
  threadId: ThreadId;
  form: ProjectBriefForm;
  setForm: Dispatch<SetStateAction<ProjectBriefForm>>;
  addHistory: (entry: string) => void;
}) {
  const missingFields = useMemo(
    () =>
      Object.entries(form)
        .filter(([, value]) => !value.trim())
        .map(([key]) => FIELD_LABELS[key as keyof ProjectBriefForm]),
    [form],
  );

  useFrontendTool({
    name: 'getProjectBrief',
    description: '读取当前项目表单和缺失字段。',
    parameters: z.object({}),
    handler: async () => {
      return JSON.stringify({ form, missingFields });
    },
  });

  useFrontendTool({
    name: 'updateProjectField',
    description: '更新表单中的某个字段。',
    parameters: z.object({
      field: z.enum([
        'fullName',
        'email',
        'company',
        'role',
        'budget',
        'timeline',
        'goals',
        'risks',
      ]),
      value: z.string(),
    }),
    handler: async ({ field, value }) => {
      setForm((current) => ({ ...current, [field]: value }));
      addHistory(`助手更新了 ${FIELD_LABELS[field]}：${value}`);
      return `已更新 ${FIELD_LABELS[field]}`;
    },
  });

  useFrontendTool({
    name: 'fillProjectBrief',
    description: '批量填写项目表单。',
    parameters: z
      .object({
        fullName: z.string().optional(),
        email: z.string().optional(),
        company: z.string().optional(),
        role: z.string().optional(),
        budget: z.string().optional(),
        timeline: z.string().optional(),
        goals: z.string().optional(),
        risks: z.string().optional(),
      })
      .partial(),
    handler: async (patch) => {
      setForm((current) => ({ ...current, ...patch }));
      const changed = Object.keys(patch)
        .map((key) => FIELD_LABELS[key as keyof ProjectBriefForm])
        .join('、');
      addHistory(`助手批量填写了：${changed}`);
      return `已填写字段：${changed}`;
    },
  });

  useFrontendTool({
    name: 'highlightMissingProjectFields',
    description: '返回当前仍未填写的字段，方便继续追问。',
    parameters: z.object({}),
    handler: async () => {
      return JSON.stringify(missingFields);
    },
  });

  return (
    <PageCopilotContext
      threadId={threadId}
      pageId="form-filling"
      pageTitle="Form Filling"
      suggestionsInstruction="优先帮助用户填写项目表单，必要时先调用 getProjectBrief 或 highlightMissingProjectFields，再通过 updateProjectField 或 fillProjectBrief 写入内容。"
      context={JSON.stringify({ form, missingFields })}
    />
  );
}

export function FormFillingPage({ threadId }: { threadId: ThreadId }) {
  const [form, setForm] = useState<ProjectBriefForm>(EMPTY_FORM);
  const [history, setHistory] = useState<string[]>([]);

  const missingFields = Object.entries(form)
    .filter(([, value]) => !value.trim())
    .map(([key]) => FIELD_LABELS[key as keyof ProjectBriefForm]);

  return (
    <section className="page-stack">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Form Filling</p>
          <h3>让助手读表单、补表单、检查遗漏项</h3>
        </div>
        <div className="status-pill">
          缺失字段 {missingFields.length} 项
        </div>
      </div>

      <FormTools
        threadId={threadId}
        form={form}
        setForm={setForm}
        addHistory={(entry) => setHistory((current) => [entry, ...current])}
      />

      <div className="page-grid two-columns">
        <div className="stack-column">
          <article className="feature-card">
            <h3>项目需求表</h3>
            <div className="form-grid">
              {(Object.keys(EMPTY_FORM) as Array<keyof ProjectBriefForm>).map(
                (field) => (
                  <label key={field} className="field-block">
                    <span>{FIELD_LABELS[field]}</span>
                    {field === 'goals' || field === 'risks' ? (
                      <textarea
                        value={form[field]}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            [field]: event.target.value,
                          }))
                        }
                        rows={4}
                      />
                    ) : (
                      <input
                        value={form[field]}
                        onChange={(event) =>
                          setForm((current) => ({
                            ...current,
                            [field]: event.target.value,
                          }))
                        }
                      />
                    )}
                  </label>
                ),
              )}
            </div>
          </article>

          <article className="feature-card">
            <h3>当前缺失项</h3>
            <ul>
              {missingFields.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>

          <article className="feature-card">
            <h3>AI 修改记录</h3>
            <ul>
              {history.length > 0 ? (
                history.map((entry) => <li key={entry}>{entry}</li>)
              ) : (
                <li>还没有由助手发起的自动填写。</li>
              )}
            </ul>
          </article>
        </div>

        <div className="chat-wrapper panel-chat">
          <CopilotChat
            labels={createChatLabels(
              '表单助手',
              '告诉我客户背景或项目需求，我会直接填写这份表单。',
              '例如：客户是深圳一家 SaaS 公司，预算 30 万，2 个月上线...',
            )}
          />
        </div>
      </div>
    </section>
  );
}
