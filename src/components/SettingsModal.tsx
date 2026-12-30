import React, { useState } from 'react';
import { Download, FileUp, Plus, Trash2, Save, RotateCcw } from 'lucide-react';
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
import { readBackup, type BackupFile, type BackupSummary } from '../utils/backup';
import { BTN, INPUT_CLASS, LABEL_CLASS, Modal, Segmented } from './ui';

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
  /** 모바일에서는 명단과 접속코드만 보여 줍니다. */
  isMobile: boolean;
  onBackup: () => Promise<BackupSummary>;
  onRestore: (backup: BackupFile) => Promise<void>;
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
  isMobile,
  onBackup,
  onRestore,
}) => {
  const [pickedTab, setTab] = useState<'rules' | 'members' | 'pins' | 'backup'>('rules');
  const tab = isMobile && pickedTab !== 'pins' ? 'members' : pickedTab;
  const [backupResult, setBackupResult] = useState<BackupSummary | null>(null);
  const [backupError, setBackupError] = useState('');
  const [restoreFile, setRestoreFile] = useState<BackupFile | null>(null);
  const [restoreMessage, setRestoreMessage] = useState('');
  const [restoreError, setRestoreError] = useState('');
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
      setBackupResult(null);
      setBackupError('');
    }
  }, [open, rules, roles]);

  React.useEffect(() => {
    setRestoreFile(null);
    setRestoreMessage('');
    setRestoreError('');
  }, [open]);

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

  const handleBackup = async () => {
    setSaving(true);
    setBackupResult(null);
    setBackupError('');
    try {
      setBackupResult(await onBackup());
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : '백업 파일을 저장하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const handlePickRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setRestoreFile(null);
    setRestoreMessage('');
    setRestoreError('');
    try {
      setRestoreFile(await readBackup(file));
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : '파일을 읽지 못했습니다.');
    }
  };

  const handleRestore = async () => {
    if (!restoreFile) return;
    if (
      !window.confirm(
        '지금 저장된 모든 기수의 일정·업무·명단이 백업 파일 내용으로 바뀝니다.\n백업 뒤에 바뀐 내용은 사라지고 되돌릴 수 없습니다. 복원할까요?'
      )
    ) {
      return;
    }
    setSaving(true);
    setRestoreError('');
    try {
      await onRestore(restoreFile);
      setRestoreFile(null);
      setRestoreMessage('백업 내용으로 되돌렸습니다. 접속코드는 바뀌지 않았습니다.');
    } catch (err) {
      setRestoreError(err instanceof Error ? err.message : '복원하지 못했습니다.');
    } finally {
      setSaving(false);
    }
  };

  const termMembers = members.filter((m) => m.termId === activeTerm.id);

  return (
    <Modal title="회장단 설정" size="xl" onClose={onClose}>
      <Segmented
        label="설정 메뉴"
        fill={isMobile}
        value={tab}
        onChange={setTab}
        options={[
          ...(isMobile ? [] : [{ value: 'rules' as const, label: '추천 규칙' }]),
          { value: 'members', label: '명단·기수' },
          { value: 'pins', label: '접속코드' },
          ...(isMobile ? [] : [{ value: 'backup' as const, label: '백업' }]),
        ]}
      />
      <div className="text-sm">
          {tab === 'rules' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Segmented
                  label="행사 종류"
                  value={ruleFilter}
                  onChange={setRuleFilter}
                  options={[
                    { value: 'regular_event', label: '정규행사' },
                    { value: 'small_group', label: '소모임' },
                  ]}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={addNewRule}
                    className={BTN.secondary}
                  >
                    <Plus className="h-3.5 w-3.5" /> 규칙 추가
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSaveRules}
                    className={BTN.primary}
                  >
                    <Save className="h-3.5 w-3.5" /> 규칙 저장
                  </button>
                </div>
              </div>

              <p className="text-sm text-slate-600">
                D-day는 행사 기준일 대비 일수입니다 (예: -17 = 행사 17일 전, +1 = 행사 다음 날).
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
                              className="h-9 rounded-md border border-slate-300 bg-white px-2"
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
                              className="w-32 h-9 rounded-md border border-slate-300 bg-white px-2"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <select
                              value={r.anchor}
                              onChange={(e) =>
                                updateRule(r.id, { anchor: e.target.value as 'start' | 'end' })
                              }
                              className="h-9 rounded-md border border-slate-300 bg-white px-2"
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
                              className="w-16 h-9 rounded-md border border-slate-300 bg-white px-2"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <select
                              value={r.feedbackType}
                              onChange={(e) =>
                                updateRule(r.id, { feedbackType: e.target.value as FeedbackType })
                              }
                              className="h-9 rounded-md border border-slate-300 bg-white px-2"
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
                              className="w-16 h-9 rounded-md border border-slate-300 bg-white px-2"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <input
                              type="text"
                              value={r.finalTime || ''}
                              placeholder="23:59"
                              onChange={(e) => updateRule(r.id, { finalTime: e.target.value })}
                              className="w-16 h-9 rounded-md border border-slate-300 bg-white px-2"
                            />
                          </td>
                          <td className="px-2 py-1.5">
                            <button
                              type="button"
                              onClick={() => deleteRule(r.id)}
                              aria-label={`${r.title} 규칙 삭제`}
                              className="rounded-lg p-2 text-slate-600 hover:text-rose-700 hover:bg-rose-50"
                            >
                              <Trash2 className="h-4 w-4" />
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
                className="border-b border-slate-200 pb-6"
              >
                <div className="mb-3 text-base font-bold text-slate-900">새 기수 / 학기 생성</div>
                <div className="grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap">
                  <div>
                    <label className={LABEL_CLASS}>기수명</label>
                    <input
                      type="text"
                      value={tName}
                      onChange={(e) => setTName(e.target.value)}
                      className={`${INPUT_CLASS} sm:!w-24`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>연도</label>
                    <input
                      type="number"
                      value={tYear}
                      onChange={(e) => setTYear(Number(e.target.value))}
                      className={`${INPUT_CLASS} sm:!w-24`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>학기</label>
                    <select
                      value={tSem}
                      onChange={(e) => setTSem(Number(e.target.value) as 1 | 2)}
                      className={INPUT_CLASS}
                    >
                      <option value={1}>1학기 (1~6월)</option>
                      <option value={2}>2학기 (9~12월)</option>
                    </select>
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className={BTN.secondary}
                  >
                    + 학기 생성
                  </button>
                </div>
              </form>

              {/* Members */}
              <div>
                <div className="mb-2 text-base font-bold text-slate-900">
                  {activeTerm.name} {activeTerm.semester}학기 임원 명단 ({termMembers.length}명)
                </div>
                <form
                  onSubmit={handleAddMember}
                  className="mb-3 grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap"
                >
                  <div>
                    <label className={LABEL_CLASS}>이름</label>
                    <input
                      type="text"
                      required
                      value={mName}
                      onChange={(e) => setMName(e.target.value)}
                      placeholder="예: 홍길동"
                      className={`${INPUT_CLASS} sm:!w-28`}
                    />
                  </div>
                  <div>
                    <label className={LABEL_CLASS}>부서</label>
                    <select
                      value={mDept}
                      onChange={(e) => setMDept(e.target.value as WorkDeptId | 'president')}
                      className={INPUT_CLASS}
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
                    <label className={LABEL_CLASS}>직책</label>
                    <input
                      type="text"
                      value={mRole}
                      onChange={(e) => setMRole(e.target.value)}
                      placeholder="부장 / 부원"
                      className={`${INPUT_CLASS} sm:!w-24`}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={saving}
                    className={BTN.secondary}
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
                      <div className="min-w-0">
                        <span className="block font-bold text-slate-900">{m.name}</span>
                        <span className="block break-keep text-xs text-slate-600">
                          {m.department === 'president' ? '회장단' : DEPT_META[m.department].shortName}
                          {m.roleLabel ? ` · ${m.roleLabel}` : ''}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (window.confirm(`${m.name} 님을 명단에서 삭제할까요?`)) onDeleteMember(m.id);
                        }}
                        aria-label={`${m.name} 삭제`}
                        className="-mr-1.5 shrink-0 rounded-lg p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-4 w-4" />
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
                  <div className="text-base font-bold text-slate-900">역할별 간편 접속코드 (PIN)</div>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleSavePins}
                    className={BTN.primary}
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
                        <div className="text-xs text-slate-600">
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
                        className="h-10 w-28 rounded-lg border border-slate-300 px-2.5 text-center text-sm font-semibold tracking-wider"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                <div className="font-bold text-rose-900">데모 데이터 초기화</div>
                <p className="mt-1 text-xs text-rose-700">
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
                  className="mt-3 inline-flex h-10 items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-4 font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> 초기 샘플 데이터로 리셋
                </button>
              </div>
            </div>
          )}

          {tab === 'backup' && (
            <div className="max-w-xl space-y-4">
              <div>
                <div className="text-base font-bold text-slate-900">백업 파일 저장</div>
                <p className="mt-1 break-keep text-slate-700">
                  모든 기수의 일정, 업무, 명단, 추천 규칙, 수정 요청을 파일 하나로 이 PC에
                  저장합니다. 접속코드는 들어가지 않습니다.
                </p>
              </div>
              <button type="button" disabled={saving} onClick={handleBackup} className={BTN.primary}>
                <Download className="h-4 w-4" /> {saving ? '저장 중...' : '백업 파일 저장'}
              </button>
              <div aria-live="polite">
                {backupResult && (
                  <p className="break-keep rounded-lg bg-emerald-50 px-3.5 py-2.5 text-slate-800">
                    <strong className="block">{backupResult.fileName}</strong>
                    주요 일정 {backupResult.majorEvents}건, 업무 {backupResult.tasks}건, 명단{' '}
                    {backupResult.members}명을 파일로 내보냈습니다. 다운로드 폴더를 확인해 주세요.
                  </p>
                )}
                {backupError && (
                  <p className="break-keep rounded-lg bg-rose-50 px-3.5 py-2.5 font-semibold text-rose-700">
                    {backupError}
                  </p>
                )}
              </div>
              <p className="break-keep text-xs text-slate-600">
                명단에 이름이 들어 있으니 파일을 공개된 곳에 올리지 마세요.
              </p>

              <div className="space-y-4 border-t border-slate-200 pt-5">
                <div>
                  <div className="text-base font-bold text-slate-900">백업 파일로 되돌리기</div>
                  <p className="mt-1 break-keep text-slate-700">
                    데이터가 사라졌을 때 저장해 둔 파일로 되돌립니다. 지금 내용은 모두 바뀌니 먼저 백업
                    파일을 저장해 두세요. 접속코드는 지금 쓰는 것이 유지됩니다.
                  </p>
                </div>
                <label
                  className={`${BTN.secondary} cursor-pointer focus-within:ring-2 focus-within:ring-indigo-300`}
                >
                  <FileUp className="h-4 w-4" /> 백업 파일 고르기
                  <input
                    type="file"
                    accept=".json,application/json"
                    disabled={saving}
                    onChange={handlePickRestoreFile}
                    className="sr-only"
                  />
                </label>
                {restoreFile && (
                  <div className="space-y-3 rounded-lg bg-amber-50 px-3.5 py-3 text-slate-800">
                    <p className="break-keep">
                      <strong className="block break-all">{restoreFile.fileName}</strong>
                      {restoreFile.savedAt &&
                        `${new Date(restoreFile.savedAt).toLocaleString('ko-KR')}에 저장 · `}
                      주요 일정 {restoreFile.data.majorEvents.length}건, 업무{' '}
                      {restoreFile.data.tasks.length}건, 명단 {restoreFile.data.members.length}명
                    </p>
                    <button type="button" disabled={saving} onClick={handleRestore} className={BTN.danger}>
                      <RotateCcw className="h-4 w-4" /> {saving ? '복원 중...' : '이 파일로 되돌리기'}
                    </button>
                  </div>
                )}
                <div aria-live="polite">
                  {restoreMessage && (
                    <p className="break-keep rounded-lg bg-emerald-50 px-3.5 py-2.5 text-slate-800">
                      {restoreMessage}
                    </p>
                  )}
                  {restoreError && (
                    <p className="break-keep rounded-lg bg-rose-50 px-3.5 py-2.5 font-semibold text-rose-700">
                      {restoreError}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
    </Modal>
  );
};
