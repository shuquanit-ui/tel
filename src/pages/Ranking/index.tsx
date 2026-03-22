import {
  RiseOutlined,
  FallOutlined,
  TeamOutlined,
  DollarOutlined,
  CrownOutlined,
  BarChartOutlined,
} from '@ant-design/icons';
import { PageContainer } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Card, List, Avatar, Space, Tag, Typography, Row, Col, Statistic, Empty, Alert, Modal, Descriptions, Progress } from 'antd';
import React, { useState } from 'react';
import { useModel } from 'umi';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

const Ranking: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const isAdmin = currentUser?.role === 'admin';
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
  const myRanking = rankings.find((item: any) => item.userId === currentUser?.userid);

  // 姓名脱敏处理
  const maskName = (name: string) => {
    if (config.showFullName || isAdmin) return name;
    return name.charAt(0) + '*';
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return '🏆';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return rank;
  };

  const getRankColor = (rank: number) => {
    if (rank === 1) return '#faad14';
    if (rank === 2) return '#8c8c8c';
    if (rank === 3) return '#d4380d';
    return '#595959';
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
              style={{ marginBottom: 16, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
              bordered={false}
            >
              <Row gutter={24} align="middle">
                <Col span={6} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 48, color: '#fff' }}>
                    {getRankIcon(myRanking.rank)}
                  </div>
                  <Text style={{ color: '#fff', fontSize: 16 }}>我的排名</Text>
                </Col>
                <Col span={18}>
                  <Row gutter={16}>
                    {config.showDetailData && (
                      <>
                        <Col span={8}>
                          <Statistic
                            title={<span style={{ color: 'rgba(255,255,255,0.85)' }}>本期业绩</span>}
                            value={myRanking.amount}
                            precision={2}
                            prefix="¥"
                            valueStyle={{ color: '#fff' }}
                          />
                        </Col>
                        <Col span={8}>
                          <Statistic
                            title={<span style={{ color: 'rgba(255,255,255,0.85)' }}>办卡数量</span>}
                            value={myRanking.cards}
                            suffix="张"
                            valueStyle={{ color: '#fff' }}
                          />
                        </Col>
                        <Col span={8}>
                          <Statistic
                            title={<span style={{ color: 'rgba(255,255,255,0.85)' }}>环比增长</span>}
                            value={myRanking.growth}
                            suffix="%"
                            prefix={myRanking.growth >= 0 ? <RiseOutlined /> : <FallOutlined />}
                            valueStyle={{ color: myRanking.growth >= 0 ? '#95de64' : '#ff7875' }}
                          />
                        </Col>
                      </>
                    )}
                    {!config.showDetailData && (
                      <Col span={24}>
                        <div style={{ textAlign: 'center' }}>
                          <Text style={{ color: '#fff', fontSize: 18 }}>
                            您当前排名第 {myRanking.rank} 名
                          </Text>
                        </div>
                      </Col>
                    )}
                  </Row>
                </Col>
              </Row>
            </Card>
          )}

          {/* 前三名展示 - 仅在显示详细数据时展示 */}
          {config.showDetailData && rankings.length >= 3 && (
            <Row gutter={16} style={{ marginBottom: 16 }}>
              {/* 第二名 */}
              <Col xs={24} md={8}>
                <Card 
                  hoverable
                  style={{ 
                    textAlign: 'center',
                    background: 'linear-gradient(135deg, #e0e0e0 0%, #bdbdbd 100%)',
                    border: 'none'
                  }}
                >
                  <div style={{ fontSize: 40, marginBottom: 8 }}>🥈</div>
                  <Title level={4} style={{ margin: 0, color: '#fff' }}>{maskName(rankings[1]?.name)}</Title>
                  <Text style={{ color: 'rgba(255,255,255,0.85)' }}>{rankings[1]?.deptName}</Text>
                  <div style={{ marginTop: 16 }}>
                    <Statistic
                      value={rankings[1]?.amount}
                      precision={2}
                      prefix="¥"
                      valueStyle={{ color: '#fff', fontSize: 24 }}
                    />
                    <Text style={{ color: 'rgba(255,255,255,0.85)' }}>{rankings[1]?.cards} 张</Text>
                  </div>
                </Card>
              </Col>

              {/* 第一名 */}
              <Col xs={24} md={8}>
                <Card 
                  hoverable
                  style={{ 
                    textAlign: 'center',
                    background: 'linear-gradient(135deg, #ffd700 0%, #ffed4e 100%)',
                    border: 'none',
                    transform: 'scale(1.05)',
                    boxShadow: '0 8px 16px rgba(255, 215, 0, 0.3)'
                  }}
                >
                  <div style={{ fontSize: 48, marginBottom: 8 }}>
                    <CrownOutlined style={{ color: '#d4380d' }} />
                  </div>
                  <Title level={3} style={{ margin: 0, color: '#d4380d' }}>{maskName(rankings[0]?.name)}</Title>
                  <Text style={{ color: '#8c6e00', fontWeight: 'bold' }}>{rankings[0]?.deptName}</Text>
                  <div style={{ marginTop: 16 }}>
                    <Statistic
                      value={rankings[0]?.amount}
                      precision={2}
                      prefix="¥"
                      valueStyle={{ color: '#d4380d', fontSize: 28, fontWeight: 'bold' }}
                    />
                    <Text style={{ color: '#8c6e00', fontWeight: 'bold' }}>{rankings[0]?.cards} 张</Text>
                  </div>
                </Card>
              </Col>

              {/* 第三名 */}
              <Col xs={24} md={8}>
                <Card 
                  hoverable
                  style={{ 
                    textAlign: 'center',
                    background: 'linear-gradient(135deg, #cd7f32 0%, #b87333 100%)',
                    border: 'none'
                  }}
                >
                  <div style={{ fontSize: 40, marginBottom: 8 }}>🥉</div>
                  <Title level={4} style={{ margin: 0, color: '#fff' }}>{maskName(rankings[2]?.name)}</Title>
                  <Text style={{ color: 'rgba(255,255,255,0.85)' }}>{rankings[2]?.deptName}</Text>
                  <div style={{ marginTop: 16 }}>
                    <Statistic
                      value={rankings[2]?.amount}
                      precision={2}
                      prefix="¥"
                      valueStyle={{ color: '#fff', fontSize: 24 }}
                    />
                    <Text style={{ color: 'rgba(255,255,255,0.85)' }}>{rankings[2]?.cards} 张</Text>
                  </div>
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
                        padding: '12px 16px',
                        borderRadius: 8,
                        marginBottom: 8,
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
                            size={48}
                            style={{ 
                              background: getRankColor(item.rank),
                              fontSize: 20,
                              fontWeight: 'bold'
                            }}
                          >
                            {getRankIcon(item.rank)}
                          </Avatar>
                        }
                        title={
                          <Space>
                            <Text strong style={{ fontSize: 16 }}>{maskName(item.name)}</Text>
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
                            <Space size="large">
                              <Space>
                                <TeamOutlined />
                                <Text type="secondary">{item.deptName}</Text>
                              </Space>
                              <Space>
                                <DollarOutlined />
                                <Text type="secondary">办卡 {item.cards} 张</Text>
                              </Space>
                            </Space>
                          ) : (
                            <Text type="secondary">{item.deptName}</Text>
                          )
                        }
                      />
                      {config.showDetailData && (
                        <div style={{ textAlign: 'right' }}>
                          <div>
                            <Text strong style={{ fontSize: 20, color: '#1890ff' }}>
                              ¥{item.amount.toFixed(2)}
                            </Text>
                          </div>
                          <div style={{ marginTop: 4 }}>
                            <Space>
                              {item.growth >= 0 ? (
                                <RiseOutlined style={{ color: '#52c41a' }} />
                              ) : (
                                <FallOutlined style={{ color: '#ff4d4f' }} />
                              )}
                              <Text 
                                style={{ 
                                  color: item.growth >= 0 ? '#52c41a' : '#ff4d4f',
                                  fontSize: 14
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
                  {getRankIcon(selectedUser?.rank || 0)}
                </Avatar>
                <span>{maskName(selectedUser?.name || '')} 的业绩详情</span>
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
            width={600}
          >
            {selectedUser && (
              <>
                <Descriptions column={2} bordered size="small" style={{ marginBottom: 16 }}>
                  <Descriptions.Item label="排名">{selectedUser.rank}</Descriptions.Item>
                  <Descriptions.Item label="所属部门">{selectedUser.deptName}</Descriptions.Item>
                  <Descriptions.Item label="本期业绩">
                    <Text strong type="danger">¥{selectedUser.amount.toFixed(2)}</Text>
                  </Descriptions.Item>
                  <Descriptions.Item label="办卡数量">
                    <Text strong>{selectedUser.cards} 张</Text>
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

                <Card size="small" title="业绩趋势" style={{ marginBottom: 16 }}>
                  <div style={{ marginBottom: 8 }}>
                    <Text type="secondary">完成度：</Text>
                    <Progress 
                      percent={Math.min(100, (selectedUser.amount / 20000) * 100)} 
                      strokeColor={{
                        '0%': '#108ee9',
                        '100%': '#87d068',
                      }}
                    />
                  </div>
                  <Row gutter={16}>
                    <Col span={12}>
                      <Statistic
                        title="目标业绩"
                        value={20000}
                        prefix="¥"
                        valueStyle={{ fontSize: 16 }}
                      />
                    </Col>
                    <Col span={12}>
                      <Statistic
                        title="差距"
                        value={Math.max(0, 20000 - selectedUser.amount)}
                        prefix="¥"
                        valueStyle={{ fontSize: 16, color: '#ff4d4f' }}
                      />
                    </Col>
                  </Row>
                </Card>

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
