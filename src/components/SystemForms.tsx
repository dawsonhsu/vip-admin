import { useState } from 'react';
import { Alert, Button, Checkbox, Col, Divider, Flex, Form, Modal, Row } from 'antd';
import { BetaSchemaForm } from '@ant-design/pro-components';
import type { ProFormColumnsType } from '@ant-design/pro-components';
import { roleFields, staffFields } from '@/data/systemDisplay';
import { allowed, ancestors, below, rights, allRights } from '@/data/branchAdmin';
import type { Change, Directory, Person, Right, Role } from '@/data/branchAdmin';

type Props = {
  data: Directory;
  actor: Person;
  change: Change;
  cancel: () => void;
  save: (change: Change) => void;
};

const sections: Record<string, Right[]> = {
  角色配置: ['listRole', 'addRole', 'role', 'permissions', 'rolePermissions', 'removeRole'],
  员工配置: ['listStaff', 'addStaff', 'staff', 'unbind', 'removeStaff'],
};

export function AccessModal({ data, role, cancel, save }: Pick<Props, 'data' | 'save' | 'cancel'> & { role: Role }) {
  const [group, setGroup] = useState('角色配置');
  const [checked, setChecked] = useState(role.rights);
  const available = allowed(data, role.parent);
  const visible = (items: Right[]) => items.filter(r => available.includes(r));
  const change = (items: Right[], on: boolean) =>
    setChecked(prev => allRights.filter(id => items.includes(id) ? on : prev.includes(id)));
  const tab = (title: string, items: Right[], selected: boolean) => {
    const keys = visible(items);
    const count = keys.filter(key => checked.includes(key)).length;
    return <Button key={title} color={selected ? 'primary' : 'default'} variant="outlined"
      style={{ width: 150, justifyContent: 'space-around' }} onClick={() => title !== '系统' && setGroup(title)}>
      <Checkbox aria-label={title} disabled={!keys.length} checked={count > 0 && count === keys.length}
        indeterminate={count > 0 && count < keys.length} onClick={e => e.stopPropagation()}
        onChange={e => change(keys, e.target.checked)}/>{title}
    </Button>;
  };
  return <Modal width="90%" open title="配置角色权限" onCancel={cancel}
    onOk={() => save({ type: 'grant', row: { ...role, rights: visible(checked) } })}>
    <Flex gap="small" wrap>{tab('系统', allRights, true)}</Flex>
    <Divider />
    <Row>
      <Col span={6}><Flex vertical gap={10}>{Object.entries(sections).map(([key, items]) =>
        tab(key, items, group === key))}</Flex></Col>
      <Col span={18} style={{ borderLeft: '1px solid rgba(128,128,128,.2)', paddingLeft: 20 }}>
        <Flex gap={10} wrap>
          {visible(sections[group]).map(key => <Button key={key} onClick={() => change([key], !checked.includes(key))}>
            <Checkbox aria-label={rights[key]} checked={checked.includes(key)} onClick={e => e.stopPropagation()}
              onChange={e => change([key], e.target.checked)} />{rights[key]}
          </Button>)}
          {!visible(sections[group]).length && '直属上级未配置此组权限'}
        </Flex>
      </Col>
    </Row>
  </Modal>;
}

type Fields = {
  name: string; pid: string; state: number; noted: string; username: string;
  nickname: string; email: string; status: boolean; group_id: string;
};

export function RecordModal({ data, actor, change, cancel, save }: Props) {
  const { type, row } = change;
  const [form] = Form.useForm<Fields>();
  const editing = type === 'edit';
  const staff = 'role' in row;
  const accountAction = ['reset', 'toggle', 'unbind'].includes(type);
  const title = type === 'reset' ? '重置密码' : type === 'toggle' ? 'Google验证码'
    : type === 'unbind' ? '确定要重置谷歌验证码吗？' : (editing ? '编辑' : '新增') + (staff ? '员工' : '角色');
  const options = data.roles.filter(r => !r.removed &&
    (below(data, actor, r.id) || (!staff && actor.role === r.id)) &&
    (staff || (r.id !== row.id && !ancestors(data, r.id).some(a => a.id === row.id))))
    .map(r => ({ label: r.name, value: r.id }));
  const fields = staff ? staffFields : roleFields;
  const columns: ProFormColumnsType<Fields>[] = fields.map(field => {
    const name = field.dataIndex;
    const column: ProFormColumnsType<Fields> = { ...field };
    if (name === 'pid' || name === 'group_id') column.fieldProps = { options, allowClear: false };
    if (name === 'state') column.fieldProps = { options: [{ label: '启用', value: 1 }, { label: '禁用', value: 2 }] };
    if (name === 'noted') column.colProps = { span: 24 };
    if (['username', 'nickname', 'email', 'status'].includes(name)) {
      column.fieldProps = { disabled: editing, ...(name === 'status' ? { checkedChildren: '启用', unCheckedChildren: '禁用' }
        : { maxLength: name === 'email' ? 30 : 20 }) };
    }
    if (['login_password', 'google_code'].includes(name)) column.fieldProps = { disabled: true };
    if (!['status', 'nickname', 'login_password', 'google_code'].includes(name) &&
        !(staff && editing && name !== 'group_id')) {
      column.formItemProps = { rules: [{ required: true, message: '请填写' + field.title },
        ...(name === 'email' ? [{ type: 'email' as const, message: '请输入有效的工作邮箱' }] : [])] };
    }
    return column;
  });
  const values = staff ? {
    username: row.id, nickname: row.name, email: row.email ?? (editing ? row.id + '@example.com' : ''),
    group_id: row.role || undefined, status: !row.disabled, login_password: 'DEMO', google_code: '000000',
  } : { name: row.name, pid: row.parent, state: row.disabled ? 2 : 1, noted: row.note ?? (editing ? row.name : '') };
  async function submit() {
    if (accountAction) return save(change);
    const v = await form.validateFields().catch(() => undefined);
    if (!v) return;
    const result = staff
      ? { ...row, ...(!editing && { id: v.username.trim(), email: v.email.trim(), name: v.nickname?.trim() || v.username.trim(), disabled: !v.status }), role: v.group_id }
      : { ...row, name: v.name, parent: v.pid, disabled: v.state === 2, note: v.noted };
    save({ type, row: result });
  }
  return <Modal title={title} open width={accountAction ? 480 : 1000} onCancel={cancel} onOk={submit}>
    {staff && <Alert type="info" style={{ marginBottom: 16 }}
      message="演示数据仅保存在本机，密码和验证码使用固定示例，不发送真实请求。" />}
    {accountAction ? <Form layout="horizontal" labelCol={{ span: 7 }}>
      <Form.Item label="用户名">{row.id}</Form.Item>
      {type === 'reset' && <Form.Item label="密码">••••••••</Form.Item>}
      {type !== 'unbind' && <Form.Item label="Google验证码">000000</Form.Item>}
    </Form> : <BetaSchemaForm<Fields> form={form} columns={columns} initialValues={values}
      submitter={false} colProps={{ span: 12 }} grid layout="horizontal" labelAlign="right"
      labelWrap labelCol={{ style: { width: 140 } }} />}
  </Modal>;
}
