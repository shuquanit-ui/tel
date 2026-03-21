import { CheckCircleOutlined, UploadOutlined } from '@ant-design/icons';
import {
  PageContainer,
  ProCard,
  ProFormUploadButton,
  ProTable,
  StepsForm,
} from '@ant-design/pro-components';
import {
  Alert,
  Button,
  Card,
  Col,
  Result,
  Row,
  Space,
  Statistic,
  Table,
  Tag,
} from 'antd';
import React from 'react';

const MonthlySettlement: React.FC = () => {
  return (
    <PageContainer>
      <StepsForm
        onFinish={async (values) => {
          console.log(values);
          return true;
        }}
        submitter={{
          render: (props) => {
            if (props.step === 5)
              return [
                <Button
                  key="ok"
                  type="primary"
                  onClick={() => props.onSubmit?.()}
                >
                  完成月报
                </Button>,
              ];
            return [
              <Button key="pre" onClick={() => props.onPre?.()}>
                上一步
              </Button>,
              <Button
                key="next"
                type="primary"
                onClick={() => props.onSubmit?.()}
              >
                下一步
              </Button>,
            ];
          },
        }}
      >
        <StepsForm.StepForm name="check" title="检查模板">
          <Alert
            message="系统已自动检查本月所有生效部门的模板绑定情况，均正常。"
            type="success"
            showIcon
            style={{ marginBottom: 16 }}
          />
          <ProTable
            search={false}
            options={false}
            columns={[
              { title: '部门', dataIndex: 'name' },
              { title: '绑定模板', dataIndex: 'tpl' },
              { title: '状态', render: () => <Tag color="green">就绪</Tag> },
            ]}
            dataSource={[{ name: '华东', tpl: '标准A' }]}
          />
        </StepsForm.StepForm>

        <StepsForm.StepForm name="stop" title="全量停机">
          <Result
            status="info"
            title="准备向移动运营商下发全量停机指令"
            subTitle="此操作将影响本月待结算的所有非活跃卡片。"
            extra={
              <Button type="primary" danger>
                确认下发停机指令
              </Button>
            }
          />
        </StepsForm.StepForm>

        <StepsForm.StepForm name="import" title="导入名单">
          <ProFormUploadButton
            name="upload"
            label="上传状态名单"
            title="点击上传文件"
            icon={<UploadOutlined />}
          />
          <ProCard title="预览匹配结果" style={{ marginTop: 16 }} boxShadow>
            <Row gutter={16}>
              <Col span={8}>
                <Statistic title="当前 Active 卡数" value={100} />
              </Col>
              <Col span={8}>
                <Statistic title="成功匹配数" value={98} />
              </Col>
              <Col span={8}>
                <Statistic
                  title="未识别数"
                  value={2}
                  valueStyle={{ color: 'red' }}
                />
              </Col>
            </Row>
          </ProCard>
        </StepsForm.StepForm>

        <StepsForm.StepForm name="verify" title="核对工资条">
          <ProCard gutter={[16, 16]} ghost>
            <ProCard title="合计信息" colSpan={8} boxShadow>
              <Statistic title="应发总佣金" value={56000} prefix="¥" />
            </ProCard>
            <ProCard title="明细列表" colSpan={16} boxShadow>
              <Table
                size="small"
                columns={[
                  { title: '卡号', dataIndex: 'no' },
                  { title: '角色', dataIndex: 'role' },
                  { title: '应发金额', dataIndex: 'amt' },
                ]}
                dataSource={[{ no: '138...', role: '三级', amt: 50 }]}
              />
            </ProCard>
          </ProCard>
        </StepsForm.StepForm>

        <StepsForm.StepForm name="settle" title="核销">
          <Result
            status="warning"
            title="确认执行月度核销？"
            subTitle="核销后将生成财务结算批次，不可撤销。"
            extra={<Button type="primary">确认核销</Button>}
          />
        </StepsForm.StepForm>

        <StepsForm.StepForm name="report" title="查看月报">
          <Result
            status="success"
            title="本月度结算已完成"
            subTitle="报表已生成，您可以在审计报表中查看历史详情。"
          />
        </StepsForm.StepForm>
      </StepsForm>
    </PageContainer>
  );
};

export default MonthlySettlement;
