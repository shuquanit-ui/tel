import { PageContainer } from '@ant-design/pro-components';
import { useModel } from '@umijs/max';
import { useRequest } from 'ahooks';
import {
  Alert,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Empty,
  Form,
  InputNumber,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import { BarChartOutlined, DeleteOutlined, EyeInvisibleOutlined, EyeOutlined, PlusOutlined } from '@ant-design/icons';
import React, { useEffect, useMemo, useState } from 'react';
import dayjs from 'dayjs';

const { Title, Text, Paragraph } = Typography;

type PerformanceTarget = {
  id: string;
  departmentId: number;
  departmentName: string;
  metric: 'amount' | 'cards';
  targetValue: number;
  startMonth: string;
  endMonth: string;
  enabled: boolean;
};

const RankingConfig: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const isGroupManager = currentUser?.role === 'groupManager';
  const [form] = Form.useForm();
  const [targets, setTargets] = useState<PerformanceTarget[]>([]);

  const { data: config, loading, refresh } = useRequest(async () => {
    const res = await fetch('/api/admin/ranking-config');
    return res.json();
  });

  const { data: departmentsResponse } = useRequest(async () => {
    const res = await fetch('/api/departments');
    return res.json();
  });

  const departments = useMemo(
    () => (Array.isArray(departmentsResponse?.data) ? departmentsResponse.data : []).filter((item: any) => item.level === '大部门'),
    [departmentsResponse],
  );
  const managedDepartmentNames = useMemo(
    () => departments.map((item: any) => item.name).filter(Boolean),
    [departments],
  );

  useEffect(() => {
    if (config?.data) {
      form.setFieldsValue({
        enabled: config.data.enabled,
        showFullName: config.data.showFullName,
        showDetailData: config.data.showDetailData,
        performanceEnabled: config.data.performanceEnabled,
      });
      setTargets(Array.isArray(config.data.performanceTargets) ? config.data.performanceTargets : []);
    }
  }, [config, form]);

  const handleAddTarget = () => {
    if (remainingDepartments.length === 0) {
      message.info('所有部门都已经配置过业绩规则了，如需调整请直接修改现有规则');
      return;
    }
    setTargets((prev) => [
      ...prev,
      {
        id: `target-${Date.now()}`,
        departmentId: remainingDepartments[0]?.id || 0,
        departmentName: remainingDepartments[0]?.name || '',
        metric: 'amount',
        targetValue: 0,
        startMonth: dayjs().format('YYYY-MM'),
        endMonth: dayjs().format('YYYY-MM'),
        enabled: true,
      },
    ]);
  };

  const updateTarget = (id: string, patch: Partial<PerformanceTarget>) => {
    setTargets((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const duplicateDepartmentIds = targets
        .map((item) => item.departmentId)
        .filter((departmentId, index, list) => departmentId > 0 && list.indexOf(departmentId) !== index);
      if (duplicateDepartmentIds.length > 0) {
        message.error('同一个部门只能设置一条业绩规则，请先删除重复项');
        return;
      }
      if (targets.some((item) => item.startMonth > item.endMonth)) {
        message.error('开始月份不能晚于结束月份，请调整业绩时间范围');
        return;
      }
      const nextTargets = targets
        .filter((item) => item.departmentId > 0 && item.startMonth && item.endMonth && item.targetValue >= 0)
        .map((item) => ({
          ...item,
          departmentName: departments.find((dept: any) => dept.id === item.departmentId)?.name || item.departmentName,
        }));

      const res = await fetch('/api/admin/ranking-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...values,
          performanceTargets: nextTargets,
        }),
      });
      const result = await res.json();
      if (result.success) {
        message.success('排名与业绩配置已保存');
        refresh();
      } else {
        message.error(result.errorMessage || '保存失败');
      }
    } catch {
      message.error('保存失败');
    }
  };

  const rankingEnabled = Form.useWatch('enabled', form);
  const showFullName = Form.useWatch('showFullName', form);
  const showDetailData = Form.useWatch('showDetailData', form);
  const performanceEnabled = Form.useWatch('performanceEnabled', form);

  const enabledTargetCount = targets.filter((item) => item.enabled).length;
  const amountTargetCount = targets.filter((item) => item.metric === 'amount').length;
  const cardTargetCount = targets.filter((item) => item.metric === 'cards').length;
  const usedDepartmentIds = targets.map((item) => item.departmentId).filter((item) => item > 0);
  const remainingDepartments = departments.filter((item: any) => !usedDepartmentIds.includes(item.id));

  return (
    <PageContainer
      header={{
        title: isGroupManager ? '分组业绩管理' : '团队排名配置',
        subTitle: isGroupManager ? '你可以为自己负责分组下的一级部门设置业绩目标；排名仍为全局总排名' : '控制排名页展示方式，并为每个部门按月设置业绩目标',
      }}
    >
      <Row gutter={[16, 16]}>
        <Col xs={24} xl={16}>
          <Card loading={loading} style={{ borderRadius: 24 }}>
            <Form
              form={form}
              layout="vertical"
              initialValues={{
                enabled: false,
                showFullName: false,
                showDetailData: false,
                performanceEnabled: false,
              }}
            >
              <Alert
                message="排名功能说明"
                description={isGroupManager ? '你只能配置自己负责分组下一级部门的业绩目标；排名仍然是全局总排名。' : '排名页控制谁能看、看多少；业绩管理控制各部门在一个时间区间内按金额或开卡量的目标。'}
                type="info"
                showIcon
                style={{ marginBottom: 24 }}
              />

              {isGroupManager ? (
                <Card
                  size="small"
                  style={{
                    marginBottom: 20,
                    borderRadius: 20,
                    border: '1px solid #e8d5ff',
                    background: '#faf5ff',
                  }}
                >
                  <Space direction="vertical" size={10} style={{ width: '100%' }}>
                    <Space>
                      <Tag color="purple">分组管理员</Tag>
                      <Text type="secondary">你维护的是分组下的一级部门业绩目标，不会影响总排名口径。</Text>
                    </Space>
                    <Space wrap>
                      {managedDepartmentNames.length > 0 ? (
                        managedDepartmentNames.map((name) => (
                          <Tag key={name} color="purple">
                            {name}
                          </Tag>
                        ))
                      ) : (
                        <Text type="secondary">当前还没有分配到可管理的一级部门。</Text>
                      )}
                    </Space>
                  </Space>
                </Card>
              ) : null}

              {!isGroupManager ? <Title level={5}>排名显示</Title> : null}

              {!isGroupManager ? (
                <>
                  <Form.Item label="启用团队排名" name="enabled" valuePropName="checked">
                    <Switch checkedChildren="已开启" unCheckedChildren="已关闭" />
                  </Form.Item>
                  <Paragraph type="secondary" style={{ marginTop: -16, marginBottom: 20 }}>
                    关闭后，代理无法进入团队排名页。
                  </Paragraph>
                </>
              ) : null}

              {!isGroupManager ? (
                <>
                  <Row gutter={16}>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label={<Space>{showFullName ? <EyeOutlined /> : <EyeInvisibleOutlined />}<Text strong>显示完整姓名</Text></Space>}
                        name="showFullName"
                        valuePropName="checked"
                      >
                        <Switch disabled={!rankingEnabled} checkedChildren="显示全名" unCheckedChildren="姓名脱敏" />
                      </Form.Item>
                    </Col>
                    <Col xs={24} md={12}>
                      <Form.Item
                        label={<Space><BarChartOutlined /><Text strong>显示详细数据</Text></Space>}
                        name="showDetailData"
                        valuePropName="checked"
                      >
                        <Switch disabled={!rankingEnabled} checkedChildren="显示详情" unCheckedChildren="仅显示排名" />
                      </Form.Item>
                    </Col>
                  </Row>
                  <Divider />
                </>
              ) : null}

              <Title level={5}>业绩管理</Title>

              <Form.Item label="启用业绩目标" name="performanceEnabled" valuePropName="checked">
                <Switch checkedChildren="已开启" unCheckedChildren="已关闭" />
              </Form.Item>
              <Paragraph type="secondary" style={{ marginTop: -16, marginBottom: 20 }}>
                开启后，排名详情会展示部门在配置时间区间内的业绩目标、完成率和差距。
              </Paragraph>

              <Card
                size="small"
                title="部门业绩目标"
                extra={
                  <Button type="dashed" icon={<PlusOutlined />} onClick={handleAddTarget} disabled={remainingDepartments.length === 0}>
                    新增目标
                  </Button>
                }
                style={{ borderRadius: 20 }}
              >
                {targets.length > 0 ? (
                  <Table
                    rowKey="id"
                    pagination={false}
                    size="small"
                    scroll={{ x: 860 }}
                    dataSource={targets}
                    columns={[
                      {
                        title: '部门',
                        dataIndex: 'departmentId',
                        width: 220,
                        render: (value, record: PerformanceTarget) => (
                          <Select
                            value={value || undefined}
                            placeholder="选择部门"
                            style={{ width: '100%' }}
                            onChange={(next) => {
                              if (targets.some((item) => item.id !== record.id && item.departmentId === next)) {
                                message.warning('这个部门已经有一条业绩规则了，请直接修改原有规则');
                                return;
                              }
                              const matched = departments.find((dept: any) => dept.id === next);
                              updateTarget(record.id, { departmentId: next, departmentName: matched?.name || '' });
                            }}
                            options={departments
                              .filter((item: any) => item.id === record.departmentId || !targets.some((target) => target.id !== record.id && target.departmentId === item.id))
                              .map((item: any) => ({
                                label: item.name,
                                value: item.id,
                              }))}
                          />
                        ),
                      },
                      {
                        title: '目标口径',
                        dataIndex: 'metric',
                        width: 120,
                        render: (value, record: PerformanceTarget) => (
                          <Select
                            value={value}
                            style={{ width: '100%' }}
                            onChange={(next) => updateTarget(record.id, { metric: next })}
                            options={[
                              { label: '按金额', value: 'amount' },
                              { label: '按开卡量', value: 'cards' },
                            ]}
                          />
                        ),
                      },
                      {
                        title: '目标值',
                        dataIndex: 'targetValue',
                        width: 140,
                        render: (value, record: PerformanceTarget) => (
                          <InputNumber
                            min={0}
                            precision={record.metric === 'amount' ? 2 : 0}
                            value={value}
                            style={{ width: '100%' }}
                            addonAfter={record.metric === 'amount' ? '元' : '张'}
                            onChange={(next) => updateTarget(record.id, { targetValue: Number(next || 0) })}
                          />
                        ),
                      },
                      {
                        title: '开始月份',
                        dataIndex: 'startMonth',
                        width: 150,
                        render: (value, record: PerformanceTarget) => (
                          <DatePicker
                            picker="month"
                            allowClear={false}
                            value={value ? dayjs(`${value}-01`) : dayjs()}
                            style={{ width: '100%' }}
                            onChange={(next) => updateTarget(record.id, { startMonth: (next || dayjs()).format('YYYY-MM') })}
                          />
                        ),
                      },
                      {
                        title: '结束月份',
                        dataIndex: 'endMonth',
                        width: 150,
                        render: (value, record: PerformanceTarget) => (
                          <DatePicker
                            picker="month"
                            allowClear={false}
                            value={value ? dayjs(`${value}-01`) : dayjs()}
                            style={{ width: '100%' }}
                            onChange={(next) => updateTarget(record.id, { endMonth: (next || dayjs()).format('YYYY-MM') })}
                          />
                        ),
                      },
                      {
                        title: '启用',
                        dataIndex: 'enabled',
                        width: 90,
                        render: (value, record: PerformanceTarget) => (
                          <Switch
                            checked={value}
                            onChange={(next) => updateTarget(record.id, { enabled: next })}
                          />
                        ),
                      },
                      {
                        title: '操作',
                        key: 'actions',
                        width: 80,
                        render: (_, record: PerformanceTarget) => (
                          <Button
                            danger
                            type="text"
                            icon={<DeleteOutlined />}
                            onClick={() => setTargets((prev) => prev.filter((item) => item.id !== record.id))}
                          />
                        ),
                      },
                    ]}
                  />
                ) : (
                  <Empty
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                    description="还没有业绩目标。你可以按部门、按起始月份和结束月份添加金额或开卡量目标。"
                  />
                )}
              </Card>

              <Divider />

              <Space>
                <Button type="primary" onClick={handleSave} loading={loading}>
                  保存配置
                </Button>
                <Button
                  onClick={() => {
                    form.resetFields();
                    setTargets(Array.isArray(config?.data?.performanceTargets) ? config.data.performanceTargets : []);
                  }}
                >
                  重置
                </Button>
              </Space>
            </Form>
          </Card>
        </Col>

        <Col xs={24} xl={8}>
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <Card title={isGroupManager ? '权限说明' : '当前状态'} style={{ borderRadius: 24 }}>
              <Space direction="vertical" style={{ width: '100%' }}>
                <div><Text type="secondary">排名功能：</Text><Text strong style={{ color: rankingEnabled ? '#52c41a' : '#ff4d4f' }}>{rankingEnabled ? '已开启' : '已关闭'}</Text></div>
                {!isGroupManager ? <div><Text type="secondary">姓名显示：</Text><Text strong>{!rankingEnabled ? '-' : showFullName ? '显示全名' : '姓名脱敏'}</Text></div> : null}
                {!isGroupManager ? <div><Text type="secondary">数据显示：</Text><Text strong>{!rankingEnabled ? '-' : showDetailData ? '显示详细数据' : '仅显示排名'}</Text></div> : null}
                <div><Text type="secondary">业绩目标：</Text><Text strong style={{ color: performanceEnabled ? '#52c41a' : '#ff4d4f' }}>{performanceEnabled ? '已开启' : '已关闭'}</Text></div>
                {isGroupManager ? <Text type="secondary">你只能维护自己负责分组下一级部门的业绩目标，无法修改全局排名展示。</Text> : null}
              </Space>
            </Card>

            <Card title="业绩目标概览" style={{ borderRadius: 24 }}>
              <Row gutter={[12, 12]}>
                <Col span={12}>
                  <Statistic title="启用目标" value={enabledTargetCount} suffix="条" />
                </Col>
                <Col span={12}>
                  <Statistic title="金额目标" value={amountTargetCount} suffix="条" />
                </Col>
                <Col span={12}>
                  <Statistic title="开卡量目标" value={cardTargetCount} suffix="条" />
                </Col>
                <Col span={12}>
                  <Statistic title="部门数" value={departments.length} suffix="个" />
                </Col>
              </Row>
            </Card>

            <Card title="使用建议" style={{ borderRadius: 24 }}>
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Alert
                  showIcon
                  type="info"
                  message="按月设置目标"
                  description="请用开始月份和结束月份定义一个业绩周期。排名详情会在这个时间范围内读取部门目标。"
                />
                <Alert
                  showIcon
                  type="success"
                  message="按金额或按开卡量二选一"
                  description="一个部门某个月可以按金额考核，也可以按开卡量考核，排名详情会按你选择的口径展示完成率。"
                />
              </Space>
            </Card>
          </Space>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default RankingConfig;
