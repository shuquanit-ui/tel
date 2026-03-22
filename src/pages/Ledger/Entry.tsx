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
                      <Tag color="blue" bordered={false}>{selectedUser.deptName}</Tag>
                      <Tag color="cyan" bordered={false}>{selectedUser.teamName}</Tag>
                    </Space>
                    <Space size={4}>
                      <span style={{ fontSize: '12px', color: '#8c8c8c' }}>一级负责人:</span>
                      <Tag color="orange" bordered={false}>{selectedUser.parentL1}</Tag>
                    </Space>
                    <Space size={4}>
                      <span style={{ fontSize: '12px', color: '#8c8c8c' }}>二级负责人:</span>
                      <Tag color="purple" bordered={false}>{selectedUser.parentL2}</Tag>
                    </Space>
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
                rules={[{ required: true }]}
                placeholder="请输入卡号"
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <ProFormText
                name="userName"
                label="用户姓名"
                placeholder="请输入用户姓名"
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <ProFormText
                name="idCard"
                label="身份证号"
                placeholder="请输入身份证号"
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
