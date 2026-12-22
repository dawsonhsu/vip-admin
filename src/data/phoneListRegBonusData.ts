import { freeSpinRestrictionCatalog } from './mockData';

export const DATE_TIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';
export const CURRENT_ADMIN = 'darren@filbetph.com';
export const CSV_HEADERS = ['手机号', '派发金额', '流水倍数'];
export const MAX_UPLOAD_ROWS = 200000;
export const FORMAT_ERROR = '文件格式不符，请使用模板';
export const ROW_LIMIT_ERROR = '单次最多上传 200,000 笔';
export const registeredMockPhones = new Set(['9190000001', '9190000002', '9190000003']);

// The same venue catalog used by GameRestrictionCascader, without game leaves.
export const phoneBonusVenueOptions = Array.from(new Map(
  Object.values(freeSpinRestrictionCatalog).flat().map(({ code, name }) => [code, { value: code, label: name }]),
).values());

export type PhoneBonusStatus = '待注册' | '已派发' | '未派发';
export type PhoneBonusSourceRow = { phone: string; amount: string; multiple: string };
export type PhoneBonusFailure = PhoneBonusSourceRow & { reason: string };
export interface PhoneBonusRow {
  phone: string;
  amount: number;
  multiple: number;
  venues: string[];
  status: PhoneBonusStatus;
  uid: string;
  dispatchedAt: string;
  uploadedBy: string;
  uploadedAt: string;
}
export interface PhoneBonusUploadRecord {
  id: string;
  uploadedAt: string;
  uploadedBy: string;
  venues: string[];
  status: '处理中' | '已完成';
  total: number;
  success: number;
  failures: PhoneBonusFailure[];
  successAmount: number;
}

export const formatBonusAmount = (amount: number) => `₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const formatBonusVenues = (venues: string[]) => venues.length
  ? venues.map((code) => phoneBonusVenueOptions.find((option) => option.value === code)?.label ?? code).join('、')
  : '全部场馆';

const historicalBatches = [
  { id: 'history-1', uploadedAt: '2026-12-05 09:30:00', uploadedBy: 'logan@filbetph.com', venues: [] },
  { id: 'history-2', uploadedAt: '2026-12-12 14:20:00', uploadedBy: 'bali@filbetph.com', venues: ['PG', 'JILI', 'PP'] },
  { id: 'history-3', uploadedAt: '2026-12-20 11:15:00', uploadedBy: CURRENT_ADMIN, venues: [] },
];

export const initialPhoneBonusRows: PhoneBonusRow[] = Array.from({ length: 30 }, (_, index) => {
  const batch = historicalBatches[Math.floor(index / 10)];
  const status: PhoneBonusStatus = (['待注册', '已派发', '未派发'] as const)[index % 3];
  return {
    phone: String(9171234567 + index),
    amount: [20, 50, 100, 500, 1000][index % 5],
    multiple: [0, 1, 3, 5, 10, 20][index % 6],
    venues: [...batch.venues],
    status,
    uid: status === '待注册' ? '-' : String(880001 + index),
    dispatchedAt: status === '已派发' ? `${batch.uploadedAt.slice(0, 10)} 16:30:${String(index).padStart(2, '0')}` : '-',
    uploadedAt: batch.uploadedAt,
    uploadedBy: batch.uploadedBy,
  };
});

export const initialPhoneBonusUploads: PhoneBonusUploadRecord[] = historicalBatches.map((batch, index): PhoneBonusUploadRecord => {
  const rows = initialPhoneBonusRows.slice(index * 10, index * 10 + 10);
  const failures: PhoneBonusFailure[] = index === 1 ? [
    { phone: '8171234567', amount: '50', multiple: '5', reason: '手机号格式错误' },
    { phone: '9190000001', amount: '100', multiple: '3', reason: '手机号已注册' },
    { phone: '9171234567', amount: '20', multiple: '0', reason: '手机号重复' },
  ] : [];
  return { ...batch, status: '已完成', total: rows.length + failures.length, success: rows.length,
    failures, successAmount: rows.reduce((sum, row) => sum + row.amount, 0) };
}).reverse();

// Read CSV quotes, escaped quotes, BOM and CRLF; reject malformed structure before acceptance.
// Row-level business validation happens later, when the mock background job completes.
export function parsePhoneBonusCsv(content: string): PhoneBonusSourceRow[] {
  const text = content.replace(/^\uFEFF/, '');
  const records: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  let closedQuote = false;
  const finishRow = () => {
    row.push(cell.trim());
    if (row.length > 1 || row[0] !== '') records.push(row);
    if (records.length > MAX_UPLOAD_ROWS + 1) throw new Error(ROW_LIMIT_ERROR);
    row = [];
    cell = '';
    closedQuote = false;
  };
  for (let index = 0; index < text.length; index++) {
    const character = text[index];
    if (quoted) {
      if (character === '"') {
        if (text[index + 1] === '"') { cell += '"'; index++; }
        else { quoted = false; closedQuote = true; }
      } else cell += character;
    } else if (character === ',') {
      row.push(cell.trim()); cell = ''; closedQuote = false;
    } else if (character === '\n' || character === '\r') {
      finishRow();
      if (character === '\r' && text[index + 1] === '\n') index++;
    } else if (character === '"' && cell === '' && !closedQuote) {
      quoted = true;
    } else {
      if (character === '"' || (closedQuote && character.trim())) throw new Error(FORMAT_ERROR);
      cell += character;
    }
  }
  if (quoted) throw new Error(FORMAT_ERROR);
  finishRow();
  const [header, ...rows] = records;
  if (!header || header.length !== 3 || header.some((value, index) => value !== CSV_HEADERS[index])
    || rows.length === 0 || rows.some((values) => values.length !== 3)) throw new Error(FORMAT_ERROR);
  return rows.map(([phone, amount, multiple]) => ({ phone, amount, multiple }));
}

export function processPhoneBonusRows(
  source: PhoneBonusSourceRow[], existing: PhoneBonusRow[],
  batch: Pick<PhoneBonusUploadRecord, 'uploadedAt' | 'uploadedBy' | 'venues'>,
) {
  const seen = new Set(existing.map((row) => row.phone));
  const successful: PhoneBonusRow[] = [];
  const failures: PhoneBonusFailure[] = [];
  let successCents = 0;
  source.forEach((row) => {
    let reason = '';
    if (!/^9\d{9}$/.test(row.phone)) reason = '手机号格式错误';
    else if (seen.has(row.phone)) reason = '手机号重复';
    else if (registeredMockPhones.has(row.phone)) reason = '手机号已注册';
    else if (!/^\d+(\.\d{1,2})?$/.test(row.amount) || !Number.isFinite(Number(row.amount)) || Number(row.amount) <= 0) reason = '派发金额格式错误';
    else if (!/^\d+$/.test(row.multiple) || Number(row.multiple) > 100) reason = '流水倍数格式错误';
    // Even rejected first occurrences count for duplicates within this file.
    seen.add(row.phone);
    if (reason) failures.push({ ...row, reason });
    else {
      successful.push({ ...batch, phone: row.phone, amount: Number(row.amount), multiple: Number(row.multiple),
        status: '待注册', uid: '-', dispatchedAt: '-' });
      successCents += Math.round(Number(row.amount) * 100);
    }
  });
  return { successful, failures, successAmount: successCents / 100 };
}
