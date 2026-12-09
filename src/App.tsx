import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CalendarClock,
  CalendarPlus,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Inbox,
  LayoutGrid,
  Lock,
  LogIn,
  LogOut,
  Monitor,
  Plus,
  Printer,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Unlock,
  User,
  ArrowRight,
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
  type WorkDeptId,
} from '../shared/types';
import { getMonthKey } from '../shared/recommender';
import { getSemester1Preset } from '../shared/semester1Presets';
import { api, type AuthSession, type ServerState } from './api';
import { CalendarGrid } from './components/CalendarGrid';
import { TaskListTable } from './components/TaskListTable';
import { MobileCalendarView } from './components/MobileCalendarView';
import { MobileTaskCardList } from './components/MobileTaskCardList';
import { MajorEventModal } from './components/MajorEventModal';
import { TaskEditorModal } from './components/TaskEditorModal';
import { SettingsModal } from './components/SettingsModal';
import { LoginModal } from './components/LoginModal';
import { ApprovalPanelModal } from './components/ApprovalPanelModal';
import { EditWindowModal } from './components/EditWindowModal';
import { PrintModal, type PrintConfig } from './components/PrintModal';
import { PrintView } from './components/PrintView';
import { SemesterRecommendModal } from './components/SemesterRecommendModal';
import { InitialPinSetupModal } from './components/InitialPinSetupModal';
import { getTasksForMonth } from './utils/calendarEntries';

const SESSION_STORAGE_KEY = 'ifriend_scheduler_session_v1';
const TERM_GATE_KEY = 'ifriend_term_selected_v1';
const PUBLIC_DEPTS: DeptId[] = ['all', 'planning', 'pr', 'admin', 'translation', 'mission'];
const PRESIDENT_DEPTS: DeptId[] = ['all', 'president', 'planning', 'pr', 'admin', 'translation', 'mission'];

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
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [showTermGate, setShowTermGate] = useState<boolean>(() => {
    try {
      return !sessionStorage.getItem(TERM_GATE_KEY);
    } catch {
      return true;
    }
  });
  const [recommendOpen, setRecommendOpen] = useState(false);
  const [pinSetupOpen, setPinSetupOpen] = useState(false);
  const [pendingGateTermId, setPendingGateTermId] = useState<string | null>(null);

  const [selectedMonth, setSelectedMonth] = useState<number>(1);
  const [selectedDept, setSelectedDept] = useState<DeptId>('all');
  const [deptExpanded, setDeptExpanded] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'both' | 'calendar' | 'list'>('both');
  const [taskListScope, setTaskListScope] = useState<'all' | 'remaining'>('all');
  const [onlyMyTasks, setOnlyMyTasks] = useState<boolean>(true);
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
  const [loginOpen, setLoginOpen] = useState(false);
  const [majorEventOpen, setMajorEventOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [approvalOpen, setApprovalOpen] = useState(false);
  const [editWindowOpen, setEditWindowOpen] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);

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

  const fetchState = useCallback(async (auth: AuthSession | null) => {
    try {
      const data = await api.getState(auth);
      // Reset local session & term gate once if DB was freshly reset
      const RESET_MARKER = '2026-12-10-reset-1';
      if (localStorage.getItem('ifriend_reset_marker') !== RESET_MARKER) {
        localStorage.removeItem(SESSION_STORAGE_KEY);
        sessionStorage.removeItem(TERM_GATE_KEY);
        localStorage.setItem('ifriend_reset_marker', RESET_MARKER);
        setSession(null);
        setShowTermGate(true);
      }
      setState(data);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : '서버 연결에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchState(session);
  }, [fetchState, session]);

  const activeTerm = useMemo(() => {
    if (!state) return null;
    return state.terms.find((t) => t.id === state.activeTermId) || state.terms[0] || null;
  }, [state]);

  // Keep selectedMonth within activeTerm months (or adjacent prep month)
  useEffect(() => {
    if (!activeTerm) return;
    if (!activeTerm.months.includes(selectedMonth)) {
      setSelectedMonth(activeTerm.months[0]);
    }
  }, [activeTerm, selectedMonth]);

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
      if (assignees.includes(activeMemberName)) return true;
      if (t.assignee === '전원' && activeMemberDept && t.department === activeMemberDept) {
        return true;
      }
      return false;
    });
  }, [termTasks, isMemberOnly, onlyMyTasks, activeMemberName, activeMemberDept]);

  const monthTasks = useMemo(() => {
    if (!activeTerm) return [];
    return getTasksForMonth(displayTermTasks, activeTerm.year, selectedMonth, termMajorEvents);
  }, [displayTermTasks, activeTerm, selectedMonth, termMajorEvents]);

  const todayStr = state?.serverToday || new Date().toISOString().slice(0, 10);

  const remainingMonthTasks = useMemo(() => {
    return monthTasks.filter((t) => {
      const latestDate = t.uploadDate || t.finalDate || t.draftDate;
      if (!latestDate) return true;
      return latestDate >= todayStr;
    });
  }, [monthTasks, todayStr]);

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
          return t.draftDate >= todayStr;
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

  const handleLoginSuccess = async (auth: AuthSession) => {
    setSession(auth);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(auth));

    const requestedTermId = pendingGateTermId;
    let resolvedTermId = requestedTermId;
    if (requestedTermId === '27-2' && auth.role !== 'president') {
      resolvedTermId = '28-1';
      alert('27기 기록은 회장단만 확인할 수 있어 28기 화면으로 이동합니다.');
    }

    if (resolvedTermId) {
      setPendingGateTermId(null);
      try {
        await api.setActiveTerm(resolvedTermId, auth);
      } catch {
        // ignore if already active or restricted
      }
      try {
        sessionStorage.setItem(TERM_GATE_KEY, resolvedTermId);
      } catch {
        // ignore storage errors
      }
      setShowTermGate(false);
    }

    const fresh = await api.getState(auth);
    setState(fresh);
    const chosen = fresh.terms.find((t) => t.id === (resolvedTermId || fresh.activeTermId));
    if (resolvedTermId && chosen) {
      setSelectedMonth(resolvedTermId === '27-2' ? 11 : chosen.months[0] || 1);
    }

    if (auth.role === 'member') {
      setOnlyMyTasks(true);
      if (auth.memberDepartment && auth.memberDepartment !== 'all') {
        setSelectedDept(auth.memberDepartment);
      }
      return;
    }
    if (auth.department !== 'all') {
      setSelectedDept(auth.department);
      return;
    }
    if (auth.role === 'president') {
      const checkMonth = resolvedTermId
        ? resolvedTermId === '27-2'
          ? 11
          : chosen?.months[0] || 1
        : selectedMonth;
      const prefix = chosen ? `${chosen.year}-${String(checkMonth).padStart(2, '0')}-` : '';
      const emptyMonth = chosen
        ? !fresh.majorEvents.some((e) => e.termId === chosen.id && e.date.startsWith(prefix)) &&
          !fresh.tasks.some(
            (t) =>
              t.termId === chosen.id &&
              (t.draftDate?.startsWith(prefix) || t.finalDate?.startsWith(prefix))
          )
        : isMonthEmpty;
      if (!fresh.initialPinSetupDone) {
        setPinSetupOpen(true);
      } else if (chosen?.semester === 1 && emptyMonth) {
        setTimeout(() => setRecommendOpen(true), 150);
      }
    }
  };

  const handleSelectTermFromGate = async (termId: string) => {
    // 미로그인 상태라면 기수 선택 즉시 로그인 창 먼저 띄우기 (로그인 성공 후 기수 활성화)
    if (!session) {
      setPendingGateTermId(termId);
      setLoginOpen(true);
      return;
    }

    if (termId === '27-2' && session.role !== 'president') {
      alert('27기 기록은 회장단만 확인할 수 있습니다.');
      return;
    }

    await api.setActiveTerm(termId, session);
    const updated = await api.getState(session);
    setState(updated);
    const chosen = updated.terms.find((t) => t.id === termId);
    const targetMonth = termId === '27-2' ? 11 : chosen?.months[0] || 1;
    setSelectedMonth(targetMonth);
    setSelectedDept('all');

    try {
      sessionStorage.setItem(TERM_GATE_KEY, termId);
    } catch {
      // ignore storage errors
    }
    setShowTermGate(false);

    if (chosen && chosen.semester === 1 && session.role === 'president') {
      const prefix = `${chosen.year}-${String(targetMonth).padStart(2, '0')}-`;
      const hasAny = updated.majorEvents.some(
        (e) => e.termId === chosen.id && e.date.startsWith(prefix)
      );
      if (!hasAny) {
        setTimeout(() => setRecommendOpen(true), 200);
      }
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
      setSession(updated);
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
      return;
    }
    const nextDept: DeptId = picked.department === 'president' ? 'all' : picked.department;
    const updated: AuthSession = {
      ...session,
      memberName: picked.name,
      memberDepartment: nextDept,
      label: `${picked.name} (부원)`,
    };
    setSession(updated);
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
    setOnlyMyTasks(true);
    if (nextDept !== 'all') {
      setSelectedDept(nextDept);
    }
  };

  const handleLogout = () => {
    setSession(null);
    localStorage.removeItem(SESSION_STORAGE_KEY);
    try {
      sessionStorage.removeItem(TERM_GATE_KEY);
    } catch {
      // ignore
    }
    if (selectedDept === 'president') {
      setSelectedDept('all');
    }
    setShowTermGate(true);
  };

  const handleSwitchTerm = async (termId: string) => {
    await api.setActiveTerm(termId, session);
    await fetchState(session);
  };

  const handleCreateMajorEvent = async (
    event: Omit<MajorEvent, 'id'>,
    recommendedTasks: Omit<TaskItem, 'id'>[]
  ) => {
    if (!session) return;
    await api.createMajorEvent(event, recommendedTasks, session);
    await fetchState(session);
  };

  const handleDeleteMajorEvent = async (ev: MajorEvent) => {
    if (!session || !isPresident) return;
    const withTasks = window.confirm(
      `"${ev.title}" 일정을 삭제할까요?\n확인: 연결된 추천 업무도 함께 삭제\n취소: 삭제 취소`
    );
    if (!withTasks) return;
    await api.deleteMajorEvent(ev.id, true, session);
    await fetchState(session);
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

  const handleDirectDeleteTask = async (task: TaskItem) => {
    if (!session) return;
    if (!window.confirm(`"${task.eventName} - ${task.title}" 업무를 삭제할까요?`)) return;
    await api.deleteTask(task.id, session);
    await fetchState(session);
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

  const openTaskEditOrRequest = (task: TaskItem) => {
    if (isMemberOnly) {
      return;
    }
    if (isPresident) {
      setTaskModal({
        open: true,
        mode: 'direct_edit',
        task,
        defaultDept: task.department,
      });
    } else if (session && session.department === task.department) {
      if (!isEditWindowOpen) {
        alert(
          currentEditWindow
            ? `현재 ${selectedMonth}월 수정 요청 가능 기간(${currentEditWindow.startDate} ~ ${currentEditWindow.endDate})이 아닙니다.`
            : `현재 ${selectedMonth}월 수정 요청 기간이 열려있지 않습니다.`
        );
        return;
      }
      setTaskModal({
        open: true,
        mode: 'request_edit',
        task,
        defaultDept: task.department,
      });
    } else if (!session) {
      setLoginOpen(true);
    } else {
      alert('본인 소속 부서의 업무만 수정 요청할 수 있습니다.');
    }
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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm font-semibold text-slate-600">
        아이프렌드 업무일정 서버에 연결 중...
      </div>
    );
  }

  if (!state || !activeTerm) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 p-6 text-center">
        <div className="text-base font-bold text-rose-700">서버 연결 오류</div>
        <div className="text-xs text-slate-600">{errorMsg}</div>
        <button
          type="button"
          onClick={() => fetchState(session)}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white"
        >
          다시 시도
        </button>
      </div>
    );
  }

  if (showTermGate || !session) {
    const term28 = state.terms.find((t) => t.id === '28-1');
    const term27 = state.terms.find((t) => t.id === '27-2');
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAFAFA] px-4 py-10 text-slate-900">
        <div className="w-full max-w-2xl space-y-8">
          <div className="text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-900 text-amber-400 shadow-sm">
              <Calendar className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              아이프렌드 업무일정 관리
            </h1>
            <p className="mt-2 text-sm text-slate-500">
              시작할 기수를 선택해 주세요. 기수별로 맞춤 화면과 추천 일정을 안내해 드립니다.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* 28기 Card */}
            {term28 && (
              <button
                type="button"
                onClick={() => handleSelectTermFromGate(term28.id)}
                className="group flex flex-col justify-between rounded-2xl border-2 border-slate-900 bg-white p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                      <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                      새 기수 시작
                    </span>
                    <span className="text-xs font-semibold text-slate-400">2027년 1학기</span>
                  </div>
                  <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                    28기 1학기 (1~6월)
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    1월 회장단 초기 세팅(신입 임원 모집·면접·OT)부터 2~6월 26기 회의록 기반 추천 일정을 월별로 채택하며 시작합니다.
                  </p>
                </div>
                <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-slate-900 group-hover:gap-2.5 transition-all">
                  <span>28기 회장단 세팅 시작하기</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </button>
            )}

            {/* 27기 Card (회장단 전용) */}
            {term27 && (!session || isPresident) && (
              <button
                type="button"
                onClick={() => handleSelectTermFromGate(term27.id)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center rounded-full bg-slate-900 px-2.5 py-1 text-xs font-bold text-amber-300">
                      🔒 회장단 전용
                    </span>
                    <span className="text-xs font-semibold text-slate-400">2026년 2학기</span>
                  </div>
                  <h2 className="mt-4 text-xl font-extrabold text-slate-900">
                    27기 2학기 (8~12월)
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-slate-500">
                    실제 27기 8~12월 업무 달력 및 부서별 업무 기록입니다. 회장단 로그인 후 열람할 수 있습니다.
                  </p>
                </div>
                <div className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 group-hover:text-slate-900 group-hover:gap-2.5 transition-all">
                  <span>회장단 로그인 후 열람</span>
                  <ArrowRight className="h-4 w-4" />
                </div>
              </button>
            )}
          </div>
        </div>

        <LoginModal
          open={loginOpen}
          members={termMembers}
          presidentOnly={pendingGateTermId === '27-2'}
          notice={
            pendingGateTermId === '27-2'
              ? '27기 기록은 회장단만 확인할 수 있습니다. 회장단 접속코드로 로그인해 주세요.'
              : undefined
          }
          onClose={() => {
            setLoginOpen(false);
            setPendingGateTermId(null);
          }}
          onSuccess={handleLoginSuccess}
        />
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

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900">
      {/* Main Interactive App (Hidden during Print) */}
      <div className="no-print">
        {isMobileUI ? (
          /* ===================== MOBILE VERSION ===================== */
          <div
            className={
              !isSmallScreen
                ? 'mx-auto min-h-screen w-full max-w-[420px] overflow-x-hidden border-x border-slate-200 bg-[#FAFAFA] shadow-xl'
                : 'min-h-screen w-full overflow-x-hidden bg-[#FAFAFA]'
            }
          >
            {/* Mobile Sticky Top Header */}
            <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 backdrop-blur-md">
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowTermGate(true)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-amber-400"
                    title="기수 선택 화면으로"
                  >
                    <Calendar className="h-4 w-4" />
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-bold leading-tight text-slate-900">
                      아이프렌드
                    </div>
                    <select
                      value={activeTerm.id}
                      onChange={(e) => handleSwitchTerm(e.target.value)}
                      className="mt-0.5 max-w-full truncate rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700"
                    >
                      {state.terms.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} {t.semester}학기 ({t.year})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {!isSmallScreen && (
                    <button
                      type="button"
                      onClick={() => setDeviceOverride('pc')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      title="PC 버전으로 전환"
                    >
                      <Monitor className="h-3.5 w-3.5" />
                      PC
                    </button>
                  )}

                  {isPresident && (
                    <button
                      type="button"
                      onClick={() => setSettingsOpen(true)}
                      className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600"
                      title="설정"
                    >
                      <Settings className="h-3.5 w-3.5" />
                    </button>
                  )}

                  {session ? (
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="inline-flex max-w-[84px] items-center gap-1 rounded-lg bg-slate-100 px-2 py-1.5 text-[11px] font-semibold text-slate-800"
                      title="로그아웃"
                    >
                      <span className="truncate">{session.memberName || session.label}</span>
                      <LogOut className="h-3 w-3 shrink-0 text-slate-500" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLoginOpen(true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-semibold text-white"
                    >
                      <LogIn className="h-3 w-3" />
                      접속
                    </button>
                  )}
                </div>
              </div>

              {/* Mobile Month Pills — Single Compact Row */}
              <div
                className="mt-2 grid gap-1 rounded-xl bg-slate-100 p-1"
                style={{
                  gridTemplateColumns: `repeat(${activeTerm.months.length}, minmax(0, 1fr))`,
                }}
              >
                {activeTerm.months.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setSelectedMonth(m)}
                    className={`rounded-lg py-1.5 text-xs font-bold transition ${
                      selectedMonth === m
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500'
                    }`}
                  >
                    {m}월
                  </button>
                ))}
              </div>
            </header>

            {/* Mobile Scrollable Content */}
            <main className="space-y-3 px-3 pb-24 pt-3">
              {/* Mobile Collapsible Department Selector */}
              <div className="rounded-xl border border-slate-200/80 bg-white">
                <button
                  type="button"
                  onClick={() => setDeptExpanded((prev) => !prev)}
                  className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-slate-700"
                >
                  <span className="inline-flex items-center gap-2">
                    <span className="text-slate-400">부서</span>
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: DEPT_META[selectedDept].accentHex }}
                    />
                    <span className="font-bold text-slate-900">{DEPT_META[selectedDept].name}</span>
                  </span>
                  {deptExpanded ? (
                    <ChevronDown className="h-4 w-4 text-slate-400" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  )}
                </button>
                {deptExpanded && (
                  <div className="grid grid-cols-3 gap-1.5 border-t border-slate-100 p-2">
                    {visibleDepts.map((d) => {
                      const meta = DEPT_META[d];
                      const isActive = selectedDept === d;
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => {
                            setSelectedDept(d);
                            setDeptExpanded(false);
                          }}
                          className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-xs font-semibold transition ${
                            isActive
                              ? 'bg-slate-900 text-white shadow-xs'
                              : 'border border-slate-200/80 bg-slate-50/70 text-slate-600'
                          }`}
                        >
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{ backgroundColor: meta.accentHex }}
                          />
                          <span className="truncate">{meta.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Mobile Member Personal Filter Bar */}
              {isMemberOnly && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs">
                  <div className="flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-blue-600" />
                    <select
                      value={termMembers.find((m) => m.name === activeMemberName)?.id || ''}
                      onChange={(e) => handleChangeMemberProfile(e.target.value)}
                      className="rounded-lg border border-blue-200 bg-white px-2 py-1 text-xs font-bold text-slate-800"
                    >
                      <option value="">전체 부원</option>
                      {termMembers
                        .filter((m) => m.department !== 'president')
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({DEPT_META[m.department as WorkDeptId].shortName})
                          </option>
                        ))}
                    </select>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-1.5 font-bold text-blue-900">
                    <input
                      type="checkbox"
                      checked={onlyMyTasks}
                      disabled={!activeMemberName}
                      onChange={(e) => setOnlyMyTasks(e.target.checked)}
                      className="h-3.5 w-3.5 rounded"
                    />
                    내 일정만
                  </label>
                </div>
              )}

              {/* Edit Window Status Strip (Hidden for read-only member) */}
              {!isMemberOnly && (
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-[11px]">
                <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                  {isEditWindowOpen ? (
                    <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                  ) : (
                    <Lock className="h-3.5 w-3.5 text-slate-400" />
                  )}
                  <span>
                    수정 요청:{' '}
                    {currentEditWindow
                      ? `${currentEditWindow.startDate.slice(5)}~${currentEditWindow.endDate.slice(5)}${
                          currentEditWindow.forceOpen ? ' (열림)' : ''
                        }`
                      : '잠금'}
                  </span>
                </div>
                {isPresident && (
                  <button
                    type="button"
                    onClick={() => setEditWindowOpen(true)}
                    className="rounded-lg bg-blue-50 px-2 py-0.5 font-bold text-blue-700"
                  >
                    기간 설정
                  </button>
                )}
              </div>
              )}

              {/* Mobile 26th-Based Recommendation Banner (회장단 전용 · 미채택 일정 남았을 때 표시) */}
              {isPresident && remainingMonthPreset && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-bold text-amber-900">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    {isPartiallyAdopted
                      ? `미채택 추천 일정 ${remainingPresetCount}건 남음`
                      : selectedMonth === 1
                      ? '28기 1월 회장단 초기 세팅 추천 일정'
                      : `26기 기반 · ${selectedMonth}월 추천 일정 준비됨`}
                  </div>
                  <p className="mt-1 text-[11px] text-amber-800/90">
                    {isPartiallyAdopted
                      ? `주요 일정 ${remainingMonthPreset.majorEvents.length}건 · 업무 ${remainingMonthPreset.tasks.length}건이 남아 있습니다.`
                      : remainingMonthPreset.headline}
                  </p>
                  <button
                    type="button"
                    onClick={() => setRecommendOpen(true)}
                    className="mt-2.5 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white"
                  >
                    <Sparkles className="h-3.5 w-3.5 text-amber-400" />
                    {isPartiallyAdopted
                      ? `남은 추천 일정 ${remainingPresetCount}건 확인하기`
                      : `${selectedMonth}월 추천 일정 확인하고 채택하기`}
                  </button>
                </div>
              )}

              {/* Main Mobile Tab Content */}
              {mobileTab === 'calendar' ? (
                <MobileCalendarView
                  year={activeTerm.year}
                  month={selectedMonth}
                  deptId={selectedDept}
                  majorEvents={termMajorEvents}
                  tasks={displayTermTasks}
                  feedbackSourceTasks={termTasks}
                  members={termMembers}
                  canAddTask={
                    isPresident ||
                    (isDeptHead && isEditWindowOpen)
                  }
                  onSelectTask={isMemberOnly ? undefined : openTaskEditOrRequest}
                  onAddTaskOnDate={isMemberOnly ? undefined : (d) => openTaskCreate(d)}
                />
              ) : (
                <div className="space-y-3">
                  {/* Mobile Remaining vs All Toggle */}
                  <div className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-white px-3 py-2">
                    <span className="text-xs font-bold text-slate-700">
                      {selectedMonth}월 업무표
                    </span>
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-bold">
                      <button
                        type="button"
                        onClick={() => setTaskListScope('all')}
                        className={`rounded-md px-2.5 py-1 transition ${
                          taskListScope === 'all'
                            ? 'bg-white text-slate-900 shadow-xs'
                            : 'text-slate-500'
                        }`}
                      >
                        전체 ({monthTasks.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setTaskListScope('remaining')}
                        className={`rounded-md px-2.5 py-1 transition ${
                          taskListScope === 'remaining'
                            ? 'bg-white text-blue-700 shadow-xs'
                            : 'text-slate-500'
                        }`}
                      >
                        남은 일정 ({remainingMonthTasks.length})
                      </button>
                    </div>
                  </div>

                  {taskListScope === 'remaining' && filteredMonthTasks.length === 0 ? (
                    <div className="rounded-2xl border border-slate-200/80 bg-white px-4 py-8 text-center">
                      <p className="text-xs font-semibold text-slate-600">
                        {selectedMonth}월에는 오늘({todayStr}) 이후 남은 일정이 없습니다.
                      </p>
                      <button
                        type="button"
                        onClick={() => setTaskListScope('all')}
                        className="mt-3 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-bold text-white"
                      >
                        전체 일정 ({monthTasks.length}건) 보기
                      </button>
                    </div>
                  ) : (
                    deptsToShowInList.map((dept) => (
                      <MobileTaskCardList
                        key={dept}
                        department={dept}
                        tasks={filteredMonthTasks}
                        canDirectEdit={isPresident}
                        canRequestEdit={
                          !isPresident &&
                          Boolean(session) &&
                          session?.department === dept &&
                          isEditWindowOpen
                        }
                        onEditTask={openTaskEditOrRequest}
                        onDeleteTask={handleDirectDeleteTask}
                        onRequestChange={openTaskEditOrRequest}
                      />
                    ))
                  )}
                </div>
              )}
            </main>

            {/* Mobile Fixed Bottom Navigation Bar */}
            <nav
              className={`safe-bottom fixed bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 pt-1.5 backdrop-blur-md ${
                !isSmallScreen
                  ? 'left-1/2 w-full max-w-[420px] -translate-x-1/2'
                  : 'inset-x-0'
              }`}
            >
              <div
                className={`grid items-center text-[10px] font-bold ${
                  isMemberOnly ? 'grid-cols-3' : 'grid-cols-5'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setMobileTab('calendar')}
                  className={`flex flex-col items-center gap-0.5 py-1 ${
                    mobileTab === 'calendar' ? 'text-blue-600' : 'text-slate-400'
                  }`}
                >
                  <Calendar className="h-5 w-5" />
                  <span>달력</span>
                </button>

                <button
                  type="button"
                  onClick={() => setMobileTab('list')}
                  className={`flex flex-col items-center gap-0.5 py-1 ${
                    mobileTab === 'list' ? 'text-blue-600' : 'text-slate-400'
                  }`}
                >
                  <ClipboardList className="h-5 w-5" />
                  <span>업무표</span>
                </button>

                {!isMemberOnly && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        if (isPresident) {
                          setMajorEventOpen(true);
                        } else if (isDeptHead) {
                          openTaskCreate();
                        } else {
                          setLoginOpen(true);
                        }
                      }}
                      className="flex flex-col items-center justify-center"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-md active:scale-95">
                        {isPresident ? (
                          <CalendarPlus className="h-5 w-5" />
                        ) : (
                          <Plus className="h-5 w-5" />
                        )}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => (session ? setApprovalOpen(true) : setLoginOpen(true))}
                      className="relative flex flex-col items-center gap-0.5 py-1 text-slate-500"
                    >
                      <Inbox className="h-5 w-5" />
                      <span>{isPresident ? '요청함' : '내 요청'}</span>
                      {pendingCount > 0 && (
                        <span className="absolute right-3 top-0.5 rounded-full bg-rose-500 px-1.5 text-[9px] font-extrabold text-white">
                          {pendingCount}
                        </span>
                      )}
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setPrintOpen(true)}
                  className="flex flex-col items-center gap-0.5 py-1 text-slate-500"
                >
                  <Printer className="h-5 w-5" />
                  <span>PDF</span>
                </button>
              </div>
            </nav>
          </div>
        ) : (
          /* ===================== PC VERSION (Notion / Linear Minimal) ===================== */
          <div className="flex min-h-screen bg-[#FAFAFA]">
            {/* Left Sidebar */}
            <aside className="sticky top-0 flex h-screen w-64 shrink-0 flex-col border-r border-slate-200/80 bg-[#FBFBFB]">
              {/* Workspace Brand & Term */}
              <div className="border-b border-slate-200/70 px-4 py-4">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-amber-400">
                    <Calendar className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold tracking-tight text-slate-900">
                      아이프렌드 일정
                    </div>
                    <div className="text-[11px] text-slate-400">i-Friend Workspace</div>
                  </div>
                </div>

                <div className="mt-3 flex items-center gap-1.5">
                  <select
                    value={activeTerm.id}
                    onChange={(e) => handleSwitchTerm(e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-200/90 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-slate-300 focus:border-slate-400 focus:outline-none"
                  >
                    {state.terms.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.semester}학기 ({t.year}년)
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setShowTermGate(true)}
                    className="shrink-0 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                    title="기수 선택 화면으로"
                  >
                    홈
                  </button>
                </div>
              </div>

              {/* Scrollable Sidebar Body */}
              <div className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
                {/* Member Personal Filter Card (PC Sidebar) */}
                {isMemberOnly && (
                  <div className="rounded-xl border border-blue-200/80 bg-blue-50/50 p-3">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-blue-900">
                      <User className="h-3.5 w-3.5 text-blue-600" />
                      내 일정 필터
                    </div>
                    <select
                      value={termMembers.find((m) => m.name === activeMemberName)?.id || ''}
                      onChange={(e) => handleChangeMemberProfile(e.target.value)}
                      className="w-full rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
                    >
                      <option value="">전체 부원 보기</option>
                      {termMembers
                        .filter((m) => m.department !== 'president')
                        .map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({DEPT_META[m.department as WorkDeptId].name})
                          </option>
                        ))}
                    </select>
                    <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        type="checkbox"
                        checked={onlyMyTasks}
                        disabled={!activeMemberName}
                        onChange={(e) => setOnlyMyTasks(e.target.checked)}
                        className="h-3.5 w-3.5 rounded border-slate-300"
                      />
                      <span>{activeMemberName ? `${activeMemberName} 담당만 보기` : '내 일정만 보기'}</span>
                    </label>
                  </div>
                )}

                {/* Month Selector */}
                <div>
                  <div className="mb-2 px-2 text-[11px] font-semibold text-slate-400">
                    {activeTerm.semester}학기 월 선택
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {activeTerm.months.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSelectedMonth(m)}
                        className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                          selectedMonth === m
                            ? 'bg-slate-900 text-white shadow-xs'
                            : 'bg-white text-slate-600 ring-1 ring-slate-200/80 hover:bg-slate-100 hover:text-slate-900'
                        }`}
                      >
                        {m}월
                      </button>
                    ))}
                  </div>
                </div>

                {/* Collapsible Departments */}
                <div>
                  <button
                    type="button"
                    onClick={() => setDeptExpanded((prev) => !prev)}
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-100"
                  >
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                      {deptExpanded ? (
                        <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      부서별 보기
                    </span>
                    {!deptExpanded && (
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-800 ring-1 ring-slate-200/80">
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: DEPT_META[selectedDept].accentHex }}
                        />
                        {DEPT_META[selectedDept].name}
                      </span>
                    )}
                  </button>
                  {deptExpanded && (
                    <div className="mt-1 space-y-0.5">
                      {visibleDepts.map((d) => {
                        const meta = DEPT_META[d];
                        const isActive = selectedDept === d;
                        const isMyDept = userDept === d;
                        const count =
                          d === 'all'
                            ? monthTasks.length
                            : monthTasks.filter((t) => t.department === d).length;
                        return (
                          <button
                            key={d}
                            type="button"
                            onClick={() => setSelectedDept(d)}
                            className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-[13px] transition ${
                              isActive
                                ? 'bg-slate-200/70 font-semibold text-slate-900'
                                : 'font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <span
                                className="h-2 w-2 rounded-full"
                                style={{ backgroundColor: meta.accentHex }}
                              />
                              <span>{meta.name}</span>
                              {isMyDept && (
                                <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                  MY
                                </span>
                              )}
                            </span>
                            <span className="text-xs text-slate-400 tabular-nums">{count}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Fixed Major Events for this month */}
                <div>
                  <div className="mb-2 flex items-center justify-between px-2">
                    <span className="text-[11px] font-semibold text-slate-400">
                      {selectedMonth}월 주요 일정
                    </span>
                    {isPresident && (
                      <button
                        type="button"
                        onClick={() => setMajorEventOpen(true)}
                        className="text-[11px] font-semibold text-blue-600 hover:underline"
                      >
                        + 픽스
                      </button>
                    )}
                  </div>
                  {monthMajorEvents.length === 0 ? (
                    <div className="px-2 text-xs text-slate-400">등록된 주요 일정 없음</div>
                  ) : (
                    <div className="space-y-1">
                      {monthMajorEvents.map((ev) => (
                        <div
                          key={ev.id}
                          className="group flex items-center justify-between rounded-lg px-2 py-1.5 text-xs text-slate-700 hover:bg-slate-100"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium text-slate-800">{ev.title}</div>
                            <div className="text-[11px] text-slate-400 tabular-nums">
                              {ev.date.slice(5)}
                              {ev.endDate ? ` ~ ${ev.endDate.slice(5)}` : ''}
                            </div>
                          </div>
                          {isPresident && (
                            <button
                              type="button"
                              onClick={() => handleDeleteMajorEvent(ev)}
                              className="rounded p-1 text-slate-300 opacity-0 transition hover:bg-rose-50 hover:text-rose-600 group-hover:opacity-100"
                              title="삭제"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Monthly Edit Window Status (Hidden for read-only member) */}
                {!isMemberOnly && (
                <div className="rounded-xl border border-slate-200/80 bg-white p-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      {isEditWindowOpen ? (
                        <Unlock className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Lock className="h-3.5 w-3.5 text-slate-400" />
                      )}
                      수정 요청 기간
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        isEditWindowOpen
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isEditWindowOpen ? '열림' : '잠금'}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[11px] text-slate-500 tabular-nums">
                    {currentEditWindow
                      ? `${currentEditWindow.startDate} ~ ${currentEditWindow.endDate}`
                      : '설정된 기간 없음'}
                  </div>
                  {isPresident && (
                    <button
                      type="button"
                      onClick={() => setEditWindowOpen(true)}
                      className="mt-2 inline-flex w-full items-center justify-center gap-1 rounded-lg border border-slate-200 bg-slate-50 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                    >
                      <CalendarClock className="h-3 w-3" />
                      기간 설정
                    </button>
                  )}
                </div>
                )}
              </div>

              {/* Sidebar Footer: Requests, Settings, Auth, Mobile Preview */}
              <div className="space-y-1.5 border-t border-slate-200/70 p-3">
                {session && !isMemberOnly && (
                  <button
                    type="button"
                    onClick={() => setApprovalOpen(true)}
                    className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Inbox className="h-3.5 w-3.5 text-slate-500" />
                      {isPresident ? '수정 요청함' : '내 요청 현황'}
                    </span>
                    {pendingCount > 0 && (
                      <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                        {pendingCount}
                      </span>
                    )}
                  </button>
                )}

                {isPresident && (
                  <button
                    type="button"
                    onClick={() => setSettingsOpen(true)}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  >
                    <Settings className="h-3.5 w-3.5 text-slate-500" />
                    템플릿 · 임원 · PIN 설정
                  </button>
                )}

                <div className="flex items-center justify-between gap-1.5 pt-1">
                  {session ? (
                    <div className="flex flex-1 items-center justify-between rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                        <ShieldCheck className="h-3.5 w-3.5 text-blue-600" />
                        {session.label}
                      </span>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="rounded p-0.5 text-slate-400 hover:bg-white hover:text-slate-700"
                        title="로그아웃"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setLoginOpen(true)}
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                    >
                      <LogIn className="h-3.5 w-3.5" />
                      역할 접속
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setDeviceOverride('mobile')}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
                    title="모바일 버전 미리보기"
                  >
                    <Smartphone className="h-3.5 w-3.5" />
                    모바일
                  </button>
                </div>
              </div>
            </aside>

            {/* Main Content Canvas */}
            <div className="min-w-0 flex-1">
              {/* Calm Minimal Page Header */}
              <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 px-8 py-4 backdrop-blur-md">
                <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div>
                      <h1 className="text-xl font-bold tracking-tight text-slate-900">
                        {activeTerm.year}년 {selectedMonth}월{' '}
                        <span className="text-slate-400 font-normal">/</span>{' '}
                        <span>{DEPT_META[selectedDept].name}</span>
                      </h1>
                    </div>

                    {/* View Switcher */}
                    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium">
                      <button
                        type="button"
                        onClick={() => setViewMode('both')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                          viewMode === 'both'
                            ? 'bg-white font-semibold text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <LayoutGrid className="h-3.5 w-3.5" /> 함께 보기
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('calendar')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                          viewMode === 'calendar'
                            ? 'bg-white font-semibold text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <Calendar className="h-3.5 w-3.5" /> 달력
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewMode('list')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition ${
                          viewMode === 'list'
                            ? 'bg-white font-semibold text-slate-900 shadow-xs'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        <ClipboardList className="h-3.5 w-3.5" /> 업무 리스트
                      </button>
                    </div>
                  </div>

                  {/* Clean Primary Actions */}
                  <div className="flex items-center gap-2">
                    {isPresident && remainingMonthPreset && (
                      <button
                        type="button"
                        onClick={() => setRecommendOpen(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                        {isPartiallyAdopted
                          ? `남은 추천 (${remainingPresetCount})`
                          : selectedMonth === 1
                          ? '1월 초기 세팅 추천'
                          : `${selectedMonth}월 26기 추천`}
                      </button>
                    )}
                    {isPresident && (
                      <>
                        <button
                          type="button"
                          onClick={() => setMajorEventOpen(true)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800"
                        >
                          <CalendarPlus className="h-3.5 w-3.5 text-amber-400" />
                          일정 픽스 & 자동 추천
                        </button>
                        <button
                          type="button"
                          onClick={() => openTaskCreate()}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          업무 추가
                        </button>
                      </>
                    )}

                    {!isPresident && session && session.department !== 'all' && (
                      <button
                        type="button"
                        disabled={!isEditWindowOpen}
                        onClick={() => openTaskCreate()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:bg-slate-300"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {DEPT_META[session.department].name} 업무 추가 요청
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setPrintOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                    >
                      <Printer className="h-3.5 w-3.5 text-slate-500" />
                      PDF 저장
                    </button>
                  </div>
                </div>
              </header>

              <main className="mx-auto max-w-6xl space-y-8 px-8 py-7">
                {/* 28기 1학기 월별 추천 일정 채택 안내 카드 (회장단 전용 · 미채택 일정이 남아있으면 계속 표시) */}
                {isPresident && remainingMonthPreset && (
                  <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50/90 via-white to-white p-5 shadow-xs">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100/80 px-2.5 py-0.5 text-xs font-bold text-amber-900">
                        <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                        {isPartiallyAdopted
                          ? `${selectedMonth}월 미채택 추천 일정 (${remainingPresetCount}건 남음)`
                          : selectedMonth === 1
                          ? `${activeTerm.name} 회장단 초기 세팅 가이드`
                          : `26기 1학기 회의록 기반 · ${selectedMonth}월 추천 일정`}
                      </div>
                      <h2 className="text-base font-bold text-slate-900">
                        {isPartiallyAdopted
                          ? '아직 채택하지 않은 추천 일정이 남아 있습니다'
                          : remainingMonthPreset.headline}
                      </h2>
                      <p className="text-xs text-slate-600">
                        주요 일정 {remainingMonthPreset.majorEvents.length}건 · 부서별 연쇄 업무{' '}
                        {remainingMonthPreset.tasks.length}건 (담당자: 미배정)
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setRecommendOpen(true)}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-slate-800"
                    >
                      <Sparkles className="h-4 w-4 text-amber-400" />
                      {isPartiallyAdopted
                        ? `남은 추천 일정 ${remainingPresetCount}건 확인하기`
                        : `${selectedMonth}월 추천 일정 확인하고 채택하기`}
                    </button>
                  </div>
                )}

                {/* Calendar View (Preserved!) */}
                {(viewMode === 'both' || viewMode === 'calendar') && (
                  <section className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-500">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-sky-500" /> 정규행사/소모임
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-violet-500" /> 정규 회의
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" /> 부서 업무/피드백
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> 업로드
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-xs bg-rose-500" /> 시험 기간
                        </span>
                      </div>
                      <div className="text-slate-400">
                        {isPresident
                          ? '날짜 클릭: 업무 추가 · 일정 클릭: 바로 수정'
                          : isMemberOnly
                          ? '열람 전용 모드 (일정 확인 및 PDF 저장만 가능합니다)'
                          : session
                          ? '내 부서 일정 클릭: 수정 요청 (수정 가능 기간 내)'
                          : '좌측 하단에서 역할 접속 시 수정·요청이 가능합니다'}
                      </div>
                    </div>

                    <CalendarGrid
                      year={activeTerm.year}
                      month={selectedMonth}
                      deptId={selectedDept}
                      majorEvents={termMajorEvents}
                      tasks={displayTermTasks}
                      feedbackSourceTasks={termTasks}
                      members={termMembers}
                      onSelectTask={isMemberOnly ? undefined : openTaskEditOrRequest}
                      onSelectDate={isPresident ? (d) => openTaskCreate(d) : undefined}
                    />
                  </section>
                )}

                {/* Full-Width Single-Column Task List View */}
                {(viewMode === 'both' || viewMode === 'list') && (
                  <section className="space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-3">
                      <div className="flex items-baseline gap-2.5">
                        <h2 className="text-base font-bold tracking-tight text-slate-900">
                          {selectedMonth}월 부서별 업무 리스트
                        </h2>
                        <span className="text-xs font-medium text-slate-400 tabular-nums">
                          {taskListScope === 'remaining'
                            ? `남은 일정 ${filteredMonthTasks.length}건 / 전체 ${monthTasks.length}건`
                            : `총 ${monthTasks.length}건`}
                        </span>
                      </div>

                      <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold">
                        <button
                          type="button"
                          onClick={() => setTaskListScope('all')}
                          className={`rounded-md px-3 py-1.5 transition ${
                            taskListScope === 'all'
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          전체 보기 ({monthTasks.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setTaskListScope('remaining')}
                          className={`rounded-md px-3 py-1.5 transition ${
                            taskListScope === 'remaining'
                              ? 'bg-white text-blue-700 shadow-xs'
                              : 'text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          남은 일정만 ({remainingMonthTasks.length})
                        </button>
                      </div>
                    </div>
                    <div className="space-y-6">
                      {/* 전원 공통 피드백 일정 카드 (어느 부서 탭에서도 항상 고정 표시) */}
                      {monthFeedbackItems.length > 0 && (
                        <div className="overflow-hidden rounded-2xl border border-amber-200/80 bg-white">
                          <div className="flex items-center justify-between border-b border-amber-100 bg-amber-50/50 px-5 py-3.5">
                            <div className="flex items-center gap-2.5">
                              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                              <h3 className="text-[15px] font-bold tracking-tight text-slate-900">
                                전원 공통 피드백 일정
                              </h3>
                              <span className="rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
                                {monthFeedbackItems.length}
                              </span>
                            </div>
                            <span className="text-xs font-medium text-amber-800">
                              대상: 전원 (회장단 · 부장단 · 부원)
                            </span>
                          </div>
                          <div className="overflow-x-auto">
                            <table className="w-full border-collapse text-left text-[13px]">
                              <thead>
                                <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium text-slate-500">
                                  <th className="px-5 py-2.5 font-medium">날짜</th>
                                  <th className="px-4 py-2.5 font-medium">구분</th>
                                  <th className="px-4 py-2.5 font-medium">행사명</th>
                                  <th className="px-4 py-2.5 font-medium">피드백 대상 업무</th>
                                  <th className="px-4 py-2.5 font-medium">마감 시간</th>
                                  <th className="px-4 py-2.5 font-medium">담당 대상</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {monthFeedbackItems.map((t) => (
                                  <tr key={`all-fb-${t.id}`} className="hover:bg-amber-50/30">
                                    <td className="px-5 py-2.5 font-semibold text-slate-800 tabular-nums">
                                      {t.draftDate ? `${Number(t.draftDate.slice(5, 7))}/${Number(t.draftDate.slice(8, 10))}` : '-'}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <span
                                        className={`rounded px-2 py-0.5 text-xs font-semibold ${
                                          t.feedbackType === 'all'
                                            ? 'bg-amber-100 text-amber-900'
                                            : 'bg-slate-100 text-slate-600'
                                        }`}
                                      >
                                        {t.feedbackType === 'all' ? '[전체] 필수' : '[선택] 자율'}
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 font-medium text-slate-700">
                                      {t.eventName}
                                    </td>
                                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                                      {t.title} 피드백
                                      <span className="ml-1.5 text-xs font-normal text-slate-400">
                                        ({DEPT_META[t.department].shortName} 초안)
                                      </span>
                                    </td>
                                    <td className="px-4 py-2.5 font-medium text-amber-800 tabular-nums">
                                      ~{t.feedbackTime || '23:59'}
                                    </td>
                                    <td className="px-4 py-2.5">
                                      <span className="rounded-md bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
                                        전원
                                      </span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {taskListScope === 'remaining' && filteredMonthTasks.length === 0 && (
                        <div className="rounded-2xl border border-slate-200/80 bg-white px-6 py-10 text-center">
                          <p className="text-sm font-semibold text-slate-600">
                            {selectedMonth}월에는 오늘({todayStr}) 이후 남은 일정이 없습니다.
                          </p>
                          <button
                            type="button"
                            onClick={() => setTaskListScope('all')}
                            className="mt-3 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
                          >
                            전체 일정 ({monthTasks.length}건) 보기
                          </button>
                        </div>
                      )}
                      {deptsToShowInList.map((dept) => (
                        <TaskListTable
                          key={dept}
                          department={dept}
                          tasks={filteredMonthTasks}
                          canDirectEdit={isPresident}
                          canRequestEdit={
                            !isPresident &&
                            Boolean(session) &&
                            session?.department === dept &&
                            isEditWindowOpen
                          }
                          onEditTask={openTaskEditOrRequest}
                          onDeleteTask={handleDirectDeleteTask}
                          onRequestChange={openTaskEditOrRequest}
                        />
                      ))}
                    </div>
                  </section>
                )}
              </main>
            </div>
          </div>
        )}
      </div>

      {/* Dedicated A4 Landscape Print View */}
      <PrintView
        termName={activeTerm.name}
        year={activeTerm.year}
        month={selectedMonth}
        majorEvents={termMajorEvents}
        tasks={displayTermTasks}
        feedbackSourceTasks={termTasks}
        members={termMembers}
        config={printConfig}
      />

      {/* Modals */}
      <LoginModal
        open={loginOpen}
        members={termMembers}
        onClose={() => setLoginOpen(false)}
        onSuccess={handleLoginSuccess}
      />

      <MajorEventModal
        open={majorEventOpen}
        termId={activeTerm.id}
        defaultYear={activeTerm.year}
        defaultMonth={selectedMonth}
        rules={state.rules}
        members={termMembers}
        onClose={() => setMajorEventOpen(false)}
        onSubmit={handleCreateMajorEvent}
      />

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
        onClose={() => setApprovalOpen(false)}
        onReview={handleReviewRequest}
      />

      <EditWindowModal
        open={editWindowOpen}
        termId={activeTerm.id}
        year={activeTerm.year}
        month={selectedMonth}
        currentWindow={currentEditWindow}
        onClose={() => setEditWindowOpen(false)}
        onSave={handleSaveEditWindow}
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
        onDeleteMember={async (id: string) => {
          if (!session) return;
          await api.deleteMember(id, session);
          await fetchState(session);
        }}
        onCreateTerm={async (payload) => {
          if (!session) return;
          await api.createTerm(payload, session);
          await fetchState(session);
        }}
        onSaveRoles={async (roles: RoleConfig[]) => {
          if (!session) return;
          await api.saveRoles(roles, session);
          // Update own session PIN if president changed it
          const myRole = roles.find((r) => r.role === session.role);
          if (myRole && myRole.pin !== session.pin) {
            handleLoginSuccess({ ...session, pin: myRole.pin });
          } else {
            await fetchState(session);
          }
        }}
        onResetSeed={async () => {
          if (!session) return;
          await api.resetSeed(session);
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
        open={recommendOpen}
        termName={activeTerm.name}
        year={activeTerm.year}
        bundle={remainingMonthPreset}
        onClose={() => setRecommendOpen(false)}
        onAdopt={handleAdoptMonthBundle}
      />

      <InitialPinSetupModal
        open={pinSetupOpen}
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
            setSession(nextSession);
            localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(nextSession));
          }
          await fetchState(nextSession);
        }}
      />
    </div>
  );
}

export default App;
