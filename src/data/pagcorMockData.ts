// PAGCOR Admin (合規後台) mock 資料
// 來源：https://admin-pagcor-fat.filbet2025.com  #/game_records/all_plat_records
// 下拉選項與門店清單為 2026-08-31 由 FAT 站實際擷取；注單本身為合成資料。

// ---- 業務歸屬（門店）21 間，取自 FAT「業務歸屬」下拉 ----
export const pagcorSites: string[] = [
  '2040 Taft Ave, Pasay, Metro Mani',
  'Bigwin29 Capitol - Cebu City',
  'Bigwin29 Banilad - Cebu City',
  'Bigwin29 Tipolo - Mandaue City',
  'Bigwin29 Punta Princesa - Cebu City',
  'Bigwin29 Runway 2 - Lapu-Lapu City',
  'Egames – Sta. Ana',
  'Egames – Malibay',
  'eBingo - RDM Pandacan',
  'eBingo – San Andres',
  'gotech-test',
  'Grami Hotel L1 B7 Dr. A. Santos Avenue Goodwill 3 Subdivision, Paranaque City',
  'C.M. Recto Ave., Ground Floor Tutuban Center Mall, Prime Block, Barangay 245, Tondo Manila',
  '2F Jocevil Center, J.P. Rizal St., Concepcion Uno, Marikina City',
  'Ground Floor, Tripolee Bldg., Don Mariano Marcos Highway Mayamot, Antipolo City',
  '342 Carmen Bldg., Sen Gil Puyat Ave. Sta. Clara, Pasay City',
  'Unit 1, 2 and 3 San BMI Bldg., Brgy. Banlic, Cabuyao, Laguna',
  'Unit 1 & 2 Crisostomo Bldg., No. 23 Sumulong Highway Brgy. Mayamot, Antipolo City',
  '2nd Floor, Unit F&B U-2 Greenhills Promenade, GSC, Brgy. Greenhills San Juan City',
  '1666-1668 Building Units 5C and 6C, Angel Linao Street Barangay 686, Malate, Manila',
  'Estrellita Bldg., JM Loyola St., Brgy. Maduya, Carmona, Cavite',
];

// ---- 遊戲廠商 36 家，取自 FAT「遊戲廠商」下拉 ----
export const pagcorProviders: string[] = [
  'bng', 'btg', 'bti', 'cq9', 'evo', 'fastspin', 'fc', 'funky', 'galaxsys',
  'gemini', 'habanero', 'hacksaw', 'jdb', 'jili', 'maxwin', 'mi', 'netent',
  'nlc', 'op', 'panda', 'pg', 'playstar', 'playtech', 'pp', 'redtiger',
  'rtg', 'sa', 'sexy', 'simpleplay', 'taparoo', 'tpg', 'uu', 'uuslot',
  'we', 'yellowbat', 'ygr',
];

// ---- 遊戲類型（PAGCOR 分類）----
export const pagcorGameTypes = [
  { label: 'E-bingo', value: 'ebingo' },
  { label: 'ECasino', value: 'ecasino' },
  { label: 'Specialty games', value: 'specialty' },
  { label: 'Sports', value: 'sports' },
];

export const pagcorBetTypes = ['Onsite', 'Online'];
export const pagcorBrands = ['filbet', 'filplay'];
export const pagcorOrderTypes = ['一般投注', '免费旋转', 'Jackpot'];
export type PagcorBetTypeCode = 1 | 2 | 3;
export const pagcorBetTypeLabels: Record<PagcorBetTypeCode, string> = {
  1: '一般投注',
  2: '免费旋转',
  3: 'Jackpot',
};
export const pagcorTimeTypes = [
  { label: '投注时间', value: 'bet' },
  { label: '结算时间', value: 'settle' },
];
// 線上僅觀察到「已结算」；其餘狀態為原型假設值。
export const pagcorStates = ['已结算', '未结算', '已取消'];

// ---- Jackpot（獎池）----
// multi = 同一注同時中兩個等級的獎池；此時列表的 Seed Money 不給值，改由 JP 詳情逐筆呈現。
export const pagcorJpTypes = ['mini', 'minor', 'major', 'grand', 'multi'] as const;
export type PagcorJpType = (typeof pagcorJpTypes)[number];
export type PagcorJpTier = Exclude<PagcorJpType, 'multi'>;

export const pagcorJpTypeLabels: Record<PagcorJpType, string> = {
  mini: 'Mini',
  minor: 'Minor',
  major: 'Major',
  grand: 'Grand',
  multi: 'Multi',
};

// 各級獎池的底金與派彩區間（原型假設值，非線上實測）
const jpTiers: Record<PagcorJpTier, { seed: number; min: number; max: number }> = {
  mini: { seed: 100, min: 100, max: 1_000 },
  minor: { seed: 1_000, min: 1_000, max: 10_000 },
  major: { seed: 10_000, min: 10_000, max: 100_000 },
  grand: { seed: 100_000, min: 100_000, max: 1_000_000 },
};

const jpTierKeys: PagcorJpTier[] = ['mini', 'minor', 'major', 'grand'];

// OP、Mi 共用原有的隨機樣本。Spark Games 使用獨立的逐注樣本，避免改動稅報資料。
export const pagcorJpProviders = ['op', 'mi'];

// 每注提撥進獎池的比例（0.2%）
const JP_CONTRIBUTION_RATE = 0.002;

export interface PagcorJpDetail {
  jpType: PagcorJpTier;
  jpPayout: string;
  seedMoney: string;
}

const sportsTypes = ['足球', '篮球', '网球', '棒球', '电竞'];

// 各廠商的代表遊戲（原型用）
const gameCatalog: Record<string, Array<{ code: string; name: string; type: string }>> = {
  fc: [
    { code: '22032', name: 'MAGIC BEANS', type: 'ecasino' },
    { code: '22015', name: 'Jungle Party', type: 'ecasino' },
  ],
  bng: [
    { code: '391', name: 'Lucky Penny', type: 'ecasino' },
    { code: '412', name: 'Aloha King Elvis', type: 'ecasino' },
  ],
  pg: [
    { code: '1543462', name: 'Fortune Tiger', type: 'ecasino' },
    { code: '1420892', name: 'Mahjong Ways 2', type: 'ecasino' },
  ],
  jili: [
    { code: '135', name: 'Super Ace', type: 'ecasino' },
    { code: '181', name: 'Money Coming', type: 'ecasino' },
  ],
  jdb: [
    { code: '14043', name: 'Lucky Miner', type: 'ecasino' },
    { code: '14052', name: 'Fortune Neko', type: 'ecasino' },
  ],
  pp: [
    { code: 'vs20fruitsw', name: 'Sweet Bonanza', type: 'ecasino' },
    { code: 'vs20olympgate', name: 'Gates of Olympus', type: 'ecasino' },
  ],
  evo: [
    { code: 'LightningBac0001', name: 'Lightning Baccarat', type: 'ecasino' },
    { code: 'CrazyTime0000001', name: 'Crazy Time', type: 'specialty' },
  ],
  bti: [
    { code: 'SB-1001', name: 'Sportsbook', type: 'sports' },
    { code: 'SB-1002', name: 'Live Betting', type: 'sports' },
  ],
  cq9: [
    { code: 'AB1', name: 'Fortune Gods', type: 'ecasino' },
    { code: 'BB2', name: 'Bingo Carnival', type: 'ebingo' },
  ],
  simpleplay: [
    { code: 'SP-BG01', name: 'Bingo Fortune', type: 'ebingo' },
    { code: 'SP-BG02', name: 'Bingo Cowboy', type: 'ebingo' },
  ],
};

function catalogFor(provider: string) {
  return (
    gameCatalog[provider] ?? [
      { code: `${provider.toUpperCase()}-001`, name: `${provider} Classic`, type: 'ecasino' },
      { code: `${provider.toUpperCase()}-002`, name: `${provider} Deluxe`, type: 'ecasino' },
    ]
  );
}

export interface PagcorBetRecord {
  id: number;
  betType: PagcorBetTypeCode; // bet_type：1 一般投注、2 免费旋转、3 Jackpot
  brandOwner: string;      // 品牌归属
  transactionId: string;   // Transaction ID
  gamingSite: string;      // Gaming Site
  onsiteBet: 'YES' | 'NO'; // Onsite Bet
  onlineBet: 'YES' | 'NO'; // Online Bet
  orderType: string;       // 注单类型
  merchantNo: string;      // 商户编号
  uid: string;             // UID
  username: string;        // 用户名（後端可查詢，表格不顯示）
  gameCode: string;        // 游戏代码
  gameName: string;        // 游戏名称
  gameType: string;        // 游戏类型
  sportsType: string;      // 体育类型
  provider: string;        // 品牌（廠商）
  betAmount: string;       // 投注金额
  state: string;           // 状态
  payout: string;          // 派彩
  drawResult: string;      // 开奖结果
  ggr: string;             // GGR
  jpContribution: string;  // JP Contribution（本注提撥進獎池的金額）
  jpIncrement: string;
  jpReserve: string;
  jpPayout: string;        // JP Payout（multi 為兩筆獎池加總）
  jpType: PagcorJpType | '-'; // JP Type
  seedMoney: string;       // Seed Money（multi 時為 '-'，明細內逐筆呈現）
  jpDetails?: PagcorJpDetail[]; // multi 時的逐筆獎池明細
  settleTime: string;      // 结算时间
  betTime: string;         // 投注时间
}

function hex(len: number, rnd: () => number): string {
  const chars = '0123456789abcdef';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(rnd() * 16)];
  return s;
}

// 以本地時區輸出，讓表格顯示值與日期篩選（dayjs 以本地時區解析）口徑一致
function formatLocal(ts: number): string {
  const d = new Date(ts);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}

// 以固定 seed 產生，確保 SSR / CSR 與多次渲染結果一致
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// 獎池等級分布：mini 最常見、grand 最罕見（原型刻意放大高級距比例，確保五種都有樣本）
function pickJpTier(rnd: () => number): PagcorJpTier {
  const r = rnd();
  if (r > 0.9) return 'grand';
  if (r > 0.75) return 'major';
  if (r > 0.45) return 'minor';
  return 'mini';
}

function makeJpDetail(tier: PagcorJpTier, rnd: () => number): PagcorJpDetail {
  const t = jpTiers[tier];
  return {
    jpType: tier,
    jpPayout: (t.min + rnd() * (t.max - t.min)).toFixed(2),
    seedMoney: t.seed.toFixed(2),
  };
}

// 原型的時間均以距今秒數表示。SG-B 在倒數 35 秒時由 50／50 改成 60／40。
// 每款遊戲由新到舊排列。最早一筆設定生效前沒有拆分結果。
type SparkRatio = { secondsAgo: number; increment: number; reserve: number };
const sparkRatioHistory: Partial<Record<string, SparkRatio[]>> = {
  'SG-A': [{ secondsAgo: 85, increment: 50, reserve: 50 }],
  'SG-B': [
    { secondsAgo: 35, increment: 60, reserve: 40 },
    { secondsAgo: 85, increment: 50, reserve: 50 },
  ],
  'SG-D': [{ secondsAgo: 85, increment: 60, reserve: 30 }],
};

// 貢獻額以萬分之一為單位，模擬結算當下已認列的金額。
const sparkExamples = [
  { code: 'SG-A', contribution: 70000, bet: '1000.00', won: false, betAgo: 4, settledAgo: 1 },
  { code: 'SG-B', contribution: 70000, bet: '1000.00', won: true, betAgo: 39, settledAgo: 14 },
  { code: 'SG-B', contribution: 50000, bet: '714.29', won: false, betAgo: 40, settledAgo: 27 },
  { code: 'SG-A', contribution: 7, bet: '0.10', won: false, betAgo: 44, settledAgo: 41 },
  { code: 'SG-B', contribution: 70000, bet: '1000.00', won: false, betAgo: 56, settledAgo: 52 },
  { code: 'SG-C', contribution: 35000, bet: '500.00', won: false, betAgo: 66, settledAgo: 61 },
  { code: 'SG-D', contribution: 14000, bet: '200.00', won: false, betAgo: 74, settledAgo: 71 },
  { code: 'SG-A', contribution: 70000, bet: '1000.00', won: false, betAgo: 100, settledAgo: 95 },
] as const;

function sparkRecords(base: number): PagcorBetRecord[] {
  const rnd = mulberry32(2468);
  const rows: PagcorBetRecord[] = [];
  const amount = (units: number) => (units / 10000).toFixed(4);
  for (const brandOwner of pagcorBrands) {
    sparkExamples.forEach(({ code, contribution, bet, won, betAgo, settledAgo }) => {
      const ratio = sparkRatioHistory[code]?.find(item => item.secondsAgo >= settledAgo);
      const increment = ratio && ratio.increment + ratio.reserve === 100
        ? Math.trunc(contribution * ratio.increment / 100) : null;
      const uid = String(5021870000246800 + rows.length);
      const betType = won ? 3 : 1;
      rows.push({
        id: -(rows.length + 1), brandOwner, transactionId: hex(24, rnd),
        gamingSite: pagcorSites[0], merchantNo: '2', onsiteBet: 'NO', onlineBet: 'YES',
        uid, username: `user${uid.slice(-6)}`, provider: 'sg', gameType: 'specialty',
        gameCode: code, gameName: `Spark Games · ${code}`, sportsType: '-',
        betType, orderType: pagcorBetTypeLabels[betType], state: '已结算',
        betAmount: bet, payout: '0.00', drawResult: '0.00', ggr: bet,
        jpContribution: amount(contribution), jpIncrement: increment === null ? '-' : amount(increment),
        jpReserve: increment === null ? '-' : amount(contribution - increment),
        jpPayout: won ? '250.00' : '-',
        jpType: won ? 'mini' : '-', seedMoney: won ? '100.00' : '-',
        betTime: formatLocal(base - betAgo * 1000), settleTime: formatLocal(base - settledAgo * 1000),
      });
    });
  }
  return rows;
}

export function generatePagcorBetRecords(count: number = 200): PagcorBetRecord[] {
  const rnd = mulberry32(20260831);
  // 多筆注單會由同一批使用者反覆投注；400 筆約落在 50 位使用者。
  const uidPoolSize = Math.max(1, Math.min(count, Math.max(24, Math.ceil(count / 8))));
  const uidPool = Array.from(
    { length: uidPoolSize },
    (_, index) => String(5021870000000000 + 104729 + index * 7919),
  );
  // 注單落在「本月月初 ~ 現在」，預設篩選（本月）才看得到資料
  const base = Date.now();
  const monthStart = new Date(new Date(base).getFullYear(), new Date(base).getMonth(), 1).getTime();
  const span = Math.max(base - monthStart, 6 * 3600 * 1000);
  const records = sparkRecords(base).slice(0, count);

  for (let i = 1, remaining = count - records.length; i <= remaining; i++) {
    const uid = uidPool[Math.floor(rnd() * uidPool.length)];
    // 提高 op / mi 抽中比例，確保有足夠的多獎池範例。
    const provider =
      rnd() > 0.78
        ? pagcorJpProviders[Math.floor(rnd() * pagcorJpProviders.length)]
        : pagcorProviders[Math.floor(rnd() * pagcorProviders.length)];
    const hasJackpotPool = pagcorJpProviders.includes(provider);
    const game = catalogFor(provider)[Math.floor(rnd() * catalogFor(provider).length)];
    const isOnline = rnd() > 0.35;
    // bet_type 3 僅出現在 op / mi
    const orderRoll = rnd();
    const jackpotRoll = rnd();
    const betType: PagcorBetTypeCode =
      hasJackpotPool && jackpotRoll > 0.72
        ? 3
        : orderRoll > 0.82
          ? 2
          : 1;
    const orderType = pagcorBetTypeLabels[betType];
    const siteIdx = Math.floor(rnd() * pagcorSites.length);

    const betAmount = orderType === '免费旋转' ? 0 : [1, 5, 10, 50, 100, 500, 2500][Math.floor(rnd() * 7)];
    const win = rnd();
    const payout = win > 0.72 ? Math.round(betAmount * (1 + rnd() * 4) * 100) / 100 : 0;
    const settled = rnd() > 0.06;
    const state = settled ? '已结算' : '未结算';

    const ts = base - Math.floor(rnd() * span) - i * 1000;
    const betTime = formatLocal(ts);
    const settleTime = settled ? betTime : '-';

    // JP 提撥：僅 op / mi 有獎池；零投注額（免费旋转）不提撥
    // 提撥率僅 0.2%，小額注單在 2 位小數下會被截成 0.00，故此欄用 4 位小數
    const jpContribution =
      hasJackpotPool && betAmount > 0 ? (betAmount * JP_CONTRIBUTION_RATE).toFixed(4) : '-';

    // 中獎（注单类型 = Jackpot）才有 JP Payout / JP Type / Seed Money
    let jpType: PagcorJpType | '-' = '-';
    let jpPayout = '-';
    let seedMoney = '-';
    let jpDetails: PagcorJpDetail[] | undefined;

    if (orderType === pagcorOrderTypes[2]) {
      if (rnd() > 0.75) {
        // multi：同時中兩個不同等級的獎池
        const tierA = pickJpTier(rnd);
        const restTiers = jpTierKeys.filter((t) => t !== tierA);
        const tierB = restTiers[Math.floor(rnd() * restTiers.length)];
        jpDetails = [makeJpDetail(tierA, rnd), makeJpDetail(tierB, rnd)];
        jpType = 'multi';
        jpPayout = jpDetails.reduce((sum, d) => sum + Number(d.jpPayout), 0).toFixed(2);
        seedMoney = '-'; // multi 不在列表給值
      } else {
        const detail = makeJpDetail(pickJpTier(rnd), rnd);
        jpType = detail.jpType;
        jpPayout = detail.jpPayout;
        seedMoney = detail.seedMoney;
      }
    }

    records.push({
      id: i,
      betType,
      brandOwner: pagcorBrands[rnd() > 0.82 ? 1 : 0],
      transactionId: hex(rnd() > 0.5 ? 33 : 24, rnd),
      gamingSite: pagcorSites[siteIdx],
      onsiteBet: isOnline ? 'NO' : 'YES',
      onlineBet: isOnline ? 'YES' : 'NO',
      orderType,
      merchantNo: String(siteIdx + 2),
      uid,
      username: `user${uid.slice(-6)}`,
      gameCode: game.code,
      gameName: game.name,
      gameType: game.type,
      sportsType: game.type === 'sports' ? sportsTypes[Math.floor(rnd() * sportsTypes.length)] : '-',
      provider: provider === 'fc' ? 'FC' : provider,
      betAmount: betAmount.toFixed(2),
      state,
      payout: payout.toFixed(2),
      drawResult: '0.00',
      ggr: settled ? (betAmount - payout).toFixed(2) : '0.00',
      jpContribution,
      jpIncrement: '-',
      jpReserve: '-',
      jpPayout,
      jpType,
      seedMoney,
      jpDetails,
      settleTime,
      betTime,
    });
  }
  return records.sort((a, b) => b.betTime.localeCompare(a.betTime));
}

export const pagcorCategories = ['ECasino', 'Sports', 'E-bingo', 'Specialty games'] as const;
export type PagcorCategory = (typeof pagcorCategories)[number];

export interface PagcorTaxAmounts {
  validBet: number;
  payout: number;
  fsBet: number;
  fsPayout: number;
  jpContribution: number;
  jpPayout: number;
}

export interface PagcorTaxReportRow {
  id: string;
  provider: string;
  providerGameCategory: string;
  pagcorCategory: PagcorCategory;
  rate: number;
  onsite: PagcorTaxAmounts;
  online: PagcorTaxAmounts;
  testValidBet: number;
  testPayout: number;
  testGgr: number;
  lastOperator: string;
  site: string;
  brandOwner: string;
}

export interface PagcorShopReportRow {
  id: string;
  shop: string;
  provider: string;
  pagcorCategory: PagcorCategory;
  onsite: PagcorTaxAmounts;
  online: PagcorTaxAmounts;
}

const pagcorRates: Record<PagcorCategory, number> = {
  ECasino: 0.3,
  Sports: 0.15,
  'E-bingo': 0.25,
  'Specialty games': 0.3,
};

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function emptyTaxAmounts(): PagcorTaxAmounts {
  return { validBet: 0, payout: 0, fsBet: 0, fsPayout: 0, jpContribution: 0, jpPayout: 0 };
}

function generateTaxAmounts(
  rnd: () => number,
  scale: number,
  hasJackpot: boolean,
  jackpotHit: boolean,
): PagcorTaxAmounts {
  const validBet = roundMoney(scale * (0.85 + rnd() * 0.3));
  const ordinaryPayout = roundMoney(validBet * (0.82 + rnd() * 0.1));
  const jpContribution = hasJackpot ? roundMoney(validBet * 0.002) : 0;
  const jpPayout = hasJackpot && jackpotHit ? roundMoney(validBet * (0.48 + rnd() * 0.16)) : 0;
  return {
    validBet,
    payout: roundMoney(ordinaryPayout + jpPayout),
    fsBet: roundMoney(validBet * (0.025 + rnd() * 0.015)),
    fsPayout: roundMoney(validBet * (0.02 + rnd() * 0.012)),
    jpContribution,
    jpPayout,
  };
}

function categoryForIndex(index: number): PagcorCategory {
  if (index % 11 === 0) return 'Sports';
  if (index % 7 === 0) return 'E-bingo';
  if (index % 5 === 0) return 'Specialty games';
  return 'ECasino';
}

function providerCategory(provider: string, category: PagcorCategory): string {
  const suffix: Record<PagcorCategory, string> = {
    ECasino: 'e-game',
    Sports: 'sport',
    'E-bingo': 'bingo',
    'Specialty games': 'specialty',
  };
  return `${provider} ${suffix[category]}`;
}

export function generatePagcorTaxReport(seed: number = 20260907): PagcorTaxReportRow[] {
  const rnd = mulberry32(seed);
  return pagcorProviders.map((provider, index) => {
    const pagcorCategory = categoryForIndex(index);
    const hasJackpot = pagcorJpProviders.includes(provider);
    // mi 展示「有提撥且中獎」，op 展示「有提撥但未中獎」；其餘廠商沒有 JP。
    const jackpotHit = provider === 'mi';
    const online = generateTaxAmounts(rnd, 720_000 + index * 43_000, hasJackpot, jackpotHit);
    const onsite = index === 5 || index === 15
      ? generateTaxAmounts(rnd, 185_000 + index * 11_000, hasJackpot, jackpotHit)
      : emptyTaxAmounts();
    const testValidBet = roundMoney(1_500 + rnd() * 8_500);
    const testPayout = roundMoney(testValidBet * (0.75 + rnd() * 0.2));

    return {
      id: `pagcor-${index + 1}`,
      provider,
      providerGameCategory: providerCategory(provider, pagcorCategory),
      pagcorCategory,
      rate: pagcorRates[pagcorCategory],
      onsite,
      online,
      testValidBet,
      testPayout,
      testGgr: roundMoney(testValidBet - testPayout),
      lastOperator: 'system',
      site: pagcorSites[index % pagcorSites.length],
      brandOwner: pagcorBrands[index % pagcorBrands.length],
    };
  });
}

export function generatePagcorShopReport(seed: number = 20260908): PagcorShopReportRow[] {
  const rnd = mulberry32(seed);
  return pagcorSites.map((shop, index) => {
    const provider = pagcorProviders[index % pagcorProviders.length];
    const hasJackpot = pagcorJpProviders.includes(provider);
    const jackpotHit = provider === 'mi';
    return {
      id: `shop-${index + 1}`,
      shop,
      provider,
      pagcorCategory: categoryForIndex(index),
      onsite: index === 2 || index === 15
        ? generateTaxAmounts(rnd, 260_000 + index * 17_000, hasJackpot, jackpotHit)
        : emptyTaxAmounts(),
      online: generateTaxAmounts(rnd, 510_000 + index * 39_000, hasJackpot, jackpotHit),
    };
  });
}
