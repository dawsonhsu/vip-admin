// Display schemas adapted from System / Role and System / Staff. No live service bindings.
export const roleColumns = [
  { title: '序号', dataIndex: 'index', width: 100, fixed: 'left', valueType: 'index' },
  { title: '角色名称', dataIndex: 'name', width: 150 },
  { title: '状态', dataIndex: 'state', width: 80 },
  { title: '父节点', dataIndex: 'pname', width: 200 },
  { title: '组下人数', dataIndex: 'total', width: 150 },
  { title: '创建时间', dataIndex: 'create_at', width: 180 },
  { title: '更新时间', dataIndex: 'update_at', width: 180 },
  { title: '修改人', dataIndex: 'update_name', width: 150 },
  { title: '操作', dataIndex: 'option', width: 150, fixed: 'right', valueType: 'option' },
] as const;

export const staffColumns = [
  { title: '序号', dataIndex: 'index', width: 100, fixed: 'left', valueType: 'index' },
  { title: '用户名', dataIndex: 'username', width: 100, fixed: 'left' },
  { title: '归属人', dataIndex: 'nickname', width: 200 },
  { title: '工作邮箱', dataIndex: 'email', width: 300 },
  { title: '状态', dataIndex: 'status', width: 100 },
  { title: '安全要求', dataIndex: 'security_requirements', width: 100 },
  { title: '安全状态', dataIndex: 'security_status', width: 300 },
  { title: '角色名称', dataIndex: 'group_id', width: 200 },
  { title: '创建时间', dataIndex: 'created_at', width: 180 },
  { title: '创建人', dataIndex: 'create_name', width: 100 },
  { title: '更新时间', dataIndex: 'updated_at', width: 180 },
  { title: '维护人', dataIndex: 'operator_name', width: 100 },
  { title: '操作', dataIndex: 'option', width: 150, fixed: 'right', valueType: 'option' },
] as const;

export const searchBy = [
  { title: '用户名', dataIndex: 'username' },
  { title: '归属人', dataIndex: 'nickname' },
  { title: '工作邮箱', dataIndex: 'email' },
] as const;

export const roleFields = [
  { title: '角色名称', dataIndex: 'name' },
  { title: '父节点', dataIndex: 'pid', valueType: 'select' },
  { title: '状态', dataIndex: 'state', valueType: 'radio' },
  { title: '备注信息', dataIndex: 'noted', valueType: 'textarea' },
] as const;

export const staffFields = [
  { title: '用户名', dataIndex: 'username' },
  { title: '归属人', dataIndex: 'nickname' },
  { title: '工作邮箱', dataIndex: 'email' },
  { title: '登录密码', dataIndex: 'login_password', valueType: 'password' },
  { title: '状态', dataIndex: 'status', valueType: 'switch' },
  { title: '角色', dataIndex: 'group_id', valueType: 'select' },
  { title: '谷歌验证码', dataIndex: 'google_code' },
] as const;
