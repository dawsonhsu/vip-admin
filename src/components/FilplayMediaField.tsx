'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Button, Space, Typography, Upload, message, theme } from 'antd';
import { UploadOutlined } from '@ant-design/icons';

const { Text } = Typography;
const videoReadError = '動畫讀取失敗，請確認為 H.264 編碼的 MP4';
const imageReadError = '圖片讀取失敗，請重新上傳';

interface Props {
  label: string;
  value?: string;
  video?: boolean;
  e2eId: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  onRemove?: () => void;
  onUploadingChange: (uploading: boolean) => void;
}

function readDataUrl(file: File, errorMessage: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reader.onabort = () => reject(new Error(errorMessage));
    reader.onload = () => typeof reader.result === 'string'
      ? resolve(reader.result) : reject(new Error(errorMessage));
    reader.readAsDataURL(file);
  });
}

function validateImage(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();
    const finish = (error?: string) => {
      window.clearTimeout(timeout);
      image.onload = image.onerror = null;
      URL.revokeObjectURL(url);
      if (error) reject(new Error(error));
      else resolve();
    };
    const timeout = window.setTimeout(() => finish(imageReadError), 15000);
    image.onerror = () => finish(imageReadError);
    image.onload = () => finish(image.naturalWidth === 1688 && image.naturalHeight === 896
      ? undefined : '圖片尺寸須為 1688 × 896');
    image.src = url;
  });
}

function validateVideo(file: File): Promise<void> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    const finish = (error?: string) => {
      window.clearTimeout(timeout);
      video.onloadeddata = video.onloadedmetadata = video.onerror = null;
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(url);
      if (error) reject(new Error(error));
      else resolve();
    };
    const metadataError = () => {
      if (video.videoWidth !== 1688 || video.videoHeight !== 896) return '動畫尺寸須為 1688 × 896';
      if (!Number.isFinite(video.duration) || video.duration <= 0) return videoReadError;
      if (video.duration > 15) return '動畫不可超過 15 秒';
      return undefined;
    };
    const timeout = window.setTimeout(() => finish(videoReadError), 15000);
    video.preload = 'auto';
    video.muted = true;
    video.playsInline = true;
    video.onerror = () => finish(videoReadError);
    video.onloadedmetadata = () => {
      const error = metadataError();
      if (error) finish(error);
    };
    // A decoded frame is required; metadata alone does not prove playback support.
    video.onloadeddata = () => finish(metadataError());
    video.src = url;
    video.load();
  });
}

export default function FilplayMediaField({ label, value, video = false, e2eId, disabled, onChange, onRemove, onUploadingChange }: Props) {
  const { token } = theme.useToken();
  const [messageApi, messageContext] = message.useMessage();
  const [uploading, setUploading] = useState(false);
  const uploadLock = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const upload = async (file: File) => {
    if (disabled || uploadLock.current) return;
    if (video ? file.type !== 'video/mp4' : !['image/webp', 'image/png', 'image/jpeg'].includes(file.type)) {
      messageApi.error(video ? '僅支援 MP4' : '僅支援 WebP、PNG 或 JPG');
      return;
    }
    if (file.size > (video ? 2 * 1024 * 1024 : 500 * 1024)) {
      messageApi.error(video ? '動畫不可超過 2MB' : '圖片不可超過 500KB');
      return;
    }
    uploadLock.current = true;
    setUploading(true);
    onUploadingChange(true);
    try {
      await (video ? validateVideo(file) : validateImage(file));
      const url = await readDataUrl(file, video ? videoReadError : imageReadError);
      if (mounted.current) onChange(url);
    } catch (error) {
      if (mounted.current) messageApi.error(error instanceof Error ? error.message : video ? videoReadError : imageReadError);
    } finally {
      uploadLock.current = false;
      if (mounted.current) {
        setUploading(false);
        onUploadingChange(false);
      }
    }
  };

  const thumbnailStyle: React.CSSProperties = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };

  return (
    <div style={{ width: video ? 360 : 280, maxWidth: '100%', padding: 12, border: `1px solid ${token.colorBorderSecondary}`, borderRadius: token.borderRadiusLG }}>
      {messageContext}
      <Text strong style={{ display: 'block', marginBottom: 8 }}>
        {!video && <span style={{ color: token.colorError, marginRight: 4 }} aria-hidden="true">*</span>}{label}
      </Text>
      <div data-e2e-id={`${e2eId}-preview`} style={{ width: 200, maxWidth: '100%', aspectRatio: '1688 / 896', overflow: 'hidden', borderRadius: token.borderRadius, background: token.colorFillAlter }}>
        {value ? video
          ? <video key={value} src={value} muted playsInline controls={false} preload="auto" tabIndex={-1} aria-label={label} style={{ ...thumbnailStyle, pointerEvents: 'none' }} />
          : <img src={value} alt={label} draggable={false} style={thumbnailStyle} />
          : <Text type="secondary" style={{ display: 'grid', height: '100%', placeItems: 'center' }}>尚未上傳</Text>}
      </div>
      <Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 8 }}>
        {video ? '選填，MP4（H.264），1688 × 896，15 秒、2MB 以內，靜音循環播放' : '1688 × 896，WebP、PNG 或 JPG，500KB 以內'}
      </Text>
      {video && <Text type="secondary" style={{ display: 'block', fontSize: 12 }}>動畫載入前或無法播放時顯示登入背景圖</Text>}
      <Space style={{ marginTop: 12 }}>
        <Upload
          accept={video ? 'video/mp4' : 'image/webp,image/png,image/jpeg'}
          showUploadList={false}
          disabled={disabled || uploading}
          beforeUpload={(file) => { void upload(file); return false; }}
          data-e2e-id={`${e2eId}-upload`}
        >
          <Button icon={<UploadOutlined />} loading={uploading} disabled={disabled || uploading} data-e2e-id={`${e2eId}-upload-btn`}>{value ? '更換' : '上傳'}</Button>
        </Upload>
        {video && value && onRemove && <Button danger disabled={disabled || uploading} onClick={onRemove} data-e2e-id={`${e2eId}-remove-btn`}>移除</Button>}
      </Space>
    </div>
  );
}
