import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DEPT_META, type ChangeRequest } from '../../shared/types';
import { formatDateDow } from '../utils/taskStages';
import { BTN, Modal, Segmented } from './ui';

interface ApprovalPanelModalProps {
  open: boolean;
  isPresident: boolean;
  requests: ChangeRequest[];
  onClose: () => void;
  onReview: (id: string, decision: 'approved' | 'rejected', note: string) => Promise<void>;
}

export const ApprovalPanelModal: React.FC<ApprovalPanelModalProps> = ({
  open,
  isPresident,
  requests,
  onClose,
  onReview,
}) => {
  const [filter, setFilter] = useState<'pending' | 'all'>('pending');
  const [busyId, setBusyId] = useState<string | null>(null);

  if (!open) return null;

  const visible =
    filter === 'pending' ? requests.filter((r) => r.status === 'pending') : requests;

  const handleDecision = async (id: string, decision: 'approved' | 'rejected') => {
    const note =
      decision === 'rejected'
        ? window.prompt('반려 사유를 입력하세요 (선택):', '') || ''
        : '수락 완료';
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
                    {req.action === 'update' && before && after && (
                      <div className="mt-1.5 space-y-1 text-slate-700">
                        {after.assignee !== undefined && after.assignee !== before.assignee && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-600">담당자:</span>
                            <span className="line-through text-slate-500">{before.assignee}</span>
                            <ArrowRight className="h-3 w-3 text-indigo-700" />
                            <span className="font-bold text-indigo-700">{after.assignee}</span>
                          </div>
                        )}
                        {after.draftDate !== undefined && after.draftDate !== before.draftDate && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-600">초안일:</span>
                            <span className="line-through text-slate-500">
                              {formatDateDow(before.draftDate)}
                            </span>
                            <ArrowRight className="h-3 w-3 text-indigo-700" />
                            <span className="font-bold text-indigo-700">
                              {formatDateDow(after.draftDate)}
                            </span>
                          </div>
                        )}
                        {after.finalDate !== undefined && after.finalDate !== before.finalDate && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-600">최종/제출일:</span>
                            <span className="line-through text-slate-500">
                              {formatDateDow(before.finalDate)}
                            </span>
                            <ArrowRight className="h-3 w-3 text-indigo-700" />
                            <span className="font-bold text-indigo-700">
                              {formatDateDow(after.finalDate)}
                            </span>
                          </div>
                        )}
                        {after.title !== undefined && after.title !== before.title && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-600">업무명:</span>
                            <span className="line-through text-slate-500">{before.title}</span>
                            <ArrowRight className="h-3 w-3 text-indigo-700" />
                            <span className="font-bold text-indigo-700">{after.title}</span>
                          </div>
                        )}
                      </div>
                    )}
                    {req.action === 'create' && after && (
                      <div className="mt-1 text-slate-600">
                        담당자: {after.assignee || '미배정'} · 초안: {formatDateDow(after.draftDate)} · 최종:{' '}
                        {formatDateDow(after.finalDate)}
                      </div>
                    )}
                    <div className="mt-2 border-t border-slate-200 pt-1.5 text-slate-700">
                      <span className="font-semibold text-slate-600">사유:</span> {req.reason}
                    </div>
                    {req.reviewNote && (
                      <div className="mt-1 text-xs text-slate-600">
                        회장단 메모: {req.reviewNote}
                      </div>
                    )}
                  </div>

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
                        disabled={busyId === req.id}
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
