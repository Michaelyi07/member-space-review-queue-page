import type { Evidence } from '../api/types';

/** 在原文片段中定位高亮子串并渲染 <mark>；quote 必须是 snippet 子串（契约由后端保证）。 */
function renderHighlighted(evidence: Evidence) {
  const idx = evidence.snippet.indexOf(evidence.quote);
  if (idx < 0) {
    // 契约被破坏时的兜底：不高亮、不静默丢失内容
    return <span>{evidence.snippet}</span>;
  }
  return (
    <span>
      {evidence.snippet.slice(0, idx)}
      <mark className="evidence-mark">{evidence.quote}</mark>
      {evidence.snippet.slice(idx + evidence.quote.length)}
    </span>
  );
}

/**
 * 证据片段面板：
 * - AI 来源：高亮原文片段 + 出处指针；
 * - AI 来源但证据缺失：渲染数据完整性警告徽标（不静默留空）；
 * - 员工来源：显示占位「—」（员工提议无证据属正常）。
 */
export function EvidencePanel({
  evidence,
  source,
}: {
  evidence: Evidence | null;
  source: 'employee' | 'ai';
}) {
  if (source === 'employee') {
    return <span className="evidence-empty">—</span>;
  }
  if (!evidence) {
    return (
      <span className="evidence-missing" role="alert">
        ⚠ 证据缺失 · 数据完整性警告
      </span>
    );
  }
  return (
    <div className="evidence-panel" data-testid="evidence-panel">
      <blockquote className="evidence-snippet">{renderHighlighted(evidence)}</blockquote>
      <div className="evidence-pointer">
        出处：{evidence.docTitle} · {evidence.pointer}
      </div>
    </div>
  );
}
