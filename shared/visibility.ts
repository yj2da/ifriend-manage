import { getTaskMonths } from './taskMonths';
import type { AppDatabase, MajorEvent, RoleConfig, RoleId, TaskItem } from './types';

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

/**
 * 볼 수 있는 달에 나오는 업무입니다. 어느 달에도 나오지 않는 업무는 공개할 달이 없으므로
 * 회장단과 그 부서 부장만 봅니다.
 */
export function isTaskVisible(
  auth: Pick<RoleConfig, 'role' | 'department'>,
  t: TaskItem,
  data: VisibilityData & Pick<AppDatabase, 'majorEvents' | 'terms'>
): boolean {
  if (auth.role === 'president') return true;
  const months = getTaskMonths(t, data.terms.find((x) => x.id === t.termId), data.majorEvents);
  if (months.length === 0) return auth.role !== 'member' && auth.department === t.department;
  return months.some((ym) => isMonthVisible(auth.role, `${t.termId}:${ym}`, data));
}
