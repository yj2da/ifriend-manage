import React, { useEffect, useState } from 'react';
import { Save, Trash2 } from 'lucide-react';
import type { EditWindow } from '../../shared/types';
import { getMonthKey } from '../../shared/recommender';
import { BTN, INPUT_CLASS, LABEL_CLASS, Modal } from './ui';

interface EditWindowModalProps {
  open: boolean;
  termId: string;
  year: number;
  month: number;
  currentWindow?: EditWindow;
  isPublished: boolean;
  onClose: () => void;
  onSave: (win: EditWindow) => Promise<void>;
  onDelete: (key: string) => Promise<void>;
}

/** 예전에 자동으로 채우던 문구입니다. 제목과 같은 말이라 화면에는 보여 주지 않습니다. */
export const isDefaultWindowNote = (note: string) =>
  /^\d+월 일정 부장단 수정 요청 가능 기간$/.test(note.trim());

export const EditWindowModal: React.FC<EditWindowModalProps> = ({
  open,
  termId,
  year,
  month,
  currentWindow,
  isPublished,
  onClose,
  onSave,
  onDelete,
}) => {
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [forceOpen, setForceOpen] = useState(false);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (currentWindow) {
      setStartDate(currentWindow.startDate);
      setEndDate(currentWindow.endDate);
      setForceOpen(Boolean(currentWindow.forceOpen));
      const saved = currentWindow.note || '';
      setNote(isDefaultWindowNote(saved) ? '' : saved);
    } else {
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      setStartDate(`${prevYear}-${String(prevMonth).padStart(2, '0')}-25`);
      setEndDate(`${year}-${String(month).padStart(2, '0')}-05`);
      setForceOpen(false);
      setNote('');
    }
  }, [open, currentWindow, year, month]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSave({
        key: getMonthKey(termId, year, month),
        termId,
        year,
        month,
        startDate,
        endDate,
        forceOpen,
        note: note.trim() || undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!currentWindow) return;
    const effect = isPublished ? '' : '\n이 달은 비공개라서 부장도 볼 수 없게 됩니다.';
    if (!window.confirm(`${month}월 수정 요청 기간을 삭제할까요?${effect}`)) return;
    setSaving(true);
    try {
      await onDelete(currentWindow.key);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title={`${month}월 수정 요청 기간`}
      description="이 기간에만 부장단이 본인 부서 일정의 수정·추가·삭제를 요청할 수 있습니다."
      size="sm"
      onClose={onClose}
      onSubmit={handleSubmit}
      footer={
        <>
          {currentWindow && (
            <button
              type="button"
              disabled={saving}
              onClick={handleDelete}
              className={`${BTN.danger} mr-auto`}
            >
              <Trash2 className="h-4 w-4" /> 기간 삭제
            </button>
          )}
          <button type="button" onClick={onClose} className={BTN.secondary}>
            취소
          </button>
          <button type="submit" disabled={saving} className={BTN.primary}>
            <Save className="h-4 w-4" />
            {saving ? '저장 중...' : '저장'}
          </button>
        </>
      }
    >
          {!isPublished && (
            <p className="break-keep rounded-lg bg-indigo-50 px-3.5 py-2.5 text-sm text-slate-800">
              {month}월은 비공개입니다. 기간을 저장하면 바로 부장이 볼 수 있고, 부원에게는 계속 보이지
              않습니다.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL_CLASS}>시작 날짜</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label className={LABEL_CLASS}>종료 날짜</label>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={forceOpen}
              onChange={(e) => setForceOpen(e.target.checked)}
              className="h-4 w-4 accent-indigo-400"
            />
            날짜와 상관없이 지금 열어두기
          </label>

          <div>
            <label className={LABEL_CLASS}>부장에게 보일 메모 (선택)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="예: 10월 30일 자정까지 담당자 배정 완료해주세요"
              className={INPUT_CLASS}
            />
          </div>
    </Modal>
  );
};
