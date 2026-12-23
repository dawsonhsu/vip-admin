'use client';

import React, { useEffect } from 'react';
import { Button, Col, DatePicker, Divider, Form, Input, InputNumber, Modal, Radio, Row, Select, Switch, Upload, message } from 'antd';
import type { Rule } from 'antd/es/form';
import type { UploadFile } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import dayjs, { type Dayjs } from 'dayjs';
import RichTextEditor from '@/components/RichTextEditor';
import { deliveryLabels, formatMallTime, mallProviderGames, mallProviders, MALL_TIME_FORMAT, type MallProduct, type MallFreeSpin } from '@/data/mallData';

type Values = Omit<MallProduct, 'window' | 'images' | 'fs'> & MallFreeSpin & { window?: [Dayjs, Dayjs]; images: UploadFile[] };
const required = (label: string): Rule[] => [{ required: true, message: label }];
const numberRules = (error: string, min: number, max = Infinity, integer = false, optional = false, exclusive = false): Rule[] => [{
  required: !optional,
  validator: (_, value) => (optional && (value == null || value === '')) || (typeof value === 'number' && Number.isFinite(value) && (exclusive ? value > min : value >= min) && value <= max && (!integer || Number.isInteger(value))) ? Promise.resolve() : Promise.reject(new Error(error)),
}];

export default function ProductModal({ product, onCancel, onSave }: { product: MallProduct | null; onCancel: () => void; onSave: (product: MallProduct) => void }) {
  const [form] = Form.useForm<Values>();
  const productType = Form.useWatch('productType', form);
  const method = Form.useWatch('deliverMethod', form);
  const content = Form.useWatch('deliveryContent', form);
  const grantType = Form.useWatch('grantType', form);
  const providerCodes: string[] = Form.useWatch('providerCodes', form) || [];
  const window = Form.useWatch('window', form);
  const automatic = productType === 1 && method === 1;
  const isFS = automatic && content === 'freespin';
  useEffect(() => {
    form.setFieldsValue(product ? {
      ...product, ...product.fs,
      window: product.window?.map(time => dayjs(formatMallTime(time))) as [Dayjs, Dayjs] | undefined,
      images: product.images.map((url, index) => ({ uid: String(index), name: `商品圖 ${index + 1}`, url, status: 'done' })),
    } : { productType: 1, displayOutsideWindow: false, images: [] });
  }, [form, product]);

  const save = async () => {
    let values: Values;
    try { values = await form.validateFields(); } catch { return; }
    const fs: MallFreeSpin | undefined = isFS ? {
      grantType: values.grantType, providerCodes: values.grantType === 'open' ? undefined : values.providerCodes,
      gameCodes: values.grantType === 'game' ? values.gameCodes : undefined,
      totalSpins: values.totalSpins, betAmount: values.betAmount, wagerMultiple: values.wagerMultiple,
      expireDays: values.expireDays, minWithdraw: values.minWithdraw ?? undefined, maxWithdraw: values.maxWithdraw, referenceValue: values.referenceValue,
    } : undefined;
    onSave({
      id: product?.id ?? `M${Date.now()}`, sellStatus: values.sellStatus, productType: values.productType, deliverMethod: values.deliverMethod,
      deliveryContent: automatic ? values.deliveryContent : undefined,
      rechargeValue: automatic && !isFS ? values.rechargeValue : undefined, fs,
      name: values.name.trim(), nameTa: values.nameTa || '', description: values.description, descriptionTa: values.descriptionTa || '',
      images: values.images.map(image => image.url!), sort: values.sort, stock: values.stock, price: values.price,
      window: values.window ? values.window.map(time => Date.parse(`${time.format('YYYY-MM-DDTHH:mm:ss')}+08:00`)) as [number, number] : undefined,
      displayOutsideWindow: !!values.window && !!values.displayOutsideWindow,
      dailyLimit: values.dailyLimit ?? undefined, color: product?.color ?? '#14B8A6', updatedBy: 'demo.admin', updatedAt: Date.now(),
    });
  };
  const num = (name: string, label: string, rules: Rule[], props: React.ComponentProps<typeof InputNumber> = {}) => (
    <Col span={12}><Form.Item name={name} label={label} rules={rules}><InputNumber data-e2e-id={`mall-form-${name}`} style={{ width: '100%' }} {...props} /></Form.Item></Col>
  );
  return <Modal title={product ? '編輯商品' : '新增商品'} open onCancel={onCancel} onOk={save} width={1000} okText="儲存" cancelText="取消"
    okButtonProps={{ 'data-e2e-id': 'mall-form-save-btn' }} styles={{ body: { maxHeight: '70vh', overflowY: 'auto', paddingRight: 8 } }}>
    <Form form={form} layout="vertical" data-e2e-id="mall-product-form">
      {product && <Form.Item label="商品ID"><Input value={product.id} disabled /></Form.Item>}
      <Row gutter={24}>
        <Col span={12}><Form.Item name="sellStatus" label="上架狀態" rules={required('請選擇上架狀態')}><Select data-e2e-id="mall-form-sell-status" options={[{ value: 1, label: '上架' }, { value: 2, label: '下架' }]} /></Form.Item></Col>
        <Col span={12}><Form.Item name="productType" label="商品類型" rules={required('請選擇商品類型')}><Select data-e2e-id="mall-form-product-type" options={[{ value: 1, label: '虛擬商品' }, { value: 2, label: '實物商品' }]} onChange={value => form.setFieldsValue({ deliverMethod: value === 2 ? 4 : undefined })} /></Form.Item></Col>
        <Col span={12}><Form.Item name="deliverMethod" label="商品發貨方式" rules={required('請選擇發貨方式')}><Select data-e2e-id="mall-form-deliver-method" options={([1, 2, 3, 4] as const).map(value => ({ value, label: deliveryLabels[value], disabled: productType === 2 ? value !== 4 : value > 2 }))} /></Form.Item></Col>
        {automatic && <Col span={12}><Form.Item name="deliveryContent" label="發貨內容" rules={required('請選擇發貨內容')}><Select data-e2e-id="mall-form-delivery-content" disabled={!!product} options={[{ value: 'recharge', label: '充值卡' }, { value: 'freespin', label: '免費旋轉' }]} /></Form.Item></Col>}
        {automatic && content === 'recharge' && <Col span={12}><Form.Item name="rechargeValue" label="商品面值" rules={required('請選擇商品面值')}><Select data-e2e-id="mall-form-recharge-value" disabled={!!product} options={[100, 200, 300, 500].map(value => ({ value, label: `₱${value} 充值卡` }))} /></Form.Item></Col>}
      </Row>
      {isFS && <><Divider orientation="left">免費旋轉設定</Divider><Row gutter={24}>
        <Col span={12}><Form.Item name="grantType" label="派發層級" rules={required('請選擇派發層級')}><Radio.Group data-e2e-id="mall-form-grant-type" onChange={() => form.setFieldsValue({ providerCodes: undefined, gameCodes: undefined })}>{['open', 'provider', 'game'].map(value => <Radio.Button key={value} value={value}>{value.toUpperCase()}</Radio.Button>)}</Radio.Group></Form.Item></Col>
        <Col span={12}><Form.Item name="providerCodes" label="廠商" rules={grantType === 'provider' || grantType === 'game' ? required('請選擇廠商') : []}><Select data-e2e-id="mall-form-providers" mode="multiple" disabled={grantType !== 'provider' && grantType !== 'game'} placeholder={grantType === 'open' ? 'OPEN 不需選擇廠商' : '選擇廠商'} options={mallProviders.map(provider => ({ value: provider.code, label: provider.name }))} onChange={() => form.setFieldValue('gameCodes', undefined)} /></Form.Item></Col>
        {grantType === 'game' && <Col span={24}><Form.Item name="gameCodes" label="遊戲" rules={required('請選擇遊戲')}><Select data-e2e-id="mall-form-games" mode="multiple" placeholder="選擇遊戲（可複選，玩家選一款）" disabled={!providerCodes.length} options={providerCodes.flatMap(code => (mallProviderGames[code] || []).map(game => ({ value: game.code, label: `${mallProviders.find(provider => provider.code === code)?.name} - ${game.name}` })))} /></Form.Item></Col>}
        {num('totalSpins', '次數', numberRules('請輸入次數', 1, 999999, true), { min: 1, max: 999999, placeholder: '次數' })}
        {num('betAmount', '單次投注額', numberRules('請輸入單次投注額', 0, Infinity, false, false, true), { min: 0, step: 0.1, placeholder: '例：0.20' })}
        {num('wagerMultiple', '流水倍數', numberRules('請輸入流水倍數', 0), { min: 0, addonAfter: '倍' })}
        {num('expireDays', '有效期（天）', numberRules('請輸入 1～365 之間的整數', 1, 365, true), { min: 1, max: 365 })}
        <Col span={12}><Form.Item name="minWithdraw" label="最低提款" dependencies={['maxWithdraw']} rules={[...numberRules('最低提款不可小於 0', 0, Infinity, false, true), ({ getFieldValue }) => ({ validator: (_, value) => value == null || getFieldValue('maxWithdraw') == null || value < getFieldValue('maxWithdraw') ? Promise.resolve() : Promise.reject(new Error('最低提款必須小於最高提款')) })]}><InputNumber data-e2e-id="mall-form-minWithdraw" min={0} placeholder="不限" style={{ width: '100%' }} /></Form.Item></Col>
        {num('maxWithdraw', '最高提款', numberRules('請輸入最高提款', 0, Infinity, false, false, true), { min: 0 })}
        {num('referenceValue', '參考面值', [...numberRules('請輸入參考面值', 0, Infinity, false, false, true), { validator: (_, value) => value == null || Math.abs(value * 100 - Math.round(value * 100)) < 1e-8 ? Promise.resolve() : Promise.reject(new Error('參考面值最多兩位小數')) }], { min: 0, step: 0.01 })}
      </Row></>}
      <Row gutter={24}>
        <Col span={12}><Form.Item name="name" label="EN 名稱文本" rules={[{ required: true, whitespace: true, message: '請輸入商品名稱' }]}><Input data-e2e-id="mall-form-name" maxLength={100} placeholder="100 字內" /></Form.Item></Col>
        <Col span={12}><Form.Item name="nameTa" label="Ta 名稱文本"><Input data-e2e-id="mall-form-name-ta" maxLength={100} placeholder="100 字內" /></Form.Item></Col>
        {(['description', 'descriptionTa'] as const).map((name, index) => <Col span={24} key={name}><Form.Item name={name} label={`${index ? 'Ta' : 'EN'} 描述介紹文本`} rules={[{ required: !index, validator: (_, value) => { const length = (value || '').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim().length; return (!index && !length) || length > 10000 ? Promise.reject(new Error(!length ? '請輸入商品描述' : '內容長度不能超過 10000 字')) : Promise.resolve(); } }]}><RichTextEditor data-e2e-id={`mall-form-${name}`} maxLength={10000} /></Form.Item></Col>)}
        <Col span={24}><Form.Item name="images" label="商品圖" valuePropName="fileList" getValueFromEvent={event => event.fileList} rules={required('請上傳商品圖')} tooltip="最多 5 張 WEBP；每張 1080 × 1080，不超過 1MB">
          <Upload data-e2e-id="mall-form-images" accept=".webp" listType="picture-card" maxCount={5}
            beforeUpload={async file => {
              if (!/\.webp$/i.test(file.name) || file.size > 1024 * 1024) { message.error('請上傳 1MB 以內的 WEBP 圖片'); return Upload.LIST_IGNORE; }
              const url = await new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(String(reader.result)); reader.onerror = reject; reader.readAsDataURL(file); });
              const size = await new Promise<{ width: number; height: number } | null>(resolve => { const img = new globalThis.Image(); img.onload = () => resolve({ width: img.width, height: img.height }); img.onerror = () => resolve(null); img.src = url; });
              if (size?.width !== 1080 || size.height !== 1080) { message.error('商品圖尺寸須為 1080 × 1080'); return Upload.LIST_IGNORE; }
              form.setFieldValue('images', [...(form.getFieldValue('images') || []), { uid: file.uid, name: file.name, status: 'done', url }].slice(-5));
              return Upload.LIST_IGNORE;
            }}><Button type="text" icon={<PlusOutlined />}>上傳</Button></Upload>
        </Form.Item></Col>
        {num('stock', '商品庫存', numberRules('請輸入庫存數量', 0, 999999999, true), { min: 0, max: 999999999 })}
        {num('price', '定價（商城代幣）', numberRules('請輸入商品價格', 0, 999999999999.99), { min: 0, max: 999999999999.99, precision: 2 })}
        {num('sort', '商品排序優先級', numberRules('請輸入排序優先級', 0, 9999, true), { min: 0, max: 9999 })}
        {num('dailyLimit', '每人每日限購', numberRules('請輸入 1～9999 之間的整數', 1, 9999, true, true), { min: 1, max: 9999, placeholder: '不限' })}
        <Col span={24}><Form.Item name="window" label="兌換時段" rules={[{ validator: (_, value) => !value || value[1].isAfter(value[0]) ? Promise.resolve() : Promise.reject(new Error('結束時間必須晚於開始時間')) }]}><DatePicker.RangePicker data-e2e-id="mall-form-window" showTime format={MALL_TIME_FORMAT} style={{ width: '100%' }} /></Form.Item></Col>
        {window && <Col span={12}><Form.Item name="displayOutsideWindow" label="非兌換時段顯示" valuePropName="checked"><Switch data-e2e-id="mall-form-display-outside" /></Form.Item></Col>}
      </Row>
    </Form>
  </Modal>;
}
