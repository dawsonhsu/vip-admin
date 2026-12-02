import dayjs from 'dayjs';
import { memberStatMembers, type GameType } from './memberStatsData';

// VIP Tier definitions
export const vipTiers = [
  { range: 'Bronze', levels: [0, 1, 2, 3, 4, 5, 6] },
  { range: 'Silver', levels: [7, 8, 9, 10, 11, 12] },
  { range: 'Gold', levels: [13, 14, 15, 16, 17, 18] },
  { range: 'Platinum', levels: [19, 20, 21, 22, 23, 24] },
  { range: 'Diamond', levels: [25, 26, 27, 28, 29, 30] },
];

export const tierRanges = ['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'];

// Helper
const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randDec = (min: number, max: number) => +(Math.random() * (max - min) + min).toFixed(2);
const pick = <T>(arr: T[]): T => arr[rand(0, arr.length - 1)];

const accounts = [
  'player_ace', 'lucky_star', 'king_bet', 'golden_fish', 'mega_win',
  'dragon_88', 'royal_flush', 'big_boss', 'phantom_x', 'silver_fox',
  'thunder_01', 'neon_rider', 'alpha_dog', 'moon_walker', 'fire_bird',
  'ocean_wave', 'storm_chas', 'pixel_hero', 'iron_will', 'jade_tiger',
  'ruby_queen', 'blaze_run', 'crystal_k', 'nova_star', 'shadow_z',
  'titan_gold', 'viper_bet', 'wolf_pack', 'eagle_eye', 'lion_heart',
];

const rewardNodes = [6, 7, 16, 17, 26, 27];

function getTierRange(level: number): string {
  if (level <= 6) return 'Bronze';
  if (level <= 12) return 'Silver';
  if (level <= 18) return 'Gold';
  if (level <= 24) return 'Platinum';
  return 'Diamond';
}

// ==================== VIP Check-in Log ====================
export interface CheckinLogItem {
  id: number;
  account: string;
  uid: string;
  vipLevel: number;
  tierRange: string;
  checkinDay: string;
  consecutiveBefore: number;
  consecutiveAfter: number;
  checkinType: 'normal' | 'makeup';
  makeupDeposit: number | null;
  rewardNode: number | null;
  currentCycle: number;
  checkinTime: string;
}

export function generateCheckinLogs(count: number = 51): CheckinLogItem[] {
  const logs: CheckinLogItem[] = [];
  for (let i = 0; i < count; i++) {
    const vipLevel = rand(0, 30);
    const isMakeup = Math.random() < 0.08;
    const before = rand(0, 25);
    const after = before + 1;
    const triggered = rewardNodes.find(n => n > before && n <= after) || null;
    const daysAgo = rand(0, 60);

    logs.push({
      id: i + 1,
      account: pick(accounts),
      uid: `${rand(100000, 999999)}`,
      vipLevel,
      tierRange: getTierRange(vipLevel),
      checkinDay: dayjs().subtract(daysAgo, 'day').format('YYYY-MM-DD'),
      consecutiveBefore: before,
      consecutiveAfter: after,
      checkinType: isMakeup ? 'makeup' : 'normal',
      makeupDeposit: isMakeup ? randDec(200, 5000) : null,
      rewardNode: triggered,
      currentCycle: rand(1, 5),
      checkinTime: dayjs().subtract(daysAgo, 'day').subtract(rand(0, 23), 'hour').format('YYYY-MM-DD HH:mm:ss'),
    });
  }
  return logs.sort((a, b) => b.checkinTime.localeCompare(a.checkinTime));
}

// ==================== VIP Rewards ====================
export interface RewardItem {
  id: number;
  account: string;
  uid: string;
  vipLevel: number;
  tierRange: string;
  rewardType: string;
  bonusAmount: number;
  freeSpins: number;
  turnoverMultiplier: number;
  claimStatus: 'pending' | 'claimed';
  distributionDate: string;
  claimDate: string | null;
}

const rewardTypes = ['簽到獎勵', '升級禮金', '生日禮金', '半月禮金', '返現獎勵'];

export function generateRewards(count: number = 35): RewardItem[] {
  const rewards: RewardItem[] = [];
  for (let i = 0; i < count; i++) {
    const vipLevel = rand(0, 30);
    const claimed = Math.random() > 0.3;
    const daysAgo = rand(0, 45);
    const distDate = dayjs().subtract(daysAgo, 'day');

    rewards.push({
      id: i + 1,
      account: pick(accounts),
      uid: `${rand(100000, 999999)}`,
      vipLevel,
      tierRange: getTierRange(vipLevel),
      rewardType: pick(rewardTypes),
      bonusAmount: randDec(10, 500),
      freeSpins: rand(0, 100),
      turnoverMultiplier: pick([1, 2, 3, 5, 8]),
      claimStatus: claimed ? 'claimed' : 'pending',
      distributionDate: distDate.format('YYYY-MM-DD HH:mm:ss'),
      claimDate: claimed ? distDate.add(rand(0, 3), 'day').format('YYYY-MM-DD HH:mm:ss') : null,
    });
  }
  return rewards.sort((a, b) => b.distributionDate.localeCompare(a.distributionDate));
}

// ==================== Free Spin Grant (派發記錄) ====================
export interface FreeSpinGrantItem {
  id: string;
  name: string;
  coverImage: string | null;
  playerId: string;
  sourceType: 'activity' | 'manual';
  sourceActivityName: string | null;
  grantType: 'open' | 'provider' | 'game';
  providerCode: string | null;
  providerName: string | null;
  providerActivityCode?: string | null;
  providerTemplateCode?: string | null;
  grantedGames: { code: string; name: string }[] | null;
  selectedGame: { code: string; name: string } | null;
  totalSpins: number;
  usedSpins: number;
  betAmount: number;
  totalWin: number;
  wagerMultiple: number | null;
  gameRestriction: {
    gameTypes: GameType[];
    providers: string[];
    games: { code: string; name: string }[];
  } | null;
  claimStatus: 'claimed' | 'in_use' | 'completed' | 'expired' | 'voided';
  dispatchSummary: {
    lastAttemptAt: string | null;
    lastAttemptResult: 'success' | 'fail' | null;
    lastFailureReason: string | null;
    failedAttemptCount: number;
    successAttemptCount: number;
    attempts: Array<{
      attemptedAt: string;
      result: 'success' | 'fail';
      vendorErrorCode: string | null;
      vendorMessage: string | null;
    }>;
  };
  vendorEventId: string | null;
  currency: string;
  minWithdraw: number | null;
  maxWithdraw: number | null;
  expireAt: string;
  usedAt: string | null;
  settledAt: string | null;
  voidedAt: string | null;
  voidedBy: string | null;
  voidReason: string | null;
  createdBy: string;
  batchNo: string | null;
  createdAt: string;
  remark: string | null;
}

export type BatchIdentifierType = 'phone' | 'uid' | 'account';

export interface BatchSourceEntry {
  identifier: string;
  spinOverride: number | null;
}

export interface BatchResolvedSourceEntry extends BatchSourceEntry {
  playerId: string | null;
}

export interface BatchResultRow {
  key: string;
  identifierRaw: string;
  userId: string | null;
  status: 'success' | 'failed';
  failureReason: string | null;
}

export type BatchDispatchStatus = 'processing' | 'completed' | 'partial_failed' | 'failed';

export interface BatchDispatchTask {
  id: string;
  activityName: string;
  operator: string;
  submittedAt: string;
  finishedAt: string | null;
  total: number;
  processed: number;
  successCount: number;
  failedCount: number;
  status: BatchDispatchStatus;
  failedList: BatchResultRow[];
  config: {
    identifierType: BatchIdentifierType;
    entries: BatchResolvedSourceEntry[];
    formValues: Record<string, unknown>;
  };
}

const mockTaskFormValues: Record<string, unknown> = {
  name: 'VIP 週末 Free Spin',
  activityName: 'VIP月禮',
  grantType: 'open',
  totalSpins: 20,
  expireDays: 7,
};

export const mockDispatchTasks: BatchDispatchTask[] = [
  {
    id: `BAT-${dayjs().format('YYYYMMDD')}-1842`,
    activityName: 'VIP 週末 Free Spin',
    operator: 'darren@filbetph.com',
    submittedAt: dayjs().hour(15).minute(20).second(8).format('YYYY-MM-DD HH:mm:ss'),
    finishedAt: dayjs().hour(15).minute(20).second(13).format('YYYY-MM-DD HH:mm:ss'),
    total: 120,
    processed: 120,
    successCount: 120,
    failedCount: 0,
    status: 'completed',
    failedList: [],
    config: {
      identifierType: 'uid',
      entries: [],
      formValues: mockTaskFormValues,
    },
  },
  {
    id: `BAT-${dayjs().subtract(1, 'day').format('YYYYMMDD')}-9265`,
    activityName: '新遊戲推廣',
    operator: 'ops.alice@filbetph.com',
    submittedAt: dayjs().subtract(1, 'day').hour(11).minute(5).second(20).format('YYYY-MM-DD HH:mm:ss'),
    finishedAt: dayjs().subtract(1, 'day').hour(11).minute(5).second(25).format('YYYY-MM-DD HH:mm:ss'),
    total: 50,
    processed: 50,
    successCount: 47,
    failedCount: 3,
    status: 'partial_failed',
    failedList: [
      { key: 'seed-partial-1', identifierRaw: 'missing_player_01', userId: null, status: 'failed', failureReason: '會員不存在' },
      { key: 'seed-partial-2', identifierRaw: 'player_ace', userId: 'player_ace', status: 'failed', failureReason: '供應商回傳失敗（vendor_timeout）' },
      { key: 'seed-partial-3', identifierRaw: 'lucky_star', userId: 'lucky_star', status: 'failed', failureReason: '供應商回傳失敗（vendor_maintenance）' },
    ],
    config: {
      identifierType: 'account',
      entries: [
        { identifier: 'missing_player_01', spinOverride: null, playerId: null },
        { identifier: 'player_ace', spinOverride: 30, playerId: 'player_ace' },
        { identifier: 'lucky_star', spinOverride: 30, playerId: 'lucky_star' },
      ],
      formValues: { ...mockTaskFormValues, name: '新遊戲推廣', activityName: '新遊戲推廣', totalSpins: 30 },
    },
  },
  {
    id: `BAT-${dayjs().format('YYYYMMDD')}-4307`,
    activityName: '測試會員批次',
    operator: 'risk.bob@filbetph.com',
    submittedAt: dayjs().hour(9).minute(42).second(10).format('YYYY-MM-DD HH:mm:ss'),
    finishedAt: dayjs().hour(9).minute(42).second(14).format('YYYY-MM-DD HH:mm:ss'),
    total: 2,
    processed: 2,
    successCount: 0,
    failedCount: 2,
    status: 'failed',
    failedList: [
      { key: 'seed-failed-1', identifierRaw: 'unknown_001', userId: null, status: 'failed', failureReason: '會員不存在' },
      { key: 'seed-failed-2', identifierRaw: 'unknown_002', userId: null, status: 'failed', failureReason: '會員不存在' },
    ],
    config: {
      identifierType: 'uid',
      entries: [
        { identifier: 'unknown_001', spinOverride: null, playerId: null },
        { identifier: 'unknown_002', spinOverride: null, playerId: null },
      ],
      formValues: { ...mockTaskFormValues, name: '測試會員批次' },
    },
  },
];

const providers = [
  {
    code: 'FC', name: 'FC Game',
    games: [
      { code: 'FC_SWEET', name: 'Sweet Bonanza' },
      { code: 'FC_NIGHT', name: 'Night Market' },
      { code: 'FC_LUCKY', name: 'Lucky Fortune' },
    ],
  },
  {
    code: 'JDB', name: 'JDB',
    games: [
      { code: 'JDB_ZEUS', name: 'Zeus' },
      { code: 'JDB_COW', name: 'Cowboys' },
      { code: 'JDB_FISH', name: 'Fishing God' },
    ],
  },
  {
    code: 'JILI', name: 'JILI',
    games: [
      { code: 'JILI_GOLD', name: 'Golden Empire' },
      { code: 'JILI_CRAZY', name: 'Crazy777' },
      { code: 'JILI_BOOM', name: 'Boom Legend' },
    ],
  },
  {
    code: 'PG', name: 'PG SOFT',
    games: [
      { code: 'PG_MAHJONG', name: 'Mahjong Ways' },
      { code: 'PG_GEMS', name: 'Gems Bonanza' },
      { code: 'PG_DRAGON', name: 'Dragon Hatch' },
    ],
  },
  {
    code: 'PP', name: 'Pragmatic Play',
    games: [
      { code: 'PP_GATES', name: 'Gates of Olympus' },
      { code: 'PP_BIGBASS', name: 'Big Bass Bonanza' },
      { code: 'PP_STARLIGHT', name: 'Starlight Princess' },
    ],
  },
  {
    code: 'PT', name: 'Playtech',
    games: [
      { code: 'PT_AOG', name: 'Age of the Gods' },
      { code: 'PT_BUFFALO', name: 'Buffalo Blitz' },
      { code: 'PT_GREATBLUE', name: 'Great Blue' },
    ],
  },
];

const activities = ['春節首存活動', 'VIP月禮', '週年慶活動', '新遊戲推廣', null];
const betAmounts = [0.20, 0.50, 1.00, 2.00, 5.00];
const claimStatuses: Exclude<FreeSpinGrantItem['claimStatus'], 'voided'>[] = ['claimed', 'in_use', 'completed', 'expired'];
const grantNames = ['春節幸運轉', 'VIP尊享轉', '週年大禮轉', '新遊嘗鮮轉', '手動補發轉', '活動回饋轉'];
const createdBys = ['system', 'jack@filbetph.com', 'darren@filbetph.com', 'admin@filbetph.com'];
export const vendorErrorCodes = [
  'vendor_timeout',
  'vendor_5xx',
  'invalid_player',
  'duplicate',
  'game_unavailable',
  'vendor_maintenance',
] as const;
const wagerMultiples = [1, 5, 10, 20, 30];

const toSvgDataUrl = (svg: string) => `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;

const mockFreeSpinCoverImages = [
  toSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
    <defs>
      <linearGradient id="g1" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#0f766e" />
        <stop offset="100%" stop-color="#5eead4" />
      </linearGradient>
    </defs>
    <rect width="400" height="500" rx="28" fill="url(#g1)" />
    <circle cx="320" cy="90" r="72" fill="rgba(255,255,255,0.18)" />
    <text x="36" y="118" fill="#ffffff" font-size="28" font-family="Arial, sans-serif" font-weight="700">FREE SPIN</text>
    <text x="36" y="164" fill="#ccfbf1" font-size="18" font-family="Arial, sans-serif">Lucky Night</text>
    <text x="36" y="420" fill="#ffffff" font-size="88" font-family="Arial, sans-serif" font-weight="700">FS</text>
  </svg>`),
  toSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
    <defs>
      <linearGradient id="g2" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#1d4ed8" />
        <stop offset="100%" stop-color="#93c5fd" />
      </linearGradient>
    </defs>
    <rect width="400" height="500" rx="28" fill="url(#g2)" />
    <path d="M0 360 C110 300 210 430 400 320 L400 500 L0 500 Z" fill="rgba(255,255,255,0.16)" />
    <text x="36" y="108" fill="#dbeafe" font-size="20" font-family="Arial, sans-serif">VIP Exclusive</text>
    <text x="36" y="156" fill="#ffffff" font-size="36" font-family="Arial, sans-serif" font-weight="700">Ocean Rush</text>
    <text x="36" y="422" fill="#ffffff" font-size="92" font-family="Arial, sans-serif" font-weight="700">FS</text>
  </svg>`),
  toSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
    <defs>
      <linearGradient id="g3" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#be123c" />
        <stop offset="100%" stop-color="#fb7185" />
      </linearGradient>
    </defs>
    <rect width="400" height="500" rx="28" fill="url(#g3)" />
    <rect x="34" y="42" width="126" height="34" rx="17" fill="rgba(255,255,255,0.18)" />
    <text x="52" y="66" fill="#ffe4e6" font-size="18" font-family="Arial, sans-serif">Event Bonus</text>
    <text x="36" y="144" fill="#ffffff" font-size="34" font-family="Arial, sans-serif" font-weight="700">Golden Burst</text>
    <text x="36" y="418" fill="#ffffff" font-size="90" font-family="Arial, sans-serif" font-weight="700">FS</text>
  </svg>`),
  toSvgDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500" viewBox="0 0 400 500">
    <defs>
      <linearGradient id="g4" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="#7c2d12" />
        <stop offset="100%" stop-color="#fdba74" />
      </linearGradient>
    </defs>
    <rect width="400" height="500" rx="28" fill="url(#g4)" />
    <circle cx="92" cy="96" r="58" fill="rgba(255,255,255,0.16)" />
    <text x="36" y="152" fill="#fff7ed" font-size="20" font-family="Arial, sans-serif">Festival Pick</text>
    <text x="36" y="198" fill="#ffffff" font-size="34" font-family="Arial, sans-serif" font-weight="700">Sunset Reels</text>
    <text x="36" y="418" fill="#ffffff" font-size="90" font-family="Arial, sans-serif" font-weight="700">FS</text>
  </svg>`),
];

type RestrictionProvider = {
  code: string;
  name: string;
  games: { code: string; name: string }[];
};

export const freeSpinRestrictionCatalog: Record<GameType, RestrictionProvider[]> = {
  Slots: [
    {
      code: 'JILI',
      name: 'JILI',
      games: [
        { code: 'super_ace', name: 'Super Ace' },
        { code: 'fortune_gems', name: 'Fortune Gems' },
        { code: 'golden_empire', name: 'Golden Empire' },
      ],
    },
    {
      code: 'PG',
      name: 'PG SOFT',
      games: [
        { code: 'mahjong_ways', name: 'Mahjong Ways' },
        { code: 'fortune_tiger', name: 'Fortune Tiger' },
        { code: 'fortune_rabbit', name: 'Fortune Rabbit' },
      ],
    },
    {
      code: 'PP',
      name: 'Pragmatic Play',
      games: [
        { code: 'sweet_bonanza', name: 'Sweet Bonanza' },
        { code: 'gates_olympus', name: 'Gates of Olympus' },
        { code: 'starlight_princess', name: 'Starlight Princess' },
      ],
    },
    {
      code: 'PT',
      name: 'Playtech',
      games: [
        { code: 'PT_AOG', name: 'Age of the Gods' },
        { code: 'PT_BUFFALO', name: 'Buffalo Blitz' },
        { code: 'PT_GREATBLUE', name: 'Great Blue' },
      ],
    },
  ],
  Fishing: [
    {
      code: 'JDB',
      name: 'JDB',
      games: [
        { code: 'fishing_god', name: 'Fishing God' },
        { code: 'dragon_master', name: 'Dragon Master' },
        { code: 'ocean_king', name: 'Ocean King' },
      ],
    },
    {
      code: 'FC',
      name: 'FC Game',
      games: [
        { code: 'deep_sea_hunter', name: 'Deep Sea Hunter' },
        { code: 'golden_shark', name: 'Golden Shark' },
        { code: 'fishing_party', name: 'Fishing Party' },
      ],
    },
  ],
  Sports: [
    {
      code: 'SABA',
      name: 'SABA Sports',
      games: [
        { code: 'football_parlay', name: 'Football Parlay' },
        { code: 'basketball_handicap', name: 'Basketball Handicap' },
        { code: 'tennis_match_winner', name: 'Tennis Match Winner' },
      ],
    },
    {
      code: 'SBO',
      name: 'SBO Sports',
      games: [
        { code: 'live_soccer', name: 'Live Soccer' },
        { code: 'nba_specials', name: 'NBA Specials' },
        { code: 'esports_match', name: 'Esports Match' },
      ],
    },
  ],
  Table: [
    {
      code: 'WM',
      name: 'WM Casino',
      games: [
        { code: 'classic_baccarat', name: 'Classic Baccarat' },
        { code: 'speed_baccarat', name: 'Speed Baccarat' },
        { code: 'dragon_tiger', name: 'Dragon Tiger' },
      ],
    },
    {
      code: 'AG',
      name: 'Asia Gaming',
      games: [
        { code: 'roulette_gold', name: 'Roulette Gold' },
        { code: 'sicbo_pro', name: 'Sic Bo Pro' },
        { code: 'blackjack_plus', name: 'Blackjack Plus' },
      ],
    },
  ],
  Live: [
    {
      code: 'EVO',
      name: 'Evolution',
      games: [
        { code: 'lightning_roulette', name: 'Lightning Roulette' },
        { code: 'crazy_time', name: 'Crazy Time' },
        { code: 'monopoly_live', name: 'Monopoly Live' },
      ],
    },
    {
      code: 'SEXY',
      name: 'Sexy Gaming',
      games: [
        { code: 'live_baccarat', name: 'Live Baccarat' },
        { code: 'vip_roulette', name: 'VIP Roulette' },
        { code: 'speed_blackjack', name: 'Speed Blackjack' },
      ],
    },
  ],
  Arcade: [
    {
      code: 'KA',
      name: 'KA Gaming',
      games: [
        { code: 'fruit_party_arcade', name: 'Fruit Party Arcade' },
        { code: 'space_shooter', name: 'Space Shooter' },
        { code: 'monster_blast', name: 'Monster Blast' },
      ],
    },
    {
      code: 'JILI',
      name: 'JILI',
      games: [
        { code: 'boxing_king', name: 'Boxing King' },
        { code: 'jump_high', name: 'Jump High' },
        { code: 'bubble_pop', name: 'Bubble Pop' },
      ],
    },
  ],
  Bingo: [
    {
      code: 'SPRIBE',
      name: 'Spribe',
      games: [
        { code: 'bingo_blast', name: 'Bingo Blast' },
        { code: 'lucky_90', name: 'Lucky 90' },
        { code: 'speed_bingo', name: 'Speed Bingo' },
      ],
    },
    {
      code: 'JDB',
      name: 'JDB',
      games: [
        { code: 'bingo_party', name: 'Bingo Party' },
        { code: 'super_bingo', name: 'Super Bingo' },
        { code: 'fortune_bingo', name: 'Fortune Bingo' },
      ],
    },
  ],
};

const sampleUnique = <T>(items: T[], minCount: number, maxCount: number): T[] => {
  const pool = [...items];
  const target = Math.min(pool.length, rand(minCount, Math.min(maxCount, pool.length)));
  const picked: T[] = [];

  while (picked.length < target && pool.length > 0) {
    const index = rand(0, pool.length - 1);
    picked.push(pool[index]);
    pool.splice(index, 1);
  }

  return picked;
};

type DispatchAttempt = FreeSpinGrantItem['dispatchSummary']['attempts'][number];

const buildAttemptTime = (baseTime: dayjs.Dayjs, index: number, total: number, recentFailure: boolean) => {
  if (recentFailure && index === total - 1) {
    return dayjs().subtract(rand(5, 50), 'minute').format('YYYY-MM-DD HH:mm:ss');
  }

  return baseTime
    .add(index * rand(1, 6) + rand(0, 2), 'hour')
    .format('YYYY-MM-DD HH:mm:ss');
};

const buildDispatchSummary = (
  claimStatus: FreeSpinGrantItem['claimStatus'],
  createdAt: string
): FreeSpinGrantItem['dispatchSummary'] => {
  const baseTime = dayjs(createdAt);
  const attempts: DispatchAttempt[] = [];
  const roll = Math.random();
  const pushAttempt = (
    result: DispatchAttempt['result'],
    index: number,
    total: number,
    recentFailure: boolean
  ) => {
    const vendorErrorCode = result === 'fail' ? pick([...vendorErrorCodes]) : null;
    attempts.push({
      attemptedAt: buildAttemptTime(baseTime, index, total, recentFailure),
      result,
      vendorErrorCode,
      vendorMessage: vendorErrorCode ? `mock:${vendorErrorCode}` : null,
    });
  };

  if (claimStatus === 'claimed') {
    if (roll < 0.75) {
      return {
        lastAttemptAt: null,
        lastAttemptResult: null,
        lastFailureReason: null,
        failedAttemptCount: 0,
        successAttemptCount: 0,
        attempts: [],
      };
    }

    const consecutiveFailures = roll < 0.95 ? rand(1, 2) : rand(3, 5);
    const recentFailure = consecutiveFailures >= 3 ? Math.random() < 0.6 : Math.random() < 0.35;
    for (let i = 0; i < consecutiveFailures; i++) {
      pushAttempt('fail', i, consecutiveFailures, recentFailure);
    }
  } else if (claimStatus === 'in_use' || claimStatus === 'completed' || claimStatus === 'expired') {
    const failedBeforeSuccess = roll < 0.6
      ? 0
      : roll < 0.9
        ? rand(1, 2)
        : rand(3, 5);
    const successCount = rand(1, 2);
    const total = failedBeforeSuccess + successCount;

    for (let i = 0; i < failedBeforeSuccess; i++) {
      pushAttempt('fail', i, total, false);
    }
    for (let i = 0; i < successCount; i++) {
      pushAttempt('success', failedBeforeSuccess + i, total, false);
    }
  } else if (claimStatus === 'voided') {
    if (roll >= 0.5) {
      const failedAttempts = rand(1, 4);
      const recentFailure = failedAttempts >= 3 ? Math.random() < 0.5 : Math.random() < 0.25;
      for (let i = 0; i < failedAttempts; i++) {
        pushAttempt('fail', i, failedAttempts, recentFailure);
      }
    }
  }

  if (attempts.length === 0) {
    return {
      lastAttemptAt: null,
      lastAttemptResult: null,
      lastFailureReason: null,
      failedAttemptCount: 0,
      successAttemptCount: 0,
      attempts,
    };
  }

  const lastAttempt = attempts[attempts.length - 1];
  const lastFailureAttempt = [...attempts].reverse().find((attempt) => attempt.result === 'fail') || null;
  const failedAttemptCount = attempts.filter((attempt) => attempt.result === 'fail').length;

  return {
    lastAttemptAt: lastAttempt.attemptedAt,
    lastAttemptResult: lastAttempt.result,
    lastFailureReason: lastFailureAttempt?.vendorErrorCode || null,
    failedAttemptCount,
    successAttemptCount: attempts.filter((attempt) => attempt.result === 'success').length,
    attempts,
  };
};

export function generateFreeSpinGrants(count: number = 60): FreeSpinGrantItem[] {
  const grants: FreeSpinGrantItem[] = [];
  const ptProvider = providers.find((provider) => provider.code === 'PT')!;
  for (let i = 0; i < count; i++) {
    const grantType = i < 2 ? 'game' : pick<FreeSpinGrantItem['grantType']>(['open', 'provider', 'game']);
    const provider = i < 2 ? ptProvider : pick(providers);
    const claimStatus: FreeSpinGrantItem['claimStatus'] = Math.random() < 0.05 ? 'voided' : pick(claimStatuses);
    const sourceType: FreeSpinGrantItem['sourceType'] = Math.random() < 0.7 ? 'activity' : 'manual';
    const activityName = sourceType === 'activity' ? pick(activities.filter(a => a !== null) as string[]) : null;
    const totalSpins = pick([10, 20, 30, 50, 100]);
    const hasUsed = claimStatus === 'in_use' || claimStatus === 'completed';
    const usedSpins = hasUsed ? (claimStatus === 'completed' ? totalSpins : rand(1, totalSpins - 1)) : 0;
    const betAmount = pick(betAmounts);
    const totalWin = hasUsed ? +(usedSpins * betAmount * randDec(0, 3)).toFixed(2) : 0;
    const daysAgo = rand(0, 60);
    const createdAt = dayjs().subtract(daysAgo, 'day').subtract(rand(0, 23), 'hour').format('YYYY-MM-DD HH:mm:ss');
    const expireDays = rand(3, 30);
    const expireAt = dayjs(createdAt).add(expireDays, 'day').format('YYYY-MM-DD HH:mm:ss');
    const dispatchSummary = buildDispatchSummary(claimStatus, createdAt);
    const hasSuccessAttempt = dispatchSummary.successAttemptCount > 0;
    const coverImage = Math.random() < 0.3 ? pick(mockFreeSpinCoverImages) : null;
    const usedAt = hasUsed || usedSpins > 0
      ? dayjs(createdAt).add(rand(0, expireDays - 1), 'day').format('YYYY-MM-DD HH:mm:ss')
      : null;
    const wagerMultiple = Math.random() < 0.8 ? pick(wagerMultiples) : null;

    let gameRestriction: FreeSpinGrantItem['gameRestriction'] = null;
    if (Math.random() < 0.6) {
      const selectedGameTypes = Math.random() < 0.7
        ? ['Slots' as GameType]
        : sampleUnique(Object.keys(freeSpinRestrictionCatalog) as GameType[], 1, 3);
      const providerPool = selectedGameTypes.flatMap((gameType) =>
        freeSpinRestrictionCatalog[gameType].map((restrictionProvider) => ({
          gameType,
          provider: restrictionProvider,
        }))
      );
      const selectedProviderEntries = sampleUnique(providerPool, 1, 3);
      const gamePool = selectedProviderEntries.flatMap(({ provider: restrictionProvider }) => restrictionProvider.games);
      const selectedGames = sampleUnique(gamePool, 1, 5);

      gameRestriction = {
        gameTypes: selectedGameTypes,
        providers: selectedProviderEntries.map(({ provider: restrictionProvider }) => restrictionProvider.code),
        games: selectedGames,
      };
    }

    let grantedGames: { code: string; name: string }[] | null = null;
    let providerCode: string | null = null;
    let providerName: string | null = null;

    if (grantType === 'provider') {
      providerCode = provider.code;
      providerName = provider.name;
    } else if (grantType === 'game') {
      providerCode = provider.code;
      providerName = provider.name;
      const numGames = i < 2 ? i + 1 : rand(1, provider.games.length);
      grantedGames = provider.games.slice(0, numGames);
    }

    let selectedGame: { code: string; name: string } | null = null;
    if (hasUsed) {
      if (grantedGames && grantedGames.length > 0) {
        selectedGame = pick(grantedGames);
      } else {
        const useProvider = provider;
        selectedGame = pick(useProvider.games);
        if (grantType === 'open') {
          providerCode = useProvider.code;
          providerName = useProvider.name;
        }
      }
    }
    const voidedAt = claimStatus === 'voided'
      ? dayjs(createdAt).add(rand(1, Math.max(expireDays - 1, 1)), 'hour').format('YYYY-MM-DD HH:mm:ss')
      : null;
    const voidedBy = claimStatus === 'voided' ? 'darren@filbetph.com' : null;
    const voidReason = claimStatus === 'voided' ? '派發失敗，作廢處理' : null;
    const isBatch = i < 16;
    const batchNo = i < 10 ? mockDispatchTasks[0].id
      : i < 16 ? mockDispatchTasks[1].id
      : null;

    grants.push({
      id: `FSG${String(i + 1).padStart(5, '0')}`,
      name: pick(grantNames),
      coverImage,
      playerId: pick(accounts),
      sourceType: isBatch ? 'manual' : sourceType,
      sourceActivityName: isBatch ? null : activityName,
      grantType,
      providerCode,
      providerName,
      providerTemplateCode: providerCode === 'PT' ? '67183' : null,
      grantedGames,
      selectedGame,
      totalSpins,
      usedSpins,
      betAmount,
      totalWin,
      wagerMultiple,
      gameRestriction,
      claimStatus,
      dispatchSummary,
      vendorEventId: hasSuccessAttempt ? `VE${rand(100000, 999999)}` : null,
      currency: 'PHP',
      minWithdraw: providerCode !== 'PT' && Math.random() > 0.4 ? randDec(100, 500) : null,
      maxWithdraw: providerCode !== 'PT' && Math.random() > 0.4 ? randDec(1000, 5000) : null,
      expireAt,
      usedAt,
      settledAt: claimStatus === 'completed'
        ? dayjs(usedAt || createdAt).add(rand(1, 24), 'hour').format('YYYY-MM-DD HH:mm:ss')
        : null,
      voidedAt,
      voidedBy,
      voidReason,
      createdBy: isBatch ? 'admin (batch)' : pick(createdBys),
      batchNo,
      createdAt,
      remark: Math.random() > 0.7 ? '客服手動補發' : null,
    });
  }
  return grants.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// ==================== VIP Config ====================
export interface VipConfigItem {
  id: number;
  tierRange: string;
  vipLevel: number;
  xpRequired: number;
  upgradeBonus: number;
  birthdayBonus: number;
  biweeklyBonus: number;
  depositMin: number;
  flowRequirement: number;
  dailyNegReturn: number;
  makeupLimit: number;
  makeupDeposit: number;
  rewardDay6: number;
  rewardDay7: number;
  rewardDay16: number;
  rewardDay17: number;
  rewardDay26: number;
  rewardDay27: number;
  maintainer: string;
  maintainTime: string;
}

export function generateVipConfig(): VipConfigItem[] {
  const configs: VipConfigItem[] = [];
  let id = 1;

  for (const tier of vipTiers) {
    for (const level of tier.levels) {
      const factor = level + 1;
      configs.push({
        id: id++,
        tierRange: tier.range,
        vipLevel: level,
        xpRequired: level === 0 ? 0 : level * 1000 + rand(0, 500),
        upgradeBonus: level === 0 ? 0 : +(factor * 15).toFixed(0),
        birthdayBonus: +(factor * 10).toFixed(0),
        biweeklyBonus: +(factor * 5).toFixed(0),
        depositMin: Math.max(100, 1000 - level * 30),
        flowRequirement: factor * 3,
        dailyNegReturn: +(0.1 + level * 0.05).toFixed(2),
        makeupLimit: Math.min(1 + Math.floor(level / 6), 5),
        makeupDeposit: Math.max(200, 2000 - level * 60),
        rewardDay6: +(factor * 2).toFixed(0),
        rewardDay7: +(factor * 5).toFixed(0),
        rewardDay16: +(factor * 8).toFixed(0),
        rewardDay17: +(factor * 12).toFixed(0),
        rewardDay26: +(factor * 18).toFixed(0),
        rewardDay27: +(factor * 30).toFixed(0),
        maintainer: pick(['system', 'jack@filbetph.com', 'darren@filbetph.com']),
        maintainTime: dayjs().subtract(rand(0, 30), 'day').format('YYYY-MM-DD HH:mm:ss'),
      });
    }
  }
  return configs;
}

// ==================== Members ====================
export interface LinkedAccount {
  provider: 'facebook' | 'google';
  account: string;
}

export interface MemberItem {
  id: number;
  uid: string;
  account: string;
  nickname: string;
  realName: string;
  phone: string;
  gender: '男' | '女';
  email: string;
  linkedAccounts: LinkedAccount[];
  mallTokenBalance: number;
  trafficSource: string;
  storeName: string;
  walletBalance: number;
  agentStatus: '未開啟' | '已開啟';
  memberStatus: 'Verified' | 'Unverified' | 'Suspended';
  kycStatus: 'Approved' | 'Pending' | 'Rejected' | 'Not Submitted';
  // 對應後端 fb_members_extra.block_state / banned_state
  // block_state=1 → 全鎖（含登入）；banned_state=1 → 黑名單，同樣全鎖
  blockState: boolean;
  bannedState: boolean;
  // 對應後端 modules/members.go:806 Frozen 規則（註冊滿 72 hr 且 KYC ≠ Approved）
  // mock 不實際計算註冊時間，直接由指定的 UID 列表認定為 Frozen
  frozen: boolean;
  restrictedStatus: string;
  riskLevel: string;
  riskTag: string;
  vipLevel: number;
  xpPoints: number;
  tierRange: string;
  // VIP 進階欄位（手動調整功能用）
  currentLevelXp: number;     // 當前等級內已累積 XP
  keepExpire: string;         // 保級到期日 YYYYMMDD
  vipUpgradeAt: number;       // 上次 VIP 變動時間 ms
  isOnline: boolean;
  lastLoginTime: string;
  loginIP: string;
  loginIPDuplicates: number;
  loginDevice: string;
  loginDeviceDuplicates: number;
  clientVersion: string;
  registerTime: string;
  registerIP: string;
  totalDeposit: number;
  depositCount: number;
  firstDepositTime: string | null;
  lastDepositTime: string | null;
  totalWithdraw: number;
  withdrawCount: number;
  lastWithdrawTime: string | null;
  depositWithdrawDiff: number;
  ggr: number;
  totalBet: number;
  activityBonus: number;
  accountType: '正式' | '測試';
  parentAgentPhone: string;
  inviterPhone: string;
}

// VIP 等級配置（對應 fb_members_vip）
export interface VipLevelConfig {
  level: number;
  tier: string;
  upgradeDiffXp: number;   // 升下一級需要的 XP 差值
  keepLevelXp: number;     // 30 天內需累積的保級 XP（PRD: 升級門檻的 30%）
  upgradeBonus: number;    // 升級禮金（單級）
}

export const vipConfig: VipLevelConfig[] = (() => {
  const configs: VipLevelConfig[] = [];
  for (let level = 0; level <= 30; level++) {
    let baseXp: number;
    let upgradeBonus: number;
    if (level <= 6) {              // Bronze V0-V6
      baseXp = 100 + level * 200;
      upgradeBonus = 17;
    } else if (level <= 12) {      // Silver V7-V12
      baseXp = 2000 + (level - 7) * 800;
      upgradeBonus = 77;
    } else if (level <= 18) {      // Gold V13-V18
      baseXp = 8000 + (level - 13) * 4000;
      upgradeBonus = 377;
    } else if (level <= 24) {      // Platinum V19-V24
      baseXp = 40000 + (level - 19) * 30000;
      upgradeBonus = 777;
    } else {                       // Diamond V25-V29
      baseXp = 300000 + (level - 25) * 300000;
      upgradeBonus = 3777;
    }
    configs.push({
      level,
      tier: getTierRange(level),
      upgradeDiffXp: baseXp,
      keepLevelXp: Math.floor(baseXp * 0.3),
      upgradeBonus,
    });
  }
  return configs;
})();

export function getVipConfig(level: number): VipLevelConfig | undefined {
  return vipConfig.find(c => c.level === level);
}

const phFirstNames = ['Juan', 'Maria', 'Jose', 'Ana', 'Carlo', 'Rosa', 'Miguel', 'Liza', 'Ramon', 'Celia',
  'Felix', 'Gloria', 'Dante', 'Elena', 'Rico', 'Nora', 'Mark', 'Jessa', 'Leo', 'Tina'];
const phLastNames = ['Santos', 'Reyes', 'Cruz', 'Bautista', 'Ocampo', 'Garcia', 'Torres', 'Ramos', 'Flores', 'Mendoza',
  'Dela Cruz', 'Aquino', 'Villanueva', 'Gonzales', 'Castillo', 'Morales', 'Diaz', 'Pascual', 'Andres', 'Lim'];
export interface StoreOption {
  id: number;
  name: string;
  domain: string;
}

// 真實門店列表（來源：門店列表 Excel，門店ID 2–22）
export const storeList: StoreOption[] = [
  { id: 2,  name: '2040 Taft Ave',                  domain: 'taft.filbet.com' },
  { id: 3,  name: 'OVG Estancia - Cebu City',       domain: 'estancia.filbet.com' },
  { id: 4,  name: 'OVG Banilad - Cebu City',        domain: 'banilad.filbet.com' },
  { id: 5,  name: 'OVG Canduman - Cebu City',       domain: 'canduman.filbet.com' },
  { id: 6,  name: 'OVG Punta Princesa - Cebu City', domain: 'puntaprincesa.filbet.com' },
  { id: 7,  name: 'OVG Runway2 - Cebu City',        domain: 'runway2.filbet.com' },
  { id: 8,  name: 'Egames – Sta. Ana',              domain: 'staana.filbet.com' },
  { id: 9,  name: 'Egames – Malibay',               domain: 'malibay.filbet.com' },
  { id: 10, name: 'eBingo - RDM Pandacan',          domain: 'pandacan.filbet.com' },
  { id: 11, name: 'eBingo – San Andres',            domain: 'sanandres.filbet.com' },
  { id: 12, name: 'gotech-test',                    domain: 'gotech-test.filbet.com' },
  { id: 13, name: 'Besteam',                        domain: 'besteam.filbet.com' },
  { id: 14, name: 'Ganado',                         domain: 'ganado.filbet.com' },
  { id: 15, name: 'Grey Force',                     domain: 'greyforce.filbet.com' },
  { id: 16, name: 'NAS Masinag',                    domain: 'masinag.filbet.com' },
  { id: 17, name: 'Olympus Priderock',              domain: 'priderock.filbet.com' },
  { id: 18, name: 'Olympus Banlic',                 domain: 'banlic.filbet.com' },
  { id: 19, name: 'PJS Mayamot',                    domain: 'mayamot.filbet.com' },
  { id: 20, name: 'PJS Promenade',                  domain: 'promenade.filbet.com' },
  { id: 21, name: 'PowerUp - Paco',                 domain: 'paco.filbet.com' },
  { id: 22, name: 'Radiant Bay - Carmona',          domain: 'carmona.filbet.com' },
];
const trafficSources = ['adjust', 'organic', 'facebook', 'google', 'tiktok'];
const loginDevices = ['Android', 'iOS', 'H5'];
const clientVersions = ['3.2.1', '3.1.0', '2.9.5', '-'];
const riskLevels = ['無', '低', '中', '高'];
const riskTags = ['正常', '異常充值', '多帳號', '可疑行為', ''];
const memberStatuses: MemberItem['memberStatus'][] = ['Verified', 'Unverified', 'Suspended'];
const kycStatuses: MemberItem['kycStatus'][] = ['Approved', 'Pending', 'Rejected', 'Not Submitted'];
// ====== Demo UID 配置：每組 UID 強制特定狀態以演示對應自動規則 ======
// Frozen demo：mock 不計算註冊時間，直接由此名單認定為「註冊 > 72 hr 且 KYC 未通過」
// 對應後端 modules/members.go:806；這些 UID 在生成時會強制 kycStatus ∈ {Pending, Rejected, Not Submitted}
const FROZEN_DEMO_UIDS = new Set(['U10003', 'U10007', 'U10015']);
const frozenKycStatuses: MemberItem['kycStatus'][] = ['Pending', 'Rejected', 'Not Submitted'];
// Suspended demo：強制 memberStatus='Suspended' + kycStatus='Approved'（避免 KYC 規則干擾，純 demo 「系統」Tag）
const SUSPENDED_DEMO_UIDS = new Set(['U10010']);
// Blocked demo：強制 blockState=true + kycStatus='Approved'（純 demo「系統」Tag 全鎖）
const BLOCKED_DEMO_UIDS = new Set(['U10025']);
// 黑名單 demo：固定來源與 NDRP 查詢結果；NDRP / KYC 終審拒絕強制 KYC Rejected，人工維持 Approved。
const BLACKLIST_DEMOS: Record<string, { source: MemberBlacklistSource; ndrpStillListed: boolean }> = {
  U10005: { source: 'ndrp', ndrpStillListed: false },
  U10006: { source: 'ndrp', ndrpStillListed: true },
  U10008: { source: 'kyc_final', ndrpStillListed: false },
  U10009: { source: 'manual', ndrpStillListed: false },
};
const restrictedStatuses = ['正常', '提款限制', '登入封鎖', '全功能封鎖'];

function generatePHPhone(): string {
  const prefix = pick(['09', '639']);
  if (prefix === '09') {
    return `09${rand(100000000, 999999999)}`.slice(0, 11);
  }
  return `639${rand(100000000, 999999999)}`.slice(0, 12);
}

function generateIP(): string {
  return `${rand(1, 254)}.${rand(0, 255)}.${rand(0, 255)}.${rand(1, 254)}`;
}

export function generateMembers(count: number = 50): MemberItem[] {
  const members: MemberItem[] = [];
  for (let i = 0; i < count; i++) {
    const statSeed = memberStatMembers[i];
    const vipLevel = rand(0, 30);
    const totalDeposit = randDec(0, 500000);
    const totalWithdraw = randDec(0, totalDeposit * 0.9);
    const depositWithdrawDiff = +(totalDeposit - totalWithdraw).toFixed(2);
    const totalBet = +(totalDeposit * randDec(0.5, 3)).toFixed(2);
    const ggr = +(totalBet * randDec(0.01, 0.08)).toFixed(2);
    const activityBonus = +(rand(0, 5000) + Math.random() * 1000).toFixed(2);
    const daysAgo = rand(0, 365);
    const loginDaysAgo = rand(0, daysAgo);
    const depositCount = rand(0, 200);
    const withdrawCount = rand(0, 100);
    let firstDepositTime: string | null = null;
    let lastDepositTime: string | null = null;
    if (depositCount > 0) {
      const firstAgo = rand(0, daysAgo);
      const lastAgo = rand(0, firstAgo);
      firstDepositTime = dayjs().subtract(firstAgo, 'day').subtract(rand(0, 23), 'hour').format('YYYY-MM-DD HH:mm:ss');
      lastDepositTime = dayjs().subtract(lastAgo, 'day').subtract(rand(0, 23), 'hour').format('YYYY-MM-DD HH:mm:ss');
    }
    const lastWithdrawTime = withdrawCount > 0
      ? dayjs().subtract(rand(0, daysAgo), 'day').subtract(rand(0, 23), 'hour').format('YYYY-MM-DD HH:mm:ss')
      : null;
    const firstName = pick(phFirstNames);
    const lastName = pick(phLastNames);

    // VIP 進階欄位
    const cfg = vipConfig.find(c => c.level === vipLevel);
    const upgradeDiffXp = cfg?.upgradeDiffXp ?? 1000;
    const currentLevelXp = rand(0, Math.floor(upgradeDiffXp * 0.99));
    const vipDaysAgo = rand(0, 60);
    const vipUpgradeAt = dayjs().subtract(vipDaysAgo, 'day').valueOf();
    const keepExpire = dayjs(vipUpgradeAt).add(30, 'day').format('YYYYMMDD');

    const memberUid = statSeed?.uid ?? `U${String(10001 + i)}`;
    const isFrozenDemo = FROZEN_DEMO_UIDS.has(memberUid);
    const isSuspendedDemo = SUSPENDED_DEMO_UIDS.has(memberUid);
    const isBlockedDemo = BLOCKED_DEMO_UIDS.has(memberUid);
    const blacklistDemo = BLACKLIST_DEMOS[memberUid];
    const isAnyAutoRuleDemo = isFrozenDemo || isSuspendedDemo || isBlockedDemo || !!blacklistDemo;
    const account = statSeed?.username ?? `filbet_${rand(10000, 99999)}`;

    members.push({
      id: i + 1,
      uid: memberUid,
      account,
      nickname: `${firstName}${rand(10, 99)}`,
      realName: `${firstName} ${lastName}`,
      phone: generatePHPhone(),
      gender: Math.random() < 0.5 ? '男' : '女',
      email: `${account.toLowerCase()}@mail.com`,
      // 一個會員同時間只會綁定一種社群帳號（目前僅 Facebook）：約半數已綁定、半數未綁定
      linkedAccounts: Math.random() < 0.5
        ? [{ provider: 'facebook' as const, account: `${account.toLowerCase()}@mail.com` }]
        : [],
      mallTokenBalance: rand(0, 5000),
      trafficSource: pick(trafficSources),
      storeName: pick(storeList).name,
      walletBalance: randDec(0, 100000),
      agentStatus: Math.random() < 0.15 ? '已開啟' : '未開啟',
      // Suspended demo 強制 Suspended；其他 auto-rule demo 強制 Verified 避免規則互相干擾；一般會員隨機
      memberStatus: isSuspendedDemo
        ? 'Suspended'
        : isAnyAutoRuleDemo
          ? 'Verified'
          : pick(memberStatuses),
      // KYC：NDRP / KYC 終審拒絕 demo 強制 Rejected；Frozen demo 強制非 Approved；其他 auto-rule demo 強制 Approved；一般會員隨機
      kycStatus: blacklistDemo?.source === 'ndrp' || blacklistDemo?.source === 'kyc_final'
        ? 'Rejected'
        : isFrozenDemo
          ? pick(frozenKycStatuses)
          : isAnyAutoRuleDemo
            ? 'Approved'
            : pick(kycStatuses),
      // 黑名單 ~6%；固定示範 UID 強制 banned
      bannedState: BLACKLIST_DEMOS[memberUid] ? true : Math.random() < 0.06,
      // 封禁 ~3%；BLOCKED_DEMO_UIDS 強制 blockState=true
      blockState: isBlockedDemo ? true : Math.random() < 0.03,
      // Frozen：由 FROZEN_DEMO_UIDS 認定（不依時間計算），對應後端 Frozen 規則
      frozen: isFrozenDemo,
      restrictedStatus: pick(restrictedStatuses),
      riskLevel: pick(riskLevels),
      riskTag: pick(riskTags),
      vipLevel,
      xpPoints: rand(0, vipLevel * 1200 + 500),
      tierRange: getTierRange(vipLevel),
      currentLevelXp,
      keepExpire,
      vipUpgradeAt,
      isOnline: Math.random() < 0.12,
      lastLoginTime: dayjs().subtract(loginDaysAgo, 'day').subtract(rand(0, 23), 'hour').format('YYYY-MM-DD HH:mm:ss'),
      loginIP: generateIP(),
      loginIPDuplicates: rand(1, 5),
      loginDevice: pick(loginDevices),
      loginDeviceDuplicates: rand(1, 4),
      clientVersion: pick(clientVersions),
      registerTime: dayjs().subtract(daysAgo, 'day').format('YYYY-MM-DD HH:mm:ss'),
      registerIP: generateIP(),
      totalDeposit,
      depositCount,
      firstDepositTime,
      lastDepositTime,
      totalWithdraw,
      withdrawCount,
      lastWithdrawTime,
      depositWithdrawDiff,
      ggr,
      totalBet,
      activityBonus,
      accountType: Math.random() < 0.1 ? '測試' : '正式',
      parentAgentPhone: Math.random() < 0.6 ? generatePHPhone() : '-',
      inviterPhone: Math.random() < 0.5 ? generatePHPhone() : '-',
    });
  }
  return members.sort((a, b) => b.registerTime.localeCompare(a.registerTime));
}

// ==================== VIP 等級異動紀錄 ====================
export type VipLevelHistoryTy = 'Upgrade' | 'Degrade' | 'Keep' | 'ManualUpgrade' | 'ManualDowngrade';

export interface VipLevelHistoryItem {
  id: string;
  uid: string;
  username: string;
  ty: VipLevelHistoryTy;
  beforeLevel: number;
  afterLevel: number;
  beforeXp: number;
  changeXp: number;
  afterXp: number;
  remark: string;
  keepExpire: string;       // YYYY-MM-DD
  tierRange: string;
  upgradeRecordId: string;
  createdAt: string;        // ISO time
  operator: string;         // 'system' or admin email
  bonusGranted: number;     // 升級禮金（手動操作可能 0）
  resetKeepTimer: boolean;
}

export const VipHistoryTyColor: Record<VipLevelHistoryTy, string> = {
  Upgrade: 'green',
  Degrade: 'red',
  Keep: 'blue',
  ManualUpgrade: 'green',
  ManualDowngrade: 'red',
};

export const VipHistoryTyLabel: Record<VipLevelHistoryTy, string> = {
  Upgrade: '升級',
  Degrade: '降級',
  Keep: '保級',
  ManualUpgrade: '手動升級',
  ManualDowngrade: '手動降級',
};

export const VipHistoryTyIsManual: Record<VipLevelHistoryTy, boolean> = {
  Upgrade: false,
  Degrade: false,
  Keep: false,
  ManualUpgrade: true,
  ManualDowngrade: true,
};

// ==================== Module-level Store（跨頁共享）====================
// 用 module 作用域保持資料；頁面切換不會 reset
let _members: MemberItem[] | null = null;
const _vipHistoryByUid = new Map<string, VipLevelHistoryItem[]>();

export interface StoreTransferRecord {
  id: string;
  changeTime: string;      // 'YYYY-MM-DD HH:mm:ss'
  fromStoreName: string;
  toStoreName: string;
  operator: string;
  remark: string;
}

const _storeHistoryByUid = new Map<string, StoreTransferRecord[]>();

export function getMembers(): MemberItem[] {
  if (!_members) {
    _members = generateMembers(50);
  }
  return _members;
}

export function getMemberByUid(uid: string): MemberItem | undefined {
  return getMembers().find(m => m.uid === uid);
}

export function getMemberById(id: number): MemberItem | undefined {
  return getMembers().find(m => m.id === id);
}

export function updateMember(id: number, patch: Partial<MemberItem>) {
  const list = getMembers();
  const idx = list.findIndex(m => m.id === id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...patch };
  }
}

export function getVipHistory(uid: string): VipLevelHistoryItem[] {
  if (!_vipHistoryByUid.has(uid)) {
    // 初始化：給每個會員一筆「初始化」紀錄
    const m = getMemberByUid(uid);
    if (m) {
      const initial: VipLevelHistoryItem = {
        id: `INIT-${uid}`,
        uid,
        username: m.account,
        ty: 'Upgrade',
        beforeLevel: 0,
        afterLevel: m.vipLevel,
        beforeXp: 0,
        changeXp: m.xpPoints,
        afterXp: m.xpPoints,
        remark: '初始升級',
        keepExpire: dayjs(m.keepExpire, 'YYYYMMDD').format('YYYY-MM-DD'),
        tierRange: m.tierRange,
        upgradeRecordId: '0',
        createdAt: dayjs(m.vipUpgradeAt).format('YYYY-MM-DD HH:mm:ss'),
        operator: 'system',
        bonusGranted: 0,
        resetKeepTimer: true,
      };
      _vipHistoryByUid.set(uid, [initial]);
    } else {
      _vipHistoryByUid.set(uid, []);
    }
  }
  return _vipHistoryByUid.get(uid) || [];
}

export function appendVipHistory(uid: string, item: VipLevelHistoryItem) {
  const list = getVipHistory(uid);
  list.unshift(item);   // 新的在前
}

export function getStoreHistory(uid: string): StoreTransferRecord[] {
  if (!_storeHistoryByUid.has(uid)) {
    _storeHistoryByUid.set(uid, []);
  }
  return _storeHistoryByUid.get(uid) || [];
}

export function appendStoreHistory(uid: string, record: StoreTransferRecord) {
  const list = getStoreHistory(uid);
  list.unshift(record); // 新的在前
}

// ==================== 會員能力（功能限制）字典與狀態 ====================
// vip-admin 的 capability key 與後端 modules/members.go 的 MemberState 對應：
//   login    → ProhibitLogin
//   deposit  → ProhibitDeposit
//   withdraw → ProhibitWithdraw
//   bet      → ProhibitGame   (UI 用「投注」更貼近運營語言，底層 = 進入遊戲)
// 後端是「OR 疊加」：自動規則(KYC/state/banned) OR 手動鎖 → 最終限制
export type CapabilityCategory = '財務' | '行為' | '風控' | '行銷';
// source 區分鎖的來源：manual=後台手動加；其餘為自動規則衍生（衍生來源不會出現在手動鎖記錄中）
// blacklist 專指後端 banned_state=1 觸發的黑名單規則，獨立於 risk_engine 以便 UI 顯示「黑名單」Tag
export type CapabilitySource = 'manual' | 'risk_engine' | 'kyc_flow' | 'system' | 'blacklist';
export type CapabilityAction = 'open' | 'close' | 'update';

export interface CapabilityDictItem {
  key: string;
  nameZh: string;
  nameEn: string;
  category: CapabilityCategory;
  color: string;        // antd Tag 顏色 token
  sortOrder: number;
  enabled: boolean;
  description?: string;
}

export interface MemberCapabilityState {
  capabilityKey: string;
  restricted: boolean;
  reason: string;
  source: CapabilitySource;
  restrictedAt: string;          // YYYY-MM-DD HH:mm:ss
  restrictedUntil: string | null; // null = 永久
  operator: string;
}

export interface MemberCapabilityLog {
  id: string;
  createdAt: string;
  capabilityKey: string;
  action: CapabilityAction;
  reason: string;
  source: CapabilitySource;
  restrictedUntil: string | null;
  operator: string;
}

// 自動規則衍生鎖（不入庫，由 deriveAutoRestrictions 從會員狀態計算）
export interface AutoRestriction {
  capabilityKey: string;
  reason: string;          // 觸發描述
  source: Exclude<CapabilitySource, 'manual'>; // 自動鎖不會是 manual
  triggerField: string;    // 觸發欄位（memberStatus / kycStatus / bannedState ...）
}

export const capabilityDict: CapabilityDictItem[] = [
  { key: 'deposit',  nameZh: '存款',     nameEn: 'Deposit',  category: '財務', color: 'red',     sortOrder: 10, enabled: true, description: '會員儲值' },
  { key: 'withdraw', nameZh: '提現',     nameEn: 'Withdraw', category: '財務', color: 'orange',  sortOrder: 20, enabled: true, description: '會員提款' },
  { key: 'bet',      nameZh: '投注',     nameEn: 'Bet',      category: '行為', color: 'purple',  sortOrder: 30, enabled: true, description: '所有遊戲投注（後端 ProhibitGame）' },
  { key: 'login',    nameZh: '登入',     nameEn: 'Login',    category: '風控', color: 'volcano', sortOrder: 60, enabled: true, description: 'APP / H5 登入' },
];

export const capabilityCategoryColor: Record<CapabilityCategory, string> = {
  財務: 'red',
  行為: 'blue',
  風控: 'volcano',
  行銷: 'magenta',
};

export const capabilitySourceLabel: Record<CapabilitySource, string> = {
  manual: '人工',
  risk_engine: '風控引擎',
  kyc_flow: 'KYC 流程',
  system: '系統',
  blacklist: '黑名單',
};

export const capabilitySourceColor: Record<CapabilitySource, string> = {
  manual: 'default',
  risk_engine: 'volcano',
  kyc_flow: 'gold',
  system: 'blue',
  blacklist: 'red',
};

export function getCapabilityDictItem(key: string): CapabilityDictItem | undefined {
  return capabilityDict.find(c => c.key === key);
}

// 每個會員的能力 state（map 內 array，array 元素只在「曾經被設定過」時存在）
const _memberCapabilityStates = new Map<string, MemberCapabilityState[]>();
const _memberCapabilityLogs = new Map<string, MemberCapabilityLog[]>();
let _capabilitySeedDone = false;

interface CapabilitySeed {
  uidSuffix: string;       // 對應 generateMembers 產出的 uid 末尾
  states: Array<Omit<MemberCapabilityState, 'capabilityKey'> & { capabilityKey: string }>;
  logs: Array<Omit<MemberCapabilityLog, 'id'>>;
}

const capabilitySeeds: CapabilitySeed[] = [
  // U10020：對應截圖 ocean_20，存款＋提現被限制
  {
    uidSuffix: 'U10020',
    states: [
      { capabilityKey: 'deposit',  restricted: true,  reason: '短時間內多次異常充值，暫停存款待人工複核', source: 'manual', restrictedAt: '2026-04-29 10:18:00', restrictedUntil: null, operator: 'risk.ops@filbet.com' },
      { capabilityKey: 'bet',      restricted: false, reason: '風險排查完成，恢復投注功能',               source: 'manual',      restrictedAt: '2026-04-28 13:25:00', restrictedUntil: null,                 operator: 'risk.ops@filbet.com' },
      { capabilityKey: 'withdraw', restricted: true,  reason: 'KYC 補件中，暫時限制提現',                 source: 'kyc_flow',    restrictedAt: '2026-04-28 16:45:00', restrictedUntil: null,                 operator: 'kyc.audit@filbet.com' },
    ],
    logs: [
      { createdAt: '2026-04-29 10:18:00', capabilityKey: 'deposit',  action: 'close', reason: '短時間內多次異常充值，暫停存款待人工複核', source: 'manual', restrictedUntil: null, operator: 'risk.ops@filbet.com' },
      { createdAt: '2026-04-29 09:42:00', capabilityKey: 'withdraw', action: 'open',  reason: '銀行卡複核完成，暫時恢復提現',             source: 'manual',      restrictedUntil: null,                 operator: 'ops.supervisor@filbet.com' },
      { createdAt: '2026-04-28 16:45:00', capabilityKey: 'withdraw', action: 'close', reason: 'KYC 補件中，暫時限制提現',                 source: 'kyc_flow',    restrictedUntil: null,                 operator: 'kyc.audit@filbet.com' },
      { createdAt: '2026-04-28 13:25:00', capabilityKey: 'bet',      action: 'open',  reason: '風險排查完成，恢復投注功能',               source: 'manual',      restrictedUntil: null,                 operator: 'risk.ops@filbet.com' },
      { createdAt: '2026-04-28 09:15:00', capabilityKey: 'bet',      action: 'close', reason: '投注行為命中套利規則，先行限制投注',       source: 'manual', restrictedUntil: null,                 operator: 'risk.ops@filbet.com' },
      { createdAt: '2026-04-27 21:10:00', capabilityKey: 'deposit',  action: 'open',  reason: '會員補充說明完成，恢復存款功能',           source: 'manual',      restrictedUntil: null,                 operator: 'ops.supervisor@filbet.com' },
      { createdAt: '2026-04-27 20:05:00', capabilityKey: 'deposit',  action: 'close', reason: '同裝置多帳號風險待查，先關閉存款',         source: 'manual', restrictedUntil: null,                 operator: 'risk.ops@filbet.com' },
    ],
  },
  // U10005：登入被風控封鎖（永久）
  {
    uidSuffix: 'U10005',
    states: [
      { capabilityKey: 'login', restricted: true, reason: '異地登入 + 多帳號重疊裝置，永久封鎖待查', source: 'manual', restrictedAt: '2026-04-22 03:21:00', restrictedUntil: null, operator: 'risk.ops@filbet.com' },
    ],
    logs: [
      { createdAt: '2026-04-22 03:21:00', capabilityKey: 'login', action: 'close', reason: '異地登入 + 多帳號重疊裝置，永久封鎖待查', source: 'manual', restrictedUntil: null, operator: 'risk.ops@filbet.com' },
    ],
  },
  // U10033：提現被限制
  {
    uidSuffix: 'U10033',
    states: [
      { capabilityKey: 'withdraw', restricted: true, reason: '提款資料與 KYC 主檔不一致，暫停提現', source: 'kyc_flow', restrictedAt: '2026-04-27 11:08:00', restrictedUntil: null, operator: 'risk.ops@filbet.com' },
    ],
    logs: [
      { createdAt: '2026-04-27 11:08:00', capabilityKey: 'withdraw', action: 'close', reason: '提款資料與 KYC 主檔不一致，暫停提現', source: 'kyc_flow', restrictedUntil: null, operator: 'risk.ops@filbet.com' },
    ],
  },
  // U10041：投注手動鎖（風控人員）
  {
    uidSuffix: 'U10041',
    states: [
      { capabilityKey: 'bet', restricted: true, reason: '異常對沖投注模式偵測，限制投注待查', source: 'manual', restrictedAt: '2026-05-03 18:00:00', restrictedUntil: null, operator: 'risk.ops@filbet.com' },
    ],
    logs: [
      { createdAt: '2026-05-03 18:00:00', capabilityKey: 'bet', action: 'close', reason: '異常對沖投注模式偵測，限制投注待查', source: 'manual', restrictedUntil: null, operator: 'risk.ops@filbet.com' },
    ],
  },
];

function ensureCapabilitySeed() {
  if (_capabilitySeedDone) return;
  _capabilitySeedDone = true;
  for (const seed of capabilitySeeds) {
    _memberCapabilityStates.set(
      seed.uidSuffix,
      seed.states.map(s => ({ ...s })),
    );
    _memberCapabilityLogs.set(
      seed.uidSuffix,
      seed.logs.map((log, idx) => ({ id: `cap-${seed.uidSuffix}-${idx}`, ...log })),
    );
  }
}

export function getMemberCapabilityStates(uid: string): MemberCapabilityState[] {
  ensureCapabilitySeed();
  if (!_memberCapabilityStates.has(uid)) {
    _memberCapabilityStates.set(uid, []);
  }
  return _memberCapabilityStates.get(uid) || [];
}

export function setMemberCapabilityState(uid: string, next: MemberCapabilityState) {
  ensureCapabilitySeed();
  const list = getMemberCapabilityStates(uid);
  const idx = list.findIndex(s => s.capabilityKey === next.capabilityKey);
  if (idx >= 0) {
    list[idx] = next;
  } else {
    list.push(next);
  }
}

export function getMemberCapabilityLogs(uid: string): MemberCapabilityLog[] {
  ensureCapabilitySeed();
  if (!_memberCapabilityLogs.has(uid)) {
    _memberCapabilityLogs.set(uid, []);
  }
  return _memberCapabilityLogs.get(uid) || [];
}

export function appendMemberCapabilityLog(uid: string, log: MemberCapabilityLog) {
  ensureCapabilitySeed();
  const list = getMemberCapabilityLogs(uid);
  list.unshift(log);
}

// ==================== 每日投注上限（僅 mock 設定，與能力鎖獨立） ====================
export type MemberBetLimitSource = 'member' | 'admin';
export type MemberBetLimitAction = 'modify' | 'cancel';

export interface MemberBetLimit {
  uid: string;
  amount: number | null; // null = 狀態關閉（從未設定或已取消）
  source: MemberBetLimitSource | null; // 從未設定時沒有來源
  updatedAt: string | null; // GMT+8，YYYY-MM-DD HH:mm:ss
}

export interface MemberBetLimitLog {
  id: string;
  uid: string;
  createdAt: string; // GMT+8，YYYY-MM-DD HH:mm:ss
  source: MemberBetLimitSource;
  operator: string;
  action: MemberBetLimitAction;
  beforeAmount: number | null;
  afterAmount: number | null;
  reason: string;
}

// 與 capability states/logs 相同：模組內 Map，整頁重新整理後回復 seed。
const _memberBetLimits = new Map<string, MemberBetLimit>();
const _memberBetLimitLogs = new Map<string, MemberBetLimitLog[]>();
let _betLimitSeedDone = false;

function ensureBetLimitSeed() {
  if (_betLimitSeedDone) return;
  _betLimitSeedDone = true;
  const seeds: Array<{ uid: string; logs: Array<Omit<MemberBetLimitLog, 'id' | 'uid' | 'operator'>> }> = [
    {
      uid: 'U10020',
      logs: [
        { createdAt: '2026-04-27 09:00:00', source: 'member', action: 'modify', beforeAmount: null, afterAmount: 3000, reason: '' },
        { createdAt: '2026-04-28 10:00:00', source: 'member', action: 'modify', beforeAmount: 3000, afterAmount: 5000, reason: '' },
      ],
    },
    {
      uid: 'U10033',
      logs: [
        { createdAt: '2026-04-27 09:30:00', source: 'member', action: 'modify', beforeAmount: null, afterAmount: 10000, reason: '' },
        { createdAt: '2026-04-28 08:30:00', source: 'member', action: 'modify', beforeAmount: 10000, afterAmount: 8000, reason: '' },
        { createdAt: '2026-04-28 11:00:00', source: 'admin', action: 'modify', beforeAmount: 8000, afterAmount: 6000, reason: '依會員申請調整每日投注上限（模擬資料）' },
      ],
    },
    { uid: 'U10001', logs: [] },
  ];

  for (const seed of seeds) {
    const latest = seed.logs[seed.logs.length - 1];
    _memberBetLimits.set(seed.uid, {
      uid: seed.uid,
      amount: latest?.afterAmount ?? null,
      source: latest?.source ?? null,
      updatedAt: latest?.createdAt ?? null,
    });
    _memberBetLimitLogs.set(seed.uid, seed.logs.map((log, index) => ({
      ...log,
      id: `bet-limit-${seed.uid}-${index}`,
      uid: seed.uid,
      operator: log.source === 'member' ? getMemberByUid(seed.uid)!.account : 'darren@filbetph.com',
    })).reverse());
  }
}

export function getMemberBetLimit(uid: string): MemberBetLimit {
  ensureBetLimitSeed();
  if (!_memberBetLimits.has(uid)) {
    _memberBetLimits.set(uid, { uid, amount: null, source: null, updatedAt: null });
  }
  return _memberBetLimits.get(uid)!;
}

export function setMemberBetLimit(uid: string, next: MemberBetLimit) {
  ensureBetLimitSeed();
  _memberBetLimits.set(uid, { ...next, uid });
}

export function getMemberBetLimitLogs(uid: string): MemberBetLimitLog[] {
  ensureBetLimitSeed();
  if (!_memberBetLimitLogs.has(uid)) {
    _memberBetLimitLogs.set(uid, []);
  }
  return _memberBetLimitLogs.get(uid)!;
}

export function appendMemberBetLimitLog(uid: string, log: MemberBetLimitLog) {
  getMemberBetLimitLogs(uid).unshift({ ...log, uid });
}

// ==================== 黑名單（僅 mock；由會員既有 bannedState 延遲初始化） ====================
export type MemberBlacklistSource = 'ndrp' | 'kyc_final' | 'manual';
export type MemberBlacklistAction = 'add' | 'remove';

export interface MemberBlacklist {
  uid: string;
  banned: boolean;
  source: MemberBlacklistSource | null;
  updatedAt: string | null; // GMT+8，YYYY-MM-DD HH:mm:ss
  operator: string | null;
  ndrpStillListed: boolean;
}

export interface MemberBlacklistLog {
  id: string;
  uid: string;
  createdAt: string; // GMT+8，YYYY-MM-DD HH:mm:ss
  action: MemberBlacklistAction;
  source: MemberBlacklistSource;
  operator: string;
  ndrpQueryResult: '未命中' | null;
  reason: string;
}

const _memberBlacklists = new Map<string, MemberBlacklist>();
const _memberBlacklistLogs = new Map<string, MemberBlacklistLog[]>();

function ensureBlacklistSeed(uid: string) {
  if (_memberBlacklists.has(uid)) return;
  const member = getMemberByUid(uid);
  const banned = member?.bannedState ?? false;
  const seed = BLACKLIST_DEMOS[uid];
  const sources: MemberBlacklistSource[] = ['ndrp', 'kyc_final'];
  const source = banned ? seed?.source ?? (member?.kycStatus === 'Rejected'
    ? sources[Array.from(uid).reduce((sum, char) => sum + char.charCodeAt(0), 0) % sources.length]
    : 'manual') : null;
  const updatedAt = banned ? '2026-04-29 09:00:00' : null;
  const operator = source === 'ndrp' ? 'system' : source === 'kyc_final' ? 'kyc.audit@filbet.com' : source === 'manual' ? 'darren@filbetph.com' : null;
  _memberBlacklists.set(uid, { uid, banned, source, updatedAt, operator, ndrpStillListed: seed?.ndrpStillListed ?? false });
  _memberBlacklistLogs.set(uid, source && updatedAt && operator ? [{
    id: `blacklist-${uid}-seed`,
    uid,
    createdAt: updatedAt,
    action: 'add',
    source,
    operator,
    ndrpQueryResult: null,
    reason: source === 'ndrp' ? 'PAGCOR NDRP 命中' : source === 'kyc_final' ? 'KYC 終審拒絕' : '後台人工加入',
  }] : []);
}

export function getMemberBlacklist(uid: string): MemberBlacklist {
  ensureBlacklistSeed(uid);
  return _memberBlacklists.get(uid)!;
}

export function setMemberBlacklist(uid: string, next: MemberBlacklist) {
  ensureBlacklistSeed(uid);
  _memberBlacklists.set(uid, { ...next, uid });
}

export function getMemberBlacklistLogs(uid: string): MemberBlacklistLog[] {
  ensureBlacklistSeed(uid);
  return _memberBlacklistLogs.get(uid)!;
}

export function appendMemberBlacklistLog(uid: string, log: MemberBlacklistLog) {
  getMemberBlacklistLogs(uid).unshift({ ...log, uid });
}

export function getActiveRestrictedCapabilityKeys(uid: string, now: dayjs.Dayjs = dayjs()): string[] {
  return getMemberCapabilityStates(uid)
    .filter(s => s.restricted && (!s.restrictedUntil || dayjs(s.restrictedUntil).isAfter(now)))
    .map(s => s.capabilityKey);
}

// ============== 自動規則衍生（mirror 後端 FetchMemberState 邏輯） ==============
// 對應 modules/members.go:785-861，由會員當前狀態欄位即時推導出自動限制
// （這些限制不入庫，後端每次請求現算；前端 mock 用同樣邏輯生成 UI）
export function deriveAutoRestrictions(member: MemberItem): AutoRestriction[] {
  const list: AutoRestriction[] = [];
  const lockBundle = (keys: string[], reason: string, source: AutoRestriction['source'], triggerField: string) => {
    for (const k of keys) {
      // 同一 capabilityKey 可被多條規則命中，全部保留以便 UI 顯示所有觸發來源
      list.push({ capabilityKey: k, reason, source, triggerField });
    }
  };

  // ─ Frozen 規則 ─ 對應後端 modules/members.go:806
  // 後端條件：KycStatus != Approved 且 註冊滿 72 hr → 凍結資金/投注
  // mock 不計算註冊時間，由 member.frozen 直接認定（FROZEN_DEMO_UIDS 名單）
  if (member.frozen && member.kycStatus !== 'Approved') {
    lockBundle(
      ['deposit', 'withdraw', 'bet'],
      'Frozen：註冊滿 72 小時且 KYC 未通過，凍結資金 / 投注',
      'kyc_flow',
      'frozen',
    );
  }

  // ─ KYC 規則 ─ 對應後端 KycStatus switch (line 814-828)
  switch (member.kycStatus) {
    case 'Not Submitted':
      lockBundle(['deposit', 'withdraw', 'bet'], 'KYC 未提交，鎖定資金 / 投注', 'kyc_flow', 'kycStatus');
      break;
    case 'Rejected':
      lockBundle(['deposit', 'withdraw', 'bet'], 'KYC 已拒絕，鎖定資金 / 投注', 'kyc_flow', 'kycStatus');
      break;
    case 'Pending':
      // 後端 KYC=2 至少鎖提現；合規開關開時連帶鎖其他（mock 假設合規開）
      lockBundle(['deposit', 'withdraw', 'bet'], 'KYC 審核中（合規開關開啟），暫鎖各功能', 'kyc_flow', 'kycStatus');
      break;
    case 'Approved':
      // 通過 → KYC 規則不加鎖
      break;
  }

  // ─ 帳號停用規則 ─ 對應後端 m.State==1 (line 846-850)
  if (member.memberStatus === 'Suspended') {
    lockBundle(['withdraw', 'bet'], '帳號停用，鎖定提現 / 投注', 'system', 'memberStatus');
  }

  // ─ 封禁規則 ─ 對應後端 m.BlockState==1 (line 852-858)
  if (member.blockState) {
    lockBundle(['login', 'deposit', 'withdraw', 'bet'], '帳號封禁（block_state=1），全面鎖定', 'system', 'blockState');
  }

  // ─ 黑名單規則 ─ 對應後端 m.BannedState==1 (line 852-858)
  if (member.bannedState) {
    lockBundle(['login', 'deposit', 'withdraw', 'bet'], '黑名單（banned_state=1），全面鎖定', 'blacklist', 'bannedState');
  }

  return list;
}

// 衍生 + 手動聯集後的「最終限制」key 集合（OR）
export function getEffectiveRestrictedCapabilityKeys(member: MemberItem, now: dayjs.Dayjs = dayjs()): string[] {
  const auto = new Set(deriveAutoRestrictions(member).map(a => a.capabilityKey));
  const manual = getActiveRestrictedCapabilityKeys(member.uid, now);
  for (const k of manual) auto.add(k);
  return Array.from(auto);
}
