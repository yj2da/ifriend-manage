import React, { useEffect, useState } from 'react';
import { CalendarClock, X, Save } from 'lucide-react';
import type { EditWindow } from '../../shared/types';
import { getMonthKey } from '../../shared/recommender';

interface EditWindowModalProps {
  open: boolean;
  termId: string;
  year: number;
  month: number;
  currentWindow?: EditWindow;
  onClose: () => void;
  onSave: (win: EditWindow) => Promise<void>;
}

export const EditWindowModal: React.FC<EditWindowModalProps> = ({
  open,
  termId,
  year,
  month,
  currentWindow,
  onClose,
  onSave,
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
      setNote(currentWindow.note || '');
    } else {
      const prevMonth = month === 1 ? 12 : month - 1;
      const prevYear = month === 1 ? year - 1 : year;
      setStartDate(`${prevYear}-${String(prevMonth).padStart(2, '0')}-25`);
      setEndDate(`${year}-${String(month).padStart(2, '0')}-05`);
      setForceOpen(false);
      setNote(`${month}월 일정 부장단 수정 요청 가능 기간`);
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <CalendarClock className="h-5 w-5 text-slate-700" />
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              {year}년 {month}월 부장단 수정 가능 기간
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6 text-xs">
          <p className="text-slate-600">
            지정된 기간 동안에만 부장단이 본인 부서 일정의 수정·추가·삭제 요청을 제출할 수 있습니다.
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold text-slate-700">시작 날짜</label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
            <div>
              <label className="mb-1 block font-semibold text-slate-700">종료 날짜</label>
              <input
                type="date"
                required
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 font-semibold text-amber-900">
            <input
              type="checkbox"
              checked={forceOpen}
              onChange={(e) => setForceOpen(e.target.checked)}
              className="h-4 w-4 rounded"
            />
            날짜와 무관하게 지금 즉시 수정 요청 열어두기
          </label>

          <div>
            <label className="mb-1 block font-semibold text-slate-700">안내 메모</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="예: 10월 30일 자정까지 담당자 배정 완료해주세요"
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-5 py-2 font-bold text-white hover:bg-blue-700"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? '저장 중...' : '기간 저장'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
