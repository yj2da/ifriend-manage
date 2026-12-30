import React from 'react';
import { DEPT_META, type TaskItem } from '../../shared/types';
import { formatDateDow } from '../utils/taskStages';

/** 전원 공통 피드백 일정. 어느 부서를 골라도 항상 표시합니다. */
export const FeedbackTable: React.FC<{ items: TaskItem[] }> = ({ items }) => (
  <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
    <div className="flex flex-wrap items-center gap-2.5 border-b border-slate-200 px-5 py-4">
      <span className="h-3 w-3 rounded-full bg-amber-300" />
      <h3 className="text-base font-bold text-slate-900">전원 공통 피드백</h3>
      <span className="text-sm font-medium text-slate-600 tabular-nums">{items.length}건</span>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs text-slate-600">
            {['마감', '구분', '피드백할 업무', '행사'].map((h) => (
              <th key={h} scope="col" className="px-5 py-2.5 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {items.map((t) => (
            <tr key={t.id}>
              <td className="whitespace-nowrap px-5 py-3.5 font-semibold text-slate-900 tabular-nums">
                {formatDateDow(t.draftDate)}{' '}
                <span className="font-normal text-slate-600">{t.feedbackTime || '23:59'}</span>
              </td>
              <td className="whitespace-nowrap px-5 py-3.5">
                <span
                  className={t.feedbackType === 'all' ? 'font-semibold text-amber-800' : 'text-slate-600'}
                >
                  {t.feedbackType === 'all' ? '전체 필수' : '선택'}
                </span>
              </td>
              <td className="px-5 py-3.5 font-semibold text-slate-900">
                {t.title}
                <span className="ml-2 font-normal text-slate-600">
                  {DEPT_META[t.department].name}
                </span>
              </td>
              <td className="px-5 py-3.5 text-slate-700">{t.eventName}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);
