import { DEPT_META, type DeptId, type MajorEvent, type Member, type TaskItem } from '../../shared/types';
import { isDateInRange } from '../../shared/recommender';

export type CalendarCellTone = 'default' | 'meeting' | 'event' | 'feedback' | 'exam' | 'upload';

export interface CalendarEntry {
  id: string;
  date: string;
  label: string;
  subLabel?: string;
  tone: CalendarCellTone;
  task?: TaskItem;
  majorEvent?: MajorEvent;
  stage?: 'draft' | 'final' | 'feedback' | 'upload' | 'event' | 'birthday';
}

export function buildCalendarEntriesForMonth(
  year: number,
  month: number,
  deptId: DeptId,
  majorEvents: MajorEvent[],
  tasks: TaskItem[],
  members: Member[],
  feedbackSourceTasks?: TaskItem[]
): Record<string, CalendarEntry[]> {
  const map: Record<string, CalendarEntry[]> = {};
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;

  const push = (date: string, entry: CalendarEntry) => {
    if (!date.startsWith(monthPrefix)) return;
    if (!map[date]) map[date] = [];
    map[date].push(entry);
  };

  // 1. Major Events (정규행사, 정규회의, 시험기간, 소모임 시작/마감, 특수행사)
  const lastDay = new Date(year, month, 0).getDate();
  for (const ev of majorEvents) {
    if (ev.type === 'small_group') {
      // 소모임은 전원/홍보/관번 달력에 시작/마감 표시
      if (deptId === 'all' || deptId === 'pr' || deptId === 'translation') {
        push(ev.date, {
          id: `ev-s-${ev.id}`,
          date: ev.date,
          label: `- ${ev.title} 시작`,
          tone: 'event',
          majorEvent: ev,
          stage: 'event',
        });
        if (ev.endDate) {
          push(ev.endDate, {
            id: `ev-e-${ev.id}`,
            date: ev.endDate,
            label: `- ${ev.title} 마감`,
            tone: 'event',
            majorEvent: ev,
            stage: 'event',
          });
        }
      }
      continue;
    }

    if (deptId !== 'all' && !ev.showOnAllDepts) continue;

    if (ev.type === 'exam' && ev.endDate) {
      for (let d = 1; d <= lastDay; d++) {
        const ds = `${monthPrefix}${String(d).padStart(2, '0')}`;
        if (isDateInRange(ds, ev.date, ev.endDate)) {
          push(ds, {
            id: `ev-${ev.id}-${ds}`,
            date: ds,
            label: ds === ev.date ? `< ${ev.title} >` : '',
            tone: 'exam',
            majorEvent: ev,
            stage: 'event',
          });
        }
      }
    } else {
      const tone: CalendarCellTone =
        ev.type === 'meeting'
          ? 'meeting'
          : ev.type === 'exam'
          ? 'exam'
          : 'event';
      push(ev.date, {
        id: `ev-${ev.id}`,
        date: ev.date,
        label: `- ${ev.title}`,
        subLabel: ev.location ? `[ ${ev.location} ]` : undefined,
        tone,
        majorEvent: ev,
        stage: 'event',
      });
    }
  }

  // 2. Universal Feedback Schedules (전원 공통 피드백 — 모든 부서 달력에 고정 표시!)
  const fbSource = feedbackSourceTasks || tasks;
  for (const t of fbSource) {
    if (t.feedbackType !== 'none' && t.draftDate) {
      const tag = t.shortEventTag ? `${t.shortEventTag} ` : '';
      const prefix = t.feedbackType === 'all' ? '[전체]' : '[선택]';
      push(t.draftDate, {
        id: `fb-${t.id}`,
        date: t.draftDate,
        label: `${prefix} ${tag}${t.title} 피드백`,
        subLabel: `~${t.feedbackTime || '23:59'} · 전원`,
        tone: 'feedback',
        task: t,
        stage: 'feedback',
      });
    }
  }

  // 3. Department-specific Tasks
  if (deptId !== 'all') {
    for (const t of tasks) {
      if (t.department !== deptId) continue;
      const tag = t.shortEventTag ? `${t.shortEventTag} ` : '';
      const deptShort = DEPT_META[t.department].shortName;

      if (t.draftDate) {
        push(t.draftDate, {
          id: `dr-${t.id}`,
          date: t.draftDate,
          label: `[${deptShort}] ${tag}${t.title} (초안)`,
          subLabel: `~${t.draftTime || '18:00'}${t.assignee && t.assignee !== '미배정' ? ` · ${t.assignee}` : ''}`,
          tone: 'feedback',
          task: t,
          stage: 'draft',
        });
      }
      if (t.finalDate) {
        const suffix = t.draftDate ? ' (최종)' : '';
        push(t.finalDate, {
          id: `fn-${t.id}`,
          date: t.finalDate,
          label: `[${deptShort}] ${tag}${t.title}${suffix}`,
          subLabel: `~${t.finalTime || '23:59'}${t.assignee && t.assignee !== '미배정' ? ` · ${t.assignee}` : ''}`,
          tone: 'feedback',
          task: t,
          stage: 'final',
        });
      }
      if (t.uploadDate) {
        push(t.uploadDate, {
          id: `up-${t.id}`,
          date: t.uploadDate,
          label: `- ${tag}${t.title} 업로드`,
          subLabel: t.uploadNote ? `> ${t.uploadNote}` : undefined,
          tone: 'upload',
          task: t,
          stage: 'upload',
        });
      }
    }
  }

  return map;
}

export function getDominantCellBg(entries: CalendarEntry[] | undefined): string {
  if (!entries || entries.length === 0) return 'bg-white';
  if (entries.some((e) => e.tone === 'exam')) return 'bg-rose-200/80';
  if (entries.some((e) => e.tone === 'event')) return 'bg-sky-100/90';
  if (entries.some((e) => e.tone === 'meeting')) return 'bg-violet-100/80';
  if (entries.some((e) => e.tone === 'feedback')) return 'bg-amber-50/90';
  if (entries.some((e) => e.tone === 'upload')) return 'bg-emerald-50/70';
  return 'bg-white';
}

export function getTasksForMonth(
  tasks: TaskItem[],
  year: number,
  month: number,
  majorEvents: MajorEvent[]
): TaskItem[] {
  const monthPrefix = `${year}-${String(month).padStart(2, '0')}-`;
  const monthEventIds = new Set(
    majorEvents
      .filter((e) => e.date.startsWith(monthPrefix) || (e.endDate && e.endDate.startsWith(monthPrefix)))
      .map((e) => e.id)
  );

  return tasks.filter((t) => {
    if (t.draftDate?.startsWith(monthPrefix)) return true;
    if (t.finalDate?.startsWith(monthPrefix)) return true;
    if (t.uploadDate?.startsWith(monthPrefix)) return true;
    if (!t.draftDate && !t.finalDate && t.majorEventId && monthEventIds.has(t.majorEventId)) {
      return true;
    }
    return false;
  });
}

export type EntryKind = 'event' | 'meeting' | 'feedback' | 'task' | 'upload' | 'exam';

export function getEntryKind(entry: CalendarEntry): EntryKind {
  if (entry.stage === 'draft' || entry.stage === 'final') return 'task';
  return entry.tone === 'default' ? 'feedback' : entry.tone;
}

/** 달력(PC·모바일·인쇄)과 범례가 함께 쓰는 일정 종류별 색상 */
export const ENTRY_STYLES: Record<
  EntryKind,
  { name: string; dot: string; pill: string; badge: string; sub: string }
> = {
  event: {
    name: '행사·소모임',
    dot: 'bg-sky-300',
    pill: 'bg-sky-200 text-sky-950',
    badge: 'text-sky-900',
    sub: 'text-sky-900',
  },
  meeting: {
    name: '회의',
    dot: 'bg-violet-300',
    pill: 'bg-violet-100 text-violet-950',
    badge: 'text-violet-800',
    sub: 'text-violet-800',
  },
  feedback: {
    name: '전원 피드백',
    dot: 'bg-amber-300',
    pill: 'bg-amber-100/70 text-slate-900',
    badge: 'text-amber-800',
    sub: 'text-slate-600',
  },
  task: {
    name: '부서 업무',
    dot: 'bg-slate-300',
    pill: 'bg-slate-100 text-slate-900',
    badge: 'text-slate-600',
    sub: 'text-slate-600',
  },
  upload: {
    name: '업로드',
    dot: 'bg-emerald-300',
    pill: 'bg-emerald-100/70 text-slate-900',
    badge: 'text-emerald-800',
    sub: 'text-slate-600',
  },
  exam: {
    name: '시험 기간',
    dot: 'bg-rose-300',
    pill: 'bg-rose-100 text-rose-900',
    badge: 'text-rose-800',
    sub: 'text-rose-900',
  },
};

/** 일정을 눌렀을 때 할 일. 업무는 onSelectTask, 주요 일정은 onSelectEvent로 넘깁니다. */
export function getEntryAction(
  { task, majorEvent }: CalendarEntry,
  onSelectTask?: (task: TaskItem) => void,
  onSelectEvent?: (event: MajorEvent) => void
): (() => void) | undefined {
  if (task) return onSelectTask && (() => onSelectTask(task));
  if (majorEvent) return onSelectEvent && (() => onSelectEvent(majorEvent));
  return undefined;
}

/** 달력에 보여 줄 문구를 구분(badge)·이름(text)·보조 정보(sub)로 나눕니다. */
export function describeEntry(entry: CalendarEntry): { badge?: string; text: string; sub?: string } {
  const t = entry.task;
  if (t) {
    const name = `${t.shortEventTag ? `${t.shortEventTag} ` : ''}${t.title}`;
    const withAssignee = (time: string) =>
      `${time}까지${t.assignee && t.assignee !== '미배정' ? ` · ${t.assignee}` : ''}`;
    switch (entry.stage) {
      case 'feedback':
        return {
          badge: t.feedbackType === 'all' ? '전체' : '선택',
          text: `${name} 피드백`,
          sub: `${t.feedbackTime || '23:59'}까지`,
        };
      case 'draft':
        return { badge: '초안', text: name, sub: withAssignee(t.draftTime || '18:00') };
      case 'final':
        return {
          badge: t.draftDate ? '최종' : '제출',
          text: name,
          sub: withAssignee(t.finalTime || '23:59'),
        };
      case 'upload':
        return { badge: '업로드', text: name, sub: t.uploadNote || undefined };
    }
  }
  return {
    text: entry.label.replace(/^- /, '').replace(/^< (.*) >$/, '$1'),
    sub: entry.subLabel ? entry.majorEvent?.location : undefined,
  };
}
