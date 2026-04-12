import {
  BarChartOutlined,
  CheckCircleOutlined,
  FallOutlined,
  FormOutlined,
  RocketOutlined,
  SettingOutlined,
  TeamOutlined,
  RightOutlined,
  ClockCircleOutlined,
  DollarOutlined,
  RiseOutlined,
} from '@ant-design/icons';
import { PageContainer, ProTable } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Alert, Avatar, Button, Card, Col, Descriptions, Grid, List, Modal, Progress, Row, Space, Statistic, Tag, Typography } from 'antd';
import dayjs from 'dayjs';
import React, { useMemo, useState } from 'react';
import { history, useModel, useAccess } from 'umi';

const { Text } = Typography;

const getCurrentPeriodMonths = () => [new Date().toISOString().slice(0, 7)];
const monthInRange = (month: string, startMonth?: string, endMonth?: string) => {
  if (!month || !startMonth || !endMonth) return false;
  return month >= startMonth && month <= endMonth;
};

const formatMetricValue = (metric: 'amount' | 'cards', value: number) => (
  `${metric === 'amount' ? '¥' : ''}${metric === 'amount' ? value.toFixed(2) : value}${metric === 'cards' ? ' 张' : ''}`
);

const Workbench: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const access = useAccess();
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const [rankingDetailVisible, setRankingDetailVisible] = useState(false);
  
  const isAdmin = currentUser?.role === 'admin';
  const isLevel1 = currentUser?.role === 'level1';
  const isLevel2 = currentUser?.role === 'level2';
  const isLevel3 = currentUser?.role === 'level3';
  const canViewRanking = access.canShowRankingView && (isLevel1 || isLevel2 || isLevel3);
  const { data: recentLogs } = useRequest(
    async () => {
      const res = await fetch('/api/workbench/recent-logs');
      return res.json();
    },
    { ready: isAdmin || isLevel1 },
  );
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
  const currentMonthKey = dayjs().format('YYYY-MM');
  const { data: teamSummaryData } = useRequest(
    async () => {
      const res = await fetch(`/api/commission/team-summary?month=${currentMonthKey}`);
      return res.json();
    },
    { ready: isLevel1 || isLevel2 },
  );
  const { data: rankingConfigData } = useRequest(
    async () => {
      const res = await fetch('/api/admin/ranking-config');
      return res.json();
    },
    { ready: canViewRanking },
  );
  const { data: rankingData } = useRequest(
    async () => {
      const res = await fetch('/api/ranking/list?period=month');
      return res.json();
    },
    { ready: canViewRanking },
  );

  const metricCardStyle: React.CSSProperties = {
    height: '100%',
    border: 'none',
    borderRadius: 16,
    boxShadow: 'none',
  };

  const quickEntryCardStyle: React.CSSProperties = {
    display: 'flex',
    minHeight: isMobile ? 108 : 146,
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    textAlign: 'center',
    padding: isMobile ? '14px 8px' : '22px 14px',
    background: '#f7f9fc',
    borderRadius: 16,
    cursor: 'pointer',
    transition: 'all 0.25s ease',
    border: '1px solid #edf2f7',
  };

  const compactStatProps = isMobile
    ? { titleStyle: { fontSize: 12, lineHeight: 1.35 }, valueStyle: { fontSize: 22, lineHeight: 1.1 } }
    : { titleStyle: { fontSize: 14 }, valueStyle: { fontSize: 32 } };
  const rankingConfig = rankingConfigData?.data || { enabled: false, showFullName: false, showDetailData: false };
  const rankingList = Array.isArray(rankingData?.data) ? rankingData.data : [];
  const myRanking = useMemo(
    () => rankingList.find((item: any) => item.userId === currentUser?.userid),
    [rankingList, currentUser?.userid],
  );
  const rankingPosition = myRanking?.rank || earnings?.data?.ranking || 0;
  const openRankingDetail = () => {
    if (myRanking) {
      setRankingDetailVisible(true);
      return;
    }
    history.push('/ranking');
  };
  const rankingAvatarBg =
    rankingPosition === 1 ? '#faad14' : rankingPosition === 2 ? '#8c8c8c' : rankingPosition === 3 ? '#d46b08' : '#1677ff';
  const rankingGrowth = Number(myRanking?.growth ?? earnings?.data?.growthRate ?? 0);
  const teamIncomeStats = useMemo(() => {
    const items = Array.isArray(teamSummaryData?.data?.items) ? teamSummaryData.data.items : [];
    const children = items.filter((item: any) => !item?.isSelf);
    return {
      memberCount: children.length,
      commissionAmount: children.reduce((sum: number, item: any) => sum + Number(item?.commissionAmount || 0), 0),
      totalCards: children.reduce((sum: number, item: any) => sum + Number(item?.totalCards || 0), 0),
      activeCards: children.reduce((sum: number, item: any) => sum + Number(item?.activeCards || 0), 0),
    };
  }, [teamSummaryData]);
  const myPerformanceTarget = React.useMemo(() => {
    if (!rankingConfig?.performanceEnabled || !myRanking?.departmentId) return null;
    const months = getCurrentPeriodMonths();
    const matched = (Array.isArray(rankingConfig.performanceTargets) ? rankingConfig.performanceTargets : []).filter((item: any) => (
      item.enabled !== false
      && Number(item.departmentId) === Number(myRanking.departmentId)
      && months.some((month) => monthInRange(month, String(item.startMonth || item.month || ''), String(item.endMonth || item.month || '')))
    ));
    if (!matched.length) return null;
    const metric = matched[0]?.metric === 'cards' ? 'cards' : 'amount';
    const targetValue = matched.reduce((sum: number, item: any) => sum + Number(item.targetValue || 0), 0);
    const actualValue = metric === 'cards' ? Number(myRanking.cards || 0) : Number(myRanking.amount || 0);
    return {
      metric,
      targetValue,
      actualValue,
      completionRate: targetValue > 0 ? Math.min(100, Math.round((actualValue / targetValue) * 100)) : 0,
      gapValue: Math.max(0, Number((targetValue - actualValue).toFixed(2))),
    };
  }, [myRanking, rankingConfig]);

  // 根据权限过滤快捷入口
  const paths = React.useMemo(() => {
    const allPaths = [
      { title: '组织管理', icon: <TeamOutlined />, color: '#1890ff', path: '/organization', permission: access.canShowOrganization },
      { title: '结算配置', icon: <SettingOutlined />, color: '#722ed1', path: '/settlement/config', permission: access.canShowSettlementConfig },
      { title: '卡片录入', icon: <FormOutlined />, color: '#2f54eb', path: '/ledger/entry', permission: access.canShowLedgerEntry },
      { title: '台账管理', icon: <RocketOutlined />, color: '#faad14', path: '/ledger/list', permission: access.canShowLedgerList },
      { title: '月结对账', icon: <BarChartOutlined />, color: '#13c2c2', path: '/settlement/monthly', permission: access.canShowSettlementMonthly },
      { title: '结算账单', icon: <CheckCircleOutlined />, color: '#52c41a', path: '/settlement/bills', permission: access.canShowSettlementBills },
      { title: '二充管理', icon: <DollarOutlined />, color: '#eb2f96', path: '/settlement/second-charge', permission: access.canShowSettlementSecondCharge },
    ];
    
    return allPaths.filter(p => p.permission);
  }, [access]);

  return (
    <PageContainer
      header={{
        title: '工作台',
        subTitle: `今天是 ${new Date().toLocaleDateString('zh-CN', { year: 'numeric', month: 'long', day: 'numeric' })}`,
      }}
      content={
        isMobile ? (
          <div style={{ color: '#6b7280', fontSize: 13, lineHeight: 1.6 }}>
            这里会根据你的角色展示今天最该处理的团队数据和快捷入口。
          </div>
        ) : undefined
      }
    >
      {/* 管理员待办事项 */}
      {isAdmin && (
        <Card 
          title={
            <Space>
              <ClockCircleOutlined style={{ color: '#faad14' }} />
              <span>待办事项</span>
              <Tag color="red">{todos?.data?.length || 0}</Tag>
            </Space>
          }
          style={{ marginBottom: 16, borderRadius: 24 }}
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

      {/* 代理收益统计 */}
      {(isLevel1 || isLevel2 || isLevel3) && (
        <>
          {myPerformanceTarget && (
            <Alert
              showIcon
              type={myPerformanceTarget.completionRate >= 100 ? 'success' : 'info'}
              style={{ marginBottom: 16, borderRadius: 18 }}
              message="本月业绩提示"
              description={
                <Space size={6} wrap>
                  <Text>
                    已完成
                    <Text strong style={{ color: '#1677ff', marginLeft: 4 }}>
                      {formatMetricValue(myPerformanceTarget.metric, myPerformanceTarget.actualValue)}
                    </Text>
                  </Text>
                  <Text type="secondary">/</Text>
                  <Text>
                    目标
                    <Text strong style={{ marginLeft: 4 }}>
                      {formatMetricValue(myPerformanceTarget.metric, myPerformanceTarget.targetValue)}
                    </Text>
                  </Text>
                  <Tag color={myPerformanceTarget.completionRate >= 100 ? 'success' : 'processing'}>
                    完成 {myPerformanceTarget.completionRate}%
                  </Tag>
                  {myPerformanceTarget.gapValue > 0 && (
                    <Text type="secondary">
                      还差 {formatMetricValue(myPerformanceTarget.metric, myPerformanceTarget.gapValue)}
                    </Text>
                  )}
                </Space>
              }
            />
          )}

          <Card 
            title={
              <Space>
                <DollarOutlined style={{ color: '#1890ff' }} />
                <span>{isLevel3 ? '收益统计' : '我的收入'}</span>
              </Space>
            }
            extra={<Button type="link" size={isMobile ? 'small' : 'middle'} onClick={() => history.push('/settlement/bills')}>查看账单</Button>}
            style={{ marginBottom: 16, borderRadius: 24 }}
          >
            <Row gutter={isMobile ? [8, 8] : [12, 12]}>
              <Col xs={12} sm={12} md={8}>
                <Card size="small" style={{ ...metricCardStyle, background: '#e6f4ff' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                  <Statistic title="本月预计收入" value={earnings?.data?.currentMonth || 0} precision={2} prefix="¥" {...compactStatProps} />
                </Card>
              </Col>
              <Col xs={12} sm={12} md={8}>
                <Card size="small" style={{ ...metricCardStyle, background: '#fff7e6' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                  <Statistic title="累计收入" value={earnings?.data?.totalEarnings || 0} precision={2} prefix="¥" {...compactStatProps} />
                </Card>
              </Col>
              <Col xs={12} sm={12} md={8}>
                <Card size="small" style={{ ...metricCardStyle, background: '#f6ffed' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                  <Statistic title="本月办卡" value={earnings?.data?.currentMonthCards || 0} suffix="张" {...compactStatProps} />
                </Card>
              </Col>
              <Col xs={12} sm={12} md={8}>
                <Card size="small" style={{ ...metricCardStyle, background: '#f9f0ff' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                  <Statistic title="上月收入" value={earnings?.data?.lastMonth || 0} precision={2} prefix="¥" {...compactStatProps} />
                </Card>
              </Col>
              <Col xs={12} sm={12} md={8}>
                <Card size="small" style={{ ...metricCardStyle, background: '#f5f5f5' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                  <Statistic title="月均收入" value={earnings?.data?.avgMonth || 0} precision={2} prefix="¥" {...compactStatProps} />
                </Card>
              </Col>
              <Col xs={12} sm={12} md={8}>
                <Card
                  size="small"
                  hoverable
                  onClick={openRankingDetail}
                  style={{ ...metricCardStyle, background: '#f5f8ff', cursor: 'pointer' }}
                  bodyStyle={{ padding: isMobile ? 12 : 20 }}
                >
                  <Space direction="vertical" size={isMobile ? 6 : 10} style={{ width: '100%' }}>
                    <Space align="center" size={10} style={{ justifyContent: 'space-between', width: '100%' }}>
                      <Text type="secondary" style={{ fontSize: isMobile ? 13 : 14 }}>团队排名</Text>
                      {!isMobile && <Text style={{ color: '#1677ff', fontSize: 13 }}>查看详情</Text>}
                    </Space>
                    <Space align="center" size={isMobile ? 8 : 12}>
                      <Avatar size={isMobile ? 28 : 32} style={{ background: rankingAvatarBg, fontWeight: 700 }}>
                        {rankingPosition || '-'}
                      </Avatar>
                      <Space direction="vertical" size={2}>
                        <Text strong style={{ fontSize: isMobile ? 20 : 28, color: '#1677ff', lineHeight: 1 }}>
                          第 {rankingPosition || '-'} 名
                        </Text>
                        <Text type="secondary" style={{ fontSize: 12 }}>
                          {myRanking ? `本月开卡 ${Number(myRanking.cards || 0)} 张` : '进入查看完整排名'}
                        </Text>
                      </Space>
                    </Space>
                  </Space>
                </Card>
              </Col>
            </Row>
          </Card>

          {(isLevel1 || isLevel2) && (
            <Card
              title={
                <Space>
                  <TeamOutlined style={{ color: '#722ed1' }} />
                  <span>下级收入</span>
                </Space>
              }
              extra={<Button type="link" size={isMobile ? 'small' : 'middle'} onClick={() => history.push('/settlement/bills')}>查看明细</Button>}
              style={{ marginBottom: 16, borderRadius: 24 }}
            >
              <Row gutter={isMobile ? [8, 8] : [12, 12]}>
                <Col xs={12} sm={12} md={6}>
                  <Card size="small" style={{ ...metricCardStyle, background: '#f9f0ff' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                    <Statistic title="下级预计收入" value={teamIncomeStats.commissionAmount} precision={2} prefix="¥" {...compactStatProps} />
                  </Card>
                </Col>
                <Col xs={12} sm={12} md={6}>
                  <Card size="small" style={{ ...metricCardStyle, background: '#f6ffed' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                    <Statistic title="下级办卡" value={teamIncomeStats.totalCards} suffix="张" {...compactStatProps} />
                  </Card>
                </Col>
                <Col xs={12} sm={12} md={6}>
                  <Card size="small" style={{ ...metricCardStyle, background: '#e6f4ff' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                    <Statistic title="下级在网卡" value={teamIncomeStats.activeCards} suffix="张" {...compactStatProps} />
                  </Card>
                </Col>
                <Col xs={12} sm={12} md={6}>
                  <Card size="small" style={{ ...metricCardStyle, background: '#fff7e6' }} bodyStyle={{ padding: isMobile ? 12 : 20 }}>
                    <Statistic title="下级人数" value={teamIncomeStats.memberCount} suffix="人" {...compactStatProps} />
                  </Card>
                </Col>
              </Row>
            </Card>
          )}

          {myPerformanceTarget && (
            <Card
              title={
                <Space>
                  <BarChartOutlined style={{ color: '#1677ff' }} />
                  <span>我的业绩进度</span>
                </Space>
              }
              extra={<Tag color={myPerformanceTarget.completionRate >= 100 ? 'success' : 'processing'}>{myPerformanceTarget.completionRate}%</Tag>}
              style={{ marginBottom: 16, borderRadius: 24 }}
            >
              <Space direction="vertical" size={14} style={{ width: '100%' }}>
                <Progress percent={myPerformanceTarget.completionRate} showInfo={false} strokeColor="#1677ff" trailColor="#edf2ff" />
                <Row gutter={isMobile ? [8, 10] : [16, 12]}>
                  <Col xs={12} md={6}>
                    <div>
                      <Text type="secondary" style={{ fontSize: 12 }}>目标</Text>
                      <div style={{ marginTop: 2 }}>
                        <Text strong>{formatMetricValue(myPerformanceTarget.metric, myPerformanceTarget.targetValue)}</Text>
                      </div>
                    </div>
                  </Col>
                  <Col xs={12} md={6}>
                    <div>
                      <Text type="secondary" style={{ fontSize: 12 }}>已完成</Text>
                      <div style={{ marginTop: 2 }}>
                        <Text strong style={{ color: '#1677ff' }}>{formatMetricValue(myPerformanceTarget.metric, myPerformanceTarget.actualValue)}</Text>
                      </div>
                    </div>
                  </Col>
                  <Col xs={12} md={6}>
                    <div>
                      <Text type="secondary" style={{ fontSize: 12 }}>尚差</Text>
                      <div style={{ marginTop: 2 }}>
                        <Text>{formatMetricValue(myPerformanceTarget.metric, myPerformanceTarget.gapValue)}</Text>
                      </div>
                    </div>
                  </Col>
                  <Col xs={12} md={6}>
                    <div>
                      <Text type="secondary" style={{ fontSize: 12 }}>口径</Text>
                      <div style={{ marginTop: 2 }}>
                        <Text>{myPerformanceTarget.metric === 'amount' ? '按金额' : '按开卡量'}</Text>
                      </div>
                    </div>
                  </Col>
                </Row>
              </Space>
            </Card>
          )}
        </>
      )}

      {/* 管理员统计卡片 */}
      {isAdmin && (
        <Card
          title="本月概览"
          style={{ marginBottom: 16, borderRadius: 24 }}
          bordered={false}
        >
          <Row gutter={isMobile ? [8, 8] : [12, 12]}>
            {/* 管理员和一级代理显示：待绑定模板数 */}
            {access.canSettleConfig && (
              <Col xs={12} sm={12} md={8} lg={4}>
                <Card 
                  size="small"
                  hoverable
                  onClick={() => history.push('/settlement/config')}
                  style={{ ...metricCardStyle, background: '#fff1f0', cursor: 'pointer' }}
                  bodyStyle={{ padding: isMobile ? 12 : 20 }}
                >
                  <Statistic
                    title="待绑定一级模板数"
                    value={stats?.data?.pendingTemplates}
                    {...compactStatProps}
                    valueStyle={{
                      ...(compactStatProps.valueStyle || {}),
                      color: '#cf1322',
                    }}
                  />
                </Card>
              </Col>
            )}
            
            {/* 本月录入卡数 */}
            {access.canCardEntry && (
              <Col xs={12} sm={12} md={8} lg={4}>
                <Card 
                  size="small"
                  hoverable
                  onClick={() => history.push('/ledger/entry')}
                  style={{ ...metricCardStyle, background: '#e6f4ff', cursor: 'pointer' }}
                  bodyStyle={{ padding: isMobile ? 12 : 20 }}
                >
                  <Statistic
                    title="本月录入卡数"
                    value={stats?.data?.monthlyCards || 0}
                    suffix="张"
                    {...compactStatProps}
                    valueStyle={{
                      ...(compactStatProps.valueStyle || {}),
                      color: '#1677ff',
                    }}
                  />
                </Card>
              </Col>
            )}
            
            {/* 待处理停机卡数 */}
            <Col xs={12} sm={12} md={8} lg={4}>
              <Card 
                size="small"
                hoverable
                onClick={() => history.push('/ledger/list')}
                style={{ ...metricCardStyle, background: '#fff7e6', cursor: 'pointer' }}
                bodyStyle={{ padding: isMobile ? 12 : 20 }}
              >
                <Statistic
                  title="待处理停机卡数"
                  value={stats?.data?.pendingStopCards}
                  {...compactStatProps}
                />
              </Card>
            </Col>
            
            {/* 待跟进返还计划数 */}
            <Col xs={12} sm={12} md={8} lg={4}>
              <Card 
                size="small"
                hoverable
                onClick={() => history.push('/settlement/monthly')}
                style={{ ...metricCardStyle, background: '#f6ffed', cursor: 'pointer' }}
                bodyStyle={{ padding: isMobile ? 12 : 20 }}
              >
                <Statistic
                  title="待跟进返还计划数"
                  value={stats?.data?.pendingReturns}
                  {...compactStatProps}
                />
              </Card>
            </Col>
            
            {/* 本月应发金额 */}
            <Col xs={12} sm={12} md={8} lg={4}>
              <Card 
                size="small"
                hoverable
                onClick={() => history.push('/settlement/bills')}
                style={{ ...metricCardStyle, background: '#f9f0ff', cursor: 'pointer' }}
                bodyStyle={{ padding: isMobile ? 12 : 20 }}
              >
                <Statistic
                  title="本月应发金额"
                  value={stats?.data?.monthlyAmount}
                  precision={2}
                  prefix="¥"
                  {...compactStatProps}
                />
              </Card>
            </Col>

            {/* 当前在网卡数 */}
            <Col xs={12} sm={12} md={8} lg={4}>
              <Card
                size="small"
                hoverable
                onClick={() => history.push('/ledger/list')}
                style={{ ...metricCardStyle, background: '#f5f8ff', cursor: 'pointer' }}
                bodyStyle={{ padding: isMobile ? 12 : 20 }}
              >
                <Statistic
                  title="当前在网卡数"
                  value={stats?.data?.activeCards || 0}
                  suffix="张"
                  {...compactStatProps}
                  valueStyle={{
                    ...(compactStatProps.valueStyle || {}),
                    color: '#1677ff',
                  }}
                />
              </Card>
            </Col>
          </Row>
        </Card>
      )}

      <Card title="快捷入口" style={{ marginTop: (isAdmin || isLevel1) ? 16 : 0, borderRadius: 24 }} bordered={false}>
        <Row gutter={[16, 16]}>
          {paths.map((p) => (
            <Col key={p.title} xs={12} sm={8} md={4}>
              <div
                style={quickEntryCardStyle}
                onClick={() => history.push(p.path)}
                onMouseEnter={(e) => {
                  if (isMobile) return;
                  e.currentTarget.style.background = '#eef5ff';
                  e.currentTarget.style.transform = 'translateY(-2px)';
                }}
                onMouseLeave={(e) => {
                  if (isMobile) return;
                  e.currentTarget.style.background = '#f7f9fc';
                  e.currentTarget.style.transform = 'translateY(0)';
                }}
              >
                <div
                  style={{
                    width: isMobile ? 38 : 52,
                    height: isMobile ? 38 : 52,
                    borderRadius: 16,
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: isMobile ? '18px' : '26px',
                    color: p.color,
                    marginBottom: isMobile ? 8 : 10,
                    background: `${p.color}14`,
                  }}
                >
                  {p.icon}
                </div>
                <div style={{ fontSize: isMobile ? 14 : 17, fontWeight: 600, color: '#1f2937' }}>{p.title}</div>
              </div>
            </Col>
          ))}
        </Row>
      </Card>

      {/* 操作日志 - 管理员/一级代理可见 */}
      {(isAdmin || isLevel1) && (
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} lg={24}>
            <ProTable
              headerTitle="最近操作日志"
              rowKey="id"
              search={false}
              options={false}
              pagination={{ pageSize: 5 }}
              dataSource={recentLogs?.data || []}
              columns={[
                { title: '操作人', dataIndex: 'operator', width: 100 },
                { title: '动作', dataIndex: 'action', width: 120 },
                { title: '响应对象', dataIndex: 'target' },
                { title: '时间', dataIndex: 'time', width: 180 },
              ]}
              scroll={{ x: 'max-content' }}
            />
          </Col>
        </Row>
      )}

      <Modal
        title="团队排名详情"
        open={rankingDetailVisible}
        onCancel={() => setRankingDetailVisible(false)}
        footer={
          <Space>
            <Button onClick={() => setRankingDetailVisible(false)}>关闭</Button>
            <Button type="primary" onClick={() => history.push('/ranking')}>
              查看完整排名
            </Button>
          </Space>
        }
        width={isMobile ? '92%' : 560}
      >
        {myRanking ? (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Space align="center" size={12}>
              <Avatar size={40} style={{ background: rankingAvatarBg, fontWeight: 700 }}>
                {rankingPosition}
              </Avatar>
              <Space direction="vertical" size={0}>
                <Text strong style={{ fontSize: 18 }}>
                  第 {rankingPosition} 名
                </Text>
                <Text type="secondary">{myRanking.deptName || '当前团队'}</Text>
              </Space>
            </Space>
            <Descriptions column={2} bordered size="small">
              <Descriptions.Item label="本月业绩">
                <Text strong>{Number(myRanking.cards || 0)} 张</Text>
              </Descriptions.Item>
              <Descriptions.Item label="办卡数量">
                <Text strong>{myRanking.cards || 0} 张</Text>
              </Descriptions.Item>
              <Descriptions.Item label="月均收入">
                <Text strong>¥{Number(earnings?.data?.avgMonth || 0).toFixed(2)}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="上月收入">
                <Text strong>¥{Number(earnings?.data?.lastMonth || 0).toFixed(2)}</Text>
              </Descriptions.Item>
              <Descriptions.Item label="环比变化" span={2}>
                <Space>
                  {rankingGrowth >= 0 ? (
                    <RiseOutlined style={{ color: '#52c41a' }} />
                  ) : (
                    <FallOutlined style={{ color: '#ff4d4f' }} />
                  )}
                  <Text strong style={{ color: rankingGrowth >= 0 ? '#52c41a' : '#ff4d4f' }}>
                    {rankingGrowth >= 0 ? '+' : ''}{rankingGrowth.toFixed(2)}%
                  </Text>
                </Space>
              </Descriptions.Item>
            </Descriptions>
            {rankingConfig.showDetailData && (
              <Card size="small" style={{ background: '#fafcff', borderRadius: 16 }}>
                <Space direction="vertical" size={8} style={{ width: '100%' }}>
                  <Text type="secondary">业绩完成度</Text>
                  <Progress percent={myPerformanceTarget?.completionRate || 0} showInfo />
                  <Space split={<span style={{ color: '#d9d9d9' }}>|</span>} wrap>
                    <Text type="secondary">
                      目标：{myPerformanceTarget ? `${myPerformanceTarget.metric === 'amount' ? '¥' : ''}${myPerformanceTarget.targetValue}${myPerformanceTarget.metric === 'cards' ? ' 张' : ''}` : '未配置'}
                    </Text>
                    <Text type="secondary">
                      差距：{myPerformanceTarget ? `${myPerformanceTarget.metric === 'amount' ? '¥' : ''}${myPerformanceTarget.gapValue}${myPerformanceTarget.metric === 'cards' ? ' 张' : ''}` : '-'}
                    </Text>
                  </Space>
                </Space>
              </Card>
            )}
          </Space>
        ) : (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Text type="secondary">当前工作台已经接到真实排名接口，但这位代理本月还没有可展示的排名明细。</Text>
            <Button type="primary" onClick={() => history.push('/ranking')}>
              去团队排名页
            </Button>
          </Space>
        )}
      </Modal>
    </PageContainer>
  );
};

export default Workbench;
