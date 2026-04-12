import { CopyOutlined, DeleteOutlined, EditOutlined, QuestionCircleOutlined } from '@ant-design/icons';
import type { ActionType } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProForm,
  ProFormDependency,
  ProFormDigit,
  ProFormGroup,
  ProFormList,
  ProFormSelect,
  ProFormSwitch,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import {
  Badge,
  Button,
  Card,
  Col,
  message,
  Popconfirm,
  Row,
  Space,
  Statistic,
  Tabs,
  Tag,
  Typography,
  Alert,
} from 'antd';
import React from 'react';

const ROLE_FORM_TO_API: Record<string, 'lv1' | 'lv2' | 'lv3'> = {
  L1: 'lv1',
  L2: 'lv2',
  L3: 'lv3',
};

const ROLE_API_TO_FORM: Record<string, 'L1' | 'L2' | 'L3'> = {
  lv1: 'L1',
  lv2: 'L2',
  lv3: 'L3',
};

type TemplateApiRow = {
  id: number;
  name: string;
  scope?: 'dept' | 'personal';
  scopeType?: 'department' | 'person';
  enabled?: boolean;
  isActive?: boolean;
  totalPeriods?: number;
  upstreamPrice?: number;
  includeBroadband?: boolean;
  includeBroadbandCommission?: boolean;
  firstPeriodDistributions?: Array<{ beneficiaryRole: 'lv1' | 'lv2' | 'lv3'; amount: number }>;
  recurringPeriodDistributions?: Array<{ beneficiaryRole: 'lv1' | 'lv2' | 'lv3'; amount: number }>;
  scheduleDistributions?: Array<{
    beneficiaryRole: 'lv1' | 'lv2' | 'lv3';
    amount: number;
    startPeriod: number;
    repeatCount: number;
    intervalPeriods: number;
  }>;
};

type DepartmentApiRow = {
  id: number;
  name: string;
  managerId?: number | null;
  managerName?: string | null;
  parentDepartmentId?: number | null;
  settlementTemplateId?: number | null;
  currentTemplateId?: number | null;
  currentTemplateName?: string | null;
};

type OverrideApiRow = {
  id: number;
  userId: number;
  userName?: string;
  templateId: number;
  templateName?: string;
};

const roleOptions = [
  { label: '一级', value: 'L1' },
  { label: '二级', value: 'L2' },
  { label: '三级', value: 'L3' },
];

const requiredRule = (messageText: string) => [{ required: true, message: messageText }];

const positiveAmountRules = [
  { required: true, message: '请填写发放金额' },
  {
    validator: async (_: any, value: number | string | undefined) => {
      if (value === undefined || value === null || value === '') {
        throw new Error('请填写发放金额');
      }
      if (Number(value) <= 0) {
        throw new Error('发放金额必须大于 0');
      }
    },
  },
];

function emptyRequestResponse<T>(data: T) {
  return { success: true, data, items: data, total: Array.isArray(data) ? data.length : 0 };
}

function deriveScheduleAllocations(template: Partial<TemplateApiRow>) {
  if (Array.isArray(template.scheduleDistributions) && template.scheduleDistributions.length > 0) {
    return template.scheduleDistributions.map((item: any) => ({
      role: ROLE_API_TO_FORM[item.beneficiaryRole] || 'L1',
      amount: Number(item.amount || 0),
      startPeriod: Number(item.startPeriod || 1),
      repeatCount: Number(item.repeatCount || 1),
      intervalPeriods: Number(item.intervalPeriods || 1),
    }));
  }

  const totalPeriods = Number(template.totalPeriods ?? 1);
  return [
    ...(Array.isArray(template.firstPeriodDistributions) ? template.firstPeriodDistributions : []).map((item: any) => ({
      role: ROLE_API_TO_FORM[item.beneficiaryRole] || 'L1',
      amount: Number(item.amount || 0),
      startPeriod: 1,
      repeatCount: 1,
      intervalPeriods: 1,
    })),
    ...(Array.isArray(template.recurringPeriodDistributions) ? template.recurringPeriodDistributions : []).map((item: any) => ({
      role: ROLE_API_TO_FORM[item.beneficiaryRole] || 'L1',
      amount: Number(item.amount || 0),
      startPeriod: 2,
      repeatCount: Math.max(totalPeriods - 1, 1),
      intervalPeriods: 1,
    })),
  ];
}

function mapTemplateToFormValues(template: TemplateApiRow | null) {
  if (!template) return null;
  const scheduleAllocations = deriveScheduleAllocations(template);
  const maxScheduledPeriod = scheduleAllocations.reduce(
    (max: number, item: any) => Math.max(max, Number(item.startPeriod || 1) + (Number(item.repeatCount || 1) - 1) * Number(item.intervalPeriods || 1)),
    1,
  );
  const hasRecurringPlan = scheduleAllocations.some((item: any) => Number(item.repeatCount || 1) > 1)
    || (Array.isArray(template.recurringPeriodDistributions) && template.recurringPeriodDistributions.length > 0);
  return {
    name: template.name,
    scope: template.scope || (template.scopeType === 'person' ? 'personal' : 'dept'),
    settlementMode: hasRecurringPlan ? 'multi' : 'single',
    totalPeriods: hasRecurringPlan ? Math.max(template.totalPeriods ?? 1, maxScheduledPeriod) : 1,
    upstreamPrice: template.upstreamPrice ?? 0,
    enabled: template.enabled ?? template.isActive ?? true,
    includeBroadband: template.includeBroadband ?? template.includeBroadbandCommission ?? true,
    initialAllocations: hasRecurringPlan
      ? scheduleAllocations
          .filter((item: any) => Number(item.startPeriod || 1) === 1 && Number(item.repeatCount || 1) === 1)
          .map((item: any) => ({ role: item.role, amount: item.amount, startPeriod: 1 }))
      : scheduleAllocations
          .filter((item: any) => Number(item.repeatCount || 1) === 1)
          .map((item: any) => ({
            role: item.role,
            amount: item.amount,
            startPeriod: Number(item.startPeriod || 1),
          })),
    recurringAllocations: scheduleAllocations
      .filter((item: any) => Number(item.repeatCount || 1) > 1)
      .map((item: any) => ({
        role: item.role,
        amount: item.amount,
        startPeriod: Number(item.startPeriod || 2),
        repeatCount: Number(item.repeatCount || 1),
        intervalPeriods: Number(item.intervalPeriods || 1),
      })),
    bonusAllocations: hasRecurringPlan
      ? scheduleAllocations
          .filter((item: any) => Number(item.startPeriod || 1) > 1 && Number(item.repeatCount || 1) === 1)
          .map((item: any) => ({
            role: item.role,
            amount: item.amount,
            startPeriod: Number(item.startPeriod || 2),
          }))
      : [],
  };
}

function buildTemplatePayload(values: any) {
  const isSingleSettlement = values.settlementMode !== 'multi';
  const initialDistributions = (values.initialAllocations || []).map((item: any) => ({
    beneficiaryRole: ROLE_FORM_TO_API[item.role] || 'lv1',
    amount: Number(item.amount || 0),
    startPeriod: isSingleSettlement ? Math.max(1, Number(item.startPeriod || 1)) : 1,
    repeatCount: 1,
    intervalPeriods: 1,
  }));
  const recurringDistributions = (isSingleSettlement ? [] : (values.recurringAllocations || [])).map((item: any) => ({
    beneficiaryRole: ROLE_FORM_TO_API[item.role] || 'lv1',
    amount: Number(item.amount || 0),
    startPeriod: Math.max(2, Number(item.startPeriod || 2)),
    repeatCount: Math.max(1, Number(item.repeatCount || 1)),
    intervalPeriods: Math.max(1, Number(item.intervalPeriods || 1)),
  }));
  const bonusDistributions = (values.bonusAllocations || []).map((item: any) => ({
    beneficiaryRole: ROLE_FORM_TO_API[item.role] || 'lv1',
    amount: Number(item.amount || 0),
    startPeriod: Math.max(isSingleSettlement ? 1 : 2, Number(item.startPeriod || (isSingleSettlement ? 1 : 2))),
    repeatCount: 1,
    intervalPeriods: 1,
  }));

  const scheduleDistributions = [...initialDistributions, ...recurringDistributions, ...bonusDistributions]
    .filter((item: any) => item.amount > 0)
    .sort((a: any, b: any) => a.startPeriod - b.startPeriod || a.beneficiaryRole.localeCompare(b.beneficiaryRole));

  const totalPeriods = scheduleDistributions.reduce(
    (max: number, item: any) => Math.max(max, item.startPeriod + (item.repeatCount - 1) * item.intervalPeriods),
    isSingleSettlement ? 1 : Number(values.totalPeriods || 1),
  );

  const firstPeriodDistributions = scheduleDistributions
    .filter((item: any) => item.startPeriod === 1 && item.repeatCount === 1 && item.intervalPeriods === 1)
    .map(({ beneficiaryRole, amount }: any) => ({ beneficiaryRole, amount }));
  if (!firstPeriodDistributions.length && scheduleDistributions.length > 0) {
    const firstItem = scheduleDistributions[0];
    firstPeriodDistributions.push({
      beneficiaryRole: firstItem.beneficiaryRole,
      amount: firstItem.amount,
    });
  }
  const recurringPeriodDistributions = scheduleDistributions
    .filter((item: any) => item.startPeriod === 2 && item.intervalPeriods === 1 && item.repeatCount === Math.max(totalPeriods - 1, 1))
    .map(({ beneficiaryRole, amount }: any) => ({ beneficiaryRole, amount }));

  return {
    name: values.name,
    scopeType: values.scope === 'personal' ? 'person' : 'department',
    config: {
      totalPeriods,
      includeBroadbandCommission: Boolean(values.includeBroadband),
      defaultUpstreamPrice: Number(values.upstreamPrice || 0),
      firstPeriodDistributions,
      recurringPeriodDistributions,
      scheduleDistributions,
    },
  };
}

function normalizeTemplateRow(template: any): TemplateApiRow {
  return {
    id: Number(template?.id) || 0,
    name: template?.name || '未命名模板',
    scope: template?.scope || (template?.scopeType === 'person' ? 'personal' : 'dept'),
    scopeType: template?.scopeType || (template?.scope === 'personal' ? 'person' : 'department'),
    enabled: template?.enabled ?? template?.isActive ?? true,
    isActive: template?.isActive ?? template?.enabled ?? true,
    totalPeriods: Number(template?.totalPeriods ?? template?.config?.totalPeriods ?? 12),
    upstreamPrice: Number(template?.upstreamPrice ?? template?.config?.defaultUpstreamPrice ?? 0),
    includeBroadband: template?.includeBroadband ?? template?.config?.includeBroadbandCommission ?? true,
    includeBroadbandCommission: template?.includeBroadbandCommission ?? template?.includeBroadband ?? true,
    firstPeriodDistributions: Array.isArray(template?.firstPeriodDistributions)
      ? template.firstPeriodDistributions
      : Array.isArray(template?.config?.firstPeriodDistributions)
        ? template.config.firstPeriodDistributions
        : [],
    recurringPeriodDistributions: Array.isArray(template?.recurringPeriodDistributions)
      ? template.recurringPeriodDistributions
      : Array.isArray(template?.config?.recurringPeriodDistributions)
        ? template.config.recurringPeriodDistributions
        : [],
    scheduleDistributions: Array.isArray(template?.scheduleDistributions)
      ? template.scheduleDistributions
      : Array.isArray(template?.config?.scheduleDistributions)
        ? template.config.scheduleDistributions
        : [],
  };
}

function normalizeDepartmentBindingRow(row: any): DepartmentApiRow {
  return {
    id: Number(row?.id) || 0,
    name: row?.name || '未命名部门',
    managerId: row?.managerId ?? row?.ownerUserId ?? row?.owner_user_id ?? null,
    managerName: row?.managerName ?? row?.ownerName ?? row?.owner_name ?? null,
    parentDepartmentId: row?.parentDepartmentId ?? row?.parent_department_id ?? null,
    settlementTemplateId: row?.settlementTemplateId ?? row?.currentTemplateId ?? row?.current_template_id ?? row?.templateId ?? null,
    currentTemplateId: row?.settlementTemplateId ?? row?.currentTemplateId ?? row?.current_template_id ?? row?.templateId ?? null,
    currentTemplateName: row?.currentTemplateName ?? row?.templateName ?? row?.template_name ?? (typeof row?.currentTemplateId === 'string' ? row.currentTemplateId : null),
  };
}

function getTemplateDraftError(values: any) {
  const name = String(values?.name || '').trim();
  if (!name) {
    return '请先填写模板名称';
  }

  const settlementMode = values?.settlementMode === 'multi' ? 'multi' : 'single';
  const initialAllocations = Array.isArray(values?.initialAllocations) ? values.initialAllocations : [];
  const recurringAllocations = settlementMode === 'multi' ? (Array.isArray(values?.recurringAllocations) ? values.recurringAllocations : []) : [];
  const bonusAllocations = Array.isArray(values?.bonusAllocations) ? values.bonusAllocations : [];

  if (!initialAllocations.length) {
    return settlementMode === 'multi' ? '请至少添加一条首期分配' : '请至少添加一条单次发放规则';
  }

  const validateRow = (
    row: any,
    prefix: string,
    needStartPeriod: boolean,
    needRepeatCount: boolean,
  ) => {
    if (!row?.role) {
      return `${prefix}请先选择层级`;
    }
    if (!Number.isFinite(Number(row.amount)) || Number(row.amount) <= 0) {
      return `${prefix}金额必须大于 0`;
    }
    if (needStartPeriod && (!Number.isFinite(Number(row.startPeriod)) || Number(row.startPeriod) < 1)) {
      return `${prefix}请填写正确的 T+几`;
    }
    if (needRepeatCount && (!Number.isFinite(Number(row.repeatCount)) || Number(row.repeatCount) < 1)) {
      return `${prefix}请填写发放次数`;
    }
    if (needRepeatCount && (!Number.isFinite(Number(row.intervalPeriods)) || Number(row.intervalPeriods) < 1)) {
      return `${prefix}请填写间隔月数`;
    }
    return null;
  };

  for (const [index, row] of initialAllocations.entries()) {
    const error = validateRow(
      row,
      `单次发放第 ${index + 1} 行：`,
      settlementMode === 'single',
      false,
    );
    if (error) return error;
  }

  if (settlementMode === 'multi') {
    if (!recurringAllocations.length) {
      return '多期结算请至少添加一条后续每期分配';
    }
    for (const [index, row] of recurringAllocations.entries()) {
      const error = validateRow(row, `后续每期第 ${index + 1} 行：`, true, true);
      if (error) return error;
    }
    const totalPeriods = Number(values?.totalPeriods || 0);
    const maxNeededPeriod = buildTemplatePayload(values).config.scheduleDistributions.reduce(
      (max: number, item: any) =>
        Math.max(max, Number(item.startPeriod || 1) + (Number(item.repeatCount || 1) - 1) * Number(item.intervalPeriods || 1)),
      1,
    );
    if (!Number.isFinite(totalPeriods) || totalPeriods < maxNeededPeriod) {
      return `总期数不能小于 T+${maxNeededPeriod}`;
    }
  }

  for (const [index, row] of bonusAllocations.entries()) {
    const error = validateRow(row, `额外单次第 ${index + 1} 行：`, true, false);
    if (error) return error;
  }

  if (!buildTemplatePayload(values).config.scheduleDistributions.length) {
    return '请至少填写一条有效分配';
  }

  return null;
}

function getSettlementMode(template: Partial<TemplateApiRow>) {
  const scheduleAllocations = deriveScheduleAllocations(template);
  const hasRecurringPlan = scheduleAllocations.some((item: any) => Number(item.repeatCount || 1) > 1)
    || (Array.isArray(template?.recurringPeriodDistributions) && template.recurringPeriodDistributions.length > 0);
  const isSingle = !hasRecurringPlan;
  return {
    isSingle,
    label: isSingle ? '单期发放' : '多期返还',
    color: isSingle ? 'blue' : 'purple',
  };
}

const SettlementConfig: React.FC = () => {
  const bindDeptActionRef = React.useRef<ActionType | undefined>(undefined);
  const [bindDeptModalVisible, setBindDeptModalVisible] = React.useState(false);
  const [currentBindDept, setCurrentBindDept] = React.useState<any>(null);

  const personalActionRef = React.useRef<ActionType | undefined>(undefined);
  const [personalModalVisible, setPersonalModalVisible] = React.useState(false);

  const templateActionRef = React.useRef<ActionType | undefined>(undefined);
  const [templateModalVisible, setTemplateModalVisible] = React.useState(false);
  const [currentTemplate, setCurrentTemplate] = React.useState<any>(null);
  const [templateModalTitle, setTemplateModalTitle] =
    React.useState('新建模板');
  const templateColumns = [
    {
      title: '模板名称',
      dataIndex: 'name',
      render: (_: any, record: TemplateApiRow) => {
        const mode = getSettlementMode(record);
        return (
          <Space direction="vertical" size={4}>
            <span>{record.name}</span>
            <Tag color={mode.color} bordered={false} style={{ width: 'fit-content', margin: 0 }}>
              {mode.label}
            </Tag>
          </Space>
        );
      },
    },
    {
      title: '适用范围',
      dataIndex: 'scope',
      render: (val: string) => (val === 'personal' ? '个人' : '部门'),
    },
    { title: '总期数', dataIndex: 'totalPeriods' },
    {
      title: '结算节奏',
      key: 'settlementMode',
      render: (_: any, record: TemplateApiRow) => {
        const scheduleAllocations = deriveScheduleAllocations(record);
        const firstTotal = Array.isArray(record.firstPeriodDistributions)
          ? record.firstPeriodDistributions.reduce((sum, item) => sum + Number(item?.amount || 0), 0)
          : 0;
        const recurringTotal = Array.isArray(record.recurringPeriodDistributions)
          ? record.recurringPeriodDistributions.reduce((sum, item) => sum + Number(item?.amount || 0), 0)
          : 0;
        const singleTotal = scheduleAllocations.reduce((sum, item) => sum + Number(item?.amount || 0) * Math.max(Number(item?.repeatCount || 1), 1), 0);
        const mode = getSettlementMode(record);
        return (
          <Space direction="vertical" size={2}>
            <Tag color={mode.color} bordered={false} style={{ width: 'fit-content', margin: 0 }}>
              {mode.label}
            </Tag>
            <Typography.Text type="secondary" style={{ fontSize: 12 }}>
              {mode.isSingle ? `单次合计 ¥${singleTotal.toFixed(2)}` : `首期 ¥${firstTotal.toFixed(2)}，后续每期 ¥${recurringTotal.toFixed(2)}`}
            </Typography.Text>
          </Space>
        );
      },
    },
    { title: '上游价', dataIndex: 'upstreamPrice', valueType: 'money' },
    {
      title: '宽带佣金',
      dataIndex: 'includeBroadband',
      render: (val: boolean) => (
        <Tag color={val ? 'green' : 'red'}>{val ? '是' : '否'}</Tag>
      ),
    },
    {
      title: '操作',
      valueType: 'option',
      fixed: 'right' as const,
      width: 160,
      render: (_: any, record: any) => [
        <a
          key="edit"
          onClick={() => {
            setTemplateModalTitle('编辑模板');
            setCurrentTemplate(normalizeTemplateRow(record));
            setTemplateModalVisible(true);
          }}
        >
          <EditOutlined /> 编辑
        </a>,
        <Popconfirm
          key="toggle"
          title={record.enabled ? '确定要停用此模板吗？' : '确定要启用此模板吗？'}
          onConfirm={async () => {
            await fetch(`/api/settings/settlement-templates/${record.id}`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ isActive: !record.enabled }),
            });
            message.success(record.enabled ? '模板已停用' : '模板已启用');
            templateActionRef.current?.reload();
          }}
        >
          <a style={{ color: record.enabled ? 'red' : '#1677ff' }}>
            {record.enabled ? <><DeleteOutlined /> 停用</> : <><CopyOutlined /> 启用</>}
          </a>
        </Popconfirm>,
      ],
    },
  ];

  return (
    <PageContainer
      header={{
        title: '结算配置管理',
        subTitle: '配置分润规则和模板',
        extra: [
          <Button key="help" type="link" icon={<QuestionCircleOutlined />}>
            配置指南
          </Button>
        ]
      }}
    >
      {/* 配置流程说明 */}
      <Alert
        message="配置流程说明"
        description={
          <div>
            <p style={{ marginBottom: 8 }}>请按以下顺序完成结算配置：</p>
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Tag color="blue">步骤 1</Tag>
                <span>创建结算模板（模板管理）</span>
              </div>
              <div>
                <Tag color="blue">步骤 2</Tag>
                <span>为一级部门绑定模板（部门绑定）</span>
              </div>
              <div>
                <Tag color="blue">步骤 3</Tag>
                <span>设置个人特例（可选）</span>
              </div>
            </Space>
          </div>
        }
        type="info"
        showIcon
        closable
        style={{ marginBottom: 16 }}
      />
      
      <Tabs
        items={[
          {
            key: 'binding',
            label: '一级部门模板绑定',
            children: (
              <>
                <ProTable
                  rowKey="id"
                  actionRef={bindDeptActionRef}
                  headerTitle="大区绑定关系总览"
                  options={false}
                  search={false}
                  request={async () => {
                    const res = await fetch('/api/departments');
                    const json = await res.json();
                    const rows = Array.isArray(json.data) ? json.data : [];
                    const rawItems = Array.isArray(json.items) ? json.items : [];
                    const rawById = new Map(rawItems.map((item: any) => [Number(item.id), item] as const));
                    return emptyRequestResponse(
                      rows.map((row: any) =>
                        normalizeDepartmentBindingRow({
                          ...row,
                          ...(rawById.get(Number(row.id)) || {}),
                        }),
                      ),
                    );
                  }}
                  columns={[
                    { title: '大区网格', dataIndex: 'name' },
                    { title: '一级负责人', dataIndex: 'managerName' },
                    {
                      title: '当前模板',
                      dataIndex: 'currentTemplateName',
                      render: (_: any, record: DepartmentApiRow) => record.currentTemplateName || '未绑定',
                    },
                    {
                      title: '操作',
                      valueType: 'option',
                      fixed: 'right' as const,
                      width: 120,
                      render: (_, record) => (
                        <a
                          onClick={() => {
                            setCurrentBindDept(record);
                            setBindDeptModalVisible(true);
                          }}
                        >
                          调整绑定模型
                        </a>
                      ),
                    },
                  ]}
                  scroll={{ x: 'max-content' }}
                />
                <ModalForm
                  key={`bind-dept-modal-${currentBindDept?.id ?? 'empty'}`}
                  title={`为【${currentBindDept?.name}】绑定结算模板`}
                  open={bindDeptModalVisible}
                  onOpenChange={setBindDeptModalVisible}
                  initialValues={{
                    currentTemplateId: currentBindDept?.settlementTemplateId ?? currentBindDept?.currentTemplateId,
                  }}
                  modalProps={{ destroyOnClose: true }}
                  onFinish={async (values) => {
                    if (!currentBindDept?.id) {
                      message.error('请先选择需要绑定的部门');
                      return false;
                    }
                    const currentTemplateId = Number(values.currentTemplateId);
                    if (!Number.isFinite(currentTemplateId) || currentTemplateId <= 0) {
                      message.error('请先选择可用的部门级模板');
                      return false;
                    }
                    const response = await fetch(
                      `/api/departments/${currentBindDept.id}/template`,
                      {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          currentTemplateId,
                        }),
                      },
                    );
                    const result = await response.json();
                    if (!response.ok || result?.success === false) {
                      message.error(result?.message || '模板绑定失败');
                      return false;
                    }
                    message.success('更新一级部门模版绑定成功');
                    bindDeptActionRef.current?.reload();
                    setBindDeptModalVisible(false);
                    return true;
                  }}
                  width={400}
                  >
                  <ProFormSelect
                    name="currentTemplateId"
                    label="可选部门级模板"
                    rules={[{ required: true }]}
                    request={async () => {
                      const res = await fetch(
                        '/api/settings/settlement-templates',
                      );
                      const json = await res.json();
                      const templates = Array.isArray(json.data) ? json.data : [];
                      const currentTemplateId = Number(currentBindDept?.settlementTemplateId ?? currentBindDept?.currentTemplateId);
                      const activeTemplates = templates
                        .filter((t: any) => (t.scope === 'dept' || t.scopeType === 'department') && (t.enabled ?? t.isActive ?? true))
                        .map((t: any) => ({
                          label: t.name,
                          value: t.id,
                        }));
                      if (Number.isFinite(currentTemplateId) && currentTemplateId > 0) {
                        const selectedTemplate = templates.find((t: any) => Number(t.id) === currentTemplateId);
                        if (selectedTemplate && !activeTemplates.some((item: any) => Number(item.value) === currentTemplateId)) {
                          activeTemplates.unshift({
                            label: `${selectedTemplate.name}${(selectedTemplate.enabled ?? selectedTemplate.isActive ?? true) ? '' : '（当前已绑定，已停用）'}`,
                            value: selectedTemplate.id,
                          });
                        }
                      }
                      return activeTemplates;
                    }}
                  />
                </ModalForm>
              </>
            ),
          },
          {
            key: 'template',
            label: '模板管理',
            children: (
                <ProTable
                  rowKey="id"
                  actionRef={templateActionRef}
                  headerTitle="模板库"
                  request={async () => {
                    const res = await fetch('/api/settings/settlement-templates');
                    const json = await res.json();
                    return emptyRequestResponse(
                      (Array.isArray(json.data) ? json.data : []).map((item: any) => normalizeTemplateRow(item)),
                    );
                  }}
                  columns={templateColumns as any}
                  scroll={{ x: 'max-content' }}
                  toolBarRender={() => [
                  <ModalForm
                    key="add"
                    title={templateModalTitle}
                    open={templateModalVisible}
                    onOpenChange={(v) => {
                      if (!v) setCurrentTemplate(null);
                      setTemplateModalVisible(v);
                    }}
                    initialValues={
                      mapTemplateToFormValues(currentTemplate as TemplateApiRow | null) || {
                        name: '',
                        scope: 'dept',
                        settlementMode: 'single',
                        totalPeriods: 1,
                        upstreamPrice: 0,
                        enabled: true,
                        includeBroadband: true,
                        initialAllocations: [
                          { role: 'L3', amount: 50, startPeriod: 1 },
                          { role: 'L2', amount: 10, startPeriod: 1 },
                          { role: 'L1', amount: 10, startPeriod: 1 },
                        ],
                        recurringAllocations: [],
                        bonusAllocations: [],
                      }
                    }
                    width={1100}
                    trigger={
                      <Button
                        type="primary"
                        onClick={() => {
                          setTemplateModalTitle('新建模板');
                          setCurrentTemplate(null);
                          setTemplateModalVisible(true);
                        }}
                      >
                        新建模板
                      </Button>
                    }
                    onFinish={async (v) => {
                      const draftError = getTemplateDraftError(v);
                      if (draftError) {
                        message.warning(draftError);
                        return false;
                      }
                      const payload = buildTemplatePayload(v);
                      const isEdit = Boolean(currentTemplate?.id);
                      const url = isEdit
                        ? `/api/settings/settlement-templates/${currentTemplate.id}`
                        : '/api/settings/settlement-templates';
                      const method = isEdit ? 'PATCH' : 'POST';

                      const response = await fetch(url, {
                        method,
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          ...payload,
                          isActive: Boolean(v.enabled),
                        }),
                      });
                      const result = await response.json();
                      if (!response.ok || result?.success === false) {
                        message.error(result?.message || '模板保存失败');
                        return false;
                      }
                      message.success(isEdit ? '模板保存成功' : '模板创建成功');
                      setTemplateModalVisible(false);
                      setCurrentTemplate(null);
                      templateActionRef.current?.reload();
                      return true;
                    }}
                    layout="vertical"
                    modalProps={{
                      centered: true,
                      destroyOnClose: true,
                    }}
                  >
                    <Alert
                      showIcon
                      type="info"
                      style={{ marginBottom: 12 }}
                      message="每一行就是一条发放规则：发给谁、每次多少钱、从 T+几开始、发几次、间隔几个月。只有在网月份才会发。"
                    />
                    <ProFormGroup key="base" title="基本信息">
                      <ProFormText
                        name="name"
                        label="模板名称"
                        placeholder="请输入模板名称"
                        width="md"
                        extra="例如：社会代理 200 元"
                        rules={[
                          { required: true, message: '请填写模板名称' },
                          { whitespace: true, message: '模板名称不能为空' },
                        ]}
                      />
                      <ProFormSelect
                        name="scope"
                        label="适用范围"
                        options={[
                          { label: '部门', value: 'dept' },
                          { label: '个人', value: 'personal' },
                        ]}
                        initialValue="dept"
                        width="xs"
                      />
                      <ProFormSelect
                        name="settlementMode"
                        label="结算模式"
                        options={[
                          { label: '单期结算', value: 'single' },
                          { label: '多期结算', value: 'multi' },
                        ]}
                        initialValue="single"
                        width="xs"
                      />
                      <ProFormDependency name={['settlementMode']}>
                        {({ settlementMode = 'single' }) =>
                          settlementMode === 'multi' ? (
                            <ProFormDigit
                              name="totalPeriods"
                              label="总期数"
                              initialValue={12}
                              width="xs"
                              min={2}
                              rules={requiredRule('请填写总期数')}
                            />
                          ) : null
                        }
                      </ProFormDependency>
                      <ProFormDigit
                        name="upstreamPrice"
                        label="默认上游价"
                        initialValue={0}
                        width="xs"
                      />
                      <ProFormSwitch
                        name="enabled"
                        label="启用模板"
                        initialValue={true}
                      />
                      <ProFormSwitch
                        name="includeBroadband"
                        label="宽带卡参与佣金"
                        initialValue={true}
                      />
                    </ProFormGroup>

                    <ProFormDependency name={['settlementMode']}>
                      {({ settlementMode = 'single' }) => {
                        const isSingleSettlementCardTitle = settlementMode !== 'multi';
                        return (
                    <Row gutter={16}>
                      <Col span={17}>
                        <div style={{ display: 'grid', gap: 12 }}>
                          <Card
                            title={isSingleSettlementCardTitle ? '单次发放' : '首期分配'}
                            size="small"
                            style={{ background: '#f8fbff', borderRadius: 16 }}
                            bodyStyle={{ padding: '8px 12px' }}
                            extra={<span style={{ fontSize: 12, color: '#8c8c8c' }}>{isSingleSettlementCardTitle ? '单期模板每条规则都可直接设置 T+几' : '办卡后的首次发放'}</span>}
                          >
                            <ProFormList
                              name="initialAllocations"
                              creatorButtonProps={{
                                position: 'top',
                                creatorButtonText: isSingleSettlementCardTitle ? '添加单次发放' : '添加首期分配',
                              }}
                              rules={[
                                {
                                  validator: async (_: any, value: any[]) => {
                                    if (!Array.isArray(value) || value.length === 0) {
                                      throw new Error(isSingleSettlementCardTitle ? '请至少填写一条单次发放规则' : '请至少填写一条首期分配');
                                    }
                                  },
                                },
                              ]}
                            >
                              <ProFormGroup size={8} align="center">
                                <ProFormSelect
                                  options={roleOptions}
                                  name="role"
                                  label="层级"
                                  width="xs"
                                  rules={requiredRule('请选择分配层级')}
                                />
                                <ProFormDigit
                                  name="amount"
                                  label={isSingleSettlementCardTitle ? '发放金额' : '首期金额'}
                                  min={0.01}
                                  width="xs"
                                  rules={positiveAmountRules}
                                />
                                {isSingleSettlementCardTitle ? (
                                  <ProFormDigit
                                    name="startPeriod"
                                    label="发放账期"
                                    min={1}
                                    fieldProps={{ addonBefore: 'T+' }}
                                    width="xs"
                                    rules={requiredRule('请填写 T+几')}
                                  />
                                ) : null}
                              </ProFormGroup>
                            </ProFormList>
                          </Card>

                          <ProFormDependency name={['settlementMode']}>
                            {({ settlementMode = 'single' }) =>
                              settlementMode === 'multi' ? (
                                <Card
                                  title="后续每期分配"
                                  size="small"
                                  style={{ background: '#f8fbff', borderRadius: 16 }}
                                  bodyStyle={{ padding: '8px 12px' }}
                                  extra={<span style={{ fontSize: 12, color: '#8c8c8c' }}>例如 T+3 开始每 2 个月发 10 元，共 6 次</span>}
                                >
                                  <ProFormList
                                    name="recurringAllocations"
                                    creatorButtonProps={{
                                      position: 'top',
                                      creatorButtonText: '添加后续每期分配',
                                    }}
                                    rules={[
                                      {
                                        validator: async (_: any, value: any[]) => {
                                          if (!Array.isArray(value) || value.length === 0) {
                                            throw new Error('请至少填写一条后续每期分配');
                                          }
                                        },
                                      },
                                    ]}
                                  >
                                    <ProFormGroup size={8} align="center">
                                      <ProFormSelect
                                        options={roleOptions}
                                        name="role"
                                        label="层级"
                                        width="xs"
                                        rules={requiredRule('请选择分配层级')}
                                      />
                                      <ProFormDigit
                                        name="amount"
                                        label="每期金额"
                                        min={0.01}
                                        width="xs"
                                        rules={positiveAmountRules}
                                      />
                                      <ProFormDigit
                                        name="startPeriod"
                                        label="开始账期"
                                        min={2}
                                        fieldProps={{ addonBefore: 'T+' }}
                                        width="xs"
                                        rules={requiredRule('请填写开始账期')}
                                      />
                                      <ProFormDigit
                                        name="repeatCount"
                                        label="发放次数"
                                        min={1}
                                        width="xs"
                                        rules={requiredRule('请填写发放次数')}
                                      />
                                      <ProFormDigit
                                        name="intervalPeriods"
                                        label="间隔月份"
                                        min={1}
                                        width="xs"
                                        rules={requiredRule('请填写间隔月份')}
                                      />
                                    </ProFormGroup>
                                  </ProFormList>
                                </Card>
                              ) : null
                            }
                          </ProFormDependency>

                          <Card
                            title={isSingleSettlementCardTitle ? '延迟单次发放（T+N）' : '额外单次发放'}
                            size="small"
                            style={{ background: '#f8fbff', borderRadius: 16 }}
                            bodyStyle={{ padding: '8px 12px' }}
                            extra={<span style={{ fontSize: 12, color: '#8c8c8c' }}>{isSingleSettlementCardTitle ? '例如 T+3 发放一次 100 元' : '例如 T+4 额外发 100 元'}</span>}
                          >
                            <ProFormList
                              name="bonusAllocations"
                              creatorButtonProps={{
                                position: 'top',
                                creatorButtonText: isSingleSettlementCardTitle ? '添加延迟单次发放' : '添加额外单次发放',
                              }}
                            >
                              <ProFormGroup size={8} align="center">
                                <ProFormSelect
                                  options={roleOptions}
                                  name="role"
                                  label="层级"
                                  width="xs"
                                  rules={requiredRule('请选择分配层级')}
                                />
                                <ProFormDigit
                                  name="amount"
                                  label="金额"
                                  min={0.01}
                                  width="xs"
                                  rules={positiveAmountRules}
                                />
                                <ProFormDigit
                                  name="startPeriod"
                                  label="发放账期"
                                  min={isSingleSettlementCardTitle ? 1 : 2}
                                  fieldProps={{ addonBefore: 'T+' }}
                                  width="xs"
                                  rules={requiredRule('请填写发放账期')}
                                />
                              </ProFormGroup>
                            </ProFormList>
                          </Card>
                        </div>
                      </Col>
                      <Col span={7}>
                        <ProFormDependency
                          name={[
                            'settlementMode',
                            'initialAllocations',
                            'recurringAllocations',
                            'bonusAllocations',
                            'totalPeriods',
                            'scope',
                            'upstreamPrice',
                            'includeBroadband',
                          ]}
                        >
                          {({
                            settlementMode = 'single',
                            initialAllocations = [],
                            recurringAllocations = [],
                            bonusAllocations = [],
                            totalPeriods = 12,
                            scope = 'dept',
                            upstreamPrice = 0,
                            includeBroadband = true,
                          }) => {
                            const isSingleSettlement = settlementMode !== 'multi';
                            const recurringRows = isSingleSettlement ? [] : (Array.isArray(recurringAllocations) ? recurringAllocations : []);
                            const allocations = [
                              ...(Array.isArray(initialAllocations)
                                ? initialAllocations.map((item: any) => ({
                                    ...item,
                                    startPeriod: isSingleSettlement ? Number(item.startPeriod || 1) : 1,
                                    repeatCount: 1,
                                    intervalPeriods: 1,
                                  }))
                                : []),
                              ...recurringRows,
                              ...(Array.isArray(bonusAllocations)
                                ? bonusAllocations.map((item: any) => ({ ...item, repeatCount: 1, intervalPeriods: 1 }))
                                : []),
                            ];
                            const initialTotal = (Array.isArray(initialAllocations) ? initialAllocations : []).reduce(
                              (acc: number, curr: any) => acc + (curr.amount || 0),
                              0,
                            );
                            const recurringMonthlyTotal = recurringRows.reduce(
                              (acc: number, curr: any) => acc + (curr.amount || 0),
                              0,
                            );
                            const bonusTotal = (Array.isArray(bonusAllocations) ? bonusAllocations : []).reduce(
                              (acc: number, curr: any) => acc + (curr.amount || 0),
                              0,
                            );
                            const effectiveTotalPeriods = allocations.reduce(
                              (max: number, curr: any) =>
                                Math.max(max, Number(curr.startPeriod || 1) + (Number(curr.repeatCount || 1) - 1) * Number(curr.intervalPeriods || 1)),
                              isSingleSettlement ? 1 : Number(totalPeriods || 1),
                            );
                            const grandTotal = allocations.reduce(
                              (sum: number, curr: any) => sum + Number(curr.amount || 0) * Math.max(Number(curr.repeatCount || 1), 1),
                              0,
                            );

                            const profit = upstreamPrice - grandTotal;
                            const profitRate = upstreamPrice > 0 ? ((profit / upstreamPrice) * 100).toFixed(1) : 0;
                            
                            return (
                              <Card
                                title="金额预览"
                                size="small"
                                style={{ borderRadius: 16 }}
                              >
                                <Alert
                                  showIcon
                                  type={isSingleSettlement ? 'info' : 'success'}
                                  style={{ marginBottom: 16 }}
                                  message={isSingleSettlement ? '当前模板为单期发放' : '当前模板为多期返还'}
                                  description={
                                    isSingleSettlement
                                      ? '单期模板每条规则都可直接设置 T+几；不会按月连续返还。'
                                      : `该模板最晚会结算到 T+${effectiveTotalPeriods}，每条分配计划都会按你配置的起始账期、次数和间隔生成。`
                                  }
                                />
                                <Statistic
                                  title="预估总合计"
                                  value={grandTotal}
                                  precision={2}
                                  prefix="¥"
                                  valueStyle={{ color: '#1677FF' }}
                                />
                                <div style={{ marginTop: 16 }}>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      marginBottom: 8,
                                    }}
                                  >
                                    <span>{isSingleSettlement ? '主发放合计' : '首期合计'}</span>
                                    <b>¥{initialTotal}</b>
                                  </div>
                                  {!isSingleSettlement ? (
                                    <div
                                      style={{
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        marginBottom: 8,
                                      }}
                                    >
                                      <span>多期计划月度额</span>
                                      <b>¥{recurringMonthlyTotal}</b>
                                    </div>
                                  ) : null}
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      marginBottom: 8,
                                    }}
                                  >
                                    <span>额外单次发放</span>
                                    <b>{bonusTotal > 0 ? `¥${bonusTotal}` : '无'}</b>
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                    }}
                                  >
                                    <span>默认上游价</span>
                                    <b>¥{upstreamPrice.toFixed(2)}</b>
                                  </div>
                                </div>
                                
                                <div
                                  style={{
                                    marginTop: 16,
                                    padding: '12px',
                                    background: profit >= 0 ? '#f6ffed' : '#fff2e8',
                                    borderRadius: 16,
                                    border: `1px solid ${profit >= 0 ? '#b7eb8f' : '#ffbb96'}`,
                                  }}
                                >
                                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                    <span style={{ fontSize: 12, color: '#666' }}>预估利润</span>
                                    <b style={{ color: profit >= 0 ? '#52c41a' : '#fa8c16' }}>
                                      ¥{profit.toFixed(2)}
                                    </b>
                                  </div>
                                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ fontSize: 12, color: '#666' }}>利润率</span>
                                    <b style={{ color: profit >= 0 ? '#52c41a' : '#fa8c16' }}>
                                      {profitRate}%
                                    </b>
                                  </div>
                                </div>
                                
                                <div
                                  style={{
                                    marginTop: 16,
                                    paddingTop: 16,
                                    borderTop: '1px dashed #f0f0f0',
                                    color: '#8c8c8c',
                                    fontSize: 12,
                                    lineHeight: '20px',
                                  }}
                                >
                                  {!isSingleSettlement ? (
                                    <>
                                      <Badge
                                        status="processing"
                                        text={`最晚账期 T+${effectiveTotalPeriods}`}
                                      />
                                      <br />
                                    </>
                                  ) : effectiveTotalPeriods > 1 ? (
                                    <>
                                      <Badge
                                        status="processing"
                                        text={`最晚发放账期 T+${effectiveTotalPeriods}`}
                                      />
                                      <br />
                                    </>
                                  ) : null}
                                  <Badge
                                    status="processing"
                                    text={`适用范围 ${scope === 'dept' ? '部门' : '个人'}`}
                                  />
                                  <br />
                                  <Badge
                                    status="processing"
                                    text={`上游基准价 ¥${upstreamPrice}`}
                                  />
                                  <br />
                                  <Badge
                                    status={
                                      includeBroadband ? 'success' : 'default'
                                    }
                                    text={
                                      includeBroadband
                                        ? '包含宽带佣金'
                                        : '不含宽带佣金'
                                    }
                                  />
                                </div>
                              </Card>
                            );
                          }}
                        </ProFormDependency>
                      </Col>
                    </Row>
                        );
                      }}
                    </ProFormDependency>
                  </ModalForm>,
                ]}
              />
            ),
          },
          {
            key: 'personal',
            label: '个人覆盖',
            children: (
              <>
                <ProTable
                  actionRef={personalActionRef}
                  headerTitle="个人专属分发特例名单"
                  rowKey="id"
                  search={false}
                  request={async () => {
                    const [overridesRes, usersRes, templatesRes] = await Promise.all([
                      fetch('/api/settings/personal-overrides'),
                      fetch('/api/users'),
                      fetch('/api/settings/settlement-templates'),
                    ]);
                    const [overridesJson, usersJson, templatesJson] = await Promise.all([
                      overridesRes.json(),
                      usersRes.json(),
                      templatesRes.json(),
                    ]);
                    const userMap = new Map(
                      (Array.isArray(usersJson.data) ? usersJson.data : []).map((user: any) => [Number(user.id), user.name] as const),
                    );
                    const templateMap = new Map(
                      (Array.isArray(templatesJson.data) ? templatesJson.data : []).map((template: any) => [Number(template.id), template.name] as const),
                    );
                    const data = (Array.isArray(overridesJson.data) ? overridesJson.data : []).map((item: OverrideApiRow) => ({
                      ...item,
                      userName: item.userName || userMap.get(Number(item.userId)) || `用户 #${item.userId}`,
                      templateName: item.templateName || templateMap.get(Number(item.templateId)) || `模板 #${item.templateId}`,
                    }));
                    return emptyRequestResponse(data);
                  }}
                  columns={[
                    { title: '特批人员档案', dataIndex: 'userName' },
                    { title: '绑定的专版模板', dataIndex: 'templateName' },
                    {
                      title: '配置操作',
                      valueType: 'option',
                      fixed: 'right' as const,
                      width: 120,
                      render: (_, record) => [
                        <Popconfirm
                          key="del"
                          title="确定要为他终止解绑此特例权限吗？"
                          onConfirm={async () => {
                            await fetch(
                              `/api/settings/personal-overrides/${record.id}`,
                              { method: 'DELETE' },
                            );
                            message.success(
                              '销毁特例绑定成功，已恢复其归属架构的标准配置',
                            );
                            personalActionRef.current?.reload();
                          }}
                        >
                          <a style={{ color: 'red' }}>撤销覆盖</a>
                        </Popconfirm>,
                      ],
                    },
                  ]}
                  scroll={{ x: 'max-content' }}
                  toolBarRender={() => [
                    <Button
                      key="add"
                      type="primary"
                      onClick={() => setPersonalModalVisible(true)}
                    >
                      纳入新版特免名单
                    </Button>,
                  ]}
                />
                <ModalForm
                  key="personal-modal"
                  title="制定成员个人覆盖方案"
                  open={personalModalVisible}
                  onOpenChange={setPersonalModalVisible}
                  modalProps={{ destroyOnClose: true }}
                  onFinish={async (values) => {
                    await fetch('/api/settings/personal-overrides', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        userId: values.userId,
                        templateId: values.templateId,
                      }),
                    });
                    message.success('已登记个人级开卡结算特例方案');
                    personalActionRef.current?.reload();
                    return true;
                  }}
                  width={400}
                >
                  <ProFormSelect
                    name="userId"
                    label="选择受惠成员"
                    rules={[{ required: true }]}
                    request={async () => {
                      const res = await fetch('/api/users');
                      const json = await res.json();
                      return (Array.isArray(json.data) ? json.data : []).map((u: any) => ({
                        label: `${u.name} (身份标识：${u.account})`,
                        value: u.id,
                      }));
                    }}
                  />
                  <ProFormSelect
                    name="templateId"
                    label="选择可用的[个人]级别结算方案"
                    rules={[{ required: true }]}
                    request={async () => {
                      const res = await fetch(
                        '/api/settings/settlement-templates',
                      );
                      const json = await res.json();
                      return (Array.isArray(json.data) ? json.data : [])
                        .filter((t: any) => t.scope === 'personal' || t.scopeType === 'person')
                        .map((t: any) => ({ label: t.name, value: t.id }));
                    }}
                  />
                </ModalForm>
              </>
            ),
          },
        ]}
      />
    </PageContainer>
  );
};

export default SettlementConfig;
