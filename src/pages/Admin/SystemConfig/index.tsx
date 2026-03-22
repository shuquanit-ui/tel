import { PageContainer, ProCard, ProForm, ProFormText, ProFormUploadButton } from '@ant-design/pro-components';
import { useModel } from '@umijs/max';
import { Button, ColorPicker, Form, message, Space, Typography, Card, Row, Col, Alert } from 'antd';
import React, { useState, useEffect } from 'react';
import { SkinOutlined, SettingOutlined, RocketOutlined } from '@ant-design/icons';

const { Title, Text } = Typography;

const SystemConfig: React.FC = () => {
  const { initialState, setInitialState } = useModel('@@initialState');
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [primaryColor, setPrimaryColor] = useState(initialState?.settings?.colorPrimary || '#1677ff');

  useEffect(() => {
    if (initialState?.systemConfig) {
      form.setFieldsValue(initialState.systemConfig);
      setPrimaryColor(initialState.systemConfig.primaryColor);
    }
  }, [initialState]);

  const onFinish = async (values: any) => {
    setLoading(true);
    try {
      const payload = {
        ...values,
        primaryColor: typeof primaryColor === 'string' ? primaryColor : (primaryColor as any).toHexString(),
      };

      const res = await fetch('/api/system/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      
      if (json.success) {
        message.success('系统配置更新成功，品牌形象已刷新！🌙');
        // 更新全局状态，触发全站重绘
        setInitialState((s: any) => ({
          ...s,
          systemConfig: json.data,
          settings: {
            ...s.settings,
            title: json.data.title,
            logo: json.data.logo,
            colorPrimary: json.data.primaryColor,
          }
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
                label="系统 Logo (URL)"
                placeholder="请输入 Logo 图片链接 或 上传后获取的 URL"
                extra="建议使用 128x128 像素的透明背景图片。SAAS 版支持直接上传至云存储。"
              />
              <ProFormUploadButton
                label="上传新 Logo"
                max={1}
                fieldProps={{
                    name: 'file',
                    listType: 'picture-card',
                }}
                action="/api/system/upload" // 模拟接口
                extra="点击上传图片将自动更新上方预览，保存后全站生效。"
              />
              <ProFormText
                name="icp"
                label="ICP 备案号"
                placeholder="请输入备案号，如：京ICP备XXXXXXXX号"
                extra="备案号将展示在系统登录页及全局页脚底部"
              />
              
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
            title={<Space><RocketOutlined /> 配置生效预览</Space>} 
            boxShadow
          >
             <div style={{ padding: 24, background: '#f5f5f5', borderRadius: 8, textAlign: 'center' }}>
                <div style={{ marginBottom: 16 }}>
                    <img src={form.getFieldValue('logo') || (initialState?.settings as any)?.logo} style={{ height: 48 }} alt="logo" />
                </div>
                <Title level={4} style={{ color: typeof primaryColor === 'string' ? primaryColor : (primaryColor as any).toHexString() }}>
                    {form.getFieldValue('title') || '系统预览'}
                </Title>
                <div style={{ marginTop: 24 }}>
                    <Button type="primary" style={{ background: typeof primaryColor === 'string' ? primaryColor : (primaryColor as any).toHexString() }}>
                        主按钮预览
                    </Button>
                </div>
                <div style={{ marginTop: 16 }}>
                    <Text type="secondary" style={{ fontSize: 12 }}>{form.getFieldValue('icp') || '备案号预览'}</Text>
                </div>
             </div>
          </ProCard>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default SystemConfig;
