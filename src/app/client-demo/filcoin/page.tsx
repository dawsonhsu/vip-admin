'use client';

import React, { useState } from 'react';
import FilcoinMall from './FilcoinMall';
import {
  CustomerServiceOutlined,
  CheckCircleFilled,
  GiftFilled,
} from '@ant-design/icons';

const TABS = ['Tasks', 'Mall'] as const;
type Tab = (typeof TABS)[number];

const TASKS = [
  { id: 't1', title: 'Daily Check-in', reward: 5, status: 'claim', desc: 'Day 3 / 7 streak' },
  { id: 't2', title: 'Deposit ₱100', reward: 20, status: 'done', desc: 'Completed today' },
  { id: 't3', title: 'Play 10 Slot Rounds', reward: 15, status: 'progress', desc: '6 / 10 today' },
  { id: 't4', title: 'Invite 1 Friend', reward: 100, status: 'progress', desc: '0 / 1 this week' },
  { id: 't5', title: 'Bind Bank Account', reward: 30, status: 'go', desc: 'One-time bonus' },
];

export default function FilcoinPage() {
  const [tab, setTab] = useState<Tab>('Tasks');
  const [balance, setBalance] = useState(1248);
  const [history, setHistory] = useState(false);

  return (
    <div style={{ background: '#0e1018', color: '#fff', minHeight: '100%' }}>
      {/* App bar */}
      <div
        style={{
          height: 44,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 14px',
        }}
      >
        <div style={{ display: 'flex', gap: 18 }}>
          {TABS.map((t) => {
            const active = tab === t;
            return (
              <div
                key={t}
                data-e2e-id={`filcoin-tab-${t.toLowerCase()}`}
                onClick={() => { setTab(t); setHistory(false); }}
                style={{
                  fontSize: 17,
                  fontWeight: 700,
                  color: active ? '#fff' : '#5a5a66',
                  position: 'relative',
                  cursor: 'pointer',
                  padding: '4px 0',
                }}
              >
                {t}
                {active && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: -2,
                      left: '50%',
                      transform: 'translateX(-50%)',
                      width: 6,
                      height: 6,
                      background: '#FFD700',
                      borderRadius: '50%',
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
        <CustomerServiceOutlined style={{ fontSize: 20, color: '#e8e8e8' }} />
      </div>

      {/* Balance card */}
      <div style={{ padding: '8px 14px 0' }}>
        <div
          style={{
            background: 'linear-gradient(135deg, #FFD700 0%, #FF9A2E 100%)',
            borderRadius: 12,
            padding: 16,
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <div style={{ fontSize: 12, color: 'rgba(0,0,0,0.6)', fontWeight: 600 }}>
            Filcoin Balance
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: '#1a1a1a',
              marginTop: 4,
              letterSpacing: 0.5,
            }}
          >
            {balance.toLocaleString('en-US')}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button
              onClick={() => { setTab('Tasks'); setHistory(false); }}
              style={{
                padding: '6px 14px',
                background: '#1a1a1a',
                border: 'none',
                color: '#FFD700',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Earn More
            </button>
            <button
              data-e2e-id="filcoin-history-btn"
              onClick={() => { setTab('Mall'); setHistory(true); }}
              style={{
                padding: '6px 14px',
                background: 'rgba(255,255,255,0.4)',
                border: 'none',
                color: '#1a1a1a',
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              History
            </button>
          </div>
          <div
            style={{
              position: 'absolute',
              right: -10,
              top: -10,
              fontSize: 90,
              color: 'rgba(0,0,0,0.08)',
            }}
          >
            <GiftFilled />
          </div>
        </div>
      </div>

      {tab === 'Tasks' && <TasksList />}
      <div style={{ display: tab === 'Mall' ? 'block' : 'none' }}><FilcoinMall balance={balance} onBalanceChange={setBalance} history={history} onHistoryChange={setHistory} /></div>
    </div>
  );
}

function TasksList() {
  return (
    <div style={{ padding: '14px 14px 0' }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: '#e8e8e8', marginBottom: 10 }}>
        Daily Tasks
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {TASKS.map((t) => (
          <div
            key={t.id}
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '12px 14px',
              background: '#1a1c23',
              border: '1px solid #2a2d36',
              borderRadius: 10,
            }}
          >
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#e8e8e8',
                  display: 'flex',
                  gap: 6,
                  alignItems: 'center',
                }}
              >
                {t.title}
                <span
                  style={{
                    fontSize: 10,
                    color: '#FFD700',
                    background: 'rgba(255,215,0,0.1)',
                    padding: '1px 6px',
                    borderRadius: 4,
                    fontWeight: 700,
                  }}
                >
                  +{t.reward}
                </span>
              </div>
              <div style={{ fontSize: 11, color: '#8a8a99', marginTop: 3 }}>{t.desc}</div>
            </div>
            <TaskButton status={t.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

function TaskButton({ status }: { status: string }) {
  if (status === 'done')
    return <CheckCircleFilled style={{ fontSize: 22, color: '#14E65A' }} />;
  const label = status === 'claim' ? 'Claim' : status === 'go' ? 'Go' : 'Continue';
  const isClaim = status === 'claim';
  return (
    <button
      style={{
        padding: '4px 14px',
        background: isClaim ? '#FFD700' : 'transparent',
        border: isClaim ? 'none' : '1px solid #FF3546',
        color: isClaim ? '#1a1a1a' : '#FF3546',
        borderRadius: 12,
        fontSize: 12,
        fontWeight: 700,
        cursor: 'pointer',
      }}
    >
      {label}
    </button>
  );
}
