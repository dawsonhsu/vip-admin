'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import dayjs from 'dayjs';
import { Alert, Button, Card, Checkbox, Divider, Drawer, Dropdown, Empty, Form, Input,
  List, Modal, Popover, Select, Space, Table, Tooltip, Tree, Typography, message } from 'antd';
import type { TableColumnsType, TreeDataNode } from 'antd';
import { ColumnHeightOutlined, HistoryOutlined, ReloadOutlined, SettingOutlined,
  ApartmentOutlined, SearchOutlined, SwapOutlined } from '@ant-design/icons';
import { allRights, allowed, ancestors, applyChange, below, childrenOf, denied, findRole,
  initial, occupied, relationship, rights, roleOf, staffOf } from '@/data/branchAdmin';
import type { Change, Directory, Person, Right, Role } from '@/data/branchAdmin';

const storageKey = 'vip-admin:branch-demo:v1';
const actorKey = 'vip-admin:branch-operator';
type Row = Role | Person;
const read = (): Directory => JSON.parse(localStorage.getItem(storageKey) || 'null') ?? initial;
const names = { edit: '編輯', grant: '配置角色權限', delete: '刪除' };
const { Title, Text } = Typography;
const timed = () => dayjs(Date.now() + (new Date().getTimezoneOffset() + 480) * 60000).format('YYYY-MM-DD HH:mm:ss');

export default function BranchAdmin({ view }: { view: 'roles' | 'staff' }) {
  const isRole = view === 'roles';
  const noun = isRole ? '角色' : '員工';
  const [data, setData] = useState(initial);
  const [who, setWho] = useState('demo_chen');
  const [change, setChange] = useState<Change>();
  const [panel, setPanel] = useState<'tree' | 'history'>();
  const [resetting, setResetting] = useState(false);
  const [form] = Form.useForm();
  const [filter, setFilter] = useState<{ name?: string; group?: string }>({});
  const [hidden, setHidden] = useState<string[]>([]);
  const [size, setSize] = useState<'small' | 'middle' | 'large'>('middle');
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
  const actor = people.find(p => p.id === who);
  const name = (id: string) => findRole(data, id)?.name || '—';
  const switchTo = (id: string) => {
    sessionStorage.setItem(actorKey, id);
    setWho(id);
    setChange(undefined);
    form.resetFields();
    setFilter({});
  };
  const save = () => {
    if (!change) return;
    try {
      const latest = read();
      setData(latest);
      const next = applyChange(latest, who, change, timed());
      localStorage.setItem(storageKey, JSON.stringify(next));
      setData(next);
      setChange(undefined);
      msg.success(change.type === 'delete' ? '已刪除' + noun : '已儲存');
    } catch (e) {
      msg.error(e instanceof Error ? e.message : '操作失敗，請重新整理');
    }
  };
  const tree = (id: string): TreeDataNode[] => childrenOf(data, id).map(r => ({
    key: r.id, title: <Space><strong>{r.name}</strong><Text type="secondary">{actor && relationship(data, actor, r)}</Text></Space>,
    children: [...tree(r.id), ...staffOf(data, r.id).map(p => ({ key: p.id, title: p.name + ' · ' + p.id }))],
  }));
  const row = change?.row;
  const removing = change?.type === 'delete';
  const blocked = removing && row && 'parent' in row ? occupied(data, row.id) : '';
  const options = (items: Role[]) => items.map(r => ({ label: r.name, value: r.id }));
  const actions = (item: Row) => {
    if (!actor) return null;
    const editBlock = denied(data, actor, item);
    const canRemove = !denied(data, actor, item, true);
    if (editBlock && !canRemove) return <Text type="secondary">{below(data, actor, roleOf(item)) ? '僅可查看' : '—'}</Text>;
    const open = (type: Change['type']) => setChange({ type, row: item });
    return <Space size={14}>
      {!editBlock && <Button type="link" style={{ padding: 0 }} onClick={() => open('edit')}>編輯</Button>}
      {!editBlock && isRole && <Button type="link" style={{ padding: 0 }} onClick={() => open('grant')}>權限</Button>}
      {canRemove && <Button danger type="link" style={{ padding: 0 }} onClick={() => open('delete')}>刪除</Button>}
    </Space>;
  };
  const columns: TableColumnsType<Row> = [
    { title: '序號', key: 'id', width: 68, align: 'center', render: (_, __, i) => i + 1 },
    ...(!isRole ? [{ title: '用戶名', key: 'username', dataIndex: 'id' }] : []),
    { title: isRole ? '角色名稱' : '歸屬人', key: 'name', dataIndex: 'name' },
    { title: isRole ? '父節點' : '角色名稱', key: 'group',
      render: (_, x) => name('parent' in x ? x.parent : x.role) },
    { title: '與我的關係', key: 'relation', render: (_, x) => {
      const relation = actor && relationship(data, actor, x);
      return <Tooltip title={ancestors(data, roleOf(x)).reverse().map(r => r.name).concat(name(roleOf(x))).join(' → ')}>
        <Text type={relation === '跨層下級' ? 'success' : undefined}>{relation}</Text></Tooltip>;
    } },
    { title: isRole ? '組下人數' : '登入狀態', key: 'count', align: 'center',
      render: (_, x) => 'online' in x ? (x.online ? '已登入' : '未登入') : staffOf(data, x.id).length },
    { title: '操作', key: 'actions', width: isRole ? 190 : 145, fixed: 'right', render: (_, x) => actions(x) },
  ];
  const optionalColumns = columns.filter(c => !['name', 'actions'].includes(String(c.key)));
  const rows: Row[] = isRole ? roles : people;
  const matches = rows.filter(r => (!filter.name || (r.name + ' ' + r.id).includes(filter.name.trim())) &&
    (!filter.group || ('role' in r ? r.role : r.parent) === filter.group));
  const activeRights = actor ? allowed(data, actor.role) : [];
  const held = (key: Right) => activeRights.includes(key);
  return <div>
    {context}
    <Title level={3} style={{ margin: '0 0 4px' }}>{noun}配置</Title>
    <Text type="secondary">系統 / {noun}配置</Text>
    <Card size="small" style={{ margin: '16px 0' }}>
      <Space wrap size={14}>
        <Text strong><SwapOutlined /> 示範視角</Text>
        <Select aria-label="示範視角" value={actor?.id} placeholder="請切換帳號" style={{ width: 216 }}
          options={people.map(p => ({ value: p.id, label: name(p.role) + ' · ' + p.name }))} onChange={switchTo} />
        <Text type="secondary">{actor ? (held(isRole ? 'role' : 'staff') ? '可編輯' : '不可編輯') + '　／　' +
          (held(isRole ? 'removeRole' : 'removeStaff') ? '可刪除' : '不可刪除') : '帳號已刪除，登入已失效'}</Text>
        <Link href={isRole ? '/admin/staff' : '/admin/roles'}>前往{isRole ? '員工' : '角色'}配置 →</Link>
        <Button type="link" onClick={() => setResetting(true)}>還原示範資料</Button>
      </Space>
    </Card>
    {actor && <>
    <Card style={{ marginBottom: 16 }}>
      <Form layout="inline" form={form} onFinish={setFilter} style={{ rowGap: 12 }}>
        <Form.Item name="name" label={isRole ? '角色名稱' : '員工'}><Input allowClear placeholder={isRole ? '請輸入角色名稱' : '用戶名或歸屬人'} /></Form.Item>
        <Form.Item name="group" label={isRole ? '父節點' : '角色名稱'}><Select allowClear placeholder="全部" options={options(roles)} style={{ width: 158 }}/></Form.Item>
        <Space><Button type="primary" icon={<SearchOutlined />} htmlType="submit">查詢</Button>
          <Button onClick={() => { form.resetFields(); setFilter({}); }}>重置</Button></Space>
      </Form>
    </Card>
    <Card>
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}>
        <Space><Button icon={<ApartmentOutlined />} onClick={() => setPanel('tree')}>角色階層</Button>
          <Button icon={<HistoryOutlined />} onClick={() => setPanel('history')}>操作紀錄</Button></Space>
        <Space>
          <Tooltip title="刷新"><Button aria-label="刷新" icon={<ReloadOutlined />} onClick={() => setData(read())}/></Tooltip>
          <Dropdown menu={{ selectedKeys: [size], items: (['large','middle','small'] as const).map((key, i) => ({
            key, label: ['寬鬆','標準','緊湊'][i], onClick: () => setSize(key) })) }}>
            <Tooltip title="列高"><Button aria-label="列高" icon={<ColumnHeightOutlined />}/></Tooltip>
          </Dropdown>
          <Popover trigger="click" title="欄位設定" content={<Space direction="vertical">{optionalColumns.map(c => {
            const id = String(c.key);
            return <Checkbox key={id} checked={!hidden.includes(id)} onChange={e => setHidden(e.target.checked ? hidden.filter(x => x !== id) : [...hidden, id])}>{String(c.title)}</Checkbox>;
          })}</Space>}><Tooltip title="欄位設定"><Button aria-label="欄位設定" icon={<SettingOutlined />}/></Tooltip></Popover>
        </Space>
      </div>
      <Table<Row> bordered rowKey="id" size={size} scroll={{ x: 840 }} columns={columns.filter(c => !hidden.includes(String(c.key)))}
        dataSource={matches} pagination={false} />
    </Card>
    </>}
    <Modal title="還原示範資料" open={resetting} onCancel={() => setResetting(false)} okText="還原" onOk={() => {
      localStorage.removeItem(storageKey); setData(initial); switchTo('demo_chen'); setResetting(false);
    }}>角色、員工及操作紀錄將恢復為初始範例，僅影響此瀏覽器。</Modal>
    <Drawer width={460} open={!!panel && !!actor} onClose={() => setPanel(undefined)} title={panel === 'tree' ? '角色階層' : '操作紀錄'} destroyOnClose>
      {panel === 'tree' ? <><Text type="secondary">僅能依所持權限管理自己支線內的下級。</Text><Divider />
        <Tree showLine selectable={false} defaultExpandAll treeData={tree('')} /></> :
        data.log.length ? <List dataSource={data.log} renderItem={entry => <List.Item>{entry}</List.Item>} /> : <Empty description="尚無操作紀錄" />}
    </Drawer>
    <Modal open={!!change && !!actor} destroyOnClose width={520}
      title={blocked ? '無法刪除角色' : change && names[change.type] + (change.type === 'grant' ? '' : noun)}
      onCancel={() => setChange(undefined)} onOk={save} okText={removing ? '確認刪除' : '儲存'} cancelText="取消"
      okButtonProps={{ danger: removing, disabled: !row?.name.trim() }}
      footer={blocked ? <Button onClick={() => setChange(undefined)}>關閉</Button> : undefined}>
      {actor && row && change && (removing ?
        <div style={{ margin: '22px 0' }}>
          <Title level={5}>{row.name}{'role' in row && '（' + row.id + '）'}</Title>
          {blocked ? <Alert type="warning" showIcon message={'此角色仍有 ' + blocked}
            description="請先將員工改綁其他角色，並為子角色更換父節點，再刪除此角色。" /> :
            <Alert type="warning" showIcon message={'role' in row ? '此帳號將立即登出，且無法再次登入。' : '此角色將從列表移除，無法再指派給員工或作為父節點。'}
              description="刪除後保留原始資料及歷史操作紀錄。" />}
        </div> :
        change.type === 'grant' && 'parent' in row ? <>
          <p>角色　<strong>{row.name}</strong>　　父節點　{name(row.parent)}</p>
          <Alert showIcon type="info" message="只能授予直屬上級持有的權限。編輯和刪除分開授權。" />
          {(['role','staff'] as const).map(key => <div key={key} style={{ margin: '20px 0' }}>
            <p><Text strong>{key === 'role' ? '角色配置' : '員工配置'}</Text></p>
            <Space size={26}>{allRights.filter(r => r.toLowerCase().includes(key)).map(r => {
              const enabled = allowed(data, row.parent).includes(r);
              return <Checkbox key={r} checked={enabled && row.rights.includes(r)} disabled={!enabled}
                onChange={e => setChange({ type: 'grant', row: { ...row, rights: allRights.filter(id =>
                  allowed(data, row.parent).includes(id) && (id === r ? e.target.checked : row.rights.includes(id))) } })}>
                {rights[r]}{r === 'role' ? '（60103）' : r === 'staff' ? '（60205）' : ''}</Checkbox>;
            })}</Space>
          </div>)}
        </> :
        <Form layout="vertical" style={{ marginTop: 20 }}>
          {'role' in row && <Form.Item label="用戶名"><Input value={row.id} disabled /></Form.Item>}
          <Form.Item required label={isRole ? '角色名稱' : '歸屬人'}>
            <Input value={row.name} onChange={e => setChange({ type: 'edit', row: { ...row, name: e.target.value } })}/>
          </Form.Item>
          <Form.Item required label={isRole ? '父節點' : '角色名稱'}>
            {'role' in row ? <Select aria-label="角色名稱" value={row.role} options={options(roles.filter(r => below(data, actor, r.id)))}
              onChange={role => setChange({ type: 'edit', row: { ...row, role } })} /> :
              <Select aria-label="父節點" value={row.parent} options={options(roles.filter(r =>
                (actor.role === r.id || below(data, actor, r.id)) && r.id !== row.id && !ancestors(data, r.id).some(a => a.id === row.id)))}
                onChange={parent => setChange({ type: 'edit', row: { ...row, parent } })} />}
          </Form.Item>
        </Form>)}
    </Modal>
  </div>;
}
