import {
  BarChartOutlined,
  CheckCircleOutlined,
  FormOutlined,
  RocketOutlined,
  SettingOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Card, Col, Row, Space, Statistic, Typography } from 'antd';
import React from 'react';

const { Title } = Typography;

const Workbench: React.FC = () => {
  const { data: stats } = useRequest(async () => {
    const res = await fetch('/api/workbench/stats');
    return res.json();
  });

  const paths = [
    { title: '组织管理', icon: <TeamOutlined />, color: '#1890ff' },
    { title: '结算配置', icon: <SettingOutlined />, color: '#722ed1' },
    { title: '卡片录入', icon: <FormOutlined />, color: '#2f54eb' },
    { title: '导入状态', icon: <RocketOutlined />, color: '#faad14' },
    { title: '工资核对', icon: <BarChartOutlined />, color: '#13c2c2' },
    { title: '核销月报', icon: <CheckCircleOutlined />, color: '#52c41a' },
  ];

  return (
    <PageContainer>
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false}>
            <Statistic
              title="待绑定一级模板数"
              value={stats?.data?.pendingTemplates}
              valueStyle={{ color: '#cf1322' }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false}>
            <Statistic
              title="待处理停机卡数"
              value={stats?.data?.pendingStopCards}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false}>
            <Statistic
              title="待跟进返还计划数"
              value={stats?.data?.pendingReturns}
            />
          </Card>
        </Col>
        <Col xs={24} sm={12} md={6}>
          <Card bordered={false}>
            <Statistic
              title="本月应发金额"
              value={stats?.data?.monthlyAmount}
              precision={2}
              prefix="¥"
            />
          </Card>
        </Col>
      </Row>

      <Card title="本月工作路径" style={{ marginTop: 16 }} bordered={false}>
        <Row gutter={[16, 16]}>
          {paths.map((p) => (
            <Col key={p.title} xs={12} sm={8} md={4}>
              <div
                style={{
                  textAlign: 'center',
                  padding: '20px 10px',
                  background: '#f5f5f5',
                  borderRadius: '8px',
                  cursor: 'pointer',
                }}
              >
                <div
                  style={{ fontSize: '24px', color: p.color, marginBottom: 8 }}
                >
                  {p.icon}
                </div>
                <div>{p.title}</div>
              </div>
            </Col>
          ))}
        </Row>
      </Card>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24} md={16} lg={18}>
          <ProTable
            headerTitle="最近操作日志"
            rowKey="id"
            search={false}
            options={false}
            request={async () => {
              const res = await fetch('/api/audit/logs');
              return res.json();
            }}
            columns={[
              { title: '操作人', dataIndex: 'operator' },
              { title: '动作', dataIndex: 'action' },
              { title: '响应对象', dataIndex: 'target' },
              { title: '时间', dataIndex: 'time' },
            ]}
          />
        </Col>
        <Col xs={24} md={8} lg={6}>
          <Card title="快捷入口" bordered={false}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button type="primary" block icon={<FormOutlined />}>
                快速录卡
              </Button>
              <Button block icon={<TeamOutlined />}>
                新增用户
              </Button>
              <Button block icon={<SettingOutlined />}>
                导出配置
              </Button>
            </Space>
          </Card>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default Workbench;
