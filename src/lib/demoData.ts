export const GALLERY_DEMOS = [
  {
    path: '/playground',
    title: 'Playground',
    description:
      '保留当前工程已有的 Chat / Popup / Sidebar 三种通用 UI 演示能力。',
    highlights: ['共享 tool renderers', 'thread 切换', 'frontend tool'],
  },
  {
    path: '/chat-with-data',
    title: 'Chat With Your Data',
    description: '基于内置数据集做检索式问答、摘要和指标洞察。',
    highlights: ['内置数据集', '检索 action', '结构化结果卡片'],
  },
  {
    path: '/form-filling',
    title: 'Form Filling',
    description: '让助手读取、补全并校验一份复杂项目表单。',
    highlights: ['frontend tools', '缺失项检查', '修改记录'],
  },
  {
    path: '/research-canvas',
    title: 'Research Canvas',
    description: '把网页摘要和研究过程沉淀到一个可操作的研究画布里。',
    highlights: ['summarizeUrl', '研究卡片', '待办联动'],
  },
  {
    path: '/shared-state',
    title: 'Shared State',
    description:
      '演示代理与应用状态的双向同步，以及只读派生状态的读取能力。',
    highlights: ['frontend tools', 'read/write sync', 'readonly summary'],
  },
  {
    path: '/state-machine',
    title: 'State Machine',
    description: '把复杂对话流程收敛成可见、可控的状态迁移。',
    highlights: ['显式状态', '允许动作', 'HITL 节点'],
  },
  {
    path: '/travel-planner',
    title: 'Travel Planner',
    description: '生成并调整结构化旅行计划，不依赖外部地图服务。',
    highlights: ['trip action', '日程卡片', '偏好驱动'],
  },
] as const;

export const DATASET_OVERVIEW = [
  {
    id: 'growth-q1',
    title: 'Q1 增长复盘',
    department: 'Growth',
    summary: '新用户环比增长 24%，其中内容推荐链路贡献最大。',
    highlights: ['自然流量提升 18%', '注册转化率提升到 14.2%', '视频内容留存最佳'],
  },
  {
    id: 'support-aht',
    title: '客服效率报告',
    department: 'Support',
    summary: '工单平均响应时间下降，但复杂问题升级比例有所上升。',
    highlights: ['AHT 降低 11%', '升级工单占比 22%', '夜间班满意度较低'],
  },
  {
    id: 'sales-enterprise',
    title: '企业销售跟进',
    department: 'Sales',
    summary: '中大型客户更关注安全合规和交付节奏，而不是单纯价格。',
    highlights: ['平均成交周期 39 天', '安全审查是主要阻塞', 'PoC 成功率 63%'],
  },
  {
    id: 'product-feedback',
    title: '产品反馈汇总',
    department: 'Product',
    summary: '用户最希望看到模板能力、团队协作和更可控的审批流。',
    highlights: ['模板呼声最高', '审批流需求来自企业客户', '移动端体验待优化'],
  },
] as const;

export const SAMPLE_RESEARCH_URLS = [
  'https://react.dev',
  'https://vite.dev',
  'https://copilotkit.ai',
] as const;
