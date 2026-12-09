import React, { useEffect, useState } from 'react';
import { Sparkles, X, CheckSquare, Square, CalendarCheck } from 'lucide-react';
import { DEPT_META, type MajorEvent, type TaskItem } from '../../shared/types';
import type { MonthlyRecommendationBundle } from '../../shared/semester1Presets';

interface SemesterRecommendModalProps {
  open: boolean;
  termName: string;
  year: number;
  bundle: MonthlyRecommendationBundle | null;
  onClose: () => void;
  onAdopt: (
    events: Omit<MajorEvent, 'id' | 'termId'>[],
    tasks: Omit<TaskItem, 'id' | 'termId'>[]
  ) => Promise<void>;
}

export const SemesterRecommendModal: React.FC<SemesterRecommendModalProps> = ({
  open,
  termName,
  year,
  bundle,
  onClose,
  onAdopt,
}) => {
  const [events, setEvents] = useState<
    (Omit<MajorEvent, 'id' | 'termId'> & { _checked: boolean })[]
  >([]);
  const [tasks, setTasks] = useState<
    (Omit<TaskItem, 'id' | 'termId'> & { _checked: boolean })[]
  >([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !bundle) return;
    setEvents(bundle.majorEvents.map((e) => ({ ...e, _checked: true })));
    setTasks(bundle.tasks.map((t) => ({ ...t, _checked: true })));
  }, [open, bundle]);

  if (!open || !bundle) return null;

  const selectedEventCount = events.filter((e) => e._checked).length;
  const selectedTaskCount = tasks.filter((t) => t._checked).length;

  const handleAdopt = async () => {
    setSaving(true);
    try {
      const chosenEvents = events
        .filter((e) => e._checked)
        .map(({ _checked, ...rest }) => rest);
      const chosenTasks = tasks
        .filter((t) => t._checked)
        .map(({ _checked, ...rest }) => rest);
      await onAdopt(chosenEvents, chosenTasks);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-2.5 sm:p-4 backdrop-blur-xs">
      <div className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Clean Light Header */}
        <div className="flex items-start justify-between border-b border-slate-100 bg-white px-5 py-4 sm:px-7 sm:py-5">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200/80">
                <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                26기 1학기 회의록 기반 추천
              </span>
              <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {termName} {year}년 {bundle.month}월 추천 일정 채택
              </h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">{bundle.summary}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7">
          {/* 1. Major Events */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-700">
                1. 주요 일정 ({selectedEventCount}/{events.length}건 선택)
              </h3>
              <button
                type="button"
                onClick={() => {
                  const allOn = selectedEventCount === events.length;
                  setEvents((prev) => prev.map((e) => ({ ...e, _checked: !allOn })));
                }}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {selectedEventCount === events.length ? '전체 해제' : '전체 선택'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {events.map((ev, idx) => (
                <div
                  key={`${ev.title}-${idx}`}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-xs transition ${
                    ev._checked
                      ? 'border-slate-200 bg-slate-50/70'
                      : 'border-slate-100 bg-white opacity-45'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      setEvents((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, _checked: !x._checked } : x))
                      )
                    }
                    className="flex min-w-0 flex-1 items-center gap-2 text-left"
                  >
                    {ev._checked ? (
                      <CheckSquare className="h-4 w-4 shrink-0 text-slate-900" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <span className="truncate font-semibold text-slate-900">{ev.title}</span>
                  </button>
                  <input
                    type="date"
                    value={ev.date}
                    onChange={(e) =>
                      setEvents((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, date: e.target.value } : x))
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs tabular-nums"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 2. Department Tasks */}
          <section>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-700">
                2. 부서별 추천 업무 ({selectedTaskCount}/{tasks.length}건 선택 · 담당자 미배정)
              </h3>
              <button
                type="button"
                onClick={() => {
                  const allOn = selectedTaskCount === tasks.length;
                  setTasks((prev) => prev.map((t) => ({ ...t, _checked: !allOn })));
                }}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                {selectedTaskCount === tasks.length ? '전체 해제' : '전체 선택'}
              </button>
            </div>

            {/* Mobile Card List (No cramped 7-column table on phones!) */}
            <div className="space-y-2 sm:hidden">
              {tasks.map((t, idx) => {
                const meta = DEPT_META[t.department];
                return (
                  <div
                    key={`m-${t.department}-${t.eventName}-${t.title}-${idx}`}
                    className={`rounded-xl border p-3 text-xs transition ${
                      t._checked
                        ? 'border-slate-200 bg-white'
                        : 'border-slate-100 bg-slate-50/60 opacity-45'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setTasks((prev) =>
                            prev.map((x, i) =>
                              i === idx ? { ...x, _checked: !x._checked } : x
                            )
                          )
                        }
                        className="flex min-w-0 flex-1 items-start gap-2 text-left"
                      >
                        {t._checked ? (
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-slate-900" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                            >
                              {meta.shortName}
                            </span>
                            <span className="truncate text-[11px] font-medium text-slate-500">
                              {t.eventName}
                            </span>
                          </div>
                          <div className="mt-1 break-words font-bold text-slate-900">
                            {t.title}
                          </div>
                        </div>
                      </button>
                      <span className="shrink-0 rounded bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-600">
                        미배정
                      </span>
                    </div>

                    <div className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="shrink-0 text-[11px] font-semibold text-slate-400">초안일</span>
                        <input
                          type="date"
                          value={t.draftDate || ''}
                          onChange={(e) =>
                            setTasks((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, draftDate: e.target.value || undefined } : x
                              )
                            )
                          }
                          className="w-40 min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1 text-xs tabular-nums"
                        />
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="shrink-0 text-[11px] font-semibold text-slate-400">최종/제출일</span>
                        <input
                          type="date"
                          value={t.finalDate || ''}
                          onChange={(e) =>
                            setTasks((prev) =>
                              prev.map((x, i) =>
                                i === idx ? { ...x, finalDate: e.target.value || undefined } : x
                              )
                            )
                          }
                          className="w-40 min-w-0 rounded-lg border border-slate-200 bg-slate-50/70 px-2 py-1 text-xs tabular-nums"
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
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-500 whitespace-nowrap">
                  <tr>
                    <th className="px-2.5 py-2 text-center">채택</th>
                    <th className="px-2.5 py-2">부서</th>
                    <th className="px-2.5 py-2">행사명</th>
                    <th className="px-2.5 py-2">업무명</th>
                    <th className="px-2.5 py-2">초안일</th>
                    <th className="px-2.5 py-2">최종/제출일</th>
                    <th className="px-2.5 py-2">담당자</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {tasks.map((t, idx) => {
                    const meta = DEPT_META[t.department];
                    return (
                      <tr
                        key={`${t.department}-${t.eventName}-${t.title}-${idx}`}
                        className={t._checked ? 'hover:bg-slate-50/70' : 'bg-slate-50/50 opacity-45'}
                      >
                        <td className="px-2.5 py-2 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setTasks((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, _checked: !x._checked } : x
                                )
                              )
                            }
                          >
                            {t._checked ? (
                              <CheckSquare className="h-4 w-4 text-slate-900" />
                            ) : (
                              <Square className="h-4 w-4 text-slate-300" />
                            )}
                          </button>
                        </td>
                        <td className="px-2.5 py-2">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-[11px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                          >
                            {meta.shortName}
                          </span>
                        </td>
                        <td className="px-2.5 py-2 font-medium text-slate-600">{t.eventName}</td>
                        <td className="px-2.5 py-2 font-semibold text-slate-900">{t.title}</td>
                        <td className="px-2.5 py-2">
                          <input
                            type="date"
                            value={t.draftDate || ''}
                            onChange={(e) =>
                              setTasks((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, draftDate: e.target.value || undefined } : x
                                )
                              )
                            }
                            className="rounded border border-slate-200 px-1.5 py-1 text-xs tabular-nums"
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          <input
                            type="date"
                            value={t.finalDate || ''}
                            onChange={(e) =>
                              setTasks((prev) =>
                                prev.map((x, i) =>
                                  i === idx ? { ...x, finalDate: e.target.value || undefined } : x
                                )
                              )
                            }
                            className="rounded border border-slate-200 px-1.5 py-1 text-xs tabular-nums"
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-[11px] font-semibold text-rose-600">
                            미배정
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-4 sm:px-7">
          <span className="text-xs text-slate-500">
            채택 후 달력에서 날짜·내용·담당자를 언제든 수정할 수 있습니다.
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              나중에 하기
            </button>
            <button
              type="button"
              disabled={saving || (selectedEventCount === 0 && selectedTaskCount === 0)}
              onClick={handleAdopt}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-xs hover:bg-slate-800 disabled:opacity-40"
            >
              <CalendarCheck className="h-4 w-4 text-amber-400" />
              {saving
                ? '채택 반영 중...'
                : `선택한 일정 채택 (${selectedEventCount + selectedTaskCount}건)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
