import type { TaskItem } from './types';

/** 업무 입력 창에서 고칠 수 있는 항목. 요청함에 보여 주고, 수락하면 그대로 반영합니다. */
export const TASK_FIELDS = [
  ['eventName', '행사명'],
  ['shortEventTag', '달력 약어'],
  ['department', '부서'],
  ['title', '업무명'],
  ['assignee', '담당자'],
  ['draftDate', '초안일'],
  ['draftTime', '초안 마감'],
  ['feedbackType', '피드백'],
  ['feedbackTime', '피드백 마감'],
  ['finalDate', '최종/제출일'],
  ['finalTime', '제출 마감'],
  ['uploadDate', '업로드일'],
  ['uploadNote', '업로드 채널'],
  ['memo', '메모'],
] as const satisfies readonly (readonly [keyof TaskItem, string])[];

export type TaskField = (typeof TASK_FIELDS)[number][0];

/** 비어 있는 값과 기본값을 맞춰, 실제로 바뀐 항목만 비교되게 합니다. */
export function getTaskField(t: Partial<TaskItem>, field: TaskField): string {
  if (field === 'draftTime') return t.draftDate ? t.draftTime || '18:00' : '';
  if (field === 'finalTime') return t.finalDate ? t.finalTime || '23:59' : '';
  if (field === 'feedbackType') return t.feedbackType || 'none';
  if (field === 'feedbackTime') {
    return getTaskField(t, 'feedbackType') === 'none' ? '' : t.feedbackTime || '23:59';
  }
  if (field === 'assignee') return t.assignee || '미배정';
  return t[field] || '';
}

export function getChangedFields(before: Partial<TaskItem>, after: Partial<TaskItem>): TaskField[] {
  return TASK_FIELDS.map(([field]) => field).filter(
    (field) => getTaskField(before, field) !== getTaskField(after, field)
  );
}

/** source의 값을 옮깁니다. 비어 있으면 지웁니다. */
export function copyTaskFields(
  target: TaskItem,
  source: Partial<TaskItem>,
  fields: readonly TaskField[]
): TaskItem {
  const next: Record<string, unknown> = { ...target };
  for (const field of fields) {
    const value = getTaskField(source, field);
    if (value) next[field] = value;
    else delete next[field];
  }
  return next as unknown as TaskItem;
}
