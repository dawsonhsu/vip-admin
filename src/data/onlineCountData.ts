export interface OnlineCountRecord {
  time: string;
  count: number | null;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const GMT8_MS = 8 * HOUR_MS;
const INTERVAL_MS = 10 * 60 * 1000;

// 固定以 GMT+8 的日曆日期查詢，不受瀏覽器時區或夏令時間影響。
export function getOnlineCountDate(now = Date.now()) {
  return new Date(now + GMT8_MS).toISOString().slice(0, 10);
}

export function getOnlineCountSlot(now = Date.now()) {
  return Math.floor(now / INTERVAL_MS) * INTERVAL_MS;
}

function countAt(time: number) {
  const hour = ((time + GMT8_MS) % DAY_MS) / HOUR_MS;
  const slot = time / INTERVAL_MS;
  const daily = 1150 + 550 * Math.cos((hour - 17) * Math.PI / 12)
    + 260 * Math.cos((hour - 21) * Math.PI / 6);
  return Math.round(daily + 55 * Math.sin(slot * 0.19) + 18 * Math.sin(slot * 1.7));
}

export function getOnlineCountHistory(startDate: string, endDate: string, now = Date.now()): OnlineCountRecord[] {
  const midnight = (date: string) => Date.parse(`${date}T00:00:00+08:00`);
  const firstDay = midnight(getOnlineCountDate(now)) - 13 * DAY_MS;
  const start = Math.max(midnight(startDate), firstDay);
  const end = Math.min(midnight(endDate) + DAY_MS - INTERVAL_MS, getOnlineCountSlot(now));
  const records: OnlineCountRecord[] = [];
  for (let t = start; t <= end; t += INTERVAL_MS) {
    const time = new Date(t + GMT8_MS).toISOString().slice(0, 19).replace('T', ' ');
    records.push({ time, count: time.endsWith('03:20:00') ? null : countAt(t) });
  }
  return records;
}

export function getCurrentOnlineCount(now = Date.now()) {
  const slot = getOnlineCountSlot(now);
  const tick = Math.floor((now - slot) / 10000);
  return countAt(slot) + Math.round(9 * Math.sin(tick * 0.7));
}
