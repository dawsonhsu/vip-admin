'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { Dayjs } from 'dayjs';
import {
  Button, Card, ConfigProvider, DatePicker, Form, Input, Modal, Popconfirm, Radio, Select, Space, Table, Tooltip, Upload, message,
} from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { DownloadOutlined, ReloadOutlined, SearchOutlined, UploadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { RcFile } from 'antd/es/upload';
import {
  CSV_HEADERS, CURRENT_ADMIN, DATE_TIME_FORMAT, FORMAT_ERROR, formatBonusAmount, formatBonusVenues,
  initialPhoneBonusRows, initialPhoneBonusUploads, parsePhoneBonusCsv, phoneBonusVenueOptions, processPhoneBonusRows,
  type PhoneBonusRow, type PhoneBonusSourceRow, type PhoneBonusStatus, type PhoneBonusUploadRecord,
} from '@/data/phoneListRegBonusData';

const E2E = 'phone-list-reg-bonus';
type Props = { open: boolean; onClose: () => void };
type Filters = { phone?: string; status?: PhoneBonusStatus | 'all'; uploadedRange?: [Dayjs, Dayjs] | null };
type UploadValues = { venueMode: 'all' | 'selected'; venues?: string[]; googleCode: string };
type SourceFile = { name: string; rows: PhoneBonusSourceRow[] };

function downloadCsv(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((row) => row.map((value) => {
    const text = String(value);
    // Failure exports may include arbitrary uploaded text; keep spreadsheet cells literal.
    const safe = /^[=+\-@\t\r\n]/.test(text) && text !== '-' ? `'${text}` : text;
    return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
  }).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const downloadTemplate = () => downloadCsv('phone-list-reg-bonus-template.csv', [
  CSV_HEADERS, ['9181234567', 50, 5], ['9181234568', 100, 3], ['9181234569', 20, 0],
]);

const listFields: { key: keyof PhoneBonusRow; title: string; width: number; value: (row: PhoneBonusRow) => string }[] = [
  { key: 'phone', title: '手机号', width: 135, value: (row) => row.phone },
  { key: 'amount', title: '派发金额', width: 120, value: (row) => formatBonusAmount(row.amount) },
  { key: 'multiple', title: '流水倍数', width: 100, value: (row) => `${row.multiple} 倍` },
  { key: 'venues', title: '流水场馆', width: 190, value: (row) => formatBonusVenues(row.venues) },
  { key: 'status', title: '状态', width: 90, value: (row) => row.status },
  { key: 'uid', title: '会员 UID', width: 115, value: (row) => row.uid },
  { key: 'dispatchedAt', title: '派发时间', width: 180, value: (row) => row.dispatchedAt },
  { key: 'uploadedBy', title: '上传人', width: 200, value: (row) => row.uploadedBy },
  { key: 'uploadedAt', title: '上传时间', width: 180, value: (row) => row.uploadedAt },
];

const venueCell = (venues: string[]) => (
  <Tooltip title={formatBonusVenues(venues)} placement="topLeft">
    <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{formatBonusVenues(venues)}</span>
  </Tooltip>
);

function UploadListModal({ open, onClose, onSubmit }: Props & {
  onSubmit: (source: PhoneBonusSourceRow[], venues: string[]) => void;
}) {
  const [form] = Form.useForm<UploadValues>();
  const venueMode = Form.useWatch('venueMode', form);
  const [source, setSource] = useState<SourceFile | null>(null);
  const [reading, setReading] = useState(false);
  const [fileError, setFileError] = useState(false);
  const readVersion = useRef(0);

  useEffect(() => {
    readVersion.current++;
    if (open) {
      form.resetFields();
      setSource(null);
      setFileError(false);
      setReading(false);
    }
  }, [open, form]);

  const chooseFile = async (file: RcFile) => {
    const version = ++readVersion.current;
    setSource(null);
    setFileError(false);
    setReading(true);
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error(FORMAT_ERROR);
      const rows = parsePhoneBonusCsv(await file.text());
      if (version === readVersion.current) setSource({ name: file.name, rows });
    } catch (error) {
      if (version === readVersion.current) message.error(error instanceof Error ? error.message : FORMAT_ERROR);
    } finally {
      if (version === readVersion.current) setReading(false);
    }
    return Upload.LIST_IGNORE;
  };

  const submit = async () => {
    setFileError(!source);
    try {
      const values = await form.validateFields();
      if (source && !reading) onSubmit(source.rows, values.venueMode === 'all' ? [] : values.venues ?? []);
    } catch {
      // Form displays field errors inline.
    }
  };

  return (
    <Modal title="上传名单" open={open} onCancel={onClose} onOk={submit} width={600}
      okText="确定" cancelText="取消" okButtonProps={{ disabled: reading, 'data-e2e-id': `${E2E}-upload-confirm-btn` }}>
      <Form form={form} layout="vertical" initialValues={{ venueMode: 'all' }} data-e2e-id={`${E2E}-upload-modal`}>
        <Form.Item name="venueMode" label="流水场馆"
          tooltip={{ title: '设定套用于本次上传的所有手机号', icon: <span style={{ cursor: 'help' }}>ⓘ</span> }}>
          <Radio.Group data-e2e-id={`${E2E}-upload-venue-mode`}>
            <Radio value="all">全部场馆</Radio><Radio value="selected">指定场馆</Radio>
          </Radio.Group>
        </Form.Item>
        {venueMode === 'selected' && (
          <Form.Item name="venues" rules={[{ required: true, type: 'array', min: 1, message: '请选择场馆' }]}>
            <Select mode="multiple" allowClear showSearch optionFilterProp="label" placeholder="请选择场馆"
              aria-label="指定场馆" options={phoneBonusVenueOptions} data-e2e-id={`${E2E}-upload-venues-select`} />
          </Form.Item>
        )}
        <Form.Item required validateStatus={fileError ? 'error' : undefined} help={fileError ? '请上传名单' : undefined}>
          <Upload.Dragger accept=".csv" multiple={false} showUploadList={false} beforeUpload={chooseFile}
            disabled={reading} data-e2e-id={`${E2E}-upload-dragger`}>
            <p className="ant-upload-drag-icon"><UploadOutlined /></p>
            <p className="ant-upload-text">拖拽或点击上传 CSV</p>
            <p className="ant-upload-hint">固定三栏：手机号、派发金额、流水倍数；单次最多 200,000 笔</p>
          </Upload.Dragger>
          {source && <div style={{ marginTop: 12, overflowWrap: 'anywhere' }} data-e2e-id={`${E2E}-upload-file-summary`}>{source.name} · {source.rows.length.toLocaleString('en-US')} 笔</div>}
        </Form.Item>
        <Form.Item name="googleCode" label="Google 验证码" rules={[
          { required: true, message: '验证码错误' }, { pattern: /^\d{6}$/, message: '验证码错误' },
        ]}>
          <Input inputMode="numeric" autoComplete="off" placeholder="请输入 6 位验证码" data-e2e-id={`${E2E}-upload-google-code-input`} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default function PhoneListRegBonusListModal({ open, onClose }: Props) {
  const [form] = Form.useForm<Filters>();
  const [rows, setRows] = useState(initialPhoneBonusRows);
  const rowsRef = useRef(rows);
  const [records, setRecords] = useState(initialPhoneBonusUploads);
  const [filters, setFilters] = useState<Filters>({ status: 'all' });
  const [page, setPage] = useState(1);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [recordsOpen, setRecordsOpen] = useState(false);
  const processing = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  const filteredRows = useMemo(() => rows.filter((row) => {
    if (filters.phone?.trim() && row.phone !== filters.phone.trim()) return false;
    if (filters.status && filters.status !== 'all' && row.status !== filters.status) return false;
    if (filters.uploadedRange) {
      const [start, end] = filters.uploadedRange;
      if (row.uploadedAt < start.format(DATE_TIME_FORMAT) || row.uploadedAt > end.format(DATE_TIME_FORMAT)) return false;
    }
    return true;
  }), [rows, filters]);

  const deleteRow = (phone: string) => {
    const next = rowsRef.current.filter((row) => row.phone !== phone || row.status !== '待注册');
    rowsRef.current = next;
    setRows(next);
    message.success('删除成功');
  };

  const columns: ColumnsType<PhoneBonusRow> = [
    ...listFields.map(({ key, title, width, value }): ColumnsType<PhoneBonusRow>[number] => ({
      key, title, width, fixed: key === 'phone' ? 'left' : undefined,
      align: key === 'amount' ? 'right' : undefined,
      ellipsis: key === 'venues' ? { showTitle: false } : undefined,
      render: (_, row) => key === 'venues' ? venueCell(row.venues) : value(row),
    })),
    { title: '操作', key: 'actions', width: 80, fixed: 'right', render: (_, row) => row.status === '待注册' ? (
      <Popconfirm title="确定删除此手机号？删除后该手机号注册将不会派发。" okText="确定" cancelText="取消" onConfirm={() => deleteRow(row.phone)}>
        <Button type="link" size="small" danger data-e2e-id={`${E2E}-delete-${row.phone}`}>删除</Button>
      </Popconfirm>
    ) : null },
  ];

  const recordColumns: ColumnsType<PhoneBonusUploadRecord> = [
    { title: '上传时间', dataIndex: 'uploadedAt', width: 180 },
    { title: '上传人', dataIndex: 'uploadedBy', width: 200 },
    { title: '流水场馆', dataIndex: 'venues', width: 180, ellipsis: { showTitle: false }, render: venueCell },
    { title: '状态', dataIndex: 'status', width: 90 },
    { title: '总笔数', dataIndex: 'total', width: 90, align: 'right' },
    { title: '成功', key: 'success', width: 80, align: 'right', render: (_, row) => row.status === '处理中' ? '-' : row.success },
    { title: '失败', key: 'failures', width: 80, align: 'right', render: (_, row) => row.status === '处理中' ? '-' : row.failures.length },
    { title: '成功总金额', key: 'successAmount', width: 140, align: 'right', render: (_, row) => row.status === '处理中' ? '-' : formatBonusAmount(row.successAmount) },
    { title: '操作', key: 'actions', width: 140, fixed: 'right', render: (_, row) => row.failures.length > 0 ? (
      <Button type="link" size="small" data-e2e-id={`${E2E}-download-failures-${row.id}`} onClick={() => downloadCsv(`phone-list-reg-bonus-failures-${row.id}.csv`, [
        [...CSV_HEADERS, '失败原因'], ...row.failures.map((failure) => [failure.phone, failure.amount, failure.multiple, failure.reason]),
      ])}>下载失败明细</Button>
    ) : null },
  ];

  const isProcessing = () => processing.current || records.some((record) => record.uploadedBy === CURRENT_ADMIN && record.status === '处理中');
  const submitUpload = (source: PhoneBonusSourceRow[], venues: string[]) => {
    if (isProcessing()) { message.warning('上一笔上传仍在处理中'); return; }
    processing.current = true;
    // Match the prototype's GMT+8 wall-clock timestamps, regardless of browser timezone.
    const uploadedAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
    const record: PhoneBonusUploadRecord = {
      id: `upload-${Date.now()}`, uploadedAt, uploadedBy: CURRENT_ADMIN, venues: [...venues],
      status: '处理中', total: source.length, success: 0, failures: [], successAmount: 0,
    };
    setRecords((current) => [record, ...current]);
    setUploadOpen(false);
    message.success('已受理，处理完成后可于上传记录查看结果');
    timer.current = setTimeout(() => {
      const result = processPhoneBonusRows(source, rowsRef.current, record);
      const next = [...rowsRef.current, ...result.successful];
      rowsRef.current = next;
      setRows(next);
      setRecords((current) => current.map((item) => item.id === record.id ? {
        ...item, status: '已完成', success: result.successful.length, failures: result.failures, successAmount: result.successAmount,
      } : item));
      processing.current = false;
      timer.current = null;
    }, 4000);
  };

  return (
    <ConfigProvider locale={zhCN}>
      <Modal title="指定名单注册礼金 - 名单管理" open={open} onCancel={onClose} width={1200} style={{ top: 20 }}
        styles={{ body: { maxHeight: '78vh', overflowY: 'auto', padding: 16 } }}
        footer={<Button onClick={onClose}>关闭</Button>}>
        <div data-e2e-id={`${E2E}-list-modal`}>
          <Card style={{ marginBottom: 16 }}>
            <Form form={form} layout="inline" initialValues={{ status: 'all' }} style={{ gap: 10, rowGap: 12, flexWrap: 'wrap' }}
              onFinish={(values) => { setFilters(values); setPage(1); }}>
              <Form.Item name="phone" label="手机号"><Input allowClear placeholder="请输入完整手机号" style={{ width: 160 }} data-e2e-id={`${E2E}-filter-phone-input`} /></Form.Item>
              <Form.Item name="status" label="状态"><Select style={{ width: 110 }} data-e2e-id={`${E2E}-filter-status-select`}
                options={['all', '待注册', '已派发', '未派发'].map((value) => ({ value, label: value === 'all' ? '全部' : value }))} /></Form.Item>
              <Form.Item name="uploadedRange" label="上传时间"><DatePicker.RangePicker showTime format={DATE_TIME_FORMAT}
                style={{ width: 370 }} data-e2e-id={`${E2E}-filter-uploaded-range`} /></Form.Item>
              <Form.Item><Space>
                <Button type="primary" htmlType="submit" icon={<SearchOutlined />} data-e2e-id={`${E2E}-filter-query-btn`}>查询</Button>
                <Button icon={<ReloadOutlined />} data-e2e-id={`${E2E}-filter-reset-btn`} onClick={() => { form.resetFields(); setFilters({ status: 'all' }); setPage(1); }}>重置</Button>
              </Space></Form.Item>
            </Form>
          </Card>
          <Card>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}><Space wrap>
              <Button type="primary" icon={<UploadOutlined />} data-e2e-id={`${E2E}-upload-btn`} onClick={() => {
                if (isProcessing()) message.warning('上一笔上传仍在处理中');
                else setUploadOpen(true);
              }}>上传名单</Button>
              <Button data-e2e-id={`${E2E}-records-btn`} onClick={() => setRecordsOpen(true)}>上传记录</Button>
              <Button icon={<DownloadOutlined />} data-e2e-id={`${E2E}-template-btn`} onClick={downloadTemplate}>下载模板</Button>
              <Button icon={<DownloadOutlined />} data-e2e-id={`${E2E}-export-btn`} onClick={() => downloadCsv('phone-list-reg-bonus.csv', [
                listFields.map((field) => field.title), ...filteredRows.map((row) => listFields.map((field) => field.value(row))),
              ])}>导出</Button>
            </Space></div>
            <Table data-e2e-id={`${E2E}-list-table`} rowKey="phone" columns={columns} dataSource={filteredRows} size="small" scroll={{ x: 1490 }}
              pagination={{ current: Math.min(page, Math.max(1, Math.ceil(filteredRows.length / 10))), pageSize: 10, showSizeChanger: false, onChange: setPage, showTotal: (total) => `共 ${total} 笔` }} />
          </Card>
        </div>
      </Modal>
      <UploadListModal open={open && uploadOpen} onClose={() => setUploadOpen(false)} onSubmit={submitUpload} />
      <Modal title="指定名单注册礼金 - 上传记录" open={open && recordsOpen} onCancel={() => setRecordsOpen(false)} width={1200}
        styles={{ body: { maxHeight: '72vh', overflowY: 'auto' } }} footer={<Button onClick={() => setRecordsOpen(false)}>关闭</Button>}>
        <Table data-e2e-id={`${E2E}-records-table`} rowKey="id" columns={recordColumns} dataSource={records} size="small" scroll={{ x: 1280 }}
          pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (total) => `共 ${total} 笔` }} />
      </Modal>
    </ConfigProvider>
  );
}
