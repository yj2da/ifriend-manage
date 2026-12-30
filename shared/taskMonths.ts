import type { MajorEvent, TaskItem, Term } from './types';

/**
 * 업무가 나오는 달("YYYY-MM")입니다. 날짜가 없거나 모두 학기 밖이면 연결된 주요 일정의 달을 따릅니다.
 * 빈 배열이면 어느 달에도 나오지 않으므로 '달력에 없는 업무'에 따로 보여 줍니다.
 */
export function getTaskMonths(
  t: TaskItem,
  term: Term | undefined,
  majorEvents: MajorEvent[]
): string[] {
  if (!term) return [];
  const inTerm = (dates: (string | undefined)[]) =>
    dates
      .map((d) => d?.slice(0, 7) || '')
      .filter((ym) => term.months.some((m) => ym === `${term.year}-${String(m).padStart(2, '0')}`));
  const own = inTerm([t.draftDate, t.finalDate, t.uploadDate]);
  if (own.length > 0 && (t.draftDate || t.finalDate)) return own;
  const ev = majorEvents.find((e) => e.id === t.majorEventId);
  return ev ? [...own, ...inTerm([ev.date, ev.endDate])] : own;
}
