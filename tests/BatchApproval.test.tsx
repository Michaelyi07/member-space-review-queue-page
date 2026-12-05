import { describe, expect, it, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ReviewQueuePage } from '../src/components/ReviewQueuePage';
import { __demoSetBatchFailures, __testResetStore, fetchQueue } from '../src/api/client';

// mock 存储是模块级单例：每个用例前重置种子数据，防用例间污染
beforeEach(() => {
  __testResetStore();
});

/** 点表头全选 checkbox（一次选中当前筛选下的全部行） */
function selectAllRows() {
  const box = document.querySelector<HTMLInputElement>(
    '.t-table__header input[type=checkbox]',
  );
  if (!box) throw new Error('header select-all checkbox not found');
  if (!box.checked) fireEvent.click(box);
}

function batchButton(): HTMLElement {
  return screen.getByTestId('batch-approve');
}

/** 实际数据行数（排除 TDesign 空表「暂无数据」占位行） */
function dataRowCount(): number {
  let n = 0;
  document.querySelectorAll('.t-table__body tr').forEach((tr) => {
    if (!(tr.textContent ?? '').includes('暂无数据')) n += 1;
  });
  return n;
}

async function waitForRows(count: number, timeout = 6000) {
  await waitFor(
    () => {
      expect(dataRowCount()).toBe(count);
    },
    { timeout },
  );
}

async function waitForSelected(n: number) {
  await waitFor(
    () => {
      expect(batchButton().textContent).toContain(`（${n}）`);
    },
    { timeout: 6000 },
  );
}

describe('AC3: 批量通过后列表正确刷新', () => {
  it('全量 12 条全部勾选批量通过：列表清空、计数与选择归零', { timeout: 20000 }, async () => {
    render(<ReviewQueuePage />);
    await waitForRows(12);
    selectAllRows();
    await waitForSelected(12);
    fireEvent.click(batchButton());
    await waitForRows(0);
    expect(screen.getByTestId('pending-count')).toHaveTextContent('待复核 0 条');
    await waitForSelected(0);
  });

  it('混合结果（成功项离开、失败项留下）：失败项留在列表且计数正确刷新', { timeout: 20000 }, async () => {
    const resp = await fetchQueue({ dictCode: 'space-service' });
    const failItem = resp.items.find((it) => it.proposedContent.term === '纸质预约单');
    if (!failItem) throw new Error('seed item missing');
    __demoSetBatchFailures([failItem.id]);

    render(<ReviewQueuePage />);
    await waitForRows(12);
    selectAllRows();
    await waitForSelected(12);
    fireEvent.click(batchButton());

    // 12 条中仅 1 条失败 → 刷新后剩 1 条，且就是失败的那条
    await waitForRows(1);
    expect(screen.getByTestId('pending-count')).toHaveTextContent('待复核 1 条');
    expect(document.body.textContent).toContain('纸质预约单');
    await waitForSelected(0);
  });

  it('刷新后筛选保持：字典筛选下的批量通过不会把其他字典的条目带回来', { timeout: 20000 }, async () => {
    render(<ReviewQueuePage initialFilters={{ dictCode: 'member-tier' }} />);
    await waitForRows(4); // 会员等级字典 4 条
    selectAllRows();
    await waitForSelected(4);
    fireEvent.click(batchButton());
    await waitForRows(0);
    // 筛选保持：其他字典条目（如 AI 提议「路演厅」）不出现
    expect(document.body.textContent).not.toContain('路演厅');
    expect(screen.getByTestId('pending-count')).toHaveTextContent('待复核 0 条');
  });
});
