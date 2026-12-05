import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { EvidencePanel } from '../src/components/EvidencePanel';

const evidence = {
  docTitle: '《路演厅与会议室预订操作指引》',
  snippet: '路演厅面向全体会员企业开放，采用时段预订制。企业发布活动须提前两个工作日提交申请。',
  quote: '采用时段预订制',
  pointer: 'KB-2026-0121 · 第 2 节',
};

describe('AC1: AI 来源的提议显示证据片段', () => {
  it('AI 条目渲染证据面板，原文片段中高亮 quote 子串（mark 元素）', () => {
    render(<EvidencePanel evidence={evidence} source="ai" />);
    const panel = screen.getByTestId('evidence-panel');
    const mark = panel.querySelector('mark');
    expect(mark).not.toBeNull();
    expect(mark).toHaveTextContent('采用时段预订制');
    // 高亮之外的原文上下文仍在
    expect(panel.textContent).toContain('路演厅面向全体会员企业开放');
    expect(panel.textContent).toContain('企业发布活动须提前两个工作日提交申请');
    expect(panel.textContent).toContain('KB-2026-0121 · 第 2 节');
  });

  it('AI 条目证据缺失：渲染数据完整性警告徽标，不静默留空', () => {
    render(<EvidencePanel evidence={null} source="ai" />);
    expect(screen.getByRole('alert')).toHaveTextContent('证据缺失');
    expect(screen.getByRole('alert')).toHaveTextContent('数据完整性警告');
  });

  it('员工条目不渲染证据面板（无证据属正常），显示占位符', () => {
    render(<EvidencePanel evidence={null} source="employee" />);
    expect(screen.queryByTestId('evidence-panel')).toBeNull();
    expect(screen.getByText('—')).toBeInTheDocument();
  });

  it('契约被破坏（quote 非 snippet 子串）时不高亮、不丢内容', () => {
    const broken = { ...evidence, quote: '不存在于片段中的子串' };
    render(<EvidencePanel evidence={broken} source="ai" />);
    expect(screen.getByTestId('evidence-panel').querySelector('mark')).toBeNull();
    expect(screen.getByTestId('evidence-panel').textContent).toContain(evidence.snippet);
  });
});
