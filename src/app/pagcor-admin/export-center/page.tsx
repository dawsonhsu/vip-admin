'use client';

import React, { useState } from 'react';
import {
  Button, Card, Checkbox, Col, ConfigProvider, DatePicker, Descriptions, Dropdown, Form, Grid, Input,
  Modal, Popover, Row, Select, Space, Table, Tooltip, Typography, message, theme,
} from 'antd';
import type { ColumnsType } from 'antd/es/table';
import {
  ColumnHeightOutlined, CopyOutlined, HistoryOutlined, InfoCircleOutlined,
  ReloadOutlined, SettingOutlined,
} from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import { useExports } from '@/components/PagcorExportContext';
import { pagcorSiteLabels, usePagcorSite } from '@/components/PagcorSiteContext';
import {
  currentAccount, expires, exportNames, fileName, fileSize, fileType, hasFile, reportNames,
  statuses, timeFormat, timeText, type DownloadRecord, type ExportName, type ExportTask, type Role, type Status,
} from '@/data/pagcorExportData';

const { Title, Text } = Typography;
const csvHint = '使用 Excel 打开 CSV 时，请通过「数据 → 从文本/CSV」导入，并将手机号、订单号等字段设为文本，以保留完整内容。';
const demoHint = '当前账号：' + currentAccount + '。任务仅保存在当前标签页。预置任务下载样例 CSV，多文件 ZIP 以单个 CSV 样例代替。';
const roles: { label: string; value: Role }[] = [
  { label: '一般（仅本人）', value: 'self' },
  { label: '查看全部', value: 'view' },
  { label: '查看全部＋下载他人', value: 'download' },
];
interface Filters {
  range: [Dayjs, Dayjs];
  id?: string;
  account?: string;
  name?: ExportName;
  states?: Status[];
}

function defaults(days = 7): Filters {
  const now = dayjs(timeText(Date.now()));
  return { range: [now.subtract(days, 'day'), now], id: '', account: '', states: [], name: undefined };
}

function rowCount(t: ExportTask) {
  return hasFile(t) || t.status === '无数据' ? t.rows.toLocaleString('en-US') : '-';
}

function CopyButton({ value, id }: { value: string; id: string }) {
  const [api, holder] = message.useMessage();
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      api.success('已复制。');
    } catch {
      api.error('操作失败，请稍后再试。');
    }
  };
  return <>{holder}<Tooltip title="复制">
    <Button data-e2e-id={'export-center-copy-' + id} type="text" aria-label="复制" size="small"
      icon={<CopyOutlined />} onClick={copy} />
  </Tooltip></>;
}

function StateText({ task }: { task: ExportTask }) {
  const { queuePositions } = useExports();
  const { status } = task;
  const { token } = theme.useToken();
  const colors: Partial<Record<Status, string>> = {
    已完成: token.colorSuccessText, 导出失败: token.colorErrorText, 排队中: token.colorWarningText,
    导出中: token.colorInfoText,
  };
  const label = status === '排队中' ? `排队中（第 ${queuePositions.get(task.id)} 位）` : status;
  return <span style={{ color: colors[status] ?? token.colorTextSecondary, whiteSpace: 'nowrap' }}>{label}</span>;
}

const logColumns: ColumnsType<DownloadRecord> = [
  { title: '操作账号', dataIndex: 'account' },
  { title: '下载时间', dataIndex: 'time', render: (ts: number) => timeText(ts) },
  { title: 'IP', dataIndex: 'ip' },
  { title: '下载请求结果', dataIndex: 'result' },
];

function TaskDetails({ task, close }: { task: ExportTask; close: () => void }) {
  const [showLogs, setShowLogs] = useState(false);
  const { token } = theme.useToken();
  const elapsed = task.started && task.ended ? Math.ceil((task.ended - task.started) / 1000) + ' 秒' : '-';
  return (
    <Modal open title="任务详情" onCancel={close} width={790} footer={null} data-e2e-id="export-center-detail-modal">
      <Space direction="vertical" style={{ width: '100%' }} size={18}>
        <Descriptions title="基本信息" size="small" column={2} bordered>
          <Descriptions.Item label="任务编号">{task.id}</Descriptions.Item>
          <Descriptions.Item label="导出功能">{task.name}</Descriptions.Item>
          <Descriptions.Item label="站点">{pagcorSiteLabels[task.site]}</Descriptions.Item>
          <Descriptions.Item label="申请账号">{task.account}</Descriptions.Item>
          <Descriptions.Item label="任务状态" span={2}><StateText task={task} /></Descriptions.Item>
        </Descriptions>
        <div>
          <Space><Text strong>导出条件</Text><CopyButton id="payload" value={task.payload} /></Space>
          <pre data-e2e-id="export-center-detail-payload" style={{
            background: token.colorFillQuaternary, border: '1px solid ' + token.colorBorderSecondary,
            borderRadius: 6, padding: 12, maxHeight: 170, overflow: 'auto', margin: '6px 0 0',
          }}>{task.payload}</pre>
        </div>
        <Descriptions title="执行信息" size="small" column={2} bordered>
          <Descriptions.Item label="申请时间">{timeText(task.created)}</Descriptions.Item>
          <Descriptions.Item label="开始时间">{timeText(task.started)}</Descriptions.Item>
          <Descriptions.Item label="完成时间">{timeText(task.ended)}</Descriptions.Item>
          <Descriptions.Item label="执行耗时">{elapsed}</Descriptions.Item>
          <Descriptions.Item label="失败原因" span={2}>{task.reason || '-'}</Descriptions.Item>
        </Descriptions>
        <Descriptions title="文件信息" size="small" column={2} bordered extra={
          <Button data-e2e-id="export-center-download-history-btn" icon={<HistoryOutlined />}
            onClick={() => setShowLogs(true)}>下载记录</Button>
        }>
          <Descriptions.Item label="文件名" span={2}>{hasFile(task) ? fileName(task) : '-'}</Descriptions.Item>
          <Descriptions.Item label="文件格式">{hasFile(task) ? fileType(task) : '-'}</Descriptions.Item>
          <Descriptions.Item label="文件大小">{fileSize(task)}</Descriptions.Item>
          <Descriptions.Item label="数据笔数">{rowCount(task)}</Descriptions.Item>
          <Descriptions.Item label="下载次数">{task.logs.filter(log => log.result === '成功').length}</Descriptions.Item>
          <Descriptions.Item label="到期时间" span={2}>{timeText(expires(task))}</Descriptions.Item>
        </Descriptions>
      </Space>
      <Modal open={showLogs} title="下载记录" width={720} footer={null} onCancel={() => setShowLogs(false)}
        data-e2e-id="export-center-download-history-modal">
        <Table columns={logColumns} size="small" pagination={{ pageSize: 6, hideOnSinglePage: true }}
          rowKey="time" dataSource={task.logs} locale={{ emptyText: '查无记录。' }} scroll={{ x: 620 }} />
      </Modal>
    </Modal>
  );
}

function TaskActions({ task }: { task: ExportTask }) {
  const { cancel, retry, download } = useExports();
  const mine = task.account === currentAccount;
  const action = (label: string, key: string, fn: (id: string) => void) =>
    <Button type="link" size="small" style={{ paddingInline: 3 }} onClick={() => fn(task.id)}
      data-e2e-id={'export-center-' + key + '-' + task.id}>{label}</Button>;

  if (task.status === '已完成') return <Space size={2}>
    {action('下载', 'download', download)}
    <Tooltip title={csvHint}>
      <InfoCircleOutlined aria-label="CSV 导入说明" data-e2e-id="export-center-csv-info" style={{ cursor: 'help' }} />
    </Tooltip>
  </Space>;
  if (!mine || task.status === '导出中') return null;
  return task.status === '排队中' ? action('取消', 'cancel', cancel) : action('重新导出', 'retry', retry);
}

const columns: ColumnsType<ExportTask> = [
  { key: 'id', title: '任务编号', width: 120, dataIndex: 'id', render: (id: string) =>
    <Space size={2}>{id}<CopyButton value={id} id={id} /></Space> },
  { key: 'name', title: '导出功能', width: 120, dataIndex: 'name' },
  { key: 'account', title: '申请账号', width: 158, dataIndex: 'account', ellipsis: true },
  { key: 'created', title: '申请时间', width: 98, render: (_, t) => timeText(t.created) },
  { key: 'ended', title: '完成时间', width: 98, render: (_, t) => timeText(t.ended) },
  { key: 'rows', title: '数据笔数', width: 84, align: 'right', render: (_, t) => rowCount(t) },
  { key: 'size', title: '文件大小', width: 80, align: 'right', render: (_, t) => fileSize(t) },
  { key: 'status', title: '任务状态', width: 136, align: 'center',
    render: (_, t) => <StateText task={t} /> },
  { key: 'expires', title: '到期时间', width: 98, render: (_, t) => timeText(expires(t)) },
];

function Center() {
  const screens = Grid.useBreakpoint();
  const { site } = usePagcorSite();
  const { tasks, role, setRole, refresh } = useExports();
  const [form] = Form.useForm<Filters>();
  const [filters, setFilters] = useState(() => defaults());
  const [rolling, setRolling] = useState(true);
  const [selected, setSelected] = useState('');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [density, setDensity] = useState<'small' | 'middle' | 'large'>('small');
  const [visible, setVisible] = useState(columns.map(c => String(c.key)).concat('actions'));
  const names = site === 'all' ? reportNames : exportNames;
  const permitted = tasks.filter(t => t.site === site && (role !== 'self' || t.account === currentAccount));
  const detail = permitted.find(t => t.id === selected);
  // The picker represents GMT+8 wall time. Include every millisecond of the last selected second.
  const [from, to] = filters.range.map(t => t.utcOffset(480, true).startOf('second').valueOf());
  const filtered = permitted.filter(t => {
    return t.created >= from && (rolling || t.created < to + 1000)
      && (!filters.id || filters.id === t.id)
      && (!filters.name || filters.name === t.name)
      && (!filters.account?.trim() || filters.account.trim() === t.account)
      && (!filters.states?.length || filters.states.includes(t.status));
  }).sort((a, b) => b.created - a.created);
  const reset = (days = 7) => {
    const next = defaults(days);
    form.resetFields();
    form.setFieldsValue(next);
    setFilters(next);
    setRolling(true);
    setPage(1);
  };
  const allColumns: ColumnsType<ExportTask> = [...columns, {
    title: '操作', key: 'actions', width: 122, fixed: 'right', align: 'center',
    render: (_, task) => <Space size={4}>
      <Button type="link" size="small" style={{ paddingInline: 3 }} data-e2e-id={'export-center-detail-' + task.id}
        onClick={() => setSelected(task.id)}>详情</Button>
      <TaskActions task={task} />
    </Space>,
  }];
  const active = allColumns.filter(c => visible.includes(String(c.key))).map(c => {
    const isDate = ['created', 'ended', 'expires'].includes(String(c.key));
    return {
      ...c,
      fixed: screens.lg || c.key === 'actions' ? c.fixed : undefined,
      width: screens.xxl && isDate ? 146 : c.width,
      ...(isDate && { onCell: () => ({ style: { fontSize: 12.5, fontVariantNumeric: 'tabular-nums' } }) }),
    };
  });
  return (
    <div data-e2e-id="export-center-page">
      <Title level={4} style={{ margin: '0 0 16px' }}>导出中心</Title>
      <Card style={{ marginBottom: 16 }} data-e2e-id="export-center-filter-card">
        <Form form={form} initialValues={filters} colon={false} labelCol={{ flex: '0 0 76px' }}
          wrapperCol={{ flex: '1 1 0', style: { minWidth: 0 } }}
          onFinish={v => { setFilters(v); setRolling(false); setPage(1); }}>
          <Row gutter={[16, 0]}>
            <Col xs={24} xl={12} xxl={10}>
              <Form.Item name="range" label="申请时间" rules={[{ required: true, message: '请选择有效的申请时间区间。' }]}>
                <DatePicker.RangePicker data-e2e-id="export-center-filter-date-range" showTime={{ format: 'HH:mm:ss' }}
                  format={timeFormat} placeholder={['开始时间', '结束时间']} style={{ width: '100%' }} />
              </Form.Item>
            </Col>
            <Col xs={24} md={12} xl={6} xxl={7}>
              <Form.Item name="id" label="任务编号" rules={[{ pattern: /^EXP[0-9]+$/, message: '请输入 EXP 加数字的任务编号。' }]}>
                <Input placeholder="请输入任务编号" allowClear data-e2e-id="export-center-filter-id-input" />
              </Form.Item>
            </Col>
            <Col xs={24} md={12} xl={6} xxl={7}>
              <Form.Item name="name" label="导出功能">
                <Select data-e2e-id="export-center-filter-name-select" allowClear placeholder="全部"
                  options={names.map(value => ({ value, label: value }))} />
              </Form.Item>
            </Col>
            {role !== 'self' && <Col xs={24} md={12} xl={8}>
              <Form.Item name="account" label="申请账号" preserve={false}>
                <Input placeholder="请输入申请账号" allowClear data-e2e-id="export-center-filter-account-input" />
              </Form.Item>
            </Col>}
            <Col xs={24} md={12} xl={role === 'self' ? 12 : 8}>
              <Form.Item name="states" label="任务状态" style={{ marginBottom: 8 }}>
                <Select data-e2e-id="export-center-filter-status-select" mode="multiple" maxTagCount="responsive"
                  allowClear placeholder="全部" options={statuses.map(value => ({ value, label: value }))} />
              </Form.Item>
            </Col>
            <Col flex="auto" style={{ textAlign: 'right' }}>
              <Space>
                <Button data-e2e-id="export-center-filter-reset-btn" onClick={() => reset()}
                  style={{ background: '#e6a23c', borderColor: '#e6a23c', color: '#fff' }}>重 置</Button>
                <Button htmlType="submit" data-e2e-id="export-center-filter-search-btn"
                  style={{ background: '#67c23a', borderColor: '#67c23a', color: '#fff' }}>查 询</Button>
              </Space>
            </Col>
          </Row>
        </Form>
      </Card>
      <Card data-e2e-id="export-center-table-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
          <Space wrap>
            <Tooltip title={demoHint}><Text type="secondary">Demo <InfoCircleOutlined /></Text></Tooltip>
            <span>目前账号</span>
            <Select<Role> value={role} style={{ width: 195 }} options={roles} data-e2e-id="export-center-demo-role"
              onChange={next => {
                setRole(next);
                setSelected('');
                setPage(1);
                if (next === 'self') {
                  form.setFieldValue('account', '');
                  setFilters(prev => ({ ...prev, account: '' }));
                }
              }} />
            <Button type="text" size="small" icon={<HistoryOutlined />} onClick={() => reset(14)} data-e2e-id="export-center-demo-history">
              查看近14天（含过期样例）
            </Button>
          </Space>
          <Space>
            <Tooltip title="刷新"><Button aria-label="刷新" data-e2e-id="export-center-toolbar-refresh-btn"
              icon={<ReloadOutlined />} onClick={() => { refresh(); setPage(1); }} /></Tooltip>
            <Dropdown trigger={['click']} menu={{
              selectedKeys: [density], items: [{ key: 'small', label: '紧凑' }, { key: 'middle', label: '默认' }, { key: 'large', label: '宽松' }],
              onClick: ({ key }) => { if (key === 'small' || key === 'middle' || key === 'large') setDensity(key); },
            }}>
              <Button aria-label="表格密度" data-e2e-id="export-center-toolbar-density-btn" icon={<ColumnHeightOutlined />} />
            </Dropdown>
            <Popover trigger="click" placement="bottomRight" content={
              <Space direction="vertical">
                {allColumns.map(c => {
                  const key = String(c.key);
                  return <Checkbox key={key} data-e2e-id={'export-center-column-' + key + '-checkbox'}
                    checked={visible.includes(key)} disabled={visible.length === 1 && visible.includes(key)}
                    onChange={e => setVisible(e.target.checked ? [...visible, key] : visible.filter(k => k !== key))}>
                    {String(c.title)}
                  </Checkbox>;
                })}
              </Space>
            }>
              <Button aria-label="列设置" data-e2e-id="export-center-toolbar-settings-btn" icon={<SettingOutlined />} />
            </Popover>
          </Space>
        </div>
        <ConfigProvider theme={{ components: { Table: {
          cellPaddingInline: 6, cellPaddingInlineMD: 6, cellPaddingInlineSM: 6,
        } } }}>
          <Table<ExportTask> data-e2e-id="export-center-table" rowKey="id" columns={active} dataSource={filtered}
            size={density} scroll={{ x: active.reduce((sum, c) => sum + Number(c.width), 0) }}
            locale={{ emptyText: '查无记录。' }}
            onRow={t => ({ 'data-e2e-id': 'export-center-table-row-' + t.id } as React.HTMLAttributes<HTMLTableRowElement>)}
            pagination={{ current: page, pageSize: size, showQuickJumper: true, showSizeChanger: true,
              showTotal: total => '共 ' + total + ' 条数据',
              onChange: (next, n) => { setPage(size === n ? next : 1); setSize(n); },
            }} />
        </ConfigProvider>
      </Card>
      {detail && <TaskDetails task={detail} close={() => setSelected('')} />}
    </div>
  );
}

export default function ExportCenterPage() {
  const { site } = usePagcorSite();
  return <Center key={site} />;
}
