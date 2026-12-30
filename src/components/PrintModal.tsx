import React from 'react';
import { Printer } from 'lucide-react';
import { DEPT_META, type DeptId } from '../../shared/types';
import { BTN, Modal } from './ui';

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
    <Modal
      title={`${year}년 ${month}월 PDF 저장`}
      size="sm"
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN.secondary}>
            취소
          </button>
          <button
            type="button"
            disabled={
              (!config.includeCalendars && !config.includeTaskLists) ||
              config.selectedDepts.length === 0
            }
            onClick={onExecutePrint}
            className={BTN.primary}
          >
            <Printer className="h-4 w-4" />
            PDF 저장 / 인쇄
          </button>
        </>
      }
    >
          <div>
            <div className="mb-2 text-base font-bold text-slate-900">1. 출력할 내용</div>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 p-3 hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={config.includeCalendars}
                  onChange={(e) =>
                    onChangeConfig({ ...config, includeCalendars: e.target.checked })
                  }
                  className="h-4 w-4 shrink-0 accent-indigo-400"
                />
                <div>
                  <div className="text-sm font-bold text-slate-900">부서별 월간 업무 달력</div>
                  <div className="text-xs text-slate-600">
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
                  className="h-4 w-4 shrink-0 accent-indigo-400"
                />
                <div>
                  <div className="text-sm font-bold text-slate-900">부서별 업무 리스트 표 (공지용)</div>
                  <div className="text-xs text-slate-600">
                    행사명·업무명·담당자·제출/피드백 시간 표 출력
                  </div>
                </div>
              </label>
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-base font-bold text-slate-900">2. 출력할 부서</span>
              <button
                type="button"
                onClick={() =>
                  onChangeConfig({
                    ...config,
                    selectedDepts:
                      config.selectedDepts.length === availableDepts.length ? [] : [...availableDepts],
                  })
                }
                className="text-sm font-semibold text-indigo-700 hover:underline"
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
                    aria-pressed={selected}
                    onClick={() => toggleDept(d)}
                    className={`rounded-lg border h-10 px-2 text-center text-sm font-semibold transition ${
                      selected
                        ? 'border-indigo-400 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {DEPT_META[d].name}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg bg-slate-100 p-3.5 text-sm text-slate-700">
            인쇄 창이 열리면 대상을{' '}
            <strong>"PDF로 저장"</strong>으로 선택하고, 레이아웃은 <strong>가로(Landscape)</strong>,
            옵션에서 <strong>배경 그래픽</strong> 을 켜 주세요.
          </div>
    </Modal>
  );
};
