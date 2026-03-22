import { EyeOutlined, SearchOutlined } from '@ant-design/icons';
import {
  DrawerForm,
  PageContainer,
  ProTable,
} from '@ant-design/pro-components';
import { Button, Card, Descriptions, Divider, Space, Tabs, Tag } from 'antd';
import React, { useState } from 'react';
import { useLocation } from 'umi';

const Audit: React.FC = () => {
  const { pathname } = useLocation();
  const isCardLog = pathname === '/audit/cards';
  const [activeBatch, setActiveBatch] = useState<any>(null);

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

  const batchColumns = [
    { title: '批次号', dataIndex: 'id' },
    { title: '月份', dataIndex: 'month' },
    {
      title: '状态',
      dataIndex: 'status',
      valueEnum: {
        success: { text: '已核销', status: 'Success' },
        pending: { text: '核销中', status: 'Processing' },
      },
    },
    { title: '金额', dataIndex: 'amount', valueType: 'money' },
    { title: '执行人', dataIndex: 'operator' },
    {
      title: '操作',
      render: (_: any, record: any) => (
        <a onClick={() => setActiveBatch(record)}>查看详情</a>
      ),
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
            return res.json();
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
                  request={async () => {
                    const res = await fetch('/api/audit/logs?type=business');
                    return res.json();
                  }}
                  columns={logColumns as any}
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
                  request={async () => ({
                    data: [
                      {
                        id: 'B202603',
                        month: '2026-03',
                        status: 'success',
                        amount: 15600,
                        operator: '管理员',
                      },
                    ],
                    success: true,
                  })}
                  columns={batchColumns as any}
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
        title={`批次详情: ${activeBatch?.id}`}
        submitter={false}
      >
        <Descriptions column={1}>
          <Descriptions.Item label="月份">
            {activeBatch?.month}
          </Descriptions.Item>
          <Descriptions.Item label="执行人">
            {activeBatch?.operator}
          </Descriptions.Item>
          <Descriptions.Item label="总计金额">
            ¥{activeBatch?.amount}
          </Descriptions.Item>
        </Descriptions>
        <Divider />
        <ProTable
          search={false}
          options={false}
          columns={[
            { title: '卡号', dataIndex: 'no' },
            { title: '收益角色', dataIndex: 'role' },
            { title: '金额', dataIndex: 'amt', valueType: 'money' },
          ]}
          dataSource={[{ no: '13812345678', role: '一级', amt: 120 }]}
        />
      </DrawerForm>
    </PageContainer>
  );
};

export default Audit;
