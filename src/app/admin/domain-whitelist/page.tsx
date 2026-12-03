'use client';

import React, { useMemo, useRef, useState } from 'react';
import dayjs from 'dayjs';
import {
  Button,
  Card,
  Checkbox,
  Dropdown,
  Form,
  Input,
  Modal,
  Popconfirm,
  Popover,
  Radio,
  Select,
  Space,
  Switch,
  Table,
  Tooltip,
  Typography,
  message,
} from 'antd';
import {
  ColumnHeightOutlined,
  HistoryOutlined,
  InfoCircleOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import type { ColumnsType, TableProps } from 'antd/es/table';
import {
  initialDomainWhitelistChangeLogs,
  initialDomainWhitelistRecords,
  type DomainWhitelistAction,
  type DomainWhitelistChangeLog,
  type DomainWhitelistRecord,
  type DomainWhitelistSite,
  type DomainWhitelistStatus,
} from '@/data/domainWhitelistData';

const { Title, Text } = Typography;
const operator = 'admin_darren';

interface FilterState {
  domain?: string;
  site: DomainWhitelistSite | 'all';
  status: DomainWhitelistStatus | 'all';
}

interface DomainFormValues {
  domain: string;
  site: DomainWhitelistSite;
  enabled: boolean;
  remark?: string;
}

const defaultFilters: FilterState = { site: 'all', status: 'all' };
const columnOptions = [
  { value: 'id', label: '序號' },
  { value: 'domain', label: '網域' },
  { value: 'site', label: '站點' },
  { value: 'remark', label: '備註' },
  { value: 'status', label: '狀態' },
  { value: 'updatedBy', label: '更新人' },
  { value: 'updatedAt', label: '更新時間' },
  { value: 'actions', label: '操作' },
];

const historyColumns: ColumnsType<DomainWhitelistChangeLog> = [
  { title: '時間', dataIndex: 'time', width: 170 },
  { title: '操作人', dataIndex: 'operator', width: 130 },
  { title: '動作', dataIndex: 'action', width: 70 },
  { title: '網域', dataIndex: 'domain', width: 230 },
  { title: '變更內容', dataIndex: 'changes', width: 260 },
];

export default function DomainWhitelistPage() {
  const [filterForm] = Form.useForm<FilterState>();
  const [editForm] = Form.useForm<DomainFormValues>();
  const [records, setRecords] = useState<DomainWhitelistRecord[]>(initialDomainWhitelistRecords);
  const [logs, setLogs] = useState<DomainWhitelistChangeLog[]>(initialDomainWhitelistChangeLogs);
  const [filters, setFilters] = useState<FilterState>(defaultFilters);
  const [editingRecord, setEditingRecord] = useState<DomainWhitelistRecord | null>(null);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editOpenCount, setEditOpenCount] = useState(0);
  const [historyModalOpen, setHistoryModalOpen] = useState(false);
  const [tableSize, setTableSize] = useState<TableProps<DomainWhitelistRecord>['size']>('large');
  const [visibleColumns, setVisibleColumns] = useState(columnOptions.map((column) => column.value));
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const nextRecordId = useRef(Math.max(...initialDomainWhitelistRecords.map((record) => record.id)) + 1);
  const nextLogId = useRef(Math.max(...initialDomainWhitelistChangeLogs.map((log) => log.id)) + 1);

  const filteredRecords = useMemo(() => records.filter((record) => {
    if (filters.domain && !record.domain.includes(filters.domain.trim().toLowerCase())) return false;
    if (filters.site !== 'all' && record.site !== filters.site) return false;
    if (filters.status !== 'all' && record.status !== filters.status) return false;
    return true;
  }), [filters, records]);

  const sortedLogs = useMemo(() => [...logs].sort((a, b) => (
    b.time.localeCompare(a.time) || b.id - a.id
  )), [logs]);

  const appendLog = (action: DomainWhitelistAction, domain: string, changes: string, time: string) => {
    const entry: DomainWhitelistChangeLog = {
      id: nextLogId.current++, time, operator, action, domain, changes,
    };
    setLogs((previous) => [entry, ...previous]);
  };

  const openEditor = (record?: DomainWhitelistRecord) => {
    setEditingRecord(record ?? null);
    setEditOpenCount((count) => count + 1);
    setEditModalOpen(true);
  };

  const saveRecord = (values: DomainFormValues) => {
    const time = dayjs().format('YYYY-MM-DD HH:mm:ss');
    const record: DomainWhitelistRecord = {
      id: editingRecord?.id ?? nextRecordId.current++,
      domain: editingRecord?.domain ?? values.domain.trim().toLowerCase(),
      site: values.site,
      status: values.enabled ? '啟用' : '停用',
      remark: values.remark ?? '',
      updatedBy: operator,
      updatedAt: time,
    };

    if (editingRecord) {
      const changes: string[] = [];
      if (editingRecord.site !== record.site) changes.push(`站點：${editingRecord.site} → ${record.site}`);
      if (editingRecord.status !== record.status) changes.push(`狀態：${editingRecord.status} → ${record.status}`);
      if (editingRecord.remark !== record.remark) {
        changes.push(`備註：${editingRecord.remark || '（空白）'} → ${record.remark || '（空白）'}`);
      }
      setRecords((previous) => previous.map((item) => item.id === record.id ? record : item));
      appendLog('編輯', record.domain, changes.join('；') || '資料未變更', time);
    } else {
      setRecords((previous) => [record, ...previous]);
      appendLog('新增', record.domain, `站點：${record.site}；狀態：${record.status}；備註：${record.remark || '（空白）'}`, time);
      setCurrentPage(1);
    }
    setEditModalOpen(false);
    message.success(editingRecord ? '網域已更新' : '網域已新增');
  };

  const confirmStatusChange = (record: DomainWhitelistRecord, enabled: boolean) => {
    const status: DomainWhitelistStatus = enabled ? '啟用' : '停用';
    Modal.confirm({
      title: `確定${status} ${record.domain}？`,
      content: enabled ? undefined : '停用後該網域的未 KYC 會員將無法存款與進入遊戲。',
      okText: '確定',
      cancelText: '取消',
      onOk: () => {
        const time = dayjs().format('YYYY-MM-DD HH:mm:ss');
        setRecords((previous) => previous.map((item) => item.id === record.id
          ? { ...item, status, updatedBy: operator, updatedAt: time }
          : item));
        appendLog(status, record.domain, `狀態：${record.status} → ${status}`, time);
        message.success(`網域已${status}`);
      },
    });
  };

  const deleteRecord = (record: DomainWhitelistRecord) => {
    setRecords((previous) => previous.filter((item) => item.id !== record.id));
    appendLog('刪除', record.domain, `刪除網域；站點：${record.site}；狀態：${record.status}；備註：${record.remark || '（空白）'}`, dayjs().format('YYYY-MM-DD HH:mm:ss'));
    message.success('網域已刪除');
  };

  const columns: ColumnsType<DomainWhitelistRecord> = [
    { title: '序號', key: 'id', dataIndex: 'id', width: 70 },
    {
      title: '網域', key: 'domain', dataIndex: 'domain', width: 280,
      render: (value: string) => <span style={{ fontFamily: 'monospace' }}>{value}</span>,
    },
    { title: '站點', key: 'site', dataIndex: 'site', width: 100 },
    { title: '備註', key: 'remark', dataIndex: 'remark', width: 200 },
    {
      title: '狀態', key: 'status', dataIndex: 'status', width: 100,
      render: (value: DomainWhitelistStatus, record) => (
        <Switch
          checked={value === '啟用'}
          checkedChildren="啟用"
          unCheckedChildren="停用"
          onChange={(enabled) => confirmStatusChange(record, enabled)}
          data-e2e-id={`domain-whitelist-switch-${record.id}`}
        />
      ),
    },
    { title: '更新人', key: 'updatedBy', dataIndex: 'updatedBy', width: 140 },
    {
      title: '更新時間', key: 'updatedAt', dataIndex: 'updatedAt', width: 180,
      sorter: (a, b) => dayjs(a.updatedAt).valueOf() - dayjs(b.updatedAt).valueOf(),
    },
    {
      title: '操作', key: 'actions', width: 140,
      render: (_value: unknown, record) => (
        <Space size={0}>
          <Button type="link" onClick={() => openEditor(record)} data-e2e-id={`domain-whitelist-edit-${record.id}`}>
            編輯
          </Button>
          <Popconfirm title={`確定刪除 ${record.domain}？`} onConfirm={() => deleteRecord(record)} okText="確定" cancelText="取消">
            <Button type="link" danger data-e2e-id={`domain-whitelist-delete-${record.id}`}>刪除</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div data-e2e-id="domain-whitelist-page">
      <div style={{ marginBottom: 16 }}>
        <Space align="center" size={8}>
          <Title level={4} style={{ margin: 0 }}>白名單控制</Title>
          <Tooltip title={(
            <>
              <div>會員從白名單網域進站時，未通過 KYC 也可存款、進入遊戲、領取紅利。</div>
              <div>提款不受白名單影響；風控、黑名單、自我封禁與手動功能鎖照常生效。</div>
              <div>比對方式：請求網域包含白名單字串即命中。</div>
            </>
          )} styles={{ root: { maxWidth: 560 } }}>
            <InfoCircleOutlined aria-label="白名單規則" tabIndex={0} style={{ fontSize: 14, color: '#8c8c8c' }} />
          </Tooltip>
        </Space>
        <div><Text type="secondary">系統 / 白名單控制</Text></div>
      </div>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Form
          form={filterForm}
          layout="inline"
          initialValues={defaultFilters}
          style={{ gap: 8, rowGap: 12, flexWrap: 'wrap' }}
          onFinish={(values: FilterState) => { setFilters(values); setCurrentPage(1); }}
        >
          <Form.Item name="domain" label="網域">
            <Input placeholder="請輸入網域" allowClear style={{ width: 260 }} />
          </Form.Item>
          <Form.Item name="site" label="站點">
            <Select style={{ width: 130 }} options={[
              { value: 'all', label: '全部' },
              { value: 'Filbet', label: 'Filbet' },
              { value: 'Filplay', label: 'Filplay' },
            ]} />
          </Form.Item>
          <Form.Item name="status" label="狀態">
            <Select style={{ width: 120 }} options={[
              { value: 'all', label: '全部' },
              { value: '啟用', label: '啟用' },
              { value: '停用', label: '停用' },
            ]} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button type="primary" htmlType="submit" icon={<SearchOutlined />} data-e2e-id="domain-whitelist-query-btn">查詢</Button>
              <Button icon={<ReloadOutlined />} onClick={() => {
                filterForm.resetFields();
                setFilters(defaultFilters);
                setCurrentPage(1);
              }} data-e2e-id="domain-whitelist-reset-btn">重置</Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <Card size="small">
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
          <Space wrap>
            <Button type="primary" icon={<PlusOutlined />} onClick={() => openEditor()} data-e2e-id="domain-whitelist-add-btn">新增網域</Button>
            <Button icon={<HistoryOutlined />} onClick={() => setHistoryModalOpen(true)} data-e2e-id="domain-whitelist-history-btn">變更紀錄</Button>
          </Space>
          <Space>
            <Tooltip title="刷新">
              <Button aria-label="刷新" icon={<ReloadOutlined />} onClick={() => {
                setFilters((previous) => ({ ...previous }));
                message.success('列表已刷新');
              }} />
            </Tooltip>
            <Dropdown trigger={['click']} menu={{
              selectable: true,
              selectedKeys: [tableSize ?? 'large'],
              items: [
                { key: 'large', label: '默認' },
                { key: 'middle', label: '中等' },
                { key: 'small', label: '緊湊' },
              ],
              onClick: ({ key }) => {
                if (key === 'large' || key === 'middle' || key === 'small') setTableSize(key);
              },
            }}>
              <Tooltip title="列高"><Button aria-label="列高" icon={<ColumnHeightOutlined />} /></Tooltip>
            </Dropdown>
            <Popover title="欄位設定" trigger="click" placement="bottomRight" content={(
              <Checkbox.Group value={visibleColumns} onChange={setVisibleColumns}>
                <Space direction="vertical">
                  {columnOptions.map((column) => <Checkbox key={column.value} value={column.value}>{column.label}</Checkbox>)}
                </Space>
              </Checkbox.Group>
            )}>
              <Tooltip title="欄位設定"><Button aria-label="欄位設定" icon={<SettingOutlined />} /></Tooltip>
            </Popover>
          </Space>
        </div>
        <Table
          rowKey="id"
          columns={columns.filter((column) => visibleColumns.includes(String(column.key)))}
          dataSource={filteredRecords}
          size={tableSize}
          scroll={{ x: 1210 }}
          pagination={{
            current: Math.min(currentPage, Math.max(1, Math.ceil(filteredRecords.length / pageSize))),
            pageSize,
            onChange: (page, size) => { setCurrentPage(page); setPageSize(size); },
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 條`,
            pageSizeOptions: ['10', '20', '50', '100'],
          }}
          data-e2e-id="domain-whitelist-table"
        />
      </Card>

      <Modal
        title={editingRecord ? '編輯網域' : '新增網域'}
        open={editModalOpen}
        onCancel={() => setEditModalOpen(false)}
        onOk={() => editForm.submit()}
        okText="儲存"
        cancelText="取消"
        width={520}
        destroyOnClose
        data-e2e-id="domain-whitelist-edit-modal"
      >
        <Form
          key={`${editingRecord?.id ?? 'new'}-${editOpenCount}`}
          form={editForm}
          layout="vertical"
          onFinish={saveRecord}
          preserve={false}
          initialValues={editingRecord ? {
            domain: editingRecord.domain,
            site: editingRecord.site,
            enabled: editingRecord.status === '啟用',
            remark: editingRecord.remark,
          } : { enabled: true }}
        >
          <Form.Item name="domain" label="網域" validateFirst rules={[
            { required: true, whitespace: true, message: '請輸入網域' },
            {
              validator: async (_rule, value: string) => {
                const domain = value.trim().toLowerCase();
                if (/https?:\/\/|\/|\s/.test(domain)) throw new Error('請只填網域，不含 http:// 與路徑');
                if (domain.length < 4) throw new Error('網域至少需 4 個字元');
                if (records.some((record) => record.id !== editingRecord?.id && record.domain === domain)) {
                  throw new Error('此網域已在白名單中');
                }
              },
            },
          ]}>
            <Input placeholder="例如：filplay.com" disabled={!!editingRecord} />
          </Form.Item>
          <Form.Item name="site" label="站點" rules={[{ required: true, message: '請選擇站點' }]}>
            <Radio.Group options={['Filbet', 'Filplay']} />
          </Form.Item>
          <Form.Item name="enabled" label="狀態" valuePropName="checked">
            <Switch checkedChildren="啟用" unCheckedChildren="停用" />
          </Form.Item>
          <Form.Item name="remark" label="備註" rules={[{ max: 100, message: '備註最多 100 個字元' }]}>
            <Input.TextArea rows={3} maxLength={100} showCount />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="變更紀錄"
        open={historyModalOpen}
        onCancel={() => setHistoryModalOpen(false)}
        footer={null}
        width={860}
        data-e2e-id="domain-whitelist-history-modal"
      >
        <Table
          rowKey="id"
          columns={historyColumns}
          dataSource={sortedLogs}
          scroll={{ x: 860 }}
          pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (total) => `共 ${total} 條` }}
          size="small"
        />
      </Modal>
    </div>
  );
}
