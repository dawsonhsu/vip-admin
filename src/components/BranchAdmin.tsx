'use client';

import React, { useEffect, useState } from 'react';
import dayjs from 'dayjs';
import { Alert, Button, ConfigProvider, Divider, Drawer, Dropdown, Empty, List, Modal, Select,
  Space, Tag, Tree, Typography, message } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import type { TreeDataNode } from 'antd';
import { DownOutlined, PlusOutlined, SwapOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
import type { ProColumns } from '@ant-design/pro-components';
import { AccessModal, RecordModal } from './SystemForms';
import { roleColumns, staffColumns, searchBy } from '@/data/systemDisplay';
import { allowed, applyChange, below, childrenOf, denied, findRole, initial,
  occupied, relationship, staffOf } from '@/data/branchAdmin';
import type { Change, Directory, Person, Role } from '@/data/branchAdmin';

const staffSearch = { labelWrap: true, labelWidth: 130 };
const roleSearch = { labelWidth: 76, defaultCollapsed: false, collapseRender: false as const };
const statusOptions = [{ label: '启用', value: 1 }, { label: '禁用', value: 2 }];
const storageKey = 'vip-admin:branch-demo:v2';
const actorKey = storageKey + ':view';
type Row = Role | Person;
const read = (): Directory => JSON.parse(localStorage.getItem(storageKey) || 'null') ?? initial;
const timed = () => dayjs(Date.now() + (new Date().getTimezoneOffset() + 480) * 60000).format('YYYY-MM-DD HH:mm:ss');
const { Text, Title } = Typography;

function present(x: Row, data: Directory) {
  const created = x.created ?? '2026-12-18 09:00:00';
  const updated = x.updated ?? created;
  const status = x.disabled ? 2 : 1;
  const editor = x.editor || '运营总监';
  const common = { id: x.id, item: x };
  return 'role' in x ? {
    ...common, username: x.id, nickname: x.name, email: x.email || x.id + '@example.com',
    status, security_requirements: x.unbound ? '弱' : '强', group_id: x.role,
    created_at: created, create_name: x.creator || '运营总监', updated_at: updated, operator_name: editor,
  } : {
    ...common, name: x.name, state: status, parentId: x.parent, pname: findRole(data, x.parent)?.name ?? '—',
    total: staffOf(data, x.id).length, create_at: created, update_at: updated, update_name: editor,
  };
}
type RecordRow = ReturnType<typeof present>;
type Query = { keyword?: string; status?: number; group_id?: string; parentId?: string };

export default function BranchAdmin({ view }: { view: 'roles' | 'staff' }) {
  const isRole = view === 'roles';
  const noun = isRole ? '角色' : '员工';
  const [data, setData] = useState(initial);
  const [who, setWho] = useState('demo_chen');
  const [change, setChange] = useState<Change>();
  const [panel, setPanel] = useState<'tree' | 'history'>();
  const [resetting, setResetting] = useState(false);
  const [field, setField] = useState<(typeof searchBy)[number]>(searchBy[0]);
  const [query, setQuery] = useState<Query>({});
  const [msg, context] = message.useMessage();

  useEffect(() => {
    const sync = () => setData(read());
    sync();
    setWho(sessionStorage.getItem(actorKey) || 'demo_chen');
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  const roles = data.roles.filter(r => !r.removed);
  const people = data.staff.filter(p => !p.removed);
  const actor = people.find(p => p.id === who && !p.disabled);
  const name = (id: string) => findRole(data, id)?.name || '—';
  const held = actor ? allowed(data, actor.role) : [];
  const switchTo = (id: string) => {
    sessionStorage.setItem(actorKey, id);
    setWho(id);
    setChange(undefined);
    setQuery({});
    setField(searchBy[0]);
  };
  const save = (draft: Change) => {
    try {
      const latest = read();
      setData(latest);
      const next = applyChange(latest, who, draft, timed());
      localStorage.setItem(storageKey, JSON.stringify(next));
      setData(next);
      setChange(undefined);
      msg.success(draft.type === 'delete' ? '已删除' + noun : '操作成功');
    } catch (e) {
      msg.error(e instanceof Error ? e.message : '操作失败，请刷新');
    }
  };
  const tree = (id: string): TreeDataNode[] => childrenOf(data, id).map(r => ({
    key: r.id, title: <Space><strong>{r.name}</strong><Text type="secondary">{actor && relationship(data, actor, r)}</Text></Space>,
    children: [...tree(r.id), ...staffOf(data, r.id).map(p => ({ key: p.id, title: p.name + ' · ' + p.id }))],
  }));
  const row = change?.row;
  const blocked = change?.type === 'delete' && row && 'parent' in row ? occupied(data, row.id) : '';
  const actions = (item: Row) => {
    if (!actor) return null;
    const edit = !denied(data, actor, item);
    const remove = !denied(data, actor, item, true);
    const unbind = 'role' in item && below(data, actor, item.role) && held.includes('unbind');
    if (!edit && !remove && !unbind) return null;
    const button = (label: string, type: Change['type'], danger = false, disabled = false) =>
      <Button type="link" danger={danger} disabled={disabled} onClick={() => setChange({ type, row: item })}>{label}</Button>;
    return <div>
      {edit && button('编辑', 'edit')}
      {edit && isRole && button('权限', 'grant')}
      {edit && !isRole && button(item.disabled ? '恢复' : '禁用', 'toggle', !item.disabled)}
      {edit && !isRole && button('重置密码', 'reset')}
      {unbind && button('重置谷歌验证码', 'unbind', false, !!item.unbound)}
      {remove && button('删除', 'delete', true)}
    </div>;
  };

  const cols: ProColumns<RecordRow>[] = (isRole ? roleColumns : staffColumns).map(c => {
    const column: ProColumns<RecordRow> = { ...c, align: 'center', hideInSearch: true };
    switch (c.dataIndex) {
      case 'option':
        column.render = (_, r) => actions(r.item);
        break;
      case 'state': case 'status':
        column.render = (_, r) => r.item.disabled ? <Tag color="red">禁用</Tag> : <Tag color="green">启用</Tag>;
        break;
      case 'group_id':
        column.render = (_, r) => 'role' in r.item && <Tag>{name(r.item.role)}</Tag>;
        break;
      case 'security_status':
        column.render = (_, r) => 'role' in r.item && <div>谷歌验证码：
          <span style={{ color: r.item.unbound ? 'red' : 'green' }}>{r.item.unbound ? '未绑定' : '已绑定'}</span>
          <br/>上次修改密码时间：{r.item.passwordTime || r.item.created || '2026-12-18 09:00:00'}</div>;
        break;
    }
    return column;
  });
  const roleOptions = roles.map(r => ({ label: r.name, value: r.id }));
  const roleFilters: ProColumns<RecordRow>[] = [
    { dataIndex: 'keyword', title: '角色名称', hideInTable: true,
      fieldProps: { placeholder: '请输入角色名称', allowClear: true } },
    { dataIndex: 'status', title: '状态', hideInTable: true, valueType: 'select',
      fieldProps: { options: statusOptions, placeholder: '全部', allowClear: true } },
    { dataIndex: 'parentId', title: '父节点', hideInTable: true, valueType: 'select',
      fieldProps: { options: roleOptions, placeholder: '全部', allowClear: true, showSearch: true, optionFilterProp: 'label' } },
  ];
  const staffFilters: ProColumns<RecordRow>[] = [
    { dataIndex: 'keyword', hideInTable: true, fieldProps: { placeholder: '请输入' + field.title },
      title: () => <Dropdown trigger={['click']} menu={{
        items: searchBy.map(c => ({ label: c.title, key: c.dataIndex })), selectedKeys: [field.dataIndex],
        onClick: e => setField(searchBy.find(c => c.dataIndex === e.key) || searchBy[0]),
      }}><Typography.Link>{field.title} <DownOutlined /></Typography.Link></Dropdown> },
    { dataIndex: 'status', title: '状态', hideInTable: true, valueType: 'select',
      fieldProps: { options: statusOptions } },
    { dataIndex: 'group_id', title: '角色', hideInTable: true, valueType: 'select',
      fieldProps: { options: roleOptions } },
  ];
  const keyword = query.keyword?.trim().toLowerCase() || '';
  const records = (isRole ? roles : people).map(r => present(r, data)).filter(r => {
    if ('parentId' in r) {
      return (!query.parentId || r.parentId === query.parentId) &&
        (!query.status || r.state === query.status) && r.name.toLowerCase().includes(keyword);
    }
    return (!query.group_id || r.group_id === query.group_id) &&
      (!query.status || r.status === query.status) && (!keyword || r[field.dataIndex]?.toLowerCase().includes(keyword));
  });
  const demo = <Select key="demo" aria-label="示范视角" style={{ width: 230 }} value={actor?.id}
    prefix={<SwapOutlined />} placeholder="请选择示范视角" onChange={switchTo}
    options={people.filter(p => !p.disabled).map(p => ({ value: p.id, label: '示例 · ' + name(p.role) + ' / ' + p.name }))} />;
  const tools = <Dropdown key="tools" menu={{ items: [
    { key: 'tree', label: '角色阶层', onClick: () => setPanel('tree') },
    { key: 'history', label: '操作记录', onClick: () => setPanel('history') },
    { key: 'restore', label: '还原示例数据', onClick: () => setResetting(true) },
  ] }}><Button>演示 <DownOutlined /></Button></Dropdown>;
  const create = () => {
    if (!actor) return;
    setChange({ type: 'add', row: isRole
      ? { id: 'role-' + Date.now(), name: '', parent: actor.role, rights: [] }
      : { id: '', name: '', role: '', online: false } });
  };
  return <ConfigProvider locale={zhCN}>
    {context}
    {!actor || !held.includes(isRole ? 'listRole' : 'listStaff') ? <Alert type="warning"
      message={actor ? '没有列表权限' : '账号已删除或禁用，登录已失效'} action={<Space>{demo}{tools}</Space>}/> :
      <ProTable<RecordRow, Query> key={who} rowKey="id" columns={[...(isRole ? roleFilters : staffFilters), ...cols]}
        dataSource={records} rowSelection={false} bordered
        onSubmit={q => setQuery(q)} onReset={() => { setField(searchBy[0]); setQuery({}); }}
        search={isRole ? roleSearch : staffSearch}
        scroll={{ x: 'max-content', y: isRole ? 'calc(100dvh - 370px)' : 'calc(100vh - 315px)' }}
        pagination={{ showQuickJumper: true, showSizeChanger: true }}
        options={{ reload: () => { setData(read()); } }}
        toolBarRender={() => [demo, tools, held.includes(isRole ? 'addRole' : 'addStaff') &&
          <Button key="add" type="primary" onClick={create} icon={isRole ? undefined : <PlusOutlined />}>
            {isRole ? '新增' : '新增员工'}
          </Button>]} />}
    <Modal title="还原示例数据" open={resetting} onCancel={() => setResetting(false)} okText="还原" onOk={() => {
      localStorage.removeItem(storageKey); setData(initial); switchTo('demo_chen'); setResetting(false);
    }}>角色、员工及操作记录将恢复为初始示例，仅影响此浏览器。</Modal>
    <Drawer width={460} open={!!panel && !!actor} onClose={() => setPanel(undefined)} title={panel === 'tree' ? '角色阶层' : '操作记录'} destroyOnClose>
      {panel === 'tree' ? <><Text type="secondary">仅能依所持权限管理自己支线内的下级。</Text><Divider />
        <Tree showLine selectable={false} defaultExpandAll treeData={tree('')} /></> :
        data.log.length ? <List dataSource={data.log} renderItem={entry => <List.Item>{entry}</List.Item>} /> : <Empty description="尚无操作记录" />}
    </Drawer>
    {actor && row && change && (change.type === 'delete' ?
      <Modal open title={blocked ? '无法删除角色' : '删除' + noun} onCancel={() => setChange(undefined)}
        onOk={() => save(change)} okText="确认删除" okButtonProps={{ danger: true }}
        footer={blocked ? <Button onClick={() => setChange(undefined)}>关闭</Button> : undefined}>
        <div style={{ margin: '22px 0' }}>
          <Title level={5}>{row.name}{'role' in row && '（' + row.id + '）'}</Title>
          {blocked ? <Alert type="warning" showIcon message={'此角色仍有 ' + blocked}
            description="请先将员工改绑其他角色，并为子角色更换父节点，再删除此角色。" /> :
            <Alert type="warning" showIcon message={'role' in row ? '此账号将立即登出，且无法再次登录。' : '此角色将从列表移除，无法再指派给员工或作为父节点。'}
              description="删除后保留原始资料及历史操作记录。" />}
        </div>
      </Modal> : change.type === 'grant' && 'parent' in row
        ? <AccessModal data={data} role={row} cancel={() => setChange(undefined)} save={save} />
        : <RecordModal data={data} actor={actor} change={change} cancel={() => setChange(undefined)} save={save} />)}
  </ConfigProvider>;
}
