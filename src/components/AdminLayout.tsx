'use client';

import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import dynamic from 'next/dynamic';
import { useRouter, usePathname } from 'next/navigation';
import { Layout, Menu, Typography, Switch, Space, Avatar, Dropdown, Breadcrumb, Badge, Tooltip, Button } from 'antd';
import { useCompliance } from '@/components/ComplianceContext';
import { complianceInputFromConfig, resolveCompliance } from '@/data/clientConfigData';
import { getCurrentOnlineCount, getOnlineCountSlot } from '@/data/onlineCountData';
import {
  TeamOutlined,
  TagsOutlined,
  GiftOutlined,
  CalendarOutlined,
  SettingOutlined,
  UserOutlined,
  SafetyCertificateOutlined,
  BarChartOutlined,
  DollarOutlined,
  BankOutlined,
  AlertOutlined,
  NotificationOutlined,
  SoundOutlined,
  GlobalOutlined,
  PlayCircleOutlined,
  AppstoreOutlined,
  ToolOutlined,
  FileTextOutlined,
  SwapOutlined,
  ApiOutlined,
  HomeOutlined,
  SunOutlined,
  MoonOutlined,
  BellOutlined,
  FullscreenOutlined,
  LogoutOutlined,
  MobileOutlined,
  MonitorOutlined,
  PictureOutlined,
  HistoryOutlined,
  AuditOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';

const { Sider, Content, Header } = Layout;
const { Title, Text } = Typography;
const OnlineCountTrendModal = dynamic(() => import('@/components/OnlineCountTrendModal'));

type MenuItem = Required<MenuProps>['items'][number];

const menuItems: MenuItem[] = [
  { key: '/admin', icon: <HomeOutlined />, label: <span data-e2e-id="layout-menu-home">首頁</span> },
  { key: '/client-demo', icon: <MobileOutlined />, label: <span data-e2e-id="layout-menu-client-demo">客戶端 Demo</span> },
  {
    key: 'kyc',
    icon: <SafetyCertificateOutlined />,
    label: <span data-e2e-id="layout-menu-kyc">KYC</span>,
    children: [
      { key: '/admin/kyc', icon: <FileTextOutlined />, label: <span data-e2e-id="layout-menu-kyc-list">KYC 列表</span> },
      { key: '/admin/kyc-review', icon: <AuditOutlined />, label: <span data-e2e-id="layout-menu-kyc-review">KYC 複核</span> },
    ],
  },
  {
    key: 'member-mgmt',
    icon: <TeamOutlined />,
    label: <span data-e2e-id="layout-menu-member-mgmt">會員管理</span>,
    children: [
      { key: '/admin/members', icon: <UserOutlined />, label: <span data-e2e-id="layout-menu-members">會員列表</span> },
      { key: '/admin/member-tags', icon: <TagsOutlined />, label: <span data-e2e-id="layout-menu-member-tags">標籤管理</span> },
      { key: '/admin/inviter-transfer-log', icon: <SwapOutlined />, label: <span data-e2e-id="layout-menu-inviter-transfer">邀請人轉移紀錄</span> },
      { key: '/admin/vip-rewards', icon: <GiftOutlined />, label: <span data-e2e-id="layout-menu-vip-rewards">VIP 獎勵表</span> },
      { key: '/admin/vip-checkin-log', icon: <CalendarOutlined />, label: <span data-e2e-id="layout-menu-vip-checkin">VIP 簽到日誌</span> },
      { key: '/admin/vip-config', icon: <SettingOutlined />, label: <span data-e2e-id="layout-menu-vip-config">VIP 配置</span> },
    ],
  },
  {
    key: 'agent',
    icon: <TeamOutlined />,
    label: <span data-e2e-id="layout-menu-agent">代理管理</span>,
    children: [
      { key: '/admin/agency-report', icon: <BarChartOutlined />, label: <span data-e2e-id="layout-menu-agency-report">代理統計報表</span> },
    ],
  },
  {
    key: 'report',
    icon: <BarChartOutlined />,
    label: <span data-e2e-id="layout-menu-report">報表管理</span>,
    children: [
      { key: '/admin/member-stats', icon: <BarChartOutlined />, label: <span data-e2e-id="layout-menu-member-stats">會員日統計</span> },
      { key: '/admin/member-game-stats', icon: <PlayCircleOutlined />, label: <span data-e2e-id="layout-menu-member-game-stats">會員遊戲日統計</span> },
      { key: '/admin/cashback-report', icon: <GiftOutlined />, label: <span data-e2e-id="layout-menu-cashback-report">投注返利報表</span> },
    ],
  },
  {
    key: 'finance',
    icon: <DollarOutlined />,
    label: <span data-e2e-id="layout-menu-finance">財務管理</span>,
    children: [
      { key: '/admin/deposit-records', icon: <DollarOutlined />, label: <span data-e2e-id="layout-menu-deposit-records">存款記錄</span> },
      { key: '/admin/payment-channels', icon: <ApiOutlined />, label: <span data-e2e-id="layout-menu-payment-channels">支付渠道 V2</span> },
    ],
  },
  { key: 'settlement', icon: <BankOutlined />, label: <span data-e2e-id="layout-menu-settlement">結算管理</span> },
  {
    key: 'risk',
    icon: <AlertOutlined />,
    label: <span data-e2e-id="layout-menu-risk">風控管理</span>,
    children: [
      { key: '/admin/up-down-score', icon: <DollarOutlined />, label: <span data-e2e-id="layout-menu-up-down-score">上下分紀錄</span> },
    ],
  },
  {
    key: 'operations',
    icon: <NotificationOutlined />,
    label: <span data-e2e-id="layout-menu-operations">運營管理</span>,
    children: [
      { key: '/admin/mall-management', icon: <GiftOutlined />, label: <span data-e2e-id="layout-menu-mall-management">商城管理</span> },
      { key: '/admin/client-config', icon: <MobileOutlined />, label: <span data-e2e-id="layout-menu-client-config">客戶端配置</span> },
      { key: '/admin/home-sections', icon: <AppstoreOutlined />, label: <span data-e2e-id="layout-menu-home-sections">首頁板塊配置</span> },
      { key: '/admin/filplay-home', icon: <AppstoreOutlined />, label: <span data-e2e-id="layout-menu-filplay-home">Filplay 畫面配置</span> },
      { key: '/admin/activity-list', icon: <NotificationOutlined />, label: <span data-e2e-id="layout-menu-activity-list">活動列表</span> },
      { key: '/admin/ops-tools', icon: <ToolOutlined />, label: <span data-e2e-id="layout-menu-ops-tools">運營小工具</span> },
      { key: '/admin/jackpot-board', icon: <NotificationOutlined />, label: <span data-e2e-id="layout-menu-jackpot-board">爆獎榜管理</span> },
      { key: '/admin/marquee', icon: <SoundOutlined />, label: <span data-e2e-id="layout-menu-marquee">跑馬燈管理</span> },
      { key: '/admin/material-management', icon: <PictureOutlined />, label: <span data-e2e-id="layout-menu-material-management">素材管理</span> },
    ],
  },
  { key: 'promotion', icon: <NotificationOutlined />, label: <span data-e2e-id="layout-menu-promotion">推廣管理</span> },
  { key: 'site', icon: <GlobalOutlined />, label: <span data-e2e-id="layout-menu-site">站點管理</span> },
  { key: 'game', icon: <PlayCircleOutlined />, label: <span data-e2e-id="layout-menu-game">遊戲</span> },
  {
    key: 'game-mgmt',
    icon: <AppstoreOutlined />,
    label: <span data-e2e-id="layout-menu-game-mgmt">遊戲管理</span>,
    children: [
      { key: '/admin/freespin-grants', icon: <GiftOutlined />, label: <span data-e2e-id="layout-menu-freespin-grants">FS 派發管理</span> },
      { key: '/admin/freespin-batch-log', icon: <HistoryOutlined />, label: <span data-e2e-id="layout-menu-freespin-batch-log">FS 批量派發紀錄</span> },
      { key: '/admin/freebet-campaign', icon: <NotificationOutlined />, label: <span data-e2e-id="layout-menu-freebet-campaign">FreeBet 活動管理</span> },
      { key: '/admin/game-management', icon: <AppstoreOutlined />, label: <span data-e2e-id="layout-menu-game-management">遊戲管理</span> },
    ],
  },
  {
    key: 'system',
    icon: <ToolOutlined />,
    label: <span data-e2e-id="layout-menu-system">系統</span>,
    children: [
      { key: '/admin/roles', icon: <SafetyCertificateOutlined />, label: <span data-e2e-id="layout-menu-roles">角色配置</span> },
      { key: '/admin/staff', icon: <TeamOutlined />, label: <span data-e2e-id="layout-menu-staff">員工配置</span> },
      { key: '/admin/bet-monitor', icon: <MonitorOutlined />, label: <span data-e2e-id="layout-menu-bet-monitor">注單監控</span> },
      { key: '/admin/sms-otp', icon: <MobileOutlined />, label: <span data-e2e-id="layout-menu-sms-otp">短信驗證碼</span> },
      { key: '/admin/domain-whitelist', icon: <SafetyCertificateOutlined />, label: <span data-e2e-id="layout-menu-domain-whitelist">白名單控制</span> },
    ],
  },
  { key: 'logs', icon: <FileTextOutlined />, label: <span data-e2e-id="layout-menu-logs">日誌</span> },
  { key: 'integration', icon: <ApiOutlined />, label: <span data-e2e-id="layout-menu-integration">集成後台</span> },
];

const breadcrumbMap: Record<string, string> = {
  '/admin': '首頁',
  '/admin/kyc': 'KYC 列表',
  '/admin/kyc-review': 'KYC 複核',
  '/admin/members': '會員列表',
  '/admin/member-tags': '標籤管理',
  '/admin/inviter-transfer-log': '邀請人轉移紀錄',
  '/admin/vip-rewards': 'VIP 獎勵表',
  '/admin/vip-checkin-log': 'VIP 簽到日誌',
  '/admin/vip-config': 'VIP 配置',
  '/admin/agency-report': '代理統計報表',
  '/admin/freespin-grants': 'FS 派發管理',
  '/admin/freespin-batch-log': 'FS 批量派發紀錄',
  '/admin/freebet-campaign': 'FreeBet 活動管理',
  '/admin/game-management': '遊戲管理',
  '/admin/mall-management': '商城管理',
  '/admin/client-config': '客戶端配置',
  '/admin/home-sections': '首頁板塊配置',
  '/admin/filplay-home': 'Filplay 畫面配置',
  '/admin/activity-list': '活動列表',
  '/admin/ops-tools': '運營小工具',
  '/admin/jackpot-board': '爆獎榜管理',
  '/admin/marquee': '跑馬燈管理',
  '/admin/material-management': '素材管理',
  '/admin/deposit-records': '存款記錄',
  '/admin/payment-channels': '支付渠道 V2',
  '/admin/up-down-score': '上下分紀錄',
  '/admin/member-stats': '會員日統計',
  '/admin/member-game-stats': '會員遊戲日統計',
  '/admin/cashback-report': '投注返利報表',
  '/admin/roles': '角色配置',
  '/admin/staff': '員工配置',
  '/admin/bet-monitor': '注單監控',
  '/admin/sms-otp': '短信驗證碼',
  '/admin/domain-whitelist': '白名單控制',
};

const parentBreadcrumbMap: Record<string, string> = {
  '/admin/kyc': 'KYC',
  '/admin/kyc-review': 'KYC',
  '/admin/members': '會員管理',
  '/admin/member-tags': '會員管理',
  '/admin/inviter-transfer-log': '會員管理',
  '/admin/vip-rewards': '會員管理',
  '/admin/vip-checkin-log': '會員管理',
  '/admin/vip-config': '會員管理',
  '/admin/agency-report': '代理管理',
  '/admin/freespin-grants': '遊戲管理',
  '/admin/freespin-batch-log': '遊戲管理',
  '/admin/freebet-campaign': '遊戲管理',
  '/admin/game-management': '遊戲管理',
  '/admin/mall-management': '運營管理',
  '/admin/client-config': '運營管理',
  '/admin/home-sections': '運營管理',
  '/admin/filplay-home': '運營管理',
  '/admin/activity-list': '運營管理',
  '/admin/ops-tools': '運營管理',
  '/admin/jackpot-board': '運營管理',
  '/admin/marquee': '運營管理',
  '/admin/material-management': '運營管理',
  '/admin/deposit-records': '財務管理',
  '/admin/payment-channels': '財務管理',
  '/admin/up-down-score': '風控管理',
  '/admin/member-stats': '報表管理',
  '/admin/member-game-stats': '報表管理',
  '/admin/cashback-report': '報表管理',
  '/admin/roles': '系統',
  '/admin/staff': '系統',
  '/admin/bet-monitor': '系統',
  '/admin/sms-otp': '系統',
  '/admin/domain-whitelist': '系統',
};

function OnlineCount() {
  const [now, setNow] = useState(Date.now);
  // 首次點擊才載入圖表，關閉時保留 Modal 的焦點還原行為。
  const [open, setOpen] = useState<boolean | null>(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const count = getCurrentOnlineCount(now);

  return (
    <>
      <Button
        data-e2e-id="layout-online-count"
        type="text"
        aria-haspopup="dialog"
        onClick={() => { setNow(Date.now()); setOpen(true); }}
        style={{ fontSize: 13, paddingInline: 4 }}
      >
        在線人數 <span style={{ color: '#52c41a' }}>{count?.toLocaleString('en-US') ?? '-'}</span>
      </Button>
      {open !== null && (
        <OnlineCountTrendModal open={open} onClose={() => setOpen(false)} slot={getOnlineCountSlot(now)} />
      )}
    </>
  );
}

interface AdminLayoutProps {
  children: React.ReactNode;
  isDark: boolean;
  onThemeChange: (dark: boolean) => void;
}

export default function AdminLayout({ children, isDark, onThemeChange }: AdminLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Live compliance status shown in the header. Time-dependent (schedule windows),
  // so it ticks every 30s and is only rendered after mount to avoid SSR hydration
  // mismatch (server has no wall-clock agreement with the client).
  const { config: complianceConfig } = useCompliance();
  const [mounted, setMounted] = useState(false);
  const [now, setNow] = useState(() => dayjs());
  useEffect(() => {
    setMounted(true);
    const timer = setInterval(() => setNow(dayjs()), 30000);
    return () => clearInterval(timer);
  }, []);
  const compliance = resolveCompliance(complianceInputFromConfig(complianceConfig), now);

  const onClick: MenuProps['onClick'] = ({ key }) => {
    if (key.startsWith('/admin') || key.startsWith('/client-demo')) {
      router.push(key);
    }
  };

  const userMenuItems: MenuProps['items'] = [
    { key: 'profile', icon: <UserOutlined />, label: <span data-e2e-id="layout-user-profile">個人設定</span> },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: <span data-e2e-id="layout-user-logout">登出</span>, danger: true },
  ];

  // Theme-aware colors
  const siderBg = isDark ? '#141414' : '#fff';
  const siderBorder = isDark ? '#303030' : '#f0f0f0';
  const headerBg = isDark ? '#1f1f1f' : '#fff';
  const contentBg = isDark ? '#0a0a0a' : '#f5f5f5';
  const logoBg = isDark ? '#141414' : '#fff';
  const logoColor = isDark ? '#fff' : '#1a1a1a';
  const headerTextColor = isDark ? '#e8e8e8' : '#333';

  return (
    <Layout style={{ minHeight: '100vh' }} data-e2e-id="layout-root">
      <Sider
        data-e2e-id="layout-sider"
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={240}
        theme={isDark ? 'dark' : 'light'}
        style={{
          background: siderBg,
          borderRight: `1px solid ${siderBorder}`,
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          zIndex: 100,
        }}
      >
        <div data-e2e-id="layout-sider-logo" style={{
          height: 48,
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          padding: collapsed ? 0 : '0 20px',
          borderBottom: `1px solid ${siderBorder}`,
          background: logoBg,
        }}>
          <Title level={5} style={{ color: logoColor, margin: 0, whiteSpace: 'nowrap' }}>
            {collapsed ? 'F' : 'Filbet Admin'}
          </Title>
        </div>
        <Menu
          data-e2e-id="layout-sider-menu"
          theme={isDark ? 'dark' : 'light'}
          mode="inline"
          selectedKeys={[pathname]}
          defaultOpenKeys={parentBreadcrumbMap[pathname] === '系統' ? ['system'] : ['member-mgmt', 'kyc', ...(pathname === '/admin/agency-report' ? ['agent'] : [])]}
          items={menuItems}
          onClick={onClick}
          style={{ background: 'transparent', borderRight: 0 }}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 240, transition: 'margin-left 0.2s' }}>
        <Header data-e2e-id="layout-header" style={{
          background: headerBg,
          borderBottom: `1px solid ${siderBorder}`,
          padding: '0 24px',
          height: 48,
          lineHeight: '48px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 99,
        }}>
          <Breadcrumb
            data-e2e-id="layout-breadcrumb"
            items={[
              { title: <HomeOutlined /> },
              ...(parentBreadcrumbMap[pathname]
                ? [{ title: parentBreadcrumbMap[pathname] }]
                : []),
              ...(breadcrumbMap[pathname] ? [{ title: breadcrumbMap[pathname] }] : []),
            ]}
          />
          <Space size="middle">
            {mounted && <OnlineCount />}
            {mounted && (
              <Tooltip title={`合規狀態：${compliance.label}`}>
                <span
                  data-e2e-id="layout-compliance-status"
                  style={{ display: 'inline-flex', alignItems: 'center', fontSize: 13, color: headerTextColor, whiteSpace: 'nowrap' }}
                >
                  合規狀態：
                  <Badge
                    status={compliance.open ? 'success' : 'default'}
                    text={<span style={{ color: headerTextColor }}>{compliance.open ? '開' : '關'}</span>}
                  />
                </span>
              </Tooltip>
            )}
            <Switch
              data-e2e-id="layout-theme-toggle"
              checked={isDark}
              onChange={onThemeChange}
              checkedChildren={<MoonOutlined />}
              unCheckedChildren={<SunOutlined />}
            />
            <BellOutlined data-e2e-id="layout-bell-btn" style={{ fontSize: 16, color: headerTextColor, cursor: 'pointer' }} />
            <FullscreenOutlined
              data-e2e-id="layout-fullscreen-btn"
              style={{ fontSize: 16, color: headerTextColor, cursor: 'pointer' }}
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen();
                } else {
                  document.exitFullscreen();
                }
              }}
            />
            <Dropdown menu={{ items: userMenuItems }} placement="bottomRight">
              <Space style={{ cursor: 'pointer' }} data-e2e-id="layout-header-user-menu">
                <Avatar size="small" icon={<UserOutlined />} style={{ backgroundColor: '#1668dc' }} />
                <Text style={{ color: headerTextColor, fontSize: 13 }}>Darren</Text>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content data-e2e-id="layout-content" style={{ padding: 24, background: contentBg, minHeight: 'calc(100vh - 48px)' }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
}
