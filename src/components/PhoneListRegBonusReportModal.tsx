'use client';

import React, { useEffect, useMemo, useState } from 'react';
import type { Dayjs } from 'dayjs';
import { Button, Card, Col, DatePicker, Form, Input, Modal, Popconfirm, Row, Select, Space, Statistic, Table, Tooltip, message } from 'antd';
import { CloseOutlined, DownloadOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { formatBonusAmount, type PhoneBonusRow } from '@/data/phoneListRegBonusData';

const E2E = 'phone-list-reg-bonus-report-modal';
interface ReportFilters {
  phone: string;
  uploadedRange: [Dayjs, Dayjs] | null;
  status: 'all' | PhoneBonusRow['status'];
}

const getDefaultFilters = (): ReportFilters => ({
  phone: '',
  uploadedRange: null,
  status: 'all',
});
const statisticCardStyle: React.CSSProperties = { height: '100%' };
const statisticValueStyle: React.CSSProperties = {
  fontSize: 22,
  lineHeight: 1.25,
  whiteSpace: 'nowrap',
};

// Share column order and displayed text between the table and CSV export.
const reportFields: { key: string; title: string; width: number; value: (row: PhoneBonusRow) => string }[] = [
  { key: 'uploadedAt', title: '上传时间', width: 180, value: (row) => row.uploadedAt },
  { key: 'phone', title: '手机号', width: 135, value: (row) => row.phone },
  { key: 'uid', title: 'UID', width: 110, value: (row) => row.uid },
  { key: 'account', title: '会员账号', width: 170, value: (row) => row.account },
  { key: 'rewardContent', title: '奖励内容', width: 270, value: (row) => formatBonusAmount(row.amount) },
  { key: 'rolloverRequirement', title: '流水要求', width: 150, value: (row) => `${row.multiple} 倍` },
  { key: 'dispatchStatus', title: '派发状态', width: 100, value: (row) => row.status },
  { key: 'dispatchedAt', title: '派发时间', width: 180, value: (row) => row.dispatchedAt },
  { key: 'uploadedBy', title: '上传人', width: 200, value: (row) => row.uploadedBy },
];

function downloadCsv(rows: PhoneBonusRow[]) {
  const escapeCell = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const csvRows = [
    reportFields.map((field) => field.title),
    ...rows.map((row) => reportFields.map((field) => field.value(row))),
  ];
  const blob = new Blob(['\uFEFF', csvRows.map((row) => row.map(escapeCell).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  // The export timestamp is evaluated only on a user action, in GMT+8.
  const exportDate = new Date(new Date().getTime() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10).replace(/-/g, '');
  link.download = `phone-list-reg-bonus-report-${exportDate}.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PhoneListRegBonusReportModal({ open, onClose, rows, onDelete, batchNo }: {
  open: boolean;
  onClose: () => void;
  rows: PhoneBonusRow[];
  onDelete: (phone: string) => void;
  batchNo?: string;
}) {
  const [form] = Form.useForm<ReportFilters>();
  const [filters, setFilters] = useState<ReportFilters>(getDefaultFilters);
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (open) {
      const defaults = getDefaultFilters();
      form.setFieldsValue({ ...defaults, uploadedRange: defaults.uploadedRange ?? undefined });
      setFilters(defaults);
      setPage(1);
    }
  }, [open, form, batchNo]);

  const filteredRows = useMemo(() => {
    const phone = (filters.phone ?? '').trim();
    return rows.filter((row) => {
      if (batchNo && row.batchNo !== batchNo) return false;
      if (filters.uploadedRange) {
        const [start, end] = filters.uploadedRange;
        // Compare GMT+8 wall-clock values independently of browser timezone.
        if (row.uploadedAt < start.format('YYYY-MM-DD HH:mm:ss') || row.uploadedAt > end.format('YYYY-MM-DD HH:mm:ss')) return false;
      }
      if (phone && !row.phone.includes(phone)) return false;
      return filters.status === 'all' || row.status === filters.status;
    });
  }, [rows, filters, batchNo]);

  const stats = useMemo(() => ({
    members: filteredRows.length,
    dispatched: filteredRows.filter((row) => row.status === '已派发').length,
    cash: filteredRows.reduce((sum, row) => sum + (row.status === '已派发' ? row.amount : 0), 0),
  }), [filteredRows]);

  const columns: ColumnsType<PhoneBonusRow> = reportFields.map(({ key, title, width, value }) => ({
    key, title, width,
    fixed: key === 'uploadedAt' ? 'left' : undefined,
    sorter: key === 'uploadedAt' ? (a, b) => a.uploadedAt.localeCompare(b.uploadedAt) : undefined,
    onHeaderCell: () => ({ 'data-e2e-id': `${E2E}-table-header-${key}` } as React.HTMLAttributes<HTMLTableCellElement>),
    render: (_, row) => value(row),
  }));

  columns.push({
    key: 'actions', title: '操作', width: 80, fixed: 'right',
    onHeaderCell: () => ({ 'data-e2e-id': `${E2E}-table-header-actions` } as React.HTMLAttributes<HTMLTableCellElement>),
    render: (_, row) => row.status === '待注册' ? (
      <Popconfirm title="删除后该手机号注册将不会派发" okText="确定" cancelText="取消" onConfirm={() => {
        onDelete(row.phone);
        setPage((current) => Math.min(current, Math.max(1, Math.ceil((filteredRows.length - 1) / 20))));
        message.success('删除成功');
      }}>
        <Button type="link" size="small" data-e2e-id={`${E2E}-table-delete-btn-${row.phone}`}>删除</Button>
      </Popconfirm>
    ) : null,
  });

  const resetFilters = () => {
    const defaults = getDefaultFilters();
    form.resetFields();
    form.setFieldsValue({ ...defaults, uploadedRange: defaults.uploadedRange ?? undefined });
    setFilters(defaults);
    setPage(1);
  };

  return (
    <Modal title="指定名单注册礼金 - 报表" open={open} onCancel={onClose} width="94%" style={{ top: 20 }}
      zIndex={batchNo ? 1200 : undefined}
      closeIcon={<CloseOutlined data-e2e-id={`${E2E}-close-icon`} />}
      styles={{ body: { maxHeight: '78vh', overflowY: 'auto', padding: 16 } }}
      footer={<div style={{ textAlign: 'right' }}><Button data-e2e-id={`${E2E}-footer-close-btn`} onClick={onClose}>关闭</Button></div>}>
      <div data-e2e-id={`${E2E}-modal`}>
        {batchNo && <div style={{ marginBottom: 16 }}>批次号：{batchNo}</div>}
        <Card style={{ marginBottom: 16 }}>
          <Form form={form} layout="inline" initialValues={getDefaultFilters()} style={{ gap: 10, rowGap: 12, flexWrap: 'wrap' }}
            onFinish={(values: ReportFilters) => { setFilters(values); setPage(1); }}>
            <Form.Item name="uploadedRange" label="上传时间">
              <DatePicker.RangePicker data-e2e-id={`${E2E}-filter-uploaded-range`} showTime format="YYYY-MM-DD HH:mm:ss" style={{ width: 360 }} />
            </Form.Item>
            <Form.Item name="phone" label="手机号">
              <Input data-e2e-id={`${E2E}-filter-phone-input`} allowClear placeholder="请输入手机号" style={{ width: 180 }} />
            </Form.Item>
            <Form.Item name="status" label="派发状态">
              <Select data-e2e-id={`${E2E}-filter-status-select`} style={{ width: 160 }} options={[
                { value: 'all', label: '全部' }, { value: '待注册', label: '待注册' }, { value: '已派发', label: '已派发' },
              ]} />
            </Form.Item>
            <Form.Item>
              <Space>
                <Button data-e2e-id={`${E2E}-filter-query-btn`} type="primary" htmlType="submit" icon={<SearchOutlined />}>查询</Button>
                <Button data-e2e-id={`${E2E}-filter-reset-btn`} icon={<ReloadOutlined />} onClick={resetFilters}>重置</Button>
              </Space>
            </Form.Item>
          </Form>
        </Card>

        <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
          <Col flex="1" style={{ minWidth: 0 }}>
            <Card style={statisticCardStyle}><Statistic data-e2e-id={`${E2E}-summary-members`} title="名单人数" value={stats.members} valueStyle={statisticValueStyle} /></Card>
          </Col>
          <Col flex="1" style={{ minWidth: 0 }}>
            <Card style={statisticCardStyle}><Statistic data-e2e-id={`${E2E}-summary-dispatched`} title="已派发人数" value={stats.dispatched} valueStyle={statisticValueStyle} /></Card>
          </Col>
          <Col flex="1" style={{ minWidth: 0 }}>
            <Card style={statisticCardStyle}><Statistic data-e2e-id={`${E2E}-summary-cash`} title="现金派发总额" value={stats.cash} formatter={() => formatBonusAmount(stats.cash)} valueStyle={statisticValueStyle} /></Card>
          </Col>
        </Row>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
            <Space wrap>
              <Button data-e2e-id={`${E2E}-toolbar-export-btn`} icon={<DownloadOutlined />} onClick={() => downloadCsv(filteredRows)}>导出</Button>
            </Space>
            <Space>
              <Tooltip title="刷新">
                <Button data-e2e-id={`${E2E}-toolbar-refresh-btn`} aria-label="刷新" icon={<ReloadOutlined />} onClick={() => {
                  setFilters((current) => ({ ...current }));
                  message.success('列表已刷新');
                }} />
              </Tooltip>
            </Space>
          </div>
          <Table data-e2e-id={`${E2E}-table`} columns={columns} dataSource={filteredRows} rowKey="phone" size="small" scroll={{ x: 1575 }}
            onRow={(row) => ({ 'data-e2e-id': `${E2E}-table-row-${row.phone}` } as React.HTMLAttributes<HTMLTableRowElement>)}
            pagination={{ current: page, pageSize: 20, showSizeChanger: false, onChange: setPage, showTotal: (total) => `共 ${total} 笔`,
              itemRender: (pageNumber, type, originalElement) => <span data-e2e-id={`${E2E}-pagination-${type}-${pageNumber}`}>{originalElement}</span>,
            }} />
        </Card>
      </div>
    </Modal>
  );
}
