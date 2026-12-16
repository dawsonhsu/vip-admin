import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import { pagcorSiteLabels, type PagcorSite } from '@/components/PagcorSiteContext';

dayjs.extend(utc);
export const centerPath = '/pagcor-admin/export-center';
export const currentAccount = 'darren@filbetph.com';
export const PER_USER_LIMIT = 3;
export const reportNames = ['Pagcor税收报表', '门店税收报表'] as const;
export const exportNames = ['会员列表', '操作查询', '存款记录', '提款记录', ...reportNames, '交易记录', '全平台投注记录'] as const;
export const statuses = ['排队中', '导出中', '已完成', '导出失败', '已取消', '已过期', '无数据'] as const;
export type ExportName = typeof exportNames[number];
export type Status = typeof statuses[number];
export type Role = 'self' | 'view' | 'download';
export const day = 86400000;
export const timeText = (ts?: number, format = 'YYYY-MM-DD HH:mm') => ts ? dayjs(ts).utcOffset(480).format(format) : '-';
export const limits: Partial<Record<ExportName, number>> = {
  '交易记录': 7, '存款记录': 31, '提款记录': 31, '全平台投注记录': 31,
};

export interface DownloadRecord {
  account: string;
  time: number;
  ip: string;
  result: '成功' | '权限不足' | '文件已过期';
}

export interface ExportTask {
  id: string;
  site: PagcorSite;
  name: ExportName;
  account: string;
  payload: string;
  status: Status;
  created: number;
  started?: number;
  ended?: number;
  reason?: string;
  rows: number;
  size: number;
  logs: DownloadRecord[];
  csv?: string;
  // 仅模拟执行时使用，实际开始／结束时间在状态变化时写入。
  finishAt?: number;
  sample?: boolean;
}

export const hasFile = (task: ExportTask) => task.status === '已完成' || task.status === '已过期';
export const expires = (task: ExportTask) => hasFile(task) && task.ended ? task.ended + 7 * day : undefined;
export const isBusy = (task: ExportTask) => task.status === '排队中' || task.status === '导出中';
export const queuedTasks = (tasks: ExportTask[]) => tasks
  .filter(task => task.status === '排队中')
  .sort((a, b) => a.created - b.created || a.id.localeCompare(b.id, 'en', { numeric: true }));
export const fileType = (task: ExportTask) => task.rows > 1000000 ? 'ZIP' : 'CSV';
export const fileName = (task: ExportTask) =>
  [pagcorSiteLabels[task.site], task.name, timeText(task.created, 'YYYYMMDD_HHmm'), task.id].join('_') + '.' + fileType(task).toLowerCase();

export function fileSize(task: ExportTask) {
  if (!hasFile(task)) return '-';
  const unit = task.size >= 1024 ** 3 ? 3 : task.size >= 1024 ** 2 ? 2 : 1;
  return (task.size / 1024 ** unit).toFixed(2) + ' ' + ['B', 'KB', 'MB', 'GB'][unit];
}

export function makePayload(filters: object) {
  const data: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(filters).sort(([a], [b]) => a.localeCompare(b))) {
    if (value == null || value === '' || (Array.isArray(value) && !value.length)) continue;
    if (key === 'dateRange') {
      if (value[0]) data.start_time = value[0].format('YYYY-MM-DD HH:mm');
      if (value[1]) data.end_time = value[1].format('YYYY-MM-DD HH:mm');
    } else data[key] = typeof value === 'string' ? value.trim() : value;
  }
  return JSON.stringify(data, null, 2);
}

export function sampleTasks(now: number): ExportTask[] {
  const samples: ExportTask[] = [];
  const minute = 60000;
  for (const site of ['filbet', 'filplay', 'all'] as const) {
    const add = (name: ExportName, status: Status, age: number, rows: number, account = currentAccount) => {
      const created = now - age * minute;
      const busy = status === '排队中' || status === '导出中';
      const ended = busy ? undefined : created + 2 * minute;
      const id = 'EXP' + (200000 - samples.length);
      const task: ExportTask = {
        id, name, site, created, rows, status, account, sample: true,
        size: rows * (rows > 1000000 ? 36 : 160),
        payload: JSON.stringify({
          start_time: timeText(created - day), end_time: timeText(created),
          ...(name === '全平台投注记录' ? { timeType: 'settle' } : {}),
          ...(status === '无数据' && site !== 'all' ? { uid: '9999999999' } : {}),
        }, null, 2),
        started: status === '排队中' || status === '已取消' ? undefined : created + minute,
        ended, logs: [],
        reason: status === '导出失败' ? '分批查询中断，实际导出笔数与预期不一致。' : undefined,
      };
      if (hasFile(task) && ended) {
        task.logs.push({ account, time: ended + minute, ip: '192.0.2.16', result: '成功' });
      }
      samples.push(task);
    };
    const [tax, shop] = reportNames;
    const combined = site === 'all';
    if (site === 'filbet') {
      add('会员列表', '排队中', 1, 128);
      add('存款记录', '导出中', 5, 450);
    } else if (site === 'filplay') {
      add('提款记录', '排队中', 2, 265, 'compliance02');
    } else {
      add(tax, '排队中', 3, 57, 'auditor01');
    }
    add(combined ? tax : '全平台投注记录', '已完成', 12, combined ? 57 : 1256800);
    add(shop, '已完成', 19, 21, 'auditor01');
    add(combined ? shop : '提款记录', '导出失败', 26, 318);
    add(tax, '已完成', 38, 63);
    add(combined ? tax : '交易记录', '已取消', 55, 142);
    add(combined ? shop : '会员列表', '无数据', 90, 0);
    add(shop, '已完成', 185, 21);
    if (!combined) {
      add('操作查询', '已完成', 340, 564);
      add('交易记录', '已完成', 480, 2064, 'compliance02');
    }
    add(combined ? tax : '操作查询', '已过期', 8 * 1440, 320);
  }
  return samples;
}
