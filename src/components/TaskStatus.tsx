import React from 'react';
import { Check } from 'lucide-react';
import type { TaskItem } from '../../shared/types';
import { isTaskOverdue } from '../utils/taskStages';

/** 누르면 완료와 미완료를 바꾸는 동그란 체크 버튼 */
export const CompleteButton: React.FC<{
  task: TaskItem;
  onToggle: (task: TaskItem) => void;
  className: string;
}> = ({ task, onToggle, className }) => (
  <button
    type="button"
    role="checkbox"
    aria-checked={Boolean(task.completed)}
    aria-label={`${task.title} 완료`}
    title={task.completed ? '완료 취소' : '완료로 표시'}
    onClick={(e) => {
      e.stopPropagation();
      onToggle(task);
    }}
    className={`flex shrink-0 items-center justify-center rounded-full ${className}`}
  >
    <span
      className={`flex h-5.5 w-5.5 items-center justify-center rounded-full border-2 ${
        task.completed
          ? 'border-indigo-600 bg-indigo-600 text-white'
          : 'border-slate-400 bg-white hover:border-indigo-600'
      }`}
    >
      {task.completed && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
    </span>
  </button>
);

export const TaskStatusBadge: React.FC<{ task: TaskItem; today: string }> = ({ task, today }) => {
  if (task.completed) {
    return (
      <span className="shrink-0 whitespace-nowrap rounded bg-emerald-100 px-1.5 text-xs font-bold text-emerald-900">
        완료
      </span>
    );
  }
  if (!isTaskOverdue(task, today)) return null;
  return (
    <span className="shrink-0 whitespace-nowrap rounded bg-rose-100 px-1.5 text-xs font-bold text-rose-800">
      지연
    </span>
  );
};
