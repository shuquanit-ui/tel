import { LockOutlined, SafetyCertificateOutlined, UserOutlined } from '@ant-design/icons';
import { PageContainer, ProCard } from '@ant-design/pro-components';
import { useModel } from '@umijs/max';
import { Alert, Button, Form, Input, Space, Typography, message } from 'antd';
import React, { useEffect, useState } from 'react';

const { Text } = Typography;
const PASSWORD_RULE_TEXT = '密码至少 8 位，且必须同时包含字母和数字';

const getPasswordStrength = (value?: string) => {
  const text = String(value || '').trim();
  if (!text) return null;

  let score = 0;
  if (text.length >= 8) score += 1;
  if (/[A-Za-z]/.test(text)) score += 1;
  if (/\d/.test(text)) score += 1;
  if (/[^A-Za-z0-9]/.test(text)) score += 1;
  if (text.length >= 12) score += 1;

  if (score <= 2) {
    return {
      label: '弱',
      color: '#ff4d4f',
      percent: 33,
      hint: '请至少使用 8 位，并同时包含字母和数字',
    };
  }

  if (score <= 4) {
    return {
      label: '一般',
      color: '#fa8c16',
      percent: 66,
      hint: '可以再加入更长长度或特殊字符，让密码更稳妥',
    };
  }

  return {
    label: '强',
    color: '#52c41a',
    percent: 100,
    hint: '当前密码强度较好',
  };
};

type AccountProfile = {
  id: number;
  name: string;
  username: string;
  role: string;
  updatedAt: string;
};

const AccountCenter: React.FC = () => {
  const { initialState, setInitialState } = useModel('@@initialState');
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const newPassword = Form.useWatch('newPassword', form);
  const passwordStrength = getPasswordStrength(newPassword);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/account/profile');
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        message.error(json?.message || '加载用户中心失败');
        return;
      }
      const profile = json.data as AccountProfile;
      form.setFieldsValue({
        name: profile.name,
        username: profile.username,
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, []);

  const onFinish = async (values: any) => {
    setSaving(true);
    try {
      const payload = {
        name: values.name?.trim(),
        username: values.username?.trim(),
        currentPassword: values.currentPassword,
        newPassword: values.newPassword?.trim() || undefined,
      };
      const res = await fetch('/api/account/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        message.error(json?.message || '保存失败');
        return;
      }
      message.success('用户中心信息已更新');
      setInitialState((s: any) => ({
        ...s,
        currentUser: {
          ...s.currentUser,
          name: json.data.name,
        },
      }));
      form.setFieldsValue({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageContainer
      header={{
        title: '用户中心',
        subTitle: '修改当前超级管理员的登录账号、显示名称和登录密码',
      }}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Alert
          showIcon
          type="info"
          message="这里只修改当前登录管理员本人"
          description="这里不是组织成员管理页。修改后会立即影响当前管理员的登录方式，下次登录请使用最新账号和密码。"
        />

        <ProCard title={<Space><UserOutlined /> 当前账号</Space>} bordered>
          <Space direction="vertical" size={8}>
            <Text>当前角色：{initialState?.currentUser?.role === 'admin' ? '超级管理员' : '未知角色'}</Text>
            <Text>当前显示名称：{initialState?.currentUser?.name || '-'}</Text>
          </Space>
        </ProCard>

        <ProCard title={<Space><SafetyCertificateOutlined /> 账号安全设置</Space>} bordered loading={loading}>
          <Form form={form} layout="vertical" onFinish={onFinish}>
            <Form.Item
              name="name"
              label="显示名称"
              rules={[{ required: true, message: '请输入显示名称' }]}
            >
              <Input placeholder="请输入显示名称" maxLength={50} autoComplete="name" />
            </Form.Item>

            <Form.Item
              name="username"
              label="登录账号"
              rules={[
                { required: true, message: '请输入登录账号' },
                { min: 3, message: '登录账号至少 3 位' },
              ]}
            >
              <Input placeholder="请输入登录账号" maxLength={50} autoComplete="username" />
            </Form.Item>

            <Form.Item
              name="currentPassword"
              label="当前密码"
              rules={[{ required: true, message: '请输入当前密码' }]}
              extra="为了防止误改，保存前必须输入当前密码。"
            >
              <Input.Password placeholder="请输入当前密码" maxLength={50} autoComplete="current-password" />
            </Form.Item>

            <Form.Item
              name="newPassword"
              label="新密码"
              rules={[
                {
                  validator: async (_, value) => {
                    if (!value) return;
                    const text = String(value).trim();
                    if (text.length < 8) {
                      throw new Error(PASSWORD_RULE_TEXT);
                    }
                    if (!/[A-Za-z]/.test(text) || !/\d/.test(text)) {
                      throw new Error(PASSWORD_RULE_TEXT);
                    }
                  },
                },
              ]}
              extra={`不填写则表示本次不修改密码。${PASSWORD_RULE_TEXT}。`}
            >
              <Space direction="vertical" size={10} style={{ width: '100%' }}>
                <Input.Password placeholder="如需修改密码，请输入新密码" maxLength={50} prefix={<LockOutlined />} autoComplete="new-password" />
                {passwordStrength ? (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: 12,
                      background: '#fafafa',
                      border: '1px solid #f0f0f0',
                    }}
                  >
                    <Space direction="vertical" size={8} style={{ width: '100%' }}>
                      <Space size={8}>
                        <Text type="secondary">密码强度</Text>
                        <Text strong style={{ color: passwordStrength.color }}>
                          {passwordStrength.label}
                        </Text>
                      </Space>
                      <div
                        style={{
                          width: '100%',
                          height: 8,
                          borderRadius: 999,
                          background: '#f0f0f0',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            width: `${passwordStrength.percent}%`,
                            height: '100%',
                            borderRadius: 999,
                            background: passwordStrength.color,
                            transition: 'all 0.2s ease',
                          }}
                        />
                      </div>
                      <Text type="secondary">{passwordStrength.hint}</Text>
                    </Space>
                  </div>
                ) : null}
              </Space>
            </Form.Item>

            <Form.Item
              name="confirmPassword"
              label="确认新密码"
              dependencies={['newPassword']}
              rules={[
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    const newPassword = getFieldValue('newPassword');
                    if (!newPassword && !value) {
                      return Promise.resolve();
                    }
                    if (value !== newPassword) {
                      return Promise.reject(new Error('两次输入的新密码不一致'));
                    }
                    return Promise.resolve();
                  },
                }),
              ]}
            >
              <Input.Password placeholder="请再次输入新密码" maxLength={50} prefix={<LockOutlined />} autoComplete="new-password" />
            </Form.Item>

            <Form.Item style={{ marginBottom: 0 }}>
              <Space>
                <Button type="primary" htmlType="submit" loading={saving}>
                  保存账号信息
                </Button>
                <Button
                  onClick={() => {
                    form.resetFields();
                    loadProfile();
                  }}
                  disabled={saving}
                >
                  重新加载
                </Button>
              </Space>
            </Form.Item>
          </Form>
        </ProCard>
      </Space>
    </PageContainer>
  );
};

export default AccountCenter;
