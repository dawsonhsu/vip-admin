'use client';

import React, { useEffect, useState } from 'react';
import { Button, Card, DatePicker, Form, Image, Input, InputNumber, Modal, Select, Space, Table, Tabs, Tooltip, Typography, message } from 'antd';
import { ColumnHeightOutlined, DownloadOutlined, PlusOutlined, ReloadOutlined, SearchOutlined, SettingOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { Dayjs } from 'dayjs';
import { createMallOrders, createMallProducts, deliveryContentLabel, deliveryLabels, formatMallTime, MALL_TIME_FORMAT, productTypeLabels, type MallOrder, type MallProduct } from '@/data/mallData';
import ProductModal from './ProductModal';

const { Title, Text } = Typography;
type Filters = { sellStatus?: number; productType?: number; methods?: number[]; updatedBy?: string; name?: string; description?: string; updatedAt?: [Dayjs, Dayjs]; phone?: string; username?: string; orderId?: string; productId?: string; submittedAt?: [Dayjs, Dayjs]; tradedAt?: [Dayjs, Dayjs]; minCoins?: number; maxCoins?: number; deliveryStatus?: string };
const matches = (value: string, filter?: string) => !filter || filter.split(',').filter(Boolean).some(word => value.toLowerCase().includes(word.trim().toLowerCase()));
const within = (value: number, range?: [Dayjs, Dayjs]) => !range || (formatMallTime(value) >= range[0].format(MALL_TIME_FORMAT) && formatMallTime(value) <= range[1].format(MALL_TIME_FORMAT));
const plain = (value: string) => value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ');
const time = (value?: number) => value == null ? '—' : formatMallTime(value);
function exportCsv(filename: string, rows: unknown[][]) {
  const csv = rows.map(row => row.map(value => `"${String(value ?? '—').replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }));
  const link = document.createElement('a'); link.href = url; link.download = filename; link.click(); URL.revokeObjectURL(url);
}

export default function MallManagementPage() {
  const [products, setProducts] = useState<MallProduct[]>([]);
  const [orders, setOrders] = useState<MallOrder[]>([]);
  const [tab, setTab] = useState('products');
  const [editing, setEditing] = useState<MallProduct | null | undefined>(undefined);
  const [productForm] = Form.useForm<Filters>();
  const [orderForm] = Form.useForm<Filters>();
  const [productFilters, setProductFilters] = useState<Filters>({});
  const [orderFilters, setOrderFilters] = useState<Filters>({});
  const [compact, setCompact] = useState(true);
  useEffect(() => { document.title = '商城管理 - Filbet Admin'; const now = Date.now(); const rows = createMallProducts(now); setProducts(rows); setOrders(createMallOrders(rows, now)); }, []);
  const filteredProducts = products.filter(row => (!productFilters.sellStatus || row.sellStatus === productFilters.sellStatus)
    && (!productFilters.productType || row.productType === productFilters.productType)
    && (!productFilters.methods?.length || productFilters.methods.includes(row.deliverMethod))
    && matches(row.updatedBy, productFilters.updatedBy) && matches(`${row.name} ${row.nameTa}`, productFilters.name)
    && matches(`${plain(row.description)} ${plain(row.descriptionTa)}`, productFilters.description) && within(row.updatedAt, productFilters.updatedAt));
  const filteredOrders = orders.filter(row => matches(row.phone, orderFilters.phone) && matches(row.username, orderFilters.username)
    && matches(row.id, orderFilters.orderId) && matches(row.product.id, orderFilters.productId)
    && within(row.submittedAt, orderFilters.submittedAt) && within(row.tradedAt, orderFilters.tradedAt)
    && (orderFilters.minCoins == null || row.paid >= orderFilters.minCoins) && (orderFilters.maxCoins == null || row.paid <= orderFilters.maxCoins)
    && (!orderFilters.deliveryStatus || row.deliveryStatus === orderFilters.deliveryStatus));
  const viewOrders = (product: MallProduct) => { const filters = { productId: product.id }; orderForm.resetFields(); orderForm.setFieldsValue(filters); setOrderFilters(filters); setTab('orders'); };
  const productColumns: ColumnsType<MallProduct> = [
    { title: '序號', width: 65, fixed: 'left', render: (_, __, index) => index + 1 },
    { title: '商品ID', dataIndex: 'id', width: 130, render: value => <Text copyable>{value}</Text> },
    { title: '商品名稱', width: 200, render: (_, row) => <div>EN: {row.name}<br />Ta: {row.nameTa || '—'}</div> },
    { title: '商品描述', width: 240, render: (_, row) => <div>EN: {plain(row.description)}<br />Ta: {plain(row.descriptionTa) || '—'}</div> },
    { title: '商品圖片', width: 100, render: (_, row) => <Image.PreviewGroup>{row.images.map((src, index) => <Image key={src + index} src={src} alt={row.name} width={40} height={40} style={{ objectFit: 'contain' }} />)}</Image.PreviewGroup> },
    { title: '排序權重', dataIndex: 'sort', width: 110, sorter: (a, b) => a.sort - b.sort },
    { title: '商品類型', width: 100, render: (_, row) => productTypeLabels[row.productType] },
    { title: '商品狀態', width: 100, render: (_, row) => row.sellStatus === 1 ? '上架' : '下架' },
    { title: '商品庫存', dataIndex: 'stock', width: 100 },
    { title: '定價（商城代幣）', dataIndex: 'price', width: 150 },
    { title: '發貨方式', width: 180, render: (_, row) => deliveryLabels[row.deliverMethod] },
    { title: '發貨內容', width: 110, render: (_, row) => deliveryContentLabel(row) },
    { title: '參考面值', width: 110, render: (_, row) => row.fs?.referenceValue ?? '—' },
    { title: '兌換時段', width: 350, render: (_, row) => row.window ? `${time(row.window[0])} ～ ${time(row.window[1])}` : '—', sorter: (a, b) => (a.window?.[0] ?? 0) - (b.window?.[0] ?? 0) },
    { title: '每人每日限購', width: 150, render: (_, row) => row.dailyLimit ?? '—', sorter: (a, b) => (a.dailyLimit ?? 0) - (b.dailyLimit ?? 0) },
    { title: '更新人', dataIndex: 'updatedBy', width: 130 },
    { title: '更新時間', width: 180, render: (_, row) => time(row.updatedAt) },
    { title: '交易記錄', width: 100, fixed: 'right', render: (_, row) => <Button type="link" data-e2e-id={`mall-orders-${row.id}`} onClick={() => viewOrders(row)}>查看</Button> },
    { title: '操作', width: 80, fixed: 'right', render: (_, row) => <Button type="link" data-e2e-id={`mall-edit-${row.id}`} onClick={() => setEditing(row)}>編輯</Button> },
  ];
  const orderColumns: ColumnsType<MallOrder> = [
    { title: '序號', width: 65, fixed: 'left', render: (_, __, index) => index + 1 },
    { title: '商城代幣訂單ID', dataIndex: 'id', width: 220, render: value => <Text copyable>{value}</Text> },
    { title: '提交時間', width: 180, render: (_, row) => time(row.submittedAt) },
    { title: '會員帳號', dataIndex: 'username', width: 150 },
    { title: '會員手機', dataIndex: 'phone', width: 130 },
    { title: '會員UID', dataIndex: 'uid', width: 130 },
    { title: '購買商品', width: 230, render: (_, row) => <div>商品名稱：{row.product.name}<br />商品ID：{row.product.id}<br />商品類型：{productTypeLabels[row.product.productType]}</div> },
    { title: '商品單價', width: 110, render: (_, row) => row.product.price },
    { title: '購買數量', dataIndex: 'quantity', width: 100 },
    { title: '消費代幣', dataIndex: 'paid', width: 110 },
    { title: '充值金額', width: 110, render: (_, row) => row.rechargeAmount ?? '—' },
    { title: '收貨地址', width: 240, render: (_, row) => row.address ? <div>收貨地址：{row.address}<br />收件人姓名：{row.recipient}<br />收件人手機號：{row.recipientPhone}<br />收件人信箱：{row.email}</div> : '—' },
    { title: '發貨狀態', dataIndex: 'deliveryStatus', width: 130 },
    { title: '發貨時間', width: 180, render: (_, row) => time(row.deliveredAt) },
    { title: '成交時間', width: 180, render: (_, row) => time(row.tradedAt) },
    { title: '發貨資訊', width: 100, fixed: 'right', render: (_, row) => <Button type="link" data-e2e-id={`mall-delivery-${row.id}`} onClick={() => Modal.info({ title: '發貨資訊', content: row.deliveryNote, okText: '關閉' })}>查看</Button> },
  ];
  const exportProducts = () => exportCsv('商城商品.csv', [
    ['序號', '商品ID', 'EN 名稱', 'Ta 名稱', 'EN 描述', 'Ta 描述', '商品圖片', '排序權重', '商品類型', '商品狀態', '商品庫存', '定價（商城代幣）', '發貨方式', '發貨內容', '參考面值', '兌換時段', '每人每日限購', '更新人', '更新時間'],
    ...filteredProducts.map((row, index) => [index + 1, row.id, row.name, row.nameTa, plain(row.description), plain(row.descriptionTa), row.images.join(', '), row.sort, productTypeLabels[row.productType], row.sellStatus === 1 ? '上架' : '下架', row.stock, row.price, deliveryLabels[row.deliverMethod], deliveryContentLabel(row), row.fs?.referenceValue, row.window ? `${time(row.window[0])} ～ ${time(row.window[1])}` : '—', row.dailyLimit, row.updatedBy, time(row.updatedAt)]),
  ]);
  const exportOrders = () => exportCsv('商城訂單.csv', [
    ['序號', '商城代幣訂單ID', '提交時間', '會員帳號', '會員手機', '會員UID', '購買商品', '商品ID', '商品類型', '商品單價', '購買數量', '消費代幣', '充值金額', '收貨地址', '發貨狀態', '發貨時間', '成交時間', '發貨資訊'],
    ...filteredOrders.map((row, index) => [index + 1, row.id, time(row.submittedAt), row.username, row.phone, row.uid, row.product.name, row.product.id, productTypeLabels[row.product.productType], row.product.price, row.quantity, row.paid, row.rechargeAmount, row.address, row.deliveryStatus, time(row.deliveredAt), time(row.tradedAt), row.deliveryNote]),
  ]);
  const toolbar = (isProducts: boolean) => <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginBottom: 12 }}><Space>
    {isProducts && <Button data-e2e-id="mall-create-btn" type="primary" icon={<PlusOutlined />} onClick={() => setEditing(null)}>新增商品</Button>}
    <Button data-e2e-id={`mall-${isProducts ? 'products' : 'orders'}-export-btn`} icon={<DownloadOutlined />} onClick={isProducts ? exportProducts : exportOrders}>匯出</Button>
  </Space><Space>
    <Tooltip title="刷新"><Button data-e2e-id="mall-refresh-btn" aria-label="刷新" icon={<ReloadOutlined />} onClick={() => message.success('列表已刷新')} /></Tooltip>
    <Tooltip title="列高"><Button data-e2e-id="mall-density-btn" aria-label="列高" icon={<ColumnHeightOutlined />} onClick={() => setCompact(value => !value)} /></Tooltip>
    <Tooltip title="欄位設定"><Button data-e2e-id="mall-columns-btn" aria-label="欄位設定" icon={<SettingOutlined />} onClick={() => message.info('原型暫未提供欄位設定')} /></Tooltip>
  </Space></div>;
  const filters = (isProducts: boolean) => <Card size="small" style={{ marginBottom: 16 }}><Form form={isProducts ? productForm : orderForm} layout="inline" style={{ gap: 8, rowGap: 12, flexWrap: 'wrap' }} onFinish={isProducts ? setProductFilters : setOrderFilters}>
    {isProducts ? <>
      <Form.Item name="sellStatus" label="商品狀態"><Select data-e2e-id="mall-filter-status" allowClear placeholder="全部" style={{ width: 110 }} options={[{ value: 1, label: '上架' }, { value: 2, label: '下架' }]} /></Form.Item>
      <Form.Item name="productType" label="商品類型"><Select data-e2e-id="mall-filter-type" allowClear placeholder="全部" style={{ width: 120 }} options={[{ value: 1, label: '虛擬商品' }, { value: 2, label: '實物商品' }]} /></Form.Item>
      <Form.Item name="methods" label="發貨方式"><Select data-e2e-id="mall-filter-method" mode="multiple" allowClear placeholder="全部" style={{ minWidth: 180 }} options={([1, 2, 3, 4] as const).map(value => ({ value, label: deliveryLabels[value], disabled: value === 3 }))} /></Form.Item>
      {([['updatedBy', '更新人'], ['name', '商品名稱'], ['description', '商品描述']] as const).map(([name, label]) => <Form.Item key={name} name={name} label={label}><Input data-e2e-id={`mall-filter-${name}`} allowClear maxLength={5000} style={{ width: 170 }} placeholder="請輸入" /></Form.Item>)}
      <Form.Item name="updatedAt" label="更新時間"><DatePicker.RangePicker showTime format={MALL_TIME_FORMAT} /></Form.Item>
    </> : <>
      {([['phone', '會員手機'], ['username', '會員帳號'], ['orderId', '商城代幣訂單ID'], ['productId', '商品ID']] as const).map(([name, label]) => <Form.Item key={name} name={name} label={label}><Input data-e2e-id={`mall-filter-${name}`} maxLength={5000} allowClear style={{ width: 180 }} placeholder="請輸入" /></Form.Item>)}
      <Form.Item name="submittedAt" label="提交時間"><DatePicker.RangePicker showTime format={MALL_TIME_FORMAT} /></Form.Item>
      <Form.Item name="tradedAt" label="成交時間"><DatePicker.RangePicker showTime format={MALL_TIME_FORMAT} /></Form.Item>
      <Form.Item label="代幣消費"><Space><Form.Item noStyle name="minCoins"><InputNumber min={0} placeholder="最小代幣數" /></Form.Item>～<Form.Item noStyle name="maxCoins"><InputNumber min={0} placeholder="最大代幣數" /></Form.Item></Space></Form.Item>
      <Form.Item name="deliveryStatus" label="發貨狀態"><Select allowClear placeholder="全部" style={{ width: 150 }} options={['已自動發貨', '待人工發貨', '已人工發貨', '待領取', '已領取'].map(value => ({ value, label: value }))} /></Form.Item>
    </>}
    <Form.Item><Space><Button data-e2e-id={`mall-${isProducts ? 'products' : 'orders'}-query-btn`} htmlType="submit" type="primary" icon={<SearchOutlined />}>查詢</Button><Button icon={<ReloadOutlined />} onClick={() => { (isProducts ? productForm : orderForm).resetFields(); (isProducts ? setProductFilters : setOrderFilters)({}); }}>重置</Button></Space></Form.Item>
  </Form></Card>;
  return <div data-e2e-id="mall-management-page">
    <div style={{ marginBottom: 16 }}><Title level={4} style={{ margin: 0 }}>商城管理</Title><Text type="secondary">運營管理 / 商城管理</Text></div>
    <Tabs activeKey={tab} onChange={setTab} items={[
      { key: 'products', label: '商品管理', children: <>{filters(true)}<Card size="small">{toolbar(true)}<Table rowKey="id" columns={productColumns} dataSource={filteredProducts} size={compact ? 'small' : 'middle'} scroll={{ x: 2800 }} pagination={{ pageSize: 10, showSizeChanger: false }} onRow={row => ({ 'data-e2e-id': `mall-product-row-${row.id}` } as React.HTMLAttributes<HTMLTableRowElement>)} /></Card></> },
      { key: 'orders', label: '訂單', forceRender: true, children: <>{filters(false)}<Card size="small">{toolbar(false)}<Table rowKey="id" columns={orderColumns} dataSource={filteredOrders} size={compact ? 'small' : 'middle'} scroll={{ x: 2500 }} pagination={{ pageSize: 10, showSizeChanger: false }} onRow={row => ({ 'data-e2e-id': `mall-order-row-${row.id}` } as React.HTMLAttributes<HTMLTableRowElement>)} /></Card></> },
    ]} />
    {editing !== undefined && <ProductModal product={editing} onCancel={() => setEditing(undefined)} onSave={product => { setProducts(rows => editing ? rows.map(row => row.id === product.id ? product : row) : [product, ...rows]); setEditing(undefined); message.success('商品已儲存'); }} />}
  </div>;
}
