import React, { useState } from 'react';
import type { RoleId } from '../../shared/types';
import { api, type AuthSession } from '../api';
import { BTN, INPUT_CLASS, LABEL_CLASS, Modal } from './ui';

interface LoginModalProps {
  /** admin은 회장단, staff는 부장·부원 로그인입니다. */
  mode: 'admin' | 'staff';
  onClose: () => void;
  onSuccess: (session: AuthSession) => void;
}

const STAFF_KINDS = [
  { value: 'dept', label: '부장', desc: '우리 부서 수정 요청' },
  { value: 'member', label: '부원', desc: '일정 보기' },
] as const;

export const LoginModal: React.FC<LoginModalProps> = ({ mode, onClose, onSuccess }) => {
  const [staffKind, setStaffKind] = useState<'dept' | 'member' | null>(null);
  const [pin, setPin] = useState('');
  const [choices, setChoices] = useState<{ role: RoleId; label: string }[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const kind = mode === 'admin' ? 'president' : staffKind;

  const login = async (role?: RoleId) => {
    if (!kind) {
      setError('부장인지 부원인지 골라 주세요.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const result = await api.login(kind, pin.trim(), role);
      if ('choices' in result) setChoices(result.choices);
      else onSuccess(result);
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
      onSubmit={(e) => {
        e.preventDefault();
        login();
      }}
      footer={
        choices.length === 0 && (
          <button type="submit" disabled={loading} className={`${BTN.primary} w-full`}>
            {loading ? '확인 중...' : '로그인'}
          </button>
        )
      }
    >
      {mode === 'staff' && (
        <div role="group" aria-label="역할" className="grid grid-cols-2 gap-2">
          {STAFF_KINDS.map((k) => (
            <button
              key={k.value}
              type="button"
              aria-pressed={staffKind === k.value}
              onClick={() => {
                setStaffKind(k.value);
                setChoices([]);
                setError('');
              }}
              className={`rounded-xl border px-4 py-4 text-left transition ${
                staffKind === k.value
                  ? 'border-indigo-400 bg-indigo-50 ring-1 ring-indigo-300'
                  : 'border-slate-300 hover:bg-slate-50'
              }`}
            >
              <span className="block text-base font-bold text-slate-900">{k.label}</span>
              <span className="block break-keep text-sm text-slate-600">{k.desc}</span>
            </button>
          ))}
        </div>
      )}

      <label className="block">
        <span className={LABEL_CLASS}>접속코드 (PIN)</span>
        <input
          type="password"
          required
          value={pin}
          onChange={(e) => {
            setPin(e.target.value);
            setChoices([]);
          }}
          placeholder="접속코드 입력"
          className={INPUT_CLASS}
        />
        {mode === 'staff' && (
          <span className="mt-1.5 block text-sm text-slate-600">
            접속코드를 모르면 회장단에게 물어보세요.
          </span>
        )}
      </label>

      {choices.length > 0 && (
        <div role="group" aria-label="부서" className="space-y-2">
          <p className="text-sm font-semibold text-slate-800">어느 부서인가요?</p>
          <div className="flex flex-wrap gap-2">
            {choices.map((c) => (
              <button
                key={c.role}
                type="button"
                disabled={loading}
                onClick={() => login(c.role)}
                className={BTN.secondary}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-rose-50 px-3.5 py-2.5 text-sm font-semibold text-rose-800">
          {error}
        </p>
      )}
    </Modal>
  );
};
