import dotenv from 'dotenv';
import OpenAI from 'openai';
import { createOpenAI } from '@ai-sdk/openai';

dotenv.config();

export const baseURL =
  process.env.OPENAI_BASE_URL || 'https://coding.dashscope.aliyuncs.com/v1';
export const apiKey = process.env.OPENAI_API_KEY;

export const openai = new OpenAI({ apiKey, baseURL });

function patchDeveloperRole(fetchFn) {
  return async (url, init) => {
    if (init?.body && typeof init.body === 'string') {
      try {
        const body = JSON.parse(init.body);
        if (Array.isArray(body.messages)) {
          let patched = false;
          for (const message of body.messages) {
            if (message.role === 'developer') {
              message.role = 'system';
              patched = true;
            }
          }

          if (patched) {
            init = { ...init, body: JSON.stringify(body) };
          }
        }
      } catch {}
    }

    return (fetchFn || globalThis.fetch)(url, init);
  };
}

export const chatModel = createOpenAI({
  baseURL,
  apiKey,
  fetch: patchDeveloperRole(),
}).chat('qwen3.5-plus');

export async function completeJson(systemPrompt, userPrompt, fallback) {
  const completion = await openai.chat.completions.create({
    model: 'qwen3.5-plus',
    temperature: 0.2,
    messages: [
      {
        role: 'system',
        content: systemPrompt,
      },
      {
        role: 'user',
        content: userPrompt,
      },
    ],
  });

  const raw = completion.choices?.[0]?.message?.content || '{}';

  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}
