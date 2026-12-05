// 虚构演示数据与内存态 mock 存储。全部人名、字典名、词条均为虚构。
import type { ReviewItem, QueueFilters } from './types';

const ORG = 'org-demo-0001';
const SITE = 'site-main-0001';

let seq = 0;
function uuid(): string {
  seq += 1;
  // 形如 UUID 的确定性虚构标识（演示环境专用）
  return `a0000000-0000-4000-8000-${String(100000000000 + seq).slice(-12)}`;
}

type SeedInput = Omit<
  ReviewItem,
  'id' | 'org_id' | 'site_id' | 'created_at' | 'created_by' | 'updated_at' | 'deleted_at' | 'status'
> & { createdBy?: string };

function item(partial: SeedInput): ReviewItem {
  const now = partial.proposedAt;
  return {
    id: uuid(),
    org_id: ORG,
    site_id: SITE,
    created_at: now,
    created_by: partial.createdBy ?? 'seed-demo',
    updated_at: now,
    deleted_at: null,
    dictCode: partial.dictCode,
    dictName: partial.dictName,
    type: partial.type,
    source: partial.source,
    proposedContent: partial.proposedContent,
    evidence: partial.evidence,
    proposerName: partial.proposerName,
    proposedAt: partial.proposedAt,
    status: 'pending',
  };
}

/** 12 条虚构待复核提议：3 个字典 × 3 类类型 × 员工/AI，其中 1 条 AI 证据缺失（数据完整性演示）。 */
export function seedItems(): ReviewItem[] {
  return [
    item({
      dictCode: 'space-service', dictName: '空间服务字典', type: 'create', source: 'ai',
      proposerName: '术语抽取 AI', proposedAt: '2026-12-01 09:12',
      proposedContent: { term: '路演厅', definition: '面向会员企业开放的公共路演与发布场地，需提前预订并遵守活动安全规范。', aliases: ['发布厅'] },
      evidence: {
        docTitle: '《路演厅与会议室预订操作指引》',
        snippet: '路演厅面向全体会员企业开放，采用时段预订制。企业发布活动须提前两个工作日提交申请，由运营专员确认设备清单与安全巡查安排后生效。',
        quote: '采用时段预订制',
        pointer: 'KB-2026-0121 · 第 2 节',
      },
    }),
    item({
      dictCode: 'space-service', dictName: '空间服务字典', type: 'update', source: 'employee',
      proposerName: '周叶', proposedAt: '2026-12-01 10:05',
      proposedContent: { term: '到店签到', definition: '会员企业员工抵达场地后在前台完成登记，领取临时门禁卡；含义扩展为含访客代登记。' },
      evidence: null,
    }),
    item({
      dictCode: 'space-service', dictName: '空间服务字典', type: 'create', source: 'ai',
      proposerName: '术语抽取 AI', proposedAt: '2026-12-01 11:40',
      proposedContent: { term: '会前巡查', definition: '活动开始前 30 分钟由运营与安保共同完成的安全与设备检查动作。', aliases: ['活动前检查'] },
      evidence: {
        docTitle: '《活动现场安全巡查清单》',
        snippet: '每场活动开始前三十分钟，运营专员与安保班长按清单共同完成巡查，重点覆盖消防通道、用电设备与舞台结构，确认无误双方签字后活动方可开始。',
        quote: '活动开始前三十分钟',
        pointer: 'KB-2026-0142 · 第 1 节',
      },
    }),
    item({
      dictCode: 'space-service', dictName: '空间服务字典', type: 'deprecate', source: 'employee',
      proposerName: '许望', proposedAt: '2026-12-02 08:50',
      proposedContent: { term: '纸质预约单', definition: '旧线下预约流程所用表单，已全部线上化，建议废弃。' },
      evidence: null,
    }),
    item({
      dictCode: 'member-tier', dictName: '会员等级字典', type: 'update', source: 'ai',
      proposerName: '术语抽取 AI', proposedAt: '2026-12-02 13:22',
      proposedContent: { term: '标准会员', definition: '完成企业认证并缴纳年费的默认会员等级，享有基础场地预订权益。', aliases: ['普通会员'] },
      evidence: {
        docTitle: '《企业会员权益说明（2026 版）》',
        snippet: '标准会员为平台的默认等级。完成企业认证并缴纳年度服务费后自动获得，包含工作日场地预订、公共活动报名等基础权益。',
        quote: '默认等级',
        pointer: 'MB-2026-003 · 权益表',
      },
    }),
    // AI 证据缺失条目：按后端完整性规则不该出现，前端以警告徽标兜底展示
    item({
      dictCode: 'member-tier', dictName: '会员等级字典', type: 'create', source: 'ai',
      proposerName: '术语抽取 AI', proposedAt: '2026-12-02 15:07',
      proposedContent: { term: '等级冻结', definition: '会员企业欠费或违规期间临时停止等级权益计算的状态。' },
      evidence: null,
    }),
    item({
      dictCode: 'member-tier', dictName: '会员等级字典', type: 'create', source: 'employee',
      proposerName: '黄敏仪', proposedAt: '2026-12-02 16:30',
      proposedContent: { term: '升级观察期', definition: '会员企业申请升级后连续三个月的权益试算观察窗口。' },
      evidence: null,
    }),
    item({
      dictCode: 'member-tier', dictName: '会员等级字典', type: 'update', source: 'employee',
      proposerName: '周叶', proposedAt: '2026-12-03 09:00',
      proposedContent: { term: '会员证书', definition: '会员等级对应的电子证书；增加纸质补领流程说明。' },
      evidence: null,
    }),
    item({
      dictCode: 'facility', dictName: '设施设备字典', type: 'create', source: 'ai',
      proposerName: '术语抽取 AI', proposedAt: '2026-12-03 10:18',
      proposedContent: { term: '录播一体机', definition: '路演厅固定安装的录制与直播一体化设备，使用前需报备运营专员。', aliases: ['录播设备'] },
      evidence: {
        docTitle: '《路演厅与会议室预订操作指引》',
        snippet: '路演厅配备录播一体机，支持现场录制与平台内直播。使用录播一体机须在预订备注中勾选设备需求，并在活动前一天完成联调。',
        quote: '支持现场录制与平台内直播',
        pointer: 'KB-2026-0121 · 第 4 节',
      },
    }),
    item({
      dictCode: 'facility', dictName: '设施设备字典', type: 'update', source: 'employee',
      proposerName: '许望', proposedAt: '2026-12-03 11:05',
      proposedContent: { term: '智能门禁', definition: '场地出入口权限设备；补充临时卡与访客码的发放口径。' },
      evidence: null,
    }),
    item({
      dictCode: 'facility', dictName: '设施设备字典', type: 'create', source: 'employee',
      proposerName: '黄敏仪', proposedAt: '2026-12-03 14:44',
      proposedContent: { term: '移动隔断', definition: '多功能厅可移动隔墙，用于场地分隔布局调整。' },
      evidence: null,
    }),
    item({
      dictCode: 'facility', dictName: '设施设备字典', type: 'deprecate', source: 'employee',
      proposerName: '周叶', proposedAt: '2026-12-03 16:20',
      proposedContent: { term: '投影胶片', definition: '早期投影介质，设备已全部更换为激光投影，建议废弃。' },
      evidence: null,
    }),
  ];
}

/** 内存态存储；approve/reject/batch 直接改它，保证「处理结果即时刷新」由服务端数据驱动。 */
export class MockStore {
  private items: ReviewItem[];

  constructor(seed: ReviewItem[] = seedItems()) {
    this.items = seed;
  }

  /** 批量通过时让指定 id 失败（模拟该条已被他人处理）。供演示模式与测试注入。 */
  failIdsOnBatch = new Set<string>();

  list(filters: QueueFilters): ReviewItem[] {
    return this.items.filter(
      (it) =>
        (!filters.dictCode || it.dictCode === filters.dictCode) &&
        (!filters.type || it.type === filters.type) &&
        (!filters.source || it.source === filters.source),
    );
  }

  approve(id: string): void {
    this.items = this.items.filter((it) => it.id !== id);
  }

  reject(id: string, reason: string): void {
    // 空原因由 API 层 422 拦截，这里只处理合法驳回
    this.items = this.items.filter((it) => it.id !== id);
    if (!reason) throw new Error('unreachable');
  }

  batchApprove(ids: string[]): { results: { id: string; ok: boolean; error?: string }[] } {
    const results = ids.map((id) => {
      if (this.failIdsOnBatch.has(id)) {
        return { id, ok: false, error: '该提议刚被其他管理员处理，请刷新后重试' };
      }
      this.approve(id);
      return { id, ok: true };
    });
    return { results };
  }

  /** 测试/演示重置：恢复种子数据并清空失败注入。 */
  reset(): void {
    this.items = seedItems();
    this.failIdsOnBatch.clear();
  }
}
