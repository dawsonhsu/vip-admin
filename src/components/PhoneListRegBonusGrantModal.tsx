'use client';

import React, { useEffect, useRef } from 'react';
import { Button, Form, Modal, Space, Upload, message } from 'antd';
import { UploadOutlined } from '@ant-design/icons';
import type { UploadFile } from 'antd/es/upload';
import {
  CSV_HEADERS, FORMAT_ERROR, ROW_LIMIT_ERROR, parsePhoneBonusCsv,
  type PhoneBonusSourceRow,
} from '@/data/phoneListRegBonusData';

const E2E = 'phone-list-reg-bonus-grant-modal';
interface Props {
  open: boolean;
  onClose: () => void;
  onGrant: (source: PhoneBonusSourceRow[]) => void;
  onOpenUploadLog: () => void;
}

const normalizeUploadFileList = (event: { fileList: UploadFile[] } | UploadFile[]) =>
  Array.isArray(event) ? event : event?.fileList;

function downloadTemplate() {
  const csvRows = [CSV_HEADERS, ['9181234567', '50', '5'], ['9181234568', '100', '3'], ['9181234569', '20', '0']];
  const blob = new Blob(['\uFEFF', csvRows.map((row) => row.join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'phone-list-reg-bonus-template.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PhoneListRegBonusGrantModal({ open, onClose, onGrant, onOpenUploadLog }: Props) {
  const [form] = Form.useForm<{ grantCsv: UploadFile[] }>();
  const readVersion = useRef(0);

  useEffect(() => {
    readVersion.current++;
    if (open) {
      form.resetFields();
      form.setFieldsValue({ grantCsv: [] });
    }
    return () => { readVersion.current++; };
  }, [open, form]);

  const handleGrant = async () => {
    const file = form.getFieldValue('grantCsv')?.[0]?.originFileObj;
    if (!file) {
      message.warning('请先上传 CSV');
      return;
    }
    const version = ++readVersion.current;
    try {
      if (!file.name.toLowerCase().endsWith('.csv')) throw new Error(FORMAT_ERROR);
      const source = parsePhoneBonusCsv(await file.text());
      // Discard a file read if the selection changed or the modal closed.
      if (version !== readVersion.current) return;
      onGrant(source);
      readVersion.current++;
      form.resetFields(['grantCsv']);
      message.success('已受理，可于「上传记录」查看进度');
    } catch (error) {
      if (version === readVersion.current) message.error(error instanceof Error ? error.message : FORMAT_ERROR);
    }
  };

  return (
    <Modal title="指定名单注册礼金 - 上传名单" open={open} onCancel={onClose}
      footer={<div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Button data-e2e-id={`${E2E}-upload-log-btn`} onClick={onOpenUploadLog}>上传记录</Button>
        <Button data-e2e-id={`${E2E}-footer-close-btn`} onClick={onClose}>关闭</Button>
      </div>}
      width={680} styles={{ body: { maxHeight: '72vh', overflowY: 'auto' } }}>
      <div data-e2e-id={`${E2E}-modal`}>
        <Form form={form} layout="vertical" initialValues={{ grantCsv: [] }}>
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Form.Item label="CSV 上传" extra={`固定三列：手机号、派发金额、流水倍数；手机号为 9 开头的 10 位数字，不含开头 0 或 63；${ROW_LIMIT_ERROR}`}>
              <Space align="start">
                <Form.Item name="grantCsv" valuePropName="fileList" getValueFromEvent={normalizeUploadFileList} noStyle>
                  <Upload data-e2e-id={`${E2E}-grant-csv-upload`} accept=".csv" maxCount={1} beforeUpload={() => false}
                    onChange={() => { readVersion.current++; }}>
                    <Button data-e2e-id={`${E2E}-grant-csv-upload-btn`} icon={<UploadOutlined />}>上传 CSV</Button>
                  </Upload>
                </Form.Item>
                <Button type="link" data-e2e-id={`${E2E}-grant-template-btn`} onClick={downloadTemplate}>下载模板</Button>
              </Space>
            </Form.Item>
            <div style={{ textAlign: 'center' }}>
              <Button data-e2e-id={`${E2E}-grant-submit-btn`} type="primary" onClick={handleGrant}>上传名单</Button>
            </div>
          </Space>
        </Form>
      </div>
    </Modal>
  );
}
