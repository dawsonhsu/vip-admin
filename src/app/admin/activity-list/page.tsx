'use client';

import React, { useEffect, useMemo, useReducer, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Button,
  Card,
  DatePicker,
  Form,
  Input,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import {
  DownloadOutlined,
  EditOutlined,
  ReloadOutlined,
  SearchOutlined,
  SendOutlined,
  SettingOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import {
  activeActivities,
  inactiveActivities,
  vipTasks,
  activityTypes,
  updaters,
  type ActivityRecord,
  type VipTaskRecord,
} from '@/data/activityListData';
import FreeBetConfigModal from '@/components/FreeBetConfigModal';
import FreeBetReportModal from '@/components/FreeBetReportModal';
import NewMemberTriDepositConfigModal from '@/components/NewMemberTriDepositConfigModal';
import NewMemberTriDepositReportModal from '@/components/NewMemberTriDepositReportModal';
import VipCheckinConfigModal from '@/components/VipCheckinConfigModal';
import DailyCumulativeConfigModal from '@/components/DailyCumulativeConfigModal';
import KycFreespinConfigModal from '@/components/KycFreespinConfigModal';
import DailyMultiDepositConfigModal from '@/components/DailyMultiDepositConfigModal';
import ReactivationMysteryBoxConfigModal from '@/components/ReactivationMysteryBoxConfigModal';
import ReactivationMysteryBoxGrantModal from '@/components/ReactivationMysteryBoxGrantModal';
import ReactivationMysteryBoxReportModal from '@/components/ReactivationMysteryBoxReportModal';
import CashbackConfigModal from '@/components/CashbackConfigModal';
import LossRebateConfigModal from '@/components/LossRebateConfigModal';
import LossRebateReportModal from '@/components/LossRebateReportModal';
import ProviderLeaderboardConfigModal from '@/components/ProviderLeaderboardConfigModal';
import ProviderLeaderboardReportModal from '@/components/ProviderLeaderboardReportModal';
import AppLoginRewardConfigModal from '@/components/AppLoginRewardConfigModal';
import AppLoginRewardReportModal from '@/components/AppLoginRewardReportModal';
import PhoneListRegBonusConfigModal from '@/components/PhoneListRegBonusConfigModal';
import PhoneListRegBonusGrantModal from '@/components/PhoneListRegBonusGrantModal';
import PhoneListRegBonusReportModal from '@/components/PhoneListRegBonusReportModal';
import PhoneListRegBonusUploadLogModal from '@/components/PhoneListRegBonusUploadLogModal';
import { initialPhoneBonusUploadState, phoneBonusTimestamp, phoneBonusUploadReducer, type PhoneBonusSourceRow } from '@/data/phoneListRegBonusData';

// 识别哪些活动是 FreeBet 类型（可拆独立配置 + 报表）
const FREEBET_ACTIVITY_IDS = new Set<number>([29]);
const NEW_MEMBER_TRI_DEPOSIT_ID = 30;
const RECALL_MYSTERY_BOX_ID = 31;
const VIP_CHECKIN_ID = 25;
const DAILY_CUMULATIVE_ID = 13;
const KYC_FREESPIN_ID = 19;
const DAILY_MULTI_DEPOSIT_ID = 22;
const CASHBACK_ID = 32;
const LOSS_REBATE_ID = 33;
const PROVIDER_LEADERBOARD_ID = 34;
const APP_LOGIN_REWARD_ID = 35;
const PHONE_LIST_REG_BONUS_ID = 36;

const { Title, Text } = Typography;
const { RangePicker } = DatePicker;

const statusTag = (status: '进行中' | '关闭') =>
  status === '进行中' ? (
    <Tag color="success">进行中</Tag>
  ) : (
    <Tag color="default">关闭</Tag>
  );

function ActivityTable({ data }: { data: ActivityRecord[] }) {
  const router = useRouter();
  const [form] = Form.useForm();
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [freebetConfigOpen, setFreebetConfigOpen] = useState(false);
  const [freebetReportOpen, setFreebetReportOpen] = useState(false);
  const [triDepositConfigOpen, setTriDepositConfigOpen] = useState(false);
  const [triDepositReportOpen, setTriDepositReportOpen] = useState(false);
  const [recallMysteryBoxConfigOpen, setRecallMysteryBoxConfigOpen] = useState(false);
  const [recallMysteryBoxGrantOpen, setRecallMysteryBoxGrantOpen] = useState(false);
  const [recallMysteryBoxReportOpen, setRecallMysteryBoxReportOpen] = useState(false);
  const [vipCheckinConfigOpen, setVipCheckinConfigOpen] = useState(false);
  const [dailyCumulativeConfigOpen, setDailyCumulativeConfigOpen] = useState(false);
  const [kycFreespinConfigOpen, setKycFreespinConfigOpen] = useState(false);
  const [dailyMultiDepositConfigOpen, setDailyMultiDepositConfigOpen] = useState(false);
  const [cashbackConfigOpen, setCashbackConfigOpen] = useState(false);
  const [lossRebateConfigOpen, setLossRebateConfigOpen] = useState(false);
  const [lossRebateReportOpen, setLossRebateReportOpen] = useState(false);
  const [providerLeaderboardConfigOpen, setProviderLeaderboardConfigOpen] = useState(false);
  const [providerLeaderboardReportOpen, setProviderLeaderboardReportOpen] = useState(false);
  const [appLoginRewardConfigOpen, setAppLoginRewardConfigOpen] = useState(false);
  const [appLoginRewardReportOpen, setAppLoginRewardReportOpen] = useState(false);
  const [phoneListRegBonusConfigOpen, setPhoneListRegBonusConfigOpen] = useState(false);
  const [phoneListRegBonusGrantOpen, setPhoneListRegBonusGrantOpen] = useState(false);
  const [phoneListRegBonusReportOpen, setPhoneListRegBonusReportOpen] = useState(false);
  const [phoneListRegBonusUploadLogOpen, setPhoneListRegBonusUploadLogOpen] = useState(false);
  const [phoneListRegBonusReportBatch, setPhoneListRegBonusReportBatch] = useState<string | undefined>();
  const [phoneBonusState, dispatchPhoneBonus] = useReducer(phoneBonusUploadReducer, initialPhoneBonusUploadState);
  const hasPendingPhoneBonusUploads = phoneBonusState.pending.length > 0;

  useEffect(() => {
    if (!hasPendingPhoneBonusUploads) return;
    const interval = setInterval(() => dispatchPhoneBonus({ type: 'tick', finishedAt: phoneBonusTimestamp() }), 350);
    return () => clearInterval(interval);
  }, [hasPendingPhoneBonusUploads]);

  const handlePhoneListRegBonusGrant = (source: PhoneBonusSourceRow[]) => {
    dispatchPhoneBonus({ type: 'submit', source, submittedAt: phoneBonusTimestamp() });
  };

  const handleEditConfig = (record: ActivityRecord) => {
    if (record.id === PHONE_LIST_REG_BONUS_ID) {
      setPhoneListRegBonusConfigOpen(true);
      return;
    }
    if (record.id === APP_LOGIN_REWARD_ID) {
      setAppLoginRewardConfigOpen(true);
      return;
    }
    if (record.id === PROVIDER_LEADERBOARD_ID) {
      setProviderLeaderboardConfigOpen(true);
      return;
    }
    if (record.id === LOSS_REBATE_ID) {
      setLossRebateConfigOpen(true);
      return;
    }
    if (record.id === CASHBACK_ID) {
      setCashbackConfigOpen(true);
      return;
    }
    if (FREEBET_ACTIVITY_IDS.has(record.id)) {
      setFreebetConfigOpen(true);
      return;
    }
    if (record.id === NEW_MEMBER_TRI_DEPOSIT_ID) {
      setTriDepositConfigOpen(true);
      return;
    }
    if (record.id === RECALL_MYSTERY_BOX_ID) {
      setRecallMysteryBoxConfigOpen(true);
      return;
    }
    if (record.id === VIP_CHECKIN_ID) {
      setVipCheckinConfigOpen(true);
      return;
    }
    if (record.id === DAILY_CUMULATIVE_ID) {
      setDailyCumulativeConfigOpen(true);
      return;
    }
    if (record.id === KYC_FREESPIN_ID) {
      setKycFreespinConfigOpen(true);
      return;
    }
    if (record.id === DAILY_MULTI_DEPOSIT_ID) {
      setDailyMultiDepositConfigOpen(true);
      return;
    }
    message.info(`编辑活动 #${record.id}: ${record.name}`);
  };

  const handleViewReport = (record: ActivityRecord) => {
    if (record.id === PHONE_LIST_REG_BONUS_ID) {
      setPhoneListRegBonusReportOpen(true);
      return;
    }
    if (record.id === APP_LOGIN_REWARD_ID) {
      setAppLoginRewardReportOpen(true);
      return;
    }
    if (record.id === PROVIDER_LEADERBOARD_ID) {
      setProviderLeaderboardReportOpen(true);
      return;
    }
    if (record.id === LOSS_REBATE_ID) {
      setLossRebateReportOpen(true);
      return;
    }
    if (record.id === CASHBACK_ID) {
      router.push('/admin/cashback-report');
      return;
    }
    if (FREEBET_ACTIVITY_IDS.has(record.id)) {
      setFreebetReportOpen(true);
      return;
    }
    if (record.id === NEW_MEMBER_TRI_DEPOSIT_ID) {
      setTriDepositReportOpen(true);
      return;
    }
    if (record.id === RECALL_MYSTERY_BOX_ID) {
      setRecallMysteryBoxReportOpen(true);
      return;
    }
    message.info(`查看报表 #${record.id}: ${record.name}`);
  };

  const reportLinks = (value: string, record: ActivityRecord) => {
    if (value === '-') return <Text type="secondary">—</Text>;
    return (
      <Space size={4} split={<Text type="secondary">|</Text>}>
        {value.split('|').map((v) => (
          <a key={v} onClick={() => handleViewReport(record)}>
            {v.trim()}
          </a>
        ))}
      </Space>
    );
  };

  const filtered = useMemo(() => {
    return data.filter((item) => {
      if (filters.id && !String(item.id).includes(String(filters.id))) return false;
      if (filters.updatedBy && item.updatedBy !== filters.updatedBy) return false;
      if (filters.status && item.status !== filters.status) return false;
      if (filters.type && item.type !== filters.type) return false;
      return true;
    });
  }, [data, filters]);

  const columns: ColumnsType<ActivityRecord> = [
    {
      title: '活动ID',
      dataIndex: 'id',
      width: 80,
      fixed: 'left',
      sorter: (a, b) => a.id - b.id,
      render: (value) => <Text strong>{value}</Text>,
    },
    { title: '活动类型', dataIndex: 'type', width: 170 },
    {
      title: '活动名称',
      dataIndex: 'name',
      width: 260,
      render: (value, record) => (
        <Space>
          <Text>{value}</Text>
          <Tooltip title="复制名称">
            <Button
              data-e2e-id={`activity-list-table-copy-name-btn-${record.id}`}
              type="text"
              size="small"
              icon={<span style={{ fontSize: 12 }}>📋</span>}
              onClick={() => {
                navigator.clipboard.writeText(value);
                message.success('已复制');
              }}
            />
          </Tooltip>
        </Space>
      ),
    },
    {
      title: '活动状态',
      dataIndex: 'status',
      width: 100,
      render: statusTag,
    },
    {
      title: '活动介绍页EN',
      dataIndex: 'introEN',
      width: 150,
      render: (value) =>
        value === '-' ? (
          <Text type="secondary">—</Text>
        ) : (
          <a href={value} target="_blank" rel="noopener noreferrer">
            {value.length > 20 ? value.substring(0, 20) + '…' : value}
          </a>
        ),
    },
    {
      title: '活动介绍页TA',
      dataIndex: 'introTA',
      width: 150,
      render: (value) =>
        value === '-' ? (
          <Text type="secondary">—</Text>
        ) : (
          <a href={value} target="_blank" rel="noopener noreferrer">
            {value.length > 20 ? value.substring(0, 20) + '…' : value}
          </a>
        ),
    },
    {
      title: '开始时间',
      dataIndex: 'startTime',
      width: 160,
      sorter: (a, b) => a.startTime.localeCompare(b.startTime),
    },
    { title: '结束时间', dataIndex: 'endTime', width: 160 },
    {
      title: '活动循环周期',
      dataIndex: 'cycle',
      width: 110,
      render: (value) =>
        value === '-' ? <Text type="secondary">—</Text> : <Tag>{value}</Tag>,
    },
    {
      title: '结算周期',
      dataIndex: 'settleCycle',
      width: 100,
      render: (value) =>
        value === '-' ? <Text type="secondary">—</Text> : <Tag color="blue">{value}</Tag>,
    },
    {
      title: '实时报表',
      dataIndex: 'report',
      width: 180,
      render: (value, record) => reportLinks(value, record),
    },
    {
      title: '预算上限',
      dataIndex: 'budgetLimit',
      width: 130,
      render: (value) =>
        value === '-' ? <Text type="secondary">—</Text> : <Text strong>{value}</Text>,
    },
    {
      title: '当期实发',
      dataIndex: 'currentPaid',
      width: 140,
      render: (value) => <Text strong>{value}</Text>,
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      width: 170,
      sorter: (a, b) => a.updatedAt.localeCompare(b.updatedAt),
    },
    { title: '更新人', dataIndex: 'updatedBy', width: 180 },
    {
      title: '操作',
      key: 'actions',
      width: 340,
      fixed: 'right',
      render: (_, record) => (
        <Space size={0} split={<span style={{ color: '#d9d9d9' }}>|</span>}>
          <Button
            data-e2e-id={`activity-list-table-edit-config-btn-${record.id}`}
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => handleEditConfig(record)}
          >
            编辑配置
          </Button>
          {(FREEBET_ACTIVITY_IDS.has(record.id) ||
            record.id === NEW_MEMBER_TRI_DEPOSIT_ID ||
            record.id === RECALL_MYSTERY_BOX_ID ||
            record.id === CASHBACK_ID ||
            record.id === LOSS_REBATE_ID ||
            record.id === APP_LOGIN_REWARD_ID ||
            record.id === PHONE_LIST_REG_BONUS_ID ||
            record.id === PROVIDER_LEADERBOARD_ID) && (
            <Button
              data-e2e-id={`activity-list-table-view-report-btn-${record.id}`}
              type="link"
              size="small"
              icon={<BarChartOutlined />}
              onClick={() => handleViewReport(record)}
            >
              查看报表
            </Button>
          )}
          {record.id === RECALL_MYSTERY_BOX_ID && (
            <Button
              data-e2e-id={`activity-list-table-grant-btn-${record.id}`}
              type="link"
              size="small"
              icon={<SendOutlined />}
              onClick={() => setRecallMysteryBoxGrantOpen(true)}
            >
              派發
            </Button>
          )}
          {record.id === PHONE_LIST_REG_BONUS_ID && (
            <Button
              data-e2e-id={`activity-list-table-grant-btn-${record.id}`}
              type="link"
              size="small"
              icon={<SendOutlined />}
              onClick={() => setPhoneListRegBonusGrantOpen(true)}
            >
              上传名单
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" style={{ gap: 8, flexWrap: 'wrap', rowGap: 8 }}>
          <Form.Item name="id" label="活动ID">
            <Input data-e2e-id="activity-list-filter-id-input" placeholder="请输入" allowClear style={{ width: 130 }} />
          </Form.Item>
          <Form.Item name="updatedBy" label="更新人">
            <Select data-e2e-id="activity-list-filter-updated-by-select" placeholder="请选择更新人" allowClear style={{ width: 200 }}>
              {updaters.map((u) => (
                <Select.Option key={u} value={u}>
                  {u}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="status" label="活动状态">
            <Select data-e2e-id="activity-list-filter-status-select" placeholder="请选择" allowClear style={{ width: 120 }}>
              <Select.Option value="进行中">进行中</Select.Option>
              <Select.Option value="关闭">关闭</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="type" label="活动类型">
            <Select data-e2e-id="activity-list-filter-type-select" placeholder="请选择" allowClear style={{ width: 180 }}>
              {activityTypes.map((t) => (
                <Select.Option key={t} value={t}>
                  {t}
                </Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="dateRange" label="更新时间">
            <RangePicker data-e2e-id="activity-list-filter-date-range" style={{ width: 240 }} />
          </Form.Item>
          <Form.Item>
            <Space>
              <Button
                data-e2e-id="activity-list-filter-query-btn"
                type="primary"
                icon={<SearchOutlined />}
                onClick={() => setFilters(form.getFieldsValue())}
              >
                查询
              </Button>
              <Button
                data-e2e-id="activity-list-filter-reset-btn"
                icon={<ReloadOutlined />}
                onClick={() => {
                  form.resetFields();
                  setFilters({});
                }}
              >
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <div
        style={{
          marginBottom: 12,
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 8,
        }}
      >
        <Button data-e2e-id="activity-list-toolbar-export-btn" icon={<DownloadOutlined />}>导出</Button>
        <Button data-e2e-id="activity-list-toolbar-refresh-btn" icon={<ReloadOutlined />} />
        <Button data-e2e-id="activity-list-toolbar-settings-btn" icon={<SettingOutlined />} />
      </div>

      <Table
        columns={columns}
        dataSource={filtered}
        rowKey="key"
        onRow={(record) => ({ 'data-e2e-id': `activity-list-table-row-${record.id}` } as React.HTMLAttributes<HTMLTableRowElement>)}
        size="small"
        scroll={{ x: 2580 }}
        pagination={{
          pageSize: 20,
          showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
      />
      <FreeBetConfigModal
        open={freebetConfigOpen}
        onClose={() => setFreebetConfigOpen(false)}
      />
      <FreeBetReportModal
        open={freebetReportOpen}
        onClose={() => setFreebetReportOpen(false)}
      />
      <NewMemberTriDepositConfigModal
        open={triDepositConfigOpen}
        onClose={() => setTriDepositConfigOpen(false)}
      />
      <NewMemberTriDepositReportModal
        open={triDepositReportOpen}
        onClose={() => setTriDepositReportOpen(false)}
      />
      <ReactivationMysteryBoxConfigModal
        open={recallMysteryBoxConfigOpen}
        onClose={() => setRecallMysteryBoxConfigOpen(false)}
      />
      <ReactivationMysteryBoxGrantModal
        open={recallMysteryBoxGrantOpen}
        onClose={() => setRecallMysteryBoxGrantOpen(false)}
      />
      <ReactivationMysteryBoxReportModal
        open={recallMysteryBoxReportOpen}
        onClose={() => setRecallMysteryBoxReportOpen(false)}
      />
      <VipCheckinConfigModal
        open={vipCheckinConfigOpen}
        onClose={() => setVipCheckinConfigOpen(false)}
      />
      <DailyCumulativeConfigModal
        open={dailyCumulativeConfigOpen}
        onClose={() => setDailyCumulativeConfigOpen(false)}
      />
      <KycFreespinConfigModal
        open={kycFreespinConfigOpen}
        onClose={() => setKycFreespinConfigOpen(false)}
      />
      <DailyMultiDepositConfigModal
        open={dailyMultiDepositConfigOpen}
        onClose={() => setDailyMultiDepositConfigOpen(false)}
      />
      <CashbackConfigModal
        open={cashbackConfigOpen}
        onClose={() => setCashbackConfigOpen(false)}
      />
      <LossRebateConfigModal
        open={lossRebateConfigOpen}
        onClose={() => setLossRebateConfigOpen(false)}
      />
      <LossRebateReportModal
        open={lossRebateReportOpen}
        onClose={() => setLossRebateReportOpen(false)}
      />
      <ProviderLeaderboardConfigModal
        open={providerLeaderboardConfigOpen}
        onClose={() => setProviderLeaderboardConfigOpen(false)}
      />
      <ProviderLeaderboardReportModal
        open={providerLeaderboardReportOpen}
        onClose={() => setProviderLeaderboardReportOpen(false)}
      />
      <AppLoginRewardConfigModal
        open={appLoginRewardConfigOpen}
        onClose={() => setAppLoginRewardConfigOpen(false)}
      />
      <AppLoginRewardReportModal
        open={appLoginRewardReportOpen}
        onClose={() => setAppLoginRewardReportOpen(false)}
      />
      <PhoneListRegBonusConfigModal
        open={phoneListRegBonusConfigOpen}
        onClose={() => setPhoneListRegBonusConfigOpen(false)}
      />
      <PhoneListRegBonusGrantModal
        open={phoneListRegBonusGrantOpen}
        onClose={() => setPhoneListRegBonusGrantOpen(false)}
        onGrant={handlePhoneListRegBonusGrant}
        onOpenUploadLog={() => setPhoneListRegBonusUploadLogOpen(true)}
      />
      <PhoneListRegBonusUploadLogModal
        open={phoneListRegBonusUploadLogOpen}
        onClose={() => setPhoneListRegBonusUploadLogOpen(false)}
        batches={phoneBonusState.batches}
        onViewAll={(batchNo) => {
          setPhoneListRegBonusReportBatch(batchNo);
          setPhoneListRegBonusReportOpen(true);
        }}
      />
      <PhoneListRegBonusReportModal
        open={phoneListRegBonusReportOpen}
        onClose={() => {
          setPhoneListRegBonusReportOpen(false);
          setPhoneListRegBonusReportBatch(undefined);
        }}
        rows={phoneBonusState.rows}
        batchNo={phoneListRegBonusReportBatch}
        onDelete={(phone) => dispatchPhoneBonus({ type: 'delete', phone })}
      />
    </>
  );
}

function VipTaskTable() {
  const [form] = Form.useForm();
  const [filters, setFilters] = useState<Record<string, any>>({});

  const filtered = useMemo(() => {
    return vipTasks.filter((item) => {
      if (filters.taskId && !item.taskId.includes(filters.taskId)) return false;
      if (filters.status && item.status !== filters.status) return false;
      if (filters.taskType && item.taskType !== filters.taskType) return false;
      if (filters.vipRange && item.vipRange !== filters.vipRange) return false;
      return true;
    });
  }, [filters]);

  const taskTypeColor = (type: string) => {
    const map: Record<string, string> = {
      新手任务: 'gold',
      日常任务: 'blue',
      周常任务: 'purple',
      成就任务: 'magenta',
    };
    return map[type] ?? 'default';
  };

  const vipRangeColor = (range: string) => {
    const map: Record<string, string> = {
      青铜: 'volcano',
      白银: 'default',
      黄金: 'gold',
    };
    return map[range] ?? 'default';
  };

  const columns: ColumnsType<VipTaskRecord> = [
    {
      title: '序号',
      dataIndex: 'seq',
      width: 60,
      fixed: 'left',
      sorter: (a, b) => a.seq - b.seq,
    },
    {
      title: '任务ID',
      dataIndex: 'taskId',
      width: 170,
      render: (value) => <Text code>{value}</Text>,
    },
    {
      title: '任务名称',
      dataIndex: 'name',
      width: 320,
      render: (value) => (
        <Tooltip title={value} placement="topLeft">
          <Text style={{ fontSize: 12 }}>{value}</Text>
        </Tooltip>
      ),
    },
    {
      title: '任务介绍',
      dataIndex: 'description',
      width: 320,
      render: (value) => (
        <Tooltip title={value} placement="topLeft">
          <Text type="secondary" style={{ fontSize: 12 }}>
            {value.length > 60 ? value.substring(0, 60) + '…' : value}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: '任务状态',
      dataIndex: 'status',
      width: 90,
      render: statusTag,
    },
    { title: '任务生效时间', dataIndex: 'effectiveTime', width: 280 },
    {
      title: '任务类型',
      dataIndex: 'taskType',
      width: 110,
      filters: [
        { text: '新手任务', value: '新手任务' },
        { text: '日常任务', value: '日常任务' },
      ],
      onFilter: (value, record) => record.taskType === value,
      render: (value) => <Tag color={taskTypeColor(value)}>{value}</Tag>,
    },
    {
      title: '归属等级区间',
      dataIndex: 'vipRange',
      width: 130,
      render: (value) =>
        value === '-' ? (
          <Text type="secondary">—</Text>
        ) : (
          <Tag color={vipRangeColor(value)}>{value}</Tag>
        ),
    },
    {
      title: '任务奖励',
      dataIndex: 'reward',
      width: 380,
      render: (value) => (
        <Tooltip title={value} placement="topLeft">
          <Text style={{ fontSize: 12, color: '#fa8c16' }}>
            {value.length > 60 ? value.substring(0, 60) + '…' : value}
          </Text>
        </Tooltip>
      ),
    },
    {
      title: '重置时间',
      dataIndex: 'resetTime',
      width: 90,
      render: (value) =>
        value === '-' ? <Text type="secondary">—</Text> : <Tag>{value}</Tag>,
    },
    { title: '更新时间', dataIndex: 'updatedAt', width: 170 },
    {
      title: '更新人',
      dataIndex: 'updatedBy',
      width: 170,
      render: (value) =>
        value === '-' ? <Text type="secondary">—</Text> : value,
    },
    {
      title: '操作',
      key: 'actions',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Button
          data-e2e-id={`activity-list-task-table-view-config-btn-${record.taskId}`}
          type="link"
          size="small"
          icon={<EditOutlined />}
          onClick={() => message.info(`查看任务 ${record.taskId}`)}
        >
          查看任务配置
        </Button>
      ),
    },
    {
      title: '奖励报表明细',
      key: 'report',
      width: 120,
      fixed: 'right',
      render: (_, record) => (
        <Button
          data-e2e-id={`activity-list-task-table-view-report-btn-${record.taskId}`}
          type="link"
          size="small"
          onClick={() => message.info(`奖励报表 ${record.taskId}`)}
        >
          查看报表
        </Button>
      ),
    },
  ];

  return (
    <>
      <Card size="small" style={{ marginBottom: 16 }}>
        <Form form={form} layout="inline" style={{ gap: 8, flexWrap: 'wrap', rowGap: 8 }}>
          <Form.Item name="taskId" label="任务ID">
            <Input data-e2e-id="activity-list-task-filter-task-id-input" placeholder="请输入" allowClear style={{ width: 180 }} />
          </Form.Item>
          <Form.Item name="status" label="任务状态">
            <Select data-e2e-id="activity-list-task-filter-status-select" placeholder="请选择" allowClear style={{ width: 120 }}>
              <Select.Option value="进行中">进行中</Select.Option>
              <Select.Option value="关闭">关闭</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="taskType" label="任务类型">
            <Select data-e2e-id="activity-list-task-filter-task-type-select" placeholder="请选择" allowClear style={{ width: 140 }}>
              <Select.Option value="新手任务">新手任务</Select.Option>
              <Select.Option value="日常任务">日常任务</Select.Option>
              <Select.Option value="周常任务">周常任务</Select.Option>
              <Select.Option value="成就任务">成就任务</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="vipRange" label="归属等级">
            <Select data-e2e-id="activity-list-task-filter-vip-range-select" placeholder="请选择" allowClear style={{ width: 120 }}>
              <Select.Option value="青铜">青铜</Select.Option>
              <Select.Option value="白银">白银</Select.Option>
              <Select.Option value="黄金">黄金</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item>
            <Space>
              <Button
                data-e2e-id="activity-list-task-filter-query-btn"
                type="primary"
                icon={<SearchOutlined />}
                onClick={() => setFilters(form.getFieldsValue())}
              >
                查询
              </Button>
              <Button
                data-e2e-id="activity-list-task-filter-reset-btn"
                icon={<ReloadOutlined />}
                onClick={() => {
                  form.resetFields();
                  setFilters({});
                }}
              >
                重置
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>

      <div
        style={{
          marginBottom: 12,
          display: 'flex',
          justifyContent: 'flex-end',
          gap: 8,
        }}
      >
        <Button data-e2e-id="activity-list-task-toolbar-export-btn" icon={<DownloadOutlined />}>导出</Button>
        <Button data-e2e-id="activity-list-task-toolbar-refresh-btn" icon={<ReloadOutlined />} />
        <Button data-e2e-id="activity-list-task-toolbar-settings-btn" icon={<SettingOutlined />} />
      </div>

      <Table
        columns={columns}
        dataSource={filtered}
        rowKey="key"
        onRow={(record) => ({ 'data-e2e-id': `activity-list-task-table-row-${record.taskId}` } as React.HTMLAttributes<HTMLTableRowElement>)}
        size="small"
        scroll={{ x: 2600 }}
        pagination={{
          pageSize: 20,
          showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条/总共 ${total} 条`,
          showSizeChanger: true,
        }}
      />
    </>
  );
}

export default function ActivityListPage() {
  const [activeTab, setActiveTab] = useState('active');

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Title level={4} style={{ margin: 0 }}>
          活动列表
        </Title>
        <Text type="secondary">
          运营管理 / 限时活动 与 VIP 任务中心（同步自 FAT 环境，共 {activeActivities.length + inactiveActivities.length} 个活动 + {vipTasks.length} 个任务）
        </Text>
      </div>

      <Tabs
        data-e2e-id="activity-list-tab"
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'active',
            label: <span data-e2e-id="activity-list-tab-active">{`限时活动（有效）· ${activeActivities.length}`}</span>,
            children: <ActivityTable data={activeActivities} />,
          },
          {
            key: 'inactive',
            label: <span data-e2e-id="activity-list-tab-inactive">{`限时活动（失效）· ${inactiveActivities.length}`}</span>,
            children: <ActivityTable data={inactiveActivities} />,
          },
          {
            key: 'vipTask',
            label: <span data-e2e-id="activity-list-tab-vip-task">{`VIP 任务中心 · ${vipTasks.length}`}</span>,
            children: <VipTaskTable />,
          },
        ]}
      />
    </div>
  );
}
