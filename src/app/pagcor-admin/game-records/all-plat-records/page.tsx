'use client';

import { useExportAction } from '@/components/PagcorExportContext';
import React, { useState, useMemo, useEffect } from 'react';
import {
  Card, Table, Input, DatePicker, Button, Space, Typography, Form, Select, Row, Col, Modal, Grid,
} from 'antd';
import {
  ReloadOutlined, FolderOpenOutlined, ColumnHeightOutlined, SettingOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { Dayjs } from 'dayjs';
import { usePagcorSite } from '@/components/PagcorSiteContext';
import { filplayShop, pagcorShopNamesForSite } from '@/data/pagcorShopData';
import { rangeOf, type PagcorQuickRange } from '@/lib/pagcorReportUtils';
import {
  generatePagcorBetRecords,
  pagcorProviders,
  pagcorGameTypes,
  pagcorBetTypes,
  pagcorOrderTypes,
  pagcorTimeTypes,
  pagcorJpTypeLabels,
  pagcorJpTypes,
  type PagcorBetRecord,
  type PagcorJpDetail,
  type PagcorJpType,
} from '@/data/pagcorMockData';

const { Title } = Typography;
const { RangePicker } = DatePicker;

type QuickRange = PagcorQuickRange;

// 導出與列表共用逐筆金額；Multi 的 Seed Money 明細只在彈窗顯示。
const exportColumns: Array<[string, (r: PagcorBetRecord) => string]> = [
  ['品牌归属', (r) => r.brandOwner],
  ['Transaction ID', (r) => r.transactionId],
  ['Gaming Site', (r) => r.gamingSite],
  ['Onsite Bet', (r) => r.onsiteBet],
  ['Online Bet', (r) => r.onlineBet],
  ['注单类型', (r) => r.orderType],
  ['商户编号', (r) => r.merchantNo],
  ['UID', (r) => r.uid],
  ['游戏代码', (r) => r.gameCode],
  ['游戏名称', (r) => r.gameName],
  ['游戏类型', (r) => r.gameType],
  ['体育类型', (r) => r.sportsType],
  ['品牌', (r) => r.provider],
  ['投注金额', (r) => r.betAmount],
  ['状态', (r) => r.state],
  ['派彩', (r) => r.payout],
  ['开奖结果', (r) => r.drawResult],
  ['GGR', (r) => r.ggr],
  ['JP Contribution', (r) => r.jpContribution],
  ['Jackpot Increment', (r) => r.jpIncrement],
  ['Jackpot Reserve', (r) => r.jpReserve],
  ['JP Payout', (r) => r.jpPayout],
  ['JP Type', (r) => (r.jpType === '-' ? '-' : pagcorJpTypeLabels[r.jpType])],
  ['Seed Money', (r) => r.seedMoney],
  ['结算时间', (r) => r.settleTime],
  ['投注时间', (r) => r.betTime],
];

export default function AllPlatRecordsPage() {
  const { site } = usePagcorSite();
  const screens = Grid.useBreakpoint();
  const tableCard = React.useRef<HTMLDivElement>(null);
  const [form] = Form.useForm();
  const [filters, setFilters] = useState<Record<string, any>>({});
  const [allRecords, setAllRecords] = useState<PagcorBetRecord[]>([]);
  const [activeQuick, setActiveQuick] = useState<QuickRange | null>('month');
  const [mounted, setMounted] = useState(false);
  const [jpDetailRecord, setJpDetailRecord] = useState<PagcorBetRecord | null>(null);

  useEffect(() => {
    setAllRecords(generatePagcorBetRecords(400).map((record) => record.brandOwner === 'filplay'
      ? { ...record, gamingSite: filplayShop.name, merchantNo: String(filplayShop.id) } : record));
    const initial = {
      timeType: 'bet', dateRange: rangeOf('month'),
      provider: window.location.hash === '#jackpot' ? 'sg' : undefined,
    };
    form.setFieldsValue(initial);
    setFilters(initial);
    setMounted(true);
  }, [form]);

  // Jira 原型連結直接定位到 SG 拆分欄位，一般選單入口維持原始位置。
  useEffect(() => {
    if (!mounted || window.location.hash !== '#jackpot') return;
    const pane = tableCard.current?.querySelector('.ant-table-content');
    const header = pane?.querySelector<HTMLElement>('th.jp-contribution');
    if (!pane || !header) return;
    const fixed = pane.querySelectorAll<HTMLElement>('th.ant-table-cell-fix-left');
    const left = Array.from(fixed).reduce((sum, cell) => sum + cell.offsetWidth, 0);
    pane.scrollLeft = header.offsetLeft - left;
  }, [mounted, screens.lg, screens.xl, screens.xxl]);

  useEffect(() => {
    setJpDetailRecord(null);
    if (site === 'filplay') {
      if (form.getFieldValue('site') !== filplayShop.name) form.setFieldsValue({ site: undefined });
      setFilters((current) => current.site && current.site !== filplayShop.name ? { ...current, site: undefined } : current);
    }
  }, [site, form]);

  const applyQuick = (key: QuickRange) => {
    setActiveQuick(key);
    form.setFieldsValue({ dateRange: rangeOf(key) });
  };

  const filteredData = useMemo(() => {
    return allRecords.filter((r) => {
      if (filters.uid && !r.uid.includes(String(filters.uid).trim())) return false;
      if (filters.username && !r.username.includes(String(filters.username).trim())) return false;
      if (filters.gameType && r.gameType !== filters.gameType) return false;
      if (filters.site && r.gamingSite !== filters.site) return false;
      if (filters.betType === 'Onsite' && r.onsiteBet !== 'YES') return false;
      if (filters.betType === 'Online' && r.onlineBet !== 'YES') return false;
      if (filters.provider && r.provider.toLowerCase() !== String(filters.provider).toLowerCase()) return false;
      if (r.brandOwner !== site) return false;
      if (filters.orderType && r.orderType !== filters.orderType) return false;
      if (filters.jpType && r.jpType !== filters.jpType) return false;

      const range = filters.dateRange as [Dayjs, Dayjs] | undefined;
      if (range?.[0] && range?.[1]) {
        const target = filters.timeType === 'settle' ? r.settleTime : r.betTime;
        if (target === '-') return false;
        const t = dayjs(target);
        if (t.isBefore(range[0]) || t.isAfter(range[1])) return false;
      }
      return true;
    });
  }, [filters, allRecords, site]);

  const onSearch = () => setFilters(form.getFieldsValue());

  const onReset = () => {
    form.resetFields();
    form.setFieldsValue({ timeType: 'bet', dateRange: rangeOf('month') });
    setActiveQuick('month');
    setFilters({ timeType: 'bet', dateRange: rangeOf('month') });
  };

  const { run: onExport, holder: exportMessages } = useExportAction('全平台投注记录', filters, filteredData, exportColumns);

  // Multi 的 JP 詳情欄位
  const jpDetailColumns: ColumnsType<PagcorJpDetail> = [
    { title: 'JP Type', dataIndex: 'jpType', width: 160, align: 'center', render: (v: PagcorJpType) => pagcorJpTypeLabels[v] },
    { title: 'JP Payout', dataIndex: 'jpPayout', width: 180, align: 'center' },
    { title: 'Seed Money', dataIndex: 'seedMoney', width: 180, align: 'center' },
  ];

  // 保留足夠的捲動空間，讓三個提撥金額可並排核對。
  const columns: ColumnsType<PagcorBetRecord> = [
    { title: '品牌归属', dataIndex: 'brandOwner', width: 96, align: 'center', fixed: screens.lg ? 'left' : undefined },
    { title: 'Transaction ID', dataIndex: 'transactionId', width: 324, align: 'center', fixed: screens.xl ? 'left' : undefined },
    { title: 'Gaming Site', dataIndex: 'gamingSite', width: 360, align: 'center', ellipsis: true },
    { title: 'Onsite Bet', dataIndex: 'onsiteBet', width: 300, align: 'center' },
    { title: 'Online Bet', dataIndex: 'onlineBet', width: 300, align: 'center' },
    { title: '注单类型', dataIndex: 'orderType', width: 120, align: 'center' },
    { title: '商户编号', dataIndex: 'merchantNo', width: 200, align: 'center' },
    { title: 'UID', dataIndex: 'uid', width: 360, align: 'center' },
    { title: '游戏代码', dataIndex: 'gameCode', width: 200, align: 'center' },
    { title: '游戏名称', dataIndex: 'gameName', width: 200, align: 'center' },
    { title: '游戏类型', dataIndex: 'gameType', width: 200, align: 'center' },
    { title: '体育类型', dataIndex: 'sportsType', width: 160, align: 'center' },
    { title: '品牌', dataIndex: 'provider', width: 150, align: 'center' },
    { title: '投注金额', dataIndex: 'betAmount', width: 150, align: 'center' },
    { title: '状态', dataIndex: 'state', width: 150, align: 'center' },
    { title: '派彩', dataIndex: 'payout', width: 150, align: 'center' },
    { title: '开奖结果', dataIndex: 'drawResult', width: 150, align: 'center' },
    { title: 'GGR', dataIndex: 'ggr', width: 150, align: 'center' },
    { title: 'JP Contribution', dataIndex: 'jpContribution', className: 'jp-contribution', width: 144, align: 'center' },
    { title: 'Jackpot Increment', dataIndex: 'jpIncrement', width: 160, align: 'center' },
    { title: 'Jackpot Reserve', dataIndex: 'jpReserve', width: 150, align: 'center' },
    { title: 'JP Payout', dataIndex: 'jpPayout', width: 112, align: 'center' },
    {
      title: 'JP Type',
      dataIndex: 'jpType',
      width: 96,
      align: 'center',
      render: (value: PagcorBetRecord['jpType'], record) => {
        if (value === '-') return '-';
        if (value !== 'multi') return pagcorJpTypeLabels[value];
        // Multi＝同時中兩筆獎池，以超連結開啟 JP 詳情
        return (
          <a
            data-e2e-id={`all-plat-records-jp-multi-link-${record.id}`}
            onClick={() => setJpDetailRecord(record)}
          >
            {pagcorJpTypeLabels.multi}
          </a>
        );
      },
    },
    { title: 'Seed Money', dataIndex: 'seedMoney', width: 124, align: 'center' },
    { title: '结算时间', dataIndex: 'settleTime', width: 200, align: 'center' },
    { title: '投注时间', dataIndex: 'betTime', width: 176, align: 'center', fixed: screens.xxl ? 'right' : undefined },
  ];

  const quickButtons: Array<{ key: QuickRange; label: string }> = [
    { key: 'today', label: '今 日' },
    { key: 'yesterday', label: '昨 日' },
    { key: 'week', label: '本 周' },
    { key: 'month', label: '本 月' },
    { key: 'lastMonth', label: '上 月' },
  ];

  return (
    <div>
      {/* Filter Card */}
      <Card style={{ marginBottom: 16 }} data-e2e-id="all-plat-records-filter-card">
        <Form form={form} layout="horizontal" colon={false} labelCol={{ flex: '0 0 88px' }} wrapperCol={{ flex: '1 1 0', style: { minWidth: 0 } }}>
          <Row gutter={[16, 0]}>
            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="uid" label="UID">
                <Input data-e2e-id="all-plat-records-filter-uid-input" placeholder="请输入UID" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="username" label="用户名">
                <Input data-e2e-id="all-plat-records-filter-username-input" placeholder="请输入用户名" allowClear />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="gameType" label="游戏类型">
                <Select
                  data-e2e-id="all-plat-records-filter-game-type-select"
                  placeholder="请选择"
                  allowClear
                  options={pagcorGameTypes}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="site" label="业务归属">
                <Select
                  data-e2e-id="all-plat-records-filter-site-select"
                  placeholder="请选择"
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  options={pagcorShopNamesForSite(site).map((s) => ({ label: s, value: s }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="betType" label="投注类型">
                <Select
                  data-e2e-id="all-plat-records-filter-bet-type-select"
                  placeholder="请选择"
                  allowClear
                  options={pagcorBetTypes.map((b) => ({ label: b, value: b }))}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="provider" label="游戏厂商">
                <Select
                  data-e2e-id="all-plat-records-filter-provider-select"
                  placeholder="请选择品牌"
                  allowClear
                  showSearch
                  optionFilterProp="label"
                  options={[{ label: 'sg · Spark Games', value: 'sg' }, ...pagcorProviders.map((p) => ({ label: p, value: p }))]}
                />
              </Form.Item>
            </Col>
            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="orderType" label="注单类型">
                <Select
                  data-e2e-id="all-plat-records-filter-order-type-select"
                  placeholder="请选择注单类型"
                  allowClear
                  options={pagcorOrderTypes.map((o) => ({ label: o, value: o }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="jpType" label="JP Type">
                <Select
                  data-e2e-id="all-plat-records-filter-jp-type-select"
                  placeholder="请选择JP类型"
                  allowClear
                  options={pagcorJpTypes.map((t) => ({ label: pagcorJpTypeLabels[t], value: t }))}
                />
              </Form.Item>
            </Col>

            <Col xs={24} sm={12} xl={6}>
              <Form.Item name="timeType" label="时间类别">
                <Select data-e2e-id="all-plat-records-filter-time-type-select" options={pagcorTimeTypes} />
              </Form.Item>
            </Col>
            <Col xs={24}>
              <Form.Item label="选择日期" labelCol={{ flex: '0 0 88px' }} wrapperCol={{ flex: '1 1 0', style: { minWidth: 0 } }}>
                <Space wrap={false} size={8}>
                  <Form.Item name="dateRange" noStyle>
                    <RangePicker
                      data-e2e-id="all-plat-records-filter-date-range"
                      showTime
                      format="YYYY-MM-DD HH:mm:ss"
                      placeholder={['开始日期', '结束日期']}
                      style={{ width: 380 }}
                      onChange={() => setActiveQuick(null)}
                    />
                  </Form.Item>
                  {quickButtons.map((b) => (
                    <Button
                      key={b.key}
                      data-e2e-id={`all-plat-records-filter-quick-${b.key}-btn`}
                      type={activeQuick === b.key ? 'primary' : 'text'}
                      onClick={() => applyQuick(b.key)}
                    >
                      {b.label}
                    </Button>
                  ))}
                </Space>
              </Form.Item>
            </Col>
          </Row>
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Space>
              <Button
                data-e2e-id="all-plat-records-filter-reset-btn"
                onClick={onReset}
                style={{ background: '#e6a23c', borderColor: '#e6a23c', color: '#fff' }}
              >
                重 置
              </Button>
              <Button
                data-e2e-id="all-plat-records-filter-search-btn"
                onClick={onSearch}
                style={{ background: '#67c23a', borderColor: '#67c23a', color: '#fff' }}
              >
                搜 索
              </Button>
            </Space>
          </div>
        </Form>
      </Card>

      {/* Table Card */}
      <Card ref={tableCard} data-e2e-id="all-plat-records-table-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <Title level={5} style={{ margin: 0 }}>全平台投注记录</Title>
          <Space>
            {exportMessages}
            <Button data-e2e-id="all-plat-records-toolbar-export-btn" type="primary" icon={<FolderOpenOutlined />} onClick={onExport}>
              导 出
            </Button>
            <Button data-e2e-id="all-plat-records-toolbar-refresh-btn" icon={<ReloadOutlined />} />
            <Button data-e2e-id="all-plat-records-toolbar-density-btn" icon={<ColumnHeightOutlined />} />
            <Button data-e2e-id="all-plat-records-toolbar-settings-btn" icon={<SettingOutlined />} />
          </Space>
        </div>
        <Table
          columns={columns}
          dataSource={mounted ? filteredData : []}
          rowKey="id"
          onRow={(record) => ({ 'data-e2e-id': `all-plat-records-table-row-${record.id}` } as React.HTMLAttributes<HTMLTableRowElement>)}
          scroll={{ x: columns.reduce((sum, col) => sum + Number(col.width), 0) }}
          pagination={{
            pageSize: 20,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (t, range) => `当前：第 ${Math.ceil(range[0] / 20)} 页, 共 ${t} 条数据`,
          }}
          size="small"
        />
      </Card>
      <Modal
        data-e2e-id="all-plat-records-jp-detail-modal"
        open={!!jpDetailRecord}
        title="JP 詳情"
        onCancel={() => setJpDetailRecord(null)}
        footer={(
          <Button
            data-e2e-id="all-plat-records-jp-detail-close-btn"
            onClick={() => setJpDetailRecord(null)}
          >
            關 閉
          </Button>
        )}
        width={640}
        destroyOnClose
      >
        <Typography.Paragraph>
          本注同時中 {jpDetailRecord?.jpDetails?.length ?? 0} 筆獎池
        </Typography.Paragraph>
        <Typography.Paragraph>
          Transaction ID：{jpDetailRecord?.transactionId}
        </Typography.Paragraph>
        <Table
          data-e2e-id="all-plat-records-jp-detail-table"
          columns={jpDetailColumns}
          dataSource={jpDetailRecord?.jpDetails ?? []}
          rowKey="jpType"
          size="small"
          bordered
          pagination={false}
        />
      </Modal>
    </div>
  );
}
