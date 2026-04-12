import { LockOutlined, SafetyCertificateOutlined, UserOutlined } from '@ant-design/icons';
import { PageContainer, ProCard, ProForm, ProFormText } from '@ant-design/pro-components';
import { history, useModel } from '@umijs/max';
import { Alert, Descriptions, message, Space, Typography } from 'antd';
import React, { useEffect, useState } from 'react';

const { Text } = Typography;

type AccountProfile = {
  id: number;
  name: string;
  role: string;
  username: string;
};

const AccountCenter: React.FC = () => {
  const { initialState, setInitialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const [loading, setLoading] = useState(false);
  const [profile, setProfile] = useState<AccountProfile | null>(null);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/account/profile');
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        message.error(json?.message || '加载用户中心失败');
        return;
      }
      setProfile(json.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (currentUser?.role !== 'admin') {
      history.replace('/workbench');
      return;
    }
    loadProfile();
  }, [currentUser?.role]);

  const onFinish = async (values: { username: string; password?: string; confirmPassword?: string }) => {
    if (values.password && values.password !== values.confirmPassword) {
      message.error('两次输入的密码不一致');
      return false;
    }

    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: values.username.trim(),
        password: values.password?.trim() || '',
      }),
    });
    const json = await res.json();
    if (!res.ok || json?.success === false) {
      message.error(json?.message || '保存失败');
      return false;
    }

    setProfile(json.data);
    setInitialState((s: any) => ({
      ...s,
      currentUser: {
        ...s?.currentUser,
        name: json.data.name,
      },
    }));
    message.success(values.password ? '账号和密码已更新，请使用新账号重新登录' : '登录账号已更新');
    if (values.password) {
      await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
      window.location.href = '/user/login';
      return true;
    }
    return true;
  };

  return (
    <PageContainer
      title="用户中心"
      subTitle="用于维护超级管理员自己的登录账号和密码"
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Alert
          type="info"
          showIcon
          message="这里只修改当前管理员自己的登录信息"
          description="修改密码后会自动退出，需要使用新密码重新登录。"
        />

        <ProCard loading={loading} gutter={16} wrap>
          <ProCard colSpan={{ xs: '100%', xl: '38%' }} title={<Space><SafetyCertificateOutlined /> 当前账号信息</Space>} bordered>
            <Descriptions column={1} size="small">
              <Descriptions.Item label="姓名">{profile?.name || currentUser?.name || '-'}</Descriptions.Item>
              <Descriptions.Item label="角色">超级管理员</Descriptions.Item>
              <Descriptions.Item label="当前登录账号">{profile?.username || '-'}</Descriptions.Item>
            </Descriptions>
          </ProCard>

          <ProCard colSpan={{ xs: '100%', xl: '62%' }} title={<Space><UserOutlined /> 修改登录信息</Space>} bordered>
            <ProForm
              submitter={{ searchConfig: { submitText: '保存修改' } }}
              initialValues={{
                username: profile?.username || '',
                password: '',
                confirmPassword: '',
              }}
              key={profile?.username || 'empty'}
              onFinish={onFinish}
            >
              <ProFormText
                name="username"
                label="登录账号"
                placeholder="请输入新的登录账号"
                rules={[
                  { required: true, message: '请输入登录账号' },
                  { min: 3, message: '登录账号至少 3 位' },
                ]}
              />
              <ProFormText.Password
                name="password"
                label="新密码"
                placeholder="不填写则保持原密码不变"
                fieldProps={{ prefix: <LockOutlined /> }}
                rules={[
                  {
                    validator: async (_, value) => {
                      if (!value) return;
                      if (String(value).trim().length < 6) {
                        throw new Error('密码至少 6 位');
                      }
                    },
                  },
                ]}
              />
              <ProFormText.Password
                name="confirmPassword"
                label="确认新密码"
                placeholder="再次输入新密码"
                fieldProps={{ prefix: <LockOutlined /> }}
                dependencies={['password']}
                rules={[
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      const password = getFieldValue('password');
                      if (!password && !value) return Promise.resolve();
                      if (password === value) return Promise.resolve();
                      return Promise.reject(new Error('两次输入的密码不一致'));
                    },
                  }),
                ]}
              />
              <Text type="secondary">如果只想改账号，密码留空即可。</Text>
            </ProForm>
          </ProCard>
        </ProCard>
      </Space>
    </PageContainer>
  );
};

export default AccountCenter;
