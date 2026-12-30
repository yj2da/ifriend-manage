import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

const BTN_BASE =
  'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-50';

/** 화면마다 하나의 주요 동작은 primary, 나머지는 secondary를 사용합니다. */
export const BTN = {
  primary: `${BTN_BASE} bg-indigo-200 text-indigo-950 hover:bg-indigo-300`,
  secondary: `${BTN_BASE} border border-slate-300 bg-white text-slate-700 hover:bg-slate-100`,
  danger: `${BTN_BASE} border border-rose-300 bg-white text-rose-700 hover:bg-rose-50`,
};

export const INPUT_CLASS =
  'block h-10 w-full min-w-0 max-w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 transition focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100 disabled:bg-slate-100 disabled:text-slate-500';

export const LABEL_CLASS = 'mb-1.5 block text-sm font-semibold text-slate-700';

const SIZES = { sm: 'max-w-lg', md: 'max-w-2xl', lg: 'max-w-3xl', xl: 'max-w-5xl' };

const FOCUSABLE =
  'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href]';

interface ModalProps {
  title: React.ReactNode;
  description?: React.ReactNode;
  size?: keyof typeof SIZES;
  footer?: React.ReactNode;
  onClose: () => void;
  onSubmit?: (e: React.FormEvent) => void;
  children: React.ReactNode;
}

export const Modal: React.FC<ModalProps> = ({
  title,
  description,
  size = 'md',
  footer,
  onClose,
  onSubmit,
  children,
}) => {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    const previousOverflow = root.style.overflowY;
    root.style.overflowY = 'hidden';
    if (!panelRef.current?.contains(document.activeElement)) panelRef.current?.focus({ preventScroll: true });

    const onKeyDown = (e: KeyboardEvent) => {
      // 한글 조합 중 Esc는 입력 취소이므로 창을 닫지 않습니다.
      if (e.key === 'Escape' && !e.isComposing) {
        onCloseRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panelRef.current) return;
      const items = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
        (el) => el.offsetParent !== null
      );
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panelRef.current)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      root.style.overflowY = previousOverflow;
      previousFocus?.focus?.({ preventScroll: true });
    };
  }, []);

  const content = (
    <>
      <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">{children}</div>
      {footer && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-5 py-3.5 sm:px-6">
          {footer}
        </div>
      )}
    </>
  );

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-3 sm:p-4"
      // Tailwind CDN이 클래스를 만들기 전에 포커스가 가도 화면이 튀지 않도록 위치를 직접 고정합니다.
      style={{ position: 'fixed', inset: 0 }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl focus:outline-none ${SIZES[size]}`}
      >
        <div className="flex items-start justify-between gap-3 px-5 pb-1 pt-5 sm:px-6">
          <div className="min-w-0">
            <h2
              id={titleId}
              className="flex flex-wrap items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
            >
              {title}
            </h2>
            {description && <p className="mt-1 text-sm text-slate-600">{description}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="-mr-2 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {onSubmit ? (
          <form onSubmit={onSubmit} className="flex min-h-0 flex-1 flex-col">
            {content}
          </form>
        ) : (
          content
        )}
      </div>
    </div>
  );
};

interface SegmentedProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (value: T) => void;
  fill?: boolean;
  /** 배경 없이 선택한 항목만 강조합니다. */
  plain?: boolean;
}

export function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
  fill = false,
  plain = false,
}: SegmentedProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className={`${fill ? 'flex w-full' : 'inline-flex'} ${plain ? 'gap-1' : 'rounded-lg bg-slate-100 p-1'}`}
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
          className={`inline-flex h-9 items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-sm font-semibold tabular-nums transition ${
            fill ? 'min-w-0 flex-1 px-1' : 'px-3.5'
          } ${
            o.value === value
              ? plain
                ? 'bg-indigo-50 text-indigo-700'
                : 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
