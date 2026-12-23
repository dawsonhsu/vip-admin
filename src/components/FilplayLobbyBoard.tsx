'use client';

import React, { useRef, useState } from 'react';
import { theme } from 'antd';
import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { featuredGameById, type FilplayHomeConfig } from '@/data/filplayHomeData';

const slotRects = [
  { x: 530, y: 111, w: 206, h: 318 },
  { x: 749, y: 122, w: 114, h: 146 },
  { x: 876, y: 122, w: 120, h: 146 },
  { x: 749, y: 273, w: 114, h: 146 },
  { x: 876, y: 273, w: 120, h: 146 },
  { x: 1003, y: 111, w: 221, h: 318 },
];

interface Props {
  config: FilplayHomeConfig;
  onEdit: (index: number) => void;
  onSwap: (source: number, target: number) => void;
}

export default function FilplayLobbyBoard({ config, onEdit, onSwap }: Props) {
  const { token } = theme.useToken();
  const draggedIndex = useRef<number | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);

  return (
    <div
      className="filplay-lobby-board"
      data-e2e-id="filplay-lobby-board"
      style={{
        position: 'relative', width: '100%', maxWidth: 1100, aspectRatio: '1280 / 640', margin: '0 auto',
        background: `url("${config.media.lobbyImage}") center / cover no-repeat`,
        borderRadius: token.borderRadiusLG,
        '--filplay-focus-color': token.colorPrimary,
      } as React.CSSProperties}
    >
      {slotRects.map((rect, index) => {
        const id = config.slots[index];
        const game = id ? featuredGameById.get(id) : undefined;
        const images = id ? config.homeImages[id] : undefined;
        const isBig = index === 0 || index === 5;
        const src = isBig ? images?.big : images?.small;
        const missing = game ? [!images?.big && '大圖', !images?.small && '小圖'].filter(Boolean).join('、') : '';
        return (
          <button
            key={index}
            type="button"
            draggable
            data-e2e-id={`filplay-slot-${index + 1}`}
            aria-label={`第 ${index + 1} 格・${isBig ? '大格' : '小格'}・${game?.name || '選擇遊戲'}${missing ? `・缺少${missing}` : ''}`}
            onClick={() => onEdit(index)}
            onDragStart={(event) => {
              draggedIndex.current = index;
              event.dataTransfer.effectAllowed = 'move';
              event.dataTransfer.setData('text/plain', String(index));
            }}
            onDragEnd={() => { draggedIndex.current = null; setDropTarget(null); }}
            onDragOver={(event) => {
              if (draggedIndex.current === null) return;
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              setDropTarget(index);
            }}
            onDragLeave={() => setDropTarget(null)}
            onDrop={(event) => {
              event.preventDefault();
              const source = draggedIndex.current;
              draggedIndex.current = null;
              setDropTarget(null);
              if (source !== null && source !== index) onSwap(source, index);
            }}
            className="filplay-lobby-slot"
            style={{
              position: 'absolute', left: `${rect.x / 1280 * 100}%`, top: `${rect.y / 640 * 100}%`,
              width: `${rect.w / 1280 * 100}%`, height: `${rect.h / 640 * 100}%`,
              padding: 0, cursor: 'pointer', fontFamily: 'inherit', fontSize: 'clamp(10px, 1vw, 14px)',
              borderRadius: token.borderRadius, color: token.colorText,
              border: `2px ${game ? 'solid' : 'dashed'} ${missing ? token.colorError : dropTarget === index ? token.colorPrimary : game ? 'transparent' : token.colorBorder}`,
              background: game && src ? 'transparent' : token.colorBgContainer,
              boxShadow: dropTarget === index ? `0 0 0 3px ${token.colorPrimary}` : undefined,
            }}
          >
            {src && <img src={src} alt={game?.name || ''} draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />}
            {!game && <span><PlusOutlined /><br />選擇遊戲</span>}
            {game && !src && <span>{game.name}</span>}
            <span style={{ position: 'absolute', left: 3, top: 3, padding: '1px 5px', borderRadius: token.borderRadiusSM, background: token.colorBgContainer, color: token.colorText, fontSize: 11, lineHeight: '18px', pointerEvents: 'none' }}>{index + 1}</span>
            <span className="filplay-slot-edit" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center', gap: 4, background: token.colorBgMask, color: token.colorWhite, borderRadius: token.borderRadius, pointerEvents: 'none' }}><EditOutlined />編輯</span>
            {missing && <span style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '3px 1px', background: token.colorErrorBg, color: token.colorErrorText, fontSize: 12, pointerEvents: 'none' }}>缺少{missing}</span>}
          </button>
        );
      })}
      {[3, 1, 5, 6, 7, 2].map((category, index) => (
        <img
          key={category}
          src={`/filplay-home/cat-${category}.webp`}
          alt=""
          aria-hidden="true"
          draggable={false}
          style={{ position: 'absolute', left: `${(524 + 118 * index) / 1280 * 100}%`, top: `${443 / 640 * 100}%`, width: `${108 / 1280 * 100}%`, height: `${90 / 640 * 100}%`, objectFit: 'contain', pointerEvents: 'none' }}
        />
      ))}
      <style jsx>{`
        .filplay-lobby-slot .filplay-slot-edit { display: flex; opacity: 0; transition: opacity 0.15s; }
        .filplay-lobby-slot:hover .filplay-slot-edit,
        .filplay-lobby-slot:focus-visible .filplay-slot-edit { opacity: 1; }
        .filplay-lobby-slot:focus-visible { outline: 3px solid var(--filplay-focus-color); outline-offset: 2px; }
      `}</style>
    </div>
  );
}
