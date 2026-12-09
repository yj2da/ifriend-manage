import React from 'react';
import { Pencil, Trash2, Send } from 'lucide-react';
import { DEPT_META, type TaskItem, type WorkDeptId } from '../../shared/types';
import { formatShortDate } from '../../shared/recommender';

interface TaskListTableProps {
  department: WorkDeptId;
  tasks: TaskItem[];
  canDirectEdit: boolean;
  canRequestEdit: boolean;
  compactForPrint?: boolean;
  onEditTask?: (task: TaskItem) => void;
  onDeleteTask?: (task: TaskItem) => void;
  onRequestChange?: (task: TaskItem) => void;
}

export const TaskListTable: React.FC<TaskListTableProps> = ({
  department,
  tasks,
  canDirectEdit,
  canRequestEdit,
  compactForPrint = false,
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

  const showUploadCol = department === 'pr' || deptTasks.some((t) => Boolean(t.uploadDate));
  const showActions = !compactForPrint && (canDirectEdit || canRequestEdit);

  return (
    <div
      className={`overflow-hidden rounded-2xl bg-white ${
        compactForPrint
          ? 'border border-slate-300'
          : 'border border-slate-200/80'
      }`}
    >
      {/* Minimal Notion/Linear Section Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
        <div className="flex items-center gap-2.5">
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: meta.accentHex }}
          />
          <h3 className="text-[15px] font-bold tracking-tight text-slate-900">
            {meta.name}
          </h3>
          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-500 tabular-nums">
            {deptTasks.length}
          </span>
        </div>
        {!compactForPrint && (
          <span className="text-xs text-slate-400">행사별 업무 및 마감 일정</span>
        )}
      </div>

      {deptTasks.length === 0 ? (
        <div className="py-12 text-center text-sm text-slate-400">
          등록된 {meta.name} 업무가 없습니다.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table
            className={`w-full border-collapse text-left ${
              compactForPrint ? 'text-xs' : 'text-[13px]'
            }`}
          >
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium text-slate-500">
                <th className="px-5 py-2.5 font-medium">행사명</th>
                <th className="px-4 py-2.5 font-medium">업무명</th>
                <th className="px-4 py-2.5 font-medium">담당자</th>
                <th className="px-4 py-2.5 font-medium">날짜</th>
                <th className="px-4 py-2.5 font-medium">제출 시간</th>
                <th className="px-4 py-2.5 font-medium">피드백 마감</th>
                {showUploadCol && <th className="px-4 py-2.5 font-medium">업로드</th>}
                {showActions && (
                  <th className="px-4 py-2.5 text-right font-medium no-print">관리</th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {grouped.map((group) => {
                const totalRows = group.items.reduce(
                  (acc, t) => acc + (t.draftDate && t.finalDate ? 2 : 1),
                  0
                );
                let isFirstRowOfGroup = true;

                return group.items.map((t) => {
                  const hasTwoStages = Boolean(t.draftDate && t.finalDate);
                  const rowsToRender = hasTwoStages
                    ? [
                        {
                          key: `${t.id}-draft`,
                          badge: '초안',
                          date: formatShortDate(t.draftDate),
                          submitTime: t.draftTime || '18:00',
                          feedbackTime:
                            t.feedbackType === 'all'
                              ? `전체 ${t.feedbackTime || '23:59'}`
                              : t.feedbackType === 'optional'
                              ? `선택 ${t.feedbackTime || '23:59'}`
                              : '',
                        },
                        {
                          key: `${t.id}-final`,
                          badge: '최종',
                          date: formatShortDate(t.finalDate),
                          submitTime: t.finalTime || '23:59',
                          feedbackTime: '',
                        },
                      ]
                    : [
                        {
                          key: `${t.id}-single`,
                          badge: '',
                          date: formatShortDate(t.finalDate || t.draftDate),
                          submitTime:
                            t.finalDate || t.draftDate
                              ? t.finalTime || t.draftTime || '23:59'
                              : '',
                          feedbackTime:
                            t.feedbackType === 'all'
                              ? `전체 ${t.feedbackTime || '23:59'}`
                              : t.feedbackType === 'optional'
                              ? `선택 ${t.feedbackTime || '23:59'}`
                              : '',
                        },
                      ];

                  return rowsToRender.map((r, rIdx) => {
                    const renderGroupCell = isFirstRowOfGroup;
                    isFirstRowOfGroup = false;

                    return (
                      <tr
                        key={r.key}
                        className="group transition-colors hover:bg-slate-50/80"
                      >
                        {renderGroupCell && (
                          <td
                            rowSpan={totalRows}
                            className={`border-r border-slate-100 bg-white px-5 py-3 font-semibold text-slate-800 align-top ${
                              compactForPrint ? 'w-44' : 'w-56'
                            }`}
                          >
                            {group.eventName}
                          </td>
                        )}
                        {rIdx === 0 && (
                          <>
                            <td
                              rowSpan={rowsToRender.length}
                              className="px-4 py-3 font-medium text-slate-900 align-middle"
                            >
                              <div className="flex items-center gap-1.5">
                                <span>{t.title}</span>
                                {t.presidentOnly && (
                                  <span className="rounded bg-slate-900 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                                    회장단 전용
                                  </span>
                                )}
                              </div>
                              {t.memo && (
                                <div className="mt-0.5 text-xs font-normal text-slate-400">
                                  {t.memo}
                                </div>
                              )}
                            </td>
                            <td
                              rowSpan={rowsToRender.length}
                              className="px-4 py-3 align-middle"
                            >
                              <span
                                className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                                  t.assignee === '미배정'
                                    ? 'bg-rose-50 text-rose-600'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {t.assignee || '미배정'}
                              </span>
                            </td>
                          </>
                        )}

                        <td className="px-4 py-2.5 font-medium text-slate-800 tabular-nums">
                          <div className="inline-flex items-center gap-1.5">
                            <span>{r.date}</span>
                            {r.badge && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                  r.badge === '초안'
                                    ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/70'
                                    : 'bg-blue-50 text-blue-700 ring-1 ring-blue-200/70'
                                }`}
                              >
                                {r.badge}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-2.5 text-slate-600 tabular-nums">
                          {r.submitTime || <span className="text-slate-300">—</span>}
                        </td>
                        <td className="px-4 py-2.5 tabular-nums">
                          {r.feedbackTime ? (
                            <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-800">
                              {r.feedbackTime}
                            </span>
                          ) : (
                            <span className="text-slate-300">—</span>
                          )}
                        </td>

                        {showUploadCol && rIdx === 0 && (
                          <td
                            rowSpan={rowsToRender.length}
                            className="px-4 py-3 align-middle font-medium text-emerald-700 tabular-nums"
                          >
                            {t.uploadDate ? (
                              formatShortDate(t.uploadDate)
                            ) : (
                              <span className="text-slate-300">—</span>
                            )}
                          </td>
                        )}

                        {showActions && rIdx === 0 && (
                          <td
                            rowSpan={rowsToRender.length}
                            className="px-4 py-3 text-right align-middle no-print"
                          >
                            <div className="inline-flex items-center justify-end gap-1">
                              {canDirectEdit && onEditTask && (
                                <button
                                  type="button"
                                  onClick={() => onEditTask(t)}
                                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-800"
                                  title="수정"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {canDirectEdit && onDeleteTask && (
                                <button
                                  type="button"
                                  onClick={() => onDeleteTask(t)}
                                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                                  title="삭제"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {!canDirectEdit && canRequestEdit && onRequestChange && (
                                <button
                                  type="button"
                                  onClick={() => onRequestChange(t)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 transition hover:bg-amber-100"
                                  title="수정 요청"
                                >
                                  <Send className="h-3 w-3" />
                                  수정 요청
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  });
                });
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
