// Demo data only. A person's role determines their branch, not their job title.
export const rights = {
  listRole: '角色列表', addRole: '角色列表新增', role: '角色更新', permissions: '权限列表',
  rolePermissions: '角色权限列表', removeRole: '角色删除',
  listStaff: '员工列表', addStaff: '员工新增', staff: '员工更新', unbind: 'google验证码密钥解绑', removeStaff: '员工删除',
} as const;
export type Right = keyof typeof rights;
export const allRights = Object.keys(rights) as Right[];
type RecordInfo = { disabled?: boolean; created?: string; updated?: string; editor?: string; creator?: string };
export type Role = RecordInfo & { note?: string; id: string; name: string; parent: string; rights: Right[]; removed?: string };
export type Person = RecordInfo & { email?: string; unbound?: boolean; passwordTime?: string; id: string; name: string; role: string; online: boolean; removed?: string };
export type Directory = { roles: Role[]; staff: Person[]; log: string[] };
export const initial: Directory = {
  roles: [
    { id: 'root', name: '运营总监', parent: '', rights: allRights },
    { id: 'cs', name: '客服负责人', parent: 'root', rights: allRights },
    { id: 'am', name: '早班组长', parent: 'cs', rights: ['listRole', 'role', 'permissions', 'rolePermissions', 'listStaff', 'staff'] },
    { id: 'pm', name: '晚班组长', parent: 'cs', rights: ['listRole', 'role', 'permissions', 'rolePermissions', 'listStaff', 'staff'] },
    { id: 'day', name: '早班客服', parent: 'am', rights: ['listRole', 'listStaff'] },
    { id: 'night', name: '晚班客服', parent: 'pm', rights: ['listRole', 'listStaff'] },
    { id: 'temp', name: '临时客服', parent: 'am', rights: ['listRole', 'listStaff'] },
  ],
  staff: [
    { id: 'demo_lin', name: '小林', role: 'day', online: true },
    { id: 'demo_zhou', name: '小周', role: 'night', online: false },
    { id: 'demo_wu', name: '小吴', role: 'am', online: true },
    { id: 'demo_xu', name: '小徐', role: 'pm', online: true },
    { id: 'demo_chen', name: '小陈', role: 'cs', online: true },
    { id: 'demo_luo', name: '小罗', role: 'root', online: true },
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
  if (actor.role === id) return '所属角色';
  const index = ancestors(d, id).findIndex(a => a.id === actor.role);
  if (index >= 0) return index ? '跨层下级' : '直属下级';
  if (ancestors(d, actor.role).some(a => a.id === id)) return '上级';
  return findRole(d, actor.role)?.parent === findRole(d, id)?.parent ? '同级' : '其他支线';
}
export function below(d: Directory, actor: Person, id: string) {
  return ancestors(d, id).some(a => a.id === actor.role);
}
export type Change = { type: 'add' | 'edit' | 'grant' | 'delete' | 'toggle' | 'reset' | 'unbind'; row: Role | Person };
export function denied(d: Directory, actor: Person, item: Role | Person, remove = false) {
  if (!below(d, actor, roleOf(item))) return '仅能管理自己支线内的下级';
  const right = 'role' in item ? (remove ? 'removeStaff' : 'staff') : (remove ? 'removeRole' : 'role');
  return allowed(d, actor.role).includes(right) ? '' : '缺少「' + rights[right] + '」权限';
}
export function occupied(d: Directory, id: string) {
  const people = staffOf(d, id).length, children = childrenOf(d, id).length;
  return [people && people + ' 位员工', children && children + ' 个子角色'].filter(Boolean).join('、');
}
export function applyChange(d: Directory, operator: string, change: Change, time: string): Directory {
  const actor = d.staff.find(p => p.id === operator && !p.removed && !p.disabled);
  if (!actor) throw Error('此账号已删除，请切换示例账号');
  const { row, type } = change;
  const audit = { updated: time, editor: actor.name };
  if (type === 'add') {
    const isPerson = 'role' in row;
    const parent = isPerson ? row.role : row.parent;
    const scope = below(d, actor, parent) || (!isPerson && parent === actor.role);
    if (!scope || !allowed(d, actor.role).includes(isPerson ? 'addStaff' : 'addRole')) throw Error('当前账号无权新增');
    if (d.staff.some(x => x.id === row.id) || d.roles.some(x => x.id === row.id)) throw Error('用户名已存在');
    const fields = { ...audit, created: time, creator: actor.name };
    const log = [time + '　' + actor.name + '　新增　' + row.name, ...d.log];
    return isPerson
      ? { ...d, staff: [...d.staff, { ...row, ...fields }], log }
      : { ...d, roles: [...d.roles, { ...row, ...fields, rights: [] }], log };
  }
  const deleting = type === 'delete';
  const current = ('role' in row ? d.staff : d.roles).find(x => x.id === row.id && !x.removed);
  if (!current) throw Error('资料已删除，请刷新');
  const reason = type === 'unbind'
    ? (below(d, actor, roleOf(current)) && allowed(d, actor.role).includes('unbind') ? '' : '无权解绑')
    : denied(d, actor, current, deleting);
  if (reason) throw Error(reason);
  const name = row.name.trim();
  if (!name) throw Error('请输入名称');
  let roles = d.roles, staff = d.staff;
  if ('role' in row && 'role' in current) {
    if (type === 'edit' && !below(d, actor, row.role)) throw Error('只能指派本支线的下级角色');
    const patch = deleting ? { online: false, removed: time }
      : type === 'toggle' ? { disabled: !current.disabled, online: false }
      : type === 'reset' ? { passwordTime: time }
      : type === 'unbind' ? { unbound: true }
      : { role: row.role };
    staff = staff.map(p => p === current ? { ...p, ...audit, ...patch } : p);
  } else if ('parent' in row && 'parent' in current) {
    if (deleting) {
      if (occupied(d, current.id)) throw Error('角色仍有员工或子角色，请先转移');
      roles = roles.map(r => r === current ? { ...r, removed: time } : r);
    } else if (type === 'grant') {
      if (row.rights.some(key => !allowed(d, current.parent).includes(key))) throw Error('不得超出直属上级的权限');
      roles = roles.map(r => r === current ? { ...r, ...audit, rights: row.rights } : r);
    } else {
      if ((row.parent !== actor.role && !below(d, actor, row.parent)) ||
          row.parent === row.id || ancestors(d, row.parent).some(a => a.id === row.id))
        throw Error('父节点必须在本支线内，且不能为本身或下级');
      roles = roles.map(r => r === current ? { ...r, ...audit, name, parent: row.parent, disabled: row.disabled, note: row.note } : r);
    }
  } else throw Error('资料已变更，请刷新');
  const label = { edit: '编辑', delete: '删除', grant: '调整权限', toggle: '切换状态', reset: '重置密码', unbind: '重置谷歌验证码' }[type];
  const target = 'role' in current ? '员工 ' + current.name + '（' + current.id + '）' : '角色 ' + current.name;
  return { roles, staff, log: [time + '　' + actor.name + '　' + label + '　' + target, ...d.log] };
}
