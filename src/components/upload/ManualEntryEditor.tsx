import { useState, useCallback, useMemo, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { ManualRow } from '../../types';
import { computeBalances, sortChronologically } from '../../utils/csvExporter';
import { fmtUah } from '../../utils/friendJars';
import { generateId } from '../../utils/id';
import { ArrowLeftIcon, ArrowRightIcon, PlusIcon, WarningIcon, XIcon } from '../../icons';
import { ScrollX } from '../ScrollX';

const ROWS_PER_PAGE = 10;

type Column = 'date' | 'time' | 'name' | 'amount' | 'balance' | 'comment';
// the required ones first: on a phone only the first two or three columns are in sight
const ALL_COLUMNS: Column[] = ['date', 'amount', 'name', 'comment', 'time', 'balance'];
// the day and the amount fit a phone's width side by side
const DAY_COLUMNS: Column[] = ['date', 'amount', 'name', 'comment'];

interface ManualEntryEditorProps {
  onProceed: (rows: ManualRow[]) => void;
  onCancel?: () => void;
  initialRows?: ManualRow[];
  isLoading?: boolean;
  /** only the day, the amount, a name and a comment: no time or balance */
  byDay?: boolean;
  /** what the jar holds, UAH: shows how much of it the rows cover, and can add a row for the rest */
  target?: number;
  /** a table with no rows can be submitted */
  allowEmpty?: boolean;
  subtitle?: string;
  proceedLabel?: string;
}

interface RowErrors {
  date?: string;
  amount?: string;
}

function createRow(): ManualRow {
  return {
    id: generateId(),
    date: '',
    time: '',
    name: '',
    amount: '',
    comment: '',
    balance: '',
  };
}

// Money fields are plain text inputs (type="number" is too permissive/quirky);
// returns the normalized value, or null when the keystroke should be ignored.
function sanitizeDecimal(raw: string): string | null {
  const value = raw.replace(',', '.').replace(/\s/g, '');
  return /^\d*\.?\d{0,2}$/.test(value) ? value : null;
}

function validateRow(row: ManualRow, t: (key: string) => string): RowErrors {
  const errors: RowErrors = {};
  if (!row.date) errors.date = t('validation.dateRequired');
  const amount = parseFloat(row.amount);
  if (!row.amount || isNaN(amount) || amount <= 0) {
    errors.amount = t('validation.amountRequired');
  }
  return errors;
}

// Computes which page buttons to show: always first/last, ±1 around current, with '...' gaps.
function getPageWindow(current: number, total: number): (number | '...')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const set = new Set([1, total, current - 1, current, current + 1].filter((p) => p >= 1 && p <= total));
  const sorted = Array.from(set).sort((a, b) => a - b);
  const result: (number | '...')[] = [];
  for (let i = 0; i < sorted.length; i++) {
    if (i > 0 && sorted[i] - sorted[i - 1] > 1) result.push('...');
    result.push(sorted[i]);
  }
  return result;
}

export function ManualEntryEditor({ onProceed, onCancel, initialRows, isLoading = false, byDay = false, target, allowEmpty = false, subtitle, proceedLabel }: ManualEntryEditorProps) {
  const { t } = useTranslation('manual');
  const { t: tUpload } = useTranslation('upload');
  const columns = byDay ? DAY_COLUMNS : ALL_COLUMNS;
  const [rows, setRows] = useState<ManualRow[]>(() => initialRows ?? [createRow()]);
  const [errors, setErrors] = useState<Record<string, RowErrors>>({});
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  // Row whose balance input is currently focused — while focused, an empty
  // value stays blank instead of snapping back to the auto-computed number,
  // so the user can actually clear the field to type an override.
  const [focusedBalanceId, setFocusedBalanceId] = useState<string | null>(null);
  // Tracks the global row index (position in `rows`) the user last navigated to
  const [anchorRowIdx, setAnchorRowIdx] = useState(-1);
  const [jumpInput, setJumpInput] = useState('');

  const totalPages = Math.max(1, Math.ceil(rows.length / ROWS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);

  // Sorted global indices of rows that have validation errors
  const errorIndices = useMemo(() => {
    return rows
      .map((row, idx) => ({ idx, hasError: errors[row.id] && Object.keys(errors[row.id]).length > 0 }))
      .filter((r) => r.hasError)
      .map((r) => r.idx);
  }, [rows, errors]);

  // Position of anchor in errorIndices (-1 if that row was already fixed)
  const anchorPosInErrors = useMemo(
    () => errorIndices.indexOf(anchorRowIdx),
    [errorIndices, anchorRowIdx]
  );

  // First error strictly after the anchor row
  const nextErrorPos = useMemo(
    () => errorIndices.findIndex(idx => idx > anchorRowIdx),
    [errorIndices, anchorRowIdx]
  );

  // Last error strictly before the anchor row
  const prevErrorPos = useMemo(() => {
    for (let i = errorIndices.length - 1; i >= 0; i--) {
      if (errorIndices[i] < anchorRowIdx) return i;
    }
    return -1;
  }, [errorIndices, anchorRowIdx]);

  // Which pages have at least one error row
  const pagesWithErrors = useMemo(() => {
    const set = new Set<number>();
    errorIndices.forEach((idx) => set.add(Math.ceil((idx + 1) / ROWS_PER_PAGE)));
    return set;
  }, [errorIndices]);

  const goToPage = useCallback((page: number) => {
    setCurrentPage(Math.max(1, Math.min(page, totalPages)));
  }, [totalPages]);

  const jumpToError = useCallback((pos: number) => {
    const rowIdx = errorIndices[pos];
    if (rowIdx === undefined) return;
    setAnchorRowIdx(rowIdx);
    setCurrentPage(Math.ceil((rowIdx + 1) / ROWS_PER_PAGE));
  }, [errorIndices]);

  const computedBalances = useMemo(() => computeBalances(rows), [rows]);

  const updateRow = useCallback((id: string, field: keyof ManualRow, value: string) => {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)));
    setErrors((prev) => {
      if (!prev[id]) return prev;
      const updated = { ...prev[id] };
      delete (updated as Record<string, string>)[field];
      if (Object.keys(updated).length === 0) {
        const { [id]: _, ...rest } = prev;
        return rest;
      }
      return { ...prev, [id]: updated };
    });
    setGlobalError(null);
  }, []);

  // An edited balance is a new authoritative baseline — clear the stored
  // balances of all chronologically later rows so they re-derive from it
  // (rows loaded from a CSV carry explicit balances that would otherwise
  // keep their now-stale values).
  const updateBalance = useCallback((id: string, raw: string) => {
    const value = sanitizeDecimal(raw);
    if (value === null) return;
    setRows((prev) => {
      const next = prev.map((r) => (r.id === id ? { ...r, balance: value } : r));
      if (value === '') return next;
      const sorted = sortChronologically(next);
      const pos = sorted.findIndex((r) => r.id === id);
      const laterIds = new Set(sorted.slice(pos + 1).map((r) => r.id));
      return next.map((r) => (laterIds.has(r.id) && r.balance !== '' ? { ...r, balance: '' } : r));
    });
  }, []);

  const addRow = useCallback(() => {
    setRows((prev) => {
      const next = [...prev, createRow()];
      setCurrentPage(Math.ceil(next.length / ROWS_PER_PAGE));
      return next;
    });
  }, []);

  // how much of the jar's amount the rows cover
  const entered = rows.reduce((sum, r) => sum + (parseFloat(r.amount) || 0), 0);
  const rest = target === undefined ? 0 : Math.round((target - entered) * 100) / 100;
  /** One row for what isn't entered yet. Its day is left for the user: the app doesn't know it. */
  const addRest = () => {
    const last = rows[rows.length - 1];
    const amount = String(rest);
    const next = last && !last.date && !last.amount ? rows.map((r) => (r === last ? { ...r, amount } : r)) : [...rows, { ...createRow(), amount }];
    setRows(next);
    setCurrentPage(Math.ceil(next.length / ROWS_PER_PAGE));
  };

  const removeRow = useCallback((id: string) => {
    setRows((prev) => {
      const next = prev.filter((r) => r.id !== id);
      const newTotal = Math.max(1, Math.ceil(next.length / ROWS_PER_PAGE));
      setCurrentPage((p) => Math.min(p, newTotal));
      return next;
    });
    setErrors((prev) => {
      const { [id]: _, ...rest } = prev;
      return rest;
    });
  }, []);

  const validate = (): boolean => {
    if (rows.length === 0) {
      if (allowEmpty) return true;
      setGlobalError(t('validation.noRows'));
      return false;
    }
    const newErrors: Record<string, RowErrors> = {};
    let hasErrors = false;
    for (const row of rows) {
      const rowErrors = validateRow(row, t);
      if (Object.keys(rowErrors).length > 0) {
        newErrors[row.id] = rowErrors;
        hasErrors = true;
      }
    }
    setErrors(newErrors);
    if (hasErrors) {
      setGlobalError(t('validation.hasErrors'));
      // Jump to first error and activate error navigation
      const firstErrIdx = rows.findIndex((r) => newErrors[r.id]);
      if (firstErrIdx >= 0) {
        setAnchorRowIdx(firstErrIdx);
        setCurrentPage(Math.ceil((firstErrIdx + 1) / ROWS_PER_PAGE));
      }
      return false;
    }
    setGlobalError(null);
    setAnchorRowIdx(-1);
    return true;
  };

  const handleProceed = () => { if (validate()) onProceed(rows); };

  const handleJumpCommit = () => {
    const p = parseInt(jumpInput, 10);
    if (!isNaN(p)) goToPage(p);
    setJumpInput('');
  };

  const pageWindow = getPageWindow(safePage, totalPages);

  return (
    <div className="max-w-6xl mx-auto">
      <p className="text-gray-500 text-sm mb-6 text-center">
        {subtitle ?? (onCancel ? t('editSubtitle') : t('subtitle'))}
      </p>

      {target !== undefined && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
          <div aria-live="polite">
            <p>{tUpload('donations.total', { target: fmtUah(target), entered: fmtUah(entered) })}</p>
            <p className="font-semibold">
              {rest === 0 ? tUpload('donations.match') : rest > 0 ? tUpload('donations.left', { amount: fmtUah(rest) }) : tUpload('donations.over', { amount: fmtUah(-rest) })}
            </p>
          </div>
          {rest > 0 && entered > 0 && (
            <button onClick={addRest} className="rounded-lg border border-indigo-300 bg-white px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 transition-colors">
              {tUpload('donations.addRest')}
            </button>
          )}
        </div>
      )}

      {/* Error navigation bar */}
      {errorIndices.length > 0 && (
        <div className="mb-4 flex items-center justify-between gap-3 px-4 py-2.5 bg-red-50 border border-red-200 rounded-xl">
          <span className="flex items-center gap-1.5 text-sm font-medium text-red-700">
            <WarningIcon className="w-4 h-4" />
            {t('pagination.rowsWithErrors', { count: errorIndices.length })}
          </span>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => jumpToError(prevErrorPos)}
              disabled={prevErrorPos < 0}
              className="p-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title={t('pagination.prevError')}
            >
              <ArrowLeftIcon className="w-3.5 h-3.5" />
            </button>
            {anchorPosInErrors >= 0 ? (
              <button
                onClick={() => jumpToError(anchorPosInErrors)}
                className="text-xs text-red-600 tabular-nums whitespace-nowrap underline underline-offset-2 hover:text-red-800 transition-colors"
              >
                {t('pagination.row')} {errorIndices[anchorPosInErrors] + 1} · {anchorPosInErrors + 1} {t('pagination.errorOf')} {errorIndices.length}
              </button>
            ) : nextErrorPos >= 0 ? (
              <button
                onClick={() => jumpToError(nextErrorPos)}
                className="text-xs text-red-600 tabular-nums whitespace-nowrap underline underline-offset-2 hover:text-red-800 transition-colors"
              >
                → {t('pagination.row')} {errorIndices[nextErrorPos] + 1}
              </button>
            ) : (
              <button
                onClick={() => jumpToError(prevErrorPos)}
                className="text-xs text-red-600 tabular-nums whitespace-nowrap underline underline-offset-2 hover:text-red-800 transition-colors"
              >
                ← {t('pagination.row')} {errorIndices[prevErrorPos] + 1}
              </button>
            )}
            <button
              onClick={() => jumpToError(nextErrorPos)}
              disabled={nextErrorPos < 0}
              className="p-1.5 rounded-lg border border-red-300 text-red-700 hover:bg-red-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title={t('pagination.nextError')}
            >
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Scrollable table */}
      <ScrollX className="rounded-xl border border-gray-200 shadow-sm bg-white">
        <table className="min-w-full">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              {columns.map((col) => (
                <th
                  key={col}
                  className="px-3 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider whitespace-nowrap"
                >
                  {t(`columns.${col}`)}
                </th>
              ))}
              <th className="px-3 py-3 w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="py-16 text-center text-gray-400">
                  <p className="font-medium text-sm">{t('empty.title')}</p>
                  <p className="text-xs mt-1">{t('empty.description')}</p>
                </td>
              </tr>
            )}
            {rows.slice((safePage - 1) * ROWS_PER_PAGE, safePage * ROWS_PER_PAGE).map((row) => {
              const rowErrors = errors[row.id] || {};
              const hasRowError = Object.keys(rowErrors).length > 0;
              const cells: Record<Column, ReactNode> = {
                date: (
                  <td key="date" className="px-3 py-2 align-top">
                    <input
                      type="date"
                      value={row.date}
                      onChange={(e) => updateRow(row.id, 'date', e.target.value)}
                      className={`w-36 px-2 py-1.5 text-base sm:text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors ${
                        rowErrors.date ? 'border-red-400 bg-red-50' : 'border-gray-300'
                      }`}
                    />
                    {rowErrors.date && <p className="text-xs text-red-500 mt-0.5">{rowErrors.date}</p>}
                  </td>
                ),
                time: (
                  <td key="time" className="px-3 py-2 align-top">
                    <input
                      type="time"
                      value={row.time}
                      onChange={(e) => updateRow(row.id, 'time', e.target.value)}
                      className="w-28 px-2 py-1.5 text-base sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
                    />
                  </td>
                ),
                name: (
                  <td key="name" className="px-3 py-2 align-top">
                    <input
                      type="text"
                      value={row.name}
                      onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                      placeholder={t('placeholders.name')}
                      className="w-44 px-2 py-1.5 text-base sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
                    />
                  </td>
                ),
                amount: (
                  <td key="amount" className="px-3 py-2 align-top">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.amount}
                      onChange={(e) => {
                        const value = sanitizeDecimal(e.target.value);
                        if (value !== null) updateRow(row.id, 'amount', value);
                      }}
                      placeholder={t('placeholders.amount')}
                      className={`w-28 px-2 py-1.5 text-base sm:text-sm border rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors ${
                        rowErrors.amount ? 'border-red-400 bg-red-50' : 'border-gray-300'
                      }`}
                    />
                    {rowErrors.amount && <p className="text-xs text-red-500 mt-0.5">{rowErrors.amount}</p>}
                  </td>
                ),
                // auto-computed, the user may override it
                balance: (
                  <td key="balance" className="px-3 py-2 align-top">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={
                        row.balance !== ''
                          ? row.balance
                          : focusedBalanceId === row.id
                            ? ''
                            : (computedBalances.get(row.id) ?? '')
                      }
                      onChange={(e) => updateBalance(row.id, e.target.value)}
                      onFocus={() => setFocusedBalanceId(row.id)}
                      onBlur={() => setFocusedBalanceId((current) => (current === row.id ? null : current))}
                      className={`w-28 px-2 py-1.5 text-base sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors ${
                        row.balance === '' ? 'text-gray-400' : 'text-gray-900'
                      }`}
                    />
                  </td>
                ),
                comment: (
                  <td key="comment" className="px-3 py-2 align-top">
                    <input
                      type="text"
                      value={row.comment}
                      onChange={(e) => updateRow(row.id, 'comment', e.target.value)}
                      placeholder={t('placeholders.comment')}
                      className="w-44 px-2 py-1.5 text-base sm:text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
                    />
                  </td>
                ),
              };
              return (
                <tr key={row.id} className={`transition-colors ${hasRowError ? 'bg-red-50/40' : 'hover:bg-gray-50'}`}>
                  {columns.map((col) => cells[col])}
                  {/* Delete */}
                  <td className="px-3 py-2 align-top">
                    <button
                      onClick={() => removeRow(row.id)}
                      title={t('removeRow')}
                      className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <XIcon className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </ScrollX>

      {/* Add row + Pagination */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={addRow}
          className="flex items-center gap-1.5 text-indigo-600 hover:text-indigo-800 font-medium text-sm transition-colors"
        >
          <PlusIcon className="w-4 h-4" />
          {t('addRow')}
        </button>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {/* Prev */}
            <button
              onClick={() => goToPage(safePage - 1)}
              disabled={safePage === 1}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowLeftIcon className="w-4 h-4" />
            </button>

            {/* Page window */}
            {pageWindow.map((item, i) =>
              item === '...' ? (
                <span key={`ellipsis-${i}`} className="px-1 text-gray-400 text-sm select-none">…</span>
              ) : (
                <button
                  key={item}
                  onClick={() => goToPage(item)}
                  className={`relative min-w-[2rem] h-8 px-2 rounded-lg text-sm font-medium transition-colors ${
                    item === safePage
                      ? 'bg-indigo-600 text-white'
                      : 'border border-gray-200 text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  {item}
                  {pagesWithErrors.has(item) && (
                    <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-red-500 ring-1 ring-white" />
                  )}
                </button>
              )
            )}

            {/* Next */}
            <button
              onClick={() => goToPage(safePage + 1)}
              disabled={safePage === totalPages}
              className="p-1.5 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowRightIcon className="w-4 h-4" />
            </button>

            {/* Go-to-page */}
            <div className="flex items-center gap-1.5 ml-1 border-l border-gray-200 pl-2.5">
              <span className="text-xs text-gray-400 whitespace-nowrap">{t('pagination.goto')}</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                value={jumpInput}
                onChange={(e) => setJumpInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') handleJumpCommit(); }}
                className="w-24 px-1.5 py-1 text-base sm:text-sm text-center border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors"
                placeholder={String(safePage)}
              />
              <button
                onClick={handleJumpCommit}
                className="px-2 py-1 text-xs font-medium rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Global validation error */}
      {globalError && errorIndices.length === 0 && (
        <div className="mt-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-sm text-red-700">{globalError}</p>
        </div>
      )}

      {/* Action buttons */}
      <div className="mt-6 flex flex-row justify-end gap-3">
        {onCancel && (
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="flex items-center gap-1.5 px-6 py-3 border border-gray-300 text-gray-600 rounded-xl font-medium hover:bg-gray-50 transition-colors text-sm disabled:opacity-50"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            {t('backToPreview')}
          </button>
        )}
        <button
          onClick={handleProceed}
          disabled={isLoading}
          className="px-6 py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 transition-colors text-sm disabled:opacity-50"
        >
          {proceedLabel ?? t('proceed')}
        </button>
      </div>
    </div>
  );
}
