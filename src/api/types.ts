// 复核队列数据契约。字段遵循统一技术约定：id(UUID)、org_id、site_id、
// created_at、created_by、updated_at；金额字段本页不涉及。
export type ProposalType = 'create' | 'update' | 'deprecate';
export type ProposalSource = 'employee' | 'ai';

/** 证据片段：AI 来源提议必带；quote 必须是 snippet 的子串（前端据此高亮原文片段）。 */
export interface Evidence {
  /** 出处文档标题 */
  docTitle: string;
  /** 原文片段（完整段落） */
  snippet: string;
  /** 高亮子串（snippet 的一部分） */
  quote: string;
  /** 来源指针（如文档编号） */
  pointer: string;
}

export interface ReviewItem {
  id: string;
  org_id: string;
  site_id: string;
  created_at: string;
  created_by: string;
  updated_at: string;
  /** 软删除时间（统一技术约定字段；复核队列只出未软删数据，恒为 null） */
  deleted_at: string | null;
  /** 字典编码（筛选维度一） */
  dictCode: string;
  /** 字典名称（展示用） */
  dictName: string;
  /** 提议类型（筛选维度二） */
  type: ProposalType;
  /** 来源（筛选维度三）：员工 / AI */
  source: ProposalSource;
  /** 提议内容 */
  proposedContent: {
    term: string;
    definition: string;
    aliases?: string[];
  };
  /** 证据片段：AI 来源必带；员工来源可为 null */
  evidence: Evidence | null;
  /** 提议人（AI 来源为 Agent 名称） */
  proposerName: string;
  /** 提议时间 */
  proposedAt: string;
  status: 'pending';
}

export interface QueueFilters {
  dictCode?: string;
  type?: ProposalType;
  source?: ProposalSource;
}

export interface BatchResultEntry {
  id: string;
  ok: boolean;
  /** ok=false 时的失败原因（例如已被他人处理） */
  error?: string;
}

export const TYPE_LABELS: Record<ProposalType, string> = {
  create: '新增词条',
  update: '修改释义',
  deprecate: '建议废弃',
};

export const SOURCE_LABELS: Record<ProposalSource, string> = {
  employee: '员工',
  ai: 'AI',
};
