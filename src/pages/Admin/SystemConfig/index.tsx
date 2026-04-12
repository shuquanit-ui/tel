import { PageContainer, ProCard, ProForm, ProFormDigit, ProFormSelect, ProFormSwitch, ProFormText } from '@ant-design/pro-components';
import { useModel } from '@umijs/max';
import { Button, Checkbox, ColorPicker, Form, InputNumber, message, Space, Typography, Row, Col, Upload, Alert, Table, Input, Switch, Modal } from 'antd';
import React, { useState, useEffect } from 'react';
import { ExclamationCircleOutlined, LoadingOutlined, PlusOutlined, SkinOutlined, SettingOutlined, RocketOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;
const FACTORY_RESET_CONFIRM_TEXT = '我确认恢复出厂设置';

const resolveAssetUrl = (url?: string) => {
  if (!url) return url;
  if (url.startsWith('/api/system/assets/uploads/')) {
    return url.replace('/api/system/assets/uploads/', '/api/system/assets/');
  }
  if (url.startsWith('/uploads/')) {
    return url.replace('/uploads/', '/api/system/assets/');
  }
  return url;
};

const SystemConfig: React.FC = () => {
  const { initialState, setInitialState } = useModel('@@initialState');
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [primaryColor, setPrimaryColor] = useState(initialState?.settings?.colorPrimary || '#1677ff');
  const [salespeople, setSalespeople] = useState<any[]>([]);
  const [newSalesperson, setNewSalesperson] = useState('');
  const [factoryResetVisible, setFactoryResetVisible] = useState(false);
  const [factoryResetText, setFactoryResetText] = useState('');
  const [factoryResetLoading, setFactoryResetLoading] = useState(false);
  const [logoPreview, setLogoPreview] = useState<string | undefined>(
    resolveAssetUrl(initialState?.systemConfig?.logo || (initialState?.settings as any)?.logo),
  );
  const watermarkEnabled = Form.useWatch('watermarkEnabled', form);
  const watermarkOpacity = Form.useWatch('watermarkOpacity', form);
  const watermarkVariables = Form.useWatch('watermarkVariables', form) || [];

  useEffect(() => {
    if (initialState?.systemConfig) {
      form.setFieldsValue(initialState.systemConfig);
      setPrimaryColor(initialState.systemConfig.primaryColor);
      setLogoPreview(resolveAssetUrl(initialState.systemConfig.logo || (initialState?.settings as any)?.logo));
    }
  }, [initialState]);

  const loadSalespeople = async () => {
    const res = await fetch('/api/salespeople?includeInactive=1');
    const json = await res.json();
    setSalespeople(json.data || []);
  };

  useEffect(() => {
    loadSalespeople();
  }, []);

  const handleCreateSalesperson = async () => {
    if (!newSalesperson.trim()) {
      message.warning('请输入业务员名称');
      return;
    }
    const res = await fetch('/api/salespeople', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: newSalesperson.trim() }),
    });
    const json = await res.json();
    if (!res.ok || json?.success === false) {
      message.error(json?.message || '新增业务员失败');
      return;
    }
    message.success('业务员已新增');
    setNewSalesperson('');
    loadSalespeople();
  };

  const handleUpdateSalesperson = async (record: any, patch: any) => {
    const res = await fetch(`/api/salespeople/${record.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    const json = await res.json();
    if (!res.ok || json?.success === false) {
      message.error(json?.message || '更新业务员失败');
      return;
    }
    message.success('业务员已更新');
    loadSalespeople();
  };

  const handleFactoryReset = () => {
    if (factoryResetText.trim() !== FACTORY_RESET_CONFIRM_TEXT) {
      message.error(`请输入指定确认文字：${FACTORY_RESET_CONFIRM_TEXT}`);
      return;
    }

    Modal.confirm({
      title: '最后确认：立即恢复出厂设置？',
      icon: <ExclamationCircleOutlined style={{ color: '#ff4d4f' }} />,
      okText: '确认清空',
      cancelText: '取消',
      okButtonProps: { danger: true },
      content: (
        <Space direction="vertical" size={8}>
          <Text>执行后将会清空系统中的业务数据、组织结构、模板、台账、二充、月结、日志和系统配置。</Text>
          <Text strong>只会保留当前这个管理员账号。</Text>
          <Text type="danger">该操作不可撤销，请确认你已经有可用备份。</Text>
        </Space>
      ),
      onOk: async () => {
        setFactoryResetLoading(true);
        try {
          const res = await fetch('/api/system/factory-reset', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              confirmText: factoryResetText.trim(),
              secondConfirm: true,
            }),
          });
          const json = await res.json();
          if (!res.ok || json?.success === false) {
            message.error(json?.message || '恢复出厂设置失败');
            return;
          }
          message.success('已恢复出厂设置，请重新登录');
          setFactoryResetVisible(false);
          setFactoryResetText('');
          await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
          window.location.href = '/user/login';
        } finally {
          setFactoryResetLoading(false);
        }
      },
    });
  };

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const payload = {
        ...values,
        primaryColor:
          typeof primaryColor === 'string'
            ? primaryColor
            : typeof (primaryColor as any)?.toHexString === 'function'
              ? (primaryColor as any).toHexString()
              : '#1677ff',
      };

      const res = await fetch('/api/system/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      
      if (json.success) {
        message.success('系统配置更新成功');
        setLogoPreview(resolveAssetUrl(json.data.logo));
        // 更新全局状态，触发全站重绘
        setInitialState((s: any) => ({
          ...s,
          systemConfig: json.data,
          settings: {
            ...s.settings,
            title: json.data.title,
            logo: json.data.logo,
            colorPrimary: json.data.primaryColor,
          },
        }));
      }
    } catch (e) {
      message.error('保存失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageContainer
      header={{
        title: '系统全局配置',
        subTitle: 'SAAS 品牌定制化',
      }}
    >
      <Row gutter={24}>
        <Col span={14}>
          <ProCard 
            title={<Space><SettingOutlined /> 品牌基础设置</Space>} 
            boxShadow
          >
              <ProForm
              form={form}
              onFinish={onFinish}
              initialValues={{
                watermarkEnabled: true,
                watermarkContent: '内部使用',
                watermarkOpacity: 0.12,
                watermarkDensity: 'medium',
                watermarkVariables: [],
                secondChargeEnabled: false,
                secondChargeAgentAmount: 10,
                secondChargeSalespersonAmount: 5,
                secondChargeValidDays: 7,
              }}
              submitter={{
                searchConfig: { submitText: '保存并应用配置' },
                render: (_, dom) => <Space style={{ marginTop: 24 }}>{dom}</Space>
              }}
            >
              <ProFormText
                name="title"
                label="系统显示名称"
                placeholder="请输入系统名称，如：某某结算系统"
                rules={[{ required: true, message: '系统名称不能为空' }]}
              />
              <ProFormText
                name="logo"
                hidden
              />
              <Form.Item
                label="系统 Logo"
                extra="当前只保留一个 Logo，点击下方图片即可替换。"
              >
                <Upload
                  name="file"
                  accept=".png,.jpg,.jpeg,.webp,.svg,.gif"
                  showUploadList={false}
                  action="/api/system/upload"
                  maxCount={1}
                  beforeUpload={() => {
                    setUploadingLogo(true);
                    return true;
                  }}
                  onChange={(info) => {
                    const url = info.file?.response?.data?.url || info.file?.response?.url;
                    if (url) {
                      form.setFieldValue('logo', url);
                      setLogoPreview(resolveAssetUrl(url));
                      message.success('Logo 上传成功');
                    } else if (info.file.status === 'error') {
                      message.error('Logo 上传失败');
                    }

                    if (info.file.status === 'done' || info.file.status === 'error' || info.file.status === 'removed') {
                      setUploadingLogo(false);
                    }
                  }}
                >
                  <div
                    style={{
                      width: 132,
                      height: 132,
                      borderRadius: 16,
                      border: '1px dashed #d9d9d9',
                      background: '#fafafa',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      overflow: 'hidden',
                      cursor: 'pointer',
                    }}
                  >
                    {logoPreview ? (
                      <img
                        src={logoPreview}
                        alt="当前 Logo"
                        style={{ maxWidth: '78%', maxHeight: '78%', objectFit: 'contain' }}
                      />
                    ) : (
                      <Space direction="vertical" size={6} align="center">
                        {uploadingLogo ? <LoadingOutlined /> : <PlusOutlined />}
                        <Text type="secondary">上传 Logo</Text>
                      </Space>
                    )}
                  </div>
                </Upload>
                <div style={{ marginTop: 10 }}>
                  <Button
                    size="small"
                    onClick={() => {
                      form.setFieldValue('logo', '/logo.svg');
                      setLogoPreview('/logo.svg');
                    }}
                  >
                    恢复默认 Logo
                  </Button>
                </div>
              </Form.Item>
              <ProFormText
                name="icp"
                label="ICP 备案号"
                placeholder="请输入备案号，如：京ICP备XXXXXXXX号"
                extra="备案号将展示在系统登录页及全局页脚底部"
              />

              <ProCard
                title={<Space><SkinOutlined /> 水印设置</Space>}
                style={{ marginBottom: 24 }}
                bordered
              >
                <ProFormSwitch
                  name="watermarkEnabled"
                  label="启用全局水印"
                  fieldProps={{
                    checkedChildren: '开启',
                    unCheckedChildren: '关闭',
                  }}
                />
                <ProFormText
                  name="watermarkContent"
                  label="水印内容"
                  placeholder="请输入水印内容，如：内部使用"
                  disabled={!watermarkEnabled}
                  extra="默认使用“内部使用”，保存后全站立即生效"
                />
                <Form.Item
                  label="附加变量"
                  name="watermarkVariables"
                  extra="可把姓名、手机号、当前时间追加到水印内容后面"
                >
                  <Checkbox.Group
                    disabled={!watermarkEnabled}
                    options={[
                      { label: '姓名', value: 'name' },
                      { label: '手机号', value: 'phone' },
                      { label: '当前时间', value: 'time' },
                    ]}
                  />
                </Form.Item>
                <Form.Item
                  label="水印深浅"
                  name="watermarkOpacity"
                  extra="推荐 0.08 - 0.16，数值越大显示越明显"
                >
                  <InputNumber
                    min={0}
                    max={1}
                    step={0.01}
                    precision={2}
                    disabled={!watermarkEnabled}
                    style={{ width: 200 }}
                  />
                </Form.Item>
                <ProFormSelect
                  name="watermarkDensity"
                  label="水印密度"
                  disabled={!watermarkEnabled}
                  options={[
                    { label: '稀疏', value: 'low' },
                    { label: '适中', value: 'medium' },
                    { label: '紧密', value: 'high' },
                  ]}
                  extra="控制水印在页面上的铺设密度"
                />
              </ProCard>

              <ProCard
                title={<Space><SettingOutlined /> 归档月补录策略</Space>}
                style={{ marginBottom: 24 }}
                bordered
              >
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                  message="控制已归档月份遇到补录数据时的处理方式"
                  description="当已归档月份因为新录卡、重新上传回传名单或新增待结算期次而出现新数据时，系统将按这里的策略处理。"
                />
                <ProFormSelect
                  name="archivedMonthPolicy"
                  label="归档月补录策略"
                  options={[
                    { label: '自动取消归档（推荐）', value: 'auto_unarchive' },
                    { label: '禁止补录历史卡 / 回传名单', value: 'block_backfill' },
                  ]}
                  extra="自动取消归档：归档月出现新待处理数据时，自动移回进行中；禁止补录：直接拦截该类历史补录。"
                  rules={[{ required: true, message: '请选择归档月补录策略' }]}
                />
              </ProCard>

              <ProCard
                title={<Space><SettingOutlined /> 二充配置</Space>}
                style={{ marginBottom: 24 }}
                bordered
              >
                <Alert
                  type="info"
                  showIcon
                  style={{ marginBottom: 16 }}
                  message="二充为独立审批支出"
                  description="代理在台账里提交二充申请，管理员在结算账单的二充页审批。通过后按审批月份计入当月支出，不进入二次核销。"
                />
                <ProFormSwitch
                  name="secondChargeEnabled"
                  label="开启二充"
                  fieldProps={{
                    checkedChildren: '开启',
                    unCheckedChildren: '关闭',
                  }}
                />
                <Row gutter={16}>
                  <Col span={8}>
                    <ProFormDigit
                      name="secondChargeAgentAmount"
                      label="代理金额"
                      fieldProps={{ min: 0, step: 1 }}
                      rules={[{ required: true, message: '请输入代理金额' }]}
                    />
                  </Col>
                  <Col span={8}>
                    <ProFormDigit
                      name="secondChargeSalespersonAmount"
                      label="业务员金额"
                      fieldProps={{ min: 0, step: 1 }}
                      rules={[{ required: true, message: '请输入业务员金额' }]}
                    />
                  </Col>
                  <Col span={8}>
                    <ProFormDigit
                      name="secondChargeValidDays"
                      label="办卡后几日内提交有效"
                      fieldProps={{ min: 1, max: 365, step: 1, precision: 0 }}
                      rules={[{ required: true, message: '请输入有效天数' }]}
                    />
                  </Col>
                </Row>
              </ProCard>
              
              <Form.Item label="品牌主题色">
                <Space direction="vertical">
                    <ColorPicker 
                       value={primaryColor} 
                       onChange={(_, hex) => setPrimaryColor(hex)} 
                       showText 
                       presets={[
                         { label: '科技蓝', colors: ['#1677ff', '#0050b3'] },
                         { label: '极客黑', colors: ['#000000', '#262626'] },
                         { label: '活力橙', colors: ['#ffbb96', '#fa8c16'] },
                         { label: '成功绿', colors: ['#b7eb8f', '#52c41a'] },
                         { label: '魅惑紫', colors: ['#efdbff', '#722ed1'] },
                       ]}
                    />
                    <Text type="secondary">该颜色将作为全站的主题色（如：按钮、链接、激活状态等）</Text>
                </Space>
              </Form.Item>
            </ProForm>
          </ProCard>
        </Col>
        
        <Col span={10}>
          <ProCard 
            title={<Space><SettingOutlined /> 业务员维护</Space>} 
            boxShadow
            style={{ marginBottom: 24 }}
          >
            <Space.Compact style={{ width: '100%', marginBottom: 16 }}>
              <Input
                placeholder="输入业务员名称"
                value={newSalesperson}
                onChange={(e) => setNewSalesperson(e.target.value)}
              />
              <Button type="primary" onClick={handleCreateSalesperson}>新增业务员</Button>
            </Space.Compact>
            <Table
              rowKey="id"
              size="small"
              pagination={false}
              dataSource={salespeople}
              columns={[
                {
                  title: '名称',
                  dataIndex: 'name',
                  render: (_: any, record: any) => (
                    <Input
                      defaultValue={record.name}
                      onBlur={(e) => {
                        const value = e.target.value.trim();
                        if (value && value !== record.name) {
                          handleUpdateSalesperson(record, { name: value });
                        }
                      }}
                    />
                  ),
                },
                {
                  title: '启用',
                  dataIndex: 'isActive',
                  width: 90,
                  render: (val: any, record: any) => (
                    <Switch checked={Boolean(val)} onChange={(checked) => handleUpdateSalesperson(record, { isActive: checked })} />
                  ),
                },
              ]}
            />
          </ProCard>

          <ProCard 
            title={<Space><RocketOutlined /> 配置生效预览</Space>} 
            boxShadow
            style={{ marginBottom: 24 }}
          >
             <div style={{ padding: 24, background: '#f5f5f5', borderRadius: 16, textAlign: 'center' }}>
                <div style={{ marginBottom: 16 }}>
                    <img src={resolveAssetUrl(form.getFieldValue('logo') || (initialState?.settings as any)?.logo)} style={{ height: 48 }} alt="logo" />
                </div>
                <Title
                  level={4}
                  style={{
                    color:
                      typeof primaryColor === 'string'
                        ? primaryColor
                        : typeof (primaryColor as any)?.toHexString === 'function'
                          ? (primaryColor as any).toHexString()
                          : '#1677ff',
                  }}
                >
                    {form.getFieldValue('title') || '系统预览'}
                </Title>
                <div style={{ marginTop: 24 }}>
                    <Button
                      type="primary"
                      style={{
                        background:
                          typeof primaryColor === 'string'
                            ? primaryColor
                            : typeof (primaryColor as any)?.toHexString === 'function'
                              ? (primaryColor as any).toHexString()
                              : '#1677ff',
                      }}
                    >
                        主按钮预览
                    </Button>
                </div>
                <div style={{ marginTop: 16 }}>
                    <Text
                      style={{
                        fontSize: 16,
                        letterSpacing: 2,
                        color: `rgba(0,0,0,${watermarkEnabled === false ? 0 : (typeof watermarkOpacity === 'number' ? watermarkOpacity : 0.12)})`,
                      }}
                    >
                      {[
                        form.getFieldValue('watermarkContent') || '内部使用',
                        watermarkVariables.includes('name') ? '系统管理员' : '',
                        watermarkVariables.includes('phone') ? '13800000000' : '',
                        watermarkVariables.includes('time') ? '2026-03-22 20:30' : '',
                      ].filter(Boolean).join(' · ')}
                    </Text>
                </div>
                <div style={{ marginTop: 16 }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>{form.getFieldValue('icp') || '备案号预览'}</Text>
                </div>
             </div>
          </ProCard>

          <ProCard
            title={<Space><ExclamationCircleOutlined style={{ color: '#ff4d4f' }} /> 恢复出厂设置</Space>}
            boxShadow
            style={{ border: '1px solid rgba(255,77,79,0.2)' }}
          >
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <Alert
                type="error"
                showIcon
                message="高风险操作"
                description="执行后将会清空数据库中的业务数据，只保留当前这个管理员账号。该操作不可撤销，必须在确认已有备份的前提下进行。"
              />
              <Button danger onClick={() => setFactoryResetVisible(true)}>
                打开恢复出厂设置
              </Button>
            </Space>
          </ProCard>
        </Col>
      </Row>

      <Modal
        title="恢复出厂设置"
        open={factoryResetVisible}
        onCancel={() => {
          if (factoryResetLoading) return;
          setFactoryResetVisible(false);
          setFactoryResetText('');
        }}
        onOk={handleFactoryReset}
        okText="进入最后确认"
        cancelText="取消"
        okButtonProps={{
          danger: true,
          disabled: factoryResetText.trim() !== FACTORY_RESET_CONFIRM_TEXT,
          loading: factoryResetLoading,
        }}
      >
        <Space direction="vertical" size={14} style={{ width: '100%' }}>
          <Alert
            type="warning"
            showIcon
            message="请确认这是你想要的最终操作"
            description="该操作会清空系统中的人员、部门、分组、模板、卡片、台账、月结、二充、业务员、日志以及系统配置。"
          />
          <div
            style={{
              padding: 12,
              borderRadius: 12,
              background: '#fff7e6',
              border: '1px solid #ffd591',
            }}
          >
            <Text>请输入下面这段文字后，才能继续：</Text>
            <div style={{ marginTop: 8 }}>
              <Text strong copyable>
                {FACTORY_RESET_CONFIRM_TEXT}
              </Text>
            </div>
          </div>
          <Input
            value={factoryResetText}
            onChange={(event) => setFactoryResetText(event.target.value)}
            placeholder={`请输入：${FACTORY_RESET_CONFIRM_TEXT}`}
          />
        </Space>
      </Modal>
    </PageContainer>
  );
};

export default SystemConfig;
