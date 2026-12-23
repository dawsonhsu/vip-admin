import type { GameType } from './memberStatsData';

export interface FeaturedGame {
  id: string;
  vendorGameId: string;
  gameType: GameType;
  provider: string;
  name: string;
  listImage: string;
}

export interface HomeGameImages {
  big?: string;
  small?: string;
}

type Slot = string | null;
export type FilplaySlots = [Slot, Slot, Slot, Slot, Slot, Slot];

export interface FilplayMedia {
  launchImage: string;
  loginImage: string;
  loginAnimation?: string;
  lobbyImage: string;
}

export interface FilplayHomeConfig {
  slots: FilplaySlots;
  homeImages: Record<string, HomeGameImages>;
  media: FilplayMedia;
}

export interface FilplayHomeSnapshot {
  config: FilplayHomeConfig;
  savedAt: string;
}

export const featuredGames: FeaturedGame[] = [
  { id: 'jili_slot_super_ace_49', vendorGameId: '49', gameType: 'Slots', provider: 'JILI', name: 'Super Ace', listImage: '/filplay-home/list-jili-49.webp' },
  { id: '68754186094772273', vendorGameId: '696', gameType: 'Slots', provider: 'JILI', name: 'Fortune Garuda 500', listImage: '/filplay-home/list-jili-696.webp' },
  { id: 'pg_slot_pinata_wins_1492288', vendorGameId: '1492288', gameType: 'Slots', provider: 'PG', name: 'Pinata Wins', listImage: '/filplay-home/list-pg-1492288.webp' },
  { id: 'pg_slot_wild_bounty_showdown_135', vendorGameId: '135', gameType: 'Slots', provider: 'PG', name: 'Wild Bounty Showdown', listImage: '/filplay-home/list-pg-135.webp' },
  { id: 'rpg_slot_73', vendorGameId: '73', gameType: 'Slots', provider: 'RPG', name: 'Leprechaun Riches', listImage: '/filplay-home/list-rpg-73.webp' },
  { id: 'rpg_slot_82', vendorGameId: '82', gameType: 'Slots', provider: 'RPG', name: 'Zeus', listImage: '/filplay-home/list-rpg-82.webp' },
  { id: 'pp_slot_sugar_rush_1000_vs20sugarrushx', vendorGameId: 'vs20sugarrushx', gameType: 'Slots', provider: 'PP', name: 'Sugar Rush 1000', listImage: '/filplay-home/list-pp-vs20sugarrushx.webp' },
  { id: '20250922204005', vendorGameId: '22071', gameType: 'Slots', provider: 'FC', name: 'SUGAR BANG BANG 2', listImage: '/filplay-home/list-fc-22071.webp' },
  { id: 'pg_slot_wild_ape_1508783', vendorGameId: '1508783', gameType: 'Slots', provider: 'PG', name: 'Wild Ape #3258', listImage: '/filplay-home/list-pg-1508783.webp' },
  { id: 'jili_slot_super_ace_deluxe_403', vendorGameId: '403', gameType: 'Slots', provider: 'JILI', name: 'Super Ace Deluxe', listImage: '/filplay-home/list-jili-403.webp' },
  { id: 'jili_slot_fortune_gems_109', vendorGameId: '109', gameType: 'Slots', provider: 'JILI', name: 'Fortune Gems', listImage: '/filplay-home/list-jili-109.webp' },
  { id: 'jili_slot_golden_empire_103', vendorGameId: '103', gameType: 'Slots', provider: 'JILI', name: 'Golden Empire', listImage: '/filplay-home/list-jili-103.webp' },
  { id: 'rpg_slot_100', vendorGameId: '100', gameType: 'Slots', provider: 'RPG', name: 'MAHJONG WINS', listImage: '/filplay-home/list-rpg-100.webp' },
  { id: 'pg_slot_mahjong_ways_74', vendorGameId: '74', gameType: 'Slots', provider: 'PG', name: 'Mahjong Ways 2', listImage: '/filplay-home/list-pg-74.webp' },
];

export const featuredGameById = new Map(featuredGames.map((game) => [game.id, game]));

export function buildFilplayHomeConfig(): FilplayHomeConfig {
  return {
    media: {
      launchImage: '/filplay-home/launch-bg.webp',
      loginImage: '/filplay-home/login-bg.webp',
      loginAnimation: '/filplay-home/login-anim.mp4',
      lobbyImage: '/filplay-home/lobby-bg.webp',
    },
    slots: [
      'rpg_slot_73',
      'pg_slot_pinata_wins_1492288',
      'pg_slot_wild_bounty_showdown_135',
      'jili_slot_super_ace_49',
      'pp_slot_sugar_rush_1000_vs20sugarrushx',
      'rpg_slot_82',
    ],
    homeImages: Object.fromEntries(featuredGames.slice(0, 9).map((game) => [game.id, {
      big: `/filplay-home/${game.vendorGameId}-big.webp`,
      small: `/filplay-home/${game.vendorGameId}-small.webp`,
    }])),
  };
}

export function cloneFilplayHomeConfig(config: FilplayHomeConfig): FilplayHomeConfig {
  return {
    media: { ...config.media },
    slots: [...config.slots],
    homeImages: Object.fromEntries(Object.entries(config.homeImages).map(([id, images]) => [id, { ...images }])),
  };
}

export function sameFilplayHomeConfig(a: FilplayHomeConfig, b: FilplayHomeConfig): boolean {
  return a.slots.every((id, index) => id === b.slots[index])
    && (['launchImage', 'loginImage', 'loginAnimation', 'lobbyImage'] as const).every((key) => a.media[key] === b.media[key])
    && featuredGames.every(({ id }) => a.homeImages[id]?.big === b.homeImages[id]?.big
      && a.homeImages[id]?.small === b.homeImages[id]?.small);
}

export function incompleteFilplaySlots(config: FilplayHomeConfig): number[] {
  return config.slots.flatMap((id, index) => (
    !id || !config.homeImages[id]?.big || !config.homeImages[id]?.small ? [index + 1] : []
  ));
}

// One storage entry makes publishing and clearing the saved draft atomic.
export const FILPLAY_HOME_STORAGE_KEY = 'vipadmin.filplayHome.v2';

interface FilplayHomeStorage {
  published: FilplayHomeSnapshot;
  draft?: FilplayHomeSnapshot;
}

export type FilplayStorageResult = { ok: true } | { ok: false; error: 'quota' | 'unknown' };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isMediaSource(value: unknown, video = false): value is string {
  if (typeof value !== 'string') return false;
  return video
    ? /^\/filplay-home\/[\w/-]+\.mp4$/.test(value) || /^data:video\/mp4;base64,[A-Za-z0-9+/=]+$/.test(value)
    : /^\/filplay-home\/[\w/-]+\.(webp|png|jpe?g)$/.test(value) || /^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value);
}

function isSnapshot(value: unknown): value is FilplayHomeSnapshot {
  if (!isRecord(value) || typeof value.savedAt !== 'string' || !Number.isFinite(Date.parse(value.savedAt))) return false;
  const config = value.config;
  if (!isRecord(config) || !Array.isArray(config.slots) || config.slots.length !== 6 || !isRecord(config.homeImages)) return false;
  const media = config.media;
  if (!isRecord(media) || !['launchImage', 'loginImage', 'lobbyImage'].every((key) => isMediaSource(media[key]))
    || (media.loginAnimation !== undefined && !isMediaSource(media.loginAnimation, true))) return false;
  const ids = config.slots.filter((id) => id !== null);
  if (!ids.every((id) => typeof id === 'string' && featuredGameById.has(id)) || new Set(ids).size !== ids.length) return false;
  return Object.entries(config.homeImages).every(([id, images]) => featuredGameById.has(id) && isRecord(images)
    && ['big', 'small'].every((size) => images[size] === undefined || isMediaSource(images[size])));
}

export function readFilplayHomeStorage(): FilplayHomeStorage | null {
  if (typeof window === 'undefined') return null;
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(FILPLAY_HOME_STORAGE_KEY) || 'null');
    if (!isRecord(value) || !isSnapshot(value.published)) return null;
    return { published: value.published, ...(isSnapshot(value.draft) ? { draft: value.draft } : {}) };
  } catch {
    return null;
  }
}

function writeFilplayHomeStorage(value: FilplayHomeStorage): FilplayStorageResult {
  try {
    window.localStorage.setItem(FILPLAY_HOME_STORAGE_KEY, JSON.stringify(value));
    return { ok: true };
  } catch (error) {
    const quota = isRecord(error) && (error.name === 'QuotaExceededError' || error.code === 22 || error.code === 1014);
    return { ok: false, error: quota ? 'quota' : 'unknown' };
  }
}

export function saveFilplayDraft(published: FilplayHomeSnapshot, draft: FilplayHomeSnapshot): FilplayStorageResult {
  return writeFilplayHomeStorage({ published, draft });
}

export function clearFilplayDraft(published: FilplayHomeSnapshot): FilplayStorageResult {
  return writeFilplayHomeStorage({ published });
}

export function publishFilplayHome(published: FilplayHomeSnapshot): FilplayStorageResult {
  return writeFilplayHomeStorage({ published });
}
