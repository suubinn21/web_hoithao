'use client';

import React, { useMemo, useState } from 'react';
import { Calendar, ChevronDown, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { expandDateRange, getDateRangeDayCount } from '@/services/scheduleEngine';

interface DateRangeCalendarPickerProps {
  existingDates: string[];
  onAddDates: (dates: string[]) => void;
  initialFocusDate?: string;
  maxDays?: number;
}

const WEEKDAY_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

const formatIsoDate = (year: number, monthIndex: number, day: number): string => {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
};

const parseYearMonth = (iso?: string): { year: number; month: number } => {
  if (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m] = iso.split('-').map(Number);
    if (y >= 2000 && y <= 2100 && m >= 1 && m <= 12) {
      return { year: y, month: m - 1 };
    }
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() };
};

export const DateRangeCalendarPicker: React.FC<DateRangeCalendarPickerProps> = ({
  existingDates,
  onAddDates,
  initialFocusDate,
  maxDays = 366,
}) => {
  const todayIso = useMemo(() => {
    const now = new Date();
    return formatIsoDate(now.getFullYear(), now.getMonth(), now.getDate());
  }, []);

  const initialYm = useMemo(
    () => parseYearMonth(initialFocusDate || existingDates[0] || todayIso),
    [initialFocusDate, existingDates, todayIso]
  );

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [viewYear, setViewYear] = useState<number>(initialYm.year);
  const [viewMonth, setViewMonth] = useState<number>(initialYm.month);
  const [draftStart, setDraftStart] = useState<string>('');
  const [draftEnd, setDraftEnd] = useState<string>('');
  const [hoverDate, setHoverDate] = useState<string>('');

  const existingSet = useMemo(() => new Set(existingDates), [existingDates]);

  const effectiveRange = useMemo(() => {
    if (!draftStart) return { start: '', end: '', isPreview: false };
    if (draftEnd) {
      return draftStart <= draftEnd
        ? { start: draftStart, end: draftEnd, isPreview: false }
        : { start: draftEnd, end: draftStart, isPreview: false };
    }
    if (hoverDate && hoverDate !== draftStart) {
      return draftStart <= hoverDate
        ? { start: draftStart, end: hoverDate, isPreview: true }
        : { start: hoverDate, end: draftStart, isPreview: true };
    }
    return { start: draftStart, end: draftStart, isPreview: false };
  }, [draftStart, draftEnd, hoverDate]);

  const selectedDayCount = useMemo(() => {
    if (!draftStart) return 0;
    return getDateRangeDayCount(draftStart, draftEnd || undefined);
  }, [draftStart, draftEnd]);

  const calendarCells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    // Monday-first offset: Sun (0) -> 6, Mon (1) -> 0, ..., Sat (6) -> 5
    const startOffset = (firstOfMonth.getDay() + 6) % 7;

    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, day: null });
    }
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push({ iso: formatIsoDate(viewYear, viewMonth, day), day });
    }
    while (cells.length % 7 !== 0) {
      cells.push({ iso: null, day: null });
    }
    return cells;
  }, [viewYear, viewMonth]);

  const yearOptions = useMemo(() => {
    const base = new Date().getFullYear();
    const minY = Math.min(base - 1, viewYear - 1);
    const maxY = Math.max(base + 4, viewYear + 2);
    const list: number[] = [];
    for (let y = minY; y <= maxY; y++) list.push(y);
    return list;
  }, [viewYear]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso: string) => {
    if (!draftStart || (draftStart && draftEnd)) {
      setDraftStart(iso);
      setDraftEnd('');
      setHoverDate('');
      return;
    }
    if (iso === draftStart) {
      setDraftEnd('');
      return;
    }
    if (iso < draftStart) {
      setDraftEnd(draftStart);
      setDraftStart(iso);
    } else {
      setDraftEnd(iso);
    }
    setHoverDate('');
  };

  const handleConfirmAdd = () => {
    if (!draftStart) return;
    const count = getDateRangeDayCount(draftStart, draftEnd || undefined);
    if (count <= 0) return;
    if (count > maxDays) {
      alert(`Khoảng ngày nghỉ lễ tối đa là ${maxDays} ngày mỗi lần chọn.`);
      return;
    }
    const expanded = expandDateRange(draftStart, draftEnd || undefined, maxDays);
    if (expanded.length === 0) return;

    onAddDates(expanded);
    setDraftStart('');
    setDraftEnd('');
    setHoverDate('');
    setIsOpen(false);
  };

  const handleResetDraft = () => {
    setDraftStart('');
    setDraftEnd('');
    setHoverDate('');
  };

  const triggerLabel = useMemo(() => {
    if (!draftStart) return 'Chọn 1 ngày hoặc chạm 2 ngày liên tục...';
    if (draftEnd && draftEnd !== draftStart) {
      return `${draftStart} → ${draftEnd}`;
    }
    return draftStart;
  }, [draftStart, draftEnd]);

  return (
    <div className="space-y-2">
      {/* Unified single input trigger + quick confirm button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
          className={`flex-1 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border text-left transition-all ${
            isOpen
              ? 'border-amber-500 ring-2 ring-amber-200/80'
              : 'border-amber-300 hover:border-amber-400'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Calendar className="w-4 h-4 text-amber-600 shrink-0" />
            <span
              className={`truncate ${
                draftStart
                  ? 'font-mono font-bold text-slate-900 text-xs'
                  : 'text-slate-500 text-xs'
              }`}
            >
              {triggerLabel}
            </span>
            {selectedDayCount > 1 && (
              <span className="shrink-0 text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800">
                {selectedDayCount} ngày
              </span>
            )}
          </span>
          <ChevronDown
            className={`w-4 h-4 text-amber-700 shrink-0 transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
          />
        </button>

        {!isOpen && (
          <button
            type="button"
            onClick={() => {
              if (draftStart) {
                handleConfirmAdd();
              } else {
                setIsOpen(true);
              }
            }}
            className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs whitespace-nowrap transition-colors"
          >
            {selectedDayCount > 1
              ? `+ Tránh ${selectedDayCount} Ngày`
              : draftStart
              ? '+ Tránh Ngày Này'
              : '+ Chọn Ngày Nghỉ'}
          </button>
        )}
      </div>

      {/* Inline Unified Calendar */}
      {isOpen && (
        <div className="rounded-2xl bg-white border border-amber-300 shadow-sm p-3 space-y-2.5">
          {/* Month & Year Navigation */}
          <div className="flex items-center justify-between gap-1.5">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Tháng trước"
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-amber-50 hover:border-amber-300 text-slate-700 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5">
              <select
                aria-label="Chọn tháng"
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="bg-amber-50/70 border border-amber-200 rounded-lg px-2 py-1 text-xs font-bold text-amber-950 focus:outline-none focus:border-amber-500"
              >
                {Array.from({ length: 12 }, (_, idx) => (
                  <option key={idx} value={idx}>
                    Tháng {idx + 1}
                  </option>
                ))}
              </select>
              <select
                aria-label="Chọn năm"
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="bg-amber-50/70 border border-amber-200 rounded-lg px-2 py-1 text-xs font-bold text-amber-950 focus:outline-none focus:border-amber-500"
              >
                {yearOptions.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Tháng sau"
              className="p-1.5 rounded-lg border border-slate-200 hover:bg-amber-50 hover:border-amber-300 text-slate-700 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-y-1 text-center">
            {WEEKDAY_HEADERS.map((label, idx) => (
              <div
                key={label}
                className={`text-[10px] font-bold py-1 ${
                  idx >= 5 ? 'text-amber-700' : 'text-slate-500'
                }`}
              >
                {label}
              </div>
            ))}
          </div>

          {/* Days Grid */}
          <div
            className="grid grid-cols-7 gap-y-1"
            onMouseLeave={() => setHoverDate('')}
          >
            {calendarCells.map((cell, idx) => {
              if (!cell.iso || cell.day === null) {
                return <div key={`empty-${idx}`} className="h-9" />;
              }
              const iso = cell.iso;
              const isStart = Boolean(effectiveRange.start && iso === effectiveRange.start);
              const isEnd = Boolean(effectiveRange.end && iso === effectiveRange.end);
              const isSingle = isStart && isEnd;
              const isInBetween = Boolean(
                effectiveRange.start &&
                  effectiveRange.end &&
                  iso > effectiveRange.start &&
                  iso < effectiveRange.end
              );
              const isAlreadyExcluded = existingSet.has(iso);
              const isToday = iso === todayIso;

              let cellBg = '';
              if (isInBetween) {
                cellBg = effectiveRange.isPreview
                  ? 'bg-amber-100/80 text-amber-900'
                  : 'bg-amber-200/85 text-amber-950 font-semibold';
              } else if (isSingle) {
                cellBg = 'bg-amber-600 text-white font-bold rounded-xl shadow-sm';
              } else if (isStart) {
                cellBg = 'bg-amber-600 text-white font-bold rounded-l-xl shadow-sm';
              } else if (isEnd) {
                cellBg = effectiveRange.isPreview
                  ? 'bg-amber-500 text-white font-bold rounded-r-xl'
                  : 'bg-amber-600 text-white font-bold rounded-r-xl shadow-sm';
              } else if (isAlreadyExcluded) {
                cellBg = 'bg-rose-50 text-rose-700 font-semibold rounded-lg ring-1 ring-inset ring-rose-200 hover:bg-amber-100';
              } else {
                cellBg = 'text-slate-700 hover:bg-amber-50 rounded-lg';
              }

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => handleDayClick(iso)}
                  onMouseEnter={() => {
                    if (draftStart && !draftEnd) setHoverDate(iso);
                  }}
                  title={isAlreadyExcluded ? `${iso} (đã tránh)` : iso}
                  className={`relative h-9 w-full flex flex-col items-center justify-center text-xs transition-colors select-none ${cellBg} ${
                    isToday && !isStart && !isEnd ? 'ring-1 ring-inset ring-sky-400' : ''
                  }`}
                >
                  <span className="leading-none">{cell.day}</span>
                  {isAlreadyExcluded && (
                    <span
                      className={`mt-0.5 w-1.5 h-1.5 rounded-full ${
                        isStart || isEnd ? 'bg-white' : 'bg-rose-500'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Helper & Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100 text-[11px]">
            <span className="text-slate-600">
              {!draftStart ? (
                <>Chạm <strong>ngày bắt đầu</strong>, rồi chạm <strong>ngày kết thúc</strong> để chọn liên tục.</>
              ) : !draftEnd ? (
                <>
                  Đang chọn <strong className="font-mono text-amber-900">{draftStart}</strong> — chạm ngày cuối hoặc lưu 1 ngày.
                </>
              ) : (
                <>
                  Khoảng chọn:{' '}
                  <strong className="font-mono text-amber-900">
                    {draftStart} → {draftEnd}
                  </strong>{' '}
                  ({selectedDayCount} ngày)
                </>
              )}
            </span>
            {existingDates.length > 0 && (
              <span className="inline-flex items-center gap-1 text-[10px] text-rose-600 font-medium">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500 inline-block" />
                Đã tránh
              </span>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2">
              {draftStart && (
                <button
                  type="button"
                  onClick={handleResetDraft}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold text-[11px]"
                >
                  <RotateCcw className="w-3 h-3" />
                  Chọn lại
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-2.5 py-1.5 rounded-lg text-slate-500 hover:bg-slate-100 font-semibold text-[11px]"
              >
                Đóng
              </button>
            </div>

            <button
              type="button"
              onClick={handleConfirmAdd}
              disabled={!draftStart}
              className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-45 disabled:cursor-not-allowed text-white font-bold text-xs transition-colors"
            >
              {selectedDayCount > 1
                ? `+ Tránh ${selectedDayCount} Ngày Liên Tiếp`
                : '+ Tránh Ngày Này'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
