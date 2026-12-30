import React from 'react';
import { DEPT_META, type TaskItem } from '../../shared/types';
import { formatDateDow, getTaskStages } from '../utils/taskStages';
import { BTN, Modal } from './ui';

interface TaskDetailModalProps {
  task: TaskItem;
  /** 수정할 수 없는 이유 등 덧붙일 안내 */
  note?: string;
  onClose: () => void;
}

/** 수정 권한이 없는 사람이 업무를 눌렀을 때 보여 주는 읽기 전용 창 */
export const TaskDetailModal: React.FC<TaskDetailModalProps> = ({ task: t, note, onClose }) => {
  const rows: [string, string][] = [
    ['행사', t.eventName],
    ['부서', DEPT_META[t.department].name],
    ['담당자', t.assignee || '미배정'],
    ...getTaskStages(t).map((s): [string, string] => [
      s.label,
      `${formatDateDow(s.date)}${s.time ? ` ${s.time}까지` : ''}`,
    ]),
  ];
  if (t.feedbackType !== 'none' && t.draftDate) {
    rows.push([
      '피드백',
      `${t.feedbackType === 'all' ? '모두 필수' : '원하는 사람만'} · ${formatDateDow(t.draftDate)} ${
        t.feedbackTime || '23:59'
      }까지`,
    ]);
  }
  if (t.uploadNote) rows.push(['업로드 채널', t.uploadNote]);
  if (t.memo) rows.push(['메모', t.memo]);
  if (t.completed) rows.push(['상태', '완료']);

  return (
    <Modal
      title={t.title}
      size="sm"
      onClose={onClose}
      footer={
        <button type="button" onClick={onClose} className={BTN.secondary}>
          닫기
        </button>
      }
    >
      <dl className="space-y-2.5 text-sm">
        {rows.map(([label, value]) => (
          <div key={label} className="flex gap-3">
            <dt className="w-24 shrink-0 text-slate-600">{label}</dt>
            <dd className="min-w-0 break-words font-semibold text-slate-900">{value}</dd>
          </div>
        ))}
      </dl>
      {note && <p className="break-keep rounded-lg bg-slate-100 px-3.5 py-2.5 text-sm text-slate-700">{note}</p>}
    </Modal>
  );
};
