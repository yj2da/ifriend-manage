import type {
  AppDatabase,
  ChangeRequest,
  EditWindow,
  MajorEvent,
  Member,
  RecommendationRule,
  RoleConfig,
  RoleId,
  TaskItem,
  Term,
} from '../shared/types';

export interface AuthSession {
  role: RoleId;
  label: string;
  department: RoleConfig['department'];
  pin: string;
  memberName?: string;
  memberDepartment?: RoleConfig['department'];
}

export interface ServerState extends AppDatabase {
  serverToday: string;
}

export class ApiError extends Error {
  /** HTTP 상태 코드. 서버에 닿지 못했으면 0입니다. */
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(
  url: string,
  options: RequestInit = {},
  session?: AuthSession | null
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (session) {
    headers['x-role'] = session.role;
    headers['x-pin'] = session.pin;
  }
  let res: Response;
  try {
    res = await fetch(url, { ...options, headers });
  } catch {
    throw new ApiError(0, '서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주세요.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, (data as { error?: string }).error || `요청 실패 (${res.status})`);
  }
  return data as T;
}

export const api = {
  getState: (session?: AuthSession | null) =>
    request<ServerState>('/api/state', {}, session),

  /** 부원은 이름도 함께 보냅니다. */
  login: (role: RoleId, pin: string, name?: string) =>
    request<AuthSession>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ role, pin, name }),
    }),

  createTerm: (
    payload: { name: string; year: number; semester: 1 | 2 },
    session: AuthSession
  ) =>
    request<Term>(
      '/api/terms',
      { method: 'POST', body: JSON.stringify(payload) },
      session
    ),

  createMajorEvent: (
    event: Omit<MajorEvent, 'id'>,
    recommendedTasks: Omit<TaskItem, 'id'>[],
    session: AuthSession
  ) =>
    request<{ event: MajorEvent; tasks: TaskItem[] }>(
      '/api/major-events',
      { method: 'POST', body: JSON.stringify({ event, recommendedTasks }) },
      session
    ),

  updateMajorEvent: (
    id: string,
    event: Omit<MajorEvent, 'id' | 'termId'>,
    moveTasks: boolean,
    session: AuthSession
  ) =>
    request<MajorEvent>(
      `/api/major-events/${id}`,
      { method: 'PUT', body: JSON.stringify({ event, moveTasks }) },
      session
    ),

  adoptMonthBundle: (
    termId: string,
    events: Omit<MajorEvent, 'id' | 'termId'>[],
    tasks: Omit<TaskItem, 'id' | 'termId'>[],
    session: AuthSession
  ) =>
    request<{ events: MajorEvent[]; tasks: TaskItem[] }>(
      '/api/adopt-month-bundle',
      { method: 'POST', body: JSON.stringify({ termId, events, tasks }) },
      session
    ),

  deleteTerm: (id: string, session: AuthSession) =>
    request<{ ok: boolean }>(`/api/terms/${id}`, { method: 'DELETE' }, session),

  deleteMajorEvent: (id: string, deleteTasks: boolean, session: AuthSession) =>
    request<{ ok: boolean }>(
      `/api/major-events/${id}?deleteTasks=${deleteTasks ? 'true' : 'false'}`,
      { method: 'DELETE' },
      session
    ),

  createTask: (task: Omit<TaskItem, 'id'>, session: AuthSession) =>
    request<TaskItem>(
      '/api/tasks',
      { method: 'POST', body: JSON.stringify(task) },
      session
    ),

  updateTask: (id: string, patch: Partial<TaskItem>, session: AuthSession) =>
    request<TaskItem>(
      `/api/tasks/${id}`,
      { method: 'PUT', body: JSON.stringify(patch) },
      session
    ),

  setTaskCompleted: (id: string, completed: boolean, session: AuthSession) =>
    request<TaskItem>(
      `/api/tasks/${id}/completed`,
      { method: 'PUT', body: JSON.stringify({ completed }) },
      session
    ),

  deleteTask: (id: string, session: AuthSession) =>
    request<{ ok: boolean }>(
      `/api/tasks/${id}`,
      { method: 'DELETE' },
      session
    ),

  saveEditWindow: (win: EditWindow, session: AuthSession) =>
    request<EditWindow>(
      '/api/edit-windows',
      { method: 'PUT', body: JSON.stringify(win) },
      session
    ),

  deleteEditWindow: (key: string, session: AuthSession) =>
    request<{ ok: boolean }>(
      `/api/edit-windows/${encodeURIComponent(key)}`,
      { method: 'DELETE' },
      session
    ),

  setMonthPublished: (key: string, published: boolean, session: AuthSession) =>
    request<{ publishedMonths: string[] }>(
      '/api/published-months',
      { method: 'PUT', body: JSON.stringify({ key, published }) },
      session
    ),

  submitChangeRequest: (
    payload: {
      termId: string;
      department: ChangeRequest['department'];
      action: ChangeRequest['action'];
      targetTaskId?: string;
      proposedData?: Partial<TaskItem>;
      reason: string;
      windowKey: string;
    },
    session: AuthSession
  ) =>
    request<ChangeRequest>(
      '/api/change-requests',
      { method: 'POST', body: JSON.stringify(payload) },
      session
    ),

  reviewChangeRequest: (
    id: string,
    decision: 'approved' | 'rejected',
    reviewNote: string,
    session: AuthSession
  ) =>
    request<ChangeRequest>(
      `/api/change-requests/${id}/review`,
      { method: 'POST', body: JSON.stringify({ decision, reviewNote }) },
      session
    ),

  addMember: (member: Omit<Member, 'id'>, session: AuthSession) =>
    request<Member>(
      '/api/members',
      { method: 'POST', body: JSON.stringify(member) },
      session
    ),

  addMembers: (
    termId: string,
    members: Pick<Member, 'name' | 'department' | 'roleLabel'>[],
    session: AuthSession
  ) =>
    request<{ added: number; skipped: number }>(
      '/api/members/bulk',
      { method: 'POST', body: JSON.stringify({ termId, members }) },
      session
    ),

  updateMember: (
    id: string,
    member: Pick<Member, 'name' | 'department' | 'roleLabel'>,
    session: AuthSession
  ) =>
    request<Member>(
      `/api/members/${id}`,
      { method: 'PUT', body: JSON.stringify(member) },
      session
    ),

  deleteMember: (id: string, session: AuthSession) =>
    request<{ ok: boolean }>(
      `/api/members/${id}`,
      { method: 'DELETE' },
      session
    ),

  saveRules: (rules: RecommendationRule[], session: AuthSession) =>
    request<RecommendationRule[]>(
      '/api/rules',
      { method: 'PUT', body: JSON.stringify({ rules }) },
      session
    ),

  saveRoles: (roles: RoleConfig[], session: AuthSession) =>
    request<RoleConfig[]>(
      '/api/roles',
      { method: 'PUT', body: JSON.stringify({ roles }) },
      session
    ),

  restore: (data: AppDatabase, session: AuthSession) =>
    request<{ ok: boolean }>(
      '/api/restore',
      { method: 'POST', body: JSON.stringify({ data }) },
      session
    ),
};
