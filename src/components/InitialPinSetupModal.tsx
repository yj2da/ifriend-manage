import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { DEPT_META, type RoleConfig } from '../../shared/types';
import { BTN, INPUT_CLASS, Modal } from './ui';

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
    <Modal
      title={`${termName} 접속코드 설정`}
      description="부장단과 부원에게 공유할 접속코드를 정해 주세요. 설정에서 언제든 바꿀 수 있습니다."
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN.secondary}>
            나중에
          </button>
          <button type="submit" disabled={saving} className={BTN.primary}>
            <Save className="h-4 w-4" />
            {saving ? '저장 중...' : '저장하고 시작'}
          </button>
        </>
      }
    >
      <div className="divide-y divide-slate-200">
            {localRoles.map((rc) => (
              <div
                key={rc.role}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <span>{rc.label}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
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
                  aria-label={`${rc.label} 접속코드`}
                  className={`${INPUT_CLASS} !w-32 shrink-0 text-center font-semibold tracking-wider`}
                />
              </div>
            ))}
          </div>
    </Modal>
  );
};
