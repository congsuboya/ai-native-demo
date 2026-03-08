import { demoDataset } from '../data/demoDataset.mjs';

function scoreItem(item, query) {
  const haystack = [
    item.title,
    item.department,
    item.summary,
    ...item.highlights,
    ...item.keywords,
  ]
    .join(' ')
    .toLowerCase();
  const tokens = query
    .toLowerCase()
    .split(/[\s,，。！？;；]+/)
    .filter(Boolean);

  return tokens.reduce(
    (total, token) => total + (haystack.includes(token) ? 1 : 0),
    0,
  );
}

export function createQueryDemoDataAction() {
  return {
    name: 'queryDemoData',
    description:
      '在内置业务数据集中检索与问题最相关的条目，返回摘要、关键指标和匹配条目。适用于 chat-with-data 页面。',
    parameters: [
      {
        name: 'query',
        type: 'string',
        description: '用户的分析问题或检索关键词',
        required: true,
      },
    ],
    handler: async ({ query }) => {
      const ranked = demoDataset
        .map((item) => ({ item, score: scoreItem(item, query) }))
        .sort((left, right) => right.score - left.score);

      const matches = ranked
        .filter((entry) => entry.score > 0)
        .slice(0, 3)
        .map(({ item }) => ({
          id: item.id,
          title: item.title,
          department: item.department,
          highlights: item.highlights,
        }));

      const fallbackMatches = matches.length > 0 ? matches : ranked.slice(0, 2).map(({ item }) => ({
        id: item.id,
        title: item.title,
        department: item.department,
        highlights: item.highlights,
      }));

      return JSON.stringify({
        query,
        summary:
          fallbackMatches.length > 0
            ? `已找到 ${fallbackMatches.length} 条最相关的数据摘要，可据此继续生成业务结论。`
            : '没有找到明确匹配项，建议换一个描述方式继续检索。',
        matches: fallbackMatches,
        metrics: fallbackMatches.flatMap((item) => item.highlights).slice(0, 5),
      });
    },
  };
}
