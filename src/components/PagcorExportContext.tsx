'use client';

import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { Button, message, notification } from 'antd';
import { usePathname, useRouter } from 'next/navigation';
import { usePagcorSite, pagcorSiteLabels } from './PagcorSiteContext';
import { downloadCsv, toCsvCell } from '@/lib/pagcorReportUtils';
import {
  centerPath, currentAccount, day, expires, fileName, fileType, isBusy, limits,
  makePayload, sampleTasks, type ExportName, type ExportTask, type Role,
} from '@/data/pagcorExportData';

type Request = Pick<ExportTask, 'name' | 'payload' | 'rows' | 'csv' | 'size'>;
interface ExportContextValue {
  tasks: ExportTask[];
  role: Role;
  setRole: (role: Role) => void;
  submit: (request: Request) => void;
  cancel: (id: string) => void;
  retry: (id: string) => void;
  download: (id: string) => void;
  refresh: () => void;
}
const ExportContext = createContext<ExportContextValue | null>(null);
const storageKey = 'pagcor-export-demo-v2';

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
  const run = () => {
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
    submit({ name, payload: makePayload(filters), rows: rows.length, csv, size: new Blob([csv]).size + 3 });
  };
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

  // Only start the illustrative timers when that site's examples are first viewed.
  useEffect(() => {
    if (path !== centerPath) return;
    const now = Date.now();
    const next = latest.current.map(t => {
      if (t.site !== site || !t.sample || !isBusy(t) || t.finishAt) return t;
      return t.status === '排队中'
        ? { ...t, runAt: now + 45000, finishAt: now + 60000 }
        : { ...t, finishAt: now + 45000 };
    });
    save(next);
  }, [site, path]);

  function refresh() {
    const now = Date.now();
    let changed = false;
    const next = latest.current.map((task): ExportTask => {
      if (isBusy(task) && task.finishAt && now >= task.finishAt) {
        changed = true;
        const result: ExportTask = {
          ...task, started: task.started ?? task.runAt, ended: task.finishAt,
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
      if (task.status === '排队中' && task.runAt && now >= task.runAt) {
        changed = true;
        return { ...task, status: '导出中', started: task.runAt };
      }
      if (task.status === '已完成' && now >= expires(task)!) {
        changed = true;
        return { ...task, status: '已过期', csv: undefined };
      }
      return task;
    });
    if (changed) save(next);
  }
  useEffect(() => {
    refresh();
    const timer = window.setInterval(refresh, 1000);
    return () => window.clearInterval(timer);
  }, [site, path, notice, toast]);

  function submit(request: Request) {
    refresh();
    const own = (t: ExportTask) => t.account === currentAccount && site === t.site;
    if (latest.current.some(t => own(t) && isBusy(t) && t.name === request.name && t.payload === request.payload)) {
      toast.warning('已有相同条件的导出任务正在处理中。');
      return;
    }
    const created = Date.now();
    const id = 'EXP' + (Number(latest.current[0].id.slice(3)) + 1);
    const task: ExportTask = {
      ...request, id, account: currentAccount, site, created, status: '排队中', logs: [],
      runAt: created + 3000, finishAt: created + 8000,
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
    submit({ name, payload, rows, size, csv });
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
    <ExportContext.Provider value={{ tasks, role, setRole, submit, cancel, retry, download, refresh }}>
      {toastHolder}{noticeHolder}{children}
    </ExportContext.Provider>
  );
}
