import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DEPT_META, type ChangeRequest, type TaskItem } from '../../shared/types';
import { getChangedFields, getTaskField, TASK_FIELDS, type TaskField } from '../../shared/taskChanges';
import { formatDateDow } from '../utils/taskStages';
import { BTN, Modal, Segmented } from './ui';

interface ApprovalPanelModalProps {
  open: boolean;
  isPresident: boolean;
  requests: ChangeRequest[];
  /** 대상 업무가 아직 있는지 확인할 때 씁니다. */
  tasks: TaskItem[];
  onClose: () => void;
  onReview: (id: string, decision: 'approved' | 'rejected', note: string) => Promise<void>;
}

const FEEDBACK_NAMES: Record<string, string> = { none: '없음', all: '전체 필수', optional: '선택' };

function showField(t: Partial<TaskItem>, field: TaskField): string {
  const value = getTaskField(t, field);
  if (field === 'feedbackType') return FEEDBACK_NAMES[value] || value;
  if (field === 'department') return t.department ? DEPT_META[t.department].name : '';
  return field.endsWith('Date') && value ? formatDateDow(value) : value;
}

/** 수정이면 바뀐 항목의 전과 후를, 추가·삭제면 업무 내용을 모두 보여 줍니다. */
const RequestDetails: React.FC<{ request: ChangeRequest }> = ({ request }) => {
  const { action, beforeSnapshot: before, proposedData: after } = request;
  const isUpdate = action === 'update' && before && after;
  const shown = action === 'delete' ? before : after;
  if (!shown) return null;
  const changed = isUpdate ? getChangedFields(before, after) : null;
  const rows = TASK_FIELDS.filter(([field]) =>
    changed
      ? changed.includes(field)
      : !['eventName', 'title', 'department'].includes(field) && getTaskField(shown, field)
  );
  if (rows.length === 0) return <p className="mt-1.5 text-slate-600">바뀐 내용이 없습니다.</p>;
  return (
    <dl className="mt-1.5 space-y-1 text-slate-700">
      {rows.map(([field, label]) => (
        <div key={field} className="flex gap-2">
          <dt className="w-24 shrink-0 text-slate-600">{label}</dt>
          <dd className="flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 [overflow-wrap:anywhere]">
            {isUpdate && (
              <>
                <span className="text-slate-500 line-through">{showField(before, field) || '비어 있음'}</span>
                <ArrowRight className="h-3 w-3 shrink-0 text-indigo-700" aria-label="변경 후" />
              </>
            )}
            <span className={isUpdate ? 'font-bold text-indigo-700' : 'text-slate-900'}>
              {showField(shown, field) || '지움'}
            </span>
          </dd>
        </div>
      ))}
    </dl>
  );
};

export const ApprovalPanelModal: React.FC<ApprovalPanelModalProps> = ({
  open,
  isPresident,
  requests,
  tasks,
  onClose,
  onReview,
}) => {
  // 부장은 수락·반려 결과를 보러 오므로 처리된 요청까지 먼저 보여 줍니다.
  const [filter, setFilter] = useState<'pending' | 'all'>(isPresident ? 'pending' : 'all');
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!open) return null;

  const visible =
    filter === 'pending' ? requests.filter((r) => r.status === 'pending') : requests;

  const handleDecision = async (id: string, decision: 'approved' | 'rejected') => {
    let note = '수락 완료';
    if (decision === 'rejected') {
      const input = window.prompt('이 요청을 반려할까요? 사유를 적으면 부장이 볼 수 있습니다. (선택)', '');
      if (input === null) return;
      note = input.trim();
    }
    setBusyId(id);
    try {
      await onReview(id, decision, note);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <Modal
      title={isPresident ? '수정 요청함' : '내 요청 현황'}
      description={
        isPresident
          ? '수락하면 달력과 업무 리스트에 바로 반영됩니다.'
          : '회장단이 수락하면 반영됩니다.'
      }
      size="lg"
      onClose={onClose}
    >
      <Segmented
        label="요청 상태"
        value={filter}
        onChange={setFilter}
        options={[
          {
            value: 'pending',
            label: `대기 중 ${requests.filter((r) => r.status === 'pending').length}`,
          },
          { value: 'all', label: `전체 ${requests.length}` },
        ]}
      />
      <div className="space-y-3">
          {visible.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              표시할 수정 요청이 없습니다.
            </div>
          ) : (
            visible.map((req) => {
              const deptMeta = DEPT_META[req.department];
              const before = req.beforeSnapshot;
              const after = req.proposedData;
              const isGone =
                req.status === 'pending' &&
                req.action !== 'create' &&
                !tasks.some((t) => t.id === req.targetTaskId);
              return (
                <div
                  key={req.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-bold ${deptMeta.badgeBg} ${deptMeta.badgeText}`}
                      >
                        {deptMeta.name}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                        {req.action === 'create'
                          ? '신규 추가'
                          : req.action === 'update'
                          ? '내용/일정 수정'
                          : '삭제 요청'}
                      </span>
                      <span className="text-sm text-slate-700">
                        {req.requestedByLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      <span
                        className={`rounded-full px-2.5 py-0.5 ${
                          req.status === 'pending'
                            ? 'bg-amber-200 text-amber-950'
                            : req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-900'
                            : 'bg-rose-100 text-rose-900'
                        }`}
                      >
                        {req.status === 'pending'
                          ? '승인 대기'
                          : req.status === 'approved'
                          ? '수락됨'
                          : '반려됨'}
                      </span>
                    </div>
                  </div>

                  {/* Diff Summary */}
                  <div className="mt-3 text-sm">
                    <div className="text-base font-bold text-slate-900">
                      {before?.eventName || after?.eventName} — {before?.title || after?.title}
                    </div>
                    <RequestDetails request={req} />
                    <div className="mt-2 border-t border-slate-200 pt-1.5 text-slate-700">
                      <span className="font-semibold text-slate-600">사유:</span> {req.reason}
                    </div>
                    {req.reviewNote && (
                      <div className="mt-1 text-xs text-slate-600">
                        회장단 메모: {req.reviewNote}
                      </div>
                    )}
                  </div>

                  {isGone && (
                    <p className="mt-3 break-keep rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-950">
                      이미 삭제된 업무라 수락할 수 없습니다.
                      {isPresident && ' 반려로 정리해 주세요.'}
                    </p>
                  )}

                  {isPresident && req.status === 'pending' && (
                    <div className="mt-3 flex justify-end gap-2">
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleDecision(req.id, 'rejected')}
                        className={BTN.danger}
                      >
                        반려
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id || isGone}
                        onClick={() => handleDecision(req.id, 'approved')}
                        className={BTN.primary}
                      >
                        수락
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
    </Modal>
  );
};
