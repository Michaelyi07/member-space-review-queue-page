import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RejectDialog } from '../src/components/RejectDialog';
import { ApiError, rejectItem } from '../src/api/client';
import type { ReviewItem } from '../src/api/types';

function makeItem(): ReviewItem {
  return {
    id: '11111111-1111-4111-8111-000000000001',
    org_id: 'org-demo-0001',
    site_id: 'site-main-0001',
    created_at: '2026-12-01 09:12',
    created_by: 'seed-demo',
    updated_at: '2026-12-01 09:12',
    deleted_at: null,
    dictCode: 'space-service',
    dictName: '空间服务字典',
    type: 'create',
    source: 'ai',
    proposedContent: { term: '路演厅', definition: '面向会员企业开放的公共路演与发布场地。' },
    evidence: null,
    proposerName: '术语抽取 AI',
    proposedAt: '2026-12-01 09:12',
    status: 'pending',
  };
}

/** TDesign Button 在 disabled 时渲染为 div（源码 renderTag 逻辑），用文本定位 .t-button 容器断言禁用态。 */
function getSubmitButton(): HTMLElement {
  return screen.getByText('确认驳回').closest('.t-button') as HTMLElement;
}

describe('AC2: 驳回未填原因时无法提交', () => {
  it('原因为空时「确认驳回」不可提交（t-is-disabled，点击无副作用）', () => {
    const onClose = vi.fn();
    const onRejected = vi.fn();
    render(<RejectDialog item={makeItem()} visible onClose={onClose} onRejected={onRejected} />);
    const submit = getSubmitButton();
    expect(submit).toHaveClass('t-is-disabled');
    fireEvent.click(submit);
    expect(onRejected).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it('纯空白原因同样视为空：按钮保持禁用（trim 判定）', () => {
    const onClose = vi.fn();
    render(<RejectDialog item={makeItem()} visible onClose={onClose} onRejected={vi.fn()} />);
    const reason = screen.getByLabelText('驳回原因');
    fireEvent.change(reason, { target: { value: '   ' } });
    expect(getSubmitButton()).toHaveClass('t-is-disabled');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('空原因尝试提交后展示行内错误（showBlankErrorOnInit 错误态）', () => {
    render(
      <RejectDialog item={makeItem()} visible showBlankErrorOnInit onClose={vi.fn()} onRejected={vi.fn()} />,
    );
    expect(screen.getByTestId('reject-blank-error')).toHaveTextContent('驳回原因必填');
  });

  it('填写原因后按钮恢复可用，提交成功回调 onRejected', async () => {
    const onRejected = vi.fn();
    render(<RejectDialog item={makeItem()} visible onClose={vi.fn()} onRejected={onRejected} />);
    expect(getSubmitButton()).toHaveClass('t-is-disabled');
    fireEvent.change(screen.getByLabelText('驳回原因'), {
      target: { value: '定义与出处正文矛盾，请核对后重提' },
    });
    expect(getSubmitButton()).not.toHaveClass('t-is-disabled');
    fireEvent.click(getSubmitButton());
    await waitFor(() => expect(onRejected).toHaveBeenCalledTimes(1));
  });

  it('mock API 第二道闸：空原因直接调接口返回 422「驳回原因必填」', async () => {
    await expect(rejectItem(makeItem().id, '')).rejects.toMatchObject({
      status: 422,
      message: '驳回原因必填',
    } satisfies Partial<ApiError>);
    await expect(rejectItem(makeItem().id, '   ')).rejects.toMatchObject({ status: 422 });
  });
});
