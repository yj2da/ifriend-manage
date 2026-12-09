import React, { useEffect, useState } from 'react';
import { Lock, X, ShieldCheck, User } from 'lucide-react';
import { DEPT_META, type Member, type RoleId } from '../../shared/types';
import { api, type AuthSession } from '../api';

interface LoginModalProps {
  open: boolean;
  members: Member[];
  presidentOnly?: boolean;
  notice?: string;
  onClose: () => void;
  onSuccess: (session: AuthSession) => void;
}

const ROLE_LIST: { role: RoleId; label: string }[] = [
  { role: 'president', label: '회장단 (전체 관리 · 승인)' },
  { role: 'dept_planning', label: '기획부장 (수정 요청)' },
  { role: 'dept_pr', label: '홍보부장 (수정 요청)' },
  { role: 'dept_admin', label: '행정부장 (수정 요청)' },
  { role: 'dept_translation', label: '관번부장 (수정 요청)' },
  { role: 'dept_mission', label: '미션총괄 (수정 요청)' },
  { role: 'member', label: '부원 (일정 열람 전용)' },
];

export const LoginModal: React.FC<LoginModalProps> = ({
  open,
  members,
  presidentOnly = false,
  notice,
  onClose,
  onSuccess,
}) => {
  const [role, setRole] = useState<RoleId>('president');
  const [selectedMemberId, setSelectedMemberId] = useState<string>('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && presidentOnly) {
      setRole('president');
      setError('');
    }
  }, [open, presidentOnly]);

  if (!open) return null;

  const visibleRoles = presidentOnly
    ? ROLE_LIST.filter((r) => r.role === 'president')
    : ROLE_LIST;
  const selectableMembers = members.filter((m) => m.department !== 'president');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (role === 'member' && selectableMembers.length > 0 && !selectedMemberId) {
      setError('본인 이름을 선택해 주세요.');
      return;
    }
    setLoading(true);
    try {
      const session = await api.login(role, pin.trim());
      if (role === 'member' && selectedMemberId) {
        const picked = selectableMembers.find((m) => m.id === selectedMemberId);
        if (picked) {
          session.memberName = picked.name;
          session.memberDepartment =
            picked.department === 'president' ? 'all' : picked.department;
          session.label = `${picked.name} (부원)`;
        }
      }
      onSuccess(session);
      setPin('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 text-slate-700" />
            <h2 className="text-base font-bold tracking-tight text-slate-900">역할별 간편 접속 (PIN)</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[78dvh] space-y-4 overflow-y-auto p-5 sm:p-6">
          {notice && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
              {notice}
            </div>
          )}
          <div>
            <label className="mb-1.5 block text-xs font-bold text-slate-700">역할 선택</label>
            <div className="grid grid-cols-1 gap-1.5">
              {visibleRoles.map((r) => (
                <button
                  key={r.role}
                  type="button"
                  onClick={() => {
                    setRole(r.role);
                    setError('');
                  }}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                    role === r.role
                      ? 'border-blue-600 bg-blue-50 font-bold text-blue-900 ring-2 ring-blue-100'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span>{r.label}</span>
                </button>
              ))}
            </div>
          </div>

          {role === 'member' && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-3.5">
              <label className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <User className="h-3.5 w-3.5" />
                내 이름 선택 (내 일정만 바로 확인)
              </label>
              <select
                value={selectedMemberId}
                onChange={(e) => {
                  setSelectedMemberId(e.target.value);
                  setError('');
                }}
                className="w-full rounded-lg border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-blue-500 focus:outline-none"
              >
                <option value="">-- 이름을 선택하세요 --</option>
                {selectableMembers.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name} ({m.department === 'president' ? '회장단' : DEPT_META[m.department].name}
                    {m.roleLabel ? ` · ${m.roleLabel}` : ''})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">접속코드 (PIN)</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="접속코드 4자리 입력"
                className="w-full rounded-xl border border-slate-300 py-2 pl-9 pr-3 font-mono text-sm tracking-widest focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-slate-800 disabled:opacity-50"
          >
            {loading ? '확인 중...' : '접속하기'}
          </button>
        </form>
      </div>
    </div>
  );
};
