import { getMembers } from '@/data/mockData';
import dayjs from 'dayjs';
export const KEY = 'vip-admin.member-tags.v1';
export function init() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || seed();
  } catch {
    return seed();
  }
}
export function memberTagIndex() {
  const db = { ...init(), small: false };
  const live = db.tags.filter((t) => !t.state);
  const matched = Object.fromEntries(
    dataset(db).map((u) => [u.uid, live.filter((t) => hit(t, u)).map((t) => t.id)]),
  );
  return { options: live.map((t) => ({ value: t.id, label: t.name })), matched };
}
export const types = ['規則標籤', '手動標籤', '系統標籤'],
  cats = ['基礎屬性', '生命週期', '存提款', '遊戲行為', '其他'],
  states = ['啟用', '草稿', '停用'];
export const names = [
  '',
  '會員類型',
  '註冊渠道',
  'VIP等級',
  '是否認證成功',
  '註冊距今天數',
  '最近登入距今天數',
  '登入天數',
  '累計成功存款次數',
  '首存距今天數',
  '最近存款距今天數',
  '成功存款次數',
  '成功提款次數',
  '最近有效投注距今天數',
  '遊戲活躍天數',
  '有效投注筆數',
  '參與遊戲類型',
  '參與遊戲廠商',
];
export const choices = {
  1: ['正式會員', '測試會員'],
  2: ['organic', 'adjust', 'facebook', 'google', 'tiktok'],
  3: Array.from({ length: 31 }, (_, i) => 'VIP' + i),
  4: ['是', '否'],
  16: ['Slot', 'Fishing', 'Live', 'Sports'],
  17: ['JILI', 'PG', 'FC', 'JDB'],
};
export const period = (m) => [7, 11, 12, 14, 15, 16, 17].includes(m);
export const ops = (m) =>
  m >= 16
    ? ['包含任一', '不包含任一']
    : choices[m]
      ? ['等於', '不等於', '屬於', '不屬於']
      : ['大於等於', '等於', '不等於', '大於', '小於', '小於等於', '介於'];
export const leaf = (m, op, v, n = 7) => ({ m, op: op || ops(m)[0], v, n }),
  group = (items = [leaf()], and = true) => ({ items, and });
export const walk = (g) => (!g ? [] : g.items ? g.items.flatMap(walk) : [g]);
export const label = (x) => names[x.m] + (period(x.m) ? ' · 近' + x.n + '天' : '');
export function describe(g) {
  if (!g) return '';
  if (g.items) return '(' + g.items.map(describe).join(g.and ? ' 且 ' : ' 或 ') + ')';
  return (label(g) || '未選指標') + ' ' + g.op + ' ' + [g.v, g.hi].filter((v) => v != null).join('～');
}
export function seed(small = false) {
  const t = (id, name, c, include, exclude, type = 0, list = [], st = 0) => ({
    id,
    name,
    cat: cats[c],
    type,
    include,
    exclude,
    list: small ? list.filter((x) => +x <= 105) : list.map((x) => 'U' + (+x + 9900)),
    state: st,
    ver: st === 1 ? 0 : 1,
    by: type === 2 ? '系統' : 'Admin',
    at: stamp(-id * 300),
    logs: [],
  });
  return {
    day: 0,
    small,
    events: [],
    tags: [
      t(
        1,
        '已認證的活躍會員',
        1,
        group([leaf(4, '等於', '是'), group([leaf(7, '大於等於', 3), leaf(3, '等於', 'VIP3')], false)]),
        group([leaf(1, '等於', '測試會員')], false),
      ),
      t(2, '客服跟進名單', 4, null, null, 1, ['101', '102', '108', '111', '125', '137']),
      t(3, '近 7 天新註冊', 1, group([leaf(5, '小於', 7)])),
      t(4, '已認證', 0, group([leaf(4, '等於', '是')]), null, 2),
      t(5, '近 30 天活躍遊戲會員', 3, group([leaf(14, '大於等於', 4, 30)])),
      t(6, '已首存', 2, group([leaf(8, '大於等於', 1)]), null, 2),
      t(7, '自然流量會員', 0, group([leaf(2, '等於', 'organic')]), null, 0, [], 1),
      t(8, '歷史核對名單', 4, null, null, 1, ['102', '103', '106'], 2),
    ],
  };
}
export const stamp = (seconds = 0) =>
  new Date(Date.parse('2026-12-18T10:15:00Z') + seconds * 1000).toISOString().slice(0, 19).replace('T', ' ');
export function dataset(db) {
  const members = db.small ? [] : [...getMembers()].sort((a, b) => a.uid.localeCompare(b.uid));
  return Array.from({ length: db.small ? 5 : members.length }, (_, i) => {
    const member = members[i];
    const since = (date) =>
      date ? Math.max(0, dayjs().startOf('day').diff(dayjs(date).startOf('day'), 'day')) : null;
    const uid = member?.uid || String(101 + i),
      age = member ? since(member.registerTime) : 40;
    const days = Array.from({ length: age + 1 }, (_, d) => d),
      has = (d, k) => ((i + 5) * 13 + d * 17 + d * i * 3) % k;
    const login =
      i < 5
        ? [[4, 5, 6], [0], [0, 1, 2, 3, 4], [0, 1, 2, 3], [0, 1, 2, 3, 4, 5]][i]
        : days.filter((d) => has(d, 11) < 4);
    const dep = days.filter((d) => i % 4 !== 0 && has(d, 13) < 2),
      wd = days.filter((d) => dep.length && d < dep.at(-1) && has(d, 17) < 2),
      bets = days.filter((d) => has(d, 9) < 3);
    if (member) {
      const history = (arr, count, first, last) => {
        arr.length = 0;
        if (!count || last === null) return;
        const oldest = Math.max(first ?? age, last);
        for (let j = 0; j < count; j++)
          arr.push(last + Math.round((j * (oldest - last)) / Math.max(1, count - 1)));
      };
      history(dep, member.depositCount, since(member.firstDepositTime), since(member.lastDepositTime));
      history(wd, member.withdrawCount, age, since(member.lastWithdrawTime));
      const last = since(member.lastLoginTime);
      const prior = login.filter((d) => last != null && d > last && d <= age);
      login.splice(0, login.length, ...(last == null ? [] : [last, ...prior]));
    }
    const g = db.events.filter((e) => e.uid === uid);
    for (const e of g) (e.type === 7 ? login : dep).push(-e.day);
    const gap = (arr, first) => (arr.length ? db.day + (first ? Math.max : Math.min)(...arr) : null);
    const val = (m, n = 7) => {
      let range = (arr, offset = 0) => arr.filter((d) => d + db.day >= offset && d + db.day < n + offset);
      let b = range(bets, 1);
      return [
        null,
        choices[1][+(member ? member.accountType === '測試' : i === 3)],
        member?.trafficSource || choices[2][i % 4],
        !member ? ['VIP1', 'VIP3', 'VIP3', 'VIP1', 'VIP3'][i] : 'VIP' + member.vipLevel,
        (member ? member.kycStatus !== 'Approved' : i === 4) ? '否' : '是',
        age + db.day,
        gap(login),
        new Set(range(login)).size,
        dep.length,
        gap(dep, true),
        gap(dep),
        range(dep).length,
        range(wd).length,
        gap(bets),
        b.length,
        b.reduce((a, d) => a + 1 + has(d, 53), 0),
        [...new Set(b.map((d) => choices[16][(i + d) % 4]))],
        [...new Set(b.map((d) => choices[17][(i + 3 * d) % 4]))],
      ][m];
    };
    return { uid, val };
  });
}
export function matches(g, u) {
  if (!g) return false;
  if (g.items) return g.and ? g.items.every((x) => matches(x, u)) : g.items.some((x) => matches(x, u));
  let { m, n, v, op, hi } = g,
    a = u.val(m, n);
  if (a == null || v == null) return false;
  if (!choices[m]) v = +v;
  switch (op) {
    case '等於':
      return a === v;
    case '不等於':
      return a !== v;
    case '大於':
      return a > v;
    case '小於':
      return a < v;
    case '大於等於':
      return a >= v;
    case '小於等於':
      return a <= v;
    case '介於':
      return a >= v && a <= +hi;
    case '屬於':
      return v.includes(a);
    case '不屬於':
      return !v.includes(a);
    case '包含任一':
      return v.some((x) => a.includes(x));
    case '不包含任一':
      return !v.some((x) => a.includes(x));
    default:
      return false;
  }
}
export const hit = (t, u) =>
  t.type === 1 ? t.list.includes(u.uid) : matches(t.include, u) && !matches(t.exclude, u);
export const cutoff = (m, now) => (m >= 14 ? stamp(now - 36901 - (now % 86400)) : stamp(now));
export const fields = (t) => [...walk(t.include), ...walk(t.exclude)];
export function error(x) {
  let ok = (v) => /^\d{1,9}$/.test(String(v));
  if (!x.m) return '請選擇指標';
  if (choices[x.m]) return !x.v || !x.v.length ? '請選擇條件值' : '';
  if (!ok(x.v) || (x.op === '介於' && !ok(x.hi))) return '請輸入0～999999999的整數';
  if (x.op === '介於' && +x.hi < +x.v) return '最小值不能大於最大值';
  if ([7, 14].includes(x.m) && Math.max(+x.v, +(x.hi || 0)) > x.n) return '天數不能超過統計週期';
  return '';
}
