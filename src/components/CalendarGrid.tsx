import React from 'react';
import { Plus } from 'lucide-react';
import { DEPT_META, type DeptId, type MajorEvent, type Member, type TaskItem } from '../../shared/types';
import { getMonthCalendarDays } from '../../shared/recommender';
import {
  buildCalendarEntriesForMonth,
  describeEntry,
  ENTRY_STYLES,
  getEntryAction,
  getEntryKind,
  type CalendarEntry,
  type EntryKind,
} from '../utils/calendarEntries';
import { formatDateDow } from '../utils/taskStages';

interface CalendarGridProps {
  year: number;
  month: number;
  deptId: DeptId;
  majorEvents: MajorEvent[];
  tasks: TaskItem[];
  feedbackSourceTasks?: TaskItem[];
  members: Member[];
  compactForPrint?: boolean;
  today?: string;
  onSelectTask?: (task: TaskItem) => void;
  onSelectEvent?: (event: MajorEvent) => void;
  selectedDate?: string;
  onSelectDate?: (dateStr: string) => void;
  onAddOnDate?: (dateStr: string) => void;
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function weekdayColor(col: number): string {
  if (col === 0) return 'text-rose-600';
  if (col === 6) return 'text-indigo-700';
  return 'text-slate-700';
}

export const EntryLegend: React.FC<{ deptId: DeptId }> = ({ deptId }) => {
  // 전원 달력에는 부서 업무·업로드가 나오지 않으므로 범례에서도 뺍니다.
  const kinds: EntryKind[] =
    deptId === 'all'
      ? ['event', 'meeting', 'feedback', 'exam']
      : ['event', 'meeting', 'feedback', 'task', 'upload', 'exam'];
  return (
    <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
      {kinds.map((k) => (
        <li key={k} className="inline-flex items-center gap-1.5">
          <span className={`h-3 w-3 rounded-sm ${ENTRY_STYLES[k].dot}`} />
          {ENTRY_STYLES[k].name}
        </li>
      ))}
    </ul>
  );
};

const EntryPill: React.FC<{
  entry: CalendarEntry;
  compact: boolean;
  onSelectTask?: (task: TaskItem) => void;
  onSelectEvent?: (event: MajorEvent) => void;
}> = ({ entry, compact, onSelectTask, onSelectEvent }) => {
  const style = ENTRY_STYLES[getEntryKind(entry)];
  const { badge, text, sub: fullSub } = describeEntry(entry);
  const hint = [text, entry.task?.eventName, fullSub].filter(Boolean).join('\n') || undefined;
  // 화면에서는 시간·담당자를 옆 패널과 풍선 도움말에 두고, 인쇄물에는 모두 표시합니다.
  const sub = compact ? fullSub : undefined;
  const className = `block w-full rounded-md text-left text-xs leading-snug ${style.pill} ${
    compact ? 'px-1.5 py-0.5' : 'px-2 py-1.5'
  }`;
  const body = (
    <>
      <span
        className={`break-keep font-semibold [overflow-wrap:anywhere] ${compact ? 'block' : 'line-clamp-3 2xl:line-clamp-2'}`}
      >
        {badge && (
          <span className={`mr-1 font-bold ${style.badge}`}>{badge}</span>
        )}
        <span className={!compact && entry.task?.completed ? 'text-slate-500 line-through' : undefined}>
          {text}
        </span>
      </span>
      {sub && <span className={`block tabular-nums ${style.sub}`}>{sub}</span>}
    </>
  );
  const onClick = getEntryAction(entry, onSelectTask, onSelectEvent);
  if (onClick) {
    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClick();
        }}
        title={hint}
        className={`${className} hover:brightness-95`}
      >
        {body}
      </button>
    );
  }
  return (
    <div onClick={(e) => e.stopPropagation()} className={`${className} cursor-default`} title={hint}>
      {body}
    </div>
  );
};

export const CalendarGrid: React.FC<CalendarGridProps> = ({
  year,
  month,
  deptId,
  majorEvents,
  tasks,
  feedbackSourceTasks,
  members,
  compactForPrint = false,
  today,
  onSelectTask,
  onSelectEvent,
  selectedDate,
  onSelectDate,
  onAddOnDate,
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
  // 화면에서는 키보드로도 날짜를 고를 수 있게 버튼으로 그립니다. (클릭은 칸 전체가 받습니다)
  const DateLabel: React.ElementType = onSelectDate ? 'button' : 'span';

  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const monthRegularEvents = majorEvents.filter(
    (e) => e.type === 'regular_event' && e.date.startsWith(monthPrefix)
  );

  return (
    <div
      className={`overflow-hidden rounded-xl border bg-white ${
        compactForPrint ? 'border-slate-300' : 'flex min-h-0 flex-col border-slate-200'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 ${
          compactForPrint ? 'border-b border-slate-200 py-2.5' : 'px-5 pt-4 pb-2'
        }`}
      >
        {compactForPrint ? (
          <div className="flex items-center gap-2">
            <span className="h-3 w-3 rounded-full" style={{ backgroundColor: meta.accentHex }} />
            <h3 className="text-base font-bold text-slate-900">
              {year}년 {month}월 {meta.name}
            </h3>
          </div>
        ) : (
          <EntryLegend deptId={deptId} />
        )}
        {compactForPrint && monthRegularEvents.length > 0 && (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-sky-800">
            {monthRegularEvents.map((ev) => (
              <span key={ev.id}>
                {ev.title} {formatDateDow(ev.date)}
                {ev.location ? ` · ${ev.location}` : ''}
              </span>
            ))}
          </div>
        )}
      </div>

      <div
        className={`grid grid-cols-7 border-b border-slate-200 text-center text-sm font-semibold ${
          compactForPrint ? 'py-1' : 'py-2.5'
        }`}
      >
        {WEEKDAYS.map((day, i) => (
          <div key={day} className={weekdayColor(i)}>
            {day}
          </div>
        ))}
      </div>

      <div
        className={`grid grid-cols-7 ${
          compactForPrint ? '' : 'min-h-0 flex-1 auto-rows-[minmax(min-content,1fr)] overflow-y-auto'
        }`}
      >
        {cells.map((dateStr, idx) => {
          const col = idx % 7;
          const border = `border-slate-200 ${col < 6 ? 'border-r' : ''} ${
            idx < cells.length - 7 ? 'border-b' : ''
          }`;
          if (!dateStr) return <div key={idx} className={`bg-slate-50/50 ${border}`} />;

          const entries = entryMap[dateStr] || [];
          const hasExam = entries.some((e) => e.tone === 'exam');
          const isToday = dateStr === today;
          const isSelected = dateStr === selectedDate;
          return (
            <div
              key={idx}
              onClick={onSelectDate ? () => onSelectDate(dateStr) : undefined}
              className={`group min-w-0 ${border} ${
                compactForPrint ? 'min-h-[82px] p-1' : 'min-h-[108px] p-2'
              } ${hasExam ? 'bg-rose-50/60' : ''} ${
                onSelectDate ? 'cursor-pointer' : ''
              } ${
                isSelected
                  ? 'shadow-[inset_0_0_0_2px_var(--color-indigo-400)]'
                  : onSelectDate
                    ? 'hover:bg-slate-50'
                    : ''
              }`}
            >
              <div
                className={`flex items-center justify-between ${compactForPrint ? 'mb-0.5' : 'mb-1 h-7'}`}
              >
                <DateLabel
                  {...(onSelectDate && {
                    type: 'button' as const,
                    'aria-pressed': isSelected,
                    'aria-label': formatDateDow(dateStr),
                  })}
                  aria-current={isToday ? 'date' : undefined}
                  className={`inline-flex items-center justify-center text-sm font-bold tabular-nums ${
                    compactForPrint ? 'px-1' : 'h-7 min-w-7 rounded-full px-1'
                  } ${isToday ? 'bg-indigo-200 text-indigo-950' : weekdayColor(col)}`}
                >
                  {Number(dateStr.slice(8))}
                </DateLabel>
                {onAddOnDate && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAddOnDate(dateStr);
                    }}
                    aria-label={`${formatDateDow(dateStr)}에 업무 추가`}
                    title="업무 추가"
                    className="flex h-7 w-7 items-center justify-center rounded-md text-slate-600 opacity-0 hover:bg-slate-200 focus-visible:opacity-100 group-hover:opacity-100"
                  >
                    <Plus className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className={compactForPrint ? 'space-y-0.5' : 'space-y-1.5'}>
                {entries
                  .filter((e) => e.label)
                  .map((entry) => (
                    <EntryPill
                      key={entry.id}
                      entry={entry}
                      compact={compactForPrint}
                      onSelectTask={onSelectTask}
                      onSelectEvent={onSelectEvent}
                    />
                  ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
