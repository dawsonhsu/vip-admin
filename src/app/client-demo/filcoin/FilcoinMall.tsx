'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircleFilled, ArrowLeftOutlined, CloseOutlined } from '@ant-design/icons';
import { createMallOrders, createMallProducts, formatMallTime, isMallProductVisible, mallCountdown, mallRedemptionError, mallWindowState, type MallProduct } from '@/data/mallData';
import styles from './mall.module.css';

type Redemption = { id: string; name: string; quantity: number; paid: number; time: number; freeSpin: boolean };
function countdown(product: MallProduct, now: number) {
  const state = mallWindowState(product, now);
  if (!product.window) return '';
  if (state === 'upcoming') return `Starts in ${mallCountdown(product.window[0], now)}`;
  if (state === 'active') return `Ends in ${mallCountdown(product.window[1], now)}`;
  return 'Redemption has ended';
}
export default function FilcoinMall({ balance, onBalanceChange, history, onHistoryChange }: {
  balance: number; onBalanceChange: (value: number) => void; history: boolean; onHistoryChange: (value: boolean) => void;
}) {
  const router = useRouter();
  const [products, setProducts] = useState<MallProduct[]>([]);
  const [now, setNow] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [records, setRecords] = useState<Redemption[]>([]);
  const [dailyCounts, setDailyCounts] = useState<Record<string, { day: string; quantity: number }>>({});
  const [success, setSuccess] = useState<Redemption | null>(null);
  const [toast, setToast] = useState<{ text: string; id: number } | null>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const redeemLock = useRef(false);
  useEffect(() => {
    const loadedAt = Date.now();
    const initial = createMallProducts(loadedAt);
    setProducts(initial); setNow(loadedAt);
    const initialOrders = createMallOrders(initial, loadedAt).filter(order => order.product.fs);
    setRecords(initialOrders.map(order => ({ id: order.id, name: order.product.name, quantity: order.quantity, paid: order.paid, time: order.tradedAt, freeSpin: true })));
    const today = formatMallTime(loadedAt).slice(0, 10);
    setDailyCounts(initialOrders.reduce<Record<string, { day: string; quantity: number }>>((counts, order) => {
      if (formatMallTime(order.tradedAt).slice(0, 10) === today) counts[order.product.id] = { day: today, quantity: (counts[order.product.id]?.quantity || 0) + order.quantity };
      return counts;
    }, {}));
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timeout = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timeout);
  }, [toast]);
  useEffect(() => { redeemLock.current = false; }, [records]);
  useEffect(() => {
    if (selectedId || history) viewRef.current?.scrollIntoView({ block: 'start' });
  }, [selectedId, history]);
  const notify = (text: string) => setToast({ text, id: Date.now() });
  const selected = products.find(product => product.id === selectedId);
  const openProduct = (product: MallProduct) => {
    setSelectedId(product.id); setQuantity(1);
  };
  const redeem = () => {
    if (!selected || redeemLock.current) return;
    const currentTime = Date.now();
    setNow(currentTime);
    const today = formatMallTime(currentTime).slice(0, 10);
    const count = dailyCounts[selected.id]?.day === today ? dailyCounts[selected.id].quantity : 0;
    const error = mallRedemptionError(selected, quantity, currentTime, balance, count);
    if (error) return notify(error);
    const paid = selected.price * quantity;
    redeemLock.current = true;
    const record: Redemption = { id: `MALL${currentTime}`, name: selected.name, quantity, paid, time: currentTime, freeSpin: selected.deliveryContent === 'freespin' };
    onBalanceChange(balance - paid);
    setProducts(rows => rows.map(product => product.id === selected.id ? { ...product, stock: product.stock - quantity } : product));
    setDailyCounts(counts => ({ ...counts, [selected.id]: { day: today, quantity: count + quantity } }));
    setRecords(rows => [record, ...rows]); setSuccess(record);
  };
  const state = selected ? mallWindowState(selected, now) : null;
  const blocked = state === 'upcoming' || state === 'ended';
  return <div ref={viewRef} className={styles.mall} data-e2e-id="filcoin-mall">
    {toast && <div key={toast.id} role="status" className={styles.toast} data-e2e-id="filcoin-toast">{toast.text}</div>}
    {history ? <>
      <div className={styles.heading}><button aria-label="Back to mall" onClick={() => { onHistoryChange(false); setSelectedId(null); }}><ArrowLeftOutlined /></button><h2>Redemption History</h2></div>
      <div className={styles.records} data-e2e-id="filcoin-redemption-history">{records.map(record => <article key={record.id} className={styles.record}>
        <div className={styles.row}><strong>{record.name}</strong><span className={styles.successText}>Success</span></div>
        <div className={styles.row}><span>Quantity: {record.quantity}</span><strong>{record.paid.toLocaleString('en-US')} Filcoin</strong></div>
        <time>{formatMallTime(record.time)}</time>
      </article>)}</div>
    </> : selected ? <section data-e2e-id="filcoin-product-detail">
      <div className={styles.heading}><button data-e2e-id="filcoin-detail-back" aria-label="Back to mall" onClick={() => setSelectedId(null)}><ArrowLeftOutlined /></button><h2>Product Details</h2></div>
      <div className={styles.detailImages} style={{ background: `linear-gradient(135deg, ${selected.color}, #1a1c23)` }}>{selected.images.map((src, index) => <img key={src + index} src={src} alt={selected.name} />)}{selected.fs && <span className={styles.spinBadge}>Free Spin</span>}</div>
      <h3>{selected.name}</h3><div className={styles.price}>{selected.price.toLocaleString('en-US')} Filcoin</div>
      <p className={styles.description}>{selected.description}</p>
      <div className={styles.row}><span>Stock: {selected.stock}</span>{selected.dailyLimit && <span>Daily limit: {selected.dailyLimit}</span>}</div>
      <div className={styles.quantity}><span>Quantity</span><div><button aria-label="Decrease quantity" data-e2e-id="filcoin-quantity-minus" disabled={quantity <= 1} onClick={() => setQuantity(value => value - 1)}>−</button><output data-e2e-id="filcoin-quantity">{quantity}</output><button aria-label="Increase quantity" data-e2e-id="filcoin-quantity-plus" disabled={quantity >= Math.max(1, selected.stock)} onClick={() => setQuantity(value => value + 1)}>+</button></div></div>
      {blocked && <div className={styles.stateLabel}>{state === 'upcoming' ? 'Coming Soon' : 'Ended'}</div>}
      {selected.window && <div className={styles.detailCountdown} data-e2e-id="filcoin-detail-countdown">{countdown(selected, now)}</div>}
      <button data-e2e-id="filcoin-redeem-btn" className={styles.primary} disabled={blocked} onClick={redeem}>Redeem</button>
    </section> : <>
      <div className={styles.heading}><h2>Filcoin Mall</h2><button data-e2e-id="filcoin-mall-history-btn" onClick={() => onHistoryChange(true)}>History</button></div>
      <div className={styles.grid}>{products.filter(product => isMallProductVisible(product, now)).sort((a, b) => b.sort - a.sort).map(product => {
        const productState = mallWindowState(product, now);
        return <article key={product.id} data-e2e-id={`filcoin-product-${product.id}`} data-state={productState} className={`${styles.card} ${productState === 'ended' ? styles.ended : ''}`}>
          <button className={styles.cardMain} onClick={() => openProduct(product)} aria-label={`View ${product.name}`}>
            <div className={styles.art} style={{ background: `linear-gradient(135deg, ${product.color}, #1a1c23)` }}>
              <img src={product.images[0]} alt={product.name} />
              {product.fs && <span className={styles.spinBadge}>Free Spin</span>}
              {(productState === 'upcoming' || productState === 'ended') && <span className={styles.stateBadge}>{productState === 'upcoming' ? 'Coming Soon' : 'Ended'}</span>}
            </div>
            <div className={styles.cardName}>{product.name}</div>
          </button>
          {product.window && <div className={styles.countdown} data-e2e-id={`filcoin-countdown-${product.id}`}>{countdown(product, now)}</div>}
          <div className={styles.cardFooter}><strong>{product.price.toLocaleString('en-US')}</strong><button data-e2e-id={`filcoin-card-redeem-${product.id}`} onClick={() => {
            if (productState === 'upcoming') notify('Redemption has not started yet');
            if (productState === 'ended') notify('Redemption has ended');
            openProduct(product);
          }}>Redeem</button></div>
        </article>;
      })}</div>
    </>}
    {success && <div className={styles.overlay} onClick={() => setSuccess(null)}><div className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="mall-success-title" data-e2e-id="filcoin-success-dialog" onClick={event => event.stopPropagation()}>
      <button autoFocus className={styles.close} aria-label="Close" onClick={() => setSuccess(null)}><CloseOutlined /></button>
      <CheckCircleFilled style={{ fontSize: 48, color: '#14E65A' }} /><h3 id="mall-success-title">Redemption Successful</h3>
      <p>{success.name} × {success.quantity}</p><p>{success.paid.toLocaleString('en-US')} Filcoin paid</p>
      {success.freeSpin && <button data-e2e-id="filcoin-use-now-btn" className={styles.primary} onClick={() => router.push('/client-demo/rewards')}>Use Now</button>}
      <button data-e2e-id="filcoin-success-close-btn" className={success.freeSpin ? styles.secondary : styles.primary} onClick={() => setSuccess(null)}>Close</button>
    </div></div>}
  </div>;
}
