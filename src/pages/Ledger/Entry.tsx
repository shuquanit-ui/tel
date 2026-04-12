import { PageContainer } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import {
  Avatar,
  Button,
  Alert,
  Card,
  DatePicker,
  Divider,
  Form,
  Input,
  Radio,
  Select,
  Space,
  Tag,
  Typography,
  Grid,
  message,
} from 'antd';
import dayjs from 'dayjs';
import React, { useMemo, useState } from 'react';

const { Text, Title } = Typography;
const { useBreakpoint } = Grid;

const roleLabelMap: Record<string, string> = {
  level1: '一级负责人',
  level2: '二级负责人',
  level3: '三级业务员',
};

const avatarColors = ['#1677ff', '#13a8a8', '#722ed1', '#d46b08', '#cf1322', '#389e0d', '#1d39c4', '#531dab'];

const getAvatarText = (name?: string) => {
  if (!name) return '用户';
  const trimmed = name.trim();
  if (!trimmed) return '用户';
  return trimmed.length <= 2 ? trimmed : trimmed.slice(-2);
};

const getAvatarColor = (name?: string) => {
  const text = name?.trim() || '用户';
  const hash = Array.from(text).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return avatarColors[hash % avatarColors.length];
};

const CardEntry: React.FC = () => {
  const [form] = Form.useForm();
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const screens = useBreakpoint();
  const isMobile = !screens.md;

  const { data: usersData, loading: usersLoading, error: usersError } = useRequest(async () => {
    const res = await fetch('/api/users');
    const json = await res.json();
    return json.data || [];
  });

  const { data: existingCards, loading: cardsLoading, refresh: refreshExistingCards } = useRequest(async () => {
    const res = await fetch('/api/cards');
    const json = await res.json();
    return json.data || [];
  });

  const { data: salespeopleData, loading: salespeopleLoading } = useRequest(async () => {
    const res = await fetch('/api/salespeople');
    const json = await res.json();
    return json.data || [];
  });

  const salespersonOptions = useMemo(() => {
    const items = Array.isArray(salespeopleData) ? salespeopleData : [];
    return items.map((item: any) => ({ label: item.name, value: item.name }));
  }, [salespeopleData]);

  const userOptions = useMemo(() => {
    const users = Array.isArray(usersData) ? usersData : [];
    return users.map((user: any) => ({
      label: user.name,
      searchLabel: `${user.name}${user.role ? ` ${roleLabelMap[user.role] || user.role}` : ''}`,
      value: user.id,
      user,
    }));
  }, [usersData]);

  const handleUserChange = (value: string | number | null) => {
    const option = userOptions.find((item) => String(item.value) === String(value));
    setSelectedUser(option?.user || null);
  };

  const handleSubmit = async (values: any) => {
    try {
      setSubmitting(true);
      const activatedAt = values.activatedAt
        ? dayjs(values.activatedAt).format('YYYY-MM-DD')
        : dayjs().format('YYYY-MM-DD');

      const res = await fetch('/api/cards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cardNo: values.cardNo,
          userName: values.userName,
          idCard: values.idCard,
          customerPhone: values.customerPhone,
          salespersonName: values.salespersonName,
          activatedAt,
          isNewCustomer: values.isNewCustomer ?? false,
          hasBroadband: values.hasBroadband ?? false,
          agentLv3Id: values.recorderId,
        }),
      });
      const json = await res.json();
      if (!res.ok || json?.success === false) {
        throw new Error(json?.errorMessage || json?.message || '卡片录入失败');
      }

      message.success('卡片录入成功');
      const reopenedMonths = Array.isArray(json?.reopenedMonths) ? json.reopenedMonths : [];
      if (reopenedMonths.length) {
        reopenedMonths.forEach((month: string) => {
          message.warning(`${month} 因新增补录数据，已自动取消归档`);
        });
      }
      form.resetFields();
      setSelectedUser(null);
      refreshExistingCards();
    } catch (error) {
      message.error(error instanceof Error ? error.message : '卡片录入失败');
    } finally {
      setSubmitting(false);
    }
  };

  const duplicateValidator = async (_: unknown, value: string) => {
    if (!value) return;
    const exists = (existingCards || []).some((card: any) => card.cardNo === value);
    if (exists) {
      throw new Error('该卡号已存在，请勿重复录入');
    }
  };

  return (
    <PageContainer title="卡片录入" content="录入新的卡片信息，系统会自动按办卡人关联上下级归属。">
      <Card bordered={false} loading={usersLoading || cardsLoading || salespeopleLoading}>
        {usersError ? (
          <Alert
            type="error"
            showIcon
            message="办卡人加载失败"
            description="请刷新页面后重试；如果仍然失败，说明当前账号的组织可见范围或接口状态异常。"
            style={{ marginBottom: 16 }}
          />
        ) : null}
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            isNewCustomer: false,
            hasBroadband: false,
            activatedAt: dayjs(),
          }}
          onFinish={handleSubmit}
        >
          <Title level={5} style={{ marginBottom: 16 }}>
            选择办卡人
          </Title>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'minmax(260px, 360px) 1fr',
              gap: 12,
              alignItems: 'start',
            }}
          >
            <Form.Item
              label="办卡人"
              name="recorderId"
              style={{ marginBottom: isMobile ? 0 : 24 }}
              rules={[{ required: true, message: '请先选择办卡人' }]}
            >
              <Select
                showSearch
                placeholder="请选择自己或下级人员"
                options={userOptions}
                optionFilterProp="searchLabel"
                onChange={handleUserChange}
                optionRender={(option) => {
                  const user = (option.data as any)?.user;
                  return (
                    <Space align="center" size={10}>
                      <Avatar
                        size={32}
                        style={{
                          backgroundColor: getAvatarColor(user?.name),
                          fontWeight: 600,
                          flexShrink: 0,
                        }}
                      >
                        {getAvatarText(user?.name)}
                      </Avatar>
                      <Space direction="vertical" size={0}>
                        <Text style={{ fontSize: 14 }}>{user?.name || option.label}</Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {roleLabelMap[user?.role] || user?.role || ''}
                        </Text>
                      </Space>
                    </Space>
                  );
                }}
              />
            </Form.Item>

            <Card
              size="small"
              style={{ background: '#f8fafc', borderColor: '#eef2f6', minHeight: isMobile ? 76 : 88 }}
              styles={{ body: { padding: isMobile ? 12 : 14 } }}
            >
              {selectedUser ? (
                <Space direction="vertical" size={8} style={{ width: '100%' }}>
                  <Space align="center" size={12}>
                    <Avatar
                      size={isMobile ? 42 : 44}
                      style={{
                        backgroundColor: getAvatarColor(selectedUser.name),
                        flexShrink: 0,
                        fontWeight: 600,
                      }}
                    >
                      {getAvatarText(selectedUser.name)}
                    </Avatar>
                    <Space direction="vertical" size={2} style={{ minWidth: 0 }}>
                      <Text strong style={{ fontSize: isMobile ? 14 : 15 }}>
                        {selectedUser.name}
                      </Text>
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {roleLabelMap[selectedUser.role] || selectedUser.role}
                      </Text>
                    </Space>
                  </Space>
                  <Space wrap size={[6, 6]}>
                    {selectedUser.deptName ? (
                      <Tag bordered={false} color="blue">
                        {selectedUser.deptName}
                      </Tag>
                    ) : null}
                    {selectedUser.teamName ? (
                      <Tag bordered={false} color="cyan">
                        {selectedUser.teamName}
                      </Tag>
                    ) : null}
                    {selectedUser.parentL1 ? (
                      <Tag bordered={false}>
                        一级 {selectedUser.parentL1}
                      </Tag>
                    ) : null}
                    {selectedUser.parentL2 ? (
                      <Tag bordered={false}>
                        二级 {selectedUser.parentL2}
                      </Tag>
                    ) : null}
                  </Space>
                </Space>
              ) : (
                <Text type="secondary">选择办卡人后，这里会显示已选人员。</Text>
              )}
            </Card>
          </div>

          <Divider style={{ margin: '12px 0 24px' }} />

          <Title level={5} style={{ marginBottom: 16 }}>
            卡片信息
          </Title>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(220px, 1fr))',
              gap: 12,
            }}
          >
            <Form.Item
              label="卡号"
              name="cardNo"
              rules={[
                { required: true, message: '请输入卡号' },
                { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的 11 位手机号' },
                { validator: duplicateValidator },
              ]}
            >
              <Input placeholder="请输入 11 位手机号" />
            </Form.Item>

            <Form.Item
              label="用户姓名"
              name="userName"
              rules={[{ required: true, message: '请输入用户姓名' }]}
            >
              <Input placeholder="请输入用户姓名" />
            </Form.Item>

            <Form.Item
              label="身份证号"
              name="idCard"
              rules={[
                { required: true, message: '请输入身份证号' },
                {
                  pattern: /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/,
                  message: '请输入有效的 18 位身份证号',
                },
              ]}
            >
              <Input placeholder="请输入 18 位身份证号" />
            </Form.Item>

            <Form.Item
              label="办理日期"
              name="activatedAt"
              rules={[{ required: true, message: '请选择办理日期' }]}
            >
              <DatePicker style={{ width: '100%' }} />
            </Form.Item>

            <Form.Item
              label="客户联系电话"
              name="customerPhone"
              rules={[
                { required: true, message: '请输入客户联系电话' },
                { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的 11 位手机号' },
              ]}
            >
              <Input placeholder="请输入客户联系电话" />
            </Form.Item>

            <Form.Item
              label="业务员"
              name="salespersonName"
              rules={[{ required: true, message: '请选择业务员' }]}
            >
              <Select
                placeholder="请选择业务员"
                options={salespersonOptions}
              />
            </Form.Item>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: isMobile ? '1fr' : 'repeat(2, minmax(220px, 1fr))',
              gap: 12,
            }}
          >
            <Form.Item label="是否办理宽带" name="hasBroadband" style={{ marginBottom: 0 }}>
              <Radio.Group
                options={[
                  { label: '是', value: true },
                  { label: '否', value: false },
                ]}
                optionType={isMobile ? 'default' : 'button'}
                buttonStyle={isMobile ? undefined : 'solid'}
              />
            </Form.Item>

            <Form.Item label="是否新客" name="isNewCustomer" style={{ marginBottom: 0 }}>
              <Radio.Group
                options={[
                  { label: '是', value: true },
                  { label: '否', value: false },
                ]}
                optionType={isMobile ? 'default' : 'button'}
                buttonStyle={isMobile ? undefined : 'solid'}
              />
            </Form.Item>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 20 }}>
            <Space style={{ width: isMobile ? '100%' : undefined }} direction={isMobile ? 'vertical' : 'horizontal'}>
              <Button onClick={() => { form.resetFields(); setSelectedUser(null); }}>
                重置
              </Button>
              <Button type="primary" htmlType="submit" loading={submitting} block={isMobile}>
                提交录入
              </Button>
            </Space>
          </div>
        </Form>
      </Card>
    </PageContainer>
  );
};

export default CardEntry;
