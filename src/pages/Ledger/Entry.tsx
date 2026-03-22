import {
  PageContainer,
  ProForm,
  ProFormSelect,
  ProFormText,
  ProFormRadio,
} from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Card, Col, Divider, Row, Space, Tag, Typography, message } from 'antd';
import React, { useState } from 'react';

const { Text } = Typography;

const CardEntry: React.FC = () => {
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const { data: usersData } = useRequest(async () => {
    const res = await fetch('/api/users');
    return res.json();
  });

  // 获取已存在的卡片数据用于重复校验
  const { data: existingCards } = useRequest(async () => {
    const res = await fetch('/api/cards');
    const json = await res.json();
    return json.data || [];
  });

  const userOptions =
    usersData?.data?.map((u: any) => ({
      label: u.name,
      value: u.id,
      user: u,
    })) || [];

  return (
    <PageContainer title="卡片录入" content="录入新的卡片信息，系统将自动关联所属业务部门与负责人。">
      <Card bordered={false}>
        <ProForm
          onFinish={async (values) => {
            console.log(values);
            message.success('卡片录入成功');
            return true;
          }}
          submitter={{
            searchConfig: { submitText: '提交录入' },
            render: (_, dom) => (
              <div style={{ textAlign: 'right', marginTop: 24 }}>{dom}</div>
            ),
          }}
        >
          <Row gutter={24} align="middle" style={{ marginBottom: 24 }}>
            <Col xs={24} sm={12} md={8}>
              <ProFormSelect
                label="办卡人"
                name="recorderId"
                options={userOptions}
                placeholder="请选择办卡人"
                rules={[{ required: true, message: '请先选择办卡人' }]}
                fieldProps={{
                  showSearch: true,
                  onSelect: (_, option: any) => {
                    setSelectedUser(option.user);
                  },
                }}
              />
            </Col>
            <Col xs={24} sm={12} md={16}>
              {selectedUser && (
                <div
                  style={{
                    padding: '12px 20px',
                    background: '#f6f8fa',
                    borderRadius: 8,
                    display: 'inline-flex',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    border: '1px solid #f0f0f0'
                  }}
                >
                  <Text type="secondary" style={{ marginRight: 4, fontSize: '13px' }}>
                    自动关联生效中:
                  </Text>
                  <Space wrap split={<Divider type="vertical" style={{ margin: '0 8px' }} />}>
                    <Space size={4}>
                      <span style={{ fontSize: '12px', color: '#8c8c8c' }}>所属:</span>
                      <Tag color="blue" bordered={false}>{selectedUser.deptName || '未分配'}</Tag>
                      <Tag color="cyan" bordered={false}>{selectedUser.teamName || '未分配'}</Tag>
                    </Space>
                    {selectedUser.parentL1 && (
                      <Space size={4}>
                        <span style={{ fontSize: '12px', color: '#8c8c8c' }}>一级负责人:</span>
                        <Tag color="orange" bordered={false}>{selectedUser.parentL1}</Tag>
                      </Space>
                    )}
                    {selectedUser.parentL2 && (
                      <Space size={4}>
                        <span style={{ fontSize: '12px', color: '#8c8c8c' }}>二级负责人:</span>
                        <Tag color="purple" bordered={false}>{selectedUser.parentL2}</Tag>
                      </Space>
                    )}
                  </Space>
                </div>
              )}
            </Col>
          </Row>
          
          <Divider dashed style={{ margin: '24px 0' }} />
          
          <Typography.Title level={5} style={{ marginBottom: 20 }}>卡片核心信息</Typography.Title>
          <Row gutter={24}>
            <Col xs={24} sm={12} md={6}>
              <ProFormText
                name="cardNo"
                label="卡号"
                rules={[
                  { required: true, message: '请输入卡号' },
                  { pattern: /^1[3-9]\d{9}$/, message: '请输入有效的11位手机号' },
                  {
                    validator: async (_, value) => {
                      if (!value) return;
                      const exists = existingCards?.some((card: any) => card.cardNo === value);
                      if (exists) {
                        throw new Error('该卡号已存在，请勿重复录入');
                      }
                    }
                  }
                ]}
                placeholder="请输入11位手机号"
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <ProFormText
                name="userName"
                label="用户姓名"
                rules={[{ required: true, message: '请输入用户姓名' }]}
                placeholder="请输入用户姓名"
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <ProFormText
                name="idCard"
                label="身份证号"
                rules={[
                  { required: true, message: '请输入身份证号' },
                  { 
                    pattern: /^[1-9]\d{5}(18|19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/, 
                    message: '请输入有效的18位身份证号' 
                  },
                  {
                    validator: async (_, value) => {
                      if (!value) return;
                      const exists = existingCards?.some((card: any) => card.idCard === value);
                      if (exists) {
                        throw new Error('该身份证号已存在，请勿重复录入');
                      }
                    }
                  }
                ]}
                placeholder="请输入18位身份证号"
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <ProFormRadio.Group
                name="hasBroadband"
                label="是否办理宽带"
                options={[
                  { label: '是', value: true },
                  { label: '否', value: false },
                ]}
                initialValue={false}
              />
            </Col>
          </Row>
        </ProForm>
      </Card>
    </PageContainer>
  );
};

export default CardEntry;
