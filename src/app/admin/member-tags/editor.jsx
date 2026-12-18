import React, { useState } from 'react';
import {
  Input,
  Select,
  Button,
  Drawer,
  Segmented,
  Space,
  Alert,
  Table,
  Modal,
  Tag,
  Tooltip,
  Empty,
} from 'antd';
import {
  DeleteOutlined,
  PlusOutlined,
  EyeOutlined,
  ApartmentOutlined,
  MinusCircleOutlined,
} from '@ant-design/icons';
import {
  types,
  cats,
  group,
  leaf,
  walk,
  label,
  ops,
  names,
  choices,
  fields,
  period,
  error,
  hit,
  matches,
  cutoff,
} from './model';
export const opts = (a) => a.map((x) => ({ label: x, value: x }));
export const show = (v) => (Array.isArray(v) ? v.join('、') || '無' : (v ?? '-'));
export const logic = [
  { label: '全部滿足 AND', value: 1 },
  { label: '任一滿足 OR', value: 0 },
];
export function validName(s) {
  return /^[\p{Script=Han}a-zA-Z0-9_()（） -]{1,30}$/u.test(s.trim());
}
function Rule({ x, change, onRemove, check }) {
  let m = x.m,
    multi = m >= 16 || ['屬於', '不屬於'].includes(x.op),
    err = check && error(x);
  let input = (k, p) => (
    <Input
      style={{ width: x.op === '介於' ? 96 : 154 }}
      placeholder={p}
      status={err ? 'error' : ''}
      value={x[k]}
      onChange={(e) => change({ ...x, [k]: e.target.value })}
      onBlur={(e) => {
        if (/^0[0-9]{1,8}$/.test(e.target.value)) change({ ...x, [k]: String(Number(e.target.value)) });
      }}
    />
  );
  return (
    <div className="rule">
      <div className="fields">
        <Select
          aria-label="指標"
          status={check && !m ? 'error' : ''}
          style={{ width: 190 }}
          placeholder="請選擇指標"
          value={m}
          showSearch
          optionFilterProp="label"
          onChange={(v) => change(leaf(v))}
          options={names.slice(1).map((n, i) => ({ value: i + 1, label: n }))}
        />
        {m && (
          <>
            {period(m) && (
              <Select
                aria-label="統計週期"
                style={{ width: 102 }}
                options={[7, 15, 30].map((n) => ({
                  label: '近' + n + '天',
                  value: n,
                }))}
                value={x.n}
                onChange={(n) => change({ ...x, n })}
              />
            )}
            <Select
              aria-label="運算符"
              style={{ width: 121 }}
              value={x.op}
              onChange={(v) => change(leaf(m, v, undefined, x.n))}
              options={opts(ops(m))}
            />
            {choices[m] ? (
              <Select
                aria-label="條件值"
                style={{ minWidth: 155, maxWidth: 310 }}
                mode={multi ? 'multiple' : undefined}
                status={err ? 'error' : ''}
                options={opts(choices[m])}
                placeholder="請選擇條件值"
                value={x.v}
                onChange={(v) => change({ ...x, v })}
              />
            ) : x.op === '介於' ? (
              <>
                {input('v', '最小值')}～{input('hi', '最大值')}
              </>
            ) : (
              input('v', '請輸入數值')
            )}
          </>
        )}
        <Button
          type="text"
          aria-label="移除條件"
          title="移除條件"
          icon={<DeleteOutlined />}
          onClick={onRemove}
        />
      </div>
      {err && <div className="bad">{err}</div>}
    </div>
  );
}
function Group({ g, title, change, depth = 1, check, limit }) {
  const update = (i, x) => change({ ...g, items: g.items.map((v, j) => (i === j ? x : v)) });
  const remove = (i) => {
    let items = g.items.filter((_, j) => i !== j);
    change(items.length ? { ...g, items } : null);
  };
  return (
    <div className={'group depth' + depth}>
      <div className="row">
        <b>{title}</b>
        <Segmented value={+g.and} options={logic} onChange={(v) => change({ ...g, and: !!v })} />
        {title !== '符合條件' && (
          <Button type="text" onClick={() => change(null)} icon={<MinusCircleOutlined />}>
            移除
          </Button>
        )}
      </div>
      {g.items.map((x, i) =>
        x.items ? (
          <Group
            key={i}
            g={x}
            title="條件組"
            change={(v) => (v ? update(i, v) : remove(i))}
            depth={2}
            check={check}
            limit={limit}
          />
        ) : (
          <Rule key={i} x={x} check={check} change={(v) => update(i, v)} onRemove={() => remove(i)} />
        ),
      )}
      <Space wrap>
        {[0, 1].map((n) => (
          <Tooltip key={n} title={limit ? '最多新增10個條件' : n && depth === 2 ? '最多支持2層條件' : ''}>
            <Button
              type="link"
              icon={n ? <ApartmentOutlined /> : <PlusOutlined />}
              disabled={limit || (!!n && depth === 2)}
              onClick={() => change({ ...g, items: [...g.items, n ? group() : leaf()] })}
            >
              {n ? '新增條件組' : '新增條件'}
            </Button>
          </Tooltip>
        ))}
      </Space>
    </div>
  );
}
const view = (t) => ({
  name: t.name,
  cat: t.cat,
  desc: t.desc,
  type: t.type,
  include: t.include,
  exclude: t.exclude,
});
export function Editor({ original: o, copy, users, tags, clock, close, commit, confirm }) {
  const base = o ? view(o.draft || o) : { type: 0, include: group() };
  const [form, S] = useState(copy ? { ...base, name: '' } : base),
    [check, C] = useState(0),
    [result, P] = useState(null),
    [sample, V] = useState(false),
    [dirty, D] = useState(false),
    [notice, N] = useState('');
  const current = copy ? null : o,
    on = current?.state === 0,
    manual = form.type === 1;
  const set = (x) => {
    S({ ...form, ...x });
    P(null);
    D(true);
    N('');
  };
  const nm = form.name?.trim(),
    ne = !nm
      ? '請輸入標籤名稱'
      : !validName(nm)
        ? '標籤名稱格式有誤，限1～30個字符'
        : tags.some(
              (t) =>
                t.id !== current?.id &&
                [t.name, t.draft?.name].some((n) => n?.toLowerCase() === nm.toLowerCase()),
            )
          ? '標籤名稱已存在'
          : '';
  const all = fields(form),
    limit = all.length >= 10;
  const bad = !manual && (!all.length || all.some((x) => error(x)));
  function act(action) {
    C(action === 1 ? 1 : 2);
    if (ne || !form.cat || (action !== 1 && bad)) {
      N(ne || (!form.cat ? '請選擇分類' : '請檢查規則中的條件'));
      return;
    }
    const data = { ...form, name: nm };
    if (action === 1) return commit(current, data, true);
    if (action === 2) {
      let eligible = users.filter((u) => matches(form.include, u)),
        matched = eligible.filter((u) => !matches(form.exclude, u)),
        old = users.filter((u) => on && hit(o, u));
      if (window.innerWidth <= 1150)
        setTimeout(
          () => document.querySelector('.preview')?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
          80,
        );
      N('');
      P({
        eligible,
        matched,
        old,
        add: matched.filter((u) => !old.includes(u)).length,
        del: old.filter((u) => !matched.includes(u)).length,
      });
      return;
    }
    if (!manual && !result) return N('請先預覽目前規則');
    if (manual && !current?.list.some((id) => users.some((u) => u.uid === id)) && !on)
      return N('請先新增會員');
    confirm(on ? '新版本生效前，原版本繼續使用。確定提交？' : '確定啟用該標籤？', () =>
      commit(current, data, false),
    );
  }
  const cancel = () => (dirty ? confirm('放棄本次修改？', close) : close());
  return (
    <Drawer
      rootClassName="tag-panel"
      open
      width="min(1160px,100vw)"
      maskClosable={false}
      onClose={cancel}
      title={
        <Space>
          {current ? '編輯標籤' : copy ? '複製標籤' : '新增標籤'}
          {current?.draft && <Tag>草稿</Tag>}
        </Space>
      }
      footer={
        <div className="footer">
          <span className="bad">{notice}</span>
          <Space wrap>
            <Button onClick={cancel}>取消</Button>
            <Button onClick={() => act(1)}>儲存草稿</Button>
            {!manual && (
              <Button icon={<EyeOutlined />} onClick={() => act(2)}>
                預覽
              </Button>
            )}
            {(!manual || current) && (
              <Button type="primary" onClick={() => act(3)}>
                {on ? '儲存並生效' : '啟用'}
              </Button>
            )}
          </Space>
        </div>
      }
    >
      <div className="editor">
        <div>
          <section>
            <h3>基本資料</h3>
            <div className="formgrid">
              <label>
                標籤名稱
                <Input
                  placeholder="請輸入標籤名稱"
                  status={check && ne ? 'error' : ''}
                  value={form.name}
                  onChange={(e) => set({ name: e.target.value })}
                />
                {!!check && ne && <small className="bad">{ne}</small>}
              </label>
              <label>
                分類
                <Select
                  style={{ width: '100%' }}
                  placeholder="請選擇分類"
                  value={form.cat}
                  options={opts(cats)}
                  onChange={(cat) => set({ cat })}
                  status={check && !form.cat ? 'error' : ''}
                />
                {!!check && !form.cat && <small className="bad">請選擇分類</small>}
              </label>
              <label>
                標籤類型
                <Select
                  style={{ width: '100%' }}
                  disabled={!!current}
                  value={form.type}
                  options={types.slice(0, 2).map((label, value) => ({ label, value }))}
                  onChange={(type) => {
                    let f = () =>
                      set({
                        type,
                        include: type ? null : group(),
                        exclude: null,
                      });
                    all.some((x) => x.m) ? confirm('切換類型將清空已填條件，是否繼續？', f) : f();
                  }}
                />
              </label>
            </div>
            <Input.TextArea
              placeholder="請輸入標籤說明"
              value={form.desc}
              rows={2}
              showCount
              maxLength={200}
              onChange={(e) => set({ desc: e.target.value })}
            />
          </section>
          {manual ? (
            <Alert
              showIcon
              type="info"
              message="儲存草稿後，在標籤列表點擊「管理名單」即可輸入 UID 或匯入 Excel 檔案。"
            />
          ) : (
            <section>
              <div className="row">
                <h3>標籤條件</h3>
                <span className="muted">{all.length} / 10 個條件</span>
              </div>
              <Group
                g={form.include}
                title="符合條件"
                change={(include) => set({ include: include || group() })}
                check={check === 2}
                limit={limit}
              />
              {form.exclude ? (
                <Group
                  g={form.exclude}
                  title="排除條件"
                  change={(exclude) => set({ exclude })}
                  check={check === 2}
                  limit={limit}
                />
              ) : (
                <Button
                  disabled={limit}
                  type="dashed"
                  block
                  onClick={() => set({ exclude: group(undefined, false) })}
                >
                  ＋ 新增排除條件
                </Button>
              )}
              {check === 2 && walk(form.include).every((x) => !x.m) && (
                <p className="bad">請至少設定一個完整的符合條件</p>
              )}
            </section>
          )}
        </div>
        {!manual && (
          <aside className="preview">
            <h3>名單預覽</h3>
            {!result ? (
              <>
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="設定條件後點擊預覽" />
                <Button block type="primary" ghost onClick={() => act(2)}>
                  預覽人數
                </Button>
              </>
            ) : (
              <>
                <div className="big">
                  {result.matched.length}
                  <small> 人</small>
                </div>
                <b>最終符合</b>
                {Object.entries({
                  可見會員: users.length,
                  符合條件: result.eligible.length,
                  排除人數: result.eligible.length - result.matched.length,
                  覆蓋率: users.length
                    ? ((100 * result.matched.length) / users.length).toFixed(2) + '%'
                    : '-',
                  ...(on
                    ? {
                        目前人數: result.old.length,
                        預計新增: '+' + result.add,
                        預計移除: result.del ? '−' + result.del : 0,
                      }
                    : {}),
                }).map(([k, v]) => (
                  <div key={k} className="stat">
                    <span>{k}</span>
                    <b>{v}</b>
                  </div>
                ))}
                <Button block onClick={() => V(true)}>
                  查看樣本
                </Button>
                {!result.matched.length && <p>暫無符合條件的會員</p>}
              </>
            )}
            <h4>資料截至 · GMT+8</h4>
            {all
              .filter((x) => x.m)
              .map((x, i) => (
                <p className="muted" key={i}>
                  {label(x)}
                  <br />
                  {cutoff(x.m, clock)}
                </p>
              ))}
          </aside>
        )}
      </div>
      <Modal
        open={sample}
        title="會員樣本 · 最多 20 人"
        width={830}
        onCancel={() => V(false)}
        footer={<Button onClick={() => V(false)}>關閉</Button>}
      >
        {result && (
          <Table
            rowKey="uid"
            size="small"
            scroll={{ x: 'max-content' }}
            pagination={false}
            dataSource={result.matched.slice(0, 20)}
            columns={[
              { title: 'UID', dataIndex: 'uid' },
              ...all.map((x, i) => ({
                key: i,
                title: label(x),
                render: (_, u) => show(u.val(x.m, x.n)),
              })),
            ]}
          />
        )}
      </Modal>
    </Drawer>
  );
}
