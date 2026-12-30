import express from 'express';
import cors from 'cors';
import crypto from 'node:crypto';
import {
  commitDb,
  DbError,
  getStorageMode,
  loadDb,
  openDb,
  runWithDb,
  saveDb,
} from './db.ts';
import { applyMajorEventChange, getMonthKey } from '../shared/recommender.ts';
import { copyTaskFields, getChangedFields, TASK_FIELDS } from '../shared/taskChanges.ts';
import { isEventVisible, isTaskVisible } from '../shared/visibility.ts';
import { ALL_WORK_DEPTS } from '../shared/types.ts';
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
} from '../shared/types.ts';

const app = express();
app.use(cors());
app.use(express.json({ limit: '5mb' }));

function sendDbError(res: express.Response, err: unknown): void {
  if (!(err instanceof DbError)) console.error('[API]', err);
  res
    .status(err instanceof DbError ? err.status : 500)
    .json({ error: err instanceof DbError ? err.message : '서버 오류가 발생했습니다.' });
}

// 요청마다 DB를 읽고, 저장이 끝난 뒤에만 성공으로 응답합니다.
app.use('/api', async (_req, res, next) => {
  res.setHeader('Cache-Control', 'private, no-cache');
  try {
    const ctx = await openDb();
    const send = res.json.bind(res);
    res.json = (body) => {
      res.json = send;
      if (!ctx.dirty) return send(body);
      commitDb(ctx).then(
        () => send(body),
        (err) => sendDbError(res, err)
      );
      return res;
    };
    runWithDb(ctx, next);
  } catch (err) {
    sendDbError(res, err);
  }
});

function uid(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex')}`;
}

const PRESIDENT_ONLY_TERM_IDS = new Set(['27-2']);

function getTodayStr(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date());
}

function getRoleFromHeader(req: express.Request): RoleConfig | null {
  const roleId = req.header('x-role') as RoleId | undefined;
  const pin = req.header('x-pin');
  if (!roleId || !pin) return null;
  const db = loadDb();
  const found = db.roles.find((r) => r.role === roleId && r.pin === pin);
  return found || null;
}

/** 회장단이 아니면 회장단 전용 업무와 비공개인 달의 업무를 볼 수 없습니다. */
function canSeeTask(auth: RoleConfig, t: TaskItem, db: AppDatabase): boolean {
  if (auth.role === 'president') return true;
  return (
    !t.presidentOnly &&
    t.department !== 'president' &&
    !PRESIDENT_ONLY_TERM_IDS.has(t.termId) &&
    isTaskVisible(auth, t, db)
  );
}

function requirePresident(req: express.Request, res: express.Response): RoleConfig | null {
  const auth = getRoleFromHeader(req);
  if (!auth || auth.role !== 'president') {
    res.status(403).json({ error: '회장단 권한이 필요합니다.' });
    return null;
  }
  return auth;
}

// === Health & Bootstrap ===
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, today: getTodayStr(), storage: getStorageMode() });
});

app.post('/api/auth/login', (req, res) => {
  const { role, pin, name } = req.body as { role?: RoleId; pin?: string; name?: string };
  const db = loadDb();
  const found = db.roles.find((r) => r.role === role && r.pin === pin);
  if (!pin || !found) {
    res.status(401).json({ error: '접속코드(PIN)가 올바르지 않습니다.' });
    return;
  }
  const session = {
    role: found.role,
    label: found.label,
    department: found.department,
    pin: found.pin,
  };
  if (found.role !== 'member') {
    res.json(session);
    return;
  }

  // 부원은 명단에서 이름을 찾아 부서를 정합니다. 명단이 아직 없으면 입력한 이름 그대로 씁니다.
  const plain = (s = '') => s.replace(/\s/g, '');
  if (!plain(name)) {
    res.status(400).json({ error: '이름을 입력해 주세요.' });
    return;
  }
  const termOrder = (id: string) => {
    const t = db.terms.find((x) => x.id === id);
    return t ? t.year * 10 + t.semester : 0;
  };
  const roster = db.members
    .filter((m) => m.department !== 'president' && !PRESIDENT_ONLY_TERM_IDS.has(m.termId))
    .sort((a, b) => termOrder(b.termId) - termOrder(a.termId));
  const member = roster.find((m) => plain(m.name) === plain(name));
  if (roster.length > 0 && !member) {
    res.status(404).json({
      error: '명단에 없는 이름입니다. 이름을 다시 확인하거나 회장단에게 명단 등록을 요청해 주세요.',
    });
    return;
  }
  const memberName = member?.name || name!.trim();
  res.json({
    ...session,
    label: `${memberName} (부원)`,
    memberName,
    memberDepartment: member?.department,
  });
});

app.get('/api/state', (req, res) => {
  const auth = getRoleFromHeader(req);
  const db = loadDb();

  if (!auth) {
    res.status(401).json({ error: '접속코드가 바뀌었습니다. 다시 로그인해 주세요.' });
    return;
  }

  const isPres = auth.role === 'president';
  const visibleTerms = isPres
    ? db.terms
    : db.terms.filter((t) => !PRESIDENT_ONLY_TERM_IDS.has(t.id));
  const safeActiveTermId =
    !isPres && PRESIDENT_ONLY_TERM_IDS.has(db.activeTermId)
      ? visibleTerms[0]?.id || '28-1'
      : db.activeTermId;

  res.json({
    ...db,
    terms: visibleTerms,
    activeTermId: safeActiveTermId,
    // Hide president-only terms, events, tasks, and president members from non-presidents
    majorEvents: isPres
      ? db.majorEvents
      : db.majorEvents.filter(
          (e) =>
            !e.presidentOnly &&
            !PRESIDENT_ONLY_TERM_IDS.has(e.termId) &&
            isEventVisible(auth.role, e, db)
        ),
    tasks: db.tasks.filter((t) => canSeeTask(auth, t, db)),
    members: isPres
      ? db.members
      : db.members.filter(
          (m) => m.department !== 'president' && !PRESIDENT_ONLY_TERM_IDS.has(m.termId)
        ),
    editWindows: isPres
      ? db.editWindows
      : db.editWindows.filter((w) => !PRESIDENT_ONLY_TERM_IDS.has(w.termId)),
    changeRequests: isPres
      ? db.changeRequests
      : db.changeRequests.filter(
          (r) => r.department === auth.department && !PRESIDENT_ONLY_TERM_IDS.has(r.termId)
        ),
    // Only expose PINs to president
    roles: db.roles.map((r) =>
      isPres
        ? r
        : { role: r.role, label: r.label, department: r.department, pin: '' }
    ),
    serverToday: getTodayStr(),
  });
});

// === Terms ===
app.post('/api/terms', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { name, year, semester } = req.body as {
    name: string;
    year: number;
    semester: 1 | 2;
  };
  const validYear = Number.isInteger(Number(year)) && Number(year) >= 2020 && Number(year) <= 2100;
  if (!plainName(name) || !validYear || (semester !== 1 && semester !== 2)) {
    res.status(400).json({ error: '기수명, 연도, 학기를 올바르게 입력하세요.' });
    return;
  }
  const db = loadDb();
  const isSame = (t: Term) =>
    plainName(t.name) === plainName(name) && t.year === Number(year) && t.semester === semester;
  if (db.terms.some(isSame)) {
    res.status(409).json({ error: `${year}년 ${name.trim()} ${semester}학기는 이미 있습니다.` });
    return;
  }
  const newTerm: Term = {
    id: uid('term'),
    name: name.trim(),
    year: Number(year),
    semester,
    months: semester === 1 ? [1, 2, 3, 4, 5, 6] : [8, 9, 10, 11, 12],
  };
  db.terms.push(newTerm);
  db.activeTermId = newTerm.id;
  saveDb(db);
  res.json(newTerm);
});

// 잘못 만든 학기 지우기. 내용이 하나라도 있으면 지우지 않습니다.
app.delete('/api/terms/:id', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { id } = req.params;
  const db = loadDb();
  if (!db.terms.some((t) => t.id === id)) {
    res.status(404).json({ error: '학기를 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.' });
    return;
  }
  const used = [db.members, db.majorEvents, db.tasks, db.changeRequests].some((list) =>
    list.some((x) => x.termId === id)
  );
  // 28-1은 앱이 항상 두는 기본 학기입니다(db.ts).
  if (used || id === '28-1') {
    res.status(409).json({ error: '일정, 업무, 명단이 있는 학기와 기본 학기는 삭제할 수 없습니다.' });
    return;
  }
  db.terms = db.terms.filter((t) => t.id !== id);
  db.editWindows = db.editWindows.filter((w) => w.termId !== id);
  db.publishedMonths = db.publishedMonths?.filter((k) => !k.startsWith(`${id}:`));
  if (db.activeTermId === id) db.activeTermId = db.terms[0].id;
  saveDb(db);
  res.json({ ok: true });
});

// === Major Events + Recommended Tasks ===
app.post('/api/major-events', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { event, recommendedTasks } = req.body as {
    event: Omit<MajorEvent, 'id'>;
    recommendedTasks?: Omit<TaskItem, 'id'>[];
  };
  const db = loadDb();
  const createdEvent: MajorEvent = {
    ...event,
    id: uid('ev'),
  };
  db.majorEvents.push(createdEvent);

  const createdTasks: TaskItem[] = [];
  if (Array.isArray(recommendedTasks)) {
    for (const t of recommendedTasks) {
      const task: TaskItem = {
        ...t,
        id: uid('t'),
        termId: createdEvent.termId,
        majorEventId: createdEvent.id,
      };
      db.tasks.push(task);
      createdTasks.push(task);
    }
  }
  saveDb(db);
  res.json({ event: createdEvent, tasks: createdTasks });
});

app.post('/api/adopt-month-bundle', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { termId, events, tasks } = req.body as {
    termId: string;
    events: Omit<MajorEvent, 'id' | 'termId'>[];
    tasks: Omit<TaskItem, 'id' | 'termId'>[];
  };
  if (!termId) {
    res.status(400).json({ error: 'termId가 필요합니다.' });
    return;
  }
  const db = loadDb();
  const createdEvents: MajorEvent[] = [];
  const createdTasks: TaskItem[] = [];

  if (Array.isArray(events)) {
    for (const ev of events) {
      const item: MajorEvent = { ...ev, id: uid('ev'), termId };
      db.majorEvents.push(item);
      createdEvents.push(item);
    }
  }
  if (Array.isArray(tasks)) {
    for (const t of tasks) {
      const item: TaskItem = { ...t, id: uid('t'), termId, assignee: t.assignee || '미배정' };
      db.tasks.push(item);
      createdTasks.push(item);
    }
  }
  saveDb(db);
  res.json({ events: createdEvents, tasks: createdTasks });
});

app.put('/api/major-events/:id', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { event, moveTasks } = req.body as {
    event?: Omit<MajorEvent, 'id' | 'termId'>;
    moveTasks?: boolean;
  };
  if (!event?.title?.trim() || !event.date) {
    res.status(400).json({ error: '일정 이름과 날짜를 입력해 주세요.' });
    return;
  }
  const db = loadDb();
  const idx = db.majorEvents.findIndex((e) => e.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: '일정을 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.' });
    return;
  }
  const before = db.majorEvents[idx];
  const after: MajorEvent = { ...event, id: before.id, termId: before.termId };
  db.majorEvents[idx] = after;
  db.tasks = applyMajorEventChange(before, after, db.tasks, db.rules, Boolean(moveTasks));
  saveDb(db);
  res.json(after);
});

app.delete('/api/major-events/:id', (req, res) => {
  if (!requirePresident(req, res)) return;
  const deleteLinkedTasks = req.query.deleteTasks === 'true';
  const db = loadDb();
  db.majorEvents = db.majorEvents.filter((e) => e.id !== req.params.id);
  if (deleteLinkedTasks) {
    db.tasks = db.tasks.filter((t) => t.majorEventId !== req.params.id);
  }
  saveDb(db);
  res.json({ ok: true });
});

// === Tasks (Direct edits by President) ===
app.post('/api/tasks', (req, res) => {
  if (!requirePresident(req, res)) return;
  const db = loadDb();
  const body = req.body as Omit<TaskItem, 'id'>;
  const task: TaskItem = {
    ...body,
    presidentOnly: body.department === 'president' ? true : Boolean(body.presidentOnly),
    id: uid('t'),
  };
  db.tasks.push(task);
  saveDb(db);
  res.json(task);
});

app.put('/api/tasks/:id', (req, res) => {
  if (!requirePresident(req, res)) return;
  const body = req.body as Partial<TaskItem>;
  if (!body.title || !body.eventName || !body.department) {
    res.status(400).json({ error: '행사명, 업무명, 부서를 입력해 주세요.' });
    return;
  }
  const db = loadDb();
  const idx = db.tasks.findIndex((t) => t.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: '업무를 찾을 수 없습니다.' });
    return;
  }
  // 입력 창의 모든 항목이 오므로, 빠진 항목은 지운 것으로 봅니다. 완료 여부는 따로 저장합니다.
  db.tasks[idx] = {
    ...copyTaskFields(db.tasks[idx], body, TASK_FIELDS.map(([field]) => field)),
    presidentOnly: body.department === 'president' || Boolean(body.presidentOnly),
  };
  saveDb(db);
  res.json(db.tasks[idx]);
});

// 완료 체크: 회장단은 모든 업무, 부장은 자기 부서 업무. 수정 요청 기간과 상관없습니다.
app.put('/api/tasks/:id/completed', (req, res) => {
  const auth = getRoleFromHeader(req);
  if (!auth) {
    res.status(401).json({ error: '접속코드가 바뀌었습니다. 다시 로그인해 주세요.' });
    return;
  }
  const { completed } = req.body as { completed?: boolean };
  if (typeof completed !== 'boolean') {
    res.status(400).json({ error: '완료 여부가 올바르지 않습니다.' });
    return;
  }
  const db = loadDb();
  const isPres = auth.role === 'president';
  const task = db.tasks.find((t) => t.id === req.params.id && canSeeTask(auth, t, db));
  if (!task) {
    res.status(404).json({ error: '업무를 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.' });
    return;
  }
  if (!isPres && (auth.role === 'member' || auth.department !== task.department)) {
    res.status(403).json({ error: '우리 부서 업무만 완료로 표시할 수 있습니다.' });
    return;
  }
  task.completed = completed;
  saveDb(db);
  res.json(task);
});

app.delete('/api/tasks/:id', (req, res) => {
  if (!requirePresident(req, res)) return;
  const db = loadDb();
  db.tasks = db.tasks.filter((t) => t.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// === Edit Windows (Monthly) ===
app.put('/api/edit-windows', (req, res) => {
  if (!requirePresident(req, res)) return;
  const win = req.body as EditWindow;
  if (!win.key || !win.termId) {
    res.status(400).json({ error: '월별 수정 기간 정보가 누락되었습니다.' });
    return;
  }
  if (!win.startDate || !win.endDate || win.endDate < win.startDate) {
    res.status(400).json({ error: '종료 날짜는 시작 날짜와 같거나 뒤여야 합니다.' });
    return;
  }
  const db = loadDb();
  const idx = db.editWindows.findIndex((w) => w.key === win.key);
  if (idx === -1) {
    db.editWindows.push(win);
  } else {
    db.editWindows[idx] = win;
  }
  saveDb(db);
  res.json(win);
});

app.delete('/api/edit-windows/:key', (req, res) => {
  if (!requirePresident(req, res)) return;
  const db = loadDb();
  db.editWindows = db.editWindows.filter((w) => w.key !== req.params.key);
  saveDb(db);
  res.json({ ok: true });
});

// === Published Months (부원까지 공개) ===
app.put('/api/published-months', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { key, published } = req.body as { key?: string; published?: boolean };
  const db = loadDb();
  const exists = db.terms.some((t) => t.months.some((m) => getMonthKey(t.id, t.year, m) === key));
  if (!key || !exists || typeof published !== 'boolean') {
    res.status(400).json({ error: '공개할 달이 올바르지 않습니다.' });
    return;
  }
  const others = (db.publishedMonths || []).filter((k) => k !== key);
  db.publishedMonths = published ? [...others, key] : others;
  saveDb(db);
  res.json({ publishedMonths: db.publishedMonths });
});

// === Change Requests (Department Heads -> President Approval) ===
app.post('/api/change-requests', (req, res) => {
  const auth = getRoleFromHeader(req);
  if (!auth) {
    res.status(401).json({ error: '로그인이 필요합니다.' });
    return;
  }
  if (auth.role === 'member') {
    res.status(403).json({ error: '부원(열람 전용) 계정은 수정 요청을 할 수 없습니다.' });
    return;
  }
  const { termId, department, action, targetTaskId, proposedData, reason, windowKey } =
    req.body as {
      termId: string;
      department: ChangeRequest['department'];
      action: ChangeRequest['action'];
      targetTaskId?: string;
      proposedData?: Partial<TaskItem>;
      reason: string;
      windowKey: string;
    };

  if (auth.role !== 'president' && auth.department !== department) {
    res.status(403).json({ error: '본인 소속 부서의 업무만 수정 요청할 수 있습니다.' });
    return;
  }

  const db = loadDb();
  // Enforce edit window for department heads
  if (auth.role !== 'president') {
    const win = db.editWindows.find((w) => w.key === windowKey && w.termId === termId);
    const today = getTodayStr();
    const isOpen =
      win &&
      (win.forceOpen || (today >= win.startDate && today <= win.endDate));
    if (!isOpen) {
      res.status(403).json({
        error: win
          ? `해당 월의 수정 요청 가능 기간(${win.startDate} ~ ${win.endDate})이 아닙니다.`
          : '해당 월의 수정 요청 가능 기간이 아직 열려있지 않습니다.',
      });
      return;
    }
  }

  const beforeSnapshot = targetTaskId
    ? db.tasks.find(
        (t) =>
          t.id === targetTaskId &&
          t.termId === termId &&
          t.department === department &&
          canSeeTask(auth, t, db)
      )
    : undefined;

  if ((action === 'update' || action === 'delete') && !beforeSnapshot) {
    res.status(404).json({ error: '대상 업무를 찾을 수 없습니다.' });
    return;
  }

  const cr: ChangeRequest = {
    id: uid('cr'),
    termId,
    department,
    requestedByRole: auth.role,
    requestedByLabel: auth.label,
    action,
    targetTaskId,
    beforeSnapshot,
    proposedData,
    reason: (reason || '').trim() || '일정/담당자 조정 요청',
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  db.changeRequests.unshift(cr);
  saveDb(db);
  res.json(cr);
});

app.post('/api/change-requests/:id/review', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { decision, reviewNote } = req.body as {
    decision: 'approved' | 'rejected';
    reviewNote?: string;
  };
  const db = loadDb();
  const cr = db.changeRequests.find((c) => c.id === req.params.id);
  if (!cr) {
    res.status(404).json({ error: '수정 요청을 찾을 수 없습니다.' });
    return;
  }
  if (cr.status !== 'pending') {
    res.status(400).json({ error: '이미 처리된 요청입니다.' });
    return;
  }

  if (decision !== 'approved' && decision !== 'rejected') {
    res.status(400).json({ error: '수락 또는 반려를 골라 주세요.' });
    return;
  }

  if (decision === 'approved') {
    const idx = db.tasks.findIndex((t) => t.id === cr.targetTaskId);
    if (cr.action !== 'create' && idx === -1) {
      res.status(409).json({ error: '이미 삭제된 업무라 수락할 수 없습니다. 반려로 정리해 주세요.' });
      return;
    }
    if (cr.action === 'create' && cr.proposedData) {
      const newTask: TaskItem = {
        id: uid('t'),
        termId: cr.termId,
        eventName: cr.proposedData.eventName || '기타 업무',
        shortEventTag: cr.proposedData.shortEventTag,
        department: cr.department,
        title: cr.proposedData.title || '새 업무',
        assignee: cr.proposedData.assignee || '미배정',
        draftDate: cr.proposedData.draftDate,
        draftTime: cr.proposedData.draftTime,
        feedbackType: cr.proposedData.feedbackType || 'none',
        feedbackTime: cr.proposedData.feedbackTime,
        finalDate: cr.proposedData.finalDate,
        finalTime: cr.proposedData.finalTime,
        uploadDate: cr.proposedData.uploadDate,
        uploadNote: cr.proposedData.uploadNote,
        memo: cr.proposedData.memo,
        completed: false,
      };
      db.tasks.push(newTask);
    } else if (cr.action === 'update' && cr.proposedData) {
      // 요청한 항목만 바꿔, 그사이 회장단이 고친 다른 항목과 완료 여부는 유지합니다.
      const before = cr.beforeSnapshot || db.tasks[idx];
      db.tasks[idx] = copyTaskFields(
        db.tasks[idx],
        cr.proposedData,
        getChangedFields(before, cr.proposedData)
      );
    } else if (cr.action === 'delete' && cr.targetTaskId) {
      db.tasks = db.tasks.filter((t) => t.id !== cr.targetTaskId);
    }
  }

  cr.status = decision;
  cr.reviewedAt = new Date().toISOString();
  cr.reviewNote = reviewNote;
  saveDb(db);
  res.json(cr);
});

// === Members ===
app.post('/api/members', (req, res) => {
  if (!requirePresident(req, res)) return;
  const db = loadDb();
  const input = readMemberInput(req.body);
  const { termId } = req.body as Partial<Member>;
  if (!input || !termId || !db.terms.some((t) => t.id === termId)) {
    res.status(400).json({ error: '이름과 부서를 확인해 주세요.' });
    return;
  }
  if (db.members.some((m) => m.termId === termId && plainName(m.name) === plainName(input.name))) {
    res.status(409).json({ error: `${input.name} 님은 이미 명단에 있습니다.` });
    return;
  }
  const member: Member = { ...input, id: uid('m'), termId };
  db.members.push(member);
  saveDb(db);
  res.json(member);
});

/** 이름을 비교할 때는 띄어쓰기를 무시합니다. */
const plainName = (s: unknown) => (typeof s === 'string' ? s.replace(/\s/g, '') : '');

function readMemberInput(input: unknown): Pick<Member, 'name' | 'department' | 'roleLabel'> | null {
  const { name, department, roleLabel } = (input || {}) as Partial<Member>;
  if (!plainName(name) || !department || !ALL_WORK_DEPTS.includes(department)) return null;
  const label = typeof roleLabel === 'string' ? roleLabel.trim() : '';
  return { name: name!.trim(), department, roleLabel: label || undefined };
}

// 여러 명 등록. 그 기수 명단에 이미 있는 이름은 건너뜁니다.
app.post('/api/members/bulk', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { termId, members } = req.body as { termId?: string; members?: unknown[] };
  const db = loadDb();
  const list = Array.isArray(members) ? members.map(readMemberInput) : [];
  if (!db.terms.some((t) => t.id === termId) || list.length === 0 || list.length > 300 || list.includes(null)) {
    res.status(400).json({ error: '등록할 명단의 이름과 부서를 확인해 주세요. (한 번에 300명까지)' });
    return;
  }
  const seen = new Set(db.members.filter((m) => m.termId === termId).map((m) => plainName(m.name)));
  let added = 0;
  for (const m of list) {
    if (seen.has(plainName(m!.name))) continue;
    seen.add(plainName(m!.name));
    db.members.push({ ...m!, id: uid('m'), termId: termId! });
    added++;
  }
  if (added > 0) saveDb(db);
  res.json({ added, skipped: list.length - added });
});

app.put('/api/members/:id', (req, res) => {
  if (!requirePresident(req, res)) return;
  const input = readMemberInput(req.body);
  if (!input) {
    res.status(400).json({ error: '이름과 부서를 확인해 주세요.' });
    return;
  }
  const db = loadDb();
  const member = db.members.find((m) => m.id === req.params.id);
  if (!member) {
    res.status(404).json({ error: '명단에서 찾을 수 없습니다. 이미 삭제되었을 수 있습니다.' });
    return;
  }
  const sameName = db.members.some(
    (m) => m.id !== member.id && m.termId === member.termId && plainName(m.name) === plainName(input.name)
  );
  if (sameName) {
    res.status(409).json({ error: `${input.name} 님은 이미 명단에 있습니다.` });
    return;
  }
  // 업무의 담당자는 이름으로 저장되므로 함께 바꿉니다. "승민, 진우"처럼 여러 명이면 그 이름만 바꿉니다.
  const oldName = member.name;
  if (oldName !== input.name) {
    for (const t of db.tasks) {
      if (t.termId !== member.termId || !t.assignee) continue;
      t.assignee =
        t.assignee === oldName
          ? input.name
          : t.assignee
              .split(/([,/\s]+)/)
              .map((part) => (part === oldName ? input.name : part))
              .join('');
    }
  }
  Object.assign(member, input);
  saveDb(db);
  res.json(member);
});

app.delete('/api/members/:id', (req, res) => {
  if (!requirePresident(req, res)) return;
  const db = loadDb();
  db.members = db.members.filter((m) => m.id !== req.params.id);
  saveDb(db);
  res.json({ ok: true });
});

// === Recommendation Rules ===
app.put('/api/rules', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { rules } = req.body as { rules: RecommendationRule[] };
  if (!Array.isArray(rules)) {
    res.status(400).json({ error: '잘못된 규칙 데이터입니다.' });
    return;
  }
  const db = loadDb();
  db.rules = rules;
  saveDb(db);
  res.json(db.rules);
});

// === Role PIN Updates ===
app.put('/api/roles', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { roles } = req.body as { roles: RoleConfig[] };
  if (!Array.isArray(roles)) {
    res.status(400).json({ error: '잘못된 역할 데이터입니다.' });
    return;
  }
  const db = loadDb();
  // 접속코드만 바꿉니다. 빈칸으로 저장하면 그 역할은 아무도 로그인할 수 없으므로 막습니다.
  const next = db.roles.map((cur) => {
    const pin = roles.find((r) => r?.role === cur.role)?.pin;
    return { ...cur, pin: typeof pin === 'string' ? pin.trim() : '' };
  });
  if (next.some((r) => !r.pin)) {
    res.status(400).json({ error: '접속코드는 비워 둘 수 없습니다. 모든 역할의 코드를 입력해 주세요.' });
    return;
  }
  db.roles = next;
  db.initialPinSetupDone = true;
  saveDb(db);
  res.json(db.roles);
});

// === Backup Restore ===
const BACKUP_LISTS = [
  'terms',
  'members',
  'majorEvents',
  'tasks',
  'rules',
  'editWindows',
  'changeRequests',
] as const;

// 백업 파일로 되돌리기. 접속코드는 백업에 없으므로 지금 쓰는 값을 유지합니다.
app.post('/api/restore', (req, res) => {
  if (!requirePresident(req, res)) return;
  const { data } = req.body as { data?: Partial<AppDatabase> };
  const valid =
    data &&
    BACKUP_LISTS.every(
      (key) =>
        Array.isArray(data[key]) &&
        data[key].every((item) => item && typeof item === 'object' && ('id' in item || 'key' in item))
    ) &&
    data.terms!.some((t) => t.id === data.activeTermId);
  if (!valid) {
    res.status(400).json({ error: '아이프렌드 백업 파일이 아니거나 내용이 손상되었습니다.' });
    return;
  }
  const current = loadDb();
  const backup = data as AppDatabase;
  saveDb({
    terms: backup.terms,
    activeTermId: backup.activeTermId,
    roles: current.roles,
    initialPinSetupDone: current.initialPinSetupDone,
    members: backup.members,
    majorEvents: backup.majorEvents,
    tasks: backup.tasks,
    rules: backup.rules,
    editWindows: backup.editWindows,
    // 공개 기능이 생기기 전의 백업이면 지금 공개 상태를 유지합니다.
    publishedMonths: Array.isArray(backup.publishedMonths)
      ? backup.publishedMonths
      : current.publishedMonths,
    changeRequests: backup.changeRequests,
  });
  res.json({ ok: true });
});

export default app;
