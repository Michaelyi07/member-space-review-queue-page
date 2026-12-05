import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Table,
  Select,
  Button,
  Tag,
  MessagePlugin,
} from 'tdesign-react';
import type {
  PrimaryTableCol,
  SelectValue,
} from 'tdesign-react';
import {
  approveItem,
  batchApprove,
  fetchQueue,
  __demoSetBatchFailures,
} from '../api/client';
import {
  SOURCE_LABELS,
  TYPE_LABELS,
  type ProposalSource,
  type ProposalType,
  type QueueFilters,
  type ReviewItem,
} from '../api/types';
import { EvidencePanel } from './EvidencePanel';
import { RejectDialog } from './RejectDialog';

export const DICT_OPTIONS = [
  { value: 'space-service', label: '空间服务字典' },
  { value: 'member-tier', label: '会员等级字典' },
  { value: 'facility', label: '设施设备字典' },
];

const TYPE_OPTIONS = (Object.keys(TYPE_LABELS) as ProposalType[]).map((v) => ({
  value: v,
  label: TYPE_LABELS[v],
}));

const SOURCE_OPTIONS = (Object.keys(SOURCE_LABELS) as ProposalSource[]).map((v) => ({
  value: v,
  label: SOURCE_LABELS[v],
}));

type DemoMode = 'ai-evidence' | 'reject-blank' | 'batch-result' | undefined;

function modeToFilters(mode: DemoMode): QueueFilters {
  if (mode === 'ai-evidence' || mode === 'reject-blank') return { source: 'ai' };
  if (mode === 'batch-result') return { dictCode: 'space-service' };
  return {};
}

/**
 * 复核队列页面 /admin/taxonomy/review
 * - 筛选：字典 / 类型 / 来源（员工 / AI）
 * - 列表：提议内容、来源、证据片段（AI 高亮原文片段）、提议人、时间
 * - 操作：单条通过、驳回（原因必填）、勾选批量通过
 * - 处理结果即时刷新：每次操作后按当前筛选重新拉取（服务端数据驱动，非本地乐观改）
 */
export function ReviewQueuePage({
  demoMode,
  initialFilters,
}: {
  demoMode?: DemoMode;
  /** 深链/测试用初始筛选（如 /admin/taxonomy/review?dict_code=...） */
  initialFilters?: QueueFilters;
}) {
  const [filters, setFilters] = useState<QueueFilters>(initialFilters ?? modeToFilters(demoMode));
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string[]>([]);
  const [rejectTarget, setRejectTarget] = useState<ReviewItem | null>(null);
  const [rejectOpen, setRejectOpen] = useState(false);

  const load = useCallback(
    async (f: QueueFilters) => {
      setLoading(true);
      try {
        const resp = await fetchQueue(f);
        setItems(resp.items);
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void load(filters);
  }, [filters, load]);

  // 演示模式钩子（仅 demo 传参生效，真实接入无影响）：
  // - reject-blank：自动打开首条 AI 提议的驳回框并进入空原因错误态（截图 AC2）
  // - batch-result：勾选当前筛选下全部条目，让最后一条失败，执行批量通过（截图 AC3）
  const demoRanRef = useRef(false);
  const itemsRef = useRef<ReviewItem[]>([]);
  itemsRef.current = items;
  useEffect(() => {
    if (!demoMode || demoRanRef.current || loading || items.length === 0) return;
    demoRanRef.current = true;
    if (demoMode === 'reject-blank') {
      setRejectTarget(itemsRef.current[0]);
      setRejectOpen(true);
    } else if (demoMode === 'batch-result') {
      const ids = itemsRef.current.map((it) => it.id);
      __demoSetBatchFailures([ids[ids.length - 1]]);
      setSelected(ids);
      void handleBatchApprove(ids);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demoMode, loading, items.length]);

  const onFilterChange = (key: keyof QueueFilters) => (value: SelectValue) => {
    // 切换筛选必须清空勾选：被筛走的行不可见但仍可能留在 selected 里，会被隐藏批量通过
    setSelected([]);
    setFilters((prev) => ({ ...prev, [key]: (value as string) || undefined }));
  };

  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleApprove(item: ReviewItem) {
    if (busyId) return; // 行级防重：单条处理进行中禁止并发提交
    setBusyId(item.id);
    try {
      await approveItem(item.id);
      await MessagePlugin.success(`已通过：${item.proposedContent.term}`);
    } catch {
      await MessagePlugin.error('操作失败，请重试');
    } finally {
      setBusyId(null);
    }
    void load(filters);
  }

  function openReject(item: ReviewItem) {
    setRejectTarget(item);
    setRejectOpen(true);
  }

  const selectedCount = selected.length;

  async function handleBatchApprove(idsOverride?: string[]) {
    const ids = idsOverride ?? selected;
    if (ids.length === 0) return;
    const resp = await batchApprove(ids);
    const failed = resp.results.filter((r) => !r.ok);
    const okCount = resp.results.length - failed.length;
    if (failed.length > 0) {
      await MessagePlugin.warning(
        `批量通过完成：成功 ${okCount} 条，失败 ${failed.length} 条。${failed[0].error ?? ''}`,
        5000,
      );
    } else {
      await MessagePlugin.success(`批量通过 ${okCount} 条`);
    }
    // 服务端数据驱动刷新：成功项离开待复核列表，失败项留在列表；筛选保持
    await load(filters);
    setSelected([]);
  }

  const columns: PrimaryTableCol<ReviewItem>[] = [
    { colKey: 'row-select', type: 'multiple', width: 46 },
    {
      colKey: 'proposedContent',
      title: '提议内容',
      cell: ({ row }) => (
        <div className="proposal-cell">
          <div className="proposal-term">{row.proposedContent.term}</div>
          <div className="proposal-definition">{row.proposedContent.definition}</div>
          {row.proposedContent.aliases && row.proposedContent.aliases.length > 0 && (
            <div className="proposal-aliases">别名：{row.proposedContent.aliases.join('、')}</div>
          )}
        </div>
      ),
    },
    { colKey: 'dictName', title: '字典', width: 130 },
    {
      colKey: 'type',
      title: '类型',
      width: 100,
      cell: ({ row }) => <Tag variant="light">{TYPE_LABELS[row.type]}</Tag>,
    },
    {
      colKey: 'source',
      title: '来源',
      width: 80,
      cell: ({ row }) => (
        <Tag theme={row.source === 'ai' ? 'warning' : 'default'} variant="light-outline">
          {SOURCE_LABELS[row.source]}
        </Tag>
      ),
    },
    {
      colKey: 'evidence',
      title: '证据片段',
      width: 300,
      cell: ({ row }) => <EvidencePanel evidence={row.evidence} source={row.source} />,
    },
    { colKey: 'proposerName', title: '提议人', width: 110 },
    { colKey: 'proposedAt', title: '时间', width: 130 },
    {
      colKey: 'op',
      title: '操作',
      width: 150,
      cell: ({ row }) => (
        <div className="row-actions">
          <Button
            size="small"
            theme="primary"
            variant="outline"
            disabled={busyId === row.id}
            onClick={() => void handleApprove(row)}
          >
            通过
          </Button>
          <Button size="small" theme="danger" variant="outline" onClick={() => openReject(row)}>
            驳回
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="review-queue-page">
      <header className="page-header">
        <h1>复核队列</h1>
        <code className="page-path">/admin/taxonomy/review</code>
        <span className="page-sub">字典与标签中心 · 提议复核（接口当前为 mock，联调对接点见 README）</span>
      </header>

      <div className="filter-bar" data-testid="filter-bar">
        <span className="filter-label">筛选：</span>
        <Select
          clearable
          placeholder="字典"
          options={DICT_OPTIONS}
          value={filters.dictCode ?? undefined}
          onChange={onFilterChange('dictCode')}
          style={{ width: 180 }}
        />
        <Select
          clearable
          placeholder="类型"
          options={TYPE_OPTIONS}
          value={filters.type ?? undefined}
          onChange={onFilterChange('type')}
          style={{ width: 140 }}
        />
        <Select
          clearable
          placeholder="来源"
          options={SOURCE_OPTIONS}
          value={filters.source ?? undefined}
          onChange={onFilterChange('source')}
          style={{ width: 120 }}
        />
        <span className="filter-count" data-testid="pending-count">
          待复核 {items.length} 条
        </span>
        <span className="spacer" />
        <Button
          theme="primary"
          disabled={selectedCount === 0}
          onClick={() => void handleBatchApprove()}
          data-testid="batch-approve"
          aria-label="勾选批量通过"
        >
          批量通过（{selectedCount}）
        </Button>
      </div>

      <Table
        rowKey="id"
        data={items}
        columns={columns}
        loading={loading}
        selectedRowKeys={selected}
        onSelectChange={(keys) => setSelected([...(keys as string[])])}
        tableLayout="fixed"
        size="medium"
      />

      <RejectDialog
        item={rejectTarget}
        visible={rejectOpen}
        showBlankErrorOnInit={demoMode === 'reject-blank'}
        onClose={() => setRejectOpen(false)}
        onRejected={() => {
          setRejectOpen(false);
          void load(filters);
        }}
      />
    </div>
  );
}
