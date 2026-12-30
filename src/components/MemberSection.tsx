import React, { useState } from 'react';
import { Pencil, Trash2, Users } from 'lucide-react';
import { ALL_WORK_DEPTS, DEPT_META, type Member, type Term } from '../../shared/types';
import { parseMembers, type MemberInput } from '../utils/memberImport';
import { BTN, INPUT_CLASS, LABEL_CLASS } from './ui';

export interface MemberActions {
  onAddMember: (member: Omit<Member, 'id'>) => Promise<void>;
  onAddMembers: (members: MemberInput[]) => Promise<{ added: number; skipped: number }>;
  onUpdateMember: (id: string, member: MemberInput) => Promise<void>;
  onDeleteMember: (id: string) => Promise<void>;
}

interface MemberSectionProps extends MemberActions {
  term: Term;
  members: Member[];
}

const compact = (s: string) => s.replace(/\s/g, '');

const DeptSelect: React.FC<{
  value: Member['department'];
  onChange: (value: Member['department']) => void;
}> = ({ value, onChange }) => (
  <select
    value={value}
    onChange={(e) => onChange(e.target.value as Member['department'])}
    className={INPUT_CLASS}
  >
    {ALL_WORK_DEPTS.map((d) => (
      <option key={d} value={d}>
        {DEPT_META[d].name}
      </option>
    ))}
  </select>
);

/** 설정의 임원 명단: 한 명씩 추가·수정하거나 여러 명을 붙여 넣어 등록합니다. */
export const MemberSection: React.FC<MemberSectionProps> = ({
  term,
  members,
  onAddMember,
  onAddMembers,
  onUpdateMember,
  onDeleteMember,
}) => {
  const [name, setName] = useState('');
  const [dept, setDept] = useState<Member['department']>('planning');
  const [role, setRole] = useState('부원');
  const [editing, setEditing] = useState<Member | null>(null);
  const [saving, setSaving] = useState(false);

  const [bulkOpen, setBulkOpen] = useState(false);
  const [text, setText] = useState('');
  const [bulkDept, setBulkDept] = useState<Member['department']>('planning');
  const [message, setMessage] = useState('');

  const known = new Set(members.map((m) => compact(m.name)));
  const rows = parseMembers(text, { department: bulkDept, roleLabel: '부원' }).map((m) => {
    const key = compact(m.name);
    const isNew = !known.has(key);
    known.add(key); // 붙여 넣은 목록 안에서 겹치는 이름도 한 번만 등록합니다.
    return { ...m, isNew };
  });
  const newRows = rows.filter((r) => r.isNew);

  const resetForm = () => {
    setEditing(null);
    setName('');
    setRole('부원');
  };

  const startEdit = (m: Member) => {
    setEditing(m);
    setName(m.name);
    setDept(m.department);
    setRole(m.roleLabel || '');
    document.getElementById('member-name')?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const input = { name: name.trim(), department: dept, roleLabel: role.trim() || undefined };
    setSaving(true);
    try {
      if (editing) {
        await onUpdateMember(editing.id, input);
        resetForm();
      } else {
        await onAddMember({ termId: term.id, ...input });
        setName('');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleBulk = async () => {
    setSaving(true);
    setMessage('');
    try {
      const { added } = await onAddMembers(
        newRows.map(({ name: n, department, roleLabel }) => ({ name: n, department, roleLabel }))
      );
      setText('');
      setMessage(`${added}명을 명단에 등록했습니다.`);
    } finally {
      setSaving(false);
    }
  };

  const describe = (m: MemberInput) =>
    [
      m.department === 'president' ? '회장단' : DEPT_META[m.department].shortName,
      m.roleLabel !== '회장단' && m.roleLabel,
    ]
      .filter(Boolean)
      .join(' · ');

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-base font-bold text-slate-900">
          {term.name} {term.semester}학기 임원 명단 ({members.length}명)
        </div>
        <button
          type="button"
          aria-expanded={bulkOpen}
          onClick={() => setBulkOpen((v) => !v)}
          className={BTN.secondary}
        >
          <Users className="h-4 w-4" /> 한꺼번에 등록
        </button>
      </div>

      {bulkOpen && (
        <div className="mb-5 space-y-4 rounded-xl bg-slate-50 p-4">
          <div>
            <label htmlFor="member-bulk" className={LABEL_CLASS}>
              명단 붙여 넣기
            </label>
            <textarea
              id="member-bulk"
              rows={6}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setMessage('');
              }}
              placeholder={'홍길동 기획부 부장\n김하나 홍보부 부원\n이두리'}
              className="block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
            />
            <p className="mt-1.5 break-keep text-xs text-slate-600">
              한 줄에 한 명씩 이름, 부서, 직책을 적으세요. 엑셀에서 복사해 붙여도 됩니다.
            </p>
          </div>
          <div className="sm:w-60">
            <label className={LABEL_CLASS}>부서를 적지 않은 사람의 부서</label>
            <DeptSelect value={bulkDept} onChange={setBulkDept} />
          </div>
          {rows.length > 0 && (
            <div>
              <div className="mb-1.5 text-sm font-semibold text-slate-700">등록 전 확인</div>
              <ul className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 bg-white">
                {rows.map((r, i) => (
                  <li key={i} className="flex items-center gap-2 px-3 py-2">
                    <span
                      className={`min-w-0 flex-1 [overflow-wrap:anywhere] font-semibold ${
                        r.isNew ? 'text-slate-900' : 'text-slate-500'
                      }`}
                    >
                      {r.name}
                    </span>
                    <span className="shrink-0 text-xs text-slate-600">
                      {r.isNew ? describe(r) : '이미 있어 건너뜀'}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={saving || newRows.length === 0}
              onClick={handleBulk}
              className={BTN.primary}
            >
              {saving ? '등록 중...' : `${newRows.length}명 등록`}
            </button>
            <p aria-live="polite" className="text-sm font-semibold text-emerald-800">
              {message}
            </p>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="mb-3 grid grid-cols-2 items-end gap-3 sm:flex sm:flex-wrap"
      >
        <div>
          <label htmlFor="member-name" className={LABEL_CLASS}>
            이름
          </label>
          <input
            id="member-name"
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="예: 홍길동"
            className={`${INPUT_CLASS} sm:!w-28`}
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>부서</label>
          <DeptSelect value={dept} onChange={setDept} />
        </div>
        <div>
          <label className={LABEL_CLASS}>직책</label>
          <input
            type="text"
            value={role}
            onChange={(e) => setRole(e.target.value)}
            placeholder="부장 / 부원"
            className={`${INPUT_CLASS} sm:!w-24`}
          />
        </div>
        <button type="submit" disabled={saving} className={editing ? BTN.primary : BTN.secondary}>
          {editing ? '수정 저장' : '+ 임원 추가'}
        </button>
        {editing && (
          <button type="button" onClick={resetForm} className={BTN.secondary}>
            수정 취소
          </button>
        )}
      </form>

      <div className="grid grid-cols-1 gap-2 min-[400px]:grid-cols-2 sm:grid-cols-3">
        {members.map((m) => (
          <div
            key={m.id}
            className={`flex items-center rounded-lg border py-2 pl-3 pr-1 ${
              editing?.id === m.id ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200'
            }`}
          >
            <div className="min-w-0 flex-1">
              <span className="block font-bold text-slate-900 [overflow-wrap:anywhere]">{m.name}</span>
              <span className="block break-keep text-xs text-slate-600">{describe(m)}</span>
            </div>
            <button
              type="button"
              onClick={() => startEdit(m)}
              aria-label={`${m.name} 수정`}
              className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Pencil className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!window.confirm(`${m.name} 님을 명단에서 삭제할까요?`)) return;
                await onDeleteMember(m.id);
                if (editing?.id === m.id) resetForm();
              }}
              aria-label={`${m.name} 삭제`}
              className="shrink-0 rounded-lg p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
