'use client';

import React, { useEffect, useRef, useState } from 'react';
import dayjs from 'dayjs';
import { Button, Card, Modal, Segmented, Space, Typography, message, theme } from 'antd';
import { ExclamationCircleOutlined, SaveOutlined, SendOutlined, UndoOutlined } from '@ant-design/icons';
import FilplayLobbyBoard from '@/components/FilplayLobbyBoard';
import FilplayFeaturedGameModal from '@/components/FilplayFeaturedGameModal';
import FilplayMediaField from '@/components/FilplayMediaField';
import {
  buildFilplayHomeConfig,
  clearFilplayDraft,
  cloneFilplayHomeConfig,
  incompleteFilplaySlots,
  publishFilplayHome,
  readFilplayHomeStorage,
  sameFilplayHomeConfig,
  saveFilplayDraft,
  type FilplayHomeConfig,
  type FilplayHomeSnapshot,
  type FilplayMedia,
  type FilplayStorageResult,
  type HomeGameImages,
} from '@/data/filplayHomeData';

const { Title, Text } = Typography;
type Screen = 'launch' | 'login' | 'lobby';
const mediaFields = [
  { key: 'launchImage', screen: 'launch', label: '啟動圖片', e2eId: 'filplay-launch-image', video: false },
  { key: 'loginImage', screen: 'login', label: '登入背景圖', e2eId: 'filplay-login-image', video: false },
  { key: 'loginAnimation', screen: 'login', label: '登入背景動畫', e2eId: 'filplay-login-animation', video: true },
  { key: 'lobbyImage', screen: 'lobby', label: '首頁背景圖', e2eId: 'filplay-lobby-image', video: false },
] as const;

function LoginAnimation({ src }: { src: string }) {
  const [playing, setPlaying] = useState(false);
  return (
    <video
      src={src}
      autoPlay muted loop playsInline controls={false} tabIndex={-1}
      aria-hidden="true"
      onPlaying={() => setPlaying(true)}
      onError={() => setPlaying(false)}
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', opacity: playing ? 1 : 0, pointerEvents: 'none' }}
    />
  );
}

export default function FilplayHomePage() {
  const { token } = theme.useToken();
  const [modal, modalContext] = Modal.useModal();
  const [messageApi, messageContext] = message.useMessage();
  const [draft, setDraft] = useState(buildFilplayHomeConfig);
  const [published, setPublished] = useState<FilplayHomeSnapshot>(() => ({ config: buildFilplayHomeConfig(), savedAt: '' }));
  const [lastEdited, setLastEdited] = useState('');
  const [editingSlot, setEditingSlot] = useState<number | null>(null);
  const [screen, setScreen] = useState<Screen>('lobby');
  const [loginPreviewMode, setLoginPreviewMode] = useState('animation');
  const [uploading, setUploading] = useState(false);
  const [ready, setReady] = useState(false);
  const initialized = useRef(false);
  const differs = !sameFilplayHomeConfig(draft, published.config);
  const editingDisabled = !ready || uploading;

  const storageError = (result: FilplayStorageResult, action: string) => {
    if (result.ok) return;
    messageApi.error(result.error === 'quota' ? `${action}失敗：儲存空間不足，請縮小上傳圖片後重試` : `${action}失敗，請確認瀏覽器儲存空間可用後重試`);
  };

  useEffect(() => {
    if (initialized.current) return;
    initialized.current = true;
    const stored = readFilplayHomeStorage();
    const initialPublished = stored?.published || { config: buildFilplayHomeConfig(), savedAt: new Date().toISOString() };
    setPublished(initialPublished);
    setDraft(cloneFilplayHomeConfig(initialPublished.config));
    if (!stored?.draft) {
      setReady(true);
      return;
    }
    const savedDraft = stored.draft;
    modal.confirm({
      title: '未發布草稿',
      icon: <ExclamationCircleOutlined />,
      content: `${dayjs(savedDraft.savedAt).format('YYYY-MM-DD HH:mm:ss')} 有未發布草稿，是否帶入？`,
      maskClosable: false,
      keyboard: false,
      closable: false,
      okText: '帶入草稿',
      cancelText: '不帶入並清空草稿',
      okButtonProps: { disabled: false, ...{ 'data-e2e-id': 'filplay-load-draft-btn' } },
      cancelButtonProps: { danger: true, ...{ 'data-e2e-id': 'filplay-discard-draft-btn' } },
      onOk() {
        setDraft(cloneFilplayHomeConfig(savedDraft.config));
        setLastEdited(savedDraft.savedAt);
        setReady(true);
        messageApi.info('已帶入草稿');
      },
      onCancel() {
        const result = clearFilplayDraft(initialPublished);
        if (!result.ok) {
          storageError(result, '清空草稿');
          return Promise.reject(new Error('storage'));
        }
        setReady(true);
        messageApi.success('已清空草稿並載入已發布配置');
      },
    });
  // Storage and timestamps are read only after mounting; never during SSR.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateDraft = (config: FilplayHomeConfig) => {
    setDraft(config);
    setLastEdited(new Date().toISOString());
  };

  const updateMedia = <K extends keyof FilplayMedia,>(key: K, value: FilplayMedia[K], label: string) => {
    setDraft((current) => ({ ...current, media: { ...current.media, [key]: value } }));
    setLastEdited(new Date().toISOString());
    if (key === 'loginAnimation' && value) setLoginPreviewMode('animation');
    messageApi.success(`已${value ? '更新' : '移除'}${label}`);
  };

  const saveGame = (gameId: string, images: HomeGameImages) => {
    if (editingSlot === null) return;
    const occupied = draft.slots.findIndex((id, index) => id === gameId && index !== editingSlot);
    if (occupied >= 0) {
      messageApi.error(`此遊戲已在第 ${occupied + 1} 格`);
      return;
    }
    const next = cloneFilplayHomeConfig(draft);
    next.slots[editingSlot] = gameId;
    next.homeImages[gameId] = { ...images };
    updateDraft(next);
    messageApi.success(`已更新第 ${editingSlot + 1} 格`);
    setEditingSlot(null);
  };

  const restorePublished = () => modal.confirm({
    title: '還原為已發布？',
    content: '目前草稿將清空，並還原為已發布的配置。',
    icon: <ExclamationCircleOutlined />,
    okText: '還原',
    cancelText: '取消',
    okButtonProps: { danger: true, ...{ 'data-e2e-id': 'filplay-restore-confirm-btn' } },
    cancelButtonProps: { disabled: false, ...{ 'data-e2e-id': 'filplay-restore-cancel-btn' } },
    onOk() {
      const result = clearFilplayDraft(published);
      if (!result.ok) { storageError(result, '還原'); return Promise.reject(new Error('storage')); }
      setDraft(cloneFilplayHomeConfig(published.config));
      setLastEdited('');
      messageApi.success('已還原為已發布');
    },
  });

  const saveDraft = () => {
    const savedAt = new Date().toISOString();
    const result = saveFilplayDraft(published, { config: draft, savedAt });
    if (!result.ok) { storageError(result, '草稿儲存'); return; }
    setLastEdited(savedAt);
    messageApi.success('草稿已儲存');
  };

  const confirmPublish = () => {
    const incomplete = incompleteFilplaySlots(draft);
    if (incomplete.length) {
      setScreen('lobby');
      messageApi.error(`第 ${incomplete.join('、')} 格尚未完成，請補齊遊戲、大圖與小圖`);
      return;
    }
    modal.confirm({
      title: '確認發布 Filplay 畫面配置？',
      content: '將同時發布啟動頁、登入頁與首頁。',
      icon: <ExclamationCircleOutlined />,
      okText: '確認發布',
      cancelText: '取消',
      okButtonProps: { disabled: false, ...{ 'data-e2e-id': 'filplay-publish-confirm-btn' } },
      cancelButtonProps: { disabled: false, ...{ 'data-e2e-id': 'filplay-publish-cancel-btn' } },
      onOk() {
        const next = { config: cloneFilplayHomeConfig(draft), savedAt: new Date().toISOString() };
        const result = publishFilplayHome(next);
        if (!result.ok) { storageError(result, '發布'); return Promise.reject(new Error('storage')); }
        setPublished(next);
        setLastEdited('');
        messageApi.success('Filplay 畫面配置已發布');
      },
    });
  };

  const statusText = lastEdited || differs
    ? `草稿・最後編輯 ${lastEdited ? dayjs(lastEdited).format('YYYY-MM-DD HH:mm:ss') : '剛剛'}`
    : `已發布${published.savedAt ? `・${dayjs(published.savedAt).format('YYYY-MM-DD HH:mm:ss')}` : ''}`;

  return (
    <div data-e2e-id="filplay-home-page">
      {modalContext}
      {messageContext}
      <div style={{ marginBottom: 16 }}><Title level={4} style={{ margin: 0 }}>Filplay 畫面配置</Title></div>
      <Card size="small" data-e2e-id="filplay-home-config-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16, paddingBottom: 12, borderBottom: `1px solid ${token.colorSplit}` }}>
          <Text type="secondary" data-e2e-id="filplay-home-status-text">{statusText}</Text>
          <Space wrap>
            {differs && <Button icon={<UndoOutlined />} onClick={restorePublished} disabled={editingDisabled} data-e2e-id="filplay-restore-published-btn">還原為已發布</Button>}
            <Button icon={<SaveOutlined />} onClick={saveDraft} disabled={editingDisabled} data-e2e-id="filplay-save-draft-btn">儲存草稿</Button>
            <Button type="primary" icon={<SendOutlined />} onClick={confirmPublish} disabled={editingDisabled} data-e2e-id="filplay-publish-btn">發布</Button>
          </Space>
        </div>
        <Segmented
          value={screen}
          options={[{ label: '啟動頁', value: 'launch' }, { label: '登入頁', value: 'login' }, { label: '首頁', value: 'lobby' }]}
          onChange={(value) => setScreen(value as Screen)}
          disabled={editingDisabled}
          data-e2e-id="filplay-screen-segmented"
          style={{ marginBottom: 16 }}
        />
        {screen === 'login' && draft.media.loginAnimation && (
          <div style={{ maxWidth: 1100, margin: '0 auto 12px', textAlign: 'right' }}>
            <Segmented
              size="small"
              value={loginPreviewMode}
              options={[{ label: '動畫', value: 'animation' }, { label: '靜態圖', value: 'static' }]}
              onChange={(value) => setLoginPreviewMode(value)}
              data-e2e-id="filplay-login-preview-mode"
            />
          </div>
        )}
        {screen === 'lobby' ? (
          <>
            <FilplayLobbyBoard
              config={draft}
              onEdit={(index) => { if (!editingDisabled) setEditingSlot(index); }}
              onSwap={(source, target) => {
                if (editingDisabled) return;
                const next = cloneFilplayHomeConfig(draft);
                [next.slots[source], next.slots[target]] = [next.slots[target], next.slots[source]];
                updateDraft(next);
              }}
            />
            <Text type="secondary" style={{ display: 'block', textAlign: 'center', marginTop: 12 }}>點擊格子編輯，拖曳可互換位置</Text>
          </>
        ) : (
          <div
            data-e2e-id={`filplay-${screen}-board`}
            style={{
              position: 'relative', width: '100%', maxWidth: 1100, aspectRatio: '1280 / 640', margin: '0 auto',
              background: `url("${screen === 'launch' ? draft.media.launchImage : draft.media.loginImage}") center / cover no-repeat`,
              borderRadius: token.borderRadiusLG, overflow: 'hidden', userSelect: 'none',
            }}
          >
            {screen === 'login' && draft.media.loginAnimation && loginPreviewMode === 'animation' && (
              <LoginAnimation key={draft.media.loginAnimation} src={draft.media.loginAnimation} />
            )}
            <img
              src="/filplay-home/ui-logo.webp" alt="Filplay" draggable={false}
              style={screen === 'launch'
                ? { position: 'absolute', left: '50%', top: '50%', width: '34%', transform: 'translate(-50%, -50%)', pointerEvents: 'none' }
                : { position: 'absolute', left: '75%', top: '18%', width: '15%', pointerEvents: 'none' }}
            />
            {screen === 'login' && (
              <div style={{ position: 'absolute', left: '67.5%', top: '41%', width: '30%', height: '11%', display: 'grid', placeItems: 'center', borderRadius: 999, background: '#26b853', color: '#fff', fontSize: 'clamp(10px, 1.5vw, 20px)', fontWeight: 600, pointerEvents: 'none' }}>Phone Number</div>
            )}
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'stretch', gap: 16, flexWrap: 'wrap', maxWidth: 1100, margin: '20px auto 0' }}>
          {mediaFields.filter((field) => field.screen === screen).map((field) => (
            <FilplayMediaField
              key={field.key}
              label={field.label}
              value={draft.media[field.key]}
              video={field.video}
              e2eId={field.e2eId}
              disabled={editingDisabled}
              onChange={(value) => updateMedia(field.key, value, field.label)}
              onRemove={field.video ? () => updateMedia('loginAnimation', undefined, field.label) : undefined}
              onUploadingChange={setUploading}
            />
          ))}
        </div>
      </Card>
      {editingSlot !== null && (
        <FilplayFeaturedGameModal
          slotIndex={editingSlot}
          config={draft}
          onCancel={() => setEditingSlot(null)}
          onConfirm={saveGame}
          onRemove={() => {
            const next = cloneFilplayHomeConfig(draft);
            next.slots[editingSlot] = null;
            updateDraft(next);
            messageApi.success(`已移除第 ${editingSlot + 1} 格遊戲`);
            setEditingSlot(null);
          }}
        />
      )}
    </div>
  );
}
