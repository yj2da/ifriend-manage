import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles, X, CheckSquare, Square, CalendarPlus } from 'lucide-react';
import {
  DEPT_META,
  type MajorEvent,
  type MajorEventType,
  type Member,
  type RecommendationRule,
  type TaskItem,
} from '../../shared/types';
import { generateRecommendedTasks } from '../../shared/recommender';

interface MajorEventModalProps {
  open: boolean;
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
}

const EVENT_TYPE_OPTIONS: { value: MajorEventType; label: string; desc: string }[] = [
  { value: 'regular_event', label: '월별 정규행사', desc: '기획·홍보·행정·관번 연쇄 업무 자동 추천' },
  { value: 'small_group', label: '월별 소모임', desc: '홍보·관번 소모임 연쇄 업무 자동 추천' },
  { value: 'meeting', label: '정규 회의', desc: '전원/부서 달력에 보라색으로 표시' },
  { value: 'exam', label: '시험 기간', desc: '중간/기말고사 기간을 빨간색으로 표시' },
  { value: 'special', label: '기타 주요 일정', desc: 'OT, 종강, 특강 등 주요 일정 표시' },
];

export const MajorEventModal: React.FC<MajorEventModalProps> = ({
  open,
  termId,
  defaultYear,
  defaultMonth,
  rules,
  members,
  onClose,
  onSubmit,
}) => {
  const defaultDate = `${defaultYear}-${String(defaultMonth).padStart(2, '0')}-15`;
  const [type, setType] = useState<MajorEventType>('regular_event');
  const [title, setTitle] = useState(`${defaultMonth}월 정규행사`);
  const [shortTag, setShortTag] = useState(`${defaultMonth}정`);
  const [date, setDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(`${defaultYear}-${String(defaultMonth).padStart(2, '0')}-25`);
  const [location, setLocation] = useState('대강당');
  const [showOnAllDepts, setShowOnAllDepts] = useState(true);
  const [presidentOnly, setPresidentOnly] = useState(false);
  const [saving, setSaving] = useState(false);

  const [previewTasks, setPreviewTasks] = useState<
    (Omit<TaskItem, 'id'> & { _included: boolean })[]
  >([]);

  useEffect(() => {
    if (!open) return;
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
  }, [open, type, defaultYear, defaultMonth]);

  const draftEvent: MajorEvent = useMemo(
    () => ({
      id: 'preview',
      termId,
      type,
      title: title || `${defaultMonth}월 행사`,
      shortTag: shortTag || undefined,
      date,
      endDate: type === 'small_group' || type === 'exam' ? endDate : undefined,
      location: type === 'regular_event' || type === 'special' ? location : undefined,
      showOnAllDepts,
      presidentOnly,
    }),
    [termId, type, title, shortTag, date, endDate, location, showOnAllDepts, presidentOnly, defaultMonth]
  );

  useEffect(() => {
    if (!open) return;
    const generated = generateRecommendedTasks(draftEvent, rules);
    setPreviewTasks(generated.map((t) => ({ ...t, _included: true })));
  }, [open, draftEvent, rules]);

  if (!open) return null;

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
      const { id: _ignore, ...eventPayload } = draftEvent;
      await onSubmit(eventPayload, selectedTasks);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const isRecommenderType = type === 'regular_event' || type === 'small_group';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <CalendarPlus className="h-5 w-5 text-slate-700" />
            <h2 className="text-base font-bold tracking-tight text-slate-900">주요 일정 픽스 & 연쇄 업무 자동 추천</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-5 overflow-y-auto p-6">
            {/* Step 1: Event Type */}
            <div>
              <label className="mb-2 block text-xs font-bold text-slate-600">1. 일정 종류 선택</label>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {EVENT_TYPE_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setType(opt.value)}
                    className={`rounded-xl border p-2.5 text-left transition ${
                      type === opt.value
                        ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-200'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                    <div className="mt-0.5 text-[10px] leading-tight text-slate-500">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Step 2: Event Info */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-700">행사/일정명</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="예: 5월 정규행사"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {isRecommenderType && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">약어 태그</label>
                  <input
                    type="text"
                    value={shortTag}
                    onChange={(e) => setShortTag(e.target.value)}
                    placeholder="예: 5정, 5소"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  {type === 'small_group' || type === 'exam' ? '시작 날짜' : '진행 날짜'}
                </label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              {(type === 'small_group' || type === 'exam') && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">마감/종료 날짜</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              {(type === 'regular_event' || type === 'special') && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">장소 (선택)</label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="예: 대강당"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              <div className="flex flex-wrap items-end gap-4 pb-1 sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={showOnAllDepts}
                    onChange={(e) => setShowOnAllDepts(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  전원 및 모든 부서 달력에 함께 표시
                </label>
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={presidentOnly}
                    onChange={(e) => setPresidentOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  회장단만 보기 (비공개)
                </label>
              </div>
            </div>

            {/* Step 3: Auto-Recommended Tasks Preview */}
            {isRecommenderType && (
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    자동 추천 연쇄 업무 ({previewTasks.filter((t) => t._included).length}건 선택됨)
                  </div>
                  <span className="text-[11px] text-slate-500">
                    전월로 넘어가는 날짜는 전월 달력에도 자동 반영됩니다. 여기서 바로 수정 가능합니다.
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
                              <CheckSquare className="h-4 w-4 shrink-0 text-blue-600" />
                            ) : (
                              <Square className="h-4 w-4 shrink-0 text-slate-400" />
                            )}
                            <span
                              className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${deptMeta.badgeBg} ${deptMeta.badgeText}`}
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
                            <span className="shrink-0 text-[11px] font-semibold text-slate-400">초안일</span>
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
                            <span className="shrink-0 text-[11px] font-semibold text-slate-400">최종/제출일</span>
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
                  <table className="w-full min-w-[640px] border-collapse text-left text-xs">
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
                                className="text-blue-600"
                              >
                                {t._included ? (
                                  <CheckSquare className="h-4 w-4" />
                                ) : (
                                  <Square className="h-4 w-4 text-slate-400" />
                                )}
                              </button>
                            </td>
                            <td className="px-2 py-1.5">
                              <span
                                className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${deptMeta.badgeBg} ${deptMeta.badgeText}`}
                              >
                                {deptMeta.shortName}
                              </span>
                            </td>
                            <td className="px-2 py-1.5 font-semibold text-slate-800">{t.title}</td>
                            <td className="px-2 py-1.5">
                              <select
                                value={t.assignee}
                                onChange={(e) => updatePreviewTask(idx, { assignee: e.target.value })}
                                className="rounded border border-slate-300 px-1.5 py-1 text-xs"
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
                                className="rounded border border-slate-300 px-1.5 py-0.5 text-xs"
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <input
                                type="date"
                                value={t.finalDate || ''}
                                onChange={(e) =>
                                  updatePreviewTask(idx, { finalDate: e.target.value || undefined })
                                }
                                className="rounded border border-slate-300 px-1.5 py-0.5 text-xs"
                              />
                            </td>
                            <td className="px-2 py-1.5">
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                  t.feedbackType === 'all'
                                    ? 'bg-amber-100 text-amber-900'
                                    : t.feedbackType === 'optional'
                                    ? 'bg-slate-100 text-slate-700'
                                    : 'text-slate-400'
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
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 text-xs font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-50"
            >
              <Sparkles className="h-4 w-4" />
              {saving ? '저장 중...' : '일정 픽스 & 달력에 적용'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
