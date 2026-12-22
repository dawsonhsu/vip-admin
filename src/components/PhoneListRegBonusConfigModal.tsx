'use client';

import React from 'react';
import { Form, Input, Typography } from 'antd';
import ActivityConfigWizardShell, { type WizardStepDef } from './activityConfigShared/ActivityConfigWizardShell';
import { BaseConfigStep, baseConfigInitialValues, BASE_CONFIG_STEP_FIELDS } from './activityConfigShared/BaseConfigStep';

const E2E = 'phone-list-reg-bonus-config-modal';
const HIDDEN_BASE_FIELDS = ['depositChannels', 'activityScope'];

function RewardConfigStep() {
  return (
    <>
      <Form.Item label="通知文案" name="notification"
        tooltip="会员收到奖励通知时显示的文案"
        rules={[{ required: true, whitespace: true, message: '请输入通知文案' }]}>
        <Input maxLength={100} showCount allowClear placeholder="请输入通知文案" data-e2e-id={`${E2E}-form-notification-input`} />
      </Form.Item>
      <Typography.Text type="secondary" style={{ fontSize: 12 }} data-e2e-id={`${E2E}-cash-rollover-required-text`}>
        派发金额与流水倍数于派发名单中逐笔设定
      </Typography.Text>
      <Form.Item label="谷歌验证码" name="googleCode" rules={[{ required: true, message: '请输入谷歌验证码' }]} style={{ marginTop: 16 }}>
        <Input.Password data-e2e-id={`${E2E}-form-google-code-input`} maxLength={6} placeholder="请输入谷歌验证码" />
      </Form.Item>
    </>
  );
}

export default function PhoneListRegBonusConfigModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const initialValues = {
    ...baseConfigInitialValues(36, '指定名单注册礼金'),
    activityScope: 'specified',
    notification: 'Congratulations! You received a Bonus!',
    googleCode: undefined,
  };
  const steps: WizardStepDef[] = [
    {
      title: '基础配置',
      validateFields: BASE_CONFIG_STEP_FIELDS.filter((field) => !HIDDEN_BASE_FIELDS.includes(field)),
      render: () => <BaseConfigStep e2ePrefix={E2E} activityId={36} activityName="指定名单注册礼金"
        activityTypeDefault="other" hideFields={HIDDEN_BASE_FIELDS} allowAllWagerVenues />,
    },
    { title: '奖励配置', render: () => <RewardConfigStep /> },
  ];

  return <ActivityConfigWizardShell open={open} onClose={onClose} title="指定名单注册礼金 - 编辑配置"
    steps={steps} initialValues={initialValues} saveMessage="指定名单注册礼金配置已保存" e2ePrefix={E2E} />;
}
