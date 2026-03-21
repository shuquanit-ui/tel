import { InfoCircleOutlined, PlusOutlined } from '@ant-design/icons';
import {
  PageContainer,
  ProForm,
  ProFormDatePicker,
  ProFormSelect,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Card, Col, message, Row, Space, Tag, Typography } from 'antd';
import React, { useState } from 'react';

const { Text } = Typography;

const Ledger: React.FC = () => {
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
    <PageContainer>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={24}>
          <Card title="卡片录入" bordered={false}>
            <ProForm
              onFinish={async (values) => {
                console.log(values);
                message.success('卡片录入成功');
                return true;
              }}
              submitter={{
                searchConfig: { submitText: '提交录入' },
                render: (_, dom) => (
                  <div style={{ textAlign: 'right' }}>{dom}</div>
                ),
              }}
            >
              <Row gutter={24} align="middle" style={{ marginBottom: 16 }}>
                <Col xs={24} sm={12} md={6}>
                  <ProFormSelect
                    label="办卡人"
                    name="recorderId"
                    options={userOptions}
                    placeholder="请选择办卡人"
                    rules={[{ required: true, message: '请先选择办卡人' }]}
                    fieldProps={{
                      onSelect: (_, option: any) => {
                        setSelectedUser(option.user);
                      },
                    }}
                  />
                </Col>
                <Col xs={24} sm={12} md={18}>
                  {selectedUser && (
                    <div
                      style={{
                        padding: '8px 12px',
                        background: '#f6f8fa',
                        borderRadius: 6,
                        display: 'inline-flex',
                        alignItems: 'center',
                      }}
                    >
                      <Text type="secondary" style={{ marginRight: 12 }}>
                        自动关联生效中:{' '}
                      </Text>
                      <Space>
                        <Tag
                          color="blue"
                          bordered={false}
                          style={{ fontSize: 13, padding: '2px 8px' }}
                        >
                          {selectedUser.deptName}
                        </Tag>
                        <Tag
                          color="cyan"
                          bordered={false}
                          style={{ fontSize: 13, padding: '2px 8px' }}
                        >
                          {selectedUser.teamName}
                        </Tag>
                      </Space>
                    </div>
                  )}
                </Col>
              </Row>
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
                  <ProFormDatePicker
                    name="date"
                    label="办理日期"
                    style={{ width: '100%' }}
                  />
                </Col>
              </Row>
            </ProForm>
          </Card>
        </Col>

        <Col span={24}>
          <ProTable
            headerTitle="卡片台账列表"
            rowKey="id"
            request={async (params) => {
              console.log(params);
              const res = await fetch('/api/cards');
              return res.json();
            }}
            columns={[
              { title: '卡号', dataIndex: 'cardNo', copyable: true },
              { title: '姓名', dataIndex: 'userName' },
              { title: '身份证', dataIndex: 'idCard', search: false },
              {
                title: '状态',
                dataIndex: 'status',
                valueEnum: {
                  active: { text: '在网', status: 'Success' },
                  pending_stop: { text: '待停机', status: 'Warning' },
                  stopped: { text: '已停机', status: 'Error' },
                },
              },
              {
                title: '办理日期',
                dataIndex: 'openDate',
                valueType: 'date',
                search: false,
              },
              {
                title: '归属',
                dataIndex: 'belonging',
                render: (_, record: any) =>
                  `${record.belongL1} / ${record.belongL2} / ${record.belongL3}`,
                search: false,
              },
              {
                title: '上游金额',
                dataIndex: 'upstreamAmount',
                valueType: 'money',
                search: false,
              },
              {
                title: '操作',
                valueType: 'option',
                render: () => [
                  <a key="view">详情</a>,
                  <a key="edit">修改状态</a>,
                ],
              },
            ]}
            toolBarRender={() => [<Button key="export">导出</Button>]}
          />
        </Col>
      </Row>
    </PageContainer>
  );
};

export default Ledger;
