import React, { useEffect, useMemo, useState } from 'react';
import { Plus, CalendarDays, ListFilter } from 'lucide-react';
import { DEPT_META, type DeptId, type MajorEvent, type Member, type TaskItem } from '../../shared/types';
import { getMonthCalendarDays } from '../../shared/recommender';
import {
  buildCalendarEntriesForMonth,
  type CalendarEntry,
} from '../utils/calendarEntries';

interface MobileCalendarViewProps {
  year: number;
  month: number;
  deptId: DeptId;
  majorEvents: MajorEvent[];
  tasks: TaskItem[];
  feedbackSourceTasks?: TaskItem[];
  members: Member[];
  canAddTask: boolean;
  onSelectTask?: (task: TaskItem) => void;
  onAddTaskOnDate?: (dateStr: string) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function getDotColor(tone: CalendarEntry['tone']): string {
  switch (tone) {
    case 'event':
      return 'bg-sky-500';
    case 'meeting':
      return 'bg-violet-500';
    case 'exam':
      return 'bg-rose-500';
    case 'upload':
      return 'bg-emerald-500';
    case 'feedback':
    default:
      return 'bg-amber-400';
  }
}

function getCardBorder(tone: CalendarEntry['tone']): string {
  switch (tone) {
    case 'event':
      return 'border-l-sky-500 bg-sky-50/50';
    case 'meeting':
      return 'border-l-violet-500 bg-violet-50/50';
    case 'exam':
      return 'border-l-rose-500 bg-rose-50/60';
    case 'upload':
      return 'border-l-emerald-500 bg-emerald-50/50';
    case 'feedback':
    default:
      return 'border-l-amber-400 bg-amber-50/50';
  }
}

export const MobileCalendarView: React.FC<MobileCalendarViewProps> = ({
  year,
  month,
  deptId,
  majorEvents,
  tasks,
  feedbackSourceTasks,
  members,
  canAddTask,
  onSelectTask,
  onAddTaskOnDate,
}) => {
  const cells = useMemo(() => getMonthCalendarDays(year, month), [year, month]);
  const entryMap = useMemo(
    () =>
      buildCalendarEntriesForMonth(
        year,
        month,
        deptId,
        majorEvents,
        tasks,
        members,
        feedbackSourceTasks
      ),
    [year, month, deptId, majorEvents, tasks, feedbackSourceTasks, members]
  );

  const [subMode, setSubMode] = useState<'calendar' | 'timeline'>('calendar');
  const [selectedDate, setSelectedDate] = useState<string>(
    `${year}-${String(month).padStart(2, '0')}-01`
  );

  // Pick first date with entries whenever month/dept changes
  useEffect(() => {
    const datesWithEntries = Object.keys(entryMap).sort();
    if (datesWithEntries.length > 0) {
      setSelectedDate(datesWithEntries[0]);
    } else {
      setSelectedDate(`${year}-${String(month).padStart(2, '0')}-01`);
    }
  }, [year, month, deptId, entryMap]);

  const meta = DEPT_META[deptId];
  const selectedEntries = (entryMap[selectedDate] || []).filter((e) => e.label);

  const timelineDates = useMemo(() => {
    return Object.keys(entryMap)
      .filter((d) => entryMap[d].some((e) => e.label))
      .sort();
  }, [entryMap]);

  const formatDateHeader = (ds: string) => {
    const dt = new Date(ds + 'T00:00:00');
    const dow = WEEKDAYS[dt.getDay()];
    const [, m, d] = ds.split('-');
    return `${Number(m)}월 ${Number(d)}일 (${dow})`;
  };

  return (
    <div className="space-y-3">
      {/* Sub-mode switch: Dot Calendar vs Full Month Timeline */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="h-3.5 w-1.5 shrink-0 rounded-full"
            style={{ backgroundColor: meta.accentHex }}
          />
          <h2 className="truncate text-sm font-extrabold text-slate-900">
            {year}년 {month}월 · {meta.name}
          </h2>
        </div>

        <div className="inline-flex shrink-0 rounded-xl bg-slate-200/70 p-0.5 text-[11px] font-bold">
          <button
            type="button"
            onClick={() => setSubMode('calendar')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
              subMode === 'calendar' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
            }`}
          >
            <CalendarDays className="h-3 w-3" /> 달력
          </button>
          <button
            type="button"
            onClick={() => setSubMode('timeline')}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 ${
              subMode === 'timeline' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'
            }`}
          >
            <ListFilter className="h-3 w-3" /> 타임라인
          </button>
        </div>
      </div>

      {subMode === 'calendar' ? (
        <>
          {/* Compact Interactive Dot Calendar */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
            <div className="grid grid-cols-7 border-b border-slate-100 bg-slate-50/80 py-2 text-center text-[11px] font-bold">
              {WEEKDAYS.map((day, i) => (
                <div
                  key={day}
                  className={
                    i === 0 ? 'text-rose-500' : i === 6 ? 'text-blue-600' : 'text-slate-500'
                  }
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1 p-2">
              {cells.map((dateStr, idx) => {
                if (!dateStr) {
                  return <div key={idx} className="h-12" />;
                }
                const dayNum = Number(dateStr.split('-')[2]);
                const colIdx = idx % 7;
                const entries = (entryMap[dateStr] || []).filter((e) => e.label);
                const isSelected = selectedDate === dateStr;
                const hasExam = (entryMap[dateStr] || []).some((e) => e.tone === 'exam');

                // Unique tones for up to 3 dots
                const uniqueTones = Array.from(new Set(entries.map((e) => e.tone))).slice(0, 3);

                return (
                  <button
                    key={dateStr}
                    type="button"
                    onClick={() => setSelectedDate(dateStr)}
                    className={`flex h-12 flex-col items-center justify-center rounded-xl transition ${
                      isSelected
                        ? 'bg-slate-900 text-white shadow-xs'
                        : hasExam
                        ? 'bg-rose-50 text-rose-800'
                        : 'hover:bg-slate-100'
                    }`}
                  >
                    <span
                      className={`text-xs font-bold tabular-nums ${
                        isSelected
                          ? 'text-white'
                          : colIdx === 0
                          ? 'text-rose-500'
                          : colIdx === 6
                          ? 'text-blue-600'
                          : 'text-slate-800'
                      }`}
                    >
                      {dayNum}
                    </span>
                    <div className="mt-1 flex h-1.5 items-center gap-0.5">
                      {uniqueTones.map((tone) => (
                        <span
                          key={tone}
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-amber-300' : getDotColor(tone)
                          }`}
                        />
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Date Agenda Cards */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="mb-3 flex items-center justify-between">
              <div className="text-sm font-extrabold text-slate-900">
                {formatDateHeader(selectedDate)}
              </div>
              {canAddTask && onAddTaskOnDate && (
                <button
                  type="button"
                  onClick={() => onAddTaskOnDate(selectedDate)}
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100"
                >
                  <Plus className="h-3 w-3" /> 일정 추가
                </button>
              )}
            </div>

            {selectedEntries.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">
                이 날짜에 등록된 일정이 없습니다.
              </div>
            ) : (
              <div className="space-y-2">
                {selectedEntries.map((entry) => (
                  <div
                    key={entry.id}
                    onClick={() => entry.task && onSelectTask && onSelectTask(entry.task)}
                    className={`rounded-xl border border-slate-200/70 border-l-4 px-3.5 py-2.5 ${getCardBorder(
                      entry.tone
                    )} ${entry.task && onSelectTask ? 'cursor-pointer active:scale-[0.99]' : ''}`}
                  >
                    <div className="break-words text-xs font-bold text-slate-900">{entry.label}</div>
                    {entry.subLabel && (
                      <div className="mt-0.5 break-words text-[11px] text-slate-600 tabular-nums">
                        {entry.subLabel}
                      </div>
                    )}
                    {entry.task && onSelectTask && (
                      <div className="mt-1 text-[10px] font-semibold text-blue-600">
                        탭하여 상세 보기 / 수정 →
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        /* Full Month Chronological Timeline */
        <div className="space-y-2.5">
          {timelineDates.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white py-10 text-center text-xs text-slate-400">
              {month}월에 등록된 일정이 없습니다.
            </div>
          ) : (
            timelineDates.map((ds) => {
              const items = entryMap[ds].filter((e) => e.label);
              return (
                <div
                  key={ds}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xs"
                >
                  <div className="mb-2 text-xs font-extrabold text-slate-600">
                    {formatDateHeader(ds)}
                  </div>
                  <div className="space-y-1.5">
                    {items.map((entry) => (
                      <div
                        key={entry.id}
                        onClick={() => entry.task && onSelectTask && onSelectTask(entry.task)}
                        className={`rounded-xl border border-slate-200/70 border-l-4 px-3 py-2 ${getCardBorder(
                          entry.tone
                        )} ${entry.task && onSelectTask ? 'cursor-pointer' : ''}`}
                      >
                        <div className="text-xs font-bold text-slate-900">{entry.label}</div>
                        {entry.subLabel && (
                          <div className="mt-0.5 text-[11px] text-slate-600 tabular-nums">
                            {entry.subLabel}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
