import {
  DollarOutlined,
  CalendarOutlined,
  ArrowUpOutlined,
  TeamOutlined,
  PieChartOutlined,
  ExportOutlined,
  FileTextOutlined,
  BlockOutlined, // Added BlockOutlined
} from '@ant-design/icons';
import {
  PageContainer,
  ProCard,
  ProTable,
  StatisticCard,
} from '@ant-design/pro-components';
import { useAccess, useModel } from '@umijs/max';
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
  message,
  Card,
  Popconfirm,
} from 'antd';
import dayjs from 'dayjs';
import React, { useState } from 'react';

const { Text, Title } = Typography;

const SettlementBills: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const access = useAccess();
  const isAdmin = currentUser?.role === 'admin';
  
  // 视图模式: list (看板列表) | detail (账单明细)
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');
  const [targetMonth, setTargetMonth] = useState(dayjs());

  // 获取月度汇总列表
  const { data: summaryData, loading: summaryLoading, refresh: refreshSummary } = useRequest(async () => {
    const res = await fetch('/api/settlement/bill-summary-list');
    const json = await res.json();
    return json.data || [];
  });

  // 获取账单数据 (明细)
  const { data: billData, loading, refresh } = useRequest(async () => {
    if (viewMode !== 'detail') return null;
    const res = await fetch(`/api/settlement/bills?month=${targetMonth.format('YYYY-MM')}`);
    const json = await res.json();
    return {
      list: json.data,
      message: json.message
    };
  }, { refreshDeps: [targetMonth, viewMode] });
  
  const billList = billData?.list;
  const billMessage = billData?.message;
  
  // 用于导出的当前视图数据
  const [currentDataSource, setCurrentDataSource] = useState<any[]>([]);
  
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<any>(null);

  // 获取归档记录
  const { data: archivedMonths = [], refresh: refreshArchived } = useRequest(async () => {
    const res = await fetch('/api/settlement/bill-archived-months');
    const json = await res.json();
    return json.data || [];
  });

  // 获取明细数据 (模拟)
  const { data: detailData, loading: detailLoading, run: fetchDetail } = useRequest(async (agentId: string) => {
    const res = await fetch(`/api/settlement/bill-detail?agentId=${agentId}&month=${targetMonth.format('YYYY-MM')}`);
    return res.json();
  }, { manual: true });

  const handleShowDetail = (record: any) => {
    setCurrentRow(record);
    setDetailVisible(true);
    fetchDetail(record.agentId);
  };

  const handleMarkSettled = async (record: any) => {
    try {
      await fetch('/api/settlement/mark-settled', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: record.agentId, month: targetMonth.format('YYYY-MM') }),
      });
      message.success(`代理商 ${record.agentName} 结算标记成功`);
      refresh();
    } catch (e) {
      message.error('操作失败');
    }
  };

  const handleExportFlow = (record: any) => {
    message.loading({ content: `正在生成 ${record.agentName} 的导出订单...`, key: 'export' });
    setTimeout(() => {
        const csvContent = "data:text/csv;charset=utf-8,\uFEFF卡号,姓名,归属,账期,状态,佣金金额\n13859298340,维尼,上海团队,2026-02,在网,¥ 10.00\n18800000002,李四,上海团队,2026-02,在网,¥ 4.00\n";
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `${record.agentName}_${targetMonth.format('YYYYMM')}_结算流水.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        message.success({ content: '导出完成', key: 'export' });
    }, 1000);
  };

  const handleBatchExport = () => {
    if (!currentDataSource.length) {
      message.warning('当前列表无数据可供导出');
      return;
    }
    message.loading({ content: '正在生成财务对账分润单...', key: 'batch_export' });
    
    setTimeout(() => {
        const headers = ['账期', '收款姓名', '所属部门', '银行卡号', '应发金额(元)', '结算状态', '核销日期'];
        const csvRows = currentDataSource.map(item => [
          targetMonth.format('YYYY-MM'),
          item.agentName,
          item.deptName,
          `6228${Math.floor(Math.random() * 1000000000000)}`, // 模拟卡号
          item.commission.toFixed(2),
          item.settleStatus === 'settled' ? '已核销' : '核算中',
          item.settleStatus === 'settled' ? dayjs().format('YYYY-MM-DD') : '-'
        ].join(','));
        
        const csvContent = "\uFEFF" + [headers.join(','), ...csvRows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `财务对账单_${targetMonth.format('YYYYMM')}_${dayjs().format('HHmmss')}.csv`;
        link.click();
        
        message.success({ content: '导出成功，请发送给财务进行打款。', key: 'batch_export' });
    }, 1200);
  };

  const handleArchiveMonth = async (m?: string) => {
    const targetM = m || targetMonth.format('YYYY-MM');
    try {
      await fetch('/api/settlement/archive-month-bills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month: targetM }),
      });
      message.success(`${targetM} 账单已成功归档`);
      refreshArchived();
      refreshSummary();
      if (viewMode === 'detail') refresh();
    } catch (e) {
      message.error('归档失败');
    }
  };

  // 管理员列定义 (明细页)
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
      valueType: 'select',
      valueEnum: {
        '总公司': { text: '总公司' },
        '华东大区': { text: '华东大区' },
        '总部': { text: '一级部门 - 总部' },
        '上海团队': { text: '二级部门 - 上海团队' },
        '杭州团队': { text: '二级部门 - 杭州团队' },
      }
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
      align: 'right' as const,
      render: (val: any) => <Text type="danger" strong>¥ {(val || 0).toFixed(2)}</Text>,
    },
    {
      title: '结算状态',
      dataIndex: 'settleStatus',
      valueEnum: {
        pending: { text: '待结算', status: 'Processing' },
        settled: { text: '已结算', status: 'Success' },
      },
      onFilter: true,
    },
    {
      title: '操作',
      valueType: 'option' as const,
      width: 220,
      render: (_: any, record: any) => [
        <a key="view" onClick={() => handleShowDetail(record)}>核销详情</a>,
        access.canSettleExecute && record.settleStatus === 'pending' && (
           <Popconfirm 
             key="settle" 
             title="确认已线下打款并标记为结算完成吗？" 
             onConfirm={() => handleMarkSettled(record)}
           >
             <a style={{ color: '#52c41a' }}>标记已结算</a>
           </Popconfirm>
        ),
        <a key="export" onClick={() => handleExportFlow(record)}>导出流水</a>,
      ].filter(Boolean),
    },
  ];

  // 渲染看板列表
  const renderMonthList = () => {
    const listColumns: any[] = [
        {
            title: '归属月份',
            dataIndex: 'month',
            key: 'month',
            render: (dom: any) => (
                <Space>
                    <Text strong>{dom}</Text>
                    {dom === dayjs().format('YYYY-MM') && <Tag color="blue">本月</Tag>}
                </Space>
            )
        },
        { title: '库中总数', dataIndex: 'totalCards', key: 'totalCards', render: (v: number) => `${v} 张` },
        { title: '应结算卡数', dataIndex: 'settleCards', key: 'settleCards', render: (v: number) => `${v} 张` },
        { title: '正常在网', dataIndex: 'activeCount', key: 'activeCount', render: (v: number) => <span style={{ color: '#52c41a' }}>{v} 张</span> },
        { title: '已完成', dataIndex: 'completedCount', key: 'completedCount', render: (v: number) => <span style={{ color: '#fa8c16' }}>{v} 张</span> },
        { 
            title: '未上传数据', 
            dataIndex: 'unuploadedCount', 
            key: 'unuploadedCount',
            render: (v: number) => v > 0 ? <Tag color="warning">{v} 张未上传</Tag> : '0' 
        },
        {
            title: '操作',
            key: 'action',
            render: (_: any, record: any) => (
                <Space>
                    <a onClick={() => {
                        setTargetMonth(dayjs(record.month));
                        setViewMode('detail');
                    }}>查看明细</a>
                    {isAdmin && record.status !== 'archived' && (
                        <Popconfirm 
                            title="确定归档此月份吗？归档后代理商将无法查阅。" 
                            onConfirm={() => handleArchiveMonth(record.month)}
                        >
                            <a style={{ color: '#ff4d4f' }}>归档</a>
                        </Popconfirm>
                    )}
                </Space>
            )
        }
    ];

    return (
        <ProTable
            headerTitle={
                <Space>
                    <PieChartOutlined />
                    <span>各月度结算统计</span>
                    <Tag>库中在管总卡量：{summaryData?.reduce((a: any, b: any) => a + b.totalCards, 0)} 张</Tag>
                </Space>
            }
            loading={summaryLoading}
            dataSource={summaryData}
            columns={listColumns}
            search={false}
            rowKey="month"
            pagination={{ pageSize: 12 }}
            toolbar={{
                menu: {
                    type: 'tab',
                    activeKey: 'active',
                    items: [
                        { key: 'active', label: `进行中 (${summaryData?.filter((i: any) => i.status === 'processing').length || 0})` },
                        { key: 'archived', label: `已归档 (${summaryData?.filter((i: any) => i.status === 'archived').length || 0})` },
                    ]
                }
            }}
        />
    );
  };

  // 渲染管理员明细视图
  const renderAdminView = () => (
    <>
      <ProCard gutter={16} ghost style={{ marginBottom: 16 }}>
        <StatisticCard.Group>
          <StatisticCard
            statistic={{
              title: '本月预计发放',
              value: Array.isArray(billList) ? billList.reduce((acc: number, cur: any) => acc + (cur.commission || 0), 0) : 0,
              prefix: '¥',
              precision: 2,
              icon: <DollarOutlined style={{ color: '#ff4d4f' }} />,
            }}
          />
          <StatisticCard
            statistic={{
              title: '待结算代理数',
              value: Array.isArray(billList) ? billList.filter((item: any) => item.settleStatus === 'pending').length : 0,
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
             <Button size="small" icon={<ArrowUpOutlined rotate={-90} />} onClick={() => setViewMode('list')}>返回列表</Button>
            <Title level={5} style={{ margin: 0 }}>代理商月度佣金汇总</Title>
            <Tag color="blue">{targetMonth.format('YYYY-MM')} 账期</Tag>
            {archivedMonths.includes(targetMonth.format('YYYY-MM')) && <Tag color="default" icon={<CalendarOutlined />}>本月已归档</Tag>}
          </Space>
        }
        loading={loading}
        dataSource={Array.isArray(billList) ? billList : []}
        onDataSourceChange={setCurrentDataSource}
        columns={adminColumns}
        rowKey="agentId"
        search={{
            labelWidth: 'auto',
            defaultCollapsed: false,
            span: 8,
        }}
        options={{ density: true, fullScreen: true }}
        pagination={{ pageSize: 10 }}
        toolBarRender={() => [
          access.canDataExport && (
            <Button 
                key="export" 
                type="primary"
                icon={<ExportOutlined />} 
                onClick={handleBatchExport}
            >
                财务一键支付导出
            </Button>
          )
        ].filter(Boolean) as React.ReactNode[]}
      />
    </>
  );

  // 渲染代理商明细视图
  const renderAgentView = () => {
    if (!billList || Array.isArray(billList)) {
        return (
            <div style={{ textAlign: 'center' }}>
                <Empty 
                    description={billMessage?.includes('归档') ? '当前暂无未结算完成的账单' : (billMessage || "暂无账单数据")} 
                    style={{ marginTop: 100 }} 
                />
                <Button type="link" onClick={() => setViewMode('list')}>返回月度列表</Button>
            </div>
        );
    }
    
    return (
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ marginBottom: 16 }}>
             <Button icon={<ArrowUpOutlined rotate={-90} />} onClick={() => setViewMode('list')}>返回月度看板</Button>
        </div>
        <Badge.Ribbon 
          text={archivedMonths.includes(targetMonth.format('YYYY-MM')) ? '已归档' : (billList.settleStatus === 'settled' ? '已结算' : '待结算')} 
          color={archivedMonths.includes(targetMonth.format('YYYY-MM')) ? 'default' : (billList.settleStatus === 'settled' ? 'green' : 'orange')}
        >
          <ProCard 
            title={<Space><FileTextOutlined /> 个人月度收益对账单</Space>} 
            extra={
              <Space>
                {archivedMonths.includes(targetMonth.format('YYYY-MM')) && <Tag>已归档</Tag>}
                <Tag color="gold">{targetMonth.format('YYYY-MM')} 账期</Tag>
              </Space>
            }
            boxShadow
          >
          <Row gutter={24} style={{ marginBottom: 32 }}>
            <Col span={8}>
              <div style={{ padding: '16px 24px', background: '#fff7e6', borderRadius: 8 }}>
                <Text type="secondary">本月应收金额</Text>
                <div style={{ fontSize: 32, fontWeight: 'bold', color: '#fa8c16', marginTop: 8 }}>
                  ¥ {(billList.totalCommission || 0).toFixed(2)}
                </div>
              </div>
            </Col>
            <Col span={16}>
              <Row gutter={16}>
                <Col span={8}>
                  <Statistic title="办卡总数" value={billList.totalCards || 0} suffix="张" />
                </Col>
                <Col span={8}>
                  <Statistic title="正常在网" value={billList.activeCount || 0} valueStyle={{ color: '#52c41a' }} />
                </Col>
                <Col span={8}>
                  <Statistic title="异常停机" value={billList.stoppedCount || 0} valueStyle={{ color: '#ff4d4f' }} />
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
                  <Text>{(( (billList.activeCount || 0) / (billList.totalCards || 1)) * 100).toFixed(1)}%</Text>
                </div>
                <div style={{ height: 8, background: '#eee', borderRadius: 4, overflow: 'hidden' }}>
                  <div style={{ 
                    width: `${((billList.activeCount || 0) / (billList.totalCards || 1)) * 100}%`, 
                    height: '100%', 
                    background: '#52c41a' 
                  }} />
                </div>
              </div>
            </div>
          </div>
        </ProCard>
        </Badge.Ribbon>
      </div>
    );
  };

  return (
    <PageContainer
      header={{
        title: viewMode === 'list' ? '月度结算中心' : `${targetMonth.format('YYYY-MM')} 账期详情`,
        subTitle: viewMode === 'list' ? '数据看板' : '代理商分润对账',
        breadcrumb: {
            items: [
                { title: '结算系统' },
                { title: '结算账单' },
                viewMode === 'detail' ? { title: targetMonth.format('YYYY-MM'), onClick: () => setViewMode('list') } : null
            ].filter(Boolean) as any
        }
      }}
    >
      {viewMode === 'list' ? renderMonthList() : (
        isAdmin || currentUser?.role === 'level1' || currentUser?.role === 'level2' ? renderAdminView() : renderAgentView()
      )}

      <Modal
        title={
          <Space>
            <BlockOutlined style={{ color: '#1677ff' }} />
            <span>{currentRow?.agentName || ''} - {targetMonth.format('YYYY-MM')} 结算详情</span>
            <Tag color={currentRow?.settleStatus === 'settled' ? 'success' : 'processing'}>
              {currentRow?.settleStatus === 'settled' ? '已结算' : '待核销'}
            </Tag>
          </Space>
        }
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailVisible(false)}>关闭</Button>,
          <Button key="export" type="primary" onClick={() => handleExportFlow(currentRow)}>导出本页流水</Button>
        ]}
        width={900}
        destroyOnClose
        bodyStyle={{ padding: '0 0 24px 0' }}
      >
        <div style={{ background: '#f5f7fa', padding: '24px', marginBottom: '24px' }}>
          <Row gutter={24}>
            <Col span={8}>
              <Card size="small" bordered={false} className="premium-statistic-card">
                <Statistic
                  title="本月结算总额"
                  value={currentRow?.commission || 0}
                  precision={2}
                  prefix="¥"
                  valueStyle={{ color: '#cf1322', fontWeight: 'bold' }}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" bordered={false}>
                <Statistic
                  title="有效卡总数"
                  value={currentRow?.activeCards || 0}
                  suffix="张"
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" bordered={false}>
                <Statistic
                  title="当前结算期数"
                  value={targetMonth.format('MM')}
                  prefix="第"
                  suffix="期"
                />
              </Card>
            </Col>
          </Row>
        </div>

        <div style={{ padding: '0 24px' }}>
          <ProTable
            loading={detailLoading}
            dataSource={detailData?.data || []}
            search={false}
            options={false}
            pagination={{ pageSize: 5 }}
            rowKey="id"
            columns={[
              { 
                title: '终端手机号', 
                dataIndex: 'cardNo', 
                key: 'cardNo',
                render: (val: any) => <Text copyable strong>{val}</Text>
              },
              { title: '用户姓名', dataIndex: 'userName', key: 'userName' },
              { 
                title: '佣金组成', 
                dataIndex: 'type', 
                key: 'type',
                render: (val: any) => (
                  <Space>
                    {val === 'initial' ? (
                      <Badge status="processing" text="首月激活奖励" />
                    ) : (
                      <Badge status="success" text="月度在网分润" />
                    )}
                  </Space>
                )
              },
              { title: '权重', dataIndex: 'period', key: 'period', render: (val: any) => <Tag color="blue">存续第 {val} 月</Tag> },
              { title: '金额', dataIndex: 'amount', key: 'amount', align: 'right', render: (val: any) => <Text type="danger" strong>¥ {val.toFixed(2)}</Text> },
            ]}
          />
        </div>
      </Modal>
    </PageContainer>
  );
};

export default SettlementBills;
