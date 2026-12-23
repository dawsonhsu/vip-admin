import type { FreeSpinGrantItem } from './mockData';

export const MALL_TIME_FORMAT = 'YYYY-MM-DD HH:mm:ss';
export function formatMallTime(timestamp: number): string {
  return new Date(timestamp + 8 * 3600000).toISOString().slice(0, 19).replace('T', ' ');
}

export interface MallFreeSpin {
  grantType: 'open' | 'provider' | 'game';
  providerCodes?: string[];
  gameCodes?: string[];
  totalSpins: number;
  betAmount: number;
  wagerMultiple: number;
  expireDays: number;
  minWithdraw?: number;
  maxWithdraw: number;
  referenceValue: number;
}
export interface MallProduct {
  id: string;
  sellStatus: 1 | 2;
  productType: 1 | 2;
  deliverMethod: 1 | 2 | 3 | 4;
  deliveryContent?: 'recharge' | 'freespin';
  rechargeValue?: number;
  fs?: MallFreeSpin;
  name: string;
  nameTa: string;
  description: string;
  descriptionTa: string;
  images: string[];
  color: string;
  sort: number;
  stock: number;
  price: number;
  window?: [number, number];
  displayOutsideWindow: boolean;
  dailyLimit?: number;
  updatedBy: string;
  updatedAt: number;
}
export type MallWindowState = 'upcoming' | 'active' | 'ended' | 'unlimited';
export function mallWindowState(product: MallProduct, now: number): MallWindowState {
  if (!product.window) return 'unlimited';
  if (now < product.window[0]) return 'upcoming';
  return now >= product.window[1] ? 'ended' : 'active';
}
export function isMallProductVisible(product: MallProduct, now: number) {
  const state = mallWindowState(product, now);
  return product.sellStatus === 1 && (product.displayOutsideWindow || state === 'active' || state === 'unlimited');
}
export function mallCountdown(target: number, now: number) {
  const seconds = Math.max(0, Math.ceil((target - now) / 1000));
  const days = Math.floor(seconds / 86400);
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60]
    .map(value => String(value).padStart(2, '0')).join(':');
  return `${days ? `${days}d ` : ''}${clock}`;
}
export function mallRedemptionError(product: MallProduct, quantity: number, now: number, balance: number, redeemedToday: number): string | null {
  const state = mallWindowState(product, now);
  if (state === 'upcoming') return 'Redemption has not started yet';
  if (state === 'ended') return 'Redemption has ended';
  if (!Number.isInteger(quantity) || quantity < 1) return 'Please select a quantity';
  if (product.dailyLimit && redeemedToday + quantity > product.dailyLimit) return 'Daily redemption limit reached';
  if (product.stock < quantity) return 'Out of stock';
  if (balance < product.price * quantity) return 'Insufficient Filcoin';
  return null;
}
export const productTypeLabels = { 1: '虛擬商品', 2: '實物商品' };
export const deliveryLabels = { 1: '自動發貨', 2: '人工發貨', 3: '到店領取', 4: '人工發貨或到店領取' };
export const deliveryContentLabel = (product: MallProduct) => product.productType === 1 && product.deliverMethod === 1
  ? product.deliveryContent === 'freespin' ? '免費旋轉' : '充值卡' : '—';

export function createMallProducts(now: number): MallProduct[] {
  const hour = 3600000;
  const fs: MallFreeSpin = { grantType: 'open', totalSpins: 50, betAmount: 0.2, wagerMultiple: 5, expireDays: 7, maxWithdraw: 500, referenceValue: 12 };
  const rows: Array<Partial<MallProduct> & Pick<MallProduct, 'id' | 'name' | 'price'>> = [
    { id: 'M001', name: '₱100 Recharge Card', price: 100, rechargeValue: 100, color: '#A855F7' },
    { id: 'M002', name: '₱500 Recharge Card', price: 500, rechargeValue: 500, color: '#FF9A2E', window: [now - hour, now + 26 * hour], displayOutsideWindow: true },
    { id: 'M003', name: 'Filbet Gift Set', price: 3500, productType: 2, deliverMethod: 4, deliveryContent: undefined, images: ['/figma-rewards/reward-gift.png'], color: '#6366F1' },
    { id: 'M004', name: '50 Free Spins', price: 80, deliveryContent: 'freespin', fs, window: [now - hour, now + 26 * hour], dailyLimit: 2, color: '#14B8A6' },
    { id: 'M005', name: '20 PG Free Spins', price: 40, deliveryContent: 'freespin', fs: { ...fs, grantType: 'provider', providerCodes: ['PG'], totalSpins: 20, referenceValue: 5 }, window: [now + 2 * hour, now + 28 * hour], displayOutsideWindow: true, dailyLimit: 1, color: '#6366F1' },
    { id: 'M006', name: '10 Fortune Tiger Spins', price: 20, deliveryContent: 'freespin', fs: { ...fs, grantType: 'game', providerCodes: ['PG'], gameCodes: ['fortune_tiger'], totalSpins: 10, referenceValue: 3 }, window: [now - 25 * hour, now - hour], displayOutsideWindow: true, dailyLimit: 3, color: '#EC4899' },
    { id: 'M007', name: '₱200 Recharge Card', price: 200, rechargeValue: 200, window: [now + 2 * hour, now + 26 * hour] },
    { id: 'M008', name: '₱300 Recharge Card', price: 300, rechargeValue: 300, window: [now - 25 * hour, now - hour] },
    { id: 'M009', name: 'Gift Voucher', price: 60, deliverMethod: 2, deliveryContent: undefined, stock: 0, images: ['/figma-rewards/reward-gift.png'], color: '#FF3546' },
    { id: 'M010', name: '10 Anytime Free Spins', price: 20, deliveryContent: 'freespin', fs: { ...fs, totalSpins: 10, referenceValue: 3 }, dailyLimit: 1, color: '#14B8A6' },
  ];
  return rows.map((row, index) => ({
    sellStatus: 1, productType: 1, deliverMethod: 1, deliveryContent: 'recharge',
    nameTa: '', description: row.deliveryContent === 'freespin' ? `Redeem ${row.fs?.totalSpins} free spins. Valid for ${row.fs?.expireDays} days after redemption.` : row.productType === 2 ? 'A Filbet gift set for your collection.' : row.deliverMethod === 2 ? 'Redeem a gift voucher from the Filcoin Mall.' : 'Redeem this recharge card with Filcoin.',
    descriptionTa: '', images: [row.deliveryContent === 'freespin' ? '/figma-rewards/reward-gift-spin.png' : '/figma-rewards/chip-deco.png'],
    color: '#FF9A2E', sort: 100 - index, stock: 100, displayOutsideWindow: false,
    updatedBy: 'demo.admin', updatedAt: now - hour, ...row,
  }));
}

export interface MallOrder {
  id: string;
  product: MallProduct;
  submittedAt: number;
  username: string;
  phone: string;
  uid: string;
  quantity: number;
  paid: number;
  rechargeAmount?: number;
  address?: string;
  recipient?: string;
  recipientPhone?: string;
  email?: string;
  deliveryStatus: string;
  deliveredAt?: number;
  tradedAt: number;
  deliveryNote: string;
}
export function createMallOrders(products: MallProduct[], now: number): MallOrder[] {
  return ['M004', 'M010', 'M006', 'M001', 'M003', 'M009'].map((id, index) => {
    const product = products.find(row => row.id === id)!;
    const time = now - (index + 1) * 3600000;
    const automatic = product.deliverMethod === 1;
    return {
      id: `MALL20261223000${index + 1}`, product, submittedAt: time,
      username: 'demo.player', phone: '09170000001', uid: 'UID100001', quantity: 1, paid: product.price,
      rechargeAmount: product.deliveryContent === 'recharge' ? product.rechargeValue : undefined,
      ...(product.productType === 2 ? { address: 'Demo address, Manila', recipient: 'Demo Player', recipientPhone: '09170000001', email: 'demo@example.com' } : {}),
      deliveryStatus: automatic ? '已自動發貨' : '待人工發貨',
      deliveredAt: automatic ? time : undefined, tradedAt: time, deliveryNote: automatic ? '自動發貨完成' : '待處理',
    };
  });
}

export function createMallGrants(now: number): FreeSpinGrantItem[] {
  const products = createMallProducts(now);
  return createMallOrders(products, now).filter(order => order.product.fs).map(order => {
    const fs = order.product.fs!;
    const provider = mallProviders.find(item => item.code === fs.providerCodes?.[0]);
    const createdAt = formatMallTime(order.submittedAt);
    return {
      id: `FS-${order.id}`, name: order.product.name, coverImage: order.product.images[0], playerId: order.uid,
      sourceType: 'mall', sourceActivityName: order.id, grantType: fs.grantType,
      providerCode: provider?.code ?? null, providerName: provider?.name ?? null,
      grantedGames: provider ? (mallProviderGames[provider.code] || []).filter(game => fs.gameCodes?.includes(game.code)) : null,
      selectedGame: null, totalSpins: fs.totalSpins, usedSpins: 0, betAmount: fs.betAmount, totalWin: 0,
      wagerMultiple: fs.wagerMultiple, gameRestriction: null, claimStatus: 'claimed',
      dispatchSummary: { lastAttemptAt: createdAt, lastAttemptResult: 'success', lastFailureReason: null, failedAttemptCount: 0, successAttemptCount: 1,
        attempts: [{ attemptedAt: createdAt, result: 'success', vendorErrorCode: null, vendorMessage: null }] },
      vendorEventId: null, currency: 'PHP', minWithdraw: fs.minWithdraw ?? null, maxWithdraw: fs.maxWithdraw,
      expireAt: formatMallTime(order.submittedAt + fs.expireDays * 86400000), usedAt: null, settledAt: null,
      voidedAt: null, voidedBy: null, voidReason: null, createdBy: 'system', batchNo: null, createdAt, remark: null,
    };
  });
}

// Same selector catalog as FS manual grants.
export const mallProviders = [
  { code: 'FC', name: 'FC Game' },
  { code: 'JDB', name: 'JDB' },
  { code: 'JILI', name: 'JILI' },
  { code: 'PG', name: 'PG SOFT' },
  { code: 'PP', name: 'Pragmatic Play' },
  { code: 'GEMINI', name: 'Gemini' },
  { code: 'PT', name: 'Playtech' },
];

export const mallProviderGames: Record<string, { code: string; name: string }[]> = {
  FC: [
    { code: 'night_market', name: 'Night Market' },
    { code: 'chinese_ny', name: 'Chinese New Year' },
    { code: 'sugar_bang', name: 'Sugar Bang Bang' },
  ],
  JDB: [
    { code: 'zeus', name: 'Zeus' },
    { code: 'cowboys', name: 'Cowboys' },
    { code: 'golden_genie', name: 'Golden Genie' },
  ],
  JILI: [
    { code: 'super_ace', name: 'Super Ace' },
    { code: 'fortune_gems', name: 'Fortune Gems' },
    { code: 'golden_empire', name: 'Golden Empire' },
  ],
  PG: [
    { code: 'fortune_tiger', name: 'Fortune Tiger' },
    { code: 'fortune_rabbit', name: 'Fortune Rabbit' },
    { code: 'mahjong_ways', name: 'Mahjong Ways' },
  ],
  PP: [
    { code: 'sweet_bonanza', name: 'Sweet Bonanza' },
    { code: 'gates_olympus', name: 'Gates of Olympus' },
    { code: 'starlight_princess', name: 'Starlight Princess' },
  ],
  PT: [
    { code: 'age_of_gods', name: 'Age of the Gods' },
    { code: 'buffalo_blitz', name: 'Buffalo Blitz' },
    { code: 'great_blue', name: 'Great Blue' },
  ],
};

