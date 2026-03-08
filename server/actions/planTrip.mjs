import { completeJson } from '../shared/openai.mjs';

export function createPlanTripAction() {
  return {
    name: 'planTrip',
    description:
      '根据目的地、天数、预算和偏好生成结构化旅行规划，返回概览、分日 itinerary 和建议。',
    parameters: [
      {
        name: 'destination',
        type: 'string',
        description: '旅行目的地',
        required: true,
      },
      {
        name: 'days',
        type: 'number',
        description: '旅行天数',
        required: true,
      },
      {
        name: 'budget',
        type: 'string',
        description: '预算区间或预算描述',
        required: true,
      },
      {
        name: 'preferences',
        type: 'string',
        description: '用户偏好，例如美食、慢旅行、亲子等',
        required: true,
      },
    ],
    handler: async ({ destination, days, budget, preferences }) => {
      const parsed = await completeJson(
        '你是旅行规划助手。请严格输出 JSON，格式为：{"overview":"...","itinerary":[{"day":1,"title":"...","plan":["..."]}],"tips":["..."]}。不要输出额外文本。',
        `目的地：${destination}\n天数：${days}\n预算：${budget}\n偏好：${preferences}\n请生成中文旅行规划。`,
        {
          overview: `${destination} ${days} 天旅行计划生成失败，请重试。`,
          itinerary: [],
          tips: [],
        },
      );

      return JSON.stringify({
        destination,
        days,
        budget,
        overview: parsed.overview || `${destination} ${days} 天行程已生成。`,
        itinerary: Array.isArray(parsed.itinerary) ? parsed.itinerary : [],
        tips: Array.isArray(parsed.tips) ? parsed.tips : [],
      });
    },
  };
}
