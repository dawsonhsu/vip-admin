// Demo data only. A person's role determines their branch, not their job title.
export const rights = {
  role: '角色更新', staff: '員工更新', removeRole: '角色刪除', removeStaff: '員工刪除',
} as const;
export type Right = keyof typeof rights;
export const allRights = Object.keys(rights) as Right[];
export type Role = { id: string; name: string; parent: string; rights: Right[]; removed?: string };
export type Person = { id: string; name: string; role: string; online: boolean; removed?: string };
export type Directory = { roles: Role[]; staff: Person[]; log: string[] };
export const initial: Directory = {
  roles: [
    { id: 'root', name: '營運總監', parent: '', rights: allRights },
    { id: 'cs', name: '客服負責人', parent: 'root', rights: allRights },
    { id: 'am', name: '早班組長', parent: 'cs', rights: ['role', 'staff'] },
    { id: 'pm', name: '晚班組長', parent: 'cs', rights: ['role', 'staff'] },
    { id: 'day', name: '早班客服', parent: 'am', rights: [] },
    { id: 'night', name: '晚班客服', parent: 'pm', rights: [] },
    { id: 'temp', name: '臨時客服', parent: 'am', rights: [] },
  ],
  staff: [
    { id: 'demo_lin', name: '小林', role: 'day', online: true },
    { id: 'demo_zhou', name: '小周', role: 'night', online: false },
    { id: 'demo_wu', name: '小吳', role: 'am', online: true },
    { id: 'demo_xu', name: '小徐', role: 'pm', online: true },
    { id: 'demo_chen', name: '小陳', role: 'cs', online: true },
    { id: 'demo_luo', name: '小羅', role: 'root', online: true },
  ],
  log: [],
};
export const findRole = (d: Directory, id: string) => d.roles.find(x => x.id === id && !x.removed);
export const staffOf = (d: Directory, id: string) => d.staff.filter(x => x.role === id && !x.removed);
export const childrenOf = (d: Directory, id: string) => d.roles.filter(x => x.parent === id && !x.removed);
export const roleOf = (x: Role | Person) => 'role' in x ? x.role : x.id;

export function ancestors(d: Directory, id: string): Role[] {
  const path: Role[] = [];
  let parent = findRole(d, id)?.parent;
  while (parent) {
    const item = findRole(d, parent);
    if (!item || path.includes(item)) break;
    path.push(item);
    parent = item.parent;
  }
  return path;
}
export function allowed(d: Directory, id: string): Right[] {
  const role = findRole(d, id);
  return role?.rights.filter(r => ancestors(d, id).every(a => a.rights.includes(r))) ?? [];
}
export function relationship(d: Directory, actor: Person, item: Role | Person) {
  if (item.id === actor.id) return '本人';
  const id = roleOf(item);
  if (actor.role === id) return '所屬角色';
  const index = ancestors(d, id).findIndex(a => a.id === actor.role);
  if (index >= 0) return index ? '跨層下級' : '直屬下級';
  if (ancestors(d, actor.role).some(a => a.id === id)) return '上級';
  return findRole(d, actor.role)?.parent === findRole(d, id)?.parent ? '同級' : '其他支線';
}
export function below(d: Directory, actor: Person, id: string) {
  return ancestors(d, id).some(a => a.id === actor.role);
}
export type Change = { type: 'edit' | 'grant' | 'delete'; row: Role | Person };
export function denied(d: Directory, actor: Person, item: Role | Person, remove = false) {
  if (!below(d, actor, roleOf(item))) return '僅能管理自己支線內的下級';
  const right = 'role' in item ? (remove ? 'removeStaff' : 'staff') : (remove ? 'removeRole' : 'role');
  return allowed(d, actor.role).includes(right) ? '' : '缺少「' + rights[right] + '」權限';
}
export function occupied(d: Directory, id: string) {
  const people = staffOf(d, id).length, children = childrenOf(d, id).length;
  return [people && people + ' 位員工', children && children + ' 個子角色'].filter(Boolean).join('、');
}
export function applyChange(d: Directory, operator: string, change: Change, time: string): Directory {
  const actor = d.staff.find(p => p.id === operator && !p.removed);
  if (!actor) throw Error('此帳號已刪除，請切換示範帳號');
  const { row, type } = change;
  const deleting = type === 'delete';
  const current = ('role' in row ? d.staff : d.roles).find(x => x.id === row.id && !x.removed);
  if (!current) throw Error('資料已刪除，請重新整理');
  const reason = denied(d, actor, current, deleting);
  if (reason) throw Error(reason);
  const name = row.name.trim();
  if (!name) throw Error('請輸入名稱');
  let roles = d.roles, staff = d.staff;
  if ('role' in row && 'role' in current) {
    if (!deleting && !below(d, actor, row.role)) throw Error('只能指派本支線的下級角色');
    staff = staff.map(p => p !== current ? p : deleting
      ? { ...p, online: false, removed: time } : { ...p, name, role: row.role });
  } else if ('parent' in row && 'parent' in current) {
    if (deleting) {
      if (occupied(d, current.id)) throw Error('角色仍有員工或子角色，請先轉移');
      roles = roles.map(r => r === current ? { ...r, removed: time } : r);
    } else if (type === 'grant') {
      if (row.rights.some(key => !allowed(d, current.parent).includes(key))) throw Error('不得超出直屬上級的權限');
      roles = roles.map(r => r === current ? { ...r, rights: row.rights } : r);
    } else {
      if ((row.parent !== actor.role && !below(d, actor, row.parent)) ||
          row.parent === row.id || ancestors(d, row.parent).some(a => a.id === row.id))
        throw Error('父節點必須在本支線內，且不能為本身或下級');
      roles = roles.map(r => r === current ? { ...r, name, parent: row.parent } : r);
    }
  } else throw Error('資料已變更，請重新整理');
  const label = deleting ? '刪除' : type === 'grant' ? '調整權限' : '編輯';
  const target = 'role' in current ? '員工 ' + current.name + '（' + current.id + '）' : '角色 ' + current.name;
  return { roles, staff, log: [time + '　' + actor.name + '　' + label + '　' + target, ...d.log] };
}
