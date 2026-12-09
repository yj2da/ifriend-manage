import React from 'react';
import { Printer, X } from 'lucide-react';
import { DEPT_META, type DeptId } from '../../shared/types';

export interface PrintConfig {
  includeCalendars: boolean;
  includeTaskLists: boolean;
  selectedDepts: DeptId[];
}

interface PrintModalProps {
  open: boolean;
  isPresident: boolean;
  year: number;
  month: number;
  config: PrintConfig;
  onChangeConfig: (cfg: PrintConfig) => void;
  onClose: () => void;
  onExecutePrint: () => void;
}

const PUBLIC_DEPTS: DeptId[] = ['all', 'planning', 'pr', 'admin', 'translation', 'mission'];
const PRESIDENT_DEPTS: DeptId[] = ['all', 'president', 'planning', 'pr', 'admin', 'translation', 'mission'];

export const PrintModal: React.FC<PrintModalProps> = ({
  open,
  isPresident,
  year,
  month,
  config,
  onChangeConfig,
  onClose,
  onExecutePrint,
}) => {
  if (!open) return null;

  const availableDepts = isPresident ? PRESIDENT_DEPTS : PUBLIC_DEPTS;

  const toggleDept = (d: DeptId) => {
    const exists = config.selectedDepts.includes(d);
    const next = exists
      ? config.selectedDepts.filter((x) => x !== d)
      : [...config.selectedDepts, d];
    onChangeConfig({ ...config, selectedDepts: next });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs no-print">
      <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <Printer className="h-5 w-5 text-slate-700" />
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              {year}년 {month}월 PDF 저장 / 인쇄 옵션
            </h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-6 text-xs">
          <div>
            <div className="mb-2 font-bold text-slate-700">1. 포함할 출력물</div>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={config.includeCalendars}
                  onChange={(e) =>
                    onChangeConfig({ ...config, includeCalendars: e.target.checked })
                  }
                  className="h-4 w-4 rounded"
                />
                <div>
                  <div className="font-bold text-slate-900">부서별 월간 업무 달력</div>
                  <div className="text-[11px] text-slate-500">
                    선택한 부서마다 가로 A4 1페이지씩 깔끔하게 분할 출력
                  </div>
                </div>
              </label>
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={config.includeTaskLists}
                  onChange={(e) =>
                    onChangeConfig({ ...config, includeTaskLists: e.target.checked })
                  }
                  className="h-4 w-4 rounded"
                />
                <div>
                  <div className="font-bold text-slate-900">부서별 업무 리스트 표 (공지용)</div>
                  <div className="text-[11px] text-slate-500">
                    행사명·업무명·담당자·제출/피드백 시간 표 출력
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="font-bold text-slate-700">2. 출력할 부서 선택</span>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    selectedDepts:
                      config.selectedDepts.length === availableDepts.length ? [] : [...availableDepts],
                  })
                }
                className="text-[11px] font-semibold text-blue-600 hover:underline"
              >
                {config.selectedDepts.length === availableDepts.length ? '전체 해제' : '전체 선택'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {availableDepts.map((d) => {
                const selected = config.selectedDepts.includes(d);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => toggleDept(d)}
                    className={`rounded-lg border px-2.5 py-2 text-center font-bold transition ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
                    }`}
                  >
                    {DEPT_META[d].name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-amber-50 p-3 text-[11px] text-amber-900">
            <strong>PDF 저장 팁:</strong> 인쇄 창이 열리면 대상을{' '}
            <strong>"PDF로 저장"</strong>으로 선택하고, 레이아웃은 <strong>가로(Landscape)</strong>,
            옵션에서 <strong>배경 그래픽</strong> 체크를 켜주세요!
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 font-semibold text-slate-700"
            >
              취소
            </button>
            <button
              type="button"
              disabled={
                (!config.includeCalendars && !config.includeTaskLists) ||
                config.selectedDepts.length === 0
              }
              onClick={onExecutePrint}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-5 py-2 font-bold text-white hover:bg-slate-800 disabled:opacity-40"
            >
              <Printer className="h-4 w-4" />
              PDF 저장 / 인쇄 실행
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
