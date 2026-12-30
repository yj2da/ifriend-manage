import React, { useEffect, useState } from 'react';
import { Save, Send, Trash2 } from 'lucide-react';
import {
  ALL_WORK_DEPTS,
  DEPT_META,
  WORK_DEPTS,
  type FeedbackType,
  type Member,
  type TaskItem,
  type WorkDeptId,
} from '../../shared/types';
import { BTN, INPUT_CLASS, LABEL_CLASS, Modal } from './ui';

interface TaskEditorModalProps {
  open: boolean;
  mode: 'direct_create' | 'direct_edit' | 'request_create' | 'request_edit';
  termId: string;
  defaultDepartment: WorkDeptId;
  defaultDate?: string;
  initialTask?: TaskItem | null;
  members: Member[];
  onClose: () => void;
  onDirectSave?: (payload: Omit<TaskItem, 'id'>, existingId?: string) => Promise<void>;
  /** 삭제를 취소하면 false를 돌려줍니다. */
  onDirectDelete?: (task: TaskItem) => Promise<boolean>;
  onRequestSubmit?: (
    action: 'create' | 'update' | 'delete',
    proposedData: Partial<TaskItem> | undefined,
    reason: string,
    targetTask?: TaskItem
  ) => Promise<void>;
}

export const TaskEditorModal: React.FC<TaskEditorModalProps> = ({
  open,
  mode,
  termId,
  defaultDepartment,
  defaultDate,
  initialTask,
  members,
  onClose,
  onDirectSave,
  onDirectDelete,
  onRequestSubmit,
}) => {
  const isRequestMode = mode === 'request_create' || mode === 'request_edit';
  const isEditMode = mode === 'direct_edit' || mode === 'request_edit';

  const [department, setDepartment] = useState<WorkDeptId>(defaultDepartment);
  const [eventName, setEventName] = useState('');
  const [shortEventTag, setShortEventTag] = useState('');
  const [title, setTitle] = useState('');
  const [assignee, setAssignee] = useState('미배정');
  const [customAssignee, setCustomAssignee] = useState('');
  const [draftDate, setDraftDate] = useState('');
  const [draftTime, setDraftTime] = useState('18:00');
  const [feedbackType, setFeedbackType] = useState<FeedbackType>('none');
  const [feedbackTime, setFeedbackTime] = useState('23:59');
  const [finalDate, setFinalDate] = useState('');
  const [finalTime, setFinalTime] = useState('23:59');
  const [uploadDate, setUploadDate] = useState('');
  const [uploadNote, setUploadNote] = useState('');
  const [memo, setMemo] = useState('');
  const [presidentOnly, setPresidentOnly] = useState(false);
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initialTask && isEditMode) {
      setDepartment(initialTask.department);
      setEventName(initialTask.eventName);
      setShortEventTag(initialTask.shortEventTag || '');
      setTitle(initialTask.title);
      setAssignee(initialTask.assignee || '미배정');
      setCustomAssignee('');
      setDraftDate(initialTask.draftDate || '');
      setDraftTime(initialTask.draftTime || '18:00');
      setFeedbackType(initialTask.feedbackType || 'none');
      setFeedbackTime(initialTask.feedbackTime || '23:59');
      setFinalDate(initialTask.finalDate || '');
      setFinalTime(initialTask.finalTime || '23:59');
      setUploadDate(initialTask.uploadDate || '');
      setUploadNote(initialTask.uploadNote || '');
      setMemo(initialTask.memo || '');
      setPresidentOnly(Boolean(initialTask.presidentOnly));
      setReason('');
    } else {
      setDepartment(defaultDepartment);
      setEventName('');
      setShortEventTag('');
      setTitle('');
      setAssignee('미배정');
      setCustomAssignee('');
      setDraftDate('');
      setDraftTime('18:00');
      setFeedbackType('none');
      setFeedbackTime('23:59');
      setFinalDate(defaultDate || '');
      setFinalTime('23:59');
      setUploadDate('');
      setUploadNote('');
      setMemo('');
      setPresidentOnly(false);
      setReason('');
    }
  }, [open, initialTask, isEditMode, defaultDepartment, defaultDate]);

  if (!open) return null;

  const deptMembers = members.filter((m) => m.department === department);
  const resolvedAssignee =
    assignee === '__custom__' ? customAssignee.trim() || '미배정' : assignee;
  const deptMeta = DEPT_META[department];

  const buildPayload = (): Omit<TaskItem, 'id'> => ({
    termId,
    majorEventId: initialTask?.majorEventId,
    department,
    eventName: eventName.trim() || '기타 업무',
    shortEventTag: shortEventTag.trim() || undefined,
    title: title.trim() || '새 업무',
    assignee: resolvedAssignee,
    draftDate: draftDate || undefined,
    draftTime: draftDate ? draftTime || '18:00' : undefined,
    feedbackType,
    feedbackTime: feedbackType !== 'none' ? feedbackTime || '23:59' : undefined,
    finalDate: finalDate || undefined,
    finalTime: finalDate ? finalTime || '23:59' : undefined,
    uploadDate: uploadDate || undefined,
    uploadNote: uploadNote.trim() || undefined,
    memo: memo.trim() || undefined,
    completed: false,
    presidentOnly: isRequestMode
      ? false
      : department === 'president'
      ? true
      : presidentOnly,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = buildPayload();
      if (isRequestMode && onRequestSubmit) {
        await onRequestSubmit(
          isEditMode ? 'update' : 'create',
          payload,
          reason,
          initialTask || undefined
        );
      } else if (onDirectSave) {
        await onDirectSave(payload, initialTask?.id);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialTask) return;
    if (isRequestMode) {
      if (!reason.trim()) {
        alert('삭제가 필요한 이유를 아래 요청 사유에 적어 주세요.');
        document.getElementById('request-reason')?.focus();
        return;
      }
      if (!window.confirm(`"${initialTask.title}" 업무를 삭제해 달라고 요청할까요?`)) return;
    }
    setSaving(true);
    try {
      if (isRequestMode && onRequestSubmit) {
        await onRequestSubmit('delete', undefined, reason, initialTask);
      } else if (onDirectDelete) {
        // 삭제를 취소하면 고치던 내용을 그대로 둡니다.
        if (!(await onDirectDelete(initialTask))) return;
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={
        <>
          {mode === 'direct_create' && '새 업무 추가'}
          {mode === 'direct_edit' && '업무 수정'}
          {mode === 'request_create' && `${deptMeta.name} 업무 추가 요청`}
          {mode === 'request_edit' && `${deptMeta.name} 업무 수정 요청`}
        </>
      }
      description={
        isRequestMode
          ? '회장단이 수락하면 달력과 업무 리스트에 반영됩니다.'
          : '저장하면 바로 반영됩니다.'
      }
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          {isEditMode && initialTask && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              className={`${BTN.danger} mr-auto`}
            >
              <Trash2 className="h-4 w-4" />
              {isRequestMode ? '삭제 요청' : '삭제'}
            </button>
          )}
          <button type="button" onClick={onClose} className={BTN.secondary}>
            취소
          </button>
          <button type="submit" disabled={saving} className={BTN.primary}>
            {isRequestMode ? <Send className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {saving ? '처리 중...' : isRequestMode ? '요청 보내기' : '저장'}
          </button>
        </>
      }
    >
            {/* Section 1: 기본 정보 */}
            <section className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={LABEL_CLASS}>담당 부서</label>
                  <select
                    value={department}
                    disabled={isRequestMode}
                    onChange={(e) => {
                      const next = e.target.value as WorkDeptId;
                      setDepartment(next);
                      if (next === 'president') {
                        setPresidentOnly(true);
                      }
                    }}
                    className={INPUT_CLASS}
                  >
                    {(isRequestMode ? WORK_DEPTS : ALL_WORK_DEPTS).map((d) => (
                      <option key={d} value={d}>
                        {DEPT_META[d].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={LABEL_CLASS}>담당자</label>
                  <select
                    value={
                      assignee === '미배정' ||
                      assignee === '전원' ||
                      deptMembers.some((m) => m.name === assignee)
                        ? assignee
                        : '__custom__'
                    }
                    onChange={(e) => {
                      const v = e.target.value;
                      if (v === '__custom__') {
                        setCustomAssignee(assignee === '미배정' ? '' : assignee);
                        setAssignee('__custom__');
                      } else {
                        setAssignee(v);
                      }
                    }}
                    className={INPUT_CLASS}
                  >
                    <option value="미배정">미배정</option>
                    <option value="전원">전원</option>
                    {deptMembers.map((m) => (
                      <option key={m.id} value={m.name}>
                        {m.name} {m.roleLabel ? `(${m.roleLabel})` : ''}
                      </option>
                    ))}
                    <option value="__custom__">직접 입력...</option>
                  </select>
                  {(assignee === '__custom__' ||
                    (assignee !== '미배정' &&
                      assignee !== '전원' &&
                      !deptMembers.some((m) => m.name === assignee))) && (
                    <input
                      type="text"
                      value={assignee === '__custom__' ? customAssignee : assignee}
                      onChange={(e) => {
                        setAssignee('__custom__');
                        setCustomAssignee(e.target.value);
                      }}
                      placeholder="담당자 이름 입력 (예: 승민, 진우)"
                      className={`${INPUT_CLASS} mt-2`}
                    />
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className={LABEL_CLASS}>행사명 *</label>
                  <input
                    type="text"
                    required
                    value={eventName}
                    onChange={(e) => setEventName(e.target.value)}
                    placeholder="예: 11월 정규행사 (대강당)"
                    className={INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className={LABEL_CLASS}>달력 약어</label>
                  <input
                    type="text"
                    value={shortEventTag}
                    onChange={(e) => setShortEventTag(e.target.value)}
                    placeholder="예: 11정"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className={LABEL_CLASS}>업무명 *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 기획안, PPT, 현수막, 카드뉴스"
                  className={INPUT_CLASS}
                />
              </div>
            </section>

            {/* Section 2: 1차 초안 & 피드백 */}
            <section className="space-y-4 border-t border-slate-200 pt-5">
              <h3 className="text-base font-bold text-slate-900">
                초안과 전원 피드백
                <span className="ml-2 text-sm font-normal text-slate-600">초안이 있을 때만 입력</span>
              </h3>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className={LABEL_CLASS}>초안 제출일</label>
                  <input
                    type="date"
                    value={draftDate}
                    onChange={(e) => setDraftDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="min-w-0">
                  <label className={LABEL_CLASS}>초안 마감 시간</label>
                  <input
                    type="text"
                    value={draftTime}
                    onChange={(e) => setDraftTime(e.target.value)}
                    placeholder="18:00"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div className="min-w-0">
                  <label className={LABEL_CLASS}>전원 피드백 유형</label>
                  <select
                    value={feedbackType}
                    onChange={(e) => setFeedbackType(e.target.value as FeedbackType)}
                    className={INPUT_CLASS}
                  >
                    <option value="none">피드백 없음</option>
                    <option value="all">[전체] 필수 피드백</option>
                    <option value="optional">[선택] 자율 피드백</option>
                  </select>
                </div>
                <div className="min-w-0">
                  <label className={LABEL_CLASS}>피드백 마감 시간</label>
                  <input
                    type="text"
                    value={feedbackTime}
                    disabled={feedbackType === 'none'}
                    onChange={(e) => setFeedbackTime(e.target.value)}
                    placeholder="23:59"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>
              </div>
            </section>

            {/* Section 3: 최종 제출 & 업로드 */}
            <section className="space-y-4 border-t border-slate-200 pt-5">
              <h3 className="text-base font-bold text-slate-900">최종 제출과 업로드</h3>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className={LABEL_CLASS}>최종 / 단일 제출일</label>
                  <input
                    type="date"
                    value={finalDate}
                    onChange={(e) => setFinalDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="min-w-0">
                  <label className={LABEL_CLASS}>제출 마감 시간</label>
                  <input
                    type="text"
                    value={finalTime}
                    onChange={(e) => setFinalTime(e.target.value)}
                    placeholder="23:59"
                    className={`${INPUT_CLASS} tabular-nums`}
                  />
                </div>
                <div className="min-w-0">
                  <label className={LABEL_CLASS}>업로드 예정일 (선택)</label>
                  <input
                    type="date"
                    value={uploadDate}
                    onChange={(e) => setUploadDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
                <div className="min-w-0">
                  <label className={LABEL_CLASS}>업로드 채널</label>
                  <input
                    type="text"
                    value={uploadNote}
                    onChange={(e) => setUploadNote(e.target.value)}
                    placeholder="예: 인스타, 참가자, 유학생방"
                    className={INPUT_CLASS}
                  />
                </div>
              </div>
            </section>

            {/* Section 4: 비고 / 메모 */}
            <div className="space-y-4 border-t border-slate-200 pt-5">
              <div>
                <label className={LABEL_CLASS}>비고 / 메모</label>
                <input
                  type="text"
                  value={memo}
                  onChange={(e) => setMemo(e.target.value)}
                  placeholder="예: 조장 단톡방 공지 (~6일 자정 마감)"
                  className={INPUT_CLASS}
                />
              </div>

              {!isRequestMode && (
                <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={department === 'president' ? true : presidentOnly}
                    disabled={department === 'president'}
                    onChange={(e) => setPresidentOnly(e.target.checked)}
                    className="h-4 w-4 accent-indigo-400"
                  />
                  <span>
                    {department === 'president'
                      ? '회장단 부서 업무는 자동으로 회장단에게만 표시됩니다'
                      : '회장단만 보기 (부장단·부원 화면에서는 숨김)'}
                  </span>
                </label>
              )}
            </div>

            {/* Request Reason (Dept Head only) */}
            {isRequestMode && (
              <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4">
                <label className="mb-1.5 block text-sm font-bold text-amber-950">
                  회장단에게 전달할 요청 사유 *
                </label>
                <textarea
                  id="request-reason"
                  required
                  rows={2}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="예: 부원 시험 일정으로 담당자 변경 및 마감 하루 연장 요청드립니다."
                  className="w-full rounded-xl border border-amber-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
                />
              </div>
            )}
    </Modal>
  );
};
