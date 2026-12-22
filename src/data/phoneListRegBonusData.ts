export const CURRENT_ADMIN = 'darren@filbetph.com';
export const CSV_HEADERS = ['手机号', '派发金额', '流水倍数'];
export const MAX_UPLOAD_ROWS = 200000;
export const FORMAT_ERROR = '文件格式不符，请使用模板';
export const ROW_LIMIT_ERROR = '单次上传不可超过 200,000 行，请拆批';
export const registeredMockPhones = new Set(['9190000001', '9190000002', '9190000003']);

export type PhoneBonusStatus = '待注册' | '已派发';
export type PhoneBonusSourceRow = { phone: string; amount: string; multiple: string };
export type PhoneBonusFailure = PhoneBonusSourceRow & { reason: string };
export interface PhoneBonusRow {
  phone: string;
  amount: number;
  multiple: number;
  status: PhoneBonusStatus;
  uid: string;
  account: string;
  dispatchedAt: string;
  uploadedBy: string;
  uploadedAt: string;
}
export const formatBonusAmount = (amount: number) => `₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const historicalBatches = [
  { uploadedAt: '2026-12-05 09:30:00', uploadedBy: 'logan@filbetph.com' },
  { uploadedAt: '2026-12-12 14:20:00', uploadedBy: 'bali@filbetph.com' },
  { uploadedAt: '2026-12-20 11:15:00', uploadedBy: CURRENT_ADMIN },
];

export const initialPhoneBonusRows: PhoneBonusRow[] = Array.from({ length: 30 }, (_, index) => {
  const batch = historicalBatches[Math.floor(index / 10)];
  const status: PhoneBonusStatus = index % 3 === 0 ? '待注册' : '已派发';
  return {
    phone: String(9171234567 + index),
    amount: [20, 50, 100, 500, 1000][index % 5],
    multiple: [0, 1, 3, 5, 10, 20][index % 6],
    status,
    uid: status === '待注册' ? '-' : String(880001 + index),
    account: status === '待注册' ? '-' : `member${880001 + index}`,
    dispatchedAt: status === '已派发' ? `${batch.uploadedAt.slice(0, 10)} 16:30:${String(index).padStart(2, '0')}` : '-',
    uploadedAt: batch.uploadedAt,
    uploadedBy: batch.uploadedBy,
  };
});

// Read CSV quotes, escaped quotes, BOM and CRLF; reject malformed structure before acceptance.
// Row-level business validation runs when the grant is submitted.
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
  batch: Pick<PhoneBonusRow, 'uploadedAt' | 'uploadedBy'>,
) {
  const seen = new Set(existing.map((row) => row.phone));
  const successful: PhoneBonusRow[] = [];
  const failures: PhoneBonusFailure[] = [];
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
        status: '待注册', uid: '-', account: '-', dispatchedAt: '-' });
    }
  });
  return { successful, failures };
}
