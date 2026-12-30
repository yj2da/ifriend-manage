import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CalendarPlus,
  CircleHelp,
  ClipboardList,
  Eye,
  EyeOff,
  Inbox,
  Lock,
  LogOut,
  Monitor,
  Plus,
  Printer,
  Search,
  Settings,
  Smartphone,
  Unlock,
} from 'lucide-react';
import {
  ALL_WORK_DEPTS,
  DEPT_META,
  WORK_DEPTS,
  type DeptId,
  type EditWindow,
  type MajorEvent,
  type Member,
  type RecommendationRule,
  type RoleConfig,
  type TaskItem,
  type Term,
  type WorkDeptId,
} from '../shared/types';
import { getMonthKey } from '../shared/recommender';
import { getTaskMonths } from '../shared/taskMonths';
import { isMonthVisible } from '../shared/visibility';
import { getSemester1Preset } from '../shared/semester1Presets';
import { api, ApiError, type AuthSession, type ServerState } from './api';
import { CalendarGrid } from './components/CalendarGrid';
import { DayPanel } from './components/DayPanel';
import { TaskListTable } from './components/TaskListTable';
import { MobileCalendarView } from './components/MobileCalendarView';
import { MobileTaskCardList } from './components/MobileTaskCardList';
import { MajorEventModal } from './components/MajorEventModal';
import { TaskEditorModal } from './components/TaskEditorModal';
import { SettingsModal } from './components/SettingsModal';
import { LoginModal } from './components/LoginModal';
import { ApprovalPanelModal } from './components/ApprovalPanelModal';
import { EditWindowModal, isDefaultWindowNote } from './components/EditWindowModal';
import { PrintModal, type PrintConfig } from './components/PrintModal';
import { PrintView } from './components/PrintView';
import { SemesterRecommendModal } from './components/SemesterRecommendModal';
import { InitialPinSetupModal } from './components/InitialPinSetupModal';
import { FeedbackTable } from './components/FeedbackTable';
import { GuideModal } from './components/GuideModal';
import { TaskDetailModal } from './components/TaskDetailModal';
import { BTN, INPUT_CLASS, Segmented } from './components/ui';
import { downloadBackup } from './utils/backup';
import { getTasksForMonth } from './utils/calendarEntries';
import { formatDateDow, isTaskRemaining } from './utils/taskStages';

const SESSION_STORAGE_KEY = 'ifriend_scheduler_session_v1';
const TERM_GATE_KEY = 'ifriend_term_selected_v1';
const PUBLIC_DEPTS: DeptId[] = ['all', 'planning', 'pr', 'admin', 'translation', 'mission'];
const PRESIDENT_DEPTS: DeptId[] = ['all', 'president', 'planning', 'pr', 'admin', 'translation', 'mission'];

const NAV_ITEM = 'flex min-h-13 flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-lg';
const NAV_ICON = 'relative flex h-7 w-11 items-center justify-center rounded-full';
const SIDE_ITEM =
  'flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100';

/** 오늘이 학기 안에 있으면 이번 달, 아니면 학기의 첫 달을 엽니다. */
function getDefaultMonth(term: Term | null | undefined, today: string): number {
  if (!term) return 1;
  const [year, month] = today.split('-').map(Number);
  return term.year === year && term.months.includes(month) ? month : term.months[0] || 1;
}

/** 모바일 부서 줄에서 고른 부서가 화면 밖에 있으면 가운데로 옮깁니다. */
function centerInRow(el: HTMLElement | null) {
  const row = el?.parentElement;
  if (el && row) row.scrollLeft = el.offsetLeft - (row.clientWidth - el.offsetWidth) / 2;
}

const REFRESH_MS = 30_000;

/** 오늘이 들어 있는 학기, 없으면 다가오는 학기, 그것도 없으면 마지막 학기입니다. */
function getDefaultTerm(terms: Term[], today: string): Term | null {
  const lastMonth = (t: Term) => `${t.year}-${String(Math.max(...t.months)).padStart(2, '0')}`;
  const sorted = [...terms].sort((a, b) => lastMonth(a).localeCompare(lastMonth(b)));
  return sorted.find((t) => lastMonth(t) >= today.slice(0, 7)) || sorted[sorted.length - 1] || null;
}

export function App() {
  const [session, setSession] = useState<AuthSession | null>(() => {
    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as AuthSession) : null;
    } catch {
      return null;
    }
  });

  const [state, setState] = useState<ServerState | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loginMode, setLoginMode] = useState<'admin' | 'staff' | null>(null);
  const [loginNotice, setLoginNotice] = useState('');

  // 보고 있는 기수. 사람마다 따로 기억하므로 다른 사람 화면에는 영향을 주지 않습니다.
  const [termId, setTermId] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem(TERM_GATE_KEY);
    } catch {
      return null;
    }
  });
  const [recommendOpen, setRecommendOpen] = useState(false);
  const [pinSetupOpen, setPinSetupOpen] = useState(false);

  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [selectedDept, setSelectedDept] = useState<DeptId>('all');
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [selectedDate, setSelectedDate] = useState('');
  const [taskQuery, setTaskQuery] = useState('');
  const [taskListScope, setTaskListScope] = useState<'all' | 'remaining'>('all');
  const [onlyMyTasks, setOnlyMyTasks] = useState<boolean>(() => Boolean(session?.memberDepartment));
  const [mobileTab, setMobileTab] = useState<'calendar' | 'list'>('calendar');
  const [isSmallScreen, setIsSmallScreen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );
  const [deviceOverride, setDeviceOverride] = useState<'auto' | 'pc' | 'mobile'>('auto');

  useEffect(() => {
    const onResize = () => setIsSmallScreen(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const isMobileUI =
    deviceOverride === 'mobile' || (deviceOverride === 'auto' && isSmallScreen);

  // Modals
  /** new = 새로 등록, 일정 = 그 일정을 수정 */
  const [eventModal, setEventModal] = useState<MajorEvent | 'new' | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [editWindowOpen, setEditWindowOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [detail, setDetail] = useState<{ task: TaskItem; note?: string } | null>(null);
  const [taskModal, setTaskModal] = useState<{
    open: boolean;
    mode: 'direct_create' | 'direct_edit' | 'request_create' | 'request_edit';
    task: TaskItem | null;
    defaultDate?: string;
    defaultDept: WorkDeptId;
  }>({
    open: false,
    mode: 'direct_create',
    task: null,
    defaultDept: 'planning',
  });

  const [printConfig, setPrintConfig] = useState<PrintConfig>({
    includeCalendars: true,
    includeTaskLists: true,
    selectedDepts: [...PUBLIC_DEPTS],
  });

  const chooseTerm = useCallback((id: string | null) => {
    setTermId(id);
    try {
      if (id) sessionStorage.setItem(TERM_GATE_KEY, id);
      else sessionStorage.removeItem(TERM_GATE_KEY);
    } catch {
      // 저장소를 못 쓰면 이 화면에서만 기억합니다.
    }
  }, []);

  const updateSession = useCallback((auth: AuthSession | null) => {
    setSession(auth);
    if (auth) localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(auth));
    else localStorage.removeItem(SESSION_STORAGE_KEY);
  }, []);

  const handleLogout = useCallback(
    (notice = '') => {
      updateSession(null);
      chooseTerm(null);
      setState(null);
      setErrorMsg('');
      setLoginNotice(notice);
    },
    [updateSession, chooseTerm]
  );

  // 먼저 보낸 요청의 늦은 응답이 최신 내용을 덮지 않도록 번호를 매깁니다.
  const fetchSeq = useRef(0);
  // 완료 체크는 하나씩 차례로 저장해, 빠르게 여러 개를 눌러도 저장이 겹치지 않게 합니다.
  const completeQueue = useRef<Promise<unknown>>(Promise.resolve());
  const completing = useRef(0);
  const fetchState = useCallback(
    async (auth: AuthSession, background = false) => {
      // 입력 중인 창의 내용이 새로고침으로 지워지지 않게, 창이 열려 있으면 건너뜁니다.
      const isBusy = () =>
        background && (completing.current > 0 || Boolean(document.querySelector('[role="dialog"]')));
      if (isBusy()) return;
      const seq = ++fetchSeq.current;
      try {
        const data = await api.getState(auth);
        if (seq !== fetchSeq.current || isBusy()) return;
        setState((prev) => (JSON.stringify(prev) === JSON.stringify(data) ? prev : data));
        setErrorMsg('');
      } catch (err) {
        if (seq !== fetchSeq.current) return;
        const message = err instanceof Error ? err.message : '서버 연결에 실패했습니다.';
        if (err instanceof ApiError && err.status === 401) handleLogout(message);
        else setErrorMsg(message);
      }
    },
    [handleLogout]
  );

  // 로그인하면 불러오고, 화면을 보고 있는 동안 자동으로 새로고침합니다.
  useEffect(() => {
    if (!session) {
      fetchSeq.current++;
      return;
    }
    fetchState(session);
    const refresh = () => {
      if (document.visibilityState === 'visible') fetchState(session, true);
    };
    const timer = setInterval(refresh, REFRESH_MS);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [fetchState, session]);

  // 저장에 실패하면 입력하던 창은 그대로 두고 이유를 알려 줍니다.
  useEffect(() => {
    const onRejection = (e: PromiseRejectionEvent) => {
      if (!(e.reason instanceof ApiError)) return;
      e.preventDefault();
      alert(e.reason.message);
    };
    window.addEventListener('unhandledrejection', onRejection);
    return () => window.removeEventListener('unhandledrejection', onRejection);
  }, []);

  const activeTerm = useMemo(() => {
    if (!state) return null;
    return (
      state.terms.find((t) => t.id === termId) || getDefaultTerm(state.terms, state.serverToday)
    );
  }, [state, termId]);

  // 처음 열거나 기수를 바꾸면 이번 달을 먼저 보여 줍니다.
  // 이번 달이 비공개면 볼 수 있는 가장 가까운 다음 달, 없으면 마지막으로 공개된 달을 엽니다.
  const shownTermId = useRef<string | null>(null);
  useEffect(() => {
    if (!activeTerm || !state || !session) return;
    if (shownTermId.current !== activeTerm.id || !activeTerm.months.includes(selectedMonth)) {
      shownTermId.current = activeTerm.id;
      const month = getDefaultMonth(activeTerm, state.serverToday);
      const open = activeTerm.months.filter((m) =>
        isMonthVisible(session.role, getMonthKey(activeTerm.id, activeTerm.year, m), state)
      );
      setSelectedMonth(open.find((m) => m >= month) ?? open[open.length - 1] ?? month);
    }
  }, [activeTerm, state, session, selectedMonth]);

  const isPresident = session?.role === 'president';
  const isMemberOnly = session?.role === 'member';
  const isDeptHead = Boolean(session && !isPresident && !isMemberOnly);
  const userDept = isDeptHead ? session?.department || null : null;

  const termMajorEvents = useMemo(
    () => (state && activeTerm ? state.majorEvents.filter((e) => e.termId === activeTerm.id) : []),
    [state, activeTerm]
  );

  const termTasks = useMemo(
    () => (state && activeTerm ? state.tasks.filter((t) => t.termId === activeTerm.id) : []),
    [state, activeTerm]
  );

  const termMembers = useMemo(
    () => (state && activeTerm ? state.members.filter((m) => m.termId === activeTerm.id) : []),
    [state, activeTerm]
  );

  const termRequests = useMemo(
    () =>
      state && activeTerm
        ? state.changeRequests.filter((r) => {
            if (r.termId !== activeTerm.id) return false;
            if (!session || isPresident) return true;
            return r.department === session.department;
          })
        : [],
    [state, activeTerm, session, isPresident]
  );

  const pendingCount = useMemo(
    () => termRequests.filter((r) => r.status === 'pending').length,
    [termRequests]
  );

  const currentWindowKey = activeTerm
    ? getMonthKey(activeTerm.id, activeTerm.year, selectedMonth)
    : '';

  const currentEditWindow = useMemo(
    () => state?.editWindows.find((w) => w.key === currentWindowKey),
    [state, currentWindowKey]
  );

  const isPublished = Boolean(state?.publishedMonths?.includes(currentWindowKey));
  const isMonthHidden = Boolean(
    state && session && !isMonthVisible(session.role, currentWindowKey, state)
  );

  const isEditWindowOpen = useMemo(() => {
    if (!currentEditWindow || !state) return false;
    if (currentEditWindow.forceOpen) return true;
    return (
      state.serverToday >= currentEditWindow.startDate &&
      state.serverToday <= currentEditWindow.endDate
    );
  }, [currentEditWindow, state]);

  const activeMemberName = isMemberOnly ? session?.memberName || '' : '';
  const activeMemberDept = isMemberOnly ? session?.memberDepartment : undefined;

  const displayTermTasks = useMemo(() => {
    if (!isMemberOnly || !onlyMyTasks || !activeMemberName) return termTasks;
    return termTasks.filter((t) => {
      const assignees = (t.assignee || '')
        .split(/[,\s/]+/)
        .map((s) => s.trim())
        .filter(Boolean);
      // 띄어쓰기가 있는 이름은 쉼표로만 나눠 비교합니다.
      const fullNames = (t.assignee || '').split(/[,/]+/).map((s) => s.trim());
      if (assignees.includes(activeMemberName) || fullNames.includes(activeMemberName)) return true;
      if (t.assignee === '전원' && activeMemberDept && t.department === activeMemberDept) {
        return true;
      }
      return false;
    });
  }, [termTasks, isMemberOnly, onlyMyTasks, activeMemberName, activeMemberDept]);

  const monthTasks = useMemo(() => {
    if (!activeTerm || isMonthHidden) return [];
    return getTasksForMonth(displayTermTasks, activeTerm, selectedMonth, termMajorEvents);
  }, [displayTermTasks, activeTerm, selectedMonth, termMajorEvents, isMonthHidden]);

  /** 날짜가 없거나 학기 밖이라 어느 달에도 나오지 않는 업무 */
  const unplacedTasks = useMemo(
    () =>
      activeTerm
        ? displayTermTasks.filter((t) => getTaskMonths(t, activeTerm, termMajorEvents).length === 0)
        : [],
    [displayTermTasks, activeTerm, termMajorEvents]
  );

  const todayStr = state?.serverToday || new Date().toISOString().slice(0, 10);

  const remainingMonthTasks = useMemo(
    () => monthTasks.filter((t) => isTaskRemaining(t, todayStr)),
    [monthTasks, todayStr]
  );

  const filteredMonthTasks =
    taskListScope === 'remaining' ? remainingMonthTasks : monthTasks;

  const monthFeedbackItems = useMemo(() => {
    if (!activeTerm) return [];
    const prefix = `${activeTerm.year}-${String(selectedMonth).padStart(2, '0')}-`;
    return termTasks
      .filter((t) => {
        if (t.feedbackType === 'none' || !t.draftDate || !t.draftDate.startsWith(prefix)) {
          return false;
        }
        if (taskListScope === 'remaining') {
          return !t.completed && t.draftDate >= todayStr;
        }
        return true;
      })
      .sort((a, b) => (a.draftDate || '').localeCompare(b.draftDate || ''));
  }, [termTasks, activeTerm, selectedMonth, taskListScope, todayStr]);

  const monthMajorEvents = useMemo(() => {
    if (!activeTerm) return [];
    const prefix = `${activeTerm.year}-${String(selectedMonth).padStart(2, '0')}-`;
    return termMajorEvents.filter(
      (e) => e.date.startsWith(prefix) || (e.endDate && e.endDate.startsWith(prefix))
    );
  }, [termMajorEvents, activeTerm, selectedMonth]);

  const monthPreset = useMemo(() => {
    if (!activeTerm || activeTerm.semester !== 1) return null;
    return getSemester1Preset(activeTerm.year, selectedMonth);
  }, [activeTerm, selectedMonth]);

  const remainingMonthPreset = useMemo(() => {
    if (!monthPreset) return null;
    const adoptedEventKeys = new Set(
      termMajorEvents.map((e) => `${e.type}::${e.title.trim()}`)
    );
    const adoptedTaskKeys = new Set(
      termTasks.map((t) => `${t.department}::${t.eventName.trim()}::${t.title.trim()}`)
    );

    const remainingEvents = monthPreset.majorEvents.filter(
      (e) => !adoptedEventKeys.has(`${e.type}::${e.title.trim()}`)
    );
    const remainingTasks = monthPreset.tasks.filter(
      (t) => !adoptedTaskKeys.has(`${t.department}::${t.eventName.trim()}::${t.title.trim()}`)
    );

    if (remainingEvents.length === 0 && remainingTasks.length === 0) {
      return null;
    }

    return {
      ...monthPreset,
      majorEvents: remainingEvents,
      tasks: remainingTasks,
    };
  }, [monthPreset, termMajorEvents, termTasks]);

  const isMonthEmpty = monthMajorEvents.length === 0 && monthTasks.length === 0;
  const totalPresetCount = monthPreset
    ? monthPreset.majorEvents.length + monthPreset.tasks.length
    : 0;
  const remainingPresetCount = remainingMonthPreset
    ? remainingMonthPreset.majorEvents.length + remainingMonthPreset.tasks.length
    : 0;
  const isPartiallyAdopted =
    remainingPresetCount > 0 && remainingPresetCount < totalPresetCount;

  const handleLoginSuccess = (auth: AuthSession) => {
    setLoginMode(null);
    setLoginNotice('');
    chooseTerm(null);
    shownTermId.current = null;
    // 명단에서 찾은 부원은 자기 부서와 맡은 업무부터 보여 줍니다.
    setOnlyMyTasks(Boolean(auth.memberDepartment));
    setSelectedDept(auth.memberDepartment || auth.department);
    updateSession(auth);
  };

  /** 회장단이 기수를 고르면, PC에서는 처음 준비할 일을 이어서 엽니다. (모바일은 일정만) */
  const handleSelectTermFromGate = (term: Term) => {
    if (!state) return;
    const month = getDefaultMonth(term, state.serverToday);
    const prefix = `${term.year}-${String(month).padStart(2, '0')}-`;
    chooseTerm(term.id);
    shownTermId.current = term.id;
    setSelectedMonth(month);
    setSelectedDept('all');
    if (isMobileUI) return;
    if (!state.initialPinSetupDone) {
      setPinSetupOpen(true);
      return;
    }
    const isEmpty =
      !state.majorEvents.some((e) => e.termId === term.id && e.date.startsWith(prefix)) &&
      !state.tasks.some(
        (t) =>
          t.termId === term.id &&
          (t.draftDate?.startsWith(prefix) || t.finalDate?.startsWith(prefix))
      );
    if (isEmpty && term.semester === 1 && getSemester1Preset(term.year, month)) {
      setRecommendOpen(true);
    }
  };

  const handleAdoptMonthBundle = async (
    events: Omit<MajorEvent, 'id' | 'termId'>[],
    tasks: Omit<TaskItem, 'id' | 'termId'>[]
  ) => {
    if (!session || !activeTerm) return;
    await api.adoptMonthBundle(activeTerm.id, events, tasks, session);
    await fetchState(session);
  };

  const handleChangeMemberProfile = (memberId: string) => {
    if (!session || session.role !== 'member') return;
    const picked = termMembers.find((m) => m.id === memberId);
    if (!picked) {
      const updated: AuthSession = {
        ...session,
        memberName: undefined,
        memberDepartment: undefined,
        label: '부원 (열람 전용)',
      };
      updateSession(updated);
      return;
    }
    const nextDept: DeptId = picked.department === 'president' ? 'all' : picked.department;
    const updated: AuthSession = {
      ...session,
      memberName: picked.name,
      memberDepartment: nextDept,
      label: `${picked.name} (부원)`,
    };
    updateSession(updated);
    setOnlyMyTasks(true);
    if (nextDept !== 'all') {
      setSelectedDept(nextDept);
    }
  };

  const handleCreateMajorEvent = async (
    event: Omit<MajorEvent, 'id'>,
    recommendedTasks: Omit<TaskItem, 'id'>[]
  ) => {
    if (!session) return;
    await api.createMajorEvent(event, recommendedTasks, session);
    await fetchState(session);
  };

  const handleUpdateMajorEvent = async (
    id: string,
    changes: Omit<MajorEvent, 'id' | 'termId'>,
    moveTasks: boolean
  ) => {
    if (!session) return;
    await api.updateMajorEvent(id, changes, moveTasks, session);
    await fetchState(session);
  };

  /** 삭제했으면 true, 취소했으면 false입니다. */
  const handleDeleteMajorEvent = async (ev: MajorEvent): Promise<boolean> => {
    if (!session || !isPresident) return false;
    const linked = termTasks.filter((t) => t.majorEventId === ev.id).length;
    const effect = linked > 0 ? `\n연결된 업무 ${linked}건도 함께 삭제됩니다.` : '';
    if (!window.confirm(`"${ev.title}" 일정을 삭제할까요?${effect}\n되돌릴 수 없습니다.`)) return false;
    await api.deleteMajorEvent(ev.id, true, session);
    await fetchState(session);
    return true;
  };

  const handleDirectSaveTask = async (payload: Omit<TaskItem, 'id'>, existingId?: string) => {
    if (!session) return;
    if (existingId) {
      await api.updateTask(existingId, payload, session);
    } else {
      await api.createTask(payload, session);
    }
    await fetchState(session);
  };

  /** 삭제했으면 true, 취소했으면 false입니다. */
  const handleDirectDeleteTask = async (task: TaskItem): Promise<boolean> => {
    if (!session) return false;
    if (!window.confirm(`"${task.eventName} - ${task.title}" 업무를 삭제할까요?`)) return false;
    await api.deleteTask(task.id, session);
    await fetchState(session);
    return true;
  };

  const handleToggleComplete = async (task: TaskItem) => {
    if (!session) return;
    const completed = !task.completed;
    fetchSeq.current++; // 누르기 전에 보낸 새로고침 응답이 체크를 되돌리지 않게 합니다.
    const show = (value: boolean) =>
      setState((prev) =>
        prev && {
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === task.id ? { ...t, completed: value } : t)),
        }
      );
    show(completed);
    completing.current++;
    const saving = completeQueue.current.then(() => api.setTaskCompleted(task.id, completed, session));
    completeQueue.current = saving.catch(() => {});
    try {
      await saving;
    } catch (err) {
      show(!completed);
      throw err;
    } finally {
      completing.current--;
      if (completing.current === 0) await fetchState(session);
    }
  };

  const handleRequestSubmit = async (
    action: 'create' | 'update' | 'delete',
    proposedData: Partial<TaskItem> | undefined,
    reason: string,
    targetTask?: TaskItem
  ) => {
    if (!session || !activeTerm || session.department === 'all') return;
    await api.submitChangeRequest(
      {
        termId: activeTerm.id,
        department: session.department as WorkDeptId,
        action,
        targetTaskId: targetTask?.id,
        proposedData,
        reason,
        windowKey: currentWindowKey,
      },
      session
    );
    await fetchState(session);
    alert('회장단에게 수정 요청이 제출되었습니다! 수락 후 달력에 반영됩니다.');
  };

  const handleReviewRequest = async (
    id: string,
    decision: 'approved' | 'rejected',
    note: string
  ) => {
    if (!session) return;
    await api.reviewChangeRequest(id, decision, note, session);
    await fetchState(session);
  };

  const handleSaveEditWindow = async (win: EditWindow) => {
    if (!session) return;
    await api.saveEditWindow(win, session);
    await fetchState(session);
  };

  const handleDeleteEditWindow = async (key: string) => {
    if (!session) return;
    await api.deleteEditWindow(key, session);
    await fetchState(session);
  };

  const handleTogglePublished = async () => {
    if (!session) return;
    const message = isPublished
      ? `${selectedMonth}월 일정을 비공개로 바꿀까요?\n${
          currentEditWindow ? '회장단과 부장만' : '회장단만'
        } 볼 수 있게 됩니다.`
      : `${selectedMonth}월 일정을 부장과 부원 모두에게 공개할까요?\n회장단 전용 일정은 계속 보이지 않습니다.`;
    if (!window.confirm(message)) return;
    await api.setMonthPublished(currentWindowKey, !isPublished, session);
    await fetchState(session);
  };

  /** 수정할 수 있으면 편집 창을, 아니면 이유와 함께 상세 내용을 보여 줍니다. */
  const openTask = (task: TaskItem) => {
    if (isPresident) {
      setTaskModal({ open: true, mode: 'direct_edit', task, defaultDept: task.department });
      return;
    }
    if (isDeptHead && session?.department === task.department) {
      if (isEditWindowOpen) {
        setTaskModal({ open: true, mode: 'request_edit', task, defaultDept: task.department });
      } else {
        setDetail({ task, note: '지금은 수정 요청 기간이 아닙니다. 기간이 열리면 변경을 요청할 수 있습니다.' });
      }
      return;
    }
    setDetail({ task });
  };

  const openTaskCreate = (dateStr?: string) => {
    if (isPresident) {
      setTaskModal({
        open: true,
        mode: 'direct_create',
        task: null,
        defaultDate: dateStr,
        defaultDept: selectedDept === 'all' ? 'planning' : selectedDept,
      });
    } else if (session && session.department !== 'all') {
      if (!isEditWindowOpen) {
        alert(`현재 ${selectedMonth}월 수정 요청 가능 기간이 아닙니다.`);
        return;
      }
      setTaskModal({
        open: true,
        mode: 'request_create',
        task: null,
        defaultDate: dateStr,
        defaultDept: session.department as WorkDeptId,
      });
    }
  };

  if (!session) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
        <div className="w-full max-w-sm">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-100 text-indigo-700">
              <Calendar className="h-6 w-6" />
            </div>
            <h1 className="break-keep text-2xl font-bold tracking-tight text-slate-900">
              아이프렌드 업무일정 관리
            </h1>
          </div>

          {loginNotice && (
            <p role="alert" className="mt-6 break-keep rounded-lg bg-amber-50 px-3.5 py-2.5 text-sm text-amber-950">
              {loginNotice}
            </p>
          )}

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={() => setLoginMode('staff')}
              className={`${BTN.primary} !h-14 w-full !text-base`}
            >
              로그인
            </button>
            <button
              type="button"
              onClick={() => setLoginMode('admin')}
              className={`${BTN.secondary} !h-14 w-full !text-base`}
            >
              관리자로 로그인
            </button>
          </div>
          <p className="mt-4 text-center text-sm text-slate-600">
            부장·부원은 로그인, 회장단은 관리자로 로그인
          </p>
        </div>

        {loginMode && (
          <LoginModal
            mode={loginMode}
            onClose={() => setLoginMode(null)}
            onSuccess={handleLoginSuccess}
          />
        )}
      </div>
    );
  }

  if (!state || !activeTerm) {
    if (!errorMsg) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-slate-50 text-base font-semibold text-slate-700">
          일정을 불러오는 중...
        </div>
      );
    }
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center">
        <div className="text-base font-bold text-rose-700">일정을 불러오지 못했습니다</div>
        <div className="break-keep text-sm text-slate-700">{errorMsg}</div>
        <div className="flex gap-2">
          <button type="button" onClick={() => handleLogout()} className={BTN.secondary}>
            처음으로
          </button>
          <button type="button" onClick={() => fetchState(session)} className={BTN.primary}>
            다시 시도
          </button>
        </div>
      </div>
    );
  }

  if (isPresident && !termId) {
    const terms = [...state.terms].sort((a, b) => b.year - a.year || b.semester - a.semester);
    return (
      <div className="flex min-h-dvh items-center justify-center bg-slate-50 px-4 py-10 text-slate-900">
        <div className="w-full max-w-2xl">
          <div className="text-center">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">기수 선택</h1>
            <p className="mt-2 break-keep text-base text-slate-600">
              이전 기수를 고르면 지난 일정을 참고할 수 있습니다.
            </p>
          </div>
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {terms.map((t, i) => (
              <button
                key={t.id}
                type="button"
                onClick={() => handleSelectTermFromGate(t)}
                className={`rounded-2xl border bg-white p-6 text-left transition hover:bg-indigo-50 ${
                  i === 0 ? 'border-indigo-400 ring-1 ring-indigo-300' : 'border-slate-200'
                }`}
              >
                <span
                  className={`inline-flex rounded-full px-2.5 py-1 text-xs font-bold ${
                    i === 0 ? 'bg-indigo-100 text-indigo-900' : 'bg-slate-200 text-slate-800'
                  }`}
                >
                  {i === 0 ? '최근 기수' : '이전 기수'}
                </span>
                <span className="mt-3 block text-xl font-bold text-slate-900">
                  {t.name} {t.semester}학기
                </span>
                <span className="mt-1 block text-sm text-slate-600 tabular-nums">
                  {t.year}년 {Math.min(...t.months)}~{Math.max(...t.months)}월
                </span>
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => handleLogout()}
            className="mx-auto mt-6 flex h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-slate-600 hover:bg-slate-100"
          >
            <LogOut className="h-4 w-4" />
            로그아웃
          </button>
        </div>
      </div>
    );
  }

  const visibleDepts: DeptId[] = isPresident ? PRESIDENT_DEPTS : PUBLIC_DEPTS;
  const deptsToShowInList: WorkDeptId[] =
    selectedDept === 'all'
      ? isPresident
        ? ALL_WORK_DEPTS
        : WORK_DEPTS
      : [selectedDept];
  const countForDept = (d: DeptId, tasks = monthTasks) =>
    d === 'all' ? tasks.length : tasks.filter((t) => t.department === d).length;
  const allCount = countForDept(selectedDept);
  const remainingCount = countForDept(selectedDept, remainingMonthTasks);
  const canRequestFor = (d: WorkDeptId) =>
    !isPresident && session.department === d && isEditWindowOpen;

  const toggleCompleteFor = (d: WorkDeptId) =>
    isPresident || (isDeptHead && session.department === d) ? handleToggleComplete : undefined;

  const canAddTask = isPresident || (isDeptHead && isEditWindowOpen);

  // PC 달력 옆 패널: 고른 날짜가 이 달에 없으면 오늘(또는 1일)을 보여 줍니다.
  const monthPrefix = `${activeTerm.year}-${String(selectedMonth).padStart(2, '0')}-`;
  const panelDate = selectedDate.startsWith(monthPrefix)
    ? selectedDate
    : todayStr.startsWith(monthPrefix)
      ? todayStr
      : `${monthPrefix}01`;

  const query = taskQuery.trim().toLowerCase();
  const matchesQuery = (t: TaskItem) =>
    !query ||
    [t.title, t.eventName, t.shortEventTag, t.assignee, t.memo].some((v) =>
      v?.toLowerCase().includes(query)
    );
  const searchedTasks = filteredMonthTasks.filter(matchesQuery);
  const searchedDepts = query
    ? deptsToShowInList.filter((d) => searchedTasks.some((t) => t.department === d))
    : deptsToShowInList;

  const shownUnplaced = unplacedTasks.filter(
    (t) =>
      (selectedDept === 'all' || t.department === selectedDept) &&
      (taskListScope === 'all' || isTaskRemaining(t, todayStr)) &&
      (isMobileUI || matchesQuery(t))
  );
  const unplacedCount = countForDept(selectedDept, unplacedTasks);

  // 달력에는 자리가 없으므로 건수만 알리고 업무표로 보냅니다.
  const unplacedLink = !isMonthHidden && unplacedCount > 0 && (
    <button
      type="button"
      onClick={() => {
        setTaskListScope('all');
        setTaskQuery('');
        setMobileTab('list');
        setViewMode('list');
      }}
      className="flex min-h-11 w-full shrink-0 items-center justify-between gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-left text-sm font-semibold text-amber-950 hover:bg-amber-100"
    >
      <span className="break-keep">달력에 없는 업무 {unplacedCount}건 (날짜 미정·학기 밖)</span>
      <span className="shrink-0">보기</span>
    </button>
  );

  const unplacedHeading = (
    <div className="px-1">
      <h2 className="text-base font-bold text-slate-900">달력에 없는 업무 {shownUnplaced.length}건</h2>
      <p className="break-keep text-sm text-slate-600">
        날짜가 없거나 이 학기 밖의 업무입니다. 학기 안의 날짜를 정하면 그 달에 나옵니다.
      </p>
    </div>
  );

  const monthTabs = (fill: boolean) => (
    <Segmented
      label="월 선택"
      fill={fill}
      plain
      value={selectedMonth}
      onChange={setSelectedMonth}
      options={activeTerm.months.map((m) => {
        const key = getMonthKey(activeTerm.id, activeTerm.year, m);
        // 부원이 볼 수 없는 달에 자물쇠를 붙입니다.
        const locked = !state.publishedMonths?.includes(key);
        return {
          value: m,
          label: (
            <span className="relative">
              {m}월
              {locked && (
                <Lock aria-label="비공개" className="absolute -right-2.5 -top-0.5 h-2.5 w-2.5 text-slate-500" />
              )}
            </span>
          ),
        };
      })}
    />
  );

  const scopeTabs = (fill: boolean) => (
    <Segmented
      label="업무 범위"
      fill={fill}
      value={taskListScope}
      onChange={setTaskListScope}
      options={[
        { value: 'all', label: `전체 ${allCount}` },
        { value: 'remaining', label: `남은 업무 ${remainingCount}` },
      ]}
    />
  );

  const memberFilter = isMemberOnly && (
    <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-3">
      <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-slate-700">내 이름</span>
        <select
          value={termMembers.find((m) => m.name === activeMemberName)?.id || ''}
          onChange={(e) => handleChangeMemberProfile(e.target.value)}
          className={INPUT_CLASS}
        >
          <option value="">
            {activeMemberName && !termMembers.some((m) => m.name === activeMemberName)
              ? `${activeMemberName} (명단 등록 전)`
              : '전체 부원'}
          </option>
          {termMembers
            .filter((m) => m.department !== 'president')
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({DEPT_META[m.department as WorkDeptId].name})
              </option>
            ))}
        </select>
      </label>
      <label className="flex min-h-8 cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
        <input
          type="checkbox"
          checked={onlyMyTasks}
          disabled={!activeMemberName}
          onChange={(e) => setOnlyMyTasks(e.target.checked)}
          className="h-4 w-4 accent-indigo-400"
        />
        내 담당 업무만 보기
      </label>
    </div>
  );

  const publishStatus = !isMemberOnly && !isMonthHidden && (
    <div className="flex items-center justify-between gap-2 px-3">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
          {isPublished ? (
            <Eye className="h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <EyeOff className="h-4 w-4 shrink-0 text-slate-500" />
          )}
          {selectedMonth}월 {isPublished ? '공개' : '비공개'}
        </div>
        <div className="mt-0.5 break-keep text-xs text-slate-600">
          {isPublished
            ? '부장·부원 모두 볼 수 있음'
            : currentEditWindow
              ? '회장단·부장만 볼 수 있음'
              : '회장단만 볼 수 있음'}
        </div>
      </div>
      {isPresident && (
        <button
          type="button"
          onClick={handleTogglePublished}
          className={`h-9 shrink-0 rounded-lg px-2.5 text-xs font-semibold ${
            isPublished
              ? 'text-slate-700 hover:bg-slate-100'
              : 'bg-indigo-200 text-indigo-950 hover:bg-indigo-300'
          }`}
        >
          {isPublished ? '비공개로' : '공개하기'}
        </button>
      )}
    </div>
  );

  const hiddenMonthNotice = (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-12 text-center">
      <Lock className="mx-auto h-6 w-6 text-slate-400" />
      <p className="mt-3 break-keep text-base font-bold text-slate-900">
        {selectedMonth}월 일정은 아직 공개되지 않았습니다
      </p>
      <p className="mt-1 break-keep text-sm text-slate-600">회장단이 공개하면 여기에 나옵니다.</p>
    </div>
  );

  const editWindowStatus = !isMemberOnly && (
    <div className="flex items-center justify-between gap-2 px-3">
      <div className="min-w-0">
        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
          {isEditWindowOpen ? (
            <Unlock className="h-4 w-4 shrink-0 text-emerald-700" />
          ) : (
            <Lock className="h-4 w-4 shrink-0 text-slate-500" />
          )}
          수정 요청 {isEditWindowOpen ? '가능' : '닫힘'}
        </div>
        <div className="mt-0.5 text-xs text-slate-600 tabular-nums">
          {currentEditWindow
            ? `${formatDateDow(currentEditWindow.startDate)} ~ ${formatDateDow(currentEditWindow.endDate)}`
            : '설정된 기간 없음'}
        </div>
        {currentEditWindow?.forceOpen && (
          <div className="mt-0.5 break-keep text-xs text-slate-600">날짜와 상관없이 열어 둠</div>
        )}
        {currentEditWindow?.note && !isDefaultWindowNote(currentEditWindow.note) && (
          <p className="mt-1.5 break-keep text-xs text-slate-800 [overflow-wrap:anywhere]">
            {currentEditWindow.note}
          </p>
        )}
      </div>
      {isPresident && (
        <button
          type="button"
          onClick={() => setEditWindowOpen(true)}
          aria-label="수정 요청 기간 변경"
          className="h-9 shrink-0 rounded-lg px-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
        >
          변경
        </button>
      )}
    </div>
  );

  const offlineNotice = errorMsg && (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950"
    >
      <p className="min-w-0 flex-1 basis-60 break-keep">
        <strong className="block">최신 일정을 불러오지 못해 마지막 내용을 보여 드리고 있습니다.</strong>
        연결되면 자동으로 다시 불러옵니다.
      </p>
      <button type="button" onClick={() => fetchState(session)} className={BTN.secondary}>
        지금 다시 시도
      </button>
    </div>
  );

  const recommendBanner = isPresident && remainingMonthPreset && (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-indigo-50 px-4 py-3">
      <div className="min-w-0 flex-1 basis-60">
        <h2 className="text-sm font-bold text-slate-900">
          {isPartiallyAdopted
            ? `아직 채택하지 않은 추천 일정이 ${remainingPresetCount}건 있습니다`
            : remainingMonthPreset.headline}
        </h2>
        <p className="text-sm text-slate-600">
          주요 일정 {remainingMonthPreset.majorEvents.length}건, 부서 업무{' '}
          {remainingMonthPreset.tasks.length}건
        </p>
      </div>
      <button type="button" onClick={() => setRecommendOpen(true)} className={BTN.secondary}>
        추천 일정 확인
      </button>
    </div>
  );

  // 부원이 '내 담당 업무만'을 켰는데 배정된 업무가 없을 때
  const noMyTasks = isMemberOnly &&
    !isMonthHidden &&
    onlyMyTasks &&
    activeMemberName &&
    monthTasks.length === 0 && (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-100 px-4 py-3">
        <p className="break-keep text-sm text-slate-800">
          {selectedMonth}월에 {activeMemberName} 님이 맡은 업무가 아직 없습니다.
        </p>
        <button type="button" onClick={() => setOnlyMyTasks(false)} className={BTN.secondary}>
          전체 업무 보기
        </button>
      </div>
    );

  const noRemaining = taskListScope === 'remaining' && remainingCount === 0 && (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-10 text-center">
      <p className="mb-4 text-sm text-slate-700">
        {selectedMonth}월에는 남은 업무가 없습니다.
      </p>
      <button type="button" onClick={() => setTaskListScope('all')} className={BTN.secondary}>
        전체 업무 {allCount}건 보기
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 md:bg-white">
      {/* Main Interactive App (Hidden during Print) */}
      <div className="no-print">
        {isMobileUI ? (
          /* ===================== MOBILE VERSION ===================== */
          <div
            className={
              isSmallScreen
                ? 'min-h-dvh w-full'
                : 'mx-auto min-h-dvh w-full max-w-[420px] border-x border-slate-200 bg-slate-50 shadow-xl'
            }
          >
            <header className="sticky top-0 z-30 space-y-2 border-b border-slate-200 bg-white px-3 py-2">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={!isPresident}
                  onClick={() => chooseTerm(null)}
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700"
                  aria-label={isPresident ? '기수 선택 화면으로' : '아이프렌드 일정'}
                >
                  <Calendar className="h-5 w-5" />
                </button>
                <select
                  value={activeTerm.id}
                  onChange={(e) => chooseTerm(e.target.value)}
                  aria-label="기수 선택"
                  className="h-11 min-w-0 flex-1 truncate rounded-lg bg-white px-1.5 text-base font-bold text-slate-900"
                >
                  {state.terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} {t.semester}학기
                    </option>
                  ))}
                </select>
                {!isSmallScreen && (
                  <button
                    type="button"
                    onClick={() => setDeviceOverride('pc')}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
                    aria-label="PC 화면으로 전환"
                    title="PC 화면으로 전환"
                  >
                    <Monitor className="h-5 w-5" />
                  </button>
                )}
                {isPresident && (
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 active:bg-slate-100"
                    aria-label="설정"
                  >
                    <Settings className="h-5 w-5" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleLogout()}
                  className="inline-flex h-11 max-w-[112px] shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-slate-700 active:bg-slate-100"
                  aria-label={`${session.memberName || session.label} 로그아웃`}
                >
                  <span className="truncate">{session.memberName || session.label}</span>
                  <LogOut className="h-4 w-4 shrink-0" />
                </button>
              </div>
              {monthTabs(true)}
            </header>

            <main className="space-y-3 px-3 pb-28 pt-3">
              <div
                role="group"
                aria-label="부서 선택"
                className="relative -mx-3 flex gap-2 overflow-x-auto px-3 [scrollbar-width:none]"
              >
                {visibleDepts.map((d) => (
                  <button
                    key={d}
                    ref={selectedDept === d ? centerInRow : undefined}
                    type="button"
                    aria-pressed={selectedDept === d}
                    onClick={() => setSelectedDept(d)}
                    className={`inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-semibold ${
                      selectedDept === d
                        ? 'border-indigo-400 bg-indigo-200 text-indigo-950'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {selectedDept !== d && (
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: DEPT_META[d].accentHex }}
                      />
                    )}
                    {DEPT_META[d].name}
                  </button>
                ))}
              </div>

              {offlineNotice}
              {publishStatus && <div className="rounded-xl bg-white py-2.5">{publishStatus}</div>}
              {memberFilter}
              {noMyTasks}
              {isPresident && !state.initialPinSetupDone && (
                <p className="rounded-xl bg-indigo-50 px-4 py-3 text-sm text-slate-800">
                  초기 세팅은 PC에서 해 주세요.
                </p>
              )}

              {isMonthHidden ? (
                hiddenMonthNotice
              ) : mobileTab === 'calendar' ? (
                <>
                {unplacedLink}
                <MobileCalendarView
                  year={activeTerm.year}
                  month={selectedMonth}
                  deptId={selectedDept}
                  majorEvents={termMajorEvents}
                  tasks={displayTermTasks}
                  feedbackSourceTasks={termTasks}
                  members={termMembers}
                  today={todayStr}
                  canAddTask={canAddTask}
                  onSelectTask={openTask}
                  onSelectEvent={isPresident ? setEventModal : undefined}
                  onAddTaskOnDate={isMemberOnly ? undefined : (d) => openTaskCreate(d)}
                />
                </>
              ) : (
                <>
                  {scopeTabs(true)}
                  {noRemaining ||
                    deptsToShowInList.map((dept) => (
                      <MobileTaskCardList
                        key={dept}
                        department={dept}
                        tasks={filteredMonthTasks}
                        today={todayStr}
                        canDirectEdit={isPresident}
                        canRequestEdit={canRequestFor(dept)}
                        onEditTask={openTask}
                        onDeleteTask={handleDirectDeleteTask}
                        onRequestChange={openTask}
                        onToggleComplete={toggleCompleteFor(dept)}
                      />
                    ))}
                  {shownUnplaced.length > 0 && (
                    <div className="space-y-2.5 pt-4">
                      {unplacedHeading}
                      {deptsToShowInList
                        .filter((dept) => shownUnplaced.some((t) => t.department === dept))
                        .map((dept) => (
                          <MobileTaskCardList
                            key={dept}
                            department={dept}
                            tasks={shownUnplaced}
                            today={todayStr}
                            canDirectEdit={isPresident}
                            canRequestEdit={canRequestFor(dept)}
                            onEditTask={openTask}
                            onDeleteTask={handleDirectDeleteTask}
                            onRequestChange={openTask}
                            onToggleComplete={toggleCompleteFor(dept)}
                          />
                        ))}
                    </div>
                  )}
                </>
              )}
              {editWindowStatus}
              <button
                type="button"
                onClick={() => setGuideOpen(true)}
                className="flex h-11 w-full items-center justify-center gap-1.5 text-sm font-semibold text-slate-600"
              >
                <CircleHelp className="h-4 w-4" />
                이용 방법
              </button>
            </main>

            <nav
              aria-label="주요 메뉴"
              className={`safe-bottom fixed bottom-0 z-30 grid border-t border-slate-200 bg-white px-2 pt-1 text-xs font-semibold ${
                isMemberOnly ? 'grid-cols-3' : 'grid-cols-5'
              } ${isSmallScreen ? 'inset-x-0' : 'left-1/2 w-full max-w-[420px] -translate-x-1/2'}`}
            >
              <button
                type="button"
                aria-pressed={mobileTab === 'calendar'}
                onClick={() => setMobileTab('calendar')}
                className={`${NAV_ITEM} ${mobileTab === 'calendar' ? 'text-indigo-700' : 'text-slate-600'}`}
              >
                <span className={NAV_ICON}>
                  <Calendar className="h-5 w-5" />
                </span>
                달력
              </button>
              <button
                type="button"
                aria-pressed={mobileTab === 'list'}
                onClick={() => setMobileTab('list')}
                className={`${NAV_ITEM} ${mobileTab === 'list' ? 'text-indigo-700' : 'text-slate-600'}`}
              >
                <span className={NAV_ICON}>
                  <ClipboardList className="h-5 w-5" />
                </span>
                업무표
              </button>
              {!isMemberOnly && (
                <>
                  <button
                    type="button"
                    onClick={() => (isPresident ? setEventModal('new') : openTaskCreate())}
                    className={`${NAV_ITEM} text-slate-600`}
                  >
                    <span className={`${NAV_ICON} bg-indigo-200 text-indigo-950`}>
                      <Plus className="h-5 w-5" />
                    </span>
                    {isPresident ? '일정 등록' : '추가 요청'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setApprovalOpen(true)}
                    className={`${NAV_ITEM} text-slate-600`}
                  >
                    <span className={NAV_ICON}>
                      <Inbox className="h-5 w-5" />
                      {pendingCount > 0 && (
                        <span className="absolute -top-0.5 left-7 min-w-5 rounded-full bg-rose-200 px-1 text-center text-xs font-bold leading-5 text-rose-950">
                          {pendingCount}
                        </span>
                      )}
                    </span>
                    {isPresident ? '요청함' : '내 요청'}
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={isMonthHidden}
                onClick={() => setPrintOpen(true)}
                className={`${NAV_ITEM} text-slate-600 disabled:opacity-40`}
              >
                <span className={NAV_ICON}>
                  <Printer className="h-5 w-5" />
                </span>
                PDF
              </button>
            </nav>
          </div>
        ) : (
          /* ===================== PC VERSION ===================== */
          <div className="flex h-screen overflow-hidden">
            <aside className="flex h-full w-60 shrink-0 flex-col border-r border-slate-200 bg-white">
              <div className="space-y-3 border-b border-slate-200 p-4">
                <button
                  type="button"
                  disabled={!isPresident}
                  onClick={() => chooseTerm(null)}
                  className="flex w-full items-center gap-2.5 rounded-lg text-left"
                  title={isPresident ? '기수 선택 화면으로' : undefined}
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                    <Calendar className="h-5 w-5" />
                  </span>
                  <span className="text-base font-bold tracking-tight text-slate-900">
                    아이프렌드 일정
                  </span>
                </button>
                <select
                  value={activeTerm.id}
                  onChange={(e) => chooseTerm(e.target.value)}
                  aria-label="기수 선택"
                  className={`${INPUT_CLASS} font-semibold`}
                >
                  {state.terms.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} {t.semester}학기 ({t.year}년)
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 space-y-6 overflow-y-auto p-3">
                {memberFilter}

                <nav aria-label="부서 선택" className="space-y-1">
                  <h2 className="mb-1 px-3 text-xs font-semibold text-slate-600">부서</h2>
                  {visibleDepts.map((d) => {
                    const isActive = selectedDept === d;
                    return (
                      <button
                        key={d}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setSelectedDept(d)}
                        className={`flex h-10 w-full items-center gap-2.5 rounded-lg px-3 text-sm transition ${
                          isActive
                            ? 'bg-indigo-50 font-bold text-indigo-700'
                            : 'font-medium text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <span
                          className="h-2.5 w-2.5 rounded-full"
                          style={{ backgroundColor: DEPT_META[d].accentHex }}
                        />
                        {DEPT_META[d].name}
                        {userDept === d && (
                          <span className="rounded bg-slate-200 px-1.5 text-xs font-semibold text-slate-700">
                            내 부서
                          </span>
                        )}
                        <span className="ml-auto text-sm font-medium text-slate-500 tabular-nums">
                          {countForDept(d)}
                        </span>
                      </button>
                    );
                  })}
                </nav>

                {publishStatus}
                {editWindowStatus}
              </div>

              <div className="space-y-0.5 border-t border-slate-200 p-3">
                {!isMemberOnly && (
                  <button type="button" onClick={() => setApprovalOpen(true)} className={SIDE_ITEM}>
                    <Inbox className="h-4 w-4 text-slate-500" />
                    {isPresident ? '수정 요청함' : '내 요청 현황'}
                    {pendingCount > 0 && (
                      <span className="ml-auto min-w-6 rounded-full bg-rose-200 px-1.5 text-center text-xs font-bold leading-6 text-rose-950 tabular-nums">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                )}
                {isPresident && (
                  <button type="button" onClick={() => setSettingsOpen(true)} className={SIDE_ITEM}>
                    <Settings className="h-4 w-4 text-slate-500" />
                    설정
                  </button>
                )}
                <button type="button" onClick={() => setGuideOpen(true)} className={SIDE_ITEM}>
                  <CircleHelp className="h-4 w-4 text-slate-500" />
                  이용 방법
                </button>
                <button
                  type="button"
                  onClick={() => setDeviceOverride('mobile')}
                  className={SIDE_ITEM}
                >
                  <Smartphone className="h-4 w-4 text-slate-500" />
                  모바일 화면 보기
                </button>
                <button type="button" onClick={() => handleLogout()} className={SIDE_ITEM}>
                  <LogOut className="h-4 w-4 text-slate-500" />
                  로그아웃
                  <span className="ml-auto truncate text-xs text-slate-600">{session.label}</span>
                </button>
              </div>
            </aside>

            <div className="flex min-w-0 flex-1 flex-col">
              <header className="shrink-0 border-b border-slate-200 bg-white px-6 py-4 2xl:px-8">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <h1 className="flex items-center gap-2.5 whitespace-nowrap text-xl font-bold tracking-tight text-slate-900">
                    {activeTerm.year}년 {selectedMonth}월
                    <span className="inline-flex items-center gap-1.5 text-base font-semibold text-slate-600">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: DEPT_META[selectedDept].accentHex }}
                      />
                      {DEPT_META[selectedDept].name}
                    </span>
                  </h1>
                  {monthTabs(false)}
                  <div className="ml-auto flex flex-wrap items-center gap-2">
                    <Segmented
                      label="보기 방식"
                      value={viewMode}
                      onChange={setViewMode}
                      options={[
                        { value: 'calendar', label: '달력' },
                        { value: 'list', label: '업무 리스트' },
                      ]}
                    />
                    <button
                      type="button"
                      disabled={isMonthHidden}
                      onClick={() => setPrintOpen(true)}
                      className={BTN.secondary}
                    >
                      <Printer className="h-4 w-4" />
                      PDF
                    </button>
                    {isPresident && (
                      <>
                        <button type="button" onClick={() => openTaskCreate()} className={BTN.secondary}>
                          <Plus className="h-4 w-4" />
                          업무 추가
                        </button>
                        <button
                          type="button"
                          onClick={() => setEventModal('new')}
                          className={BTN.primary}
                        >
                          <CalendarPlus className="h-4 w-4" />
                          주요 일정 등록
                        </button>
                      </>
                    )}
                    {isDeptHead && session.department !== 'all' && (
                      <button
                        type="button"
                        disabled={!isEditWindowOpen}
                        onClick={() => openTaskCreate()}
                        title={isEditWindowOpen ? undefined : '수정 요청 기간이 아닙니다'}
                        className={BTN.primary}
                      >
                        <Plus className="h-4 w-4" />
                        {DEPT_META[session.department].name} 업무 추가 요청
                      </button>
                    )}
                  </div>
                </div>
              </header>

              {/* 월·부서·보기를 바꾸면 맨 위부터 보이도록 key로 스크롤을 초기화합니다. */}
              <main
                key={`${selectedMonth}-${selectedDept}-${viewMode}`}
                className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-6 2xl:p-8"
              >
                {offlineNotice}
                {noMyTasks}
                {recommendBanner}
                {viewMode === 'calendar' && unplacedLink}

                {isMonthHidden ? (
                  hiddenMonthNotice
                ) : viewMode === 'calendar' ? (
                  <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_15rem] gap-6 xl:grid-cols-[minmax(0,1fr)_18rem] xl:grid-rows-[minmax(0,1fr)] 2xl:grid-cols-[minmax(0,1fr)_21rem]">
                    <CalendarGrid
                      year={activeTerm.year}
                      month={selectedMonth}
                      deptId={selectedDept}
                      majorEvents={termMajorEvents}
                      tasks={displayTermTasks}
                      feedbackSourceTasks={termTasks}
                      members={termMembers}
                      today={todayStr}
                      selectedDate={panelDate}
                      onSelectTask={openTask}
                      onSelectEvent={isPresident ? setEventModal : undefined}
                      onSelectDate={setSelectedDate}
                      onAddOnDate={canAddTask ? openTaskCreate : undefined}
                    />
                    <DayPanel
                      year={activeTerm.year}
                      month={selectedMonth}
                      date={panelDate}
                      today={todayStr}
                      deptId={selectedDept}
                      majorEvents={termMajorEvents}
                      monthMajorEvents={monthMajorEvents}
                      tasks={displayTermTasks}
                      feedbackSourceTasks={termTasks}
                      members={termMembers}
                      onSelectDate={setSelectedDate}
                      onSelectTask={openTask}
                      onAddTask={canAddTask ? openTaskCreate : undefined}
                      onEditMajorEvent={isPresident ? setEventModal : undefined}
                      onDeleteMajorEvent={isPresident ? handleDeleteMajorEvent : undefined}
                    />
                  </div>
                ) : (
                  <div className="shrink-0 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {scopeTabs(false)}
                      <label className="relative block w-72">
                        <span className="sr-only">업무 검색</span>
                        <Search className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-500" />
                        <input
                          type="search"
                          value={taskQuery}
                          onChange={(e) => setTaskQuery(e.target.value)}
                          placeholder="업무, 행사, 담당자 검색"
                          className={`${INPUT_CLASS} !pl-9`}
                        />
                      </label>
                    </div>

                    {!query && monthFeedbackItems.length > 0 && (
                      <FeedbackTable items={monthFeedbackItems} />
                    )}

                    {noRemaining ||
                      (query && searchedDepts.length === 0 ? (
                        <p className="py-10 text-center text-sm text-slate-700">
                          {selectedMonth}월 {DEPT_META[selectedDept].name} 업무에서 “{taskQuery.trim()}”을(를) 찾지
                          못했습니다.
                        </p>
                      ) : (
                        searchedDepts.map((dept) => (
                          <TaskListTable
                            key={dept}
                            department={dept}
                            tasks={searchedTasks}
                            today={todayStr}
                            canDirectEdit={isPresident}
                            canRequestEdit={canRequestFor(dept)}
                            onEditTask={openTask}
                            onDeleteTask={handleDirectDeleteTask}
                            onRequestChange={openTask}
                            onToggleComplete={toggleCompleteFor(dept)}
                          />
                        ))
                      ))}

                    {shownUnplaced.length > 0 && (
                      <div className="space-y-4">
                        {unplacedHeading}
                        {deptsToShowInList
                          .filter((dept) => shownUnplaced.some((t) => t.department === dept))
                          .map((dept) => (
                            <TaskListTable
                              key={dept}
                              department={dept}
                              tasks={shownUnplaced}
                              today={todayStr}
                              canDirectEdit={isPresident}
                              canRequestEdit={canRequestFor(dept)}
                              onEditTask={openTask}
                              onDeleteTask={handleDirectDeleteTask}
                              onRequestChange={openTask}
                              onToggleComplete={toggleCompleteFor(dept)}
                            />
                          ))}
                      </div>
                    )}
                  </div>
                )}
              </main>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated A4 Landscape Print View */}
      <PrintView
        term={activeTerm}
        month={selectedMonth}
        majorEvents={isMonthHidden ? [] : termMajorEvents}
        tasks={isMonthHidden ? [] : displayTermTasks}
        feedbackSourceTasks={isMonthHidden ? [] : termTasks}
        members={termMembers}
        config={printConfig}
      />

      {/* Modals */}
      {guideOpen && <GuideModal role={session.role} onClose={() => setGuideOpen(false)} />}
      {detail && (
        <TaskDetailModal task={detail.task} note={detail.note} onClose={() => setDetail(null)} />
      )}

      {eventModal && (
        <MajorEventModal
          editing={eventModal === 'new' ? undefined : eventModal}
          linkedTaskCount={
            eventModal === 'new'
              ? 0
              : state.tasks.filter((t) => t.majorEventId === eventModal.id).length
          }
          termId={activeTerm.id}
          defaultYear={activeTerm.year}
          defaultMonth={selectedMonth}
          rules={state.rules}
          members={termMembers}
          onClose={() => setEventModal(null)}
          onSubmit={handleCreateMajorEvent}
          onDelete={handleDeleteMajorEvent}
          onUpdate={async (changes, moveTasks) => {
            if (eventModal !== 'new') await handleUpdateMajorEvent(eventModal.id, changes, moveTasks);
          }}
        />
      )}

      <TaskEditorModal
        open={taskModal.open}
        mode={taskModal.mode}
        termId={activeTerm.id}
        defaultDepartment={taskModal.defaultDept}
        defaultDate={taskModal.defaultDate}
        initialTask={taskModal.task}
        members={termMembers}
        onClose={() => setTaskModal((p) => ({ ...p, open: false }))}
        onDirectSave={handleDirectSaveTask}
        onDirectDelete={handleDirectDeleteTask}
        onRequestSubmit={handleRequestSubmit}
      />

      <ApprovalPanelModal
        open={approvalOpen}
        isPresident={isPresident}
        requests={termRequests}
        tasks={state.tasks}
        onClose={() => setApprovalOpen(false)}
        onReview={handleReviewRequest}
      />

      <EditWindowModal
        open={editWindowOpen}
        termId={activeTerm.id}
        year={activeTerm.year}
        month={selectedMonth}
        currentWindow={currentEditWindow}
        isPublished={isPublished}
        onClose={() => setEditWindowOpen(false)}
        onSave={handleSaveEditWindow}
        onDelete={handleDeleteEditWindow}
      />

      <SettingsModal
        open={settingsOpen}
        activeTerm={activeTerm}
        rules={state.rules}
        members={state.members}
        roles={state.roles}
        onClose={() => setSettingsOpen(false)}
        onSaveRules={async (rules: RecommendationRule[]) => {
          if (!session) return;
          await api.saveRules(rules, session);
          await fetchState(session);
        }}
        onAddMember={async (member: Omit<Member, 'id'>) => {
          if (!session) return;
          await api.addMember(member, session);
          await fetchState(session);
        }}
        onAddMembers={async (list) => {
          const result = await api.addMembers(activeTerm.id, list, session);
          await fetchState(session);
          return result;
        }}
        onUpdateMember={async (id, member) => {
          await api.updateMember(id, member, session);
          await fetchState(session);
        }}
        onDeleteMember={async (id: string) => {
          if (!session) return;
          await api.deleteMember(id, session);
          await fetchState(session);
        }}
        onCreateTerm={async (payload) => {
          if (!session) return;
          const created = await api.createTerm(payload, session);
          await fetchState(session);
          chooseTerm(created.id);
        }}
        canDeleteTerm={
          activeTerm.id !== '28-1' &&
          [termMembers, termMajorEvents, termTasks, termRequests].every((list) => list.length === 0)
        }
        onDeleteTerm={async () => {
          await api.deleteTerm(activeTerm.id, session);
          setSettingsOpen(false);
          chooseTerm(null);
          await fetchState(session);
        }}
        onSaveRoles={async (roles: RoleConfig[]) => {
          if (!session) return;
          await api.saveRoles(roles, session);
          // Update own session PIN if president changed it
          const myRole = roles.find((r) => r.role === session.role);
          if (myRole && myRole.pin !== session.pin) {
            updateSession({ ...session, pin: myRole.pin });
          } else {
            await fetchState(session);
          }
        }}
        isMobile={isMobileUI}
        onBackup={() => downloadBackup(session)}
        onRestore={async (backup) => {
          await api.restore(backup.data, session);
          await fetchState(session);
        }}
      />

      <PrintModal
        open={printOpen}
        isPresident={isPresident}
        year={activeTerm.year}
        month={selectedMonth}
        config={printConfig}
        onChangeConfig={setPrintConfig}
        onClose={() => setPrintOpen(false)}
        onExecutePrint={() => {
          setPrintOpen(false);
          setTimeout(() => window.print(), 150);
        }}
      />

      <SemesterRecommendModal
        open={recommendOpen && !isMobileUI}
        termName={activeTerm.name}
        year={activeTerm.year}
        bundle={remainingMonthPreset}
        onClose={() => setRecommendOpen(false)}
        onAdopt={handleAdoptMonthBundle}
      />

      <InitialPinSetupModal
        open={pinSetupOpen && !isMobileUI}
        termName={activeTerm.name}
        roles={state.roles}
        onClose={() => {
          setPinSetupOpen(false);
          if (activeTerm.semester === 1 && isMonthEmpty && monthPreset) {
            setTimeout(() => setRecommendOpen(true), 150);
          }
        }}
        onSave={async (roles: RoleConfig[]) => {
          if (!session) return;
          await api.saveRoles(roles, session);
          const myRole = roles.find((r) => r.role === session.role);
          const nextSession =
            myRole && myRole.pin !== session.pin
              ? { ...session, pin: myRole.pin }
              : session;
          if (nextSession !== session) {
            updateSession(nextSession);
          }
          await fetchState(nextSession);
        }}
      />
    </div>
  );
}

export default App;
