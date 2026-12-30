export type DeptId =
  | 'all'
  | 'president'
  | 'planning'
  | 'pr'
  | 'admin'
  | 'translation'
  | 'mission';

export type WorkDeptId = Exclude<DeptId, 'all'>;

export type RoleId =
  | 'president'
  | 'dept_planning'
  | 'dept_pr'
  | 'dept_admin'
  | 'dept_translation'
  | 'dept_mission'
  | 'member';

export interface RoleConfig {
  role: RoleId;
  label: string;
  department: DeptId;
  pin: string;
}

export interface Term {
  id: string;
  name: string; // e.g., "27기"
  year: number; // e.g., 2026
  semester: 1 | 2; // 1학기 (1~6월), 2학기 (8~12월)
  months: number[];
}

export interface Member {
  id: string;
  termId: string;
  name: string;
  department: WorkDeptId | 'president';
  roleLabel?: string; // e.g. "부장", "부원", "회장"
  birthday?: string; // "MM-DD"
}

export type MajorEventType =
  | 'regular_event'
  | 'small_group'
  | 'meeting'
  | 'exam'
  | 'special';

export interface MajorEvent {
  id: string;
  termId: string;
  type: MajorEventType;
  title: string; // e.g., "11월 정규행사", "11월 소모임", "정규 회의"
  shortTag?: string; // e.g., "11정", "11소"
  date: string; // YYYY-MM-DD (start date)
  endDate?: string; // YYYY-MM-DD (for multi-day like small_group or exam)
  location?: string; // e.g., "대강당", "대학 극장"
  notes?: string;
  showOnAllDepts?: boolean;
  presidentOnly?: boolean;
}

export type FeedbackType = 'none' | 'all' | 'optional';

export interface TaskItem {
  id: string;
  termId: string;
  majorEventId?: string;
  eventName: string; // e.g., "11월 정규행사 (대강당)"
  shortEventTag?: string; // e.g., "11정", "11소"
  department: WorkDeptId;
  title: string; // e.g., "기획안", "PPT", "현수막"
  assignee: string; // e.g., "도환", "전원", "미배정"
  draftDate?: string; // YYYY-MM-DD
  draftTime?: string; // "18:00"
  feedbackType: FeedbackType;
  feedbackTime?: string; // "23:59"
  finalDate?: string; // YYYY-MM-DD
  finalTime?: string; // "23:59"
  uploadDate?: string; // YYYY-MM-DD
  uploadNote?: string; // e.g., "인스타, 참가자, 유학생방"
  memo?: string;
  completed?: boolean;
  presidentOnly?: boolean;
}

export interface RecommendationRule {
  id: string;
  eventType: 'regular_event' | 'small_group';
  department: WorkDeptId;
  title: string;
  anchor: 'start' | 'end'; // start = event.date, end = event.endDate || event.date
  isNoDate?: boolean; // e.g., 구매 담당
  draftOffsetDays?: number; // negative = before anchor, positive = after
  draftTime?: string;
  feedbackType: FeedbackType;
  feedbackTime?: string;
  finalOffsetDays?: number;
  finalTime?: string;
  uploadOffsetDays?: number;
  uploadNote?: string;
  defaultAssignee?: string;
  enabled: boolean;
}

export interface EditWindow {
  key: string; // `${termId}:${year}-${String(month).padStart(2,'0')}`
  termId: string;
  year: number;
  month: number;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  forceOpen?: boolean;
  note?: string;
}

export interface ChangeRequest {
  id: string;
  termId: string;
  department: WorkDeptId;
  requestedByRole: RoleId;
  requestedByLabel: string;
  action: 'create' | 'update' | 'delete';
  targetTaskId?: string;
  beforeSnapshot?: TaskItem;
  proposedData?: Partial<TaskItem>;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  reviewedAt?: string;
  reviewNote?: string;
}

export interface AppDatabase {
  terms: Term[];
  activeTermId: string;
  roles: RoleConfig[];
  initialPinSetupDone?: boolean;
  members: Member[];
  majorEvents: MajorEvent[];
  tasks: TaskItem[];
  rules: RecommendationRule[];
  editWindows: EditWindow[];
  /** 부원까지 공개한 달. getMonthKey 값이며, 없으면 비공개입니다. */
  publishedMonths?: string[];
  changeRequests: ChangeRequest[];
}

export const DEPT_META: Record<
  DeptId,
  {
    id: DeptId;
    name: string;
    shortName: string;
    badgeBg: string;
    badgeText: string;
    headerBg: string;
    accentHex: string;
  }
> = {
  all: {
    id: 'all',
    name: '전원',
    shortName: '전체',
    badgeBg: 'bg-amber-100',
    badgeText: 'text-amber-900',
    headerBg: 'bg-amber-500',
    accentHex: '#FBD58A',
  },
  president: {
    id: 'president',
    name: '회장단',
    shortName: '회장',
    badgeBg: 'bg-slate-200',
    badgeText: 'text-slate-900',
    headerBg: 'bg-slate-900',
    accentHex: '#A9A5C0',
  },
  planning: {
    id: 'planning',
    name: '기획부',
    shortName: '기획',
    badgeBg: 'bg-blue-100',
    badgeText: 'text-blue-900',
    headerBg: 'bg-blue-600',
    accentHex: '#A6D2F7',
  },
  pr: {
    id: 'pr',
    name: '홍보부',
    shortName: '홍보',
    badgeBg: 'bg-pink-100',
    badgeText: 'text-pink-900',
    headerBg: 'bg-pink-600',
    accentHex: '#F9AFC0',
  },
  admin: {
    id: 'admin',
    name: '행정부',
    shortName: '행정',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-900',
    headerBg: 'bg-emerald-600',
    accentHex: '#9FE0C6',
  },
  translation: {
    id: 'translation',
    name: '관리번역부',
    shortName: '관번',
    badgeBg: 'bg-purple-100',
    badgeText: 'text-purple-900',
    headerBg: 'bg-purple-600',
    accentHex: '#C8BDFB',
  },
  mission: {
    id: 'mission',
    name: '미션 총괄',
    shortName: '미션',
    badgeBg: 'bg-orange-100',
    badgeText: 'text-orange-900',
    headerBg: 'bg-orange-500',
    accentHex: '#FFC09F',
  },
};

export const WORK_DEPTS: WorkDeptId[] = [
  'planning',
  'pr',
  'admin',
  'translation',
  'mission',
];

export const ALL_WORK_DEPTS: WorkDeptId[] = [
  'president',
  'planning',
  'pr',
  'admin',
  'translation',
  'mission',
];
