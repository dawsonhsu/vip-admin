'use client';

import React, { useMemo, useState } from 'react';
import { DatePicker, Empty, Modal, Table, theme } from 'antd';
import { CloseOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import dayjs, { type Dayjs } from 'dayjs';
import {
  CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { getOnlineCountDate, getOnlineCountHistory, type OnlineCountRecord } from '@/data/onlineCountData';

const { RangePicker } = DatePicker;
const formatCount = (count: number | null) => count?.toLocaleString('en-US') ?? '-';

type TrendRow = OnlineCountRecord & { change: number | null };

const columns: ColumnsType<TrendRow> = [
  { title: '記錄時間', dataIndex: 'time' },
  { title: '在線人數', dataIndex: 'count', align: 'right', render: formatCount },
  {
    title: '較上一筆變化',
    dataIndex: 'change',
    align: 'right',
    render: (value: number | null) => value === null ? '-' : value > 0 ? `+${value}` : value,
  },
];

function TrendContent({ slot }: { slot: number }) {
  const { token } = theme.useToken();
  const today = dayjs(getOnlineCountDate(slot));
  const [range, setRange] = useState<[Dayjs, Dayjs]>([today, today]);
  const start = range[0].format('YYYY-MM-DD');
  const end = range[1].format('YYYY-MM-DD');
  const { series, rows } = useMemo(() => {
    // 先取前一天的 23:50 計算首筆差值，再排除查詢範圍外的記錄。
    const previousDay = dayjs(start).subtract(1, 'day').format('YYYY-MM-DD');
    const history = getOnlineCountHistory(previousDay, end, slot);
    const series = history.map((record, index) => {
      const previous = history[index - 1]?.count;
      const change = record.count == null || previous == null ? null : record.count - previous;
      return { ...record, change };
    }).filter(record => record.time >= start);
    return { series, rows: [...series].reverse() };
  }, [start, end, slot]);

  const axis = {
    tick: { fill: token.colorTextSecondary, fontSize: 12 },
    axisLine: { stroke: token.colorBorder },
    tickLine: { stroke: token.colorBorder },
  };

  return (
    <>
      <RangePicker
        data-e2e-id="online-count-trend-range"
        value={range}
        allowClear={false}
        maxDate={today}
        disabledDate={(date, { from }) => !!from && (
          date.isBefore(from.subtract(30, 'day'), 'day') || date.isAfter(from.add(30, 'day'), 'day')
        )}
        onChange={(dates) => {
          if (dates?.[0] && dates[1]) setRange([dates[0], dates[1]]);
        }}
      />
      <div style={{ height: 260, margin: '16px 0', display: 'grid', placeItems: 'center' }}>
        {series.length === 0 ? (
          <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暫無資料" />
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series} margin={{ top: 12, right: 24, left: 4, bottom: 4 }}>
              <CartesianGrid stroke={token.colorBorderSecondary} strokeDasharray="3 3" />
              <XAxis
                {...axis}
                dataKey="time"
                tickFormatter={(time: string) => time.slice(start === end ? 11 : 5, 16)}
                minTickGap={24}
              />
              <YAxis {...axis} tickFormatter={formatCount} />
              <Tooltip
                isAnimationActive={false}
                filterNull={false}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const record: OnlineCountRecord = payload[0].payload;
                  return (
                    <div style={{
                      backgroundColor: token.colorBgElevated, border: `1px solid ${token.colorBorder}`,
                      color: token.colorText, borderRadius: token.borderRadius, padding: '8px 12px',
                    }}>
                      <div>{record.time}</div>
                      <div>在線人數：{formatCount(record.count)}</div>
                    </div>
                  );
                }}
              />
              <Line
                dataKey="count"
                stroke={token.colorPrimary}
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 5 }}
                connectNulls={false}
                isAnimationActive={false}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
      <Table<TrendRow>
        key={`${start}-${end}`}
        data-e2e-id="online-count-trend-table"
        rowKey="time"
        columns={columns}
        dataSource={rows}
        locale={{ emptyText: '暫無資料' }}
        size="small"
        pagination={{
          pageSize: 10,
          showSizeChanger: false,
          itemRender: (page, type, element) => React.isValidElement(element)
            ? React.cloneElement(element as React.ReactElement<{ 'data-e2e-id'?: string }>, { 'data-e2e-id': `online-count-trend-page-${type}-${page}` })
            : element,
        }}
      />
    </>
  );
}

interface OnlineCountTrendModalProps {
  open: boolean;
  onClose: () => void;
  slot: number;
}

export default function OnlineCountTrendModal({ open, onClose, slot }: OnlineCountTrendModalProps) {
  return (
    <Modal
      data-e2e-id="online-count-trend-modal"
      title="在線人數趨勢"
      open={open}
      onCancel={onClose}
      closeIcon={<CloseOutlined data-e2e-id="online-count-trend-close-icon" />}
      width={960}
      footer={null}
      destroyOnHidden
      style={{ top: 24 }}
    >
      <TrendContent slot={slot} />
    </Modal>
  );
}
