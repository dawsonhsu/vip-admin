'use client';
import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Typography, Card, Popover, Checkbox, Form } from 'antd';
import { ColumnHeightOutlined } from '@ant-design/icons';
import { KEY, init } from './model';
import './tags.css';
import {
  Button,
  Space,
  Select,
  Modal,
  Drawer,
  Table,
  Input,
  Dropdown,
  Tag,
  Alert,
  Segmented,
  Tooltip,
  Badge,
  message,
  Switch,
  Divider,
  Timeline,
} from 'antd';
import {
  PlusOutlined,
  ReloadOutlined,
  DownOutlined,
  ExperimentOutlined,
  HistoryOutlined,
  CheckCircleFilled,
  CalendarOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { Editor, validName, opts } from './editor';
import { List } from './manual';
import { seed, dataset, hit, cats, stamp, states, types, label, describe, fields, cutoff } from './model';
const Btn = ({ children, ...props }) => (
  <Button type="link" size="small" {...props}>
    {children}
  </Button>
);
const zero = { type: -1, state: -1, cat: '全部', search: '' };
const kinds = (a) => ['全部', ...a].map((label, i) => ({ label, value: i - 1 }));
const member = '會員列表',
  manage = '標籤管理';
const summary = (t) =>
  t.type === 1
    ? t.list.length + ' 位指定會員'
    : describe(t.include) + (t.exclude ? '，排除 ' + describe(t.exclude) : '');
const format = (t) =>
  t.type === 1
    ? '手動維護'
    : fields(t).some((x) => x.m >= 14)
      ? '每日統計'
      : fields(t).some((x) => [7, 11, 12, 13].includes(x.m))
        ? '每 15 分鐘'
        : '隨資料更新';
export default function TagsPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready ? <TagManager /> : null;
}
function TagManager() {
  const router = useRouter();
  const [density, setDensity] = useState('small'),
    [hidden, setHidden] = useState([]);
  const [db, D] = useState(init),
    [overlay, O] = useState({}),
    [filter, F] = useState(zero),
    [q, Q] = useState(zero),
    [loading, L] = useState(0),
    [fail, H] = useState(false),
    [role, R] = useState(0),
    [uid, U] = useState('U10001'),
    [event, E] = useState(7),
    [modal, ctx] = Modal.useModal(),
    [toast, msg] = message.useMessage(),
    [pg, P] = useState(1),
    [version, refresh] = useState(0);
  const users = useMemo(() => dataset(db), [db, version]),
    clock = db.day * 86400 + (db.tick || 0),
    now = stamp(clock),
    tags = db.tags;
  const rows = tags
    .map((t) => ({
      ...t,
      count: t.state === 0 ? users.filter((u) => hit(t, u)).length : null,
    }))
    .sort((a, b) => b.at.localeCompare(a.at) || b.id - a.id);
  const live = rows.filter((t) => !t.state);
  const chosen = rows.find((t) => t.id === overlay.id);
  const ok = role === 0,
    view = role !== 2;
  const close = () => O({}),
    open = (kind, t) => O({ kind, id: t?.id }),
    confirm = (title, fn) =>
      modal.confirm({
        title,
        okText: '確定',
        cancelText: '取消',
        onOk: () => {
          fn();
        },
      });
  useEffect(() => {
    try {
      if (!db.small) localStorage.setItem(KEY, JSON.stringify(db));
    } catch {
      toast.warning('瀏覽器未儲存，本次操作只在目前頁面有效');
    }
  }, [db]);
  useEffect(() => {
    function sync(e) {
      if (e.key === KEY && e.newValue) {
        D(JSON.parse(e.newValue));
        close();
        toast.warning('內容已更新，請重新載入後再操作');
      }
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function save(t, action, info, more = {}) {
    let at = stamp(clock + 1),
      before = tags.find((x) => x.id === t.id);
    const log = {
      action,
      at,
      info,
      ver: t.ver,
      before: before ? summary(before) : '-',
      after: summary(t),
      by: 'Admin',
    };
    const value = {
      ...t,
      at,
      by: 'Admin',
      logs: [log, ...(before?.logs || [])],
    };
    delete value.count;
    D({
      ...db,
      ...more,
      tick: (db.tick || 0) + 1,
      tags: [value, ...tags.filter((x) => x.id !== t.id)],
    });
    close();
    P(1);
  }
  function commit(old, data, draft) {
    if (
      db.small &&
      old?.type === 1 &&
      !draft &&
      old.state &&
      !old.list.some((x) => users.some((u) => u.uid === x))
    )
      return toast.warning('請先新增會員');
    let t = old || {
      id: Math.max(...tags.map((x) => x.id)) + 1,
      ver: 0,
      state: 1,
      list: [],
    };
    let next = { ...t, ...data, draft: null, failed: false };
    if (draft) {
      save(
        t.ver ? { ...t, draft: data } : next,
        overlay.kind === 'copy' ? '複製' : '儲存草稿',
        data.name + ' · ' + (data.type === 1 ? '手動標籤' : summary(next)),
      );
      toast.success('草稿已儲存');
      F(zero);
      Q(zero);
      return;
    }
    close();
    L(t.id);
    toast.info('已提交，計算完成後生效');
    setTimeout(() => {
      L(0);
      F(zero);
      Q(zero);
      try {
        const latest = localStorage.getItem(KEY);
        if (!db.small && latest && latest !== JSON.stringify(db)) {
          D(JSON.parse(latest));
          toast.error('內容已更新，請重新載入後再操作');
          return;
        }
      } catch {}
      if (fail) {
        H(false);
        save({ ...(t.ver ? t : next), draft: data, failed: true }, '發佈失敗', '保留原版本');
        toast.error(!t.state ? '新版本未生效，目前仍使用原版本' : '更新失敗');
        return;
      }
      save(
        { ...next, state: 0, ver: t.ver + 1 },
        '發佈成功',
        next.name + ' · ' + users.filter((u) => hit(next, u)).length + ' 人',
      );
      toast.success('標籤已啟用');
    }, 1200);
  }
  function go(p, id) {
    close();
    if (p === member) {
      if (db.small)
        open(
          'sample',
          tags.find((t) => t.id === id),
        );
      else router.push('/admin/members?tagId=' + id);
    }
  }
  function act(k, t) {
    if (k === 'stop')
      return confirm('停用後，該標籤將從會員篩選和會員資料中移除。確定停用？', () => {
        save({ ...t, state: 2, failed: false }, '停用', t.name);
        toast.success('標籤已停用');
      });
    if (k === 'enable' && t.type === 1) {
      if (!t.list.some((x) => users.some((u) => u.uid === x))) return toast.warning('請先新增會員');
      return confirm('確定啟用該標籤？', () =>
        commit(t, t.draft || { name: t.name, cat: t.cat, type: t.type }, false),
      );
    }
    if (k === 'members') return go(member, t.id);
    open(['enable', 'preview'].includes(k) ? 'edit' : k, t);
  }
  const list = rows.filter(
    (t) =>
      (q.type < 0 || q.type === t.type) &&
      (q.state < 0 || q.state === t.state) &&
      (q.cat === '全部' || q.cat === t.cat) &&
      t.name.toLowerCase().includes(q.search.trim().toLowerCase()),
  );
  function menu(t) {
    let a = [['detail', '查看']];
    if (ok && t.type !== 2)
      a.push(
        ['edit', '編輯'],
        ['copy', '複製'],
        ...(t.type === 1 ? [['list', '管理名單']] : [['preview', '預覽']]),
        [t.state ? 'enable' : 'stop', t.state ? '啟用' : '停用'],
        ['logs', '操作紀錄'],
      );
    if (view && !t.state) a.push(['members', '查看會員']);
    return a.map(([key, label]) => ({
      key,
      label,
      icon: key === 'logs' ? <HistoryOutlined /> : null,
      danger: key === 'stop',
    }));
  }
  const columns = [
    {
      title: '標籤名稱',
      fixed: 'left',
      width: 212,
      render: (_, t) => (
        <Button
          type="link"
          size="small"
          style={{ padding: 0, maxWidth: 210, overflow: 'hidden' }}
          title={t.name}
          onClick={() => open('detail', t)}
        >
          {t.name}
        </Button>
      ),
    },
    {
      title: '標籤類型',
      width: 105,
      render: (_, t) => types[t.type],
    },
    { title: '分類', dataIndex: 'cat', width: 120 },
    {
      title: '狀態',
      width: 100,
      render: (_, t) => (
        <Typography.Text type={t.state === 0 ? 'success' : 'secondary'}>{states[t.state]}</Typography.Text>
      ),
    },
    {
      title: '版本',
      width: 130,
      render: (_, t) => (t.ver ? 'V' + t.ver : '未發佈') + (t.draft ? ' · 有草稿' : ''),
    },
    {
      title: '符合人數',
      align: 'right',
      width: 100,
      render: (_, t) =>
        t.state ? '-' : view ? <Btn onClick={() => act('members', t)}>{t.count}</Btn> : t.count,
    },
    {
      title: '更新狀態',
      width: 130,
      render: (_, t) => (
        <div className="meta">
          {loading === t.id ? (
            '計算中'
          ) : t.failed ? (
            <span className="bad">更新失敗</span>
          ) : t.state ? (
            t.state === 1 ? (
              '未計算'
            ) : (
              '-'
            )
          ) : (
            <>
              <CheckCircleFilled style={{ color: '#22af83' }} /> 已更新
            </>
          )}
          <small>{format(t)}</small>
        </div>
      ),
    },
    {
      title: '資料截至 · GMT+8',
      width: 176,
      render: (_, t) => (t.state ? '-' : cutoff(fields(t).some((x) => x.m >= 14) ? 14 : 1, clock)),
    },
    { title: '最後修改人', width: 110, dataIndex: 'by' },
    { title: '最後修改時間', width: 180, dataIndex: 'at' },
    {
      title: '操作',
      width: 224,
      fixed: 'right',
      render: (_, t) => (
        <Space size={0}>
          <Btn onClick={() => act('detail', t)}>查看</Btn>
          {ok && t.type !== 2 && (
            <Btn disabled={!!loading} onClick={() => act(t.type === 1 ? 'list' : 'edit', t)}>
              {t.type === 1 ? '管理名單' : '編輯'}
            </Btn>
          )}
          {menu(t).length > 1 && (
            <Dropdown
              disabled={!!loading}
              trigger={['click']}
              menu={{
                items: menu(t).slice(1),
                onClick: ({ key }) => act(key, t),
              }}
            >
              <Btn>
                更多 <DownOutlined style={{ fontSize: 10 }} />
              </Btn>
            </Dropdown>
          )}
        </Space>
      ),
    },
  ];
  function demo(kind) {
    let next = { ...db, tick: (db.tick || 0) + 1 };
    if (kind === 'reset') {
      D(seed(db.small));
      H(false);
      R(0);
      U(db.small ? '101' : 'U10001');
      F(zero);
      Q(zero);
      P(1);
      go(manage);
      toast.success('已恢復示例資料');
      return;
    }
    if (kind === 'day') next.day++;
    else next.events = [...db.events, { uid, day: db.day, type: event }];
    let us = dataset(next),
      diff = live
        .map((t) => {
          let prev = users.filter((u) => hit(t, u)).map((u) => u.uid),
            curr = us.filter((u) => hit(t, u)).map((u) => u.uid);
          return [
            t.name,
            curr.filter((x) => !prev.includes(x)).length,
            prev.filter((x) => !curr.includes(x)).length,
          ];
        })
        .filter((x) => x[1] + x[2]);
    D(next);
    modal.info({
      title:
        kind === 'day'
          ? '已推進一個自然日'
          : '已模擬' + (event === 7 ? '登入' : '成功存款') + ' · UID ' + uid,
      content: diff.length
        ? diff.map(([name, a, b]) => (
            <p key={name}>
              {name}　+{a} / −{b}
            </p>
          ))
        : '本次資料變化沒有改變標籤名單。',
    });
  }
  const busy = !!loading;
  const query = () => {
    if (filter.search.trim() && !validName(filter.search))
      return toast.error('請輸入有效的標籤名稱，最多30個字符');
    Q(filter);
    P(1);
  };
  const visible = columns.filter((c) => !hidden.includes(c.title));
  return (
    <>
      {ctx}
      {msg}
      <div data-e2e-id="member-tags-page" style={{ marginBottom: 16 }}>
        <Typography.Title level={4} style={{ margin: 0 }}>
          標籤管理
        </Typography.Title>
        <Typography.Text type="secondary">會員管理 / 標籤管理</Typography.Text>
      </div>
      {db.small && (
        <Alert
          style={{ marginBottom: 16 }}
          showIcon
          message="5 人驗收模式 · 獨立範例。編輯「已認證的活躍會員」並點擊預覽，登入門檻由 3 天改為 5 天時，人數由 3 人變為 2 人。"
        />
      )}
      {fail && (
        <Alert type="warning" style={{ marginBottom: 16 }} message="下一次發佈會模擬失敗，原版本將保留。" />
      )}
      <Card size="small" style={{ marginBottom: 16 }}>
        <Form layout="inline" style={{ rowGap: 12 }} onFinish={query}>
          <Form.Item label="標籤名稱">
            <Input
              allowClear
              placeholder="請輸入標籤名稱"
              style={{ width: 190 }}
              value={filter.search}
              onChange={(e) => F({ ...filter, search: e.target.value })}
            />
          </Form.Item>
          {[
            ['type', '標籤類型', kinds(types)],
            ['state', '狀態', kinds(states)],
            ['cat', '分類', opts(['全部', ...cats])],
          ].map(([k, title, options]) => (
            <Form.Item key={k} label={title}>
              <Select
                style={{ width: 130 }}
                value={filter[k]}
                options={options}
                onChange={(v) => F({ ...filter, [k]: v })}
              />
            </Form.Item>
          ))}
          <Space>
            <Button htmlType="submit" type="primary">
              查詢
            </Button>
            <Button
              onClick={() => {
                F(zero);
                Q(zero);
                P(1);
              }}
            >
              重置
            </Button>
          </Space>
        </Form>
      </Card>
      <Card size="small" className="tag-list">
        <div
          style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginBottom: 12, flexWrap: 'wrap' }}
        >
          <Space wrap>
            <Button disabled={busy} icon={<ExperimentOutlined />} onClick={() => open('demo')}>
              模擬資料
            </Button>
            {ok && (
              <Button
                data-e2e-id="member-tags-add"
                type="primary"
                disabled={busy}
                icon={<PlusOutlined />}
                onClick={() => open('edit')}
              >
                新增標籤
              </Button>
            )}
          </Space>
          <Space>
            <Tooltip title="刷新">
              <Button
                aria-label="刷新"
                icon={<ReloadOutlined />}
                onClick={() => {
                  refresh((v) => v + 1);
                  toast.success('列表已刷新');
                }}
              />
            </Tooltip>
            <Dropdown
              menu={{
                items: ['緊湊', '中等', '寬鬆'].map((label, i) => ({
                  label,
                  key: ['small', 'middle', 'large'][i],
                })),
                selectable: true,
                selectedKeys: [density],
                onClick: ({ key }) => setDensity(key),
              }}
              trigger={['click']}
            >
              <Tooltip title="列高">
                <Button aria-label="列高" icon={<ColumnHeightOutlined />} />
              </Tooltip>
            </Dropdown>
            <Popover
              trigger="click"
              title="欄位設定"
              content={
                <Space direction="vertical">
                  {columns.slice(1, -1).map((c) => (
                    <Checkbox
                      key={c.title}
                      checked={!hidden.includes(c.title)}
                      onChange={(e) =>
                        setHidden(
                          e.target.checked ? hidden.filter((x) => x !== c.title) : [...hidden, c.title],
                        )
                      }
                    >
                      {c.title}
                    </Checkbox>
                  ))}
                </Space>
              }
            >
              <Tooltip title="欄位設定">
                <Button aria-label="欄位設定" icon={<SettingOutlined />} />
              </Tooltip>
            </Popover>
          </Space>
        </div>
        <Table
          rowKey="id"
          size={density}
          locale={{ emptyText: '暫無符合條件的標籤' }}
          dataSource={list}
          columns={visible.map((c) => ({ ...c, key: c.title }))}
          scroll={{ x: visible.reduce((s, c) => s + c.width, 0) }}
          pagination={{
            current: pg,
            pageSize: 10,
            onChange: P,
            showSizeChanger: false,
            showTotal: (n) => '共 ' + n + ' 筆',
          }}
        />
      </Card>
      {chosen && overlay.kind === 'sample' && (
        <Modal open title={chosen.name + ' · 驗收名單'} onCancel={close} footer={null}>
          <Table
            pagination={false}
            rowKey="uid"
            dataSource={users.filter((u) => hit(chosen, u))}
            columns={[
              { title: 'UID', dataIndex: 'uid' },
              { title: 'VIP', render: (_, u) => u.val(3) },
              { title: '已認證', render: (_, u) => u.val(4) },
              { title: '近 7 天登入天數', render: (_, u) => u.val(7) },
            ]}
          />
        </Modal>
      )}
      {['edit', 'copy'].includes(overlay.kind) && (
        <Editor
          {...{ users, tags, clock, close, commit, confirm }}
          original={chosen}
          copy={overlay.kind === 'copy'}
        />
      )}
      {overlay.kind === 'list' && (
        <List
          tag={chosen}
          users={users}
          close={close}
          save={(list, a, b) => {
            let s = '已加入' + a + '人，已移除' + b + '人';
            save(
              {
                ...chosen,
                list,
              },
              '名單變更',
              s,
            );
            toast.success(s);
          }}
        />
      )}
      {chosen && ['logs', 'detail'].includes(overlay.kind) && (
        <Modal
          rootClassName="tag-panel"
          open
          width={680}
          onCancel={close}
          footer={null}
          title={overlay.kind === 'logs' ? '操作紀錄' : chosen.name}
        >
          {overlay.kind === 'logs' ? (
            <>
              <h3>{chosen.name}</h3>
              {chosen.logs.length ? (
                <Timeline
                  items={chosen.logs.map((l) => ({
                    children: (
                      <>
                        <b>
                          {l.action} · V{l.ver}
                        </b>
                        <p>
                          {l.by}　{l.at}
                        </p>
                        {l.info}
                        <p className="muted">
                          變更前　{l.before}
                          <br />
                          變更後　{l.after}
                        </p>
                      </>
                    ),
                  }))}
                />
              ) : (
                <p>暫無操作紀錄</p>
              )}
            </>
          ) : (
            <>
              <Space>
                <Tag color="blue">{types[chosen.type]}</Tag>
                <Tag>{chosen.cat}</Tag>
                <Badge status={chosen.state ? 'default' : 'success'} text={states[chosen.state]} />
              </Space>
              <h2>
                {chosen.count ?? '-'} <small>人符合</small>
              </h2>
              <p>{chosen.desc}</p>
              <p className="muted">
                最後修改　{chosen.by} · {chosen.at}
              </p>
              <Divider />
              <h3>{chosen.ver ? '版本 V' + chosen.ver : '草稿'}</h3>
              <p className="box">
                {summary(
                  db.small && chosen.type === 1
                    ? { ...chosen, list: chosen.list.filter((x) => +x <= 105) }
                    : chosen,
                )}
              </p>
              {chosen.draft && (
                <>
                  <h4>草稿 · {chosen.draft.name}</h4>
                  <p>{chosen.type === 1 ? chosen.draft.desc : summary(chosen.draft)}</p>
                </>
              )}
              {chosen.failed && (
                <Alert type="error" message={chosen.state ? '更新失敗' : '新版本未生效，目前仍使用原版本'} />
              )}
              <h3>更新方式 · {format(chosen)}</h3>
              {fields(chosen)
                .filter((x) => x.m)
                .map((x, i) => (
                  <div key={i} className="stat">
                    <span>{label(x)}</span>
                    {cutoff(x.m, clock)}
                  </div>
                ))}
              <Space wrap>
                {menu(chosen)
                  .slice(1)
                  .map((a) => (
                    <Button
                      key={a.key}
                      disabled={busy}
                      icon={a.key === 'logs' ? <HistoryOutlined /> : null}
                      danger={a.danger}
                      onClick={() => act(a.key, chosen)}
                    >
                      {a.label}
                    </Button>
                  ))}
              </Space>
            </>
          )}
        </Modal>
      )}
      {overlay.kind === 'demo' && (
        <Drawer rootClassName="tag-panel" open title="模擬資料" width={470} onClose={close}>
          <Alert
            type="info"
            message="僅在本機瀏覽器儲存。所有會員和操作均為模擬資料，不會連接正式後臺。"
            showIcon
          />
          <h3>驗收場景</h3>
          <Segmented
            block
            options={[
              { label: '會員列表', value: 0 },
              { label: '5 人驗收 · PRD 6.2', value: 1 },
            ]}
            value={+db.small}
            onChange={(v) => {
              D(v ? seed(true) : init());
              U(v ? '101' : 'U10001');
              F(zero);
              Q(zero);
              P(1);
              go(manage);
            }}
          />
          <p className="muted">
            5 人模式獨立使用 UID 101～105，離開模式即重置。可將首個示例標籤的登入門檻從 3 天改為 5
            天，預覽人數將由 3 人變為 2 人。修改過示例後可恢復初始資料。
          </p>
          <h3>查看權限</h3>
          <Segmented
            block
            options={['管理員', '只讀帳號', '僅看數量'].map((label, value) => ({
              label,
              value,
            }))}
            value={role}
            onChange={(v) => {
              R(v);
              go(manage);
            }}
          />
          <Divider />
          <h3>模擬更新</h3>
          <p>{now} GMT+8</p>
          <Space wrap>
            <Select
              style={{ width: 122 }}
              showSearch
              value={uid}
              onChange={U}
              options={users.map((u) => ({
                value: u.uid,
                label: 'UID ' + u.uid,
              }))}
            />
            <Select
              style={{ width: 120 }}
              value={event}
              options={[
                { label: '登入', value: 7 },
                { label: '成功存款', value: 8 },
              ]}
              onChange={E}
            />
            <Button type="primary" onClick={() => demo('event')}>
              觸發事件
            </Button>
          </Space>
          <p className="muted">事件會立即結算。推進日期可檢查滾動週期移出及自動移除結果。</p>
          <Button block icon={<CalendarOutlined />} onClick={() => demo('day')}>
            推進一天
          </Button>
          <div className="stat">
            <span>模擬下一次發佈失敗</span>
            <Switch checked={fail} onChange={H} />
          </div>
          <Button
            danger
            icon={<ReloadOutlined />}
            onClick={() => confirm('恢復初始資料並清除本機原型中的修改？', () => demo('reset'))}
          >
            恢復初始資料
          </Button>
        </Drawer>
      )}
    </>
  );
}
