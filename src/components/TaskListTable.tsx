import React from 'react';
import { Pencil, Trash2, Send } from 'lucide-react';
import { DEPT_META, type TaskItem, type WorkDeptId } from '../../shared/types';
import {
  formatDateDow,
  getDdayLabel,
  getNextStage,
  getTaskStages,
  groupTasksByEvent,
  type TaskStage,
} from '../utils/taskStages';
import { CompleteButton, TaskStatusBadge } from './TaskStatus';

interface TaskListTableProps {
  department: WorkDeptId;
  tasks: TaskItem[];
  canDirectEdit: boolean;
  canRequestEdit: boolean;
  compactForPrint?: boolean;
  today?: string;
  onEditTask?: (task: TaskItem) => void;
  onDeleteTask?: (task: TaskItem) => void;
  onRequestChange?: (task: TaskItem) => void;
  /** 완료 체크를 할 수 있을 때만 넘깁니다. */
  onToggleComplete?: (task: TaskItem) => void;
}

const StageCell: React.FC<{ stage?: TaskStage; isNext: boolean; today?: string; stacked: boolean }> = ({
  stage,
  isNext,
  today,
  stacked,
}) => {
  if (!stage) return <span className="text-slate-400">–</span>;
  const isPast = Boolean(today && stage.date < today);
  const dday = isNext && today ? getDdayLabel(stage.date, today) : null;
  return (
    <div className={`tabular-nums ${stacked ? '' : 'flex flex-wrap items-baseline gap-x-1.5'}`}>
      <div
        className={`flex flex-wrap items-center gap-x-1.5 ${
          isPast ? 'text-slate-500' : 'font-semibold text-slate-900'
        }`}
      >
        <span className="whitespace-nowrap">{formatDateDow(stage.date)}</span>
        {dday && (
          <span className="text-xs font-bold text-rose-700">{dday}</span>
        )}
      </div>
      {stage.time && <div className="text-xs text-slate-500">{stage.time}</div>}
    </div>
  );
};

export const TaskListTable: React.FC<TaskListTableProps> = ({
  department,
  tasks,
  canDirectEdit,
  canRequestEdit,
  compactForPrint = false,
  today,
  onEditTask,
  onDeleteTask,
  onRequestChange,
  onToggleComplete,
}) => {
  const meta = DEPT_META[department];
  const deptTasks = tasks.filter((t) => t.department === department);
  const groups = groupTasksByEvent(deptTasks);
  const showActions = !compactForPrint && (canDirectEdit || canRequestEdit);
  const cell = compactForPrint ? 'px-3 py-1' : 'px-5 py-3.5';

  return (
    <section
      className={`overflow-hidden rounded-xl border bg-white ${
        compactForPrint ? 'border-slate-300' : 'border-slate-200'
      }`}
    >
      <div
        className={`flex items-center gap-2.5 border-b border-slate-200 px-4 ${
          compactForPrint ? 'py-2' : '!px-5 py-4'
        }`}
      >
        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: meta.accentHex }} />
        <h3 className="text-base font-bold text-slate-900">{meta.name}</h3>
        <span className="text-sm font-medium text-slate-500 tabular-nums">{deptTasks.length}건</span>
        {deptTasks.length === 0 && (
          <span className="ml-auto text-sm text-slate-500">등록된 업무가 없습니다</span>
        )}
      </div>

      {deptTasks.length > 0 && (
        <div className="overflow-x-auto">
          <table
            className={`w-full table-fixed border-collapse text-left text-sm ${
              compactForPrint ? '' : 'min-w-[800px]'
            }`}
          >
            <colgroup>
              <col />
              <col className="w-[13%]" />
              <col className="w-[14%]" />
              <col className="w-[12%]" />
              <col className="w-[14%]" />
              <col className="w-[13%]" />
              {showActions && <col className={canDirectEdit ? 'w-24' : 'w-32'} />}
            </colgroup>
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-600">
                {['업무', '담당자', '초안', '전원 피드백', '최종 제출', '업로드'].map((h) => (
                  <th key={h} scope="col" className={`${cell} !py-2 font-semibold`}>
                    {h}
                  </th>
                ))}
                {showActions && (
                  <th scope="col" className={`${cell} !py-2 text-right font-semibold`}>
                    관리
                  </th>
                )}
              </tr>
            </thead>
            {groups.map((group) => (
              <tbody key={group.eventName} className="border-b border-slate-200 last:border-b-0">
                <tr>
                  <th
                    scope="rowgroup"
                    colSpan={showActions ? 7 : 6}
                    className={`${cell} ${compactForPrint ? '' : '!pb-1.5 !pt-5'} text-sm font-semibold text-slate-600`}
                  >
                    {group.eventName}
                  </th>
                </tr>
                {group.items.map((t) => {
                  const stages = getTaskStages(t);
                  const next = getNextStage(t, today);
                  const stageCell = (key: TaskStage['key']) => (
                    <td className={`${cell} align-top`}>
                      <StageCell
                        stage={stages.find((s) => s.key === key)}
                        isNext={next?.key === key}
                        today={today}
                        stacked={compactForPrint}
                      />
                    </td>
                  );
                  const unassigned = !t.assignee || t.assignee === '미배정';
                  return (
                    <tr
                      key={t.id}
                      onClick={onEditTask ? () => onEditTask(t) : undefined}
                      className={`border-t border-slate-100 hover:bg-slate-50 ${
                        onEditTask ? 'cursor-pointer' : ''
                      }`}
                    >
                      <td className={`${cell} break-keep align-top`}>
                        <div className="flex items-start gap-1">
                          {onToggleComplete && (
                            <CompleteButton
                              task={t}
                              onToggle={onToggleComplete}
                              className="-ml-2 -mt-1.5 h-9 w-9"
                            />
                          )}
                          <div className="min-w-0">
                            <div
                              className={`font-semibold ${
                                t.completed && !compactForPrint
                                  ? 'text-slate-500 line-through'
                                  : 'text-slate-900'
                              }`}
                            >
                              {onEditTask ? (
                                <button type="button" className={`text-left hover:underline ${t.completed ? 'line-through' : ''}`}>
                                  {t.title}
                                </button>
                              ) : (
                                t.title
                              )}
                            </div>
                            {today && !compactForPrint && <TaskStatusBadge task={t} today={today} />}
                            {t.presidentOnly && (
                              <div className="mt-0.5 text-xs font-medium text-slate-500">회장단 전용</div>
                            )}
                            {t.memo && <div className="mt-0.5 text-xs text-slate-600">{t.memo}</div>}
                          </div>
                        </div>
                      </td>
                      <td
                        className={`${cell} break-keep align-top ${
                          unassigned ? 'font-semibold text-rose-700' : 'text-slate-800'
                        }`}
                      >
                        {t.assignee || '미배정'}
                      </td>
                      {stageCell('draft')}
                      <td className={`${cell} align-top tabular-nums`}>
                        {t.feedbackType === 'none' ? (
                          <span className="text-slate-400">–</span>
                        ) : (
                          <div className={compactForPrint ? '' : 'flex flex-wrap items-baseline gap-x-1.5'}>
                            <div className="text-slate-900">
                              {t.feedbackType === 'all' ? '전체' : '선택'}
                            </div>
                            <div className="text-xs text-slate-500">{t.feedbackTime || '23:59'}</div>
                          </div>
                        )}
                      </td>
                      {stageCell('final')}
                      {stageCell('upload')}
                      {showActions && (
                        <td className={`${cell} !py-2 text-right align-top`}>
                          <div
                            className="inline-flex items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {canDirectEdit && onEditTask && (
                              <button
                                type="button"
                                onClick={() => onEditTask(t)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-200 hover:text-slate-900"
                                title="수정"
                                aria-label={`${t.title} 수정`}
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                            )}
                            {canDirectEdit && onDeleteTask && (
                              <button
                                type="button"
                                onClick={() => onDeleteTask(t)}
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-100 hover:text-rose-700"
                                title="삭제"
                                aria-label={`${t.title} 삭제`}
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                            {!canDirectEdit && canRequestEdit && onRequestChange && (
                              <button
                                type="button"
                                onClick={() => onRequestChange(t)}
                                className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                              >
                                <Send className="h-3.5 w-3.5" />
                                수정 요청
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            ))}
          </table>
        </div>
      )}
    </section>
  );
};
