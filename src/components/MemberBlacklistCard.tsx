'use client';

import { cloneElement, isValidElement, useState, type ReactElement } from 'react';
import { Button, Card, Descriptions, Form, Input, Modal, Space, Table, Tooltip, Typography, message } from 'antd';
import { HistoryOutlined, InfoCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  appendMemberBlacklistLog, getMemberBlacklist, getMemberBlacklistLogs, setMemberBlacklist,
  type MemberBlacklist, type MemberBlacklistAction, type MemberBlacklistLog, type MemberBlacklistSource,
} from '@/data/mockData';

const sourceLabels: Record<MemberBlacklistSource, string> = {
  ndrp: 'NDRP 自動', kyc_final: 'KYC 終審拒絕', manual: '後台人工',
};
const actionLabels: Record<MemberBlacklistAction, string> = { add: '加入', remove: '解除' };

const logColumns: ColumnsType<MemberBlacklistLog> = [
  { title: '時間', dataIndex: 'createdAt', width: 180 },
  { title: '操作', dataIndex: 'action', width: 70, render: (action: MemberBlacklistAction) => actionLabels[action] },
  { title: '來源', dataIndex: 'source', width: 130, render: (source: MemberBlacklistSource) => sourceLabels[source] },
  { title: '操作人', dataIndex: 'operator', width: 180 },
  { title: 'NDRP 查詢結果', dataIndex: 'ndrpQueryResult', width: 140, render: (result: MemberBlacklistLog['ndrpQueryResult']) => result ?? '-' },
  {
    title: '原因',
    dataIndex: 'reason',
    onCell: () => ({ style: { whiteSpace: 'normal', overflowWrap: 'anywhere' } }),
    render: (reason: string) => reason || '-',
  },
];

interface BlacklistFormValues {
  reason: string;
  googleCode: string;
}

export default function MemberBlacklistCard({ uid, operator, onChange }: {
  uid: string;
  operator: string;
  onChange: (banned: boolean) => void;
}) {
  const [blacklist, setBlacklist] = useState(() => ({ ...getMemberBlacklist(uid) }));
  const [logs, setLogs] = useState(() => [...getMemberBlacklistLogs(uid)]);
  const [mode, setMode] = useState<MemberBlacklistAction | null>(null);
  const [logOpen, setLogOpen] = useState(false);
  const [logPage, setLogPage] = useState(1);
  const [ndrpResult, setNdrpResult] = useState<boolean | null>(null);
  const [form] = Form.useForm<BlacklistFormValues>();
  const needsNdrpQuery = mode === 'remove' && blacklist.source === 'ndrp';
  const removalBlocked = needsNdrpQuery && ndrpResult !== false;

  const openModal = (nextMode: MemberBlacklistAction) => {
    form.resetFields();
    setNdrpResult(null);
    setMode(nextMode);
  };

  const save = (values: BlacklistFormValues) => {
    if (!mode || removalBlocked) return;
    const source = mode === 'add' ? 'manual' : blacklist.source;
    if (!source) return;
    const banned = mode === 'add';
    // 與每日投注上限相同：固定 GMT+8，不受操作人電腦時區影響。
    const updatedAt = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
    const next: MemberBlacklist = { ...blacklist, banned, source: banned ? source : null, updatedAt, operator };
    const log: MemberBlacklistLog = {
      id: `blacklist-${uid}-${crypto.randomUUID()}`,
      uid,
      createdAt: updatedAt,
      action: mode,
      source,
      operator,
      ndrpQueryResult: needsNdrpQuery ? '未命中' : null,
      reason: values.reason.trim(),
    };
    setMemberBlacklist(uid, next);
    appendMemberBlacklistLog(uid, log);
    setBlacklist(next);
    setLogs([...getMemberBlacklistLogs(uid)]);
    setLogPage(1);
    onChange(banned);
    setMode(null);
    message.success(banned ? '已加入黑名單' : '已解除黑名單');
  };

  return (
    <>
      <Card
        data-e2e-id="member-detail-blacklist-card"
        size="small"
        title={(
          <Space size={6}>
            黑名單
            <Tooltip title="鎖定登入、存款、提款、投注。來源：NDRP 自動、KYC 終審拒絕、後台人工">
              <InfoCircleOutlined data-e2e-id="member-detail-blacklist-info" tabIndex={0} aria-label="黑名單說明" style={{ color: '#999' }} />
            </Tooltip>
          </Space>
        )}
        extra={(
          <Space>
            <Button data-e2e-id="member-detail-blacklist-log-btn" size="small" icon={<HistoryOutlined />} onClick={() => setLogOpen(true)}>變更紀錄</Button>
            {blacklist.banned ? (
              <Button data-e2e-id="member-detail-blacklist-remove-btn" size="small" onClick={() => openModal('remove')}>解除黑名單</Button>
            ) : (
              <Button data-e2e-id="member-detail-blacklist-add-btn" size="small" danger onClick={() => openModal('add')}>加入黑名單</Button>
            )}
          </Space>
        )}
      >
        <Descriptions size="small" bordered column={{ xs: 1, sm: 2, md: 2, lg: 4 }}>
          <Descriptions.Item label="狀態">{blacklist.banned ? '是' : '否'}</Descriptions.Item>
          <Descriptions.Item label="來源">{blacklist.banned && blacklist.source ? sourceLabels[blacklist.source] : '-'}</Descriptions.Item>
          <Descriptions.Item label="最後異動時間">{blacklist.updatedAt ?? '-'}</Descriptions.Item>
          <Descriptions.Item label="最後操作人">{blacklist.operator ?? '-'}</Descriptions.Item>
        </Descriptions>
      </Card>

      <Modal
        data-e2e-id="member-detail-blacklist-log-modal"
        title="黑名單變更紀錄"
        width={1000}
        footer={null}
        open={logOpen}
        onCancel={() => setLogOpen(false)}
        closable={{ 'aria-label': '關閉黑名單變更紀錄', ...{ 'data-e2e-id': 'member-detail-blacklist-log-close-btn' } }}
      >
        <Table<MemberBlacklistLog>
          data-e2e-id="member-detail-blacklist-log-table"
          rowKey="id"
          size="small"
          columns={logColumns}
          dataSource={[...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))}
          pagination={{
            current: logPage,
            onChange: setLogPage,
            pageSize: 10,
            showSizeChanger: false,
            showTotal: total => `共 ${total} 筆`,
            itemRender: (page, type, element) => isValidElement(element)
              ? cloneElement(element as ReactElement<Record<string, unknown>>, { 'data-e2e-id': `member-detail-blacklist-log-page-${type}-${page}` })
              : element,
          }}
        />
      </Modal>

      <Modal
        data-e2e-id="member-detail-blacklist-modal"
        title={mode === 'remove' ? '解除黑名單' : '加入黑名單'}
        open={mode !== null}
        onCancel={() => setMode(null)}
        closable={{ 'aria-label': '關閉黑名單操作', ...{ 'data-e2e-id': 'member-detail-blacklist-close-btn' } }}
        onOk={() => form.submit()}
        okText={mode === 'remove' ? '確認解除' : '確認加入'}
        cancelText="取消"
        okButtonProps={{ danger: mode === 'add', disabled: removalBlocked, ...{ 'data-e2e-id': 'member-detail-blacklist-confirm-btn' } }}
        cancelButtonProps={{ ...{ 'data-e2e-id': 'member-detail-blacklist-cancel-btn' } }}
      >
        {mode === 'remove' && (
          <Space direction="vertical" size={12} style={{ width: '100%', marginBottom: 12 }}>
            <div>來源：{blacklist.source ? sourceLabels[blacklist.source] : '-'}</div>
            {needsNdrpQuery && (
              <Space wrap>
                <span>NDRP 重新查詢</span>
                <Button data-e2e-id="member-detail-blacklist-ndrp-query-btn" size="small" onClick={() => setNdrpResult(getMemberBlacklist(uid).ndrpStillListed)}>查詢</Button>
                {ndrpResult !== null && (
                  <Typography.Text data-e2e-id="member-detail-blacklist-ndrp-result" type={ndrpResult ? 'danger' : undefined}>
                    {ndrpResult ? '仍在名單上，不可解除' : '未命中'}
                  </Typography.Text>
                )}
              </Space>
            )}
          </Space>
        )}
        <Typography.Paragraph type="secondary">
          {mode === 'remove'
            ? blacklist.source === 'ndrp' || blacklist.source === 'kyc_final'
              ? '解除後 KYC 維持 Rejected，會員須重送 KYC，重送時系統會再查 NDRP。'
              : '解除後 KYC 狀態不變。'
            : '加入後會員立即被強制登出，KYC 狀態不變。'}
        </Typography.Paragraph>
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item name="reason" label="原因" rules={[
            { required: true, whitespace: true, message: '請輸入原因' },
            { max: 200, message: '原因最多 200 字' },
          ]}>
            <Input.TextArea data-e2e-id="member-detail-blacklist-reason-input" rows={3} maxLength={200} showCount />
          </Form.Item>
          <Form.Item name="googleCode" label="Google 驗證碼" rules={[
            { required: true, message: '請輸入 Google 驗證碼' },
            { pattern: /^\d{6}$/, message: 'Google 驗證碼須為 6 位數字' },
          ]}>
            <Input data-e2e-id="member-detail-blacklist-google-code-input" inputMode="numeric" maxLength={6} autoComplete="off" />
          </Form.Item>
        </Form>
      </Modal>
    </>
  );
}
