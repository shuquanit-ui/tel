import {
  CheckCircleOutlined,
  DollarOutlined,
  ReloadOutlined,
  TeamOutlined,
} from '@ant-design/icons';
import { PageContainer, ProCard, ProTable, StatisticCard } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import {
  Alert,
  AutoComplete,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  InputNumber,
  message,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Tabs,
  Tag,
  Typography,
} from 'antd';
import dayjs from 'dayjs';
import React, { useEffect, useMemo, useState } from 'react';
import { history, useAccess, useModel } from 'umi';
import {
  createSecondChargeRequest,
  fetchSecondChargeConfig,
  fetchSecondChargeMonthlySummary,
  listSecondChargeRequests,
  saveSecondChargeConfig,
  updateSecondChargeRequest,
} from '@/services/second-charge';

const { Text, Title } = Typography;

type CardRow = {
  id: number;
  cardNo: string;
  userName: string;
  activatedAt: string;
  salespersonName?: string | null;
  secondChargeStatus?: string | null;
  agentLv1Id?: number;
  agentLv2Id?: number;
  agentLv3Id?: number;
  agentLv1Name?: string;
  agentLv2Name?: string;
  agentLv3Name?: string;
  groupNames?: string;
};

const ROLE_LABEL_MAP: Record<string, string> = {
  lv1: '一级代理',
  lv2: '二级代理',
  lv3: '三级代理',
};

const STATUS_MAP: Record<string, { color: string; text: string }> = {
  pending: { color: 'processing', text: '待审批' },
  returned: { color: 'warning', text: '退回修改' },
  approved: { color: 'success', text: '已通过' },
};

const openSecondChargeReturnModal = (onSubmit: (reason: string) => Promise<void>) => {
  let reviewNote = '';
  Modal.confirm({
    title: '填写退回原因',
    icon: null,
    content: (
      <Form layout="vertical" style={{ marginTop: 16 }}>
        <Form.Item label="退回原因" required>
          <Input.TextArea
            rows={4}
            maxLength={200}
            placeholder="请填写退回原因"
            onChange={(event) => {
              reviewNote = event.target.value;
            }}
          />
        </Form.Item>
      </Form>
    ),
    okText: '确认退回',
    cancelText: '取消',
    onOk: async () => {
      const reason = reviewNote.trim();
      if (!reason) {
        message.warning('请填写退回原因');
        throw new Error('RETURN_REASON_REQUIRED');
      }
      await onSubmit(reason);
    },
  });
};

async function fetchCards(keyword: string) {
  const normalizedKeyword = keyword.trim();
  if (!normalizedKeyword) {
    return [];
  }
  const params = new URLSearchParams();
  if (/^\d+$/.test(normalizedKeyword)) {
    params.set('cardNo', normalizedKeyword);
  } else {
    params.set('userName', normalizedKeyword);
  }
  const query = params.toString();
  const response = await fetch(`/api/cards${query ? `?${query}` : ''}`, { credentials: 'include' });
  const json = await response.json();
  if (!response.ok || json?.success === false) {
    throw new Error(json?.message || '卡片列表加载失败');
  }
  return (json?.data || json?.items || []) as CardRow[];
}

const SecondChargePage: React.FC = () => {
  const access = useAccess();
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const isAdmin = access.canSecondChargeApprove;
  const [targetMonth, setTargetMonth] = useState(dayjs());
  const [reviewStatus, setReviewStatus] = useState<'pending' | 'returned' | 'approved' | 'all'>('pending');
  const [activeTab, setActiveTab] = useState<'review' | 'config' | 'submit'>(isAdmin ? 'review' : 'review');
  const [configForm] = Form.useForm();
  const [submitForm] = Form.useForm();
  const [submitModalOpen, setSubmitModalOpen] = useState(false);
  const [currentCard, setCurrentCard] = useState<CardRow | null>(null);
  const [searchKeyword, setSearchKeyword] = useState('');

  const { data: config, loading: configLoading, refresh: refreshConfig } = useRequest(fetchSecondChargeConfig);

  useEffect(() => {
    if (config) {
      configForm.setFieldsValue({
        enabled: config.enabled,
        agentAmount: config.agentAmount,
        salespersonAmount: config.salespersonAmount,
        validDays: config.validDays,
      });
    }
  }, [config, configForm]);

  const { data: summary, loading: summaryLoading, refresh: refreshSummary } = useRequest(
    () => fetchSecondChargeMonthlySummary(targetMonth.format('YYYY-MM')),
    { refreshDeps: [targetMonth] },
  );

  const { data: reviewItems = [], loading: reviewLoading, refresh: refreshReview } = useRequest(
    () => listSecondChargeRequests({ month: targetMonth.format('YYYY-MM'), status: reviewStatus }),
    { refreshDeps: [targetMonth, reviewStatus] },
  );

  const { data: cards = [], loading: cardsLoading, runAsync: runSearchCards } = useRequest(fetchCards, {
    manual: true,
  });

  const { data: salespeopleData } = useRequest(async () => {
    const res = await fetch('/api/salespeople', { credentials: 'include' });
    const json = await res.json();
    if (!res.ok || json?.success === false) {
      throw new Error(json?.message || '业务员列表加载失败');
    }
    return json;
  }, {
    onError: (error: any) => {
      message.error(error?.message || '业务员列表加载失败');
    },
  });

  const salespersonOptions = Array.isArray(salespeopleData?.data)
    ? salespeopleData.data
        .filter((item: any) => item.isActive !== false)
        .map((item: any) => ({ label: item.name, value: item.name }))
    : [];

  useEffect(() => {
    if (activeTab === 'submit' && searchKeyword.trim()) {
      runSearchCards(searchKeyword).catch(() => undefined);
    }
  }, [activeTab]);

  const handleSearchCards = async () => {
    const keyword = searchKeyword.trim();
    if (!keyword) {
      message.warning('请输入卡号或姓名');
      return;
    }
    try {
      await runSearchCards(keyword);
    } catch (error: any) {
      message.error(error?.message || '卡片列表加载失败');
    }
  };

  const handleSaveConfig = async () => {
    try {
      const values = await configForm.validateFields();
      await saveSecondChargeConfig(values);
      message.success('二充配置已保存');
      refreshConfig();
    } catch (error: any) {
      if (error?.errorFields) return;
      message.error(error?.message || '保存失败');
    }
  };

  const handleReview = async (record: any, action: 'approve' | 'return') => {
    const submitReview = async (reviewNote?: string) => {
      await updateSecondChargeRequest(record.id, {
        action,
        reviewNote,
      });
      message.success(action === 'approve' ? '二充已通过' : '二充已退回');
      refreshReview();
      refreshSummary();
    };

    try {
      if (action === 'return') {
        openSecondChargeReturnModal(async (reason) => {
          await submitReview(reason);
        });
        return;
      }
      await submitReview(undefined);
    } catch (error: any) {
      if (error?.message === 'RETURN_REASON_REQUIRED') return;
      message.error(error?.message || (action === 'approve' ? '审批失败' : '退回失败'));
    }
  };

  const handleOpenSubmit = (record: CardRow) => {
    setCurrentCard(record);
    submitForm.setFieldsValue({
      salespersonName: record.salespersonName || undefined,
      submitAsUserId: record.agentLv3Id,
      submitNote: '',
    });
    setSubmitModalOpen(true);
  };

  const handleSubmitOnBehalf = async () => {
    try {
      const values = await submitForm.validateFields();
      if (!currentCard) return;
      await createSecondChargeRequest({
        cardId: currentCard.id,
        submitAsUserId: values.submitAsUserId,
        salespersonName: values.salespersonName,
        submitNote: values.submitNote,
      });
      message.success('二充申请已提交');
      setSubmitModalOpen(false);
      setCurrentCard(null);
      submitForm.resetFields();
      refreshReview();
      refreshSummary();
      runSearchCards(searchKeyword).catch(() => undefined);
    } catch (error: any) {
      if (error?.errorFields) return;
      message.error(error?.message || '提交失败');
    }
  };

  const applicantOptions = useMemo(() => {
    if (!currentCard) return [];
    return [
      currentCard.agentLv1Id ? { value: currentCard.agentLv1Id, label: `${currentCard.agentLv1Name}（一级代理）` } : null,
      currentCard.agentLv2Id ? { value: currentCard.agentLv2Id, label: `${currentCard.agentLv2Name}（二级代理）` } : null,
      currentCard.agentLv3Id ? { value: currentCard.agentLv3Id, label: `${currentCard.agentLv3Name}（三级代理）` } : null,
    ].filter(Boolean) as Array<{ value: number; label: string }>;
  }, [currentCard]);

  const renderReviewTab = () => (
    <>
      {!isAdmin && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="这里可以查看你和下级的二充记录"
          description={
            <Space wrap>
              <span>新申请和退回后重提，请到台账列表操作。</span>
              <Button type="link" style={{ paddingInline: 0 }} onClick={() => history.push('/ledger/list')}>
                去台账列表
              </Button>
            </Space>
          }
        />
      )}
      <ProCard gutter={[16, 16]} ghost style={{ marginBottom: 16 }}>
        <StatisticCard.Group direction="row">
          <StatisticCard colSpan={{ xs: 24, sm: 12, md: 6 }} statistic={{ title: '本月通过笔数', value: summary?.approvedCount || 0, icon: <CheckCircleOutlined style={{ color: '#52c41a' }} /> }} />
          <StatisticCard colSpan={{ xs: 24, sm: 12, md: 6 }} statistic={{ title: '代理支出', value: summary?.agentAmount || 0, prefix: '¥', precision: 2, icon: <DollarOutlined style={{ color: '#1677ff' }} /> }} />
          <StatisticCard colSpan={{ xs: 24, sm: 12, md: 6 }} statistic={{ title: '业务员支出', value: summary?.salespersonAmount || 0, prefix: '¥', precision: 2, icon: <TeamOutlined style={{ color: '#722ed1' }} /> }} />
          <StatisticCard colSpan={{ xs: 24, sm: 12, md: 6 }} statistic={{ title: '二充总支出', value: summary?.totalAmount || 0, prefix: '¥', precision: 2, icon: <CheckCircleOutlined style={{ color: '#fa8c16' }} /> }} />
        </StatisticCard.Group>
      </ProCard>

      <ProTable
        rowKey="id"
        loading={reviewLoading || summaryLoading}
        dataSource={reviewItems}
        search={false}
        scroll={{ x: 'max-content' }}
        headerTitle={
          <Space wrap>
            <Title level={5} style={{ margin: 0 }}>{isAdmin ? '二充审核' : '二充记录'}</Title>
            <Tag color="blue">{targetMonth.format('YYYY-MM')} 月</Tag>
            {!isAdmin && currentUser?.name ? <Tag>{currentUser.name}</Tag> : null}
          </Space>
        }
        toolbar={{
          filter: (
            <Space wrap>
              <Select
                value={targetMonth.format('YYYY-MM')}
                style={{ width: 140 }}
                options={Array.from({ length: 12 }).map((_, idx) => {
                  const month = dayjs().subtract(idx, 'month').format('YYYY-MM');
                  return { value: month, label: month };
                })}
                onChange={(value) => setTargetMonth(dayjs(`${value}-01`))}
              />
              <Button size="small" type={reviewStatus === 'pending' ? 'primary' : 'default'} onClick={() => setReviewStatus('pending')}>待审批</Button>
              <Button size="small" type={reviewStatus === 'returned' ? 'primary' : 'default'} onClick={() => setReviewStatus('returned')}>退回修改</Button>
              <Button size="small" type={reviewStatus === 'approved' ? 'primary' : 'default'} onClick={() => setReviewStatus('approved')}>已通过</Button>
              <Button size="small" type={reviewStatus === 'all' ? 'primary' : 'default'} onClick={() => setReviewStatus('all')}>全部</Button>
            </Space>
          ),
        }}
        columns={[
          { title: '卡号', dataIndex: 'cardNo', width: 140, render: (val: string) => <Text copyable>{val}</Text> },
          { title: '用户', dataIndex: 'userName', width: 120 },
          { title: '申请人', dataIndex: 'submitterName', width: 120 },
          { title: '角色', dataIndex: 'applicantRole', width: 100, render: (val: string) => ROLE_LABEL_MAP[val] || val },
          { title: '分组', dataIndex: 'groupNames', width: 180, render: (val: string) => val || '-' },
          { title: '业务员', dataIndex: 'salespersonName', width: 120, render: (val: string) => val || '-' },
          { title: '代理金额', dataIndex: 'agentAmount', width: 110, render: (val: number) => `¥${Number(val || 0).toFixed(2)}` },
          { title: '业务员金额', dataIndex: 'salespersonAmount', width: 120, render: (val: number) => `¥${Number(val || 0).toFixed(2)}` },
          { title: '提交时间', dataIndex: 'submittedAt', width: 160 },
          { title: '审批月份', dataIndex: 'approvedMonth', width: 110, render: (val: string) => val || '-' },
          {
            title: '状态',
            dataIndex: 'status',
            width: 100,
            render: (val: string) => {
              const meta = STATUS_MAP[val] || { color: 'default', text: val || '-' };
              return <Tag color={meta.color}>{meta.text}</Tag>;
            },
          },
          {
            title: '操作',
            width: 180,
            fixed: 'right',
            render: (_: any, record: any) => {
              if (!isAdmin) return <Text type="secondary">-</Text>;
              if (record.status !== 'pending') return <Text type="secondary">-</Text>;
              return (
                <Space size={8}>
                  <Popconfirm title="确认通过这笔二充？" onConfirm={() => handleReview(record, 'approve')}>
                    <a>通过</a>
                  </Popconfirm>
                  <a style={{ color: '#fa8c16' }} onClick={() => handleReview(record, 'return')}>退回</a>
                </Space>
              );
            },
          },
        ]}
      />
    </>
  );

  const renderAgentTab = () => (
    <>
      <ProCard gutter={[16, 16]} ghost style={{ marginBottom: 16 }}>
        <StatisticCard.Group direction="row">
          <StatisticCard colSpan={{ xs: 24, sm: 12, md: 6 }} statistic={{ title: '本月已提交', value: summary?.recordCount || 0, icon: <CheckCircleOutlined style={{ color: '#1677ff' }} /> }} />
          <StatisticCard colSpan={{ xs: 24, sm: 12, md: 6 }} statistic={{ title: '待处理', value: summary?.pendingCount || 0, icon: <ReloadOutlined style={{ color: '#faad14' }} /> }} />
          <StatisticCard colSpan={{ xs: 24, sm: 12, md: 6 }} statistic={{ title: '已退回', value: summary?.returnedCount || 0, icon: <TeamOutlined style={{ color: '#fa8c16' }} /> }} />
          <StatisticCard colSpan={{ xs: 24, sm: 12, md: 6 }} statistic={{ title: '已通过金额', value: summary?.totalAmount || 0, prefix: '¥', precision: 2, icon: <DollarOutlined style={{ color: '#52c41a' }} /> }} />
        </StatisticCard.Group>
      </ProCard>

      <Card bordered={false} style={{ borderRadius: 16, marginBottom: 16 }}>
        <Space wrap style={{ width: '100%', justifyContent: 'space-between' }}>
          <Space wrap>
            <Select
              value={targetMonth.format('YYYY-MM')}
              style={{ width: 140 }}
              options={Array.from({ length: 12 }).map((_, idx) => {
                const month = dayjs().subtract(idx, 'month').format('YYYY-MM');
                return { value: month, label: month };
              })}
              onChange={(value) => setTargetMonth(dayjs(`${value}-01`))}
            />
            <Button size="small" type={reviewStatus === 'pending' ? 'primary' : 'default'} onClick={() => setReviewStatus('pending')}>待处理</Button>
            <Button size="small" type={reviewStatus === 'returned' ? 'primary' : 'default'} onClick={() => setReviewStatus('returned')}>退回修改</Button>
            <Button size="small" type={reviewStatus === 'approved' ? 'primary' : 'default'} onClick={() => setReviewStatus('approved')}>已通过</Button>
            <Button size="small" type={reviewStatus === 'all' ? 'primary' : 'default'} onClick={() => setReviewStatus('all')}>全部</Button>
          </Space>
          <Button type="primary" onClick={() => history.push('/ledger/list')}>去台账申请</Button>
        </Space>
      </Card>

      <ProTable
        rowKey="id"
        loading={reviewLoading || summaryLoading}
        dataSource={reviewItems}
        search={false}
        scroll={{ x: 'max-content' }}
        headerTitle="我的二充"
        columns={[
          { title: '卡号', dataIndex: 'cardNo', width: 140, render: (val: string) => <Text copyable>{val}</Text> },
          { title: '用户', dataIndex: 'userName', width: 120 },
          { title: '分组', dataIndex: 'groupNames', width: 180, render: (val: string) => val || '-' },
          { title: '业务员', dataIndex: 'salespersonName', width: 120, render: (val: string) => val || '-' },
          { title: '代理金额', dataIndex: 'agentAmount', width: 110, render: (val: number) => `¥${Number(val || 0).toFixed(2)}` },
          { title: '业务员金额', dataIndex: 'salespersonAmount', width: 120, render: (val: number) => `¥${Number(val || 0).toFixed(2)}` },
          {
            title: '状态',
            dataIndex: 'status',
            width: 100,
            render: (val: string) => {
              const meta = STATUS_MAP[val] || { color: 'default', text: val || '-' };
              return <Tag color={meta.color}>{meta.text}</Tag>;
            },
          },
          { title: '提交时间', dataIndex: 'submittedAt', width: 160 },
          { title: '退回原因', dataIndex: 'reviewNote', width: 220, render: (val: string) => val || '-' },
        ]}
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="当前月份暂无二充记录" /> }}
      />
    </>
  );

  const renderConfigTab = () => (
    <Card bordered={false} style={{ borderRadius: 16 }} loading={configLoading}>
      <Alert
        type="info"
        showIcon
        style={{ marginBottom: 16 }}
        message="二充为独立审批支出"
        description="代理在台账里提交二充申请，管理员在这里审批。通过后按审批月份计入当月支出，不进入二次核销。"
      />
      <Form layout="vertical" form={configForm}>
        <Form.Item label="开启二充" name="enabled" valuePropName="checked">
          <Switch checkedChildren="开启" unCheckedChildren="关闭" />
        </Form.Item>
        <Row gutter={16}>
          <Col xs={24} md={8}>
            <Form.Item label="代理金额" name="agentAmount" rules={[{ required: true, message: '请输入代理金额' }]}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="业务员金额" name="salespersonAmount" rules={[{ required: true, message: '请输入业务员金额' }]}>
              <InputNumber min={0} precision={2} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
          <Col xs={24} md={8}>
            <Form.Item label="办卡后几日内提交有效" name="validDays" rules={[{ required: true, message: '请输入有效天数' }]}>
              <InputNumber min={1} max={365} precision={0} style={{ width: '100%' }} />
            </Form.Item>
          </Col>
        </Row>
        <Button type="primary" onClick={handleSaveConfig}>保存配置</Button>
      </Form>
    </Card>
  );

  const renderSubmitTab = () => (
    <>
      <Card bordered={false} style={{ borderRadius: 16, marginBottom: 16 }}>
        <Space wrap>
          <Input
            style={{ width: 280 }}
            placeholder="搜索卡号或姓名"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            onPressEnter={handleSearchCards}
          />
          <Button type="primary" icon={<ReloadOutlined />} onClick={handleSearchCards}>查询卡片</Button>
          <Text type="secondary">管理员可帮一级、二级、三级代理提交二充申请。当前有效期：{config?.validDays || 7}天。</Text>
        </Space>
      </Card>
      <ProTable
        rowKey="id"
        loading={cardsLoading}
        search={false}
        dataSource={cards}
        scroll={{ x: 'max-content' }}
        headerTitle="管理员代提交"
        locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="输入卡号或姓名后查询" /> }}
        columns={[
          { title: '卡号', dataIndex: 'cardNo', width: 140, render: (val: string) => <Text copyable>{val}</Text> },
          { title: '用户', dataIndex: 'userName', width: 120 },
          { title: '办理日期', dataIndex: 'activatedAt', width: 120 },
          { title: '分组', dataIndex: 'groupNames', width: 180, render: (val: string) => val || '-' },
          { title: '业务员', dataIndex: 'salespersonName', width: 120, render: (val: string) => val || '-' },
          {
            title: '二充状态',
            dataIndex: 'secondChargeStatus',
            width: 120,
            render: (val: string) => val ? <Tag color={STATUS_MAP[val]?.color || 'default'}>{STATUS_MAP[val]?.text || val}</Tag> : <Tag>未申请</Tag>,
          },
          {
            title: '操作',
            width: 140,
            fixed: 'right',
            render: (_: any, record: CardRow) => {
              if (!config?.enabled) return <Text type="secondary">未开启</Text>;
              if (record.secondChargeStatus === 'approved' || record.secondChargeStatus === 'pending') return <Text type="secondary">不可提交</Text>;
              return <a onClick={() => handleOpenSubmit(record)}>{record.secondChargeStatus === 'returned' ? '重新提交' : '帮代理提交'}</a>;
            },
          },
        ]}
      />
    </>
  );

  return (
    <PageContainer
      header={{
        title: '二充管理',
        subTitle: isAdmin ? '审核、配置和管理员代提交' : '查看自己的二充记录，并从台账发起申请',
      }}
    >
      {isAdmin ? (
        <Tabs
          activeKey={activeTab}
          onChange={(key) => setActiveTab(key as any)}
          items={[
            { key: 'review', label: '二充审核', children: renderReviewTab() },
            { key: 'config', label: '二充配置', children: renderConfigTab() },
            { key: 'submit', label: '管理员代提交', children: renderSubmitTab() },
          ]}
        />
      ) : (
        renderAgentTab()
      )}

      <Modal
        open={submitModalOpen}
        title="管理员代提交二充"
        onCancel={() => setSubmitModalOpen(false)}
        onOk={handleSubmitOnBehalf}
        okText="确认提交"
        destroyOnClose
      >
        {currentCard ? (
          <Form layout="vertical" form={submitForm}>
            <Alert style={{ marginBottom: 16 }} type="info" showIcon message="提交后进入待审批，按审批通过月份计入支出。" />
            <Row gutter={12}>
              <Col span={12}><Text type="secondary">卡号</Text><div>{currentCard.cardNo}</div></Col>
              <Col span={12}><Text type="secondary">用户</Text><div>{currentCard.userName}</div></Col>
              <Col span={12}><Text type="secondary">办理日期</Text><div>{currentCard.activatedAt}</div></Col>
              <Col span={12}><Text type="secondary">当前业务员</Text><div>{currentCard.salespersonName || '-'}</div></Col>
            </Row>
            <Form.Item name="submitAsUserId" label="提交给谁" rules={[{ required: true, message: '请选择代理' }]} style={{ marginTop: 16 }}>
              <Select options={applicantOptions} />
            </Form.Item>
            <Form.Item name="salespersonName" label="业务员" rules={[{ required: true, message: '请选择或填写业务员' }]}>
              <AutoComplete
                options={salespersonOptions}
                placeholder="请选择或填写业务员"
                filterOption={(inputValue, option) => String(option?.value || '').toLowerCase().includes(inputValue.toLowerCase())}
              />
            </Form.Item>
            <Row gutter={12}>
              <Col span={12}><Text type="secondary">代理金额</Text><div>¥{Number(config?.agentAmount || 0).toFixed(2)}</div></Col>
              <Col span={12}><Text type="secondary">业务员金额</Text><div>¥{Number(config?.salespersonAmount || 0).toFixed(2)}</div></Col>
            </Row>
            <Form.Item name="submitNote" label="申请备注" style={{ marginTop: 16 }}>
              <Input.TextArea rows={3} maxLength={500} />
            </Form.Item>
          </Form>
        ) : null}
      </Modal>
    </PageContainer>
  );
};

export default SecondChargePage;
