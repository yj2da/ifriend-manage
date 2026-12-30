import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Plus } from 'lucide-react';
import type { DeptId, MajorEvent, Member, TaskItem } from '../../shared/types';
import { getMonthCalendarDays } from '../../shared/recommender';
import {
  buildCalendarEntriesForMonth,
  describeEntry,
  ENTRY_STYLES,
  getEntryAction,
  getEntryKind,
  type CalendarEntry,
} from '../utils/calendarEntries';
import { EntryLegend } from './CalendarGrid';
import { Segmented } from './ui';

interface MobileCalendarViewProps {
  year: number;
  month: number;
  deptId: DeptId;
  majorEvents: MajorEvent[];
  tasks: TaskItem[];
  feedbackSourceTasks?: TaskItem[];
  members: Member[];
  canAddTask: boolean;
  today: string;
  onSelectTask?: (task: TaskItem) => void;
  onSelectEvent?: (event: MajorEvent) => void;
  onAddTaskOnDate?: (dateStr: string) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function formatDateHeader(ds: string): string {
  const dow = WEEKDAYS[new Date(`${ds}T00:00:00`).getDay()];
  const [, m, d] = ds.split('-');
  return `${Number(m)}월 ${Number(d)}일 (${dow})`;
}

const EntryCard: React.FC<{
  entry: CalendarEntry;
  onSelectTask?: (task: TaskItem) => void;
  onSelectEvent?: (event: MajorEvent) => void;
}> = ({ entry, onSelectTask, onSelectEvent }) => {
  const style = ENTRY_STYLES[getEntryKind(entry)];
  const { badge, text, sub } = describeEntry(entry);
  const className = `flex min-h-11 w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left ${style.pill}`;
  const body = (
    <span className="min-w-0 flex-1">
      <span className="block break-words text-sm font-semibold">
        {badge && (
          <span className={`mr-1.5 font-bold ${style.badge}`}>
            {badge}
          </span>
        )}
        <span className={entry.task?.completed ? 'text-slate-500 line-through' : undefined}>{text}</span>
      </span>
      {sub && <span className={`block break-words text-sm tabular-nums ${style.sub}`}>{sub}</span>}
    </span>
  );
  const onClick = getEntryAction(entry, onSelectTask, onSelectEvent);
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={className}>
        {body}
        <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
      </button>
    );
  }
  return <div className={className}>{body}</div>;
};

export const MobileCalendarView: React.FC<MobileCalendarViewProps> = ({
  year,
  month,
  deptId,
  majorEvents,
  tasks,
  feedbackSourceTasks,
  members,
  canAddTask,
  today,
  onSelectTask,
  onSelectEvent,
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

  const timelineDates = useMemo(
    () =>
      Object.keys(entryMap)
        .filter((d) => entryMap[d].some((e) => e.label))
        .sort(),
    [entryMap]
  );

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const [subMode, setSubMode] = useState<'calendar' | 'timeline'>('calendar');
  const [pickedDate, setPickedDate] = useState<string | null>(null);

  useEffect(() => setPickedDate(null), [year, month, deptId]);

  // 직접 고른 날짜 → 오늘 → 일정이 있는 첫 날짜 순으로 보여 줍니다.
  const selectedDate = pickedDate?.startsWith(monthPrefix)
    ? pickedDate
    : today.startsWith(monthPrefix)
    ? today
    : timelineDates[0] || `${monthPrefix}01`;
  const selectedEntries = (entryMap[selectedDate] || []).filter((e) => e.label);

  return (
    <div className="space-y-3">
      <Segmented
        label="달력 보기 방식"
        fill
        value={subMode}
        onChange={setSubMode}
        options={[
          { value: 'calendar', label: '월간 달력' },
          { value: 'timeline', label: '날짜순 목록' },
        ]}
      />

      {subMode === 'calendar' ? (
        <>
          <div className="rounded-xl bg-white p-2">
            <div className="grid grid-cols-7 py-1.5 text-center text-sm font-semibold">
              {WEEKDAYS.map((day, i) => (
                <div
                  key={day}
                  className={
                    i === 0 ? 'text-rose-600' : i === 6 ? 'text-indigo-700' : 'text-slate-600'
                  }
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1">
              {cells.map((dateStr, idx) => {
                if (!dateStr) return <div key={idx} className="h-12" />;
                const col = idx % 7;
                const all = entryMap[dateStr] || [];
                const labelled = all.filter((e) => e.label);
                const kinds = [...new Set(labelled.map(getEntryKind))].slice(0, 3);
                const isSelected = selectedDate === dateStr;
                const isToday = today === dateStr;
                const hasExam = all.some((e) => e.tone === 'exam');

                return (
                  <button
                    key={dateStr}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`${formatDateHeader(dateStr)}${isToday ? ' 오늘' : ''}, 일정 ${labelled.length}건`}
                    onClick={() => setPickedDate(dateStr)}
                    className={`flex h-12 flex-col items-center justify-center rounded-lg ${
                      isSelected
                        ? 'bg-indigo-200'
                        : `${hasExam ? 'bg-rose-50' : ''} ${
                            isToday ? 'ring-2 ring-inset ring-indigo-300' : ''
                          }`
                    }`}
                  >
                    <span
                      className={`text-base font-semibold leading-tight tabular-nums ${
                        isSelected
                          ? 'text-indigo-950'
                          : col === 0
                          ? 'text-rose-600'
                          : col === 6
                          ? 'text-indigo-700'
                          : 'text-slate-900'
                      }`}
                    >
                      {Number(dateStr.slice(8))}
                    </span>
                    <span className="mt-1 flex h-1.5 items-center gap-0.5">
                      {kinds.map((k) => (
                        <span
                          key={k}
                          className={`h-1.5 w-1.5 rounded-full ${
                            isSelected ? 'bg-indigo-600' : ENTRY_STYLES[k].dot
                          }`}
                        />
                      ))}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="mt-2 px-2 pb-1">
              <EntryLegend deptId={deptId} />
            </div>
          </div>

          <div className="rounded-xl bg-white p-4">
            <div className="mb-3 flex min-h-10 items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-900">
                {formatDateHeader(selectedDate)}
                {selectedDate === today && (
                  <span className="ml-2 text-sm font-semibold text-indigo-700">오늘</span>
                )}
              </h2>
              {canAddTask && onAddTaskOnDate && (
                <button
                  type="button"
                  onClick={() => onAddTaskOnDate(selectedDate)}
                  className="inline-flex h-10 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-indigo-700 active:bg-indigo-50"
                >
                  <Plus className="h-4 w-4" /> 업무 추가
                </button>
              )}
            </div>

            {selectedEntries.length === 0 ? (
              <p className="py-4 text-center text-sm text-slate-600">이 날짜에는 일정이 없습니다.</p>
            ) : (
              <div className="space-y-2">
                {selectedEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    onSelectTask={onSelectTask}
                    onSelectEvent={onSelectEvent}
                  />
                ))}
              </div>
            )}
          </div>
        </>
      ) : timelineDates.length === 0 ? (
        <p className="rounded-xl border border-slate-200 bg-white py-10 text-center text-sm text-slate-600">
          {month}월에 등록된 일정이 없습니다.
        </p>
      ) : (
        <div className="divide-y divide-slate-200 rounded-xl bg-white">
          {timelineDates.map((ds) => (
            <div key={ds} className="p-4">
              <h3 className="mb-2 text-sm font-bold text-slate-800">
                {formatDateHeader(ds)}
                {ds === today && <span className="ml-2 text-indigo-700">오늘</span>}
              </h3>
              <div className="space-y-2">
                {entryMap[ds]
                  .filter((e) => e.label)
                  .map((entry) => (
                    <EntryCard
                    key={entry.id}
                    entry={entry}
                    onSelectTask={onSelectTask}
                    onSelectEvent={onSelectEvent}
                  />
                  ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
