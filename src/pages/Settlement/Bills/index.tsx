import { 
  DollarOutlined, 
  CalendarOutlined, 
  ArrowUpOutlined, 
  TeamOutlined, 
  PieChartOutlined,
  ExportOutlined,
  FileTextOutlined
} from '@ant-design/icons';
import {
  PageContainer,
  ProCard,
  ProTable,
  StatisticCard,
} from '@ant-design/pro-components';
import { useModel } from '@umijs/max';
import { useRequest } from 'ahooks';
import { 
  Badge, 
  Button, 
  DatePicker, 
  Space, 
  Tag, 
  Typography, 
  Modal,
  Empty,
  Alert,
  Col,
  Divider,
  Row,
  Statistic,
} from 'antd';
import dayjs from 'dayjs';
import React, { useState } from 'react';

const { Text, Title } = Typography;

const SettlementBills: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const isAdmin = currentUser?.role === 'admin';
  
  const [targetMonth, setTargetMonth] = useState(dayjs().subtract(1, 'month')); // 默认查看上月账单

  // 获取账单数据
  const { data: billData, loading, refresh } = useRequest(async () => {
    const res = await fetch(`/api/settlement/bills?month=${targetMonth.format('YYYY-MM')}`);
    const json = await res.json();
    return json.data;
  }, {
    refreshDeps: [targetMonth],
  });

  // 管理员列定义
  const adminColumns = [
    {
      title: '代理商姓名',
      dataIndex: 'agentName',
      render: (dom: any, record: any) => (
        <Space>
          <Text strong>{dom}</Text>
          <Tag color="cyan">{record.role === 'level2' ? '二级代理' : '三级代理'}</Tag>
        </Space>
      ),
    },
    {
      title: '所属部门/小组',
      dataIndex: 'deptName',
    },
    {
      title: '本月办卡总量',
      dataIndex: 'totalCards',
      render: (dom: any) => <Text>{dom} 张</Text>,
    },
    {
      title: '在网/正常',
      dataIndex: 'activeCards',
      render: (dom: any) => <Badge status="success" text={`${dom} 张`} />,
    },
    {
      title: '异常/停机',
      dataIndex: 'stoppedCards',
      render: (dom: any) => <Badge status="error" text={`${dom} 张`} />,
    },
    {
      title: '应结算佣金',
      dataIndex: 'commission',
      sorter: (a: any, b: any) => a.commission - b.commission,
      render: (dom: any) => (
        <Text type="danger" strong style={{ fontSize: 16 }}>
          ¥ {Number(dom).toFixed(2)}
        </Text>
      ),
    },
    {
      title: '操作',
      valueType: 'option',
      render: () => [
        <a key="view">核销详情</a>,
        <a key="export">导出流水</a>,
      ],
    },
  ];

  // 渲染管理员视图
  const renderAdminView = () => (
    <>
      <ProCard gutter={16} ghost style={{ marginBottom: 16 }}>
        <StatisticCard.Group>
          <StatisticCard
            statistic={{
              title: '本月预计发放',
              value: (billData || []).reduce((acc: number, cur: any) => acc + (cur.commission || 0), 0),
              prefix: '¥',
              precision: 2,
              icon: <DollarOutlined style={{ color: '#ff4d4f' }} />,
            }}
          />
          <StatisticCard
            statistic={{
              title: '待结算代理数',
              value: (billData || []).length,
              icon: <TeamOutlined style={{ color: '#1890ff' }} />,
            }}
          />
          <StatisticCard
            statistic={{
              title: '全网活跃率',
              value: 92.5,
              suffix: '%',
              status: 'success',
              trend: 'up',
              icon: <ArrowUpOutlined style={{ color: '#52c41a' }} />,
            }}
          />
        </StatisticCard.Group>
      </ProCard>

      <ProTable
        headerTitle={
          <Space>
            <Title level={5} style={{ margin: 0 }}>代理商月度佣金汇总</Title>
            <Tag color="blue">{targetMonth.format('YYYY-MM')} 账期</Tag>
          </Space>
        }
        loading={loading}
        dataSource={billData || []}
        columns={adminColumns}
        rowKey="agentId"
        search={false}
        options={{ density: true, fullScreen: true }}
        pagination={{ pageSize: 10 }}
        toolBarRender={() => [
          <Button key="export" icon={<ExportOutlined />}>批量导出账单</Button>
        ]}
      />
    </>
  );

  // 渲染代理商视图
  const renderAgentView = () => {
    if (!billData) return <Empty description="暂无账单数据" />;
    
    return (
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <ProCard 
          title={<Space><FileTextOutlined /> 个人月度收益对账单</Space>} 
          extra={<Tag color="gold">账单已生成</Tag>}
          boxShadow
        >
          <Row gutter={24} style={{ marginBottom: 32 }}>
            <Col span={8}>
              <div style={{ padding: '16px 24px', background: '#fff7e6', borderRadius: 8 }}>
                <Text type="secondary">本月应收金额</Text>
                <div style={{ fontSize: 32, fontWeight: 'bold', color: '#fa8c16', marginTop: 8 }}>
                  ¥ {billData.totalCommission?.toFixed(2)}
                </div>
              </div>
            </Col>
            <Col span={16}>
              <Row gutter={16}>
                <Col span={8}>
                  <Statistic title="办卡总数" value={billData.totalCards} suffix="张" />
                </Col>
                <Col span={8}>
                  <Statistic title="正常在网" value={billData.activeCount} valueStyle={{ color: '#52c41a' }} />
                </Col>
                <Col span={8}>
                  <Statistic title="异常停机" value={billData.stoppedCount} valueStyle={{ color: '#ff4d4f' }} />
                </Col>
              </Row>
            </Col>
          </Row>

          <Divider dashed />
          
          <div style={{ background: '#fafafa', padding: 24, borderRadius: 8 }}>
            <Title level={5}><PieChartOutlined /> 办卡质量分析</Title>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text>正常在网率</Text>
                  <Text>{((billData.activeCount / (billData.totalCards || 1)) * 100).toFixed(1)}%</Text>
                </div>
                <div style={{ height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ 
                    width: `${(billData.activeCount / (billData.totalCards || 1)) * 100}%`, 
                    height: '100%', 
                    background: '#52c41a' 
                  }} />
                </div>
              </div>
              <div style={{ marginLeft: 48, width: 200 }}>
                 <Space direction="vertical" size={4}>
                    <Text type="secondary">提点建议：</Text>
                    <Text style={{ color: '#666' }}>
                      {billData.stoppedCount > 0 ? '⚠️ 注意：部分卡片已停机，请及时督促用户续费。' : '✅ 表现优异：所有卡片均在网，请继续保持。'}
                    </Text>
                 </Space>
              </div>
            </div>
          </div>
        </ProCard>

        <Alert
          message="温馨提示"
          description="每月 5 日前上传对账单后，系统会自动为您结算上月的佣金收益。如对账单金额有疑议，请及时联系上级主管。"
          type="info"
          showIcon
          style={{ marginTop: 24 }}
        />
      </div>
    );
  };

  return (
    <PageContainer
      header={{
        title: '结算账单中心',
        extra: [
          <Space key="picker">
            <span style={{ color: '#666' }}>选择账期：</span>
            <DatePicker 
              picker="month" 
              value={targetMonth} 
              onChange={(val) => val && setTargetMonth(val)} 
              allowClear={false}
            />
          </Space>
        ]
      }}
    >
      {isAdmin ? renderAdminView() : renderAgentView()}
    </PageContainer>
  );
};

export default SettlementBills;
