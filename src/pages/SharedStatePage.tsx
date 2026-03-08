import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CopilotChat,
  randomUUID,
  useAgent,
  useCopilotKit,
  UseAgentUpdate,
  useFrontendTool,
} from '@copilotkitnext/react';
import { z } from 'zod';
import { PageCopilotContext } from '../components/copilot/CopilotPrimitives.tsx';
import {
  createChatLabels,
  type ThreadId,
} from '../components/copilot/copilotConfig.ts';

type DietaryPreference =
  | 'High Protein'
  | 'Low Carb'
  | 'Spicy'
  | 'Budget-Friendly'
  | 'One-Pot Meal'
  | 'Vegetarian'
  | 'Vegan';

type SharedRecipeState = {
  title: string;
  servingSize: number;
  dietaryPreferences: DietaryPreference[];
  ingredients: string[];
  instructions: string[];
  notes: string;
  improvements: string[];
};

const ALL_PREFERENCES: DietaryPreference[] = [
  'High Protein',
  'Low Carb',
  'Spicy',
  'Budget-Friendly',
  'One-Pot Meal',
  'Vegetarian',
  'Vegan',
];

const INITIAL_RECIPE_STATE: SharedRecipeState = {
  title: 'AI 配方助手',
  servingSize: 2,
  dietaryPreferences: ['Budget-Friendly', 'One-Pot Meal'],
  ingredients: ['鸡蛋 2 个', '番茄 2 个', '米饭 1 碗'],
  instructions: ['切好番茄并打散鸡蛋', '先炒蛋再下番茄翻炒', '加入米饭和调味料拌匀'],
  notes: '希望 20 分钟内完成，尽量少洗锅具。',
  improvements: [],
};

function getMessageText(content: unknown) {
  if (typeof content === 'string') {
    return content;
  }

  if (Array.isArray(content)) {
    return content
      .map((item) => {
        if (
          item &&
          typeof item === 'object' &&
          'type' in item &&
          item.type === 'text' &&
          'text' in item &&
          typeof item.text === 'string'
        ) {
          return item.text;
        }

        return '';
      })
      .filter(Boolean)
      .join('\n');
  }

  return '';
}

function sanitizeRecipeState(
  input: unknown,
  fallback: SharedRecipeState,
): SharedRecipeState {
  if (!input || typeof input !== 'object') {
    return fallback;
  }

  const candidate = input as Record<string, unknown>;
  const readStringArray = (value: unknown, defaultValue: string[]) =>
    Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : defaultValue;

  const preferences = Array.isArray(candidate.dietaryPreferences)
    ? candidate.dietaryPreferences.filter(
        (item): item is DietaryPreference =>
          typeof item === 'string' &&
          ALL_PREFERENCES.includes(item as DietaryPreference),
      )
    : fallback.dietaryPreferences;

  return {
    title:
      typeof candidate.title === 'string' ? candidate.title : fallback.title,
    servingSize:
      typeof candidate.servingSize === 'number' && Number.isFinite(candidate.servingSize)
        ? candidate.servingSize
        : fallback.servingSize,
    dietaryPreferences: preferences,
    ingredients: readStringArray(candidate.ingredients, fallback.ingredients),
    instructions: readStringArray(candidate.instructions, fallback.instructions),
    notes:
      typeof candidate.notes === 'string' ? candidate.notes : fallback.notes,
    improvements: readStringArray(candidate.improvements, fallback.improvements),
  };
}

type JsonPatchOperation = {
  op: 'add' | 'replace' | 'remove';
  path: string;
  value?: unknown;
};

function normalizeArrayValue(value: unknown) {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string');
  }

  if (typeof value === 'string') {
    return [value];
  }

  return [];
}

function applyRecipeDelta(
  current: SharedRecipeState,
  delta: unknown,
): SharedRecipeState {
  if (!Array.isArray(delta)) {
    return current;
  }

  const next: SharedRecipeState = {
    ...current,
    dietaryPreferences: [...current.dietaryPreferences],
    ingredients: [...current.ingredients],
    instructions: [...current.instructions],
    improvements: [...current.improvements],
  };

  for (const operation of delta as JsonPatchOperation[]) {
    const segments = operation.path.split('/').filter(Boolean);
    if (segments[0] !== 'recipe') {
      continue;
    }

    const field = segments[1];
    const index = segments[2] ? Number(segments[2]) : undefined;

    switch (field) {
      case 'title':
        if (operation.op !== 'remove' && typeof operation.value === 'string') {
          next.title = operation.value;
        }
        break;
      case 'servingSize':
        if (operation.op !== 'remove' && typeof operation.value === 'number') {
          next.servingSize = operation.value;
        }
        break;
      case 'notes':
        if (operation.op !== 'remove' && typeof operation.value === 'string') {
          next.notes = operation.value;
        }
        break;
      case 'dietaryPreferences':
        if (segments.length === 2 && operation.op !== 'remove') {
          next.dietaryPreferences = normalizeArrayValue(
            operation.value,
          ).filter((item): item is DietaryPreference =>
            ALL_PREFERENCES.includes(item as DietaryPreference),
          ) as DietaryPreference[];
        }
        break;
      case 'ingredients':
      case 'instructions':
      case 'improvements': {
        const currentArray = [...next[field]];

        if (segments.length === 2) {
          if (operation.op === 'remove') {
            next[field] = [];
          } else {
            next[field] = normalizeArrayValue(operation.value);
          }
          break;
        }

        if (!Number.isInteger(index)) {
          break;
        }

        const targetIndex = index as number;

        if (operation.op === 'remove') {
          currentArray.splice(targetIndex, 1);
        } else if (typeof operation.value === 'string') {
          if (operation.op === 'add') {
            currentArray.splice(targetIndex, 0, operation.value);
          } else {
            currentArray[targetIndex] = operation.value;
          }
        }

        next[field] = currentArray;
        break;
      }
      default:
        break;
    }
  }

  return next;
}

function SharedStateTools({
  threadId,
  recipe,
  setRecipe,
}: {
  threadId: ThreadId;
  recipe: SharedRecipeState;
  setRecipe: React.Dispatch<React.SetStateAction<SharedRecipeState>>;
}) {
  const readonlySummary = useMemo(() => {
    const hasVegetarian =
      recipe.dietaryPreferences.includes('Vegetarian') ||
      recipe.dietaryPreferences.includes('Vegan');
    const prepStyle = recipe.dietaryPreferences.includes('One-Pot Meal')
      ? '单锅快手'
      : '分步烹饪';
    const costLevel = recipe.dietaryPreferences.includes('Budget-Friendly')
      ? '预算友好'
      : '常规成本';

    return {
      ingredientCount: recipe.ingredients.length,
      stepCount: recipe.instructions.length,
      nutritionHint: recipe.dietaryPreferences.includes('High Protein')
        ? '偏高蛋白'
        : recipe.dietaryPreferences.includes('Low Carb')
          ? '偏低碳水'
          : '均衡取向',
      dietaryFit: hasVegetarian ? '适合素食方向' : '无素食限制',
      prepStyle,
      costLevel,
    };
  }, [recipe]);

  useFrontendTool({
    name: 'getSharedRecipeState',
    description:
      '读取当前应用中的可写配方状态，包括标题、份量、饮食偏好、食材、步骤和备注。',
    parameters: z.object({}),
    handler: async () => JSON.stringify(recipe),
  });

  useFrontendTool({
    name: 'getReadonlyRecipeSummary',
    description:
      '读取由应用根据当前状态派生出的只读摘要，可用于分析但不能直接修改。',
    parameters: z.object({}),
    handler: async () => JSON.stringify(readonlySummary),
  });

  useFrontendTool({
    name: 'updateSharedRecipeState',
    description:
      '批量更新应用中的配方状态，用于代理将修改结果回写到页面。',
    parameters: z.object({
      title: z.string().optional(),
      servingSize: z.number().int().min(1).max(12).optional(),
      dietaryPreferences: z
        .array(
          z.enum([
            'High Protein',
            'Low Carb',
            'Spicy',
            'Budget-Friendly',
            'One-Pot Meal',
            'Vegetarian',
            'Vegan',
          ]),
        )
        .optional(),
      ingredients: z.array(z.string()).optional(),
      instructions: z.array(z.string()).optional(),
      notes: z.string().optional(),
      improvements: z.array(z.string()).optional(),
    }),
    handler: async (patch) => {
      setRecipe((current) => ({ ...current, ...patch }));
      return '已将代理修改同步回应用状态。';
    },
  });

  useFrontendTool({
    name: 'appendSharedIngredient',
    description: '向应用状态中追加一个食材。',
    parameters: z.object({
      ingredient: z.string(),
    }),
    handler: async ({ ingredient }) => {
      setRecipe((current) => ({
        ...current,
        ingredients: current.ingredients.includes(ingredient)
          ? current.ingredients
          : [...current.ingredients, ingredient],
      }));
      return `已添加食材：${ingredient}`;
    },
  });

  useFrontendTool({
    name: 'appendSharedInstruction',
    description: '向应用状态中追加一条烹饪步骤。',
    parameters: z.object({
      instruction: z.string(),
    }),
    handler: async ({ instruction }) => {
      setRecipe((current) => ({
        ...current,
        instructions: [...current.instructions, instruction],
      }));
      return '已新增一步做法';
    },
  });

  useFrontendTool({
    name: 'removeSharedIngredient',
    description: '从应用状态中移除一个食材。',
    parameters: z.object({
      ingredient: z.string(),
    }),
    handler: async ({ ingredient }) => {
      setRecipe((current) => ({
        ...current,
        ingredients: current.ingredients.filter((item) => item !== ingredient),
      }));
      return `已移除食材：${ingredient}`;
    },
  });

  return (
    <PageCopilotContext
      threadId={threadId}
      pageId="shared-state"
      pageTitle="AG-UI Shared State Demo"
      suggestionsInstruction="这是一个 shared state 演示页。优先先读取 getSharedRecipeState 和 getReadonlyRecipeSummary，再根据用户要求使用 updateSharedRecipeState、appendSharedIngredient、appendSharedInstruction 或 removeSharedIngredient 回写应用状态。"
      context={JSON.stringify({
        writableState: recipe,
        readonlySummary,
      })}
    />
  );
}

export function SharedStatePage({ threadId }: { threadId: ThreadId }) {
  const [recipe, setRecipe] = useState<SharedRecipeState>(INITIAL_RECIPE_STATE);
  const [autoPrompt, setAutoPrompt] = useState('');
  const [autoStatus, setAutoStatus] = useState<
    'idle' | 'sending' | 'complete' | 'error'
  >('idle');
  const [autoSummary, setAutoSummary] = useState(
    '点击下方按钮后，我会把一条真实用户消息送进右侧聊天线程。',
  );
  const { agent } = useAgent({
    updates: [UseAgentUpdate.OnMessagesChanged, UseAgentUpdate.OnRunStatusChanged],
  });
  const { copilotkit } = useCopilotKit();
  const changedKeysRef = useRef<string[]>([]);
  const readonlySummary = useMemo(() => {
    const hasVegetarian =
      recipe.dietaryPreferences.includes('Vegetarian') ||
      recipe.dietaryPreferences.includes('Vegan');

    return {
      ingredientCount: recipe.ingredients.length,
      stepCount: recipe.instructions.length,
      improvementCount: recipe.improvements.length,
      mode: recipe.dietaryPreferences.includes('One-Pot Meal')
        ? '单锅模式'
        : '多步骤模式',
      nutritionHint: recipe.dietaryPreferences.includes('High Protein')
        ? '高蛋白倾向'
        : recipe.dietaryPreferences.includes('Low Carb')
          ? '低碳水倾向'
          : '均衡饮食',
      dietaryFit: hasVegetarian ? '素食友好' : '常规饮食',
    };
  }, [recipe]);

  useEffect(() => {
    const currentState =
      agent.state && typeof agent.state === 'object'
        ? (agent.state as Record<string, unknown>)
        : {};

    if (!currentState.recipe) {
      agent.setState({
        ...currentState,
        recipe: INITIAL_RECIPE_STATE,
      });
    }
  }, [agent]);

  useEffect(() => {
    const subscription = agent.subscribe({
      onStateDeltaEvent: ({ event }) => {
        setRecipe((current) => {
          const nextRecipe = applyRecipeDelta(current, event.delta);
          changedKeysRef.current = Object.keys(nextRecipe).filter(
            (key) =>
              JSON.stringify(nextRecipe[key as keyof SharedRecipeState]) !==
              JSON.stringify(current[key as keyof SharedRecipeState]),
          );
          return nextRecipe;
        });
      },
      onStateSnapshotEvent: ({ event }) => {
        setRecipe((current) => {
          const nextRecipe = sanitizeRecipeState(event.snapshot?.recipe, current);
          changedKeysRef.current = Object.keys(nextRecipe).filter(
            (key) =>
              JSON.stringify(nextRecipe[key as keyof SharedRecipeState]) !==
              JSON.stringify(current[key as keyof SharedRecipeState]),
          );
          return nextRecipe;
        });
      },
      onStateChanged: ({ state }) => {
        const nextRecipe = sanitizeRecipeState(
          state && typeof state === 'object'
            ? (state as Record<string, unknown>).recipe
            : undefined,
          INITIAL_RECIPE_STATE,
        );

        setRecipe((current) => {
          const currentSerialized = JSON.stringify(current);
          const nextSerialized = JSON.stringify(nextRecipe);
          changedKeysRef.current = Object.keys(nextRecipe).filter(
            (key) =>
              JSON.stringify(nextRecipe[key as keyof SharedRecipeState]) !==
              JSON.stringify(current[key as keyof SharedRecipeState]),
          );
          return currentSerialized === nextSerialized ? current : nextRecipe;
        });
      },
    });

    return () => {
      subscription.unsubscribe();
    };
  }, [agent]);

  function togglePreference(preference: DietaryPreference) {
    setRecipe((current) => ({
      ...current,
      dietaryPreferences: current.dietaryPreferences.includes(preference)
        ? current.dietaryPreferences.filter((item) => item !== preference)
        : [...current.dietaryPreferences, preference],
    }));
  }

  function applyPreset(preset: 'protein' | 'vegan' | 'spicy') {
    if (preset === 'protein') {
      setRecipe((current) => ({
        ...current,
        dietaryPreferences: [
          'High Protein',
          'Budget-Friendly',
          'One-Pot Meal',
        ],
        ingredients: ['鸡胸肉 200g', '西兰花 150g', '糙米饭 1 碗'],
        instructions: [
          '鸡胸肉切块，用盐和黑胡椒腌制 5 分钟',
          '先煎鸡胸肉，再加入西兰花和少量水焖熟',
          '搭配糙米饭装盘并补充柠檬汁',
        ],
        notes: '想要更高蛋白、简单收尾、适合工作日晚餐。',
        improvements: ['提高蛋白质密度', '保持单锅完成的便利性'],
      }));
      return;
    }

    if (preset === 'vegan') {
      setRecipe((current) => ({
        ...current,
        dietaryPreferences: ['Vegan', 'Budget-Friendly', 'One-Pot Meal'],
        ingredients: ['豆腐 1 块', '土豆 1 个', '胡萝卜 1 根', '咖喱块 2 小块'],
        instructions: [
          '把土豆和胡萝卜切块，豆腐切厚片',
          '先炒香配菜，再加入清水和咖喱块煮开',
          '放入豆腐继续炖煮至汤汁浓稠',
        ],
        notes: '希望完全植物性，口味温和，适合两人分享。',
        improvements: ['替换为全植物性食材', '保留预算友好的前提'],
      }));
      return;
    }

    setRecipe((current) => ({
      ...current,
      dietaryPreferences: ['Spicy', 'Budget-Friendly'],
      ingredients: [...current.ingredients, '小米辣 2 根'],
      notes: '想让整体更开胃一点，但不要太复杂。',
      improvements: [...current.improvements, '增加一层辣味变化'],
    }));
  }

  useEffect(() => {
    const currentAgentState =
      agent.state && typeof agent.state === 'object'
        ? (agent.state as Record<string, unknown>)
        : {};
    const remote = JSON.stringify(currentAgentState.recipe ?? null);
    const local = JSON.stringify(recipe);

    if (remote !== local) {
      agent.setState({
        ...currentAgentState,
        recipe,
      });
    }
  }, [agent, recipe]);

  async function triggerImproveWithAi(prompt: string) {
    try {
      setAutoPrompt(prompt);
      setAutoStatus('sending');
      setAutoSummary('正在将按钮动作注入右侧聊天线程，并等待代理改写左侧状态...');

      agent.addMessage({
        id: randomUUID(),
        role: 'user',
        content: prompt,
      });

      await copilotkit.runAgent({ agent });

      const latestAssistantMessage = [...agent.messages]
        .reverse()
        .find((message) => message.role === 'assistant' && message.content);
      const latestAssistantText = getMessageText(latestAssistantMessage?.content);

      setAutoStatus('complete');
      setAutoSummary(
        latestAssistantText ||
          '代理已执行完毕，左侧页面状态如果被工具调用修改，应当已经同步更新。',
      );
    } catch (error) {
      setAutoStatus('error');
      setAutoSummary(
        error instanceof Error
          ? `触发失败：${error.message}`
          : '触发 Improve with AI 失败，请重试。',
      );
    }
  }

  return (
    <section className="page-stack">
      <div className="page-title-row">
        <div>
          <p className="eyebrow">Shared State</p>
          <h3>AG-UI 风格的代理与应用双向状态同步</h3>
        </div>
        <div className="status-pill">
          {readonlySummary.ingredientCount} 个食材 / {readonlySummary.stepCount}{' '}
          步
        </div>
      </div>

      <SharedStateTools threadId={threadId} recipe={recipe} setRecipe={setRecipe} />

      <div className="page-grid two-columns">
        <div className="stack-column">
          <article className="feature-card">
            <h3>应用可写状态</h3>
            <p className="section-copy">
              这里的状态既可以由页面手动编辑，也可以由代理通过 frontend
              tools 直接回写。
            </p>
            <div className="form-grid compact">
              <label className="field-block">
                <span>配方标题</span>
                <input
                  value={recipe.title}
                  onChange={(event) =>
                    setRecipe((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                />
              </label>
              <label className="field-block">
                <span>份量</span>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={recipe.servingSize}
                  onChange={(event) =>
                    setRecipe((current) => ({
                      ...current,
                      servingSize: Number(event.target.value) || 1,
                    }))
                  }
                />
              </label>
              <label className="field-block field-span-full">
                <span>备注</span>
                <textarea
                  rows={3}
                  value={recipe.notes}
                  onChange={(event) =>
                    setRecipe((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                />
              </label>
            </div>
          </article>

          <article className="feature-card">
            <h3>饮食偏好</h3>
            {changedKeysRef.current.includes('dietaryPreferences') ? (
              <p className="eyebrow">AI 刚更新了这一栏</p>
            ) : null}
            <div className="pill-row">
              {ALL_PREFERENCES.map((preference) => (
                <button
                  key={preference}
                  className={`tag-pill ${
                    recipe.dietaryPreferences.includes(preference)
                      ? 'active'
                      : ''
                  }`}
                  onClick={() => togglePreference(preference)}
                >
                  {preference}
                </button>
              ))}
            </div>
          </article>

          <div className="page-grid two-columns compact">
            <article className="feature-card">
              <h3>食材列表</h3>
              {changedKeysRef.current.includes('ingredients') ? (
                <p className="eyebrow">AI 刚更新了食材</p>
              ) : null}
              <ul>
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient}>{ingredient}</li>
                ))}
              </ul>
            </article>
            <article className="feature-card">
              <h3>步骤列表</h3>
              {changedKeysRef.current.includes('instructions') ? (
                <p className="eyebrow">AI 刚更新了步骤</p>
              ) : null}
              <ol className="ordered-list">
                {recipe.instructions.map((instruction) => (
                  <li key={instruction}>{instruction}</li>
                ))}
              </ol>
            </article>
          </div>

          <article className="feature-card">
            <h3>应用只读派生状态</h3>
            <p className="section-copy">
              这部分是应用根据当前状态自动计算的摘要，代理可以读取，但不能直接写入。
            </p>
            <div className="inline-grid">
              {Object.entries(readonlySummary).map(([key, value]) => (
                <article key={key} className="mini-card">
                  <p className="eyebrow">{key}</p>
                  <h4>{String(value)}</h4>
                </article>
              ))}
            </div>
          </article>

          <article className="feature-card">
            <h3>AI Improvements</h3>
            {changedKeysRef.current.includes('improvements') ? (
              <p className="eyebrow">AI 刚同步了改进记录</p>
            ) : null}
            <ul>
              {recipe.improvements.length > 0 ? (
                recipe.improvements.map((item) => <li key={item}>{item}</li>)
              ) : (
                <li>还没有由 AI 同步回写的改进项。</li>
              )}
            </ul>
          </article>

          <article className="feature-card">
            <h3>快速预设</h3>
            <div className="action-row">
              <button className="secondary-btn" onClick={() => applyPreset('protein')}>
                切到高蛋白
              </button>
              <button className="secondary-btn" onClick={() => applyPreset('vegan')}>
                切到纯素
              </button>
              <button className="secondary-btn" onClick={() => applyPreset('spicy')}>
                加一点辣
              </button>
            </div>
            <p className="section-copy">
              你可以先点按钮改应用状态，再让 Copilot 读取当前状态；也可以直接在聊天里要求它改写。
            </p>
          </article>

          <article className="feature-card improve-card">
            <h3>Improve with AI</h3>
            <p className="section-copy">
              这个按钮会直接向右侧当前聊天线程发送一条真实用户消息。代理收到后，会先读取共享状态，再调用写入工具把改动同步回左侧应用内容区。
            </p>
            <button
              className="improve-btn"
              onClick={() =>
                triggerImproveWithAi(
                  '请先读取当前配方状态和只读摘要，然后改进这份配方：补充缺失食材、扩展步骤、让整体更完整但仍保持当前饮食倾向。你可以使用 frontend tools，也可以直接更新共享状态中的 recipe.title、recipe.ingredients、recipe.instructions、recipe.notes、recipe.improvements，但不要写入未定义的新路径。完成后请在聊天里用中文简短总结你做了什么。',
                )
              }
              disabled={autoStatus === 'sending'}
            >
              {autoStatus === 'sending' ? 'Improving...' : 'Improve with AI'}
            </button>
          </article>
        </div>

        <div className="stack-column">
          <article className="feature-card">
            <h3>AI Activity</h3>
            <div className={`activity-card ${autoStatus}`}>
              <p className="eyebrow">Last trigger</p>
              <h4>
                {autoStatus === 'sending'
                  ? '正在执行按钮触发的聊天请求'
                  : autoStatus === 'complete'
                    ? '已完成一次 Improve with AI'
                    : autoStatus === 'error'
                      ? '本次触发失败'
                      : '等待触发'}
              </h4>
              <p>{autoSummary}</p>
              {autoPrompt ? (
                <>
                  <p className="eyebrow">Prompt</p>
                  <p className="activity-prompt">{autoPrompt}</p>
                </>
              ) : null}
              <div className="action-row compact-row">
                <button
                  className="secondary-btn"
                  onClick={() =>
                    triggerImproveWithAi(
                      '请先读取当前共享状态，把这份配方改得更健康一些：降低油腻感、提高蛋白质量，并同步回左侧页面。可修改已有的 recipe 字段，但不要写入不存在的新路径。',
                    )
                  }
                  disabled={autoStatus === 'sending'}
                >
                  Make it healthier
                </button>
                <button
                  className="secondary-btn"
                  onClick={() =>
                    triggerImproveWithAi(
                      '请基于当前状态给出一个意式风格变体，先读取状态，再更新已有的 recipe.ingredients、recipe.instructions、recipe.notes 或 recipe.improvements。',
                    )
                  }
                  disabled={autoStatus === 'sending'}
                >
                  Create Italian recipe
                </button>
                <button
                  className="secondary-btn"
                  onClick={() =>
                    triggerImproveWithAi(
                      '请基于当前状态提供两个简短变体方向，并至少同步一项你认为最值得落地的改动到左侧页面。仅修改现有 recipe 字段。',
                    )
                  }
                  disabled={autoStatus === 'sending'}
                >
                  Suggest variations
                </button>
              </div>
            </div>
          </article>

          <div className="chat-wrapper panel-chat">
            <CopilotChat
              labels={createChatLabels(
                '共享状态助手',
                '我可以先读取这份配方状态，再直接把修改回写到页面。也可以读取只读摘要来判断当前配方是否满足目标。',
                '例如：先读取当前状态，把它改成高蛋白低碳水，并追加两步做法',
              )}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
