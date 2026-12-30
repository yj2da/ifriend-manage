import React, { useState } from 'react';
import type { RoleId } from '../../shared/types';
import { api, type AuthSession } from '../api';
import { BTN, INPUT_CLASS, LABEL_CLASS, Modal, Segmented } from './ui';

interface LoginModalProps {
  /** admin은 회장단, staff는 부장·부원 로그인입니다. */
  mode: 'admin' | 'staff';
  onClose: () => void;
  onSuccess: (session: AuthSession) => void;
}

const DEPT_HEADS: { role: RoleId; label: string }[] = [
  { role: 'dept_planning', label: '기획부장' },
  { role: 'dept_pr', label: '홍보부장' },
  { role: 'dept_admin', label: '행정부장' },
  { role: 'dept_translation', label: '관번부장' },
  { role: 'dept_mission', label: '미션총괄' },
];

export const LoginModal: React.FC<LoginModalProps> = ({ mode, onClose, onSuccess }) => {
  const [staffKind, setStaffKind] = useState<'member' | 'dept'>('member');
  const [deptRole, setDeptRole] = useState<RoleId | null>(null);
  const [name, setName] = useState('');
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const kind = mode === 'admin' ? 'president' : staffKind;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const role = kind === 'dept' ? deptRole : kind;
    if (!role) {
      setError('어느 부장인지 골라 주세요.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      onSuccess(await api.login(role, pin.trim(), kind === 'member' ? name.trim() : undefined));
    } catch (err) {
      setError(err instanceof Error ? err.message : '로그인에 실패했습니다.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      title={mode === 'admin' ? '관리자 로그인' : '로그인'}
      description={mode === 'admin' ? '회장단 접속코드를 입력해 주세요.' : undefined}
      size="sm"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <button type="submit" disabled={loading} className={`${BTN.primary} w-full`}>
          {loading ? '확인 중...' : '로그인'}
        </button>
      }
    >
      {mode === 'staff' && (
        <Segmented
          label="역할"
          fill
          value={staffKind}
          onChange={(k) => {
            setStaffKind(k);
            setError('');
          }}
          options={[
            { value: 'member', label: '부원' },
            { value: 'dept', label: '부장' },
          ]}
        />
      )}

      {kind === 'dept' && (
        <div>
          <div className={LABEL_CLASS}>어느 부장인가요?</div>
          <div role="group" aria-label="부장 선택" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {DEPT_HEADS.map((d) => (
              <button
                key={d.role}
                type="button"
                aria-pressed={deptRole === d.role}
                onClick={() => {
                  setDeptRole(d.role);
                  setError('');
                }}
                className={`h-12 rounded-lg border text-sm font-semibold transition ${
                  deptRole === d.role
                    ? 'border-indigo-400 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-300'
                    : 'border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {kind === 'member' && (
        <label className="block">
          <span className={LABEL_CLASS}>이름</span>
          <input
            type="text"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 홍길동"
            className={INPUT_CLASS}
          />
        </label>
      )}

      <label className="block">
        <span className={LABEL_CLASS}>접속코드 (PIN)</span>
        <input
          type="password"
          required
          value={pin}
          onChange={(e) => setPin(e.target.value)}
          placeholder="접속코드 입력"
          className={INPUT_CLASS}
        />
        {mode === 'staff' && (
          <span className="mt-1.5 block text-sm text-slate-600">
            접속코드를 모르면 회장단에게 물어보세요.
          </span>
        )}
      </label>

      {error && (
        <p role="alert" className="break-keep rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-800">
          {error}
        </p>
      )}
    </Modal>
  );
};
