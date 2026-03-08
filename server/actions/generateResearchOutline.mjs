import { completeJson } from '../shared/openai.mjs';

export function createResearchOutlineAction() {
  return {
    name: 'generateResearchOutline',
    description:
      '围绕一个研究主题生成结构化研究提纲，包括摘要、待验证假设和建议关注方向。',
    parameters: [
      {
        name: 'topic',
        type: 'string',
        description: '研究主题',
        required: true,
      },
    ],
    handler: async ({ topic }) => {
      const parsed = await completeJson(
        '你是研究助手。请严格输出 JSON，格式为：{"topic":"...","summary":"...","hypotheses":["..."],"focusAreas":["..."]}。不要输出额外文本。',
        `请为以下主题生成研究提纲：${topic}`,
        {
          topic,
          summary: `${topic} 的研究提纲生成失败，请用户重新尝试。`,
          hypotheses: [],
          focusAreas: [],
        },
      );

      return JSON.stringify({
        topic,
        summary: parsed.summary || `${topic} 的研究提纲已生成。`,
        hypotheses: Array.isArray(parsed.hypotheses) ? parsed.hypotheses : [],
        focusAreas: Array.isArray(parsed.focusAreas) ? parsed.focusAreas : [],
      });
    },
  };
}
