import { PageContainer } from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import {
  Card,
  Form,
  Switch,
  Button,
  message,
  Space,
  Divider,
  Alert,
  Typography,
  Row,
  Col,
  Statistic,
} from 'antd';
import React, { useEffect } from 'react';
import { BarChartOutlined, EyeOutlined, EyeInvisibleOutlined } from '@ant-design/icons';

const { Title, Text, Paragraph } = Typography;

const RankingConfig: React.FC = () => {
  const [form] = Form.useForm();

  // 获取配置
  const { data: config, loading, refresh } = useRequest(async () => {
    const res = await fetch('/api/admin/ranking-config');
    return res.json();
  });

  useEffect(() => {
    if (config?.data) {
      form.setFieldsValue(config.data);
    }
  }, [config, form]);

  // 保存配置
  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      const res = await fetch('/api/admin/ranking-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      });
      const result = await res.json();
      if (result.success) {
        message.success('排名配置已保存');
        refresh();
      } else {
        message.error('保存失败');
      }
    } catch (error) {
      message.error('保存失败');
    }
  };

  const rankingEnabled = Form.useWatch('enabled', form);
  const showFullName = Form.useWatch('showFullName', form);
  const showDetailData = Form.useWatch('showDetailData', form);

  return (
    <PageContainer
      header={{
        title: '团队排名配置',
        subTitle: '管理团队排名功能的显示规则',
      }}
    >
      <Row gutter={16}>
        <Col span={16}>
          <Card loading={loading}>
            <Form
              form={form}
              layout="vertical"
              initialValues={{
                enabled: false,
                showFullName: false,
                showDetailData: false,
              }}
            >
              <Alert
                message="排名功能说明"
                description="开启后，代理可以在工作台查看团队排名。您可以控制排名信息的显示程度，保护代理隐私。"
                type="info"
                showIcon
                style={{ marginBottom: 24 }}
              />

              <Form.Item
                label={
                  <Space>
                    <BarChartOutlined />
                    <Text strong>启用团队排名</Text>
                  </Space>
                }
                name="enabled"
                valuePropName="checked"
              >
                <Switch
                  checkedChildren="已开启"
                  unCheckedChildren="已关闭"
                  onChange={(checked) => {
                    if (!checked) {
                      message.info('关闭后，代理将无法查看团队排名');
                    }
                  }}
                />
              </Form.Item>

              <Paragraph type="secondary" style={{ marginTop: -16, marginBottom: 24 }}>
                关闭后，所有代理将无法访问排名页面
              </Paragraph>

              <Divider />

              <Title level={5}>隐私设置</Title>

              <Form.Item
                label={
                  <Space>
                    {showFullName ? <EyeOutlined /> : <EyeInvisibleOutlined />}
                    <Text strong>显示完整姓名</Text>
                  </Space>
                }
                name="showFullName"
                valuePropName="checked"
              >
                <Switch
                  disabled={!rankingEnabled}
                  checkedChildren="显示全名"
                  unCheckedChildren="姓名脱敏"
                />
              </Form.Item>

              <Paragraph type="secondary" style={{ marginTop: -16, marginBottom: 24 }}>
                {showFullName
                  ? '排名列表将显示完整姓名，如"张三"'
                  : '排名列表将脱敏显示，如"张*"（仅显示姓氏）'}
              </Paragraph>

              <Form.Item
                label={
                  <Space>
                    <BarChartOutlined />
                    <Text strong>显示详细数据</Text>
                  </Space>
                }
                name="showDetailData"
                valuePropName="checked"
              >
                <Switch
                  disabled={!rankingEnabled}
                  checkedChildren="显示详情"
                  unCheckedChildren="仅显示排名"
                />
              </Form.Item>

              <Paragraph type="secondary" style={{ marginTop: -16, marginBottom: 24 }}>
                {showDetailData
                  ? '显示业绩金额、办卡数量、增长率等详细数据'
                  : '仅显示排名位次，不显示具体业绩数据'}
              </Paragraph>

              <Divider />

              <Form.Item>
                <Space>
                  <Button type="primary" onClick={handleSave} loading={loading}>
                    保存配置
                  </Button>
                  <Button onClick={() => form.resetFields()}>重置</Button>
                </Space>
              </Form.Item>
            </Form>
          </Card>
        </Col>

        <Col span={8}>
          <Card title="配置预览" style={{ marginBottom: 16 }}>
            <Space direction="vertical" style={{ width: '100%' }}>
              <div>
                <Text type="secondary">排名功能：</Text>
                <Text strong style={{ color: rankingEnabled ? '#52c41a' : '#ff4d4f' }}>
                  {rankingEnabled ? '已开启' : '已关闭'}
                </Text>
              </div>
              <div>
                <Text type="secondary">姓名显示：</Text>
                <Text strong>
                  {!rankingEnabled ? '-' : showFullName ? '显示全名' : '姓名脱敏'}
                </Text>
              </div>
              <div>
                <Text type="secondary">数据显示：</Text>
                <Text strong>
                  {!rankingEnabled ? '-' : showDetailData ? '显示详细数据' : '仅显示排名'}
                </Text>
              </div>
            </Space>
          </Card>

          <Card title="示例效果">
            <div style={{ padding: '12px', background: '#f5f5f5', borderRadius: 8 }}>
              <Space direction="vertical" style={{ width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <Text strong>1.</Text>
                    <Text>{!rankingEnabled ? '-' : showFullName ? '张三' : '张*'}</Text>
                  </Space>
                  {rankingEnabled && showDetailData && (
                    <Text type="danger" strong>¥15,680.50</Text>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <Text strong>2.</Text>
                    <Text>{!rankingEnabled ? '-' : showFullName ? '李四' : '李*'}</Text>
                  </Space>
                  {rankingEnabled && showDetailData && (
                    <Text type="danger" strong>¥14,230.00</Text>
                  )}
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Space>
                    <Text strong>3.</Text>
                    <Text>{!rankingEnabled ? '-' : showFullName ? '王五' : '王*'}</Text>
                  </Space>
                  {rankingEnabled && showDetailData && (
                    <Text type="danger" strong>¥12,890.75</Text>
                  )}
                </div>
              </Space>
            </div>
            {rankingEnabled && !showDetailData && (
              <Alert
                message="仅显示排名模式下，代理只能看到自己的排名位次，无法查看其他人的业绩数据"
                type="info"
                showIcon
                style={{ marginTop: 12 }}
              />
            )}
          </Card>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default RankingConfig;
