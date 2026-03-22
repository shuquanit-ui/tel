import { CopyOutlined, DeleteOutlined, EditOutlined, QuestionCircleOutlined, InfoCircleOutlined } from '@ant-design/icons';
import type { ActionType } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProForm,
  ProFormDependency,
  ProFormDigit,
  ProFormGroup,
  ProFormList,
  ProFormMoney,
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

const { Title } = Typography;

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
  const basicRulesSection = (
    <div style={{ padding: '8px 0' }}>
      <ProForm
        onFinish={async (values) => {
          console.log(values);
          message.success('保存规则成功');
        }}
        layout="vertical"
        submitter={{
          render: (props: any) => {
            return (
              <Button
                type="primary"
                onClick={() => props.form?.submit()}
                style={{ marginTop: 16 }}
              >
                保存规则
              </Button>
            );
          },
        }}
        initialValues={{
          firstCommissionAge: 1,
          depositReleaseAge: 12,
          l3First: 50,
          l3L2Cut: 10,
          l3L1Cut: 10,
          l2First: 55,
          l2Deposit: 5,
          l2L1Cut: 10,
          l1First: 65,
          l1Deposit: 5,
        }}
      >
        <Card
          title="提成分配基础规则配置"
          bordered={false}
          style={{ marginBottom: 24 }}
        >
          <Row gutter={[24, 24]}>
            <Col xs={24} md={8}>
              <Card type="inner" title="通用月份规则">
                <ProFormDigit
                  label="首佣发放卡龄（月）"
                  name="firstCommissionAge"
                  width="md"
                />
                <ProFormDigit
                  label="押金释放卡龄（月）"
                  name="depositReleaseAge"
                  width="md"
                />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card type="inner" title="三级业务员办理">
                <ProFormMoney label="三级次月首佣" name="l3First" width="md" />
                <ProFormMoney label="二级抽成" name="l3L2Cut" width="md" />
                <ProFormMoney label="一级抽成" name="l3L1Cut" width="md" />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card type="inner" title="二级负责人自办">
                <ProFormMoney label="二级次月首佣" name="l2First" width="md" />
                <ProFormMoney
                  label="二级一年后押金"
                  name="l2Deposit"
                  width="md"
                />
                <ProFormMoney label="一级抽成" name="l2L1Cut" width="md" />
              </Card>
            </Col>
            <Col xs={24} md={24}>
              <Card type="inner" title="一级负责人自办">
                <Row gutter={24}>
                  <Col span={8}>
                    <ProFormMoney
                      label="一级次月首佣"
                      name="l1First"
                      width="md"
                    />
                  </Col>
                  <Col span={8}>
                    <ProFormMoney
                      label="一级一年后押金"
                      name="l1Deposit"
                      width="md"
                    />
                  </Col>
                </Row>
              </Card>
            </Col>
          </Row>
        </Card>

        <ProFormDependency
          name={[
            'l3First',
            'l3L2Cut',
            'l3L1Cut',
            'l2First',
            'l2Deposit',
            'l2L1Cut',
            'l1First',
            'l1Deposit',
          ]}
        >
          {({
            l3First,
            l3L2Cut,
            l3L1Cut,
            l2First,
            l2Deposit,
            l2L1Cut,
            l1First,
            l1Deposit,
          }) => (
            <Card
              title="规则说明预览"
              type="inner"
              style={{ background: '#fafafa' }}
            >
              <Typography.Paragraph>
                三级办理：次月发三级 <b>{l3First || 0}</b>，二级抽{' '}
                <b>{l3L2Cut || 0}</b>，一级抽 <b>{l3L1Cut || 0}</b>。
              </Typography.Paragraph>
              <Typography.Paragraph>
                二级自办：次月发二级 <b>{l2First || 0}</b>，一级抽{' '}
                <b>{l2L1Cut || 0}</b>，一年后发二级押金 <b>{l2Deposit || 0}</b>
                。
              </Typography.Paragraph>
              <Typography.Paragraph style={{ marginBottom: 0 }}>
                一级自办：次月发一级 <b>{l1First || 0}</b>，一年后发一级押金{' '}
                <b>{l1Deposit || 0}</b>。
              </Typography.Paragraph>
            </Card>
          )}
        </ProFormDependency>
      </ProForm>
    </div>
  );

  const templateColumns = [
    { title: '模板名称', dataIndex: 'name' },
    { title: '适用范围', dataIndex: 'scope' },
    { title: '总期数', dataIndex: 'totalPeriods' },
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
      render: (_: any, record: any) => [
        <a
          key="edit"
          onClick={() => {
            setTemplateModalTitle('编辑模板');
            setCurrentTemplate({ ...record });
            setTemplateModalVisible(true);
          }}
        >
          <EditOutlined /> 编辑
        </a>,
        <Popconfirm key="delete" title="确定要删除此模板吗？">
          <a style={{ color: 'red' }}>
            <DeleteOutlined />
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
                <span>配置全局默认规则（基础规则）</span>
              </div>
              <div>
                <Tag color="blue">步骤 2</Tag>
                <span>创建结算模板（模板管理）</span>
              </div>
              <div>
                <Tag color="blue">步骤 3</Tag>
                <span>为一级部门绑定模板（部门绑定）</span>
              </div>
              <div>
                <Tag color="blue">步骤 4</Tag>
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
            key: 'basic',
            label: (
              <Space>
                <span>全局默认规则</span>
                <InfoCircleOutlined style={{ color: '#1890ff' }} />
              </Space>
            ),
            children: basicRulesSection,
          },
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
                    return res.json();
                  }}
                  columns={[
                    { title: '大区网格', dataIndex: 'name' },
                    { title: '一级负责人', dataIndex: 'managerName' },
                    {
                      title: '当前模板',
                      dataIndex: 'currentTemplateId',
                      valueType: 'select',
                      request: async () => {
                        const res = await fetch(
                          '/api/settings/settlement-templates',
                        );
                        const json = await res.json();
                        return json.data
                          .filter((t: any) => t.scope === 'dept')
                          .map((t: any) => ({ label: t.name, value: t.id }));
                      },
                    },
                    {
                      title: '操作',
                      valueType: 'option',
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
                />
                <ModalForm
                  key="bind-dept-modal"
                  title={`为【${currentBindDept?.name}】绑定结算模板`}
                  open={bindDeptModalVisible}
                  onOpenChange={setBindDeptModalVisible}
                  initialValues={{
                    currentTemplateId: currentBindDept?.currentTemplateId,
                  }}
                  modalProps={{ destroyOnClose: true }}
                  onFinish={async (values) => {
                    await fetch(
                      `/api/departments/${currentBindDept.id}/template`,
                      {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(values),
                      },
                    );
                    message.success('更新一级部门模版绑定成功');
                    bindDeptActionRef.current?.reload();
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
                      return json.data
                        .filter((t: any) => t.scope === 'dept')
                        .map((t: any) => ({ label: t.name, value: t.id }));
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
                  return res.json();
                }}
                columns={templateColumns as any}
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
                      currentTemplate || {
                        scope: 'dept',
                        totalPeriods: 12,
                        upstreamPrice: 0,
                        enabled: true,
                        includeBroadband: true,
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
                      console.log(v);
                      message.success('模板保存成功');
                      templateActionRef.current?.reload();
                      return true;
                    }}
                    layout="vertical"
                    modalProps={{
                      centered: true,
                      destroyOnClose: true,
                    }}
                  >
                    <ProFormGroup key="base" title="基本信息">
                      <ProFormText
                        name="name"
                        label="模板名称"
                        placeholder="请输入模板名称"
                        width="md"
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
                      <ProFormDigit
                        name="totalPeriods"
                        label="总期数"
                        initialValue={12}
                        width="xs"
                      />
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

                    <Row gutter={16}>
                      <Col span={17}>
                        <Row gutter={16}>
                          <Col span={12}>
                            <Card
                              title="首期分配"
                              size="small"
                              style={{
                                background: '#f0f5ff',
                                borderRadius: 8,
                                marginBottom: 0,
                              }}
                              bodyStyle={{ padding: '8px 12px' }}
                              extra={
                                <span
                                  style={{ fontSize: 12, color: '#8c8c8c' }}
                                >
                                  第 1 期发放
                                </span>
                              }
                            >
                              <ProFormList
                                name="initialAllocations"
                                creatorButtonProps={{
                                  position: 'top',
                                  creatorButtonText: '添加一行',
                                }}
                              >
                                <ProFormGroup size={8} align="center">
                                  <ProFormSelect
                                    options={[
                                      { label: '一级', value: 'L1' },
                                      { label: '二级', value: 'L2' },
                                      { label: '三级', value: 'L3' },
                                    ]}
                                    name="role"
                                    label="层级"
                                    width="xs"
                                  />
                                  <ProFormDigit
                                    name="amount"
                                    label="金额"
                                    width="xs"
                                  />
                                </ProFormGroup>
                              </ProFormList>
                            </Card>
                          </Col>
                          <Col span={12}>
                            <Card
                              title="后续分配"
                              size="small"
                              style={{
                                background: '#f9f9f9',
                                borderRadius: 8,
                                marginBottom: 0,
                              }}
                              bodyStyle={{ padding: '8px 12px' }}
                              extra={
                                <span
                                  style={{ fontSize: 12, color: '#8c8c8c' }}
                                >
                                  第 2 期至结束
                                </span>
                              }
                            >
                              <ProFormList
                                name="subsequentAllocations"
                                creatorButtonProps={{
                                  position: 'top',
                                  creatorButtonText: '添加一行',
                                }}
                              >
                                <ProFormGroup size={8} align="center">
                                  <ProFormSelect
                                    options={[
                                      { label: '一级', value: 'L1' },
                                      { label: '二级', value: 'L2' },
                                      { label: '三级', value: 'L3' },
                                    ]}
                                    name="role"
                                    label="层级"
                                    width="xs"
                                  />
                                  <ProFormDigit
                                    name="amount"
                                    label="金额"
                                    width="xs"
                                  />
                                </ProFormGroup>
                              </ProFormList>
                            </Card>
                          </Col>
                        </Row>
                      </Col>
                      <Col span={7}>
                        <ProFormDependency
                          name={[
                            'initialAllocations',
                            'subsequentAllocations',
                            'totalPeriods',
                            'scope',
                            'upstreamPrice',
                            'includeBroadband',
                          ]}
                        >
                          {({
                            initialAllocations = [],
                            subsequentAllocations = [],
                            totalPeriods = 12,
                            scope = 'dept',
                            upstreamPrice = 0,
                            includeBroadband = true,
                          }) => {
                            const initialTotal = initialAllocations.reduce(
                              (acc: number, curr: any) =>
                                acc + (curr.amount || 0),
                              0,
                            );
                            const subsequentTotal =
                              subsequentAllocations.reduce(
                                (acc: number, curr: any) =>
                                  acc + (curr.amount || 0),
                                0,
                              );
                            const grandTotal =
                              initialTotal +
                              subsequentTotal * (totalPeriods - 1);

                            const profit = grandTotal - upstreamPrice;
                            const profitRate = upstreamPrice > 0 ? ((profit / upstreamPrice) * 100).toFixed(1) : 0;
                            
                            return (
                              <Card
                                title="金额预览"
                                size="small"
                                style={{ borderRadius: 8 }}
                              >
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
                                    <span>首期合计</span>
                                    <b>¥{initialTotal}</b>
                                  </div>
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      marginBottom: 8,
                                    }}
                                  >
                                    <span>后续每期</span>
                                    <b>¥{subsequentTotal}</b>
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
                                    borderRadius: 4,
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
                                  <Badge
                                    status="processing"
                                    text={`总期数 ${totalPeriods} 期`}
                                  />
                                  <br />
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
                    const res = await fetch('/api/settings/personal-overrides');
                    return res.json();
                  }}
                  columns={[
                    { title: '特批人员档案', dataIndex: 'userName' },
                    { title: '绑定的专版模板', dataIndex: 'templateName' },
                    {
                      title: '配置操作',
                      valueType: 'option',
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
                    const usersRes = await (await fetch('/api/users')).json();
                    const tplsRes = await (
                      await fetch('/api/settings/settlement-templates')
                    ).json();
                    const u = usersRes.data.find(
                      (x: any) => x.id === values.userId,
                    );
                    const t = tplsRes.data.find(
                      (x: any) => x.id === values.templateId,
                    );

                    await fetch('/api/settings/personal-overrides', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        userId: values.userId,
                        userName: u?.name,
                        templateId: values.templateId,
                        templateName: t?.name,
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
                      return json.data.map((u: any) => ({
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
                      return json.data
                        .filter((t: any) => t.scope === 'personal')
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
