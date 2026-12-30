import type { MajorEvent, RecommendationRule, TaskItem } from './types';

export function addDays(dateStr: string, offsetDays: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatShortDate(dateStr?: string): string {
  if (!dateStr) return '-';
  const parts = dateStr.split('-');
  if (parts.length !== 3) return dateStr;
  return `${Number(parts[1])}/${Number(parts[2])}`;
}

export function getMonthKey(termId: string, year: number, month: number): string {
  return `${termId}:${year}-${String(month).padStart(2, '0')}`;
}

export function deriveShortTag(event: Pick<MajorEvent, 'title' | 'type' | 'shortTag' | 'date'>): string {
  if (event.shortTag) return event.shortTag;
  const monthMatch = event.title.match(/(\d{1,2})\s*월/);
  const monthNum = monthMatch ? monthMatch[1] : String(Number(event.date.split('-')[1]));
  if (event.type === 'regular_event') return `${monthNum}정`;
  if (event.type === 'small_group') return `${monthNum}소`;
  return event.title.slice(0, 6);
}

export function generateRecommendedTasks(
  event: MajorEvent,
  rules: RecommendationRule[]
): Omit<TaskItem, 'id'>[] {
  if (event.type !== 'regular_event' && event.type !== 'small_group') {
    return [];
  }

  const applicable = rules.filter((r) => r.enabled && r.eventType === event.type);
  const eventDisplayName = getEventDisplayName(event);
  const shortTag = deriveShortTag(event);

  return applicable.map((rule) => {
    const anchorDate =
      rule.anchor === 'end' ? event.endDate || event.date : event.date;

    const draftDate =
      !rule.isNoDate && rule.draftOffsetDays !== undefined
        ? addDays(anchorDate, rule.draftOffsetDays)
        : undefined;
    const finalDate =
      !rule.isNoDate && rule.finalOffsetDays !== undefined
        ? addDays(anchorDate, rule.finalOffsetDays)
        : undefined;
    const uploadDate =
      !rule.isNoDate && rule.uploadOffsetDays !== undefined
        ? addDays(anchorDate, rule.uploadOffsetDays)
        : undefined;

    return {
      termId: event.termId,
      majorEventId: event.id,
      eventName: eventDisplayName,
      shortEventTag: shortTag,
      department: rule.department,
      title: rule.title,
      assignee: rule.defaultAssignee || '미배정',
      draftDate,
      draftTime: draftDate ? rule.draftTime || '18:00' : undefined,
      feedbackType: rule.feedbackType,
      feedbackTime:
        rule.feedbackType !== 'none' ? rule.feedbackTime || '23:59' : undefined,
      finalDate,
      finalTime: finalDate ? rule.finalTime || '23:59' : undefined,
      uploadDate,
      uploadNote: rule.uploadNote,
      completed: false,
    };
  });
}

function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function getEventDisplayName(event: Pick<MajorEvent, 'title' | 'location'>): string {
  return event.location ? `${event.title} (${event.location})` : event.title;
}

/**
 * 주요 일정이 바뀌면 연결된 업무의 행사 이름을 맞추고, moveDates면 날짜도 같은 일수만큼 옮깁니다.
 * 마감일 기준으로 추천된 업무는 마감일이 옮겨진 만큼 움직입니다.
 */
export function applyMajorEventChange(
  before: MajorEvent,
  after: MajorEvent,
  tasks: TaskItem[],
  rules: RecommendationRule[],
  moveDates: boolean
): TaskItem[] {
  const startShift = daysBetween(before.date, after.date);
  const endShift = daysBetween(before.endDate || before.date, after.endDate || after.date);
  return tasks.map((t) => {
    if (t.majorEventId !== before.id) return t;
    const next = { ...t };
    if (t.eventName === getEventDisplayName(before)) next.eventName = getEventDisplayName(after);
    else if (t.eventName === before.title) next.eventName = after.title;
    if (t.shortEventTag === deriveShortTag(before)) next.shortEventTag = deriveShortTag(after);
    if (moveDates) {
      const rule = rules.find(
        (r) => r.eventType === before.type && r.department === t.department && r.title === t.title
      );
      const shift = rule?.anchor === 'end' ? endShift : startShift;
      if (t.draftDate) next.draftDate = addDays(t.draftDate, shift);
      if (t.finalDate) next.finalDate = addDays(t.finalDate, shift);
      if (t.uploadDate) next.uploadDate = addDays(t.uploadDate, shift);
    }
    return next;
  });
}

export function getMonthCalendarDays(year: number, month: number): (string | null)[] {
  const firstDay = new Date(year, month - 1, 1);
  const lastDate = new Date(year, month, 0).getDate();
  const startDow = firstDay.getDay(); // 0 = Sun

  const cells: (string | null)[] = [];
  for (let i = 0; i < startDow; i++) {
    cells.push(null);
  }
  for (let d = 1; d <= lastDate; d++) {
    cells.push(`${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

export function isDateInRange(dateStr: string, startDate: string, endDate?: string): boolean {
  if (!endDate) return dateStr === startDate;
  return dateStr >= startDate && dateStr <= endDate;
}
