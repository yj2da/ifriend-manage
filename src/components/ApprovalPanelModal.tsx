import React, { useState } from 'react';
import { X, CheckCircle2, XCircle, Clock, ArrowRight } from 'lucide-react';
import { DEPT_META, type ChangeRequest } from '../../shared/types';
import { formatShortDate } from '../../shared/recommender';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-6 py-4">
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              {isPresident ? '부장단 수정 요청 승인함' : '수정 요청 진행 현황'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {isPresident
                ? '수락 시 해당 부서 달력·업무 리스트 및 전원 피드백 달력에 즉시 반영됩니다.'
                : '제출한 수정 요청은 회장단 수락 후 반영됩니다.'}
            </p>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-6 py-2.5 text-xs">
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`rounded-lg px-3 py-1.5 font-bold ${
              filter === 'pending' ? 'bg-amber-500 text-white' : 'bg-white text-slate-600'
            }`}
          >
            대기중 ({requests.filter((r) => r.status === 'pending').length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`rounded-lg px-3 py-1.5 font-bold ${
              filter === 'all' ? 'bg-slate-800 text-white' : 'bg-white text-slate-600'
            }`}
          >
            전체 내역 ({requests.length})
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {visible.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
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
                        className={`rounded px-2 py-0.5 text-[11px] font-bold ${deptMeta.badgeBg} ${deptMeta.badgeText}`}
                      >
                        {deptMeta.name}
                      </span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                        {req.action === 'create'
                          ? '신규 추가'
                          : req.action === 'update'
                          ? '내용/일정 수정'
                          : '삭제 요청'}
                      </span>
                      <span className="text-xs font-semibold text-slate-600">
                        요청자: {req.requestedByLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-bold">
                      {req.status === 'pending' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                          <Clock className="h-3.5 w-3.5" /> 승인 대기
                        </span>
                      )}
                      {req.status === 'approved' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                          <CheckCircle2 className="h-3.5 w-3.5" /> 수락 반영됨
                        </span>
                      )}
                      {req.status === 'rejected' && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-rose-800">
                          <XCircle className="h-3.5 w-3.5" /> 반려됨
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Diff Summary */}
                  <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs">
                    <div className="font-bold text-slate-900">
                      {before?.eventName || after?.eventName} — {before?.title || after?.title}
                    </div>
                    {req.action === 'update' && before && after && (
                      <div className="mt-1.5 space-y-1 text-slate-700">
                        {after.assignee !== undefined && after.assignee !== before.assignee && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-500">담당자:</span>
                            <span className="line-through text-slate-400">{before.assignee}</span>
                            <ArrowRight className="h-3 w-3 text-blue-500" />
                            <span className="font-bold text-blue-700">{after.assignee}</span>
                          </div>
                        )}
                        {after.draftDate !== undefined && after.draftDate !== before.draftDate && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-500">초안일:</span>
                            <span className="line-through text-slate-400">
                              {formatShortDate(before.draftDate)}
                            </span>
                            <ArrowRight className="h-3 w-3 text-blue-500" />
                            <span className="font-bold text-blue-700">
                              {formatShortDate(after.draftDate)}
                            </span>
                          </div>
                        )}
                        {after.finalDate !== undefined && after.finalDate !== before.finalDate && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-500">최종/제출일:</span>
                            <span className="line-through text-slate-400">
                              {formatShortDate(before.finalDate)}
                            </span>
                            <ArrowRight className="h-3 w-3 text-blue-500" />
                            <span className="font-bold text-blue-700">
                              {formatShortDate(after.finalDate)}
                            </span>
                          </div>
                        )}
                        {after.title !== undefined && after.title !== before.title && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-500">업무명:</span>
                            <span className="line-through text-slate-400">{before.title}</span>
                            <ArrowRight className="h-3 w-3 text-blue-500" />
                            <span className="font-bold text-blue-700">{after.title}</span>
                          </div>
                        )}
                      </div>
                    )}
                    {req.action === 'create' && after && (
                      <div className="mt-1 text-slate-600">
                        담당자: {after.assignee || '미배정'} · 초안: {formatShortDate(after.draftDate)} · 최종:{' '}
                        {formatShortDate(after.finalDate)}
                      </div>
                    )}
                    <div className="mt-2 border-t border-slate-200 pt-1.5 text-slate-700">
                      <span className="font-semibold text-slate-500">사유:</span> {req.reason}
                    </div>
                    {req.reviewNote && (
                      <div className="mt-1 text-[11px] text-slate-500">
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
                        className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                      >
                        반려
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleDecision(req.id, 'approved')}
                        className="rounded-lg bg-emerald-600 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        수락 및 달력 반영
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
