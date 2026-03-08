import { completeJson } from '../shared/openai.mjs';

function stripHtml(html = '') {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function createSummarizeUrlAction() {
  return {
    name: 'summarizeUrl',
    description:
      '抓取指定 URL 的网页内容并生成中文摘要，返回摘要、关键要点和建议动作。当用户给出一个网址并要求总结时调用此工具。',
    parameters: [
      {
        name: 'url',
        type: 'string',
        description: '需要总结的网页 URL',
        required: true,
      },
    ],
    handler: async ({ url }) => {
      const pageResp = await fetch(url, {
        headers: { 'User-Agent': 'Mozilla/5.0 CopilotKitDemoBot' },
      });

      if (!pageResp.ok) {
        return JSON.stringify({
          error: `抓取页面失败: HTTP ${pageResp.status}`,
        });
      }

      const html = await pageResp.text();
      const text = stripHtml(html).slice(0, 12000);

      const parsed = await completeJson(
        '你是摘要助手。请严格输出 JSON，格式为：{"summary":"三句话摘要","keyPoints":["..."],"actions":["..."]}。不要输出额外文本。',
        `URL: ${url}\n\n页面文本:\n${text}`,
        { summary: text.slice(0, 240), keyPoints: [], actions: [] },
      );

      return JSON.stringify({
        url,
        summary: parsed.summary || '无可用摘要',
        keyPoints: Array.isArray(parsed.keyPoints) ? parsed.keyPoints : [],
        actions: Array.isArray(parsed.actions) ? parsed.actions : [],
      });
    },
  };
}
