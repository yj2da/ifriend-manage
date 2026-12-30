import type { AppDatabase, MajorEvent, RoleId, TaskItem } from './types';

type VisibilityData = Pick<AppDatabase, 'publishedMonths' | 'editWindows'>;

/**
 * 달을 볼 수 있는지 정합니다. key는 getMonthKey 값입니다.
 * 회장단은 항상, 부장은 공개했거나 수정 요청 기간을 정한 달, 부원은 공개한 달만 봅니다.
 */
export function isMonthVisible(role: RoleId, key: string, data: VisibilityData): boolean {
  if (role === 'president' || data.publishedMonths?.includes(key)) return true;
  return role !== 'member' && data.editWindows.some((w) => w.key === key);
}

const isDateVisible = (role: RoleId, termId: string, date: string | undefined, data: VisibilityData) =>
  Boolean(date) && isMonthVisible(role, `${termId}:${date!.slice(0, 7)}`, data);

/** 볼 수 있는 달에 걸친 주요 일정입니다. */
export function isEventVisible(role: RoleId, ev: MajorEvent, data: VisibilityData): boolean {
  return (
    role === 'president' ||
    isDateVisible(role, ev.termId, ev.date, data) ||
    isDateVisible(role, ev.termId, ev.endDate, data)
  );
}

/** 초안·최종·업로드 중 하나라도 볼 수 있는 달에 있는 업무입니다. 날짜가 없으면 연결된 일정을 따릅니다. */
export function isTaskVisible(
  role: RoleId,
  t: TaskItem,
  data: VisibilityData & Pick<AppDatabase, 'majorEvents'>
): boolean {
  if (role === 'president') return true;
  const dates = [t.draftDate, t.finalDate, t.uploadDate].filter(Boolean);
  if (dates.length > 0) return dates.some((d) => isDateVisible(role, t.termId, d, data));
  const ev = data.majorEvents.find((e) => e.id === t.majorEventId);
  return Boolean(ev && isEventVisible(role, ev, data));
}
