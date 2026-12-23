'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Cascader, Col, Form, Modal, Row, Space, Typography, Upload, message, theme } from 'antd';
import { CloseOutlined, DeleteOutlined, UploadOutlined } from '@ant-design/icons';
import {
  cloneFilplayHomeConfig,
  featuredGameById,
  featuredGames,
  type FilplayHomeConfig,
  type HomeGameImages,
} from '@/data/filplayHomeData';

const { Text } = Typography;
type ImageSize = keyof HomeGameImages;
const imageFields = [
  { key: 'big' as const, label: '首頁大圖', height: 1056, usage: '用於第 1、6 格' },
  { key: 'small' as const, label: '首頁小圖', height: 896, usage: '用於第 2～5 格' },
];

interface GameCascaderOption {
  value: string;
  label: string;
  children?: GameCascaderOption[];
  disabled?: boolean;
}

interface Props {
  slotIndex: number;
  config: FilplayHomeConfig;
  onCancel: () => void;
  onConfirm: (gameId: string, images: HomeGameImages) => void;
  onRemove: () => void;
}

function readImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onabort = () => reject(new Error('read'));
    reader.onload = () => {
      const url = reader.result as string;
      const image = new Image();
      image.onerror = () => reject(new Error('decode'));
      image.onload = () => resolve(url);
      image.src = url;
    };
    reader.readAsDataURL(file);
  });
}

export default function FilplayFeaturedGameModal({ slotIndex, config, onCancel, onConfirm, onRemove }: Props) {
  const { token } = theme.useToken();
  const [messageApi, messageContext] = message.useMessage();
  const [gameId, setGameId] = useState<string | undefined>(config.slots[slotIndex] || undefined);
  const [homeImages, setHomeImages] = useState(() => cloneFilplayHomeConfig(config).homeImages);
  const [errors, setErrors] = useState<{ game?: string; big?: string; small?: string }>({});
  const [uploading, setUploading] = useState<ImageSize | null>(null);
  const uploadLock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);
  const game = gameId ? featuredGameById.get(gameId) : undefined;
  const images = gameId ? homeImages[gameId] || {} : {};
  const gameOptions = useMemo<GameCascaderOption[]>(() => (
    Array.from(new Set(featuredGames.map((item) => item.gameType))).map((gameType) => {
      const typeGames = featuredGames.filter((item) => item.gameType === gameType);
      return {
        value: gameType,
        label: gameType,
        children: Array.from(new Set(typeGames.map((item) => item.provider))).map((provider) => ({
          value: provider,
          label: provider,
          children: typeGames.filter((item) => item.provider === provider).map((item) => {
            const occupiedIndex = config.slots.findIndex((id, index) => id === item.id && index !== slotIndex);
            return {
              value: item.id,
              label: `${item.name}（${item.vendorGameId}）${occupiedIndex >= 0 ? `・已在第 ${occupiedIndex + 1} 格` : ''}`,
              disabled: occupiedIndex >= 0,
            };
          }),
        })),
      };
    })
  ), [config.slots, slotIndex]);

  const uploadImage = async (file: File, size: ImageSize) => {
    if (!gameId || uploadLock.current) return;
    if (!['image/webp', 'image/png'].includes(file.type)) {
      messageApi.error('僅支援 WebP 或 PNG');
      return;
    }
    if (file.size > 500 * 1024) {
      messageApi.error('圖片不可超過 500KB');
      return;
    }
    uploadLock.current = true;
    setUploading(size);
    try {
      const url = await readImage(file);
      if (!mounted.current) return;
      setHomeImages((current) => ({ ...current, [gameId]: { ...current[gameId], [size]: url } }));
      setErrors((current) => ({ ...current, [size]: undefined }));
    } catch {
      if (mounted.current) messageApi.error('圖片讀取失敗，請重新上傳');
    } finally {
      uploadLock.current = false;
      if (mounted.current) setUploading(null);
    }
  };

  const confirm = () => {
    if (uploadLock.current) return;
    const nextErrors = {
      game: gameId ? undefined : '請選擇遊戲',
      big: images.big ? undefined : '請上傳首頁大圖',
      small: images.small ? undefined : '請上傳首頁小圖',
    };
    setErrors(nextErrors);
    if (!gameId || Object.values(nextErrors).some(Boolean)) return;
    onConfirm(gameId, { ...images });
  };

  const previewStyle: React.CSSProperties = {
    height: 242, display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    border: `1px solid ${token.colorBorder}`, borderRadius: token.borderRadius,
    backgroundColor: token.colorBgContainer,
    backgroundImage: `linear-gradient(45deg, ${token.colorFillSecondary} 25%, transparent 25%), linear-gradient(-45deg, ${token.colorFillSecondary} 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${token.colorFillSecondary} 75%), linear-gradient(-45deg, transparent 75%, ${token.colorFillSecondary} 75%)`,
    backgroundSize: '20px 20px', backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0',
  };

  return (
    <Modal
      open
      title="編輯主打遊戲"
      width={920}
      onCancel={onCancel}
      maskClosable={false}
      closeIcon={<CloseOutlined data-e2e-id="filplay-game-modal-close" />}
      data-e2e-id="filplay-game-modal"
      footer={(
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <Button danger icon={<DeleteOutlined />} disabled={!config.slots[slotIndex] || !!uploading} onClick={onRemove} data-e2e-id="filplay-remove-slot-btn">移除此格遊戲</Button>
          <Space>
            <Button onClick={onCancel} data-e2e-id="filplay-game-cancel-btn">取消</Button>
            <Button type="primary" onClick={confirm} disabled={!!uploading} data-e2e-id="filplay-game-confirm-btn">確定</Button>
          </Space>
        </div>
      )}
    >
      {messageContext}
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>位置：第 {slotIndex + 1} 格・{slotIndex === 0 || slotIndex === 5 ? '大格' : '小格'}</Text>
      <Form layout="vertical">
        <Form.Item label="遊戲" required validateStatus={errors.game ? 'error' : undefined} help={errors.game}>
          <Cascader
            multiple={false}
            changeOnSelect={false}
            showSearch={{
              filter: (inputValue, path) => path.some((option) =>
                String(option.label).toLowerCase().includes(inputValue.toLowerCase()),
              ),
            }}
            allowClear
            value={game ? [game.gameType, game.provider, game.id] : undefined}
            disabled={!!uploading}
            placeholder="選擇遊戲類型 → 廠商 → 遊戲"
            data-e2e-id="filplay-game-select"
            style={{ width: '100%' }}
            options={gameOptions}
            onChange={(path, selectedOptions) => {
              if (path?.length && (path.length !== 3 || selectedOptions.some((option) => option.disabled))) return;
              setGameId(path?.[2]);
              setErrors({});
            }}
          />
        </Form.Item>
        <Row gutter={[20, 16]}>
          <Col xs={24} sm={8}>
            <Form.Item label="遊戲列表圖">
              <div style={previewStyle} data-e2e-id="filplay-list-image-preview">
                {game ? <img src={game.listImage} alt={`${game.name} 遊戲列表圖`} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <Text type="secondary">請先選擇遊戲</Text>}
              </div>
              <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>僅供比對，不會變更</Text>
            </Form.Item>
          </Col>
          {imageFields.map(({ key, label, height, usage }) => (
            <Col key={key} xs={24} sm={8}>
              <Form.Item label={label} required validateStatus={errors[key] ? 'error' : undefined} help={errors[key]}>
                <div style={{ ...previewStyle, borderColor: errors[key] ? token.colorError : token.colorBorder }} data-e2e-id={`filplay-${key}-image-preview`}>
                  {images[key] ? <img src={images[key]} alt={label} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <Text type="secondary">{game ? '尚未上傳' : '請先選擇遊戲'}</Text>}
                </div>
                <Text type="secondary" style={{ display: 'block', marginTop: 8 }}>{usage}</Text>
                <Space wrap style={{ margin: '10px 0' }}>
                  <Upload
                    accept="image/webp,image/png"
                    showUploadList={false}
                    disabled={!gameId || !!uploading}
                    beforeUpload={(file) => { void uploadImage(file, key); return false; }}
                    data-e2e-id={`filplay-${key}-upload`}
                  >
                    <Button icon={<UploadOutlined />} disabled={!gameId || !!uploading} loading={uploading === key} data-e2e-id={`filplay-${key}-upload-btn`}>{images[key] ? '更換' : '上傳'}</Button>
                  </Upload>
                  <Button
                    danger
                    disabled={!images[key] || !!uploading}
                    data-e2e-id={`filplay-${key}-remove-btn`}
                    onClick={() => {
                      if (!gameId) return;
                      setHomeImages((current) => ({ ...current, [gameId]: { ...current[gameId], [key]: undefined } }));
                    }}
                  >移除</Button>
                </Space>
                <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>建議 734 × {height}，WebP 或 PNG，500KB 以內</Text>
              </Form.Item>
            </Col>
          ))}
        </Row>
      </Form>
    </Modal>
  );
}
