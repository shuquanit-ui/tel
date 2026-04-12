import {
  DrawerForm,
  PageContainer,
  ProTable,
} from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Card, Descriptions, Divider, Empty, Space, Tabs, Tag, Typography, message } from 'antd';
import React, { useMemo, useState } from 'react';
import { useLocation } from 'umi';

const { Text } = Typography;

type AuditLogRow = {
  id: number;
  action?: string;
  target?: string;
  targetId?: string;
  operator?: string;
  result?: string;
  time?: string;
  changes?: string[];
};

type SettlementBatchRow = {
  id: number;
  batch_no?: string;
  settlement_month?: string;
  status?: string;
  total_amount?: number;
  total_items?: number;
  success_count?: number;
  failed_count?: number;
  created_by?: number;
  creator_name?: string;
  scope_role?: string;
  scope_user_id?: number;
  note?: string;
  created_at?: string;
  completed_at?: string | null;
  updated_at?: string;
};

type BatchDetailResponse = {
  batch?: SettlementBatchRow;
  items?: Array<{
    id?: number;
    card_no?: string;
    user_name?: string;
    period_no?: number;
    settlement_month?: string;
    amount?: number;
    beneficiary_role?: string;
  }>;
};

const normalizeBatchStatus = (status?: string) => {
  if (status === 'completed') return 'success';
  if (status === 'processing') return 'processing';
  if (status === 'failed') return 'error';
  return 'default';
};

const Audit: React.FC = () => {
  const { pathname } = useLocation();
  const isCardLog = pathname === '/audit/cards';
  const [activeBatch, setActiveBatch] = useState<any>(null);
  const [batchDetail, setBatchDetail] = useState<BatchDetailResponse | null>(null);
  const [batchDetailLoading, setBatchDetailLoading] = useState(false);

  const { data: observabilityData, loading: observabilityLoading } = useRequest(async () => {
    const res = await fetch('/api/departments');
    return res.json();
  });

  const auditLogs = useMemo(() => {
    const rows = (observabilityData?.observability?.logs || observabilityData?.data?.[0]?.observability?.logs || []) as any[];
    return rows.map((item) => ({
      id: item.id,
      action: item.action || '-',
      target: item.target || item.entity_type || '-',
      targetId: item.targetId || item.entity_id || '-',
      operator: item.operator || item.actor_name || '-',
      result: item.result || item.result_status || '-',
      time: item.time || item.created_at || '-',
      changes: Array.isArray(item.changes)
        ? item.changes
        : [
            item.after_json ? String(item.after_json) : '',
            item.before_json ? String(item.before_json) : '',
          ].filter(Boolean),
    })) as AuditLogRow[];
  }, [observabilityData]);

  const settlementBatches = useMemo(() => {
    const rows = (observabilityData?.observability?.batches || observabilityData?.data?.[0]?.observability?.batches || []) as SettlementBatchRow[];
    return rows.map((item) => ({
      ...item,
      batchNo: item.batch_no || `B${item.id}`,
      month: item.settlement_month || '-',
      amount: Number(item.total_amount || 0),
      operator: item.creator_name || '-',
      statusText: normalizeBatchStatus(item.status),
    }));
  }, [observabilityData]);

  const openBatchDetail = async (record: SettlementBatchRow) => {
    try {
      setActiveBatch(record);
      setBatchDetail(null);
      setBatchDetailLoading(true);
      const res = await fetch(`/api/settlement-batches/${record.id}`);
      const json = await res.json();
      setBatchDetail(json);
    } catch (_error) {
      message.error('批次详情加载失败');
    } finally {
      setBatchDetailLoading(false);
    }
  };

  const logColumns = [
    { title: '动作', dataIndex: 'action' },
    { title: '响应对象', dataIndex: 'target' },
    { title: '对象ID', dataIndex: 'targetId' },
    { title: '操作人', dataIndex: 'operator' },
    { title: '时间', dataIndex: 'time', valueType: 'dateTime' },
    {
      title: '结果',
      dataIndex: 'result',
      render: (t: string) => <Tag color="blue">{t}</Tag>,
    },
  ];

  return (
    <PageContainer title={isCardLog ? '卡片生命周期专项审计' : '业务操作与核销审计'}>
      {isCardLog ? (
        <ProTable
          headerTitle="卡片变更专项追溯"
          rowKey="id"
          request={async () => {
            const res = await fetch('/api/audit/logs?type=card');
            const json = await res.json();
            return {
              ...json,
              data: json.data || json.items || [],
            };
          }}
          columns={[
            { title: '变更动作', dataIndex: 'action' },
            { title: '卡号详情', dataIndex: 'target' },
            { title: '业务主键', dataIndex: 'targetId' },
            { title: '执行人', dataIndex: 'operator' },
            { title: '处理时间', dataIndex: 'time', valueType: 'dateTime' },
            {
              title: '存证结果',
              dataIndex: 'result',
              render: (t: string) => <Tag color="orange">{t}</Tag>,
            },
          ] as any}
          scroll={{ x: 'max-content' }}
        />
      ) : (
        <Tabs
          items={[
            {
              key: 'logs',
              label: '系统操作日志',
              children: (
                <ProTable
                  headerTitle="全局业务动作记录"
                  rowKey="id"
                  search={false}
                  loading={observabilityLoading}
                  dataSource={auditLogs}
                  columns={[
                    ...logColumns,
                    {
                      title: '变更摘要',
                      dataIndex: 'changes',
                      render: (_: any, record: AuditLogRow) => {
                        const preview = Array.isArray(record.changes) ? record.changes.slice(0, 2) : [];
                        if (!preview.length) return <Text type="secondary">-</Text>;
                        return (
                          <Space direction="vertical" size={2}>
                            {preview.map((item) => (
                              <Text key={item} type="secondary" style={{ fontSize: 12 }}>
                                {item}
                              </Text>
                            ))}
                          </Space>
                        );
                      },
                    },
                  ] as any}
                  scroll={{ x: 'max-content' }}
                />
              ),
            },
            {
              key: 'batches',
              label: '核销批次审计',
              children: (
                <ProTable
                  headerTitle="历史核销波次一览"
                  rowKey="id"
                  search={false}
                  loading={observabilityLoading}
                  dataSource={settlementBatches}
                  columns={[
                    { title: '批次号', dataIndex: 'batchNo' },
                    { title: '月份', dataIndex: 'month' },
                    {
                      title: '状态',
                      dataIndex: 'statusText',
                      render: (_: any, record: any) => (
                        <Tag color={record.statusText === 'success' ? 'green' : record.statusText === 'processing' ? 'blue' : 'red'}>
                          {record.statusText === 'success' ? '已核销' : record.statusText === 'processing' ? '核销中' : '失败'}
                        </Tag>
                      ),
                    },
                    { title: '金额', dataIndex: 'amount', valueType: 'money' },
                    { title: '执行人', dataIndex: 'operator' },
                    {
                      title: '操作',
                      fixed: 'right' as const,
                      width: 120,
                      render: (_: any, record: any) => (
                        <a onClick={() => openBatchDetail(record)}>查看详情</a>
                      ),
                    },
                  ] as any}
                  scroll={{ x: 'max-content' }}
                />
              ),
            },
            {
              key: 'rule_snapshots',
              label: '规则快照',
              children: <Card bordered={false}>全局结算逻辑历史版本追踪中...</Card>,
            },
            {
              key: 'org_snapshots',
              label: '组织快照',
              children: <Card bordered={false}>历史组织架构生命周期查询中...</Card>,
            },
          ]}
        />
      )}

      <DrawerForm
        open={!!activeBatch}
        onOpenChange={(v) => !v && setActiveBatch(null)}
        title={`批次详情: ${activeBatch?.batch_no || activeBatch?.batchNo || activeBatch?.id || '-'}`}
        submitter={false}
      >
        {batchDetailLoading ? (
          <Empty description="正在加载批次详情..." />
        ) : (
          <>
        <Descriptions column={1}>
          <Descriptions.Item label="月份">
            {batchDetail?.batch?.settlement_month || activeBatch?.settlement_month || activeBatch?.month}
          </Descriptions.Item>
          <Descriptions.Item label="执行人">
            {batchDetail?.batch?.creator_name || activeBatch?.creator_name || activeBatch?.operator}
          </Descriptions.Item>
          <Descriptions.Item label="总计金额">
            ¥{batchDetail?.batch?.total_amount ?? activeBatch?.total_amount ?? activeBatch?.amount ?? 0}
          </Descriptions.Item>
          <Descriptions.Item label="批次状态">
            <Tag color={(batchDetail?.batch?.status || activeBatch?.status) === 'completed' ? 'green' : 'blue'}>
              {(batchDetail?.batch?.status || activeBatch?.status) === 'completed' ? '已完成' : '处理中'}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
        <Divider />
        <ProTable
          search={false}
          options={false}
          loading={batchDetailLoading}
          rowKey={(record: any) => record.id || `${record.card_no}-${record.period_no}`}
          columns={[
            { title: '卡号', dataIndex: 'card_no' },
            { title: '持有人', dataIndex: 'user_name' },
            { title: '期次', dataIndex: 'period_no' },
            { title: '结算月', dataIndex: 'settlement_month' },
            { title: '收益角色', dataIndex: 'beneficiary_role' },
            { title: '金额', dataIndex: 'amount', valueType: 'money' },
          ]}
          dataSource={batchDetail?.items || []}
        />
          </>
        )}
      </DrawerForm>
    </PageContainer>
  );
};

export default Audit;
