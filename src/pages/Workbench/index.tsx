import {
  BarChartOutlined,
  CheckCircleOutlined,
  FormOutlined,
  RocketOutlined,
  SettingOutlined,
  TeamOutlined,
  RightOutlined,
  ClockCircleOutlined,
  DollarOutlined,
} from '@ant-design/icons';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Card, Col, Row, Space, Statistic, Typography, List, Tag, Divider } from 'antd';
import React from 'react';
import { history, useModel, useAccess } from 'umi';

const { Title, Text } = Typography;

const Workbench: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const access = useAccess();
  
  const isAdmin = currentUser?.role === 'admin';
  const isLevel1 = currentUser?.role === 'level1';
  const isLevel2 = currentUser?.role === 'level2';
  const { data: stats } = useRequest(async () => {
    const res = await fetch('/api/workbench/stats');
    return res.json();
  });

  const { data: todos } = useRequest(async () => {
    const res = await fetch('/api/workbench/todos');
    return res.json();
  });

  const { data: earnings } = useRequest(async () => {
    const res = await fetch('/api/workbench/earnings');
    return res.json();
  });

  // 根据权限过滤快捷入口
  const paths = React.useMemo(() => {
    const allPaths = [
      { title: '组织管理', icon: <TeamOutlined />, color: '#1890ff', path: '/organization', permission: access.canAgentManage },
      { title: '结算配置', icon: <SettingOutlined />, color: '#722ed1', path: '/settlement/config', permission: access.canSettleConfig },
      { title: '卡片录入', icon: <FormOutlined />, color: '#2f54eb', path: '/ledger/entry', permission: access.canCardEntry },
      { title: '台账管理', icon: <RocketOutlined />, color: '#faad14', path: '/ledger/list', permission: true }, // 所有人都能看
      { title: '月结对账', icon: <BarChartOutlined />, color: '#13c2c2', path: '/settlement/monthly', permission: true }, // 所有人都能看
      { title: '结算账单', icon: <CheckCircleOutlined />, color: '#52c41a', path: '/settlement/bills', permission: true }, // 所有人都能看
    ];
    
    return allPaths.filter(p => p.permission);
  }, [access]);

  return (
    <PageContainer
      header={{
        title: '工作台',
        subTitle: `今天是 ${new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}`,
      }}
    >
      {/* 管理员和一级代理显示待办事项 */}
      {(isAdmin || isLevel1) && (
        <Card 
          title={
            <Space>
              <ClockCircleOutlined style={{ color: '#faad14' }} />
              <span>待办事项</span>
              <Tag color="red">{todos?.data?.length || 0}</Tag>
            </Space>
          }
          style={{ marginBottom: 16 }}
          extra={<a onClick={() => history.push('/settlement/monthly')}>查看全部</a>}
        >
          {todos?.data && todos.data.length > 0 ? (
            <List
              dataSource={todos.data.slice(0, 3)}
              renderItem={(item: any) => (
                <List.Item
                  actions={[
                    <Button 
                      type="link" 
                      size="small"
                      onClick={() => history.push(item.link)}
                    >
                      去处理 <RightOutlined />
                    </Button>
                  ]}
                >
                  <List.Item.Meta
                    title={<Text strong>{item.title}</Text>}
                    description={
                      <Space>
                        <Tag color={item.priority === 'high' ? 'red' : 'default'}>
                          {item.priority === 'high' ? '紧急' : '普通'}
                        </Tag>
                        <Text type="secondary">{item.description}</Text>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '20px 0', color: '#999' }}>
              暂无待办事项
            </div>
          )}
        </Card>
      )}

      {/* 代理显示收益统计 */}
      {!isAdmin && !isLevel1 && (
        <Card 
          title={
            <Space>
              <DollarOutlined style={{ color: '#1890ff' }} />
              <span>收益统计</span>
            </Space>
          }
          extra={<Button type="link" onClick={() => history.push('/settlement/bills')}>查看详情</Button>}
          style={{ marginBottom: 16 }}
        >
          <Row gutter={16}>
            <Col span={12}>
              <Card size="small" style={{ background: '#e6f7ff', border: 'none' }}>
                <Statistic
                  title="本月预计收入"
                  value={earnings?.data?.currentMonth || 0}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#1890ff' }}
                />
              </Card>
            </Col>
            <Col span={12}>
              <Card size="small" style={{ background: '#f6ffed', border: 'none' }}>
                <Statistic
                  title="累计收入"
                  value={earnings?.data?.totalEarnings || 0}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#52c41a' }}
                />
              </Card>
            </Col>
          </Row>
          
          <Divider style={{ margin: '16px 0' }} />
          
          <Row gutter={16}>
            <Col span={8}>
              <Statistic
                title="本月办卡"
                value={earnings?.data?.currentMonthCards || 0}
                suffix="张"
              />
            </Col>
            <Col span={8}>
              <Statistic
                title="上月收入"
                value={earnings?.data?.lastMonth || 0}
                precision={2}
                prefix="¥"
              />
            </Col>
            <Col span={8}>
              <Statistic
                title="月均收入"
                value={earnings?.data?.avgMonth || 0}
                precision={2}
                prefix="¥"
              />
            </Col>
          </Row>
          
          <Divider style={{ margin: '16px 0' }} />
          
          <Row gutter={16} align="middle">
            <Col span={12}>
              <Space>
                <Text type="secondary">团队排名：</Text>
                <Text strong style={{ fontSize: 18, color: '#1890ff' }}>
                  第 {earnings?.data?.ranking || '-'} 名
                </Text>
                {earnings?.data?.ranking <= 3 && earnings?.data?.ranking > 0 && (
                  <Tag color={earnings?.data?.ranking === 1 ? 'gold' : earnings?.data?.ranking === 2 ? 'silver' : 'orange'}>
                    {earnings?.data?.ranking === 1 ? '🏆 冠军' : earnings?.data?.ranking === 2 ? '🥈 亚军' : '🥉 季军'}
                  </Tag>
                )}
              </Space>
            </Col>
            <Col span={12} style={{ textAlign: 'right' }}>
              <Space>
                <Text type="secondary">较上月：</Text>
                <Text 
                  strong 
                  style={{ 
                    color: (earnings?.data?.growthRate || 0) >= 0 ? '#52c41a' : '#ff4d4f',
                    fontSize: 16
                  }}
                >
                  {(earnings?.data?.growthRate || 0) >= 0 ? '+' : ''}{earnings?.data?.growthRate || 0}%
                </Text>
              </Space>
            </Col>
          </Row>
          
          <Divider style={{ margin: '16px 0' }} />
          
          <div style={{ textAlign: 'center' }}>
            <Button type="link" onClick={() => history.push('/ranking')}>
              查看完整排名 <RightOutlined />
            </Button>
          </div>
        </Card>
      )}

      {/* 管理员和一级代理显示统计卡片 */}
      {(isAdmin || isLevel1) && (
        <Row gutter={[16, 16]}>
          {/* 管理员和一级代理显示：待绑定模板数 */}
          {access.canSettleConfig && (
            <Col xs={24} sm={12} md={6}>
              <Card 
                bordered={false} 
                hoverable
                onClick={() => history.push('/settlement/config')}
                style={{ cursor: 'pointer' }}
              >
                <Statistic
                  title="待绑定一级模板数"
                  value={stats?.data?.pendingTemplates}
                  valueStyle={{ color: '#cf1322' }}
                />
              </Card>
            </Col>
          )}
          
          {/* 本月录入卡数 */}
          {access.canCardEntry && (
            <Col xs={24} sm={12} md={6}>
              <Card 
                bordered={false} 
                hoverable
                onClick={() => history.push('/ledger/entry')}
                style={{ cursor: 'pointer' }}
              >
                <Statistic
                  title="本月录入卡数"
                  value={stats?.data?.monthlyCards || 0}
                  valueStyle={{ color: '#1890ff' }}
                  suffix="张"
                />
              </Card>
            </Col>
          )}
          
          {/* 待处理停机卡数 */}
          <Col xs={24} sm={12} md={6}>
            <Card 
              bordered={false}
              hoverable
              onClick={() => history.push('/ledger/list')}
              style={{ cursor: 'pointer' }}
            >
              <Statistic
                title="待处理停机卡数"
                value={stats?.data?.pendingStopCards}
              />
            </Card>
          </Col>
          
          {/* 待跟进返还计划数 */}
          <Col xs={24} sm={12} md={6}>
            <Card 
              bordered={false}
              hoverable
              onClick={() => history.push('/settlement/monthly')}
              style={{ cursor: 'pointer' }}
            >
              <Statistic
                title="待跟进返还计划数"
                value={stats?.data?.pendingReturns}
              />
            </Card>
          </Col>
          
          {/* 本月应发金额 */}
          <Col xs={24} sm={12} md={6}>
            <Card 
              bordered={false}
              hoverable
              onClick={() => history.push('/settlement/bills')}
              style={{ cursor: 'pointer' }}
            >
              <Statistic
                title="本月应发金额"
                value={stats?.data?.monthlyAmount}
                precision={2}
                prefix="¥"
              />
            </Card>
          </Col>
        </Row>
      )}

      <Card title="快捷入口" style={{ marginTop: (isAdmin || isLevel1) ? 16 : 0 }} bordered={false}>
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
                  transition: 'all 0.3s',
                }}
                onClick={() => history.push(p.path)}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = '#e6f7ff';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = '#f5f5f5';
                  e.currentTarget.style.transform = 'translateY(0)';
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

      {/* 操作日志 - 仅管理员和一级代理可见 */}
      {(isAdmin || isLevel1) && (
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} lg={24}>
            <ProTable
              headerTitle="最近操作日志"
              rowKey="id"
              search={false}
              options={false}
              pagination={{ pageSize: 5 }}
              request={async () => {
                const res = await fetch('/api/audit/logs');
                return res.json();
              }}
              columns={[
                { title: '操作人', dataIndex: 'operator', width: 100 },
                { title: '动作', dataIndex: 'action', width: 120 },
                { title: '响应对象', dataIndex: 'target' },
                { title: '时间', dataIndex: 'time', width: 180 },
              ]}
            />
          </Col>
        </Row>
      )}
    </PageContainer>
  );
};

export default Workbench;
