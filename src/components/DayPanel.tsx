import React from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { DeptId, MajorEvent, Member, TaskItem } from '../../shared/types';
import { formatShortDate } from '../../shared/recommender';
import {
  buildCalendarEntriesForMonth,
  describeEntry,
  ENTRY_STYLES,
  getEntryAction,
  getEntryKind,
} from '../utils/calendarEntries';
import { formatDateDow } from '../utils/taskStages';

interface DayPanelProps {
  year: number;
  month: number;
  date: string;
  today: string;
  deptId: DeptId;
  majorEvents: MajorEvent[];
  monthMajorEvents: MajorEvent[];
  tasks: TaskItem[];
  feedbackSourceTasks: TaskItem[];
  members: Member[];
  onSelectDate: (dateStr: string) => void;
  onSelectTask: (task: TaskItem) => void;
  onAddTask?: (dateStr: string) => void;
  onEditMajorEvent?: (ev: MajorEvent) => void;
  onDeleteMajorEvent?: (ev: MajorEvent) => void;
}

/** PC 달력 오른쪽에서 선택한 날짜의 일정과 이번 달 주요 일정을 보여 줍니다. */
export const DayPanel: React.FC<DayPanelProps> = ({
  year,
  month,
  date,
  today,
  deptId,
  majorEvents,
  monthMajorEvents,
  tasks,
  feedbackSourceTasks,
  members,
  onSelectDate,
  onSelectTask,
  onAddTask,
  onEditMajorEvent,
  onDeleteMajorEvent,
}) => {
  const entries =
    buildCalendarEntriesForMonth(
      year,
      month,
      deptId,
      majorEvents,
      tasks,
      members,
      feedbackSourceTasks
    )[date] || [];
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;

  return (
    <aside
      aria-label="선택한 날짜"
      className="grid min-h-0 grid-cols-2 divide-slate-200 overflow-y-auto max-xl:divide-x xl:flex xl:flex-col xl:divide-y rounded-xl border border-slate-200 bg-white"
    >
      <section className="p-5" aria-live="polite">
        <div className="mb-3 flex min-h-9 items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-slate-900 tabular-nums">
            {formatDateDow(date)}
            {date === today && (
              <span className="ml-2 text-sm font-semibold text-indigo-700">오늘</span>
            )}
          </h2>
          {onAddTask && (
            <button
              type="button"
              onClick={() => onAddTask(date)}
              className="inline-flex h-9 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              <Plus className="h-4 w-4" />
              업무 추가
            </button>
          )}
        </div>
        {entries.length === 0 ? (
          <p className="text-sm text-slate-600">이 날짜에는 일정이 없습니다.</p>
        ) : (
          <ul className="space-y-2.5">
            {entries.map((entry) => {
              const style = ENTRY_STYLES[getEntryKind(entry)];
              // 기간 일정은 첫날에만 이름이 있어 원래 제목으로 채웁니다.
              const { badge, text, sub } = describeEntry(entry);
              const task = entry.task;
              const onClick = getEntryAction(entry, onSelectTask, onEditMajorEvent);
              const body = (
                <>
                  <span className="block break-keep text-sm font-semibold">
                    {badge && <span className={`mr-1.5 font-bold ${style.badge}`}>{badge}</span>}
                    <span className={task?.completed ? 'text-slate-500 line-through' : undefined}>
                      {text || entry.majorEvent?.title}
                    </span>
                  </span>
                  {(task || sub) && (
                    <span className={`mt-1 block break-keep text-xs tabular-nums ${style.sub}`}>
                      {[task?.eventName, sub].filter(Boolean).join(' · ')}
                    </span>
                  )}
                </>
              );
              const box = `block w-full rounded-lg px-3.5 py-3 text-left ${style.pill}`;
              return (
                <li key={entry.id}>
                  {onClick ? (
                    <button
                      type="button"
                      onClick={onClick}
                      className={`${box} transition hover:brightness-95`}
                    >
                      {body}
                    </button>
                  ) : (
                    <div className={box}>{body}</div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="px-3 py-5">
        <h2 className="mb-2 px-2 text-sm font-bold text-slate-900">{month}월 주요 일정</h2>
        {monthMajorEvents.length === 0 ? (
          <p className="px-2 py-1 text-sm text-slate-600">등록된 일정이 없습니다.</p>
        ) : (
          <ul>
            {monthMajorEvents.map((ev) => (
              <li key={ev.id} className="group flex items-center rounded-lg hover:bg-slate-100">
                <button
                  type="button"
                  // 지난달에 시작한 일정은 이번 달에 걸친 마지막 날로 이동합니다.
                  onClick={() =>
                    onSelectDate(ev.date.startsWith(monthPrefix) ? ev.date : ev.endDate || ev.date)
                  }
                  title={ev.title}
                  className="flex h-10 min-w-0 flex-1 items-center justify-between gap-2 rounded-lg px-2 text-left"
                >
                  <span className="truncate text-sm text-slate-800">{ev.title}</span>
                  <span className="shrink-0 text-xs text-slate-600 tabular-nums">
                    {formatShortDate(ev.date)}
                    {ev.endDate ? `~${formatShortDate(ev.endDate)}` : ''}
                  </span>
                </button>
                {onEditMajorEvent && (
                  <button
                    type="button"
                    onClick={() => onEditMajorEvent(ev)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-0 hover:bg-indigo-100 hover:text-indigo-700 focus-visible:opacity-100 group-hover:opacity-100"
                    aria-label={`${ev.title} 수정`}
                    title="수정"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
                {onDeleteMajorEvent && (
                  <button
                    type="button"
                    onClick={() => onDeleteMajorEvent(ev)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 opacity-0 hover:bg-rose-100 hover:text-rose-700 focus-visible:opacity-100 group-hover:opacity-100"
                    aria-label={`${ev.title} 삭제`}
                    title="삭제"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  );
};
