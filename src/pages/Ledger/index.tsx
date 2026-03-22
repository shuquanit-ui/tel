import {
  AppstoreOutlined,
  BarsOutlined,
  PlusOutlined,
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
} from 'antd';
import React, { useState } from 'react';
import { history, useModel, useAccess } from 'umi';
import SettlementCard from '@/components/SettlementCard';
import UserHierarchyPopover from '@/components/UserHierarchyPopover';

const Ledger: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const access = useAccess();

  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [currentRow, setCurrentRow] = useState<any>();
  const [showDetail, setShowDetail] = useState<boolean>(false);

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

  return (
    <PageContainer>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 16 }}>
             {viewMode === 'card' && access.canCardEntry && (
               <Button 
                 type="primary" 
                 ghost 
                 icon={<PlusOutlined />} 
                 onClick={() => history.push('/ledger/entry')}
               >
                 新增录入
               </Button>
             )}
            <Radio.Group value={viewMode} onChange={(e) => setViewMode(e.target.value)}>
              <Radio.Button value="table">
                <BarsOutlined /> 表格视图
              </Radio.Button>
              <Radio.Button value="card">
                <AppstoreOutlined /> 卡片视图
              </Radio.Button>
            </Radio.Group>
          </div>

          {viewMode === 'table' ? (
            <ProTable
              headerTitle="卡片台账列表"
              rowKey="id"
              request={async (params) => {
                const query = new URLSearchParams();
                if (params.userName) query.append('userName', params.userName);
                if (params.cardNo) query.append('cardNo', params.cardNo);
                if (params.idCard) query.append('idCard', params.idCard);
                if (params.hasBroadband !== undefined) query.append('hasBroadband', String(params.hasBroadband));
                const res = await fetch(`/api/cards?${query.toString()}`);
                return res.json();
              }}
              columns={[
                { title: '卡号', dataIndex: 'cardNo', copyable: true },
                { title: '姓名', dataIndex: 'userName' },
                { title: '身份证', dataIndex: 'idCard' },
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
                      }}>详情</a>
                    ];

                    // 删除逻辑：受控于 canCardDelete，且仅限已完成 (settled) 或 已停机 (stopped)
                    if (access.canCardDelete && (record.status === 'settled' || record.status === 'stopped')) {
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
                    }

                    return actions;
                  },
                },
              ]}
              toolBarRender={() => [
                access.canCardEntry && (
                  <Button 
                    key="add" 
                    type="primary" 
                    icon={<PlusOutlined />}
                    onClick={() => history.push('/ledger/entry')}
                  >
                    卡片录入
                  </Button>
                ),
                access.canDataExport && <Button key="export" icon={<BarsOutlined />}>批量导出</Button>
              ].filter(Boolean) as React.ReactNode[]}
            />
          ) : (
            <List
              grid={{ gutter: 16, column: 1 }}
              loading={cardsLoading}
              pagination={{ pageSize: 5 }}
              renderItem={(item: any) => (
                <List.Item>
                  <SettlementCard {...item} />
                </List.Item>
              )}
              dataSource={cardsData?.data || []}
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
        </Col>
      </Row>
    </PageContainer>
  );
};

export default Ledger;
