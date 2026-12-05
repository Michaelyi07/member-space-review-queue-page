import { useState } from 'react';
import { Dialog, Button } from 'tdesign-react';
import { ApiError, rejectItem } from '../api/client';
import type { ReviewItem } from '../api/types';

/**
 * 驳回对话框：原因必填。
 * - 原因为空或纯空白时提交按钮禁用（AC2：驳回未填原因时无法提交）；
 * - 点过提交尝试后展示行内错误；
 * - mock API 对空原因返回 422，作为第二道闸（UI 无法绕过）。
 */
export function RejectDialog({
  item,
  visible,
  showBlankErrorOnInit = false,
  onClose,
  onRejected,
}: {
  item: ReviewItem | null;
  visible: boolean;
  /** 演示模式用：初始即展示空原因错误态 */
  showBlankErrorOnInit?: boolean;
  onClose: () => void;
  onRejected: () => void;
}) {
  const [reason, setReason] = useState('');
  const [attempted, setAttempted] = useState(showBlankErrorOnInit);
  const [apiError, setApiError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const blank = reason.trim().length === 0;
  const inlineError = attempted && blank ? '驳回原因必填（不能只有空白）' : null;

  function reset() {
    setReason('');
    setAttempted(false);
    setApiError(null);
    setSubmitting(false);
  }

  async function submit() {
    setAttempted(true);
    if (!item || blank || submitting) return;
    setSubmitting(true);
    try {
      await rejectItem(item.id, reason.trim());
      reset();
      onRejected();
    } catch (e) {
      // UI 层已被禁用拦住；422 是 mock/后端的第二道闸，双保险
      setApiError(e instanceof ApiError ? `提交被拒绝（${e.status}）：${e.message}` : '提交失败，请重试');
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      visible={visible}
      header={item ? `驳回提议：${item.proposedContent.term}` : '驳回提议'}
      width={520}
      onClose={() => {
        reset();
        onClose();
      }}
      footer={
        <div className="reject-dialog-footer">
          <Button
            variant="outline"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            取消
          </Button>
          <Button theme="danger" disabled={blank || submitting} onClick={() => void submit()}>
            确认驳回
          </Button>
        </div>
      }
    >
      <div className="reject-dialog-body">
        <p className="reject-hint">驳回后提议人将收到驳回原因，可修改后重新提交。原因必填。</p>
        <textarea
          className="reject-reason"
          placeholder="请填写驳回原因"
          value={reason}
          onChange={(e) => {
            setReason(e.target.value);
            setApiError(null);
          }}
          aria-label="驳回原因"
        />
        {inlineError && (
          <div className="reject-error" role="alert" data-testid="reject-blank-error">
            {inlineError}
          </div>
        )}
        {apiError && (
          <div className="reject-error" role="alert" data-testid="reject-api-error">
            {apiError}
          </div>
        )}
      </div>
    </Dialog>
  );
}
