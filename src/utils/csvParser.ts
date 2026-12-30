import Papa from 'papaparse';
import type { RawDonation, Donation, Withdrawal } from '../types';
import { kyivWallClockToUnix, rowTimestamp } from './timestamps';
import { isOwnName } from './ownName';
import { fromTextCell } from './csvCell';

export interface NormalizeResult {
  donations: Donation[];
  withdrawals: Withdrawal[];
  currentBalance: number;
}

/**
 * Parses Ukrainian CSV format from Monobank Jar
 * OR statement file provided by monobank support team
 * Expected columns:
 * - Дата та час операції / Дата та час
 * - Категорія операції / Категорія
 * - Сума
 * - Валюта
 * - Додаткова інформація / Опис
 * - Коментар до платежу / Коментар
 * - Залишок
 * - Валюта залишку
 */
export async function parseCSV(file: File): Promise<RawDonation[]> {
  // The same statement also comes as an Excel file (.xls / .xlsx); loaded only when one is picked
  if (isSpreadsheetFile(file)) {
    const { readSpreadsheetRows } = await import('./xlsParser');
    return rowsToRawDonations(await readSpreadsheetRows(file));
  }
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      encoding: 'UTF-8',
      complete: (results) => {
        try {
          resolve(rowsToRawDonations(results.data as Record<string, string>[]));
        } catch {
          reject(new Error('Помилка при обробці CSV файлу'));
        }
      },
      error: (error) => {
        reject(new Error(`Помилка при читанні CSV: ${error.message}`));
      },
    });
  });
}

/** Header-keyed rows (from a CSV or a spreadsheet) → raw donations. Both layouts of the headers are known. */
export function rowsToRawDonations(rows: Record<string, string>[]): RawDonation[] {
  return rows.map((row) => {
    const date = row['Дата та час операції'] || row['Дата та час'] || '';
    return {
      date,
      // The statement has clock text only; it is Kyiv time. Store the instant so rows
      // can later be matched with API rows and shown in the user's own time.
      ts: kyivWallClockToUnix(date) ?? undefined,
      category: fromTextCell(row['Категорія операції'] || row['Категорія'] || ''),
      amount: row['Сума'] || '0',
      currency: row['Валюта'] || 'UAH',
      additionalInfo: row['Додаткова інформація'] || row['Опис'] || '',
      comment: fromTextCell(row['Коментар до платежу'] || row['Коментар'] || ''),
      balance: row['Залишок'] || '0',
      balanceCurrency: row['Валюта залишку'] || 'UAH',
    };
  });
}

const WITHDRAWAL_CATEGORIES = new Set(['Часткове зняття']);

/**
 * Normalizes raw donation data, separating donations from partial withdrawals.
 * currentBalance is taken from the most-recent row's Залишок (CSV is newest-first).
 */
export function normalizeDonations(rawDonations: RawDonation[]): NormalizeResult {
  const donations: Donation[] = [];
  const withdrawals: Withdrawal[] = [];

  // The CSV is sorted newest-first, so the first row's Залишок is the current balance.
  let currentBalance = 0;
  const firstWithBalance = rawDonations.find((r) => r.balance && r.balance !== '0');
  if (firstWithBalance) {
    currentBalance = parseUkrainianNumber(firstWithBalance.balance);
  }

  for (const raw of rawDonations) {
    try {
      const ts = rowTimestamp(raw);
      if (ts === null) {
        console.warn('Invalid date:', raw.date);
        continue;
      }
      // A true instant: shown and bucketed (days, hours) in the user's local time
      const timestamp = new Date(ts * 1000);

      const amount = parseUkrainianNumber(raw.amount);
      if (isNaN(amount) || amount <= 0) {
        console.warn('Invalid amount:', raw.amount);
        continue;
      }

      if (WITHDRAWAL_CATEGORIES.has(raw.category)) {
        withdrawals.push({
          timestamp,
          amount,
          destination: raw.additionalInfo || undefined,
          balanceAfter: parseUkrainianNumber(raw.balance),
        });
      } else {
        donations.push({
          timestamp,
          amount,
          donor: extractDonorName(raw.additionalInfo),
          category: raw.category,
          comment: raw.comment || undefined,
        });
      }
    } catch (error) {
      console.error('Error normalizing row:', error, raw);
    }
  }

  return { donations, withdrawals, currentBalance };
}

function parseUkrainianNumber(numStr: string): number {
  if (!numStr) return 0;

  // Remove any spaces and replace comma with dot if needed
  const cleaned = numStr.toString().trim().replace(',', '.');
  return parseFloat(cleaned);
}

/**
 * Marks a donation as the jar owner's own top-up from their card, rather than
 * an external donor. The single source of truth for this identity — anything
 * matching it against a hardcoded copy of the string risks silently breaking
 * if this value ever changes.
 */
export const SELF_DONATION = 'Власний внесок';

/**
 * Extracts donor name from additional info field
 * Format examples:
 * - "Від: Назар Гнідь" -> "Назар Гнідь"
 * - "З чорної картки" -> SELF_DONATION (self-donation from owner's card)
 * - "З залізної картки" -> SELF_DONATION (self-donation)
 * - "Від: <the user's own name>" -> SELF_DONATION (ownName.ts)
 * - "🐈" -> "🐈" (anonymous emoji donors)
 */
function extractDonorName(info: string): string | undefined {
  if (!info) return undefined;

  // Check if it's a self-donation from owner's card (Monobank card types)
  // Pattern: "З [card type] картки" (From [card type] card)
  if (/З\s+(чорної|залізної|білої|platinum|iron|black|white)\s+картки/i.test(info)) {
    return SELF_DONATION;
  }

  // Check if it starts with "Від:" (From:)
  if (info.startsWith('Від:')) {
    const name = info.substring(4).trim();
    // the owner topping up from another bank or card: their own, not a donor's (see ownName.ts)
    if (name && isOwnName(name)) return SELF_DONATION;
    return name || undefined;
  }

  // Check if it's an emoji or very short (likely anonymous)
  if (info.length <= 10 && /[\p{Emoji}]/u.test(info)) {
    return info;
  }

  // If it's a technical note (like "Поповнення рахунку"), skip it
  if (info.includes('рахунк') || info.includes('Поповнення')) {
    return undefined;
  }

  return undefined;
}

const SPREADSHEET_EXTENSIONS = ['.xls', '.xlsx'];

/** An Excel statement (.xls / .xlsx), by extension; browsers give these no reliable type. */
export function isSpreadsheetFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return SPREADSHEET_EXTENSIONS.some((ext) => name.endsWith(ext));
}

/**
 * Validates if a file is a statement we can read: CSV or Excel
 */
export function isValidCSVFile(file: File): boolean {
  const validTypes = ['text/csv', 'application/vnd.ms-excel', 'text/plain'];

  const hasValidType = validTypes.includes(file.type);
  const hasValidExtension = file.name.toLowerCase().endsWith('.csv') || isSpreadsheetFile(file);

  return hasValidType || hasValidExtension;
}

/**
 * Formats file size for display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
