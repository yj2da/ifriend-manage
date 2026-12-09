import React from 'react';
import { ALL_WORK_DEPTS, type MajorEvent, type Member, type TaskItem, type WorkDeptId } from '../../shared/types';
import { CalendarGrid } from './CalendarGrid';
import { TaskListTable } from './TaskListTable';
import type { PrintConfig } from './PrintModal';
import { getTasksForMonth } from '../utils/calendarEntries';

interface PrintViewProps {
  termName: string;
  year: number;
  month: number;
  majorEvents: MajorEvent[];
  tasks: TaskItem[];
  feedbackSourceTasks?: TaskItem[];
  members: Member[];
  config: PrintConfig;
}

export const PrintView: React.FC<PrintViewProps> = ({
  termName,
  year,
  month,
  majorEvents,
  tasks,
  feedbackSourceTasks,
  members,
  config,
}) => {
  const monthTasks = getTasksForMonth(tasks, year, month, majorEvents);
  const workDeptsToPrint = ALL_WORK_DEPTS.filter((d) => config.selectedDepts.includes(d));

  return (
    <div className="print-only">
      {config.includeCalendars &&
        config.selectedDepts.map((deptId) => (
          <div key={`cal-${deptId}`} className="print-page py-2">
            <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-slate-500">
              <span>아이프렌드 {termName} 업무 달력</span>
              <span>{year}년 {month}월</span>
            </div>
            <CalendarGrid
              year={year}
              month={month}
              deptId={deptId}
              majorEvents={majorEvents}
              tasks={tasks}
              feedbackSourceTasks={feedbackSourceTasks}
              members={members}
              compactForPrint
            />
          </div>
        ))}

      {config.includeTaskLists &&
        workDeptsToPrint.map((deptId: WorkDeptId) => (
          <div key={`list-${deptId}`} className="print-page py-2">
            <div className="mb-2 flex items-center justify-between border-b border-slate-300 pb-1">
              <span className="text-sm font-bold text-slate-900">
                아이프렌드 {termName} — {year}년 {month}월 업무 리스트
              </span>
              <span className="text-xs text-slate-500">공지용</span>
            </div>
            <TaskListTable
              department={deptId}
              tasks={monthTasks}
              canDirectEdit={false}
              canRequestEdit={false}
              compactForPrint
            />
          </div>
        ))}
    </div>
  );
};
