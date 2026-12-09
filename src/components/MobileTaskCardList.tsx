import React from 'react';
import { Pencil, Trash2, Send } from 'lucide-react';
import { DEPT_META, type TaskItem, type WorkDeptId } from '../../shared/types';
import { formatShortDate } from '../../shared/recommender';

interface MobileTaskCardListProps {
  department: WorkDeptId;
  tasks: TaskItem[];
  canDirectEdit: boolean;
  canRequestEdit: boolean;
  onEditTask?: (task: TaskItem) => void;
  onDeleteTask?: (task: TaskItem) => void;
  onRequestChange?: (task: TaskItem) => void;
}

export const MobileTaskCardList: React.FC<MobileTaskCardListProps> = ({
  department,
  tasks,
  canDirectEdit,
  canRequestEdit,
  onEditTask,
  onDeleteTask,
  onRequestChange,
}) => {
  const meta = DEPT_META[department];
  const deptTasks = tasks
    .filter((t) => t.department === department)
    .sort((a, b) => {
      const evCmp = a.eventName.localeCompare(b.eventName, 'ko');
      if (evCmp !== 0) return evCmp;
      const dA = a.draftDate || a.finalDate || '9999-99-99';
      const dB = b.draftDate || b.finalDate || '9999-99-99';
      return dA.localeCompare(dB);
    });

  const grouped: { eventName: string; items: TaskItem[] }[] = [];
  for (const t of deptTasks) {
    const existing = grouped.find((g) => g.eventName === t.eventName);
    if (existing) existing.items.push(t);
    else grouped.push({ eventName: t.eventName, items: [t] });
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <span
            className="h-3.5 w-1.5 rounded-full"
            style={{ backgroundColor: meta.accentHex }}
          />
          <h3 className="text-sm font-extrabold text-slate-900">{meta.name}</h3>
          <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-slate-700 tabular-nums">
            {deptTasks.length}건
          </span>
        </div>
      </div>

      {deptTasks.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white py-8 text-center text-xs text-slate-400">
          등록된 {meta.name} 업무가 없습니다.
        </div>
      ) : (
        grouped.map((group) => (
          <div
            key={group.eventName}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs"
          >
            <div className="border-b border-slate-100 bg-slate-50/90 px-3.5 py-2 text-xs font-extrabold text-slate-800">
              {group.eventName}
            </div>
            <div className="divide-y divide-slate-100">
              {group.items.map((t) => (
                <div key={t.id} className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="break-words text-xs font-bold text-slate-900">{t.title}</div>
                      {t.memo && (
                        <div className="mt-0.5 break-words text-[11px] text-slate-500">{t.memo}</div>
                      )}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        t.assignee === '미배정'
                          ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                          : 'bg-slate-100 text-slate-800'
                      }`}
                    >
                      {t.assignee || '미배정'}
                    </span>
                  </div>

                  {/* Schedule Chips */}
                  <div className="mt-2.5 flex flex-wrap gap-1.5 text-[11px] tabular-nums">
                    {t.draftDate && (
                      <span className="rounded-lg bg-amber-50 px-2 py-1 font-semibold text-amber-900 ring-1 ring-amber-200/70">
                        초안 {formatShortDate(t.draftDate)} ~{t.draftTime || '18:00'}
                      </span>
                    )}
                    {t.feedbackType !== 'none' && t.draftDate && (
                      <span className="rounded-lg bg-orange-50 px-2 py-1 font-semibold text-orange-900 ring-1 ring-orange-200/70">
                        {t.feedbackType === 'all' ? '전체 피드백' : '선택 피드백'} ~
                        {t.feedbackTime || '23:59'}
                      </span>
                    )}
                    {t.finalDate && (
                      <span className="rounded-lg bg-blue-50 px-2 py-1 font-semibold text-blue-900 ring-1 ring-blue-200/70">
                        {t.draftDate ? '최종' : '제출'} {formatShortDate(t.finalDate)} ~
                        {t.finalTime || '23:59'}
                      </span>
                    )}
                    {t.uploadDate && (
                      <span className="rounded-lg bg-emerald-50 px-2 py-1 font-semibold text-emerald-900 ring-1 ring-emerald-200/70">
                        업로드 {formatShortDate(t.uploadDate)}
                      </span>
                    )}
                    {!t.draftDate && !t.finalDate && (
                      <span className="rounded-lg bg-slate-100 px-2 py-1 font-medium text-slate-500">
                        상시 / 날짜 미정
                      </span>
                    )}
                  </div>

                  {/* Action Row */}
                  {(canDirectEdit || canRequestEdit) && (
                    <div className="mt-2.5 flex justify-end gap-1.5 border-t border-slate-100 pt-2">
                      {canDirectEdit && onEditTask && (
                        <button
                          type="button"
                          onClick={() => onEditTask(t)}
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-blue-50 hover:text-blue-700"
                        >
                          <Pencil className="h-3 w-3" /> 수정
                        </button>
                      )}
                      {canDirectEdit && onDeleteTask && (
                        <button
                          type="button"
                          onClick={() => onDeleteTask(t)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3 w-3" /> 삭제
                        </button>
                      )}
                      {!canDirectEdit && canRequestEdit && onRequestChange && (
                        <button
                          type="button"
                          onClick={() => onRequestChange(t)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-200"
                        >
                          <Send className="h-3 w-3" /> 수정 요청
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))
      )}
    </div>
  );
};
