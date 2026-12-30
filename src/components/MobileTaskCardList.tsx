import React from 'react';
import { Pencil, Trash2, Send } from 'lucide-react';
import { DEPT_META, type TaskItem, type WorkDeptId } from '../../shared/types';
import {
  formatDateDow,
  getDdayLabel,
  getNextStage,
  getTaskStages,
  groupTasksByEvent,
} from '../utils/taskStages';
import { CompleteButton, TaskStatusBadge } from './TaskStatus';

interface MobileTaskCardListProps {
  department: WorkDeptId;
  tasks: TaskItem[];
  canDirectEdit: boolean;
  canRequestEdit: boolean;
  today: string;
  onEditTask?: (task: TaskItem) => void;
  onDeleteTask?: (task: TaskItem) => void;
  onRequestChange?: (task: TaskItem) => void;
  /** 완료 체크를 할 수 있을 때만 넘깁니다. */
  onToggleComplete?: (task: TaskItem) => void;
}

export const MobileTaskCardList: React.FC<MobileTaskCardListProps> = ({
  department,
  tasks,
  canDirectEdit,
  canRequestEdit,
  today,
  onEditTask,
  onDeleteTask,
  onRequestChange,
  onToggleComplete,
}) => {
  const meta = DEPT_META[department];
  const deptTasks = tasks.filter((t) => t.department === department);

  return (
    <section className="space-y-2.5">
      <div className="flex items-center gap-2 px-1 pt-2">
        <span className="h-3 w-3 rounded-full" style={{ backgroundColor: meta.accentHex }} />
        <h3 className="text-base font-bold text-slate-900">{meta.name}</h3>
        <span className="text-sm text-slate-500 tabular-nums">{deptTasks.length}건</span>
        {deptTasks.length === 0 && (
          <span className="ml-auto text-sm text-slate-500">등록된 업무가 없습니다</span>
        )}
      </div>

      {groupTasksByEvent(deptTasks).map((group) => (
        <div
          key={group.eventName}
          className="overflow-hidden rounded-xl bg-white"
        >
          <div className="px-4 pt-3.5 text-sm font-semibold text-slate-600">
            {group.eventName}
          </div>
          <div className="divide-y divide-slate-100">
            {group.items.map((t) => {
              const stages = getTaskStages(t);
              const next = getNextStage(t, today);
              const unassigned = !t.assignee || t.assignee === '미배정';
              return (
                <div key={t.id} className="px-4 py-3">
                  <div className="flex items-start gap-1">
                    {onToggleComplete && (
                      <CompleteButton task={t} onToggle={onToggleComplete} className="-ml-3 h-11 w-11" />
                    )}
                    <div className="min-w-0 flex-1 py-1.5">
                      <div className="flex items-start gap-1.5">
                        <span
                          className={`min-w-0 break-words text-base font-semibold leading-snug ${
                            t.completed ? 'text-slate-500 line-through' : 'text-slate-900'
                          }`}
                        >
                          {t.title}
                        </span>
                        <TaskStatusBadge task={t} today={today} />
                      </div>
                      <div
                        className={`mt-0.5 text-sm ${
                          unassigned ? 'font-semibold text-rose-700' : 'text-slate-600'
                        }`}
                      >
                        {unassigned ? '담당자 미배정' : `담당 ${t.assignee}`}
                      </div>
                    </div>
                    {canDirectEdit && onEditTask && (
                      <button
                        type="button"
                        onClick={() => onEditTask(t)}
                        aria-label={`${t.title} 수정`}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 active:bg-slate-100"
                      >
                        <Pencil className="h-4.5 w-4.5" />
                      </button>
                    )}
                    {canDirectEdit && onDeleteTask && (
                      <button
                        type="button"
                        onClick={() => onDeleteTask(t)}
                        aria-label={`${t.title} 삭제`}
                        className="-mr-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-500 active:bg-rose-100"
                      >
                        <Trash2 className="h-4.5 w-4.5" />
                      </button>
                    )}
                  </div>

                  <dl className="mt-1.5 space-y-1 text-sm tabular-nums">
                    {stages.map((s) => {
                      const dday = next?.key === s.key ? getDdayLabel(s.date, today) : null;
                      return (
                        <div key={s.key} className="flex items-baseline gap-2">
                          <dt className="w-14 shrink-0 text-slate-500">{s.label}</dt>
                          <dd
                            className={
                              t.completed || s.date < today ? 'text-slate-500' : 'font-semibold text-slate-900'
                            }
                          >
                            {formatDateDow(s.date)}
                            {s.time && ` ${s.time}까지`}
                            {dday && (
                              <span className="ml-1.5 text-xs font-bold text-rose-700">
                                {dday}
                              </span>
                            )}
                          </dd>
                        </div>
                      );
                    })}
                    {t.feedbackType !== 'none' && t.draftDate && (
                      <div className="flex items-baseline gap-2">
                        <dt className="w-14 shrink-0 text-slate-500">피드백</dt>
                        <dd className="text-slate-900">
                          {t.feedbackType === 'all' ? '전체' : '선택'} · 초안일{' '}
                          {t.feedbackTime || '23:59'}까지
                        </dd>
                      </div>
                    )}
                    {stages.length === 0 && <div className="text-slate-500">상시 / 날짜 미정</div>}
                  </dl>
                  {t.memo && <p className="mt-2 break-words text-sm text-slate-600">{t.memo}</p>}

                  {!canDirectEdit && canRequestEdit && onRequestChange && (
                    <button
                      type="button"
                      onClick={() => onRequestChange(t)}
                      className="mt-3 inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 active:bg-slate-100"
                    >
                      <Send className="h-4 w-4" /> 수정 요청
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
};
