import type { TaskItem } from '../../shared/types';
import { formatShortDate } from '../../shared/recommender';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export function formatDateDow(dateStr?: string): string {
  if (!dateStr) return '-';
  const dow = WEEKDAYS[new Date(`${dateStr}T00:00:00`).getDay()];
  return dow ? `${formatShortDate(dateStr)} (${dow})` : formatShortDate(dateStr);
}

export interface TaskStage {
  key: 'draft' | 'final' | 'upload';
  label: string;
  date: string;
  time?: string;
}

export function getTaskStages(t: TaskItem): TaskStage[] {
  const stages: TaskStage[] = [];
  if (t.draftDate) {
    stages.push({ key: 'draft', label: '초안', date: t.draftDate, time: t.draftTime || '18:00' });
  }
  if (t.finalDate) {
    stages.push({
      key: 'final',
      label: t.draftDate ? '최종' : '제출',
      date: t.finalDate,
      time: t.finalTime || '23:59',
    });
  }
  if (t.uploadDate) stages.push({ key: 'upload', label: '업로드', date: t.uploadDate });
  return stages;
}

/** 오늘 이후 가장 가까운 단계. 모두 지났으면 undefined. */
export function getNextStage(t: TaskItem, today?: string): TaskStage | undefined {
  if (!today || t.completed) return undefined;
  return getTaskStages(t)
    .filter((s) => s.date >= today)
    .sort((a, b) => a.date.localeCompare(b.date))[0];
}

/** 완료 체크를 쓰기 시작한 날. 그전 업무는 완료 기록이 없으므로 지연으로 보지 않습니다. */
const COMPLETION_SINCE = '2027-01-01';

/** 마지막 단계까지 지났는데 완료로 표시되지 않은 업무입니다. */
export function isTaskOverdue(t: TaskItem, today: string): boolean {
  const due = getTaskStages(t).map((s) => s.date).sort().pop();
  return !t.completed && Boolean(due && due < today && due >= COMPLETION_SINCE);
}

/** 완료되지 않은 업무 중 마감 전이거나, 날짜가 없거나, 지연된 업무입니다. */
export function isTaskRemaining(t: TaskItem, today: string): boolean {
  if (t.completed) return false;
  const stages = getTaskStages(t);
  return stages.length === 0 || stages.some((s) => s.date >= today) || isTaskOverdue(t, today);
}

/** 일주일 안으로 다가온 날짜만 D-day로 표시합니다. */
export function getDdayLabel(dateStr: string, today: string): string | null {
  const days = Math.round((Date.parse(dateStr) - Date.parse(today)) / 86_400_000);
  if (days < 0 || days > 7) return null;
  return days === 0 ? '오늘' : `D-${days}`;
}

export function groupTasksByEvent(tasks: TaskItem[]): { eventName: string; items: TaskItem[] }[] {
  const firstDate = (t: TaskItem) => t.draftDate || t.finalDate || '9999-99-99';
  const sorted = [...tasks].sort(
    (a, b) =>
      a.eventName.localeCompare(b.eventName, 'ko') || firstDate(a).localeCompare(firstDate(b))
  );
  const groups: { eventName: string; items: TaskItem[] }[] = [];
  for (const t of sorted) {
    const last = groups[groups.length - 1];
    if (last?.eventName === t.eventName) last.items.push(t);
    else groups.push({ eventName: t.eventName, items: [t] });
  }
  return groups;
}
