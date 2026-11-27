'use client';

import { useState } from 'react';
import { Button, Card, Descriptions, Form, Input, InputNumber, Modal, Space, Table, Tooltip, message } from 'antd';
import { HistoryOutlined, InfoCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  appendMemberBetLimitLog, getMemberBetLimit, getMemberBetLimitLogs, setMemberBetLimit,
  type MemberBetLimitAction, type MemberBetLimitLog, type MemberBetLimitSource,
} from '@/data/mockData';

const sourceLabels: Record<MemberBetLimitSource, string> = { member: '會員', admin: '後台' };
const actionLabels: Record<MemberBetLimitAction, string> = { set: '設定', modify: '修改', cancel: '取消' };
const formatAmount = (amount: number | null) => amount === null
  ? '-'
  : `₱${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const logColumns: ColumnsType<MemberBetLimitLog> = [
  { title: '時間', dataIndex: 'createdAt', width: 180 },
  { title: '來源', dataIndex: 'source', width: 80, render: (source: MemberBetLimitSource) => sourceLabels[source] },
  { title: '操作人', dataIndex: 'operator', width: 180 },
  { title: '操作', dataIndex: 'action', width: 80, render: (action: MemberBetLimitAction) => actionLabels[action] },
  { title: '修改前', dataIndex: 'beforeAmount', width: 140, render: formatAmount },
  { title: '修改後', dataIndex: 'afterAmount', width: 140, render: formatAmount },
  {
    title: '原因',
    dataIndex: 'reason',
    onCell: () => ({ style: { whiteSpace: 'normal', overflowWrap: 'anywhere' } }),
    render: (reason: string) => reason || '-',
  },
];

interface BetLimitFormValues {
  amount?: number;
  reason: string;
}

export default function MemberBetLimitCards({ uid, operator }: { uid: string; operator: string }) {
  const [limit, setLimit] = useState(() => ({ ...getMemberBetLimit(uid) }));
  const [logs, setLogs] = useState(() => [...getMemberBetLimitLogs(uid)]);
  const [mode, setMode] = useState<MemberBetLimitAction | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [logPage, setLogPage] = useState(1);
  const [form] = Form.useForm<BetLimitFormValues>();
  const isSet = limit.amount !== null;

  const openModal = (nextMode: MemberBetLimitAction) => {
    form.resetFields();
    form.setFieldsValue({ amount: nextMode === 'modify' ? limit.amount ?? undefined : undefined, reason: '' });
    setMode(nextMode);
  };

  const save = (values: BetLimitFormValues) => {
    if (!mode) return;
    const amount = mode === 'cancel' ? null : values.amount!;
    // 固定以 GMT+8 顯示，不受操作人電腦時區影響；後台無當日修改鎖。
    const updatedAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
    const next = { uid, amount, source: 'admin' as const, updatedAt };
    const log: MemberBetLimitLog = {
      id: `bet-limit-${uid}-${crypto.randomUUID()}`,
      uid,
      createdAt: updatedAt,
      source: 'admin',
      operator,
      action: mode,
      beforeAmount: getMemberBetLimit(uid).amount,
      afterAmount: amount,
      reason: values.reason.trim(),
    };
    setMemberBetLimit(uid, next);
    appendMemberBetLimitLog(uid, log);
    setLimit(next);
    setLogs([...getMemberBetLimitLogs(uid)]);
    setLogPage(1);
    setMode(null);
    message.success(mode === 'cancel' ? '已取消每日投注上限' : `每日投注上限已${actionLabels[mode]}`);
  };

  return (
    <>
      <Card
        data-e2e-id="member-detail-bet-limit-card"
        size="small"
        title={(
          <Space size={6}>
            每日投注上限
            <Tooltip title="會員設定後當日不可修改；後台修改不受此限制，立即生效">
              <InfoCircleOutlined tabIndex={0} aria-label="每日投注上限設定說明" style={{ color: '#999' }} />
            </Tooltip>
          </Space>
        )}
        extra={(
          <Space>
            <Button data-e2e-id="member-detail-bet-limit-log-btn" size="small" icon={<HistoryOutlined />} onClick={() => setLogOpen(true)}>變更紀錄</Button>
            {isSet ? (
              <>
                <Button data-e2e-id="member-detail-bet-limit-edit-btn" size="small" onClick={() => openModal('modify')}>修改</Button>
                <Button data-e2e-id="member-detail-bet-limit-cancel-btn" size="small" danger onClick={() => openModal('cancel')}>取消上限</Button>
              </>
            ) : (
              <Button data-e2e-id="member-detail-bet-limit-set-btn" size="small" type="primary" onClick={() => openModal('set')}>設定</Button>
            )}
          </Space>
        )}
      >
        <Descriptions size="small" bordered column={{ xs: 1, sm: 2, md: 2, lg: 4 }}>
          <Descriptions.Item label="狀態">{isSet ? '已設定' : '未設定'}</Descriptions.Item>
          <Descriptions.Item label="每日上限">{formatAmount(limit.amount)}</Descriptions.Item>
          <Descriptions.Item label="設定來源">{limit.source ? sourceLabels[limit.source] : '-'}</Descriptions.Item>
          <Descriptions.Item label="最後設定時間">{limit.updatedAt ?? '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Modal
        data-e2e-id="member-detail-bet-limit-log-modal"
        title="每日投注上限變更紀錄"
        width={1000}
        footer={null}
        open={logOpen}
        onCancel={() => setLogOpen(false)}
      >
        <Table<MemberBetLimitLog>
          data-e2e-id="member-detail-bet-limit-log-table"
          rowKey="id"
          size="small"
          columns={logColumns}
          dataSource={[...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
          pagination={{ current: logPage, onChange: setLogPage, pageSize: 10, showSizeChanger: false, showTotal: total => `共 ${total} 筆` }}
        />
      </Modal>

      <Modal
        data-e2e-id="member-detail-bet-limit-modal"
        title={mode === 'cancel' ? '取消每日投注上限' : `${mode === 'modify' ? '修改' : '設定'}每日投注上限`}
        open={mode !== null}
        onCancel={() => setMode(null)}
        onOk={() => form.submit()}
        okText={mode === 'cancel' ? '確認取消上限' : '儲存'}
        cancelText="取消"
        okButtonProps={{ danger: mode === 'cancel' }}
      >
        <Form form={form} layout="vertical" onFinish={save}>
          {mode !== 'cancel' && (
            <Form.Item
              name="amount"
              label="每日上限"
              rules={[
                { required: true, message: '請輸入每日上限' },
                { type: 'number', min: 0.01, message: '每日上限須大於 0' },
              ]}
            >
              <InputNumber<number>
                prefix="₱"
                min={0.01}
                precision={2}
                step={0.01}
                style={{ width: '100%' }}
                formatter={(value, { userTyping, input }) => {
                  const text = userTyping ? input : value == null ? '' : Number(value).toFixed(2);
                  const [integer, decimal] = text.replace(/,/g, '').split('.');
                  return `${integer.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}${decimal === undefined ? '' : `.${decimal}`}`;
                }}
                parser={value => Number(value?.replace(/,/g, '') ?? '')}
              />
            </Form.Item>
          )}
          <Form.Item name="reason" label="原因" rules={[
            { required: true, whitespace: true, message: '請輸入原因' },
            { max: 200, message: '原因最多 200 字' },
          ]}>
            <Input.TextArea rows={3} maxLength={200} showCount />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
