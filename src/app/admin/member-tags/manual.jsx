import React, { useState } from 'react';
import { Radio, Modal, Input, Alert, Button, Space, Tag } from 'antd';
import { unzipSync, strFromU8 } from 'fflate';
const children = (e, s) => [...e.getElementsByTagNameNS('*', s)];
export async function read(file) {
  if (!file || file.size > 2097152 || !file.name.toLowerCase().endsWith('.xlsx'))
    throw Error('請選擇2MB以內的xlsx檔案');
  let z,
    total = 0;
  try {
    z = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: (x) => {
        if ((total += x.originalSize) > 16000000) throw Error();
        return /\.xml$|\.rels$/.test(x.name);
      },
    });
  } catch {
    throw Error('檔案無法讀取，請檢查後重試');
  }
  function doc(path) {
    let data = z[path];
    if (!data) throw Error('檔案無法讀取，請檢查後重試');
    let s = strFromU8(data);
    if (s.includes('<!DOCTYPE')) throw Error('檔案無法讀取，請檢查後重試');
    return new DOMParser().parseFromString(s, 'application/xml');
  }
  const rid = children(doc('xl/workbook.xml'), 'sheet')[0]?.getAttribute('r:id');
  const target = children(doc('xl/_rels/workbook.xml.rels'), 'Relationship')
    .find((x) => x.getAttribute('Id') === rid)
    ?.getAttribute('Target');
  const sheet = doc(target?.startsWith('/') ? target.slice(1) : 'xl/' + target);
  const ss = z['xl/sharedStrings.xml']
    ? children(doc('xl/sharedStrings.xml'), 'si').map((i) => i.textContent)
    : [];
  let out = [],
    head = false;
  for (const row of children(sheet, 'row')) {
    let num = +row.getAttribute('r');
    let cs = children(row, 'c').filter((c) => c.textContent.trim() || children(c, 'f').length);
    if (!cs.length) continue;
    let c = cs[0],
      t = c.getAttribute('t');
    if (cs.length !== 1 || c.getAttribute('r') !== 'A' + num) throw Error('首行僅允許UID一列');
    let uid =
      (children(c, 'f').length
        ? ''
        : t === 's'
          ? ss[+c.textContent]
          : t === 'inlineStr' || t === 'str'
            ? c.textContent
            : ''
      )?.trim() || '';
    if (num === 1) head = uid === 'UID';
    else out.push({ uid, num });
  }
  if (!head) throw Error('首行僅允許UID一列');
  if (!out.length || out.length > 5000) throw Error('請匯入1～5000條資料');
  return out;
}
export function List({ tag, users, close, save }) {
  const [add, A] = useState(true),
    [mode, M] = useState(false),
    [input, I] = useState(''),
    [file, F] = useState(null),
    [r, R] = useState(),
    [err, E] = useState(''),
    [busy, B] = useState(false);
  function clear(reset = false) {
    R(null);
    E('');
    if (reset) {
      I('');
      F(null);
    }
  }
  async function check() {
    B(true);
    clear();
    try {
      const rows = mode ? await read(file) : [{ uid: input.trim(), num: 1 }];
      let seen = new Set(),
        changes = [],
        errors = [],
        dup = 0,
        same = 0;
      for (let { uid, num } of rows) {
        if (users[0].uid.startsWith('U')) {
          if (/^10[1-5]$/.test(uid)) uid = String(+uid + 9900);
          if (/^1[0-9]{4}$/.test(uid)) uid = 'U' + uid;
        }
        if (!/^U?[1-9]\d{0,19}$/.test(uid))
          errors.push(mode ? '第 ' + num + ' 行 · UID格式有誤，請使用文本格式' : '請輸入1～20位有效UID');
        else if (!users.some((x) => x.uid === uid)) errors.push('第 ' + num + ' 行 · 會員不存在或不可用');
        else if (seen.has(uid)) dup++;
        else {
          seen.add(uid);
          if (tag.list.includes(uid) === add) same++;
          else changes.push(uid);
        }
      }
      R({ errors, changes, dup, same });
    } catch (e) {
      E(e.message);
    } finally {
      B(false);
    }
  }
  return (
    <Modal
      rootClassName="tag-panel"
      width={620}
      title={'管理名單 · ' + tag.name}
      open
      onCancel={close}
      footer={
        <Space>
          <Button onClick={close}>取消</Button>
          <Button onClick={check} loading={busy}>
            檢查名單
          </Button>
          <Button
            type="primary"
            disabled={busy || !r?.changes.length || r.errors.length > 0}
            onClick={() =>
              save(
                add ? [...tag.list, ...r.changes] : tag.list.filter((x) => !r.changes.includes(x)),
                add ? r.changes.length : 0,
                add ? 0 : r.changes.length,
              )
            }
          >
            確定提交
          </Button>
        </Space>
      }
    >
      <p>目前名單 · {tag.list.length} 人</p>
      <div className="uids">
        {tag.list.map((x) => (
          <Tag key={x}>{x}</Tag>
        ))}
      </div>
      <div className="line">
        <Radio.Group
          disabled={busy}
          value={add}
          onChange={(e) => {
            A(e.target.value);
            clear(true);
          }}
          options={[
            { label: '加入', value: true },
            { label: '移除', value: false },
          ]}
        />
        <Radio.Group
          disabled={busy}
          value={mode}
          onChange={(e) => {
            M(e.target.value);
            clear(true);
          }}
          options={[
            { label: '輸入UID', value: false },
            { label: '匯入檔案', value: true },
          ]}
        />
      </div>
      {mode ? (
        <>
          <input
            key={String(add)}
            disabled={busy}
            type="file"
            accept=".xlsx"
            onChange={(e) => {
              F(e.target.files[0]);
              clear();
            }}
          />
          <p className="muted">僅支持 .xlsx，首列標題 UID，內容為文本格式。最多 5,000 行、2 MB。</p>
        </>
      ) : (
        <Input
          disabled={busy}
          placeholder="請輸入會員UID"
          value={input}
          status={r?.errors.length ? 'error' : ''}
          onChange={(e) => {
            I(e.target.value);
            clear();
          }}
        />
      )}
      <p className="muted">
        模擬 UID 範圍 {users[0].uid} ～ {users.at(-1).uid}{' '}
        {users[0].uid.startsWith('U') && '（可省略 U，範例 101～105 對應 U10001～U10005）'}
      </p>
      {err && <Alert type="error" message={err} />}
      {r && (
        <>
          <Alert
            type={r.errors.length ? 'error' : 'info'}
            message={
              '預計加入 ' +
              (add ? r.changes.length : 0) +
              '　預計移除 ' +
              (add ? 0 : r.changes.length) +
              '　重複 ' +
              r.dup +
              '　無需變更 ' +
              r.same +
              '　錯誤 ' +
              r.errors.length
            }
          />
          <div className="uids bad">
            {r.errors.map((v) => (
              <div key={v}>{v}</div>
            ))}
            {!r.errors.length && !r.changes.length ? '沒有需要變更的會員' : ''}
          </div>
        </>
      )}
    </Modal>
  );
}
