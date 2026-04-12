import {
  RiseOutlined,
  FallOutlined,
  TeamOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Card, List, Avatar, Space, Tag, Typography, Row, Col, Statistic, Empty, Alert, Modal, Descriptions, Progress, Grid } from 'antd';
import React, { useState } from 'react';
import { useModel } from 'umi';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

const buildTargetMonths = (period: 'month' | 'quarter' | 'year') => {
  const now = dayjs();
  if (period === 'year') {
    return Array.from({ length: 12 }, (_, index) => now.startOf('year').add(index, 'month').format('YYYY-MM'));
  }
  if (period === 'quarter') {
    const quarterStartMonth = Math.floor(now.month() / 3) * 3;
    return Array.from({ length: 3 }, (_, index) => now.month(quarterStartMonth).startOf('month').add(index, 'month').format('YYYY-MM'));
  }
  return [now.startOf('month').format('YYYY-MM')];
};

const monthInRange = (month: string, startMonth?: string, endMonth?: string) => {
  if (!month || !startMonth || !endMonth) return false;
  return month >= startMonth && month <= endMonth;
};

const formatTargetValue = (metric: 'amount' | 'cards', value: number) => (
  `${metric === 'amount' ? '¥' : ''}${metric === 'amount' ? value.toFixed(2) : value}${metric === 'cards' ? ' 张' : ''}`
);

const Ranking: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const isAdmin = currentUser?.role === 'admin';
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);

  // 获取排名配置
  const { data: configData } = useRequest(async () => {
    const res = await fetch('/api/admin/ranking-config');
    return res.json();
  });

  const config = configData?.data || { enabled: false, showFullName: false, showDetailData: false };

  const { data: rankingData, loading } = useRequest(async () => {
    const res = await fetch(`/api/ranking/list?period=${period}`);
    return res.json();
  }, { refreshDeps: [period] });

  const rankings = rankingData?.data || [];
  const myRanking = (Array.isArray(rankings) ? rankings : []).find((item: any) => item.userId === currentUser?.userid);

  const resolvePerformanceTarget = (departmentId?: number | null) => {
    if (!config.performanceEnabled || !departmentId) return null;
    const targetMonths = buildTargetMonths(period);
    const matched = (Array.isArray(config.performanceTargets) ? config.performanceTargets : []).filter((item: any) => (
      item.enabled !== false
      && Number(item.departmentId) === Number(departmentId)
      && targetMonths.some((month) => monthInRange(month, String(item.startMonth || item.month || ''), String(item.endMonth || item.month || '')))
    ));
    if (!matched.length) return null;

    const metric = matched[0]?.metric === 'cards' ? 'cards' : 'amount';
    return {
      metric,
      targetValue: matched.reduce((sum: number, item: any) => sum + Number(item.targetValue || 0), 0),
      months: targetMonths,
    };
  };

  const buildPerformanceSummary = (user: any) => {
    const target = resolvePerformanceTarget(user?.departmentId);
    if (!target) return null;
    const actualValue = target.metric === 'cards' ? Number(user?.cards || 0) : Number(user?.amount || 0);
    const completionRate = target.targetValue > 0 ? Math.min(100, Number(((actualValue / target.targetValue) * 100).toFixed(2))) : 0;
    return {
      ...target,
      actualValue,
      completionRate,
      gapValue: Math.max(0, Number((target.targetValue - actualValue).toFixed(2))),
    };
  };

  // 姓名脱敏处理
  const maskName = (name: string) => {
    if (config.showFullName || isAdmin) return name;
    return `${name.charAt(0)}*`;
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return '#faad14';
    if (rank === 2) return '#8c8c8c';
    if (rank === 3) return '#d4380d';
    return '#595959';
  };

  const renderPerformanceCard = (user: any, compact = false) => {
    const summary = buildPerformanceSummary(user);
    if (!summary) return null;

    return (
      <Card
        size="small"
        style={{
          marginBottom: compact ? 12 : 16,
          borderRadius: compact ? 18 : 20,
          background: '#f7fbff',
          border: '1px solid #e6f4ff',
        }}
        bodyStyle={{ padding: compact ? 14 : 18 }}
      >
        <Space direction="vertical" size={compact ? 10 : 12} style={{ width: '100%' }}>
          <Space align="center" style={{ justifyContent: 'space-between', width: '100%' }}>
            <Text strong style={{ fontSize: compact ? 15 : 16 }}>我的业绩进度</Text>
            <Tag color={summary.completionRate >= 100 ? 'success' : 'processing'}>
              完成 {summary.completionRate}%
            </Tag>
          </Space>
          <Progress percent={summary.completionRate} showInfo={false} strokeColor="#1677ff" trailColor="#edf2ff" />
          <Row gutter={[12, 10]}>
            <Col xs={12}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>目标</Text>
                <div style={{ marginTop: 2 }}>
                  <Text strong>{formatTargetValue(summary.metric, summary.targetValue)}</Text>
                </div>
              </div>
            </Col>
            <Col xs={12}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>实际完成</Text>
                <div style={{ marginTop: 2 }}>
                  <Text strong style={{ color: '#1677ff' }}>{formatTargetValue(summary.metric, summary.actualValue)}</Text>
                </div>
              </div>
            </Col>
            <Col xs={12}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>考核口径</Text>
                <div style={{ marginTop: 2 }}>
                  <Text>{summary.metric === 'amount' ? '按金额' : '按开卡量'}</Text>
                </div>
              </div>
            </Col>
            <Col xs={12}>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>尚差</Text>
                <div style={{ marginTop: 2 }}>
                  <Text>{formatTargetValue(summary.metric, summary.gapValue)}</Text>
                </div>
              </div>
            </Col>
          </Row>
        </Space>
      </Card>
    );
  };

  return (
    <PageContainer
      header={{
        title: '团队排名',
        subTitle: `${dayjs().format('YYYY年MM月')} 业绩排行榜`,
      }}
      tabList={[
        { tab: '本月排名', key: 'month' },
        { tab: '本季排名', key: 'quarter' },
        { tab: '年度排名', key: 'year' },
      ]}
      tabActiveKey={period}
      onTabChange={(key) => setPeriod(key as any)}
    >
      {/* 排名功能未开启提示 */}
      {!config.enabled && !isAdmin && (
        <Card>
          <Empty
            description="团队排名功能暂未开启"
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </Card>
      )}

      {(config.enabled || isAdmin) && (
        <>
          {/* 管理员提示 */}
          {isAdmin && !config.enabled && (
            <Alert
              message="排名功能未开启"
              description="当前排名功能未对代理开放，您可以在系统管理 > 排名配置中开启此功能"
              type="warning"
              showIcon
              closable
              style={{ marginBottom: 16 }}
            />
          )}

          {/* 我的排名卡片 - 非管理员显示 */}
          {!isAdmin && myRanking && (
            <Card 
              style={{ marginBottom: 12, borderRadius: 24 }}
              bodyStyle={{ padding: isMobile ? 14 : 24 }}
            >
              <Row gutter={isMobile ? [12, 12] : [24, 24]} align="middle">
                <Col xs={24} md={6} style={{ textAlign: isMobile ? 'left' : 'center' }}>
                  <Space align="center" size={12}>
                  <Avatar
                    size={isMobile ? 44 : 56}
                    style={{
                      background: '#f5f8ff',
                      color: getRankColor(myRanking.rank),
                      border: `1px solid ${getRankColor(myRanking.rank)}22`,
                      fontSize: isMobile ? 18 : 24,
                      fontWeight: 700,
                    }}
                  >
                    {myRanking.rank}
                  </Avatar>
                    <div>
                      <Text type="secondary" style={{ fontSize: 12 }}>我的排名</Text>
                      <div>
                        <Text strong style={{ fontSize: isMobile ? 18 : 22 }}>第 {myRanking.rank} 名</Text>
                      </div>
                    </div>
                  </Space>
                </Col>
                <Col xs={24} md={18}>
                  <Row gutter={isMobile ? [8, 8] : [16, 16]}>
                    {config.showDetailData && (
                      <>
                        <Col xs={8} md={8}>
                          <Statistic
                            title="本期开卡"
                            value={myRanking.cards}
                            suffix="张"
                            valueStyle={{ color: '#1677ff', fontSize: isMobile ? 18 : 24 }}
                          />
                        </Col>
                        <Col xs={8} md={8}>
                          <Statistic
                            title="所属团队"
                            value={myRanking.deptName || '-'}
                            valueStyle={{ color: '#1f1f1f', fontSize: isMobile ? 15 : 18 }}
                            formatter={(value) => <span>{String(value)}</span>}
                          />
                        </Col>
                        <Col xs={8} md={8}>
                          <Statistic
                            title="环比增长"
                            value={myRanking.growth}
                            suffix="%"
                            prefix={myRanking.growth >= 0 ? <RiseOutlined /> : <FallOutlined />}
                            valueStyle={{ color: myRanking.growth >= 0 ? '#95de64' : '#ff7875', fontSize: isMobile ? 18 : 24 }}
                          />
                        </Col>
                      </>
                    )}
                    {!config.showDetailData && (
                      <Col span={24}>
                        <div style={{ textAlign: isMobile ? 'left' : 'center' }}>
                          <Text style={{ fontSize: isMobile ? 16 : 18 }}>
                            您当前排名第 {myRanking.rank} 名，本期开卡 {myRanking.cards} 张
                          </Text>
                        </div>
                      </Col>
                    )}
                  </Row>
                </Col>
              </Row>
            </Card>
          )}

          {!isAdmin && myRanking && renderPerformanceCard(myRanking, isMobile)}

          {/* 前三名展示 - 仅在显示详细数据时展示 */}
          {config.showDetailData && rankings.length >= 3 && (
            <Row gutter={isMobile ? [10, 10] : [16, 16]} style={{ marginBottom: 12 }}>
              {/* 第二名 */}
              <Col xs={24} sm={12} md={8}>
                <Card 
                  hoverable
                  style={{ 
                    borderRadius: 24,
                    border: '1px solid #f0f0f0',
                  }}
                  bodyStyle={{ padding: isMobile ? 14 : 24 }}
                >
                  <Space direction={isMobile ? 'horizontal' : 'vertical'} size={isMobile ? 12 : 10} style={{ width: '100%', alignItems: isMobile ? 'flex-start' : 'center' }}>
                    <Avatar size={isMobile ? 38 : 48} style={{ background: '#f5f5f5', color: '#8c8c8c', fontWeight: 700, flexShrink: 0 }}>
                      2
                    </Avatar>
                    <div style={{ flex: 1, minWidth: 0, textAlign: isMobile ? 'left' : 'center' }}>
                      <Title level={isMobile ? 5 : 4} ellipsis={{ tooltip: rankings[1]?.name }} style={{ margin: 0, fontSize: isMobile ? 20 : undefined }}>
                        {maskName(rankings[1]?.name)}
                      </Title>
                      <Text type="secondary" style={{ fontSize: isMobile ? 12 : 14 }}>{rankings[1]?.deptName}</Text>
                      <div style={{ marginTop: isMobile ? 8 : 12 }}>
                        <Text strong style={{ fontSize: isMobile ? 20 : 24, color: '#1f1f1f' }}>
                          {Number(rankings[1]?.cards || 0)} 张
                        </Text>
                      </div>
                    </div>
                  </Space>
                </Card>
              </Col>

              {/* 第一名 */}
              <Col xs={24} sm={12} md={8}>
                <Card 
                  hoverable
                  style={{ 
                    borderRadius: 24,
                    border: '1px solid #ffe7ba',
                  }}
                  bodyStyle={{ padding: isMobile ? 14 : 24 }}
                >
                  <Space direction={isMobile ? 'horizontal' : 'vertical'} size={isMobile ? 12 : 10} style={{ width: '100%', alignItems: isMobile ? 'flex-start' : 'center' }}>
                    <Avatar size={isMobile ? 42 : 56} style={{ background: '#fff7e6', color: '#d48806', fontWeight: 700, flexShrink: 0 }}>
                      1
                    </Avatar>
                    <div style={{ flex: 1, minWidth: 0, textAlign: isMobile ? 'left' : 'center' }}>
                      <div style={{ marginBottom: 6 }}>
                        <Tag color="gold">TOP 1</Tag>
                      </div>
                      <Title level={isMobile ? 5 : 3} ellipsis={{ tooltip: rankings[0]?.name }} style={{ margin: 0, color: '#d48806', fontSize: isMobile ? 20 : undefined }}>
                        {maskName(rankings[0]?.name)}
                      </Title>
                      <Text type="secondary" style={{ fontSize: isMobile ? 12 : 14 }}>{rankings[0]?.deptName}</Text>
                      <div style={{ marginTop: isMobile ? 8 : 12 }}>
                        <Text strong style={{ color: '#d48806', fontSize: isMobile ? 22 : 28 }}>
                          {Number(rankings[0]?.cards || 0)} 张
                        </Text>
                      </div>
                    </div>
                  </Space>
                </Card>
              </Col>

              {/* 第三名 */}
              <Col xs={24} md={8}>
                <Card 
                  hoverable
                  style={{ 
                    borderRadius: 24,
                    border: '1px solid #f0f0f0',
                  }}
                  bodyStyle={{ padding: isMobile ? 14 : 24 }}
                >
                  <Space direction={isMobile ? 'horizontal' : 'vertical'} size={isMobile ? 12 : 10} style={{ width: '100%', alignItems: isMobile ? 'flex-start' : 'center' }}>
                    <Avatar size={isMobile ? 38 : 48} style={{ background: '#fff2e8', color: '#d46b08', fontWeight: 700, flexShrink: 0 }}>
                      3
                    </Avatar>
                    <div style={{ flex: 1, minWidth: 0, textAlign: isMobile ? 'left' : 'center' }}>
                      <Title level={isMobile ? 5 : 4} ellipsis={{ tooltip: rankings[2]?.name }} style={{ margin: 0, fontSize: isMobile ? 20 : undefined }}>
                        {maskName(rankings[2]?.name)}
                      </Title>
                      <Text type="secondary" style={{ fontSize: isMobile ? 12 : 14 }}>{rankings[2]?.deptName}</Text>
                      <div style={{ marginTop: isMobile ? 8 : 12 }}>
                        <Text strong style={{ fontSize: isMobile ? 20 : 24, color: '#1f1f1f' }}>
                          {Number(rankings[2]?.cards || 0)} 张
                        </Text>
                      </div>
                    </div>
                  </Space>
                </Card>
              </Col>
            </Row>
          )}

          {/* 完整排名列表 */}
          <Card title={<Space><BarChartOutlined /> 完整排名</Space>} bordered={false}>
            {rankings.length > 0 ? (
              <List
                dataSource={rankings}
                loading={loading}
                renderItem={(item: any) => {
                  const isCurrentUser = item.userId === currentUser?.userid;
                  return (
                    <List.Item
                      style={{
                        background: isCurrentUser ? '#e6f7ff' : 'transparent',
                        padding: isMobile ? '10px 12px' : '12px 16px',
                        borderRadius: 16,
                        marginBottom: isMobile ? 6 : 8,
                        cursor: config.showDetailData || isAdmin ? 'pointer' : 'default',
                      }}
                      onClick={() => {
                        if (config.showDetailData || isAdmin) {
                          setSelectedUser(item);
                          setDetailVisible(true);
                        }
                      }}
                    >
                      <List.Item.Meta
                        avatar={
                          <Avatar 
                            size={isMobile ? 40 : 48}
                            style={{ 
                              background: getRankColor(item.rank),
                              fontSize: isMobile ? 16 : 20,
                              fontWeight: 'bold'
                            }}
                          >
                            {item.rank}
                          </Avatar>
                        }
                        title={
                          <Space size={6} wrap>
                            <Text strong style={{ fontSize: isMobile ? 14 : 16 }}>{maskName(item.name)}</Text>
                            {isCurrentUser && <Tag color="blue">我</Tag>}
                            {item.rank <= 3 && (
                              <Tag color={item.rank === 1 ? 'gold' : item.rank === 2 ? 'default' : 'orange'}>
                                TOP {item.rank}
                              </Tag>
                            )}
                          </Space>
                        }
                        description={
                          config.showDetailData ? (
                            <Space size={isMobile ? 10 : 'large'} wrap>
                              <Space size={4}>
                                <TeamOutlined />
                                <Text type="secondary">{item.deptName}</Text>
                              </Space>
                              <Text type="secondary">开卡 {item.cards} 张</Text>
                            </Space>
                          ) : (
                            <Text type="secondary">{item.deptName}</Text>
                          )
                        }
                      />
                      {config.showDetailData && (
                        <div style={{ textAlign: 'right', minWidth: isMobile ? 82 : 100 }}>
                          <div>
                            <Text strong style={{ fontSize: isMobile ? 18 : 22, color: '#1677ff' }}>
                              {item.cards}
                            </Text>
                            <Text type="secondary" style={{ marginLeft: 4 }}>张</Text>
                          </div>
                          <div style={{ marginTop: 4 }}>
                            <Space size={4}>
                              {item.growth >= 0 ? (
                                <RiseOutlined style={{ color: '#52c41a' }} />
                              ) : (
                                <FallOutlined style={{ color: '#ff4d4f' }} />
                              )}
                              <Text 
                                style={{ 
                                  color: item.growth >= 0 ? '#52c41a' : '#ff4d4f',
                                  fontSize: isMobile ? 12 : 14
                                }}
                              >
                                {item.growth >= 0 ? '+' : ''}{item.growth}%
                              </Text>
                            </Space>
                          </div>
                        </div>
                      )}
                    </List.Item>
                  );
                }}
              />
            ) : (
              <Empty description="暂无排名数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
            )}
          </Card>

          {/* 详情Modal */}
          <Modal
            title={
              <Space>
                <Avatar 
                  size={32}
                  style={{ 
                    background: getRankColor(selectedUser?.rank || 0),
                    fontSize: 16,
                    fontWeight: 'bold'
                  }}
                >
                  {selectedUser?.rank || '-'}
                </Avatar>
                <span>{maskName(selectedUser?.name || '')} 的排名详情</span>
                {selectedUser?.rank <= 3 && (
                  <Tag color={selectedUser?.rank === 1 ? 'gold' : selectedUser?.rank === 2 ? 'default' : 'orange'}>
                    TOP {selectedUser?.rank}
                  </Tag>
                )}
              </Space>
            }
            open={detailVisible}
            onCancel={() => setDetailVisible(false)}
            footer={null}
            width={isMobile ? '94%' : 600}
          >
            {selectedUser && (
              <>
                {(isAdmin || selectedUser.userId === currentUser?.userid) && renderPerformanceCard(selectedUser)}

                <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
                  <Descriptions.Item label="排名">{selectedUser.rank}</Descriptions.Item>
                  <Descriptions.Item label="所属部门">{selectedUser.deptName}</Descriptions.Item>
                  <Descriptions.Item label="本期开卡">
                    <Text strong>{selectedUser.cards} 张</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="排名口径">
                    <Text strong>按开卡量</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="环比增长" span={2}>
                    <Space>
                      {selectedUser.growth >= 0 ? (
                        <RiseOutlined style={{ color: '#52c41a' }} />
                      ) : (
                        <FallOutlined style={{ color: '#ff4d4f' }} />
                      )}
                      <Text 
                        strong
                        style={{ 
                          color: selectedUser.growth >= 0 ? '#52c41a' : '#ff4d4f',
                        }}
                      >
                        {selectedUser.growth >= 0 ? '+' : ''}{selectedUser.growth}%
                      </Text>
                    </Space>
                  </Descriptions.Item>
                </Descriptions>

                {!isAdmin && selectedUser.userId !== currentUser?.userid && (
                  <Alert
                    style={{ marginBottom: 16 }}
                    message="仅展示排名信息"
                    description="代理前台不展示其他成员的业绩目标和完成进度。"
                    type="info"
                    showIcon
                  />
                )}

                {!buildPerformanceSummary(selectedUser) && selectedUser.userId === currentUser?.userid && (
                  <Alert
                    style={{ marginBottom: 16 }}
                    message="当前部门还没有配置业绩目标"
                    description="你可以在系统管理 > 排名配置里按部门、按月设置金额或开卡量目标。"
                    type="info"
                    showIcon
                  />
                )}

                <Alert
                  message="数据说明"
                  description={`当前展示的是${period === 'month' ? '本月' : period === 'quarter' ? '本季度' : '本年度'}的业绩数据，数据每日更新。`}
                  type="info"
                  showIcon
                />
              </>
            )}
          </Modal>
        </>
      )}
    </PageContainer>
  );
};

export default Ranking;
