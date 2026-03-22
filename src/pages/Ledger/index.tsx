import {
  AppstoreOutlined,
  BarsOutlined,
  PlusOutlined,
  SearchOutlined,
  FilterOutlined,
  CalendarOutlined,
  LineChartOutlined,
} from '@ant-design/icons';
import {
  PageContainer,
  ProTable,
} from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import {
  Button,
  Col,
  Drawer,
  List,
  Popconfirm,
  Radio,
  Row,
  message,
  Input,
  Space,
  Tag,
  Tooltip,
  Modal,
  DatePicker,
  Select,
  Progress,
  Timeline,
  Card,
  Statistic,
} from 'antd';
import React, { useState } from 'react';
import { history, useModel, useAccess } from 'umi';
import SettlementCard from '@/components/SettlementCard';
import UserHierarchyPopover from '@/components/UserHierarchyPopover';
import dayjs from 'dayjs';

const Ledger: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const access = useAccess();

  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [currentRow, setCurrentRow] = useState<any>();
  const [showDetail, setShowDetail] = useState<boolean>(false);
  const [searchText, setSearchText] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [advancedFilterVisible, setAdvancedFilterVisible] = useState(false);
  const [dateRange, setDateRange] = useState<[any, any] | null>(null);
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [lifecycleVisible, setLifecycleVisible] = useState(false);
  const [lifecycleCard, setLifecycleCard] = useState<any>(null);

  const { data: cardsData, loading: cardsLoading, refresh } = useRequest(async () => {
    const res = await fetch('/api/cards');
    return res.json();
  });

  const handleRemove = async (id: string) => {
    try {
      const res = await fetch(`/api/cards/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        message.success('记录已从系统移除并存证审计');
        refresh();
      } else {
        message.error('删除失败');
      }
    } catch (e) {
      message.error('网络错误');
    }
  };

  const handleBatchExport = () => {
    const dataToExport = filteredData || [];
    
    if (!dataToExport || dataToExport.length === 0) {
      message.warning('当前没有可导出的数据');
      return;
    }

    message.loading({ content: '正在生成导出文件...', key: 'export' });

    setTimeout(() => {
      const headers = ['卡号', '姓名', '身份证号', '宽带办理', '状态', '办理日期', '一级归属', '二级归属', '实际办卡人'];
      const csvRows = dataToExport.map((item: any) => [
        item.cardNo,
        item.userName,
        item.idCard,
        item.hasBroadband ? '是' : '否',
        item.status === 'active' ? '在网' : 
        item.status === 'pending_stop' ? '待停机' : 
        item.status === 'stopped' ? '已停机' : 
        item.status === 'pending' ? '进行中' : '已完成',
        item.openDate,
        item.belongL1,
        item.belongL2,
        item.recorderName
      ].join(','));

      const csvContent = "\uFEFF" + [headers.join(','), ...csvRows].join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `卡片台账_${new Date().toISOString().slice(0, 10)}_${Date.now()}.csv`;
      link.click();

      message.success({ 
        content: `成功导出 ${dataToExport.length} 条记录`, 
        key: 'export' 
      });
    }, 800);
  };

  // 统计各状态数量
  const statusCounts = React.useMemo(() => {
    const data = cardsData?.data || [];
    return {
      all: data.length,
      active: data.filter((item: any) => item.status === 'active').length,
      pending: data.filter((item: any) => item.status === 'pending').length,
      stopped: data.filter((item: any) => item.status === 'stopped').length,
      settled: data.filter((item: any) => item.status === 'settled').length,
    };
  }, [cardsData]);

  // 快速搜索和状态过滤
  const filteredData = React.useMemo(() => {
    let data = cardsData?.data || [];
    
    // 搜索过滤
    if (searchText) {
      data = data.filter((item: any) => 
        item.cardNo?.includes(searchText) ||
        item.userName?.includes(searchText) ||
        item.idCard?.includes(searchText)
      );
    }
    
    // 状态过滤
    if (statusFilter !== 'all') {
      data = data.filter((item: any) => item.status === statusFilter);
    }
    
    // 日期范围过滤
    if (dateRange && dateRange[0] && dateRange[1]) {
      data = data.filter((item: any) => {
        const openDate = dayjs(item.openDate);
        return openDate.isAfter(dateRange[0]) && openDate.isBefore(dateRange[1]);
      });
    }
    
    // 部门过滤
    if (deptFilter !== 'all') {
      data = data.filter((item: any) => item.belongL1 === deptFilter || item.belongL2 === deptFilter);
    }
    
    return data;
  }, [cardsData, searchText, statusFilter, dateRange, deptFilter]);

  return (
    <PageContainer>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          {/* 第一行：搜索框 + 操作按钮（右对齐） */}
          <div style={{ 
            marginBottom: 12, 
            display: 'flex', 
            justifyContent: 'space-between', 
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 16 
          }}>
            <Input.Search
              placeholder="搜索卡号/姓名/身份证"
              allowClear
              style={{ width: 300 }}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onSearch={(value) => setSearchText(value)}
            />
            
            <Space>
              {access.canCardEntry && (
                <Button 
                  type="primary" 
                  icon={<PlusOutlined />} 
                  onClick={() => history.push('/ledger/entry')}
                >
                  新增录入
                </Button>
              )}
              <Button 
                icon={<FilterOutlined />}
                onClick={() => setAdvancedFilterVisible(true)}
              >
                高级筛选
              </Button>
              {access.canDataExport && (
                <Button 
                  icon={<BarsOutlined />}
                  onClick={handleBatchExport}
                >
                  批量导出
                </Button>
              )}
              <Radio.Group value={viewMode} onChange={(e) => setViewMode(e.target.value)}>
                <Radio.Button value="table">
                  <BarsOutlined /> 表格
                </Radio.Button>
                <Radio.Button value="card">
                  <AppstoreOutlined /> 卡片
                </Radio.Button>
              </Radio.Group>
            </Space>
          </div>

          {/* 第二行：状态筛选 */}
          <div style={{ marginBottom: 16 }}>
            <Space wrap>
              <Radio.Group value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} buttonStyle="solid">
                <Radio.Button value="all">全部 ({statusCounts.all})</Radio.Button>
                <Radio.Button value="active">在网 ({statusCounts.active})</Radio.Button>
                <Radio.Button value="pending">进行中 ({statusCounts.pending})</Radio.Button>
                <Radio.Button value="stopped">已停机 ({statusCounts.stopped})</Radio.Button>
                <Radio.Button value="settled">已完成 ({statusCounts.settled})</Radio.Button>
              </Radio.Group>
              
              {(searchText || statusFilter !== 'all') && (
                <Tag color="blue">
                  筛选结果：{filteredData?.length || 0} 条
                </Tag>
              )}
            </Space>
          </div>

          {viewMode === 'table' ? (
            <ProTable
              headerTitle="卡片台账列表"
              rowKey="id"
              dataSource={filteredData}
              loading={cardsLoading}
              search={false}
              columns={[
                { title: '卡号', dataIndex: 'cardNo', copyable: true },
                { title: '姓名', dataIndex: 'userName' },
                { 
                  title: '身份证', 
                  dataIndex: 'idCard',
                  render: (val: any) => {
                    if (!val) return '-';
                    // 管理员显示全部，代理只显示后4位
                    if (currentUser?.role === 'admin') {
                      return val;
                    }
                    return `************${val.slice(-4)}`;
                  }
                },
                { 
                  title: '宽带办理', 
                  dataIndex: 'hasBroadband', 
                  valueEnum: {
                    true: { text: '是', status: 'Success' },
                    false: { text: '否', status: 'Default' },
                  }
                },
                {
                  title: '状态',
                  dataIndex: 'status',
                  valueEnum: {
                    active: { text: '在网', status: 'Success' },
                    pending_stop: { text: '待停机', status: 'Warning' },
                    stopped: { text: '已停机', status: 'Error' },
                    pending: { text: '进行中', status: 'Processing' },
                    settled: { text: '已完成', color: 'gold' },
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
                    `${record.belongL1} / ${record.belongL2}`,
                  search: false,
                },
                {
                  title: '实际办卡人',
                  dataIndex: 'recorderName',
                  render: (dom: any) => <UserHierarchyPopover userName={dom as string}>{dom}</UserHierarchyPopover>,
                  search: false,
                },
                {
                  title: '操作',
                  valueType: 'option',
                  render: (_: any, record: any) => {
                    const actions = [
                      <a key="view" onClick={() => {
                          setCurrentRow(record);
                          setShowDetail(true);
                      }}>详情</a>,
                      <a key="lifecycle" onClick={() => {
                          setLifecycleCard(record);
                          setLifecycleVisible(true);
                      }}>
                        <LineChartOutlined /> 生命周期
                      </a>
                    ];

                    // 删除逻辑：受控于 canCardDelete，且仅限已完成 (settled) 或 已停机 (stopped)
                    const canDelete = access.canCardDelete && (record.status === 'settled' || record.status === 'stopped');
                    
                    if (canDelete) {
                      actions.push(
                        <Popconfirm 
                          key="delete" 
                          title="确认彻底删除此记录吗？" 
                          onConfirm={() => handleRemove(record.id)}
                          okText="确认"
                          cancelText="取消"
                        >
                          <a style={{ color: '#ff4d4f' }}>删除</a>
                        </Popconfirm>
                      );
                    } else if (access.canCardDelete) {
                      actions.push(
                        <Tooltip key="delete-disabled" title="仅可删除已完成或已停机的卡片">
                          <a style={{ color: '#d9d9d9', cursor: 'not-allowed' }}>删除</a>
                        </Tooltip>
                      );
                    }

                    return actions;
                  },
                },
              ]}
              pagination={{ pageSize: 10, showSizeChanger: true }}
            />
          ) : (
            <List
              grid={{ gutter: 16, column: 1 }}
              loading={cardsLoading}
              pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ['10', '20', '50'] }}
              renderItem={(item: any) => (
                <List.Item>
                  <SettlementCard {...item} />
                </List.Item>
              )}
              dataSource={filteredData || []}
            />
          )}

          {/* 详情抽屉 */}
          <Drawer
            width={600}
            open={showDetail}
            onClose={() => {
              setCurrentRow(undefined);
              setShowDetail(false);
            }}
            closable={false}
            destroyOnClose
          >
            {currentRow?.cardNo && (
              <SettlementCard {...currentRow} />
            )}
          </Drawer>

          {/* 高级筛选抽屉 */}
          <Drawer
            title={<Space><FilterOutlined /> 高级筛选</Space>}
            width={400}
            open={advancedFilterVisible}
            onClose={() => setAdvancedFilterVisible(false)}
            extra={
              <Button 
                type="link" 
                onClick={() => {
                  setDateRange(null);
                  setDeptFilter('all');
                  setStatusFilter('all');
                  setSearchText('');
                }}
              >
                重置
              </Button>
            }
          >
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>办理日期范围</div>
                <DatePicker.RangePicker 
                  style={{ width: '100%' }}
                  value={dateRange}
                  onChange={(dates) => setDateRange(dates as [any, any])}
                  placeholder={['开始日期', '结束日期']}
                />
              </div>
              
              <div>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>归属部门</div>
                <Select
                  style={{ width: '100%' }}
                  value={deptFilter}
                  onChange={setDeptFilter}
                  options={[
                    { label: '全部部门', value: 'all' },
                    ...(Array.from(new Set((cardsData?.data || []).map((item: any) => item.belongL1))).map((dept: any) => ({
                      label: dept,
                      value: dept
                    })))
                  ]}
                />
              </div>
              
              <div>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>卡片状态</div>
                <Radio.Group 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ width: '100%' }}
                >
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Radio value="all">全部状态</Radio>
                    <Radio value="active">在网</Radio>
                    <Radio value="pending">进行中</Radio>
                    <Radio value="stopped">已停机</Radio>
                    <Radio value="settled">已完成</Radio>
                  </Space>
                </Radio.Group>
              </div>
              
              <Button 
                type="primary" 
                block 
                onClick={() => setAdvancedFilterVisible(false)}
              >
                应用筛选
              </Button>
            </Space>
          </Drawer>

          {/* 卡片生命周期可视化抽屉 */}
          <Drawer
            title={<Space><LineChartOutlined /> 卡片生命周期</Space>}
            width={600}
            open={lifecycleVisible}
            onClose={() => setLifecycleVisible(false)}
            destroyOnClose
          >
            {lifecycleCard && (
              <div>
                <Card size="small" style={{ marginBottom: 16, background: '#f5f5f5' }}>
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <div><strong>卡号：</strong>{lifecycleCard.cardNo}</div>
                    <div><strong>用户：</strong>{lifecycleCard.userName}</div>
                    <div><strong>办理日期：</strong>{lifecycleCard.openDate}</div>
                  </Space>
                </Card>

                <Card title="结算进度" size="small" style={{ marginBottom: 16 }}>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span>已结算期数</span>
                      <strong>{lifecycleCard.returnedPeriods || 0} / {lifecycleCard.totalPeriods || 12}</strong>
                    </div>
                    <Progress 
                      percent={((lifecycleCard.returnedPeriods || 0) / (lifecycleCard.totalPeriods || 12)) * 100} 
                      status={lifecycleCard.status === 'settled' ? 'success' : 'active'}
                      strokeColor={{
                        '0%': '#108ee9',
                        '100%': '#87d068',
                      }}
                    />
                  </div>
                  
                  <Row gutter={16}>
                    <Col span={12}>
                      <Statistic 
                        title="已发放佣金" 
                        value={(lifecycleCard.returnedPeriods || 0) * 30} 
                        prefix="¥"
                        valueStyle={{ color: '#52c41a' }}
                      />
                    </Col>
                    <Col span={12}>
                      <Statistic 
                        title="剩余期数" 
                        value={(lifecycleCard.totalPeriods || 12) - (lifecycleCard.returnedPeriods || 0)} 
                        suffix="期"
                      />
                    </Col>
                  </Row>
                </Card>

                <Card title="历史状态记录" size="small">
                  <Timeline
                    items={[
                      {
                        color: 'green',
                        children: (
                          <div>
                            <div><strong>办卡成功</strong></div>
                            <div style={{ fontSize: 12, color: '#999' }}>{lifecycleCard.openDate}</div>
                          </div>
                        ),
                      },
                      ...(lifecycleCard.historyStatuses ? Object.entries(lifecycleCard.historyStatuses).map(([month, status]: [string, any]) => ({
                        color: status === 'active' ? 'blue' : 'red',
                        children: (
                          <div>
                            <div><strong>{month}</strong> - {status === 'active' ? '在网' : '停机'}</div>
                            <div style={{ fontSize: 12, color: '#999' }}>
                              {status === 'active' ? '正常发放佣金' : '暂停结算'}
                            </div>
                          </div>
                        ),
                      })) : []),
                      {
                        color: lifecycleCard.status === 'settled' ? 'green' : 'gray',
                        children: (
                          <div>
                            <div><strong>{lifecycleCard.status === 'settled' ? '结算完成' : '进行中'}</strong></div>
                            <div style={{ fontSize: 12, color: '#999' }}>
                              {lifecycleCard.status === 'settled' ? '所有期数已结算' : '等待后续结算'}
                            </div>
                          </div>
                        ),
                      },
                    ]}
                  />
                </Card>
              </div>
            )}
          </Drawer>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default Ledger;
