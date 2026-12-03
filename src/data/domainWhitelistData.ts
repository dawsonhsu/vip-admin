export type DomainWhitelistSite = 'Filbet' | 'Filplay';
export type DomainWhitelistStatus = '啟用' | '停用';
export type DomainWhitelistAction = '新增' | '編輯' | '啟用' | '停用' | '刪除';

export interface DomainWhitelistRecord {
  id: number;
  domain: string;
  site: DomainWhitelistSite;
  status: DomainWhitelistStatus;
  remark: string;
  updatedBy: string;
  updatedAt: string;
}

export interface DomainWhitelistChangeLog {
  id: number;
  time: string;
  operator: string;
  action: DomainWhitelistAction;
  domain: string;
  changes: string;
}

export const initialDomainWhitelistRecords: DomainWhitelistRecord[] = [
  {
    id: 1,
    domain: 'filplay.com',
    site: 'Filplay',
    status: '啟用',
    remark: 'Filplay 正式站',
    updatedBy: 'admin_darren',
    updatedAt: '2026-12-01 14:20:05',
  },
  {
    id: 2,
    domain: 'client-filplay.filbet2025.com',
    site: 'Filplay',
    status: '啟用',
    remark: 'Filplay SIT',
    updatedBy: 'admin_qa01',
    updatedAt: '2026-11-28 10:02:41',
  },
  {
    id: 3,
    domain: 'client-fat.filbet2025.com',
    site: 'Filbet',
    status: '停用',
    remark: 'Filbet FAT 測試',
    updatedBy: 'admin_qa01',
    updatedAt: '2026-11-20 17:45:12',
  },
];

export const initialDomainWhitelistChangeLogs: DomainWhitelistChangeLog[] = [
  {
    id: 4,
    time: '2026-12-01 14:20:05',
    operator: 'admin_darren',
    action: '新增',
    domain: 'filplay.com',
    changes: '站點：Filplay；狀態：啟用；備註：Filplay 正式站',
  },
  {
    id: 3,
    time: '2026-11-28 10:02:41',
    operator: 'admin_qa01',
    action: '新增',
    domain: 'client-filplay.filbet2025.com',
    changes: '站點：Filplay；狀態：啟用；備註：Filplay SIT',
  },
  {
    id: 2,
    time: '2026-11-20 17:45:12',
    operator: 'admin_qa01',
    action: '停用',
    domain: 'client-fat.filbet2025.com',
    changes: '狀態：啟用 → 停用',
  },
  {
    id: 1,
    time: '2026-11-19 09:30:00',
    operator: 'admin_qa01',
    action: '新增',
    domain: 'client-fat.filbet2025.com',
    changes: '站點：Filbet；狀態：啟用；備註：Filbet FAT 測試',
  },
];
