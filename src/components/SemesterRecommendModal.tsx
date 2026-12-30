import React, { useEffect, useState } from 'react';
import { CheckSquare, Square, CalendarCheck } from 'lucide-react';
import { DEPT_META, type MajorEvent, type TaskItem } from '../../shared/types';
import type { MonthlyRecommendationBundle } from '../../shared/semester1Presets';
import { BTN, Modal } from './ui';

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
    <Modal
      title={`${termName} ${year}년 ${bundle.month}월 추천 일정`}
      description={`${bundle.summary} 채택한 뒤에도 언제든 수정할 수 있습니다.`}
      size="xl"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN.secondary}>
            나중에
          </button>
          <button
            type="button"
            disabled={saving || (selectedEventCount === 0 && selectedTaskCount === 0)}
            onClick={handleAdopt}
            className={BTN.primary}
          >
            <CalendarCheck className="h-4 w-4" />
            {saving ? '반영 중...' : `${selectedEventCount + selectedTaskCount}건 채택`}
          </button>
        </>
      }
    >
          {/* 1. Major Events */}
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                1. 주요 일정 ({selectedEventCount}/{events.length}건 선택)
              </h3>
              <button
                type="button"
                onClick={() => {
                  const allOn = selectedEventCount === events.length;
                  setEvents((prev) => prev.map((e) => ({ ...e, _checked: !allOn })));
                }}
                className="text-sm font-semibold text-indigo-700 hover:underline"
              >
                {selectedEventCount === events.length ? '전체 해제' : '전체 선택'}
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {events.map((ev, idx) => (
                <div
                  key={`${ev.title}-${idx}`}
                  className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm transition ${
                    ev._checked
                      ? 'border-slate-200 bg-slate-50/70'
                      : 'border-slate-100 bg-white opacity-60'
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
                      <CheckSquare className="h-4 w-4 shrink-0 text-indigo-700" />
                    ) : (
                      <Square className="h-4 w-4 shrink-0 text-slate-400" />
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
                    className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm tabular-nums"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* 2. Department Tasks */}
          <section>
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">
                2. 부서별 추천 업무 ({selectedTaskCount}/{tasks.length}건 선택 · 담당자 미배정)
              </h3>
              <button
                type="button"
                onClick={() => {
                  const allOn = selectedTaskCount === tasks.length;
                  setTasks((prev) => prev.map((t) => ({ ...t, _checked: !allOn })));
                }}
                className="text-sm font-semibold text-indigo-700 hover:underline"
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
                        : 'border-slate-100 bg-slate-50/60 opacity-60'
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
                          <CheckSquare className="mt-0.5 h-4 w-4 shrink-0 text-indigo-700" />
                        ) : (
                          <Square className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded px-1.5 py-0.5 text-xs font-bold ${meta.badgeBg} ${meta.badgeText}`}
                            >
                              {meta.shortName}
                            </span>
                            <span className="truncate text-xs font-medium text-slate-600">
                              {t.eventName}
                            </span>
                          </div>
                          <div className="mt-1 break-words font-bold text-slate-900">
                            {t.title}
                          </div>
                        </div>
                      </button>
                      <span className="shrink-0 rounded bg-rose-50 px-1.5 py-0.5 text-xs font-semibold text-rose-600">
                        미배정
                      </span>
                    </div>

                    <div className="mt-2.5 space-y-1.5 border-t border-slate-100 pt-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="shrink-0 text-xs font-semibold text-slate-500">초안일</span>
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
                        <span className="shrink-0 text-xs font-semibold text-slate-500">최종/제출일</span>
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
              <table className="w-full min-w-[720px] border-collapse text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600 whitespace-nowrap">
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
                        className={t._checked ? 'hover:bg-slate-50/70' : 'bg-slate-50/50 opacity-60'}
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
                              <CheckSquare className="h-4 w-4 text-indigo-700" />
                            ) : (
                              <Square className="h-4 w-4 text-slate-400" />
                            )}
                          </button>
                        </td>
                        <td className="px-2.5 py-2">
                          <span
                            className={`inline-block rounded px-1.5 py-0.5 text-xs font-bold ${meta.badgeBg} ${meta.badgeText}`}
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
                            className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm tabular-nums"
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
                            className="h-9 rounded-md border border-slate-300 bg-white px-2 text-sm tabular-nums"
                          />
                        </td>
                        <td className="px-2.5 py-2">
                          <span className="rounded bg-rose-50 px-1.5 py-0.5 text-xs font-semibold text-rose-600">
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
    </Modal>
  );
};
