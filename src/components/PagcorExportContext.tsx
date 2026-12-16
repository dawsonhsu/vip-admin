'use client';

import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Button, message, notification } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import { usePagcorSite, pagcorSiteLabels } from './PagcorSiteContext';
import { downloadCsv, toCsvCell } from '@/lib/pagcorReportUtils';
import {
  centerPath, currentAccount, day, expires, fileName, fileType, isBusy, limits,
  makePayload, PER_USER_LIMIT, queuedTasks, sampleTasks, type ExportName, type ExportTask, type Role,
} from '@/data/pagcorExportData';

type Request = Pick<ExportTask, 'name' | 'payload' | 'rows' | 'csv' | 'size'>;
interface ExportContextValue {
  tasks: ExportTask[];
  queuePositions: ReadonlyMap<string, number>;
  role: Role;
  setRole: (role: Role) => void;
  submit: (buildRequest: () => Request | undefined) => void;
  cancel: (id: string) => void;
  retry: (id: string) => void;
  download: (id: string) => void;
  refresh: () => void;
}
const ExportContext = createContext<ExportContextValue | null>(null);
const storageKey = 'pagcor-export-demo-v3';

export function useExports() {
  const value = useContext(ExportContext);
  if (!value) throw new Error('Missing PagcorExportProvider');
  return value;
}

// Demo retains the existing pages' CSV columns and the last applied filter values.
export function useExportAction<T>(
  name: ExportName, filters: object, rows: T[],
  columns: Array<[string, (row: T, index: number) => string]>,
  queryLastWeek?: () => void,
) {
  const { submit } = useExports();
  const [api, holder] = message.useMessage();
  const run = () => submit(() => {
    const limit = limits[name];
    const range = 'dateRange' in filters ? filters.dateRange : null;
    if (limit && (!Array.isArray(range) || !range[0] || !range[1] ||
      range[1].valueOf() < range[0].valueOf() || range[1].valueOf() - range[0].valueOf() > limit * day)) {
      api.warning({
        content: <>请选择不超过{limit}天的有效时间范围后查询。
          {queryLastWeek && <Button type="link" size="small" data-e2e-id="transaction-records-query-week"
            onClick={() => { api.destroy(); queryLastWeek(); }}>查询最近7天</Button>}
        </>,
        duration: 6,
      });
      return;
    }
    const csv = [
      columns.map(([label]) => toCsvCell(label)).join(','),
      ...rows.map((row, i) => columns.map(([, get]) => toCsvCell(get(row, i))).join(',')),
    ].join('\r\n');
    return { name, payload: makePayload(filters), rows: rows.length, csv, size: new Blob([csv]).size + 3 };
  });
  return { run, holder };
}

export function PagcorExportProvider({ children }: { children: React.ReactNode }) {
  const { site, setSite } = usePagcorSite();
  const router = useRouter();
  const path = usePathname();
  const [toast, toastHolder] = message.useMessage();
  const [notice, noticeHolder] = notification.useNotification({ maxCount: 3 });
  const [role, setRole] = useState<Role>('self');
  const [tasks, setTasks] = useState<ExportTask[]>([]);
  const queuePositions = useMemo(() => new Map(
    queuedTasks(tasks).map((task, i) => [task.id, i + 1]),
  ), [tasks]);
  const latest = useRef<ExportTask[]>([]);

  function save(next: ExportTask[]) {
    latest.current = next;
    setTasks(next);
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* In-memory demo still works. */ }
  }
  useEffect(() => {
    let saved: ExportTask[] | undefined;
    try { saved = JSON.parse(sessionStorage.getItem(storageKey) || 'null'); } catch { /* Start with examples. */ }
    save(Array.isArray(saved) ? saved : sampleTasks(Date.now()));
  }, []);

  const go = (task: ExportTask) => (
    <Button size="small" type="link" data-e2e-id={'export-center-go-' + task.id} onClick={() => {
      toast.destroy();
      notice.destroy(task.id);
      setSite(task.site);
      router.push(centerPath);
    }}>前往导出中心</Button>
  );

  function refresh(startDemo = path === centerPath) {
    const now = Date.now();
    let changed = false;
    const next = latest.current.map((task): ExportTask => {
      // Start the sample clock on first viewing the center or submitting an export.
      if (startDemo && task.status === '导出中' && !task.finishAt) {
        changed = true;
        return { ...task, finishAt: now + 45000 };
      }
      if (task.status === '导出中' && task.finishAt && now >= task.finishAt) {
        changed = true;
        const result: ExportTask = {
          ...task, ended: task.finishAt,
          status: task.rows ? '已完成' : '无数据',
        };
        if (!task.sample && task.finishAt + 7 * day > now) {
          notice[task.rows ? 'success' : 'info']({
            key: task.id,
            message: task.name + (task.rows ? '导出已完成。' : '查无符合条件的数据。'),
            description: pagcorSiteLabels[task.site] + ' · ' + task.id,
            btn: go(task), duration: 7,
          });
        }
        task = result;
      }
      if (task.status === '已完成' && now >= expires(task)!) {
        changed = true;
        return { ...task, status: '已过期', csv: undefined };
      }
      return task;
    });
    // One execution slot shared by all sites and accounts, in the displayed queue order.
    if (!next.some(task => task.status === '导出中')) {
      const first = queuedTasks(next)[0];
      if (first && now >= first.created + 3000) {
        changed = true;
        next[next.indexOf(first)] = { ...first, status: '导出中', started: now, finishAt: now + 5000 };
      }
    }
    if (changed) save(next);
  }
  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 1000);
    return () => window.clearInterval(timer);
  }, [site, path, notice, toast]);

  function submit(buildRequest: () => Request | undefined) {
    refresh(true);
    const active = latest.current.filter(t => t.account === currentAccount && isBusy(t));
    if (active.length >= PER_USER_LIMIT) {
      toast.warning(`您已有 ${PER_USER_LIMIT} 笔导出任务处理中，请待完成后再申请。`);
      return;
    }
    const request = buildRequest();
    if (!request) return;
    if (active.some(t => t.site === site && t.name === request.name && t.payload === request.payload)) {
      toast.warning('已有相同条件的导出任务正在处理中。');
      return;
    }
    const created = Date.now();
    const id = 'EXP' + (Number(latest.current[0].id.slice(3)) + 1);
    const task: ExportTask = {
      ...request, id, account: currentAccount, site, created, status: '排队中', logs: [],
    };
    save([task, ...latest.current]);
    toast.success({ content: <>导出任务已建立，可至导出中心查看。{go(task)}</>, duration: 6 });
  }

  function find(id: string) {
    refresh();
    return latest.current.find(t => t.id === id && t.site === site && (t.account === currentAccount || role !== 'self'));
  }
  function cancel(id: string) {
    const task = find(id);
    if (!task || task.account !== currentAccount) return;
    if (task.status !== '排队中') {
      toast.warning('任务已不在排队中，无法取消。');
      return;
    }
    save(latest.current.map(t => t.id === id ? { ...t, status: '已取消', ended: Date.now() } : t));
    toast.success('导出任务已取消。');
  }
  function retry(id: string) {
    const task = find(id);
    if (!task || task.account !== currentAccount || isBusy(task) || task.status === '已完成') return;
    const { name, payload, rows, size, csv } = task;
    submit(() => ({ name, payload, rows, size, csv }));
  }
  function download(id: string) {
    const task = find(id);
    if (!task || !['已完成', '已过期'].includes(task.status)) return;
    const allowed = task.account === currentAccount || role === 'download';
    const result = task.status === '已过期' ? '文件已过期' : allowed ? '成功' : '权限不足';
    if (result === '成功') {
      const sample = '任务编号,导出功能,申请账号,数据笔数\r\n' + [id, task.name, task.account, task.rows].join(',');
      downloadCsv(fileName(task).replace(/\.zip$/, '.csv'), task.csv ?? sample);
      if (fileType(task) === 'ZIP') toast.info('Demo：多文件 ZIP 以单个 CSV 样例代替。');
    } else {
      toast.error(allowed ? '文件已过期，请重新导出。' : '您目前无权下载此文件。');
    }
    save(latest.current.map(t => t.id !== id ? t : {
      ...t, logs: [{ account: currentAccount, time: Date.now(), ip: '192.0.2.16', result }, ...t.logs],
    }));
  }

  return (
    <ExportContext.Provider value={{ tasks, queuePositions, role, setRole, submit, cancel, retry, download, refresh }}>
      {toastHolder}{noticeHolder}{children}
    </ExportContext.Provider>
  );
}
