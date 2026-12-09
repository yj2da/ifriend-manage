import React from 'react';
import { DEPT_META, type DeptId, type MajorEvent, type Member, type TaskItem } from '../../shared/types';
import { getMonthCalendarDays } from '../../shared/recommender';
import {
  buildCalendarEntriesForMonth,
  type CalendarEntry,
} from '../utils/calendarEntries';

interface CalendarGridProps {
  year: number;
  month: number;
  deptId: DeptId;
  majorEvents: MajorEvent[];
  tasks: TaskItem[];
  feedbackSourceTasks?: TaskItem[];
  members: Member[];
  compactForPrint?: boolean;
  onSelectTask?: (task: TaskItem) => void;
  onSelectDate?: (dateStr: string) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function getPillStyle(entry: CalendarEntry): string {
  switch (entry.tone) {
    case 'event':
      return 'bg-sky-50/95 border-l-[3px] border-sky-500 text-sky-950 font-semibold';
    case 'meeting':
      return 'bg-violet-50/95 border-l-[3px] border-violet-500 text-violet-950 font-medium';
    case 'exam':
      return 'bg-rose-100/90 border-l-[3px] border-rose-500 text-rose-900 font-bold';
    case 'upload':
      return 'bg-emerald-50/95 border-l-[3px] border-emerald-500 text-emerald-950 font-medium';
    case 'feedback':
    default:
      return 'bg-amber-50/95 border-l-[3px] border-amber-400 text-slate-900 font-medium';
  }
}

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  year,
  month,
  deptId,
  majorEvents,
  tasks,
  feedbackSourceTasks,
  members,
  compactForPrint = false,
  onSelectTask,
  onSelectDate,
}) => {
  const cells = getMonthCalendarDays(year, month);
  const entryMap = buildCalendarEntriesForMonth(
    year,
    month,
    deptId,
    majorEvents,
    tasks,
    members,
    feedbackSourceTasks
  );
  const meta = DEPT_META[deptId];

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const monthRegularEvents = majorEvents.filter(
    (e) => e.type === 'regular_event' && e.date.startsWith(monthPrefix)
  );

  const handleEntryClick = (e: React.MouseEvent, entry: CalendarEntry) => {
    e.stopPropagation();
    if (entry.task && onSelectTask) {
      onSelectTask(entry.task);
    }
  };

  return (
    <div className="w-full">
      <div
        className={`overflow-hidden rounded-2xl bg-white ${
          compactForPrint
            ? 'border border-slate-300'
            : 'border border-slate-200/90 shadow-xs'
        }`}
      >
        {/* Refined Header */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-3"
          style={{
            background: `linear-gradient(90deg, ${meta.accentHex}14 0%, #ffffff 65%)`,
          }}
        >
          <div className="flex items-center gap-2.5">
            <span
              className="h-5 w-1.5 rounded-full"
              style={{ backgroundColor: meta.accentHex }}
            />
            <h3 className={`font-extrabold tracking-tight text-slate-900 ${compactForPrint ? 'text-base' : 'text-lg'}`}>
              {year}년 {month}월
            </h3>
            <span
              className="rounded-full px-2.5 py-0.5 text-xs font-bold text-white"
              style={{ backgroundColor: meta.accentHex }}
            >
              {meta.name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {monthRegularEvents.map((ev) => {
              const dt = new Date(ev.date + 'T00:00:00');
              const dow = WEEKDAYS[dt.getDay()];
              const [, m, d] = ev.date.split('-');
              return (
                <span
                  key={ev.id}
                  className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2.5 py-1 font-semibold text-sky-900 ring-1 ring-sky-200/80"
                >
                  {ev.title} · {Number(m)}/{Number(d)}({dow})
                  {ev.location ? ` · ${ev.location}` : ''}
                </span>
              );
            })}
          </div>
        </div>

        {/* Weekday Row */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50/80 text-center text-xs font-bold">
          {WEEKDAYS.map((day, i) => (
            <div
              key={day}
              className={`border-r border-slate-200/80 py-2 last:border-r-0 ${
                i === 0 ? 'text-rose-500' : i === 6 ? 'text-blue-600' : 'text-slate-600'
              }`}
            >
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7">
          {cells.map((dateStr, idx) => {
            const entries = dateStr ? entryMap[dateStr] || [] : [];
            const hasExam = entries.some((e) => e.tone === 'exam');
            const dayNum = dateStr ? Number(dateStr.split('-')[2]) : null;
            const colIdx = idx % 7;

            return (
              <div
                key={idx}
                onClick={() => dateStr && onSelectDate && onSelectDate(dateStr)}
                className={`border-b border-r border-slate-200/80 transition last:border-r-0 ${
                  compactForPrint ? 'min-h-[82px] p-1.5' : 'min-h-[124px] p-2'
                } ${
                  !dateStr
                    ? 'bg-slate-50/60'
                    : hasExam
                    ? 'bg-rose-50/50'
                    : 'bg-white'
                } ${dateStr && onSelectDate ? 'cursor-pointer hover:bg-slate-50/80' : ''}`}
              >
                {dayNum !== null && (
                  <>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span
                        className={`inline-flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-bold tabular-nums ${
                          colIdx === 0
                            ? 'text-rose-500'
                            : colIdx === 6
                            ? 'text-blue-600'
                            : 'text-slate-700'
                        }`}
                      >
                        {dayNum}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {entries
                        .filter((e) => e.label)
                        .map((entry) => (
                          <div
                            key={entry.id}
                            onClick={(e) => handleEntryClick(e, entry)}
                            className={`rounded-r-md px-2 py-1 leading-snug shadow-[0_1px_1px_rgba(0,0,0,0.03)] ${getPillStyle(
                              entry
                            )} ${compactForPrint ? 'text-[10px]' : 'text-[11px]'} ${
                              entry.task && onSelectTask
                                ? 'cursor-pointer hover:brightness-95'
                                : ''
                            }`}
                          >
                            <div className="break-keep">{entry.label}</div>
                            {entry.subLabel && (
                              <div className="mt-0.5 text-[10px] font-normal text-slate-500 tabular-nums">
                                {entry.subLabel}
                              </div>
                            )}
                          </div>
                        ))}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
