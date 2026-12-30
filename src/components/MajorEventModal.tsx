import React, { useEffect, useMemo, useState } from 'react';
import { CheckSquare, Square, CalendarPlus, Trash2 } from 'lucide-react';
import {
  DEPT_META,
  type MajorEvent,
  type MajorEventType,
  type Member,
  type RecommendationRule,
  type TaskItem,
} from '../../shared/types';
import { generateRecommendedTasks } from '../../shared/recommender';
import { BTN, INPUT_CLASS, LABEL_CLASS, Modal } from './ui';

interface MajorEventModalProps {
  /** 있으면 이 일정을 고치고, 없으면 새로 등록합니다. */
  editing?: MajorEvent;
  /** 수정할 일정에 연결된 업무 수 */
  linkedTaskCount: number;
  termId: string;
  defaultYear: number;
  defaultMonth: number;
  rules: RecommendationRule[];
  members: Member[];
  onClose: () => void;
  onSubmit: (
    event: Omit<MajorEvent, 'id'>,
    recommendedTasks: Omit<TaskItem, 'id'>[]
  ) => Promise<void>;
  onUpdate: (event: Omit<MajorEvent, 'id' | 'termId'>, moveTasks: boolean) => Promise<void>;
  /** 삭제를 취소하면 false를 돌려줍니다. */
  onDelete: (event: MajorEvent) => Promise<boolean>;
}

const EVENT_TYPE_OPTIONS: { value: MajorEventType; label: string; desc: string }[] = [
  { value: 'regular_event', label: '월별 정규행사', desc: '기획·홍보·행정·관번 연쇄 업무 자동 추천' },
  { value: 'small_group', label: '월별 소모임', desc: '홍보·관번 소모임 연쇄 업무 자동 추천' },
  { value: 'meeting', label: '정규 회의', desc: '전원/부서 달력에 표시' },
  { value: 'exam', label: '시험 기간', desc: '중간/기말고사 기간을 달력에 표시' },
  { value: 'special', label: '기타 주요 일정', desc: 'OT, 종강, 특강 등 주요 일정 표시' },
];

export const MajorEventModal: React.FC<MajorEventModalProps> = ({
  editing,
  linkedTaskCount,
  termId,
  defaultYear,
  defaultMonth,
  rules,
  members,
  onClose,
  onSubmit,
  onUpdate,
  onDelete,
}) => {
  const defaultDate = `${defaultYear}-${String(defaultMonth).padStart(2, '0')}-15`;
  const [type, setType] = useState<MajorEventType>(editing?.type || 'regular_event');
  const [title, setTitle] = useState(editing?.title || `${defaultMonth}월 정규행사`);
  const [shortTag, setShortTag] = useState(editing ? editing.shortTag || '' : `${defaultMonth}정`);
  const [date, setDate] = useState(editing?.date || defaultDate);
  const [endDate, setEndDate] = useState(
    editing ? editing.endDate || editing.date : `${defaultYear}-${String(defaultMonth).padStart(2, '0')}-25`
  );
  const [location, setLocation] = useState(editing ? editing.location || '' : '대강당');
  const [showOnAllDepts, setShowOnAllDepts] = useState(editing ? Boolean(editing.showOnAllDepts) : true);
  const [presidentOnly, setPresidentOnly] = useState(Boolean(editing?.presidentOnly));
  const [moveTasks, setMoveTasks] = useState(true);
  const [saving, setSaving] = useState(false);

  const [previewTasks, setPreviewTasks] = useState<
    (Omit<TaskItem, 'id'> & { _included: boolean })[]
  >([]);

  useEffect(() => {
    if (editing) return;
    const d = `${defaultYear}-${String(defaultMonth).padStart(2, '0')}-15`;
    setDate(d);
    setEndDate(`${defaultYear}-${String(defaultMonth).padStart(2, '0')}-25`);
    if (type === 'regular_event') {
      setTitle(`${defaultMonth}월 정규행사`);
      setShortTag(`${defaultMonth}정`);
    } else if (type === 'small_group') {
      setTitle(`${defaultMonth}월 소모임`);
      setShortTag(`${defaultMonth}소`);
    } else if (type === 'meeting') {
      setTitle('정규 회의');
      setShortTag('');
    } else if (type === 'exam') {
      setTitle(defaultMonth <= 5 || defaultMonth === 10 ? '중간고사' : '기말고사');
      setShortTag('');
    } else {
      setTitle('');
      setShortTag('');
    }
  }, [editing, type, defaultYear, defaultMonth]);

  // 원래 있던 종료일·장소는 일정 종류와 상관없이 지워지지 않게 합니다.
  const hasEndDate = type === 'small_group' || type === 'exam' || Boolean(editing?.endDate);
  const hasLocation = type === 'regular_event' || type === 'special' || Boolean(editing?.location);

  const draftEvent: MajorEvent = useMemo(
    () => ({
      id: 'preview',
      termId,
      type,
      title: title || `${defaultMonth}월 행사`,
      shortTag: shortTag || undefined,
      date,
      endDate: hasEndDate ? endDate : undefined,
      location: (hasLocation && location.trim()) || undefined,
      notes: editing?.notes,
      showOnAllDepts,
      presidentOnly,
    }),
    [termId, type, title, shortTag, date, endDate, hasEndDate, location, hasLocation, showOnAllDepts, presidentOnly, defaultMonth, editing]
  );

  useEffect(() => {
    if (editing) return;
    const generated = generateRecommendedTasks(draftEvent, rules);
    setPreviewTasks(generated.map((t) => ({ ...t, _included: true })));
  }, [editing, draftEvent, rules]);

  const updatePreviewTask = (idx: number, patch: Partial<Omit<TaskItem, 'id'> & { _included: boolean }>) => {
    setPreviewTasks((prev) => prev.map((t, i) => (i === idx ? { ...t, ...patch } : t)));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !date) return;
    setSaving(true);
    try {
      const selectedTasks = previewTasks
        .filter((t) => t._included)
        .map(({ _included, ...rest }) => rest);
      const { id: _id, ...eventPayload } = draftEvent;
      if (editing) {
        const { termId: _termId, ...changes } = eventPayload;
        await onUpdate(changes, askMoveTasks && moveTasks);
      } else {
        await onSubmit(eventPayload, selectedTasks);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!editing) return;
    setSaving(true);
    try {
      if (await onDelete(editing)) onClose();
    } finally {
      setSaving(false);
    }
  };

  const datesChanged =
    Boolean(editing) && (date !== editing?.date || draftEvent.endDate !== editing?.endDate);
  const askMoveTasks = datesChanged && linkedTaskCount > 0;
  const isRecommenderType = type === 'regular_event' || type === 'small_group';

  return (
    <Modal
      title={editing ? '주요 일정 수정' : '주요 일정 등록'}
      description={editing ? undefined : '날짜를 정하면 필요한 부서 업무를 자동으로 추천합니다.'}
      size={editing ? 'lg' : 'xl'}
      onClose={onClose}
      onSubmit={handleSave}
      footer={
        <>
          {editing && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              className={`${BTN.danger} mr-auto`}
            >
              <Trash2 className="h-4 w-4" /> 삭제
            </button>
          )}
          <button type="button" onClick={onClose} className={BTN.secondary}>
            취소
          </button>
          <button type="submit" disabled={saving} className={BTN.primary}>
            <CalendarPlus className="h-4 w-4" />
            {saving ? '저장 중...' : editing ? '수정 저장' : '달력에 적용'}
          </button>
        </>
      }
    >
            {/* Step 1: Event Type */}
            <div>
              <label className="mb-2 block text-base font-bold text-slate-900">1. 일정 종류</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {EVENT_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setType(opt.value)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      type === opt.value
                        ? 'border-indigo-400 bg-indigo-50 ring-2 ring-indigo-300'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-sm font-bold text-slate-900">{opt.label}</div>
                    <div className="mt-0.5 break-keep text-xs leading-snug text-slate-600">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Event Info */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <h3 className="text-base font-bold text-slate-900 sm:col-span-4">2. 일정 정보</h3>
              <div className="sm:col-span-2">
                <label className={LABEL_CLASS}>행사/일정명</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 5월 정규행사"
                  className={INPUT_CLASS}
                />
              </div>

              {isRecommenderType && (
                <div>
                  <label className={LABEL_CLASS}>약어 태그</label>
                  <input
                    type="text"
                    value={shortTag}
                    onChange={(e) => setShortTag(e.target.value)}
                    placeholder="예: 5정, 5소"
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              <div>
                <label className={LABEL_CLASS}>
                  {hasEndDate ? '시작 날짜' : '진행 날짜'}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={INPUT_CLASS}
                />
              </div>

              {hasEndDate && (
                <div>
                  <label className={LABEL_CLASS}>마감/종료 날짜</label>
                  <input
                    type="date"
                    required
                    min={date}
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              {hasLocation && (
                <div>
                  <label className={LABEL_CLASS}>장소 (선택)</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="예: 대강당"
                    className={INPUT_CLASS}
                  />
                </div>
              )}

              <div className="flex flex-wrap items-end gap-4 pb-1 sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={showOnAllDepts}
                    onChange={(e) => setShowOnAllDepts(e.target.checked)}
                    className="h-4 w-4 accent-indigo-400"
                  />
                  전원 및 모든 부서 달력에 함께 표시
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
                  <input
                    type="checkbox"
                    checked={presidentOnly}
                    onChange={(e) => setPresidentOnly(e.target.checked)}
                    className="h-4 w-4 accent-indigo-400"
                  />
                  회장단만 보기 (비공개)
                </label>
              </div>
            </div>

            {askMoveTasks && (
              <label className="flex cursor-pointer items-start gap-2.5 rounded-xl bg-indigo-50 px-4 py-3 text-sm text-slate-900">
                <input
                  type="checkbox"
                  checked={moveTasks}
                  onChange={(e) => setMoveTasks(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-indigo-400"
                />
                <span className="break-keep">
                  <strong className="block">연결된 업무 {linkedTaskCount}건의 날짜도 함께 옮기기</strong>
                  일정이 옮겨진 일수만큼 초안·제출·업로드 날짜를 옮깁니다. 끄면 업무 날짜는 그대로 둡니다.
                </span>
              </label>
            )}

            {/* Step 3: Auto-Recommended Tasks Preview */}
            {!editing && isRecommenderType && (
              <div>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <h3 className="text-base font-bold text-slate-900">
                    3. 추천 업무 {previewTasks.filter((t) => t._included).length}건 선택됨
                  </h3>
                  <span className="text-sm text-slate-600">
                    담당자와 날짜를 여기서 바로 바꿀 수 있습니다. 전월 날짜는 전월 달력에 표시됩니다.
                  </span>
                </div>

                {/* Mobile Card List (No vertical text wrap on phones!) */}
                <div className="space-y-2 sm:hidden">
                  {previewTasks.map((t, idx) => {
                    const deptMeta = DEPT_META[t.department];
                    const deptMembers = members.filter((m) => m.department === t.department);
                    return (
                      <div
                        key={`m-${t.department}-${t.title}-${idx}`}
                        className={`rounded-xl border p-3 text-xs ${
                          t._included ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50 opacity-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => updatePreviewTask(idx, { _included: !t._included })}
                            className="flex min-w-0 flex-1 items-center gap-2 text-left"
                          >
                            {t._included ? (
                              <CheckSquare className="h-4 w-4 shrink-0 text-indigo-700" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-slate-500" />
                            )}
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-xs font-bold ${deptMeta.badgeBg} ${deptMeta.badgeText}`}
                            >
                              {deptMeta.shortName}
                            </span>
                            <span className="truncate font-bold text-slate-900">{t.title}</span>
                          </button>
                          <select
                            value={t.assignee}
                            onChange={(e) => updatePreviewTask(idx, { assignee: e.target.value })}
                            className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs"
                          >
                            <option value="미배정">미배정</option>
                            <option value="전원">전원</option>
                            {deptMembers.map((m) => (
                              <option key={m.id} value={m.name}>
                                {m.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="mt-2 space-y-1.5 border-t border-slate-100 pt-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="shrink-0 text-xs font-semibold text-slate-500">초안일</span>
                            <input
                              type="date"
                              value={t.draftDate || ''}
                              onChange={(e) =>
                                updatePreviewTask(idx, { draftDate: e.target.value || undefined })
                              }
                              className="w-40 min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1 text-xs"
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="shrink-0 text-xs font-semibold text-slate-500">최종/제출일</span>
                            <input
                              type="date"
                              value={t.finalDate || ''}
                              onChange={(e) =>
                                updatePreviewTask(idx, { finalDate: e.target.value || undefined })
                              }
                              className="w-40 min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1 text-xs"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-x-auto rounded-xl border border-slate-200 sm:block">
                  <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                    <thead className="bg-slate-100 text-slate-700">
                      <tr>
                        <th className="px-2 py-2 text-center">포함</th>
                        <th className="px-2 py-2">부서</th>
                        <th className="px-2 py-2">업무명</th>
                        <th className="px-2 py-2">담당자</th>
                        <th className="px-2 py-2">초안일</th>
                        <th className="px-2 py-2">최종/제출일</th>
                        <th className="px-2 py-2">피드백</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {previewTasks.map((t, idx) => {
                        const deptMeta = DEPT_META[t.department];
                        const deptMembers = members.filter((m) => m.department === t.department);
                        return (
                          <tr
                            key={`${t.department}-${t.title}-${idx}`}
                            className={t._included ? '' : 'bg-slate-50 opacity-50'}
                          >
                            <td className="px-2 py-1.5 text-center">
                              <button
                                type="button"
                                onClick={() => updatePreviewTask(idx, { _included: !t._included })}
                                className="text-indigo-700"
                              >
                                {t._included ? (
                                  <CheckSquare className="h-4 w-4" />
                                ) : (
                                  <Square className="h-4 w-4 text-slate-500" />
                                )}
                              </button>
                            </td>
                            <td className="px-2 py-1.5">
                              <span
                                className={`inline-block rounded px-1.5 py-0.5 text-xs font-bold ${deptMeta.badgeBg} ${deptMeta.badgeText}`}
                              >
                                {deptMeta.shortName}
                              </span>
                            </td>
                            <td className="px-2 py-1.5 font-semibold text-slate-800">{t.title}</td>
                            <td className="px-2 py-1.5">
                              <select
                                value={t.assignee}
                                onChange={(e) => updatePreviewTask(idx, { assignee: e.target.value })}
                                className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm"
                              >
                                <option value="미배정">미배정</option>
                                <option value="전원">전원</option>
                                {deptMembers.map((m) => (
                                  <option key={m.id} value={m.name}>
                                    {m.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                            <td className="px-2 py-1.5">
                              <input
                                type="date"
                                value={t.draftDate || ''}
                                onChange={(e) =>
                                  updatePreviewTask(idx, { draftDate: e.target.value || undefined })
                                }
                                className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm"
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <input
                                type="date"
                                value={t.finalDate || ''}
                                onChange={(e) =>
                                  updatePreviewTask(idx, { finalDate: e.target.value || undefined })
                                }
                                className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm"
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <span
                                className={`rounded px-1.5 py-0.5 text-xs font-bold ${
                                  t.feedbackType === 'all'
                                    ? 'bg-amber-100 text-amber-900'
                                    : t.feedbackType === 'optional'
                                    ? 'bg-slate-100 text-slate-700'
                                    : 'text-slate-500'
                                }`}
                              >
                                {t.feedbackType === 'all'
                                  ? '전체'
                                  : t.feedbackType === 'optional'
                                  ? '선택'
                                  : '-'}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
    </Modal>
  );
};
