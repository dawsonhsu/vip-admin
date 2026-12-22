'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Button, Card, ConfigProvider, DatePicker, Drawer, Form, Modal, Progress, Select, Space, Table, Tag, Typography } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import { DownloadOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import type { ColumnsType } from 'antd/es/table';
import {
  phoneBonusUploadStatusMap,
  type PhoneBonusUploadBatch,
  type PhoneBonusUploadFailure,
} from '@/data/phoneListRegBonusData';

const E2E = 'phone-list-reg-bonus-upload-log-modal';
const { Text } = Typography;
interface UploadFilters {
  submittedRange: [Dayjs, Dayjs] | null;
  operator?: string;
  status?: PhoneBonusUploadBatch['status'];
}
const defaultFilters: UploadFilters = { submittedRange: null, operator: undefined, status: undefined };

const failureDetailColumns: ColumnsType<PhoneBonusUploadFailure> = [
  { title: '手机号', dataIndex: 'phone', width: 180 },
  { title: '派发金额', dataIndex: 'amount', width: 140 },
  { title: '流水倍数', dataIndex: 'multiple', width: 120 },
  { title: '失败原因', dataIndex: 'reason' },
];

function downloadFailedCsv(batch: PhoneBonusUploadBatch) {
  const escapeCell = (value: string) => /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
  const csv = [
    ['手机号', '派发金额', '流水倍数', '失败原因'],
    ...batch.failedList.map((row) => [row.phone, row.amount, row.multiple, row.reason]),
  ].map((row) => row.map(escapeCell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `${batch.id}-failed.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PhoneListRegBonusUploadLogModal({ open, onClose, batches, onViewAll }: {
  open: boolean;
  onClose: () => void;
  batches: PhoneBonusUploadBatch[];
  onViewAll: (batchNo: string) => void;
}) {
  const [form] = Form.useForm<UploadFilters>();
  const [filters, setFilters] = useState<UploadFilters>(defaultFilters);
  const [page, setPage] = useState(1);
  const [failureDetailTaskId, setFailureDetailTaskId] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      form.resetFields();
      setFilters(defaultFilters);
      setPage(1);
    } else {
      setFailureDetailTaskId(null);
    }
  }, [open, form]);

  const operatorOptions = useMemo(() => Array.from(new Set(batches.map((batch) => batch.operator))), [batches]);
  const filteredBatches = useMemo(() => batches.filter((batch) => {
    if (filters.submittedRange) {
      const [start, end] = filters.submittedRange;
      // Match the report's GMT+8 wall-clock timestamps regardless of browser timezone.
      if (batch.submittedAt < start.startOf('day').format('YYYY-MM-DD HH:mm:ss')
        || batch.submittedAt > end.endOf('day').format('YYYY-MM-DD HH:mm:ss')) return false;
    }
    if (filters.operator && batch.operator !== filters.operator) return false;
    if (filters.status && batch.status !== filters.status) return false;
    return true;
  }), [batches, filters]);
  const failureDetailTask = batches.find((batch) => batch.id === failureDetailTaskId);

  const columns: ColumnsType<PhoneBonusUploadBatch> = [
    { title: '批次号', dataIndex: 'id', width: 185, fixed: 'left' },
    { title: '上传人', dataIndex: 'operator', width: 190 },
    { title: '提交时间', dataIndex: 'submittedAt', width: 165 },
    { title: '完成时间', dataIndex: 'finishedAt', width: 165, render: (value: string | null) => value || '—' },
    { title: '总笔数', dataIndex: 'total', width: 85 },
    {
      title: '成功 / 失败', width: 120,
      render: (_, batch) => <Space size={4}>
        <Text style={{ color: '#389e0d' }}>{batch.successCount}</Text>
        <Text type="secondary">/</Text>
        <Text type={batch.failedCount > 0 ? 'danger' : 'secondary'}>{batch.failedCount}</Text>
      </Space>,
    },
    {
      title: '进度', width: 150,
      render: (_, batch) => <Progress size="small" percent={batch.status === 'processing'
        ? (batch.total > 0 ? Math.round(batch.processed / batch.total * 100) : 0) : 100} />,
    },
    {
      title: '状态', dataIndex: 'status', width: 105,
      render: (value: PhoneBonusUploadBatch['status']) => {
        const status = phoneBonusUploadStatusMap[value];
        return <Tag color={status.color}>{status.label}</Tag>;
      },
    },
    {
      title: '操作', key: 'action', width: 120, fixed: 'right',
      render: (_, batch) => <Space direction="vertical" size={0} align="start">
        <Button type="link" size="small" style={{ paddingInline: 0 }}
          data-e2e-id={`${E2E}-view-all-btn-${batch.id}`} onClick={() => onViewAll(batch.id)}>查看所有</Button>
        {batch.failedCount > 0 && <>
          <Button type="link" size="small" style={{ paddingInline: 0 }}
            data-e2e-id={`${E2E}-failure-detail-btn-${batch.id}`} onClick={() => setFailureDetailTaskId(batch.id)}>查看失败明细</Button>
          <Button type="link" size="small" style={{ paddingInline: 0 }}
            data-e2e-id={`${E2E}-download-btn-${batch.id}`} onClick={() => downloadFailedCsv(batch)}>下载失败清单</Button>
        </>}
      </Space>,
    },
  ];

  return (
    <ConfigProvider locale={zhCN}>
    <Modal title="指定名单注册礼金 - 上传记录" open={open} onCancel={onClose} width="94%" style={{ top: 20 }} zIndex={1100}
      styles={{ body: { maxHeight: '78vh', overflowY: 'auto', padding: 16 } }}
      footer={<Button data-e2e-id={`${E2E}-footer-close-btn`} onClick={onClose}>关闭</Button>}>
      <div data-e2e-id={`${E2E}-modal`}>
        <div style={{ marginBottom: 16 }}><Text type="secondary">查看上传任务进度、结果与失败明细</Text></div>
        <Card data-e2e-id={`${E2E}-filter-card`} style={{ marginBottom: 16 }}>
          <Form form={form} layout="inline" initialValues={defaultFilters} style={{ gap: 12, flexWrap: 'wrap', rowGap: 12 }}
            onFinish={(values: UploadFilters) => { setFilters(values); setPage(1); }}>
            <Form.Item name="submittedRange" label="提交时间">
              <DatePicker.RangePicker data-e2e-id={`${E2E}-filter-submitted-range`} placeholder={['开始日期', '结束日期']} style={{ width: 260 }} />
            </Form.Item>
            <Form.Item name="operator" label="上传人">
              <Select data-e2e-id={`${E2E}-filter-operator-select`} allowClear placeholder="全部" style={{ width: 200 }}
                options={operatorOptions.map((operator) => ({ value: operator, label: operator }))} />
            </Form.Item>
            <Form.Item name="status" label="状态">
              <Select data-e2e-id={`${E2E}-filter-status-select`} allowClear placeholder="全部" style={{ width: 130 }}
                options={Object.entries(phoneBonusUploadStatusMap).map(([value, status]) => ({ value, label: status.label }))} />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button data-e2e-id={`${E2E}-filter-query-btn`} type="primary" htmlType="submit" icon={<SearchOutlined />}>查询</Button>
                <Button data-e2e-id={`${E2E}-filter-reset-btn`} icon={<ReloadOutlined />} onClick={() => {
                  form.resetFields();
                  setFilters(defaultFilters);
                  setPage(1);
                }}>重置</Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>
        <Card data-e2e-id={`${E2E}-list-card`}>
          <Table<PhoneBonusUploadBatch> data-e2e-id={`${E2E}-table`} rowKey="id" columns={columns} dataSource={filteredBatches}
            pagination={{ current: page, onChange: setPage, defaultPageSize: 10, showSizeChanger: true, showTotal: (total) => `共 ${total} 笔` }}
            scroll={{ x: 1385 }} size="small" />
        </Card>
        <Drawer title={failureDetailTask ? `失败明细 ${failureDetailTask.id}` : '失败明细'} width={760} zIndex={1200}
          open={open && !!failureDetailTask} onClose={() => setFailureDetailTaskId(null)}
          extra={failureDetailTask ? <Button icon={<DownloadOutlined />} data-e2e-id={`${E2E}-drawer-download-btn`}
            onClick={() => downloadFailedCsv(failureDetailTask)}>下载失败清单</Button> : null}>
          <Table<PhoneBonusUploadFailure> data-e2e-id={`${E2E}-failure-detail-table`} rowKey="key" columns={failureDetailColumns}
            dataSource={failureDetailTask?.failedList || []} pagination={{ defaultPageSize: 10, showSizeChanger: true }} scroll={{ x: 700 }} size="small" />
        </Drawer>
      </div>
    </Modal>
    </ConfigProvider>
  );
}
