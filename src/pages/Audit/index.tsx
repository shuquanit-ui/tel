import { EyeOutlined, SearchOutlined } from '@ant-design/icons';
import {
  DrawerForm,
  PageContainer,
  ProTable,
} from '@ant-design/pro-components';
import { Button, Card, Descriptions, Divider, Space, Tabs, Tag } from 'antd';
import React, { useState } from 'react';

const Audit: React.FC = () => {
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
      render: (_, record: any) => (
        <a onClick={() => setActiveBatch(record)}>查看详情</a>
      ),
    },
  ];

  return (
    <PageContainer>
      <Tabs
        items={[
          {
            key: 'logs',
            label: '操作日志',
            children: (
              <ProTable
                headerTitle="全局操作日志"
                rowKey="id"
                request={async () => ({
                  data: [
                    {
                      id: '1',
                      action: '修改模板',
                      target: '结算配置',
                      targetId: 'T1',
                      operator: '管理员',
                      result: '成功',
                      time: Date.now(),
                    },
                  ],
                  success: true,
                })}
                columns={logColumns as any}
              />
            ),
          },
          {
            key: 'batches',
            label: '核销批次',
            children: (
              <ProTable
                headerTitle="历史核销批次"
                rowKey="id"
                request={async () => ({
                  data: [
                    {
                      id: 'B202403',
                      month: '2024-03',
                      status: 'success',
                      amount: 15600,
                      operator: '周七',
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
            children: <Card bordered={false}>快照列表开发中...</Card>,
          },
          {
            key: 'org_snapshots',
            label: '组织快照',
            children: <Card bordered={false}>历史架构查询中...</Card>,
          },
        ]}
      />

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
