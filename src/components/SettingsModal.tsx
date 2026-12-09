import React, { useState } from 'react';
import { X, Plus, Trash2, Save, RotateCcw, KeyRound, Users, Sliders } from 'lucide-react';
import {
  ALL_WORK_DEPTS,
  DEPT_META,
  WORK_DEPTS,
  type FeedbackType,
  type Member,
  type RecommendationRule,
  type RoleConfig,
  type Term,
  type WorkDeptId,
} from '../../shared/types';

interface SettingsModalProps {
  open: boolean;
  activeTerm: Term;
  rules: RecommendationRule[];
  members: Member[];
  roles: RoleConfig[];
  onClose: () => void;
  onSaveRules: (rules: RecommendationRule[]) => Promise<void>;
  onAddMember: (member: Omit<Member, 'id'>) => Promise<void>;
  onDeleteMember: (id: string) => Promise<void>;
  onCreateTerm: (payload: { name: string; year: number; semester: 1 | 2 }) => Promise<void>;
  onSaveRoles: (roles: RoleConfig[]) => Promise<void>;
  onResetSeed: () => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  activeTerm,
  rules,
  members,
  roles,
  onClose,
  onSaveRules,
  onAddMember,
  onDeleteMember,
  onCreateTerm,
  onSaveRoles,
  onResetSeed,
}) => {
  const [tab, setTab] = useState<'rules' | 'members' | 'pins'>('rules');
  const [localRules, setLocalRules] = useState<RecommendationRule[]>(rules);
  const [localRoles, setLocalRoles] = useState<RoleConfig[]>(roles);
  const [ruleFilter, setRuleFilter] = useState<'regular_event' | 'small_group'>('regular_event');

  // New Member Form
  const [mName, setMName] = useState('');
  const [mDept, setMDept] = useState<WorkDeptId | 'president'>('planning');
  const [mRole, setMRole] = useState('부원');

  // New Term Form
  const [tName, setTName] = useState('28기');
  const [tYear, setTYear] = useState(2027);
  const [tSem, setTSem] = useState<1 | 2>(1);

  const [saving, setSaving] = useState(false);

  React.useEffect(() => {
    if (open) {
      setLocalRules(rules);
      setLocalRoles(roles);
    }
  }, [open, rules, roles]);

  if (!open) return null;

  const updateRule = (id: string, patch: Partial<RecommendationRule>) => {
    setLocalRules((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const addNewRule = () => {
    const newRule: RecommendationRule = {
      id: `rule-${Date.now()}`,
      eventType: ruleFilter,
      department: 'planning',
      title: '새 추천 업무',
      anchor: 'start',
      finalOffsetDays: -5,
      finalTime: '23:59',
      feedbackType: 'none',
      enabled: true,
    };
    setLocalRules((prev) => [...prev, newRule]);
  };

  const deleteRule = (id: string) => {
    setLocalRules((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSaveRules = async () => {
    setSaving(true);
    try {
      await onSaveRules(localRules);
      alert('자동 추천 D-day 규칙이 저장되었습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mName.trim()) return;
    setSaving(true);
    try {
      await onAddMember({
        termId: activeTerm.id,
        name: mName.trim(),
        department: mDept,
        roleLabel: mRole.trim() || undefined,
      });
      setMName('');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateTerm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim()) return;
    setSaving(true);
    try {
      await onCreateTerm({ name: tName.trim(), year: Number(tYear), semester: tSem });
      alert(`${tName} ${tSem}학기가 생성되었습니다.`);
    } finally {
      setSaving(false);
    }
  };

  const handleSavePins = async () => {
    setSaving(true);
    try {
      await onSaveRoles(localRoles);
      alert('역할별 접속코드(PIN)가 저장되었습니다.');
    } finally {
      setSaving(false);
    }
  };

  const termMembers = members.filter((m) => m.termId === activeTerm.id);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-6 py-4">
          <h2 className="text-base font-bold tracking-tight text-slate-900">회장단 설정 (템플릿 · 임원 명단 · 접속코드)</h2>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50 px-6 pt-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('rules')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 ${
              tab === 'rules'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Sliders className="h-3.5 w-3.5" />
            자동 추천 D-day 규칙
          </button>
          <button
            type="button"
            onClick={() => setTab('members')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 ${
              tab === 'members'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            임원 명단 & 기수 추가
          </button>
          <button
            type="button"
            onClick={() => setTab('pins')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-4 py-2.5 ${
              tab === 'pins'
                ? 'border-blue-600 text-blue-700'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            접속코드(PIN) & 초기화
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 text-xs">
          {tab === 'rules' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setRuleFilter('regular_event')}
                    className={`rounded-lg px-3 py-1.5 font-bold ${
                      ruleFilter === 'regular_event'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    정규행사 추천 규칙
                  </button>
                  <button
                    type="button"
                    onClick={() => setRuleFilter('small_group')}
                    className={`rounded-lg px-3 py-1.5 font-bold ${
                      ruleFilter === 'small_group'
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    소모임 추천 규칙
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={addNewRule}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" /> 규칙 추가
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveRules}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-1.5 font-bold text-white hover:bg-blue-700"
                  >
                    <Save className="h-3.5 w-3.5" /> 규칙 저장
                  </button>
                </div>
              </div>

              <p className="text-[11px] text-slate-500">
                * D-day 오프셋은 행사 기준일 대비 일수입니다 (예: -17 = 행사 17일 전, +1 = 행사 다음 날).
              </p>

              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full border-collapse text-left">
                  <thead className="bg-slate-100 text-slate-700">
                    <tr>
                      <th className="px-2 py-2">사용</th>
                      <th className="px-2 py-2">부서</th>
                      <th className="px-2 py-2">업무명</th>
                      <th className="px-2 py-2">기준</th>
                      <th className="px-2 py-2">초안 D-day</th>
                      <th className="px-2 py-2">피드백</th>
                      <th className="px-2 py-2">최종 D-day</th>
                      <th className="px-2 py-2">제출시간</th>
                      <th className="px-2 py-2">삭제</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {localRules
                      .filter((r) => r.eventType === ruleFilter)
                      .map((r) => (
                        <tr key={r.id}>
                          <td className="px-2 py-1.5 text-center">
                            <input
                              type="checkbox"
                              checked={r.enabled}
                              onChange={(e) => updateRule(r.id, { enabled: e.target.checked })}
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <select
                              value={r.department}
                              onChange={(e) =>
                                updateRule(r.id, { department: e.target.value as WorkDeptId })
                              }
                              className="rounded border border-slate-300 px-1.5 py-1"
                            >
                              {ALL_WORK_DEPTS.map((d) => (
                                <option key={d} value={d}>
                                  {DEPT_META[d].shortName}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={r.title}
                              onChange={(e) => updateRule(r.id, { title: e.target.value })}
                              className="w-32 rounded border border-slate-300 px-2 py-1"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <select
                              value={r.anchor}
                              onChange={(e) =>
                                updateRule(r.id, { anchor: e.target.value as 'start' | 'end' })
                              }
                              className="rounded border border-slate-300 px-1.5 py-1"
                            >
                              <option value="start">시작일</option>
                              <option value="end">마감일</option>
                            </select>
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              value={r.draftOffsetDays ?? ''}
                              placeholder="-"
                              onChange={(e) =>
                                updateRule(r.id, {
                                  draftOffsetDays:
                                    e.target.value === '' ? undefined : Number(e.target.value),
                                })
                              }
                              className="w-16 rounded border border-slate-300 px-1.5 py-1"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <select
                              value={r.feedbackType}
                              onChange={(e) =>
                                updateRule(r.id, { feedbackType: e.target.value as FeedbackType })
                              }
                              className="rounded border border-slate-300 px-1.5 py-1"
                            >
                              <option value="none">없음</option>
                              <option value="all">전체</option>
                              <option value="optional">선택</option>
                            </select>
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="number"
                              value={r.finalOffsetDays ?? ''}
                              placeholder="-"
                              onChange={(e) =>
                                updateRule(r.id, {
                                  finalOffsetDays:
                                    e.target.value === '' ? undefined : Number(e.target.value),
                                })
                              }
                              className="w-16 rounded border border-slate-300 px-1.5 py-1"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={r.finalTime || ''}
                              placeholder="23:59"
                              onChange={(e) => updateRule(r.id, { finalTime: e.target.value })}
                              className="w-16 rounded border border-slate-300 px-1.5 py-1"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <button
                              type="button"
                              onClick={() => deleteRule(r.id)}
                              className="rounded p-1 text-rose-600 hover:bg-rose-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'members' && (
            <div className="space-y-6">
              {/* New Term */}
              <form
                onSubmit={handleCreateTerm}
                className="rounded-xl border border-blue-200 bg-blue-50/50 p-4"
              >
                <div className="mb-2 font-bold text-blue-900">새 기수 / 학기 생성</div>
                <div className="flex flex-wrap items-end gap-3">
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-600">기수명</label>
                    <input
                      type="text"
                      value={tName}
                      onChange={(e) => setTName(e.target.value)}
                      className="w-24 rounded border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-600">연도</label>
                    <input
                      type="number"
                      value={tYear}
                      onChange={(e) => setTYear(Number(e.target.value))}
                      className="w-24 rounded border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-600">학기</label>
                    <select
                      value={tSem}
                      onChange={(e) => setTSem(Number(e.target.value) as 1 | 2)}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5"
                    >
                      <option value={1}>1학기 (3, 4, 5, 6월)</option>
                      <option value={2}>2학기 (9, 10, 11, 12월)</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-blue-600 px-4 py-1.5 font-bold text-white hover:bg-blue-700"
                  >
                    + 학기 생성
                  </button>
                </div>
              </form>

              {/* Members */}
              <div>
                <div className="mb-2 font-bold text-slate-800">
                  {activeTerm.name} {activeTerm.semester}학기 임원 명단 ({termMembers.length}명)
                </div>
                <form
                  onSubmit={handleAddMember}
                  className="mb-3 flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                >
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-600">이름</label>
                    <input
                      type="text"
                      required
                      value={mName}
                      onChange={(e) => setMName(e.target.value)}
                      placeholder="예: 홍길동"
                      className="w-28 rounded border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-600">부서</label>
                    <select
                      value={mDept}
                      onChange={(e) => setMDept(e.target.value as WorkDeptId | 'president')}
                      className="rounded border border-slate-300 bg-white px-2.5 py-1.5"
                    >
                      <option value="president">회장단</option>
                      {WORK_DEPTS.map((d) => (
                        <option key={d} value={d}>
                          {DEPT_META[d].name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] text-slate-600">직책</label>
                    <input
                      type="text"
                      value={mRole}
                      onChange={(e) => setMRole(e.target.value)}
                      placeholder="부장 / 부원"
                      className="w-24 rounded border border-slate-300 bg-white px-2.5 py-1.5"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className="rounded-lg bg-slate-900 px-3.5 py-1.5 font-bold text-white hover:bg-slate-800"
                  >
                    + 임원 추가
                  </button>
                </form>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {termMembers.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{m.name}</span>
                        <span className="ml-1.5 text-[11px] text-slate-500">
                          {m.department === 'president' ? '회장단' : DEPT_META[m.department].shortName}
                          {m.roleLabel ? ` · ${m.roleLabel}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteMember(m.id)}
                        className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'pins' && (
            <div className="space-y-6">
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="font-bold text-slate-800">역할별 간편 접속코드 (PIN)</div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSavePins}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-4 py-1.5 font-bold text-white hover:bg-blue-700"
                  >
                    <Save className="h-3.5 w-3.5" /> 코드 저장
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {localRoles.map((rc) => (
                    <div
                      key={rc.role}
                      className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-2.5"
                    >
                      <div>
                        <div className="font-bold text-slate-900">{rc.label}</div>
                        <div className="text-[11px] text-slate-500">
                          권한:{' '}
                          {rc.role === 'president'
                            ? '전체 관리 및 승인'
                            : rc.role === 'member'
                            ? '일정 열람 전용 (수정 불가)'
                            : `${DEPT_META[rc.department].name} 수정 요청`}
                        </div>
                      </div>
                      <input
                        type="text"
                        value={rc.pin}
                        onChange={(e) =>
                          setLocalRoles((prev) =>
                            prev.map((x) => (x.role === rc.role ? { ...x, pin: e.target.value } : x))
                          )
                        }
                        className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center font-mono font-bold"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                <div className="font-bold text-rose-900">데모 데이터 초기화</div>
                <p className="mt-1 text-[11px] text-rose-700">
                  테스트 후 27기 2학기 초기 샘플 데이터 상태로 되돌리고 싶을 때 사용하세요.
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm('정말 27기 초기 샘플 데이터로 초기화할까요?')) {
                      await onResetSeed();
                      onClose();
                    }
                  }}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 font-bold text-white hover:bg-rose-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 초기 샘플 데이터로 리셋
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
