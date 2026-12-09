import React, { useEffect, useState } from 'react';
import { KeyRound, Save, X, ShieldCheck } from 'lucide-react';
import { DEPT_META, type RoleConfig } from '../../shared/types';

interface InitialPinSetupModalProps {
  open: boolean;
  termName: string;
  roles: RoleConfig[];
  onClose: () => void;
  onSave: (roles: RoleConfig[]) => Promise<void>;
}

export const InitialPinSetupModal: React.FC<InitialPinSetupModalProps> = ({
  open,
  termName,
  roles,
  onClose,
  onSave,
}) => {
  const [localRoles, setLocalRoles] = useState<RoleConfig[]>(roles);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      setLocalRoles(roles);
    }
  }, [open, roles]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (localRoles.some((r) => !r.pin.trim())) {
      alert('모든 역할의 비밀번호를 입력해 주세요.');
      return;
    }
    setSaving(true);
    try {
      await onSave(localRoles.map((r) => ({ ...r, pin: r.pin.trim() })));
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        {/* Clean Light Header */}
        <div className="flex items-start justify-between border-b border-slate-100 bg-white px-6 py-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                {termName} 첫 접속 초기 세팅
              </span>
            </div>
            <h2 className="mt-2 text-lg font-bold tracking-tight text-slate-900">
              부장단 · 부원 로그인 비밀번호 설정
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              각 부서 부장과 부원에게 공유할 접속 비밀번호를 설정하세요. 나중에 설정 메뉴에서 언제든 바꿀 수 있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-2.5 overflow-y-auto px-6 py-5">
            {localRoles.map((rc) => (
              <div
                key={rc.role}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 px-4 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                    <span>{rc.label}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500">
                    {rc.role === 'president'
                      ? '회장단 전용 (전체 관리 · 승인)'
                      : rc.role === 'member'
                      ? '부원 열람 전용 (내 일정 확인 · PDF 저장)'
                      : `${DEPT_META[rc.department].name} 수정 요청 권한`}
                  </div>
                </div>
                <input
                  type="text"
                  required
                  value={rc.pin}
                  onChange={(e) =>
                    setLocalRoles((prev) =>
                      prev.map((x) => (x.role === rc.role ? { ...x, pin: e.target.value } : x))
                    )
                  }
                  placeholder="비밀번호"
                  className="h-10 w-28 shrink-0 rounded-xl border border-slate-200 bg-white px-3 text-center font-mono text-sm font-bold text-slate-900 focus:border-slate-400 focus:outline-none"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-600 hover:bg-slate-100"
            >
              나중에 설정
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white shadow-xs hover:bg-slate-800 disabled:opacity-50"
            >
              <Save className="h-4 w-4 text-amber-400" />
              {saving ? '저장 중...' : '비밀번호 저장하고 시작하기'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
