'use client';

import React, { useEffect, useState } from 'react';
import { Form, Input, Modal, message } from 'antd';

const E2E = 'phone-list-reg-bonus-config-modal';

export default function PhoneListRegBonusConfigModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [form] = Form.useForm<{ notification: string }>();
  const [notification, setNotification] = useState('Congratulations! You received a Bonus!');

  useEffect(() => {
    if (open) {
      form.resetFields();
      form.setFieldsValue({ notification });
    }
  }, [open, form, notification]);

  const save = async () => {
    try {
      const values = await form.validateFields();
      setNotification(values.notification);
      message.success('保存成功');
      onClose();
    } catch {
      // Form displays validation errors below the field.
    }
  };

  return (
    <Modal title="指定名单注册礼金 - 编辑配置" open={open} onCancel={onClose} onOk={save}
      width={520} okText="保存" cancelText="取消" okButtonProps={{ 'data-e2e-id': `${E2E}-save-btn` }}>
      <Form form={form} layout="vertical" onFinish={save} data-e2e-id={E2E}>
        <Form.Item name="notification" label="派发通知文案"
          tooltip={{ title: '会员收到派发奖励通知时显示的标题', icon: <span style={{ cursor: 'help' }}>ⓘ</span> }}
          rules={[
            { required: true, whitespace: true, message: '请输入派发通知文案' },
            { max: 100, message: '最多 100 字' },
          ]}>
          <Input.TextArea rows={3} showCount count={{ max: 100 }} data-e2e-id={`${E2E}-notification-input`} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
