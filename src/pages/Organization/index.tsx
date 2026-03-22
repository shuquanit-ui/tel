import {
  ApartmentOutlined,
  EditOutlined,
  PlusOutlined,
  SearchOutlined,
  TeamOutlined,
  UserOutlined,
} from '@ant-design/icons';
import type { ActionType } from '@ant-design/pro-components';
import {
  ModalForm,
  PageContainer,
  ProFormDependency,
  ProFormSelect,
  ProFormText,
  ProTable,
} from '@ant-design/pro-components';
import { useAccess, useModel } from '@umijs/max';
import { useRequest } from 'ahooks';
import {
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Input,
  Modal,
  message,
  Popconfirm,
  Row,
  Space,
  Statistic,
  Tabs,
  Tag,
  Tree,
  Typography,
} from 'antd';
import React, { useEffect, useMemo, useState } from 'react';

const Organization: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const access = useAccess();
  
  const canAddUser = access.canAgentManage;
  const canEditUser = access.canAgentManage;
  const canDeleteUser = access.canAgentManage;
  const isManager = currentUser?.role === 'level1' || currentUser?.role === 'admin';

  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
  const [selectedNodeData, setSelectedNodeData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('users');

  const actionRef = React.useRef<ActionType>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<any>(null);
  const [statsModalVisible, setStatsModalVisible] = useState(false);
  const [statsUser, setStatsUser] = useState<any>(null);
  const [editNodeVisible, setEditNodeVisible] = useState(false);

  // 获取部门树数据
  const {
    data: depts,
    loading: deptsLoading,
    refresh: refreshDepts,
  } = useRequest(async () => {
    const res = await fetch('/api/departments');
    return res.json();
  });

  useEffect(() => {
    if (depts?.data && depts.data.length > 0 && selectedKeys.length === 0) {
      setSelectedKeys(['all']);
      setSelectedNodeData({ _type: 'all', name: '全部' });
    }
  }, [depts, selectedKeys.length]);

  const treeData = useMemo(() => {
    const defaultNode = {
      title: '全部',
      key: 'all',
      icon: <ApartmentOutlined />,
      data: { _type: 'all', name: '全部' },
    };
    if (!depts?.data) return [defaultNode];

    return [
      defaultNode,
      ...depts.data.map((d: any) => ({
        title: d.name,
        key: `dept-${d.id}`,
        icon: <ApartmentOutlined />,
        data: { ...d, _type: 'dept' },
        children: d.teams?.map((t: any) => ({
          title: t.name,
          key: `team-${t.id || t.name}-${d.id}`,
          icon: <TeamOutlined />,
          data: {
            ...t,
            _parentDept: d.name,
            _parentManagerName: d.managerName,
            _type: 'team',
          },
        })),
      })),
    ];
  }, [depts]);

  const onSelect = (keys: React.Key[], info: any) => {
    if (keys.length > 0) {
      setSelectedKeys(keys);
      setSelectedNodeData(info.node.data);
    }
  };

  // 用户表格配置
  const columns = [
    { title: '姓名', dataIndex: 'name' },
    {
      title: '角色',
      dataIndex: 'role',
      valueEnum: {
        level1: { text: '一级负责人', status: 'Processing' },
        level2: { text: '二级负责人', status: 'Success' },
        level3: { text: '三级人员', status: 'Default' },
      },
    },
    { title: '登录账号', dataIndex: 'account' },
    { title: '支付宝账号', dataIndex: 'alipayAccount', render: (val: any) => val || '-' },
    {
      title: '状态',
      dataIndex: 'status',
      render: (status: any) => (
        <Badge
          status={status === 'enabled' ? 'success' : 'error'}
          text={status === 'enabled' ? '启用' : '禁用'}
        />
      ),
    },
    { title: '创建日期', dataIndex: 'createdAt', valueType: 'date' as const },
    {
      title: '操作',
      valueType: 'option' as const,
      width: 160,
      render: (_: any, record: any) => [
        <a
          key="view"
          onClick={() => {
            setStatsUser(record);
            setStatsModalVisible(true);
          }}
        >
          查看
        </a>,
        canEditUser && (
          <a
            key="edit"
            onClick={() => {
              setCurrentRow(record);
              setModalVisible(true);
            }}
          >
            编辑
          </a>
        ),
        canDeleteUser && (
          <Popconfirm
            key="delete"
            title="确定要删除该账户吗？"
            onConfirm={async () => {
              await fetch(`/api/users/${record.id}`, { method: 'DELETE' });
              message.success('删除成功（模拟）');
              actionRef.current?.reload();
            }}
          >
            <a style={{ color: 'red' }}>删除</a>
          </Popconfirm>
        ),
      ].filter(Boolean),
    },
  ];

  // 获取全量用户数据用于表单预览
  const { data: allUsers } = useRequest(async () => {
    const res = await fetch('/api/users');
    return res.json();
  });

  // 部门/团队的详情看板面板
  const renderDetailCard = () => {
    if (!selectedNodeData || selectedNodeData._type === 'all')
      return (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="请选择具体实体节点查看详细的组织或团队档案"
          style={{ marginTop: 60 }}
        />
      );

    if (selectedNodeData._type === 'dept') {
      return (
        <Card
          bordered={false}
          title={
            <Space>
              <ApartmentOutlined style={{ color: '#1677FF' }} />
              <span>部门档案: {selectedNodeData.name}</span>
              {canEditUser && (
                <Button
                  type="link"
                  icon={<EditOutlined />}
                  size="small"
                  onClick={() => setEditNodeVisible(true)}
                >
                  修改名称
                </Button>
              )}
            </Space>
          }
        >
          <Descriptions column={2} style={{ marginBottom: 24 }}>
            <Descriptions.Item label="一级负责人">
              <Tag color="blue">{selectedNodeData.managerName}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="绑定分配模板">
              <Tag color="processing">{selectedNodeData.currentTemplateId}</Tag>
            </Descriptions.Item>
          </Descriptions>
          <Row gutter={[16, 16]}>
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#e6f4ff', border: 'none' }}
              >
                <Statistic
                  title="下级团队"
                  value={selectedNodeData.teamCount}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#f6ffed', border: 'none' }}
              >
                <Statistic
                  title="总人数"
                  value={selectedNodeData.memberCount}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#fff7e6', border: 'none' }}
              >
                <Statistic
                  title="在职人数"
                  value={selectedNodeData.activeCount}
                />
              </Card>
            </Col>
          </Row>
          <Divider dashed style={{ margin: '16px 0' }} />
          <Row gutter={[16, 16]}>
            <Col span={8}>
              <Card size="small" style={{ background: '#e6f4ff', border: 'none' }}>
                <Statistic title="本月开卡量" value={selectedNodeData.monthCards} valueStyle={{ color: '#1677FF' }} />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" style={{ background: '#f6ffed', border: 'none' }}>
                <Statistic title="年度累计" value={selectedNodeData.yearCards} />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" style={{ background: '#fff7e6', border: 'none' }}>
                <Statistic title="历史总计" value={selectedNodeData.totalCards} />
              </Card>
            </Col>
          </Row>
        </Card>
      );
    }
    if (selectedNodeData._type === 'team') {
      return (
        <Card
          bordered={false}
          title={
            <Space>
              <TeamOutlined style={{ color: '#fa8c16' }} />
              <span>团队档案: {selectedNodeData.name}</span>
              {canEditUser && (
                <Button
                  type="link"
                  icon={<EditOutlined />}
                  size="small"
                  onClick={() => setEditNodeVisible(true)}
                >
                  修改名称
                </Button>
              )}
            </Space>
          }
        >
          <Descriptions column={2} style={{ marginBottom: 24 }}>
            <Descriptions.Item label="二级负责人">
              <Tag color="orange">{selectedNodeData.leaderName}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="一级负责人">
              <Tag color="blue">{selectedNodeData._parentManagerName}</Tag>
            </Descriptions.Item>
          </Descriptions>
          <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
            <Col span={8}>
              <Card size="small" style={{ background: '#e6f4ff', border: 'none' }}>
                <Statistic title="本月开卡量" value={selectedNodeData.monthCards} valueStyle={{ color: '#1677FF' }} />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" style={{ background: '#f6ffed', border: 'none' }}>
                <Statistic title="年度累计" value={selectedNodeData.yearCards} />
              </Card>
            </Col>
            <Col span={8}>
              <Card size="small" style={{ background: '#fff7e6', border: 'none' }}>
                <Statistic title="历史总计" value={selectedNodeData.totalCards} />
              </Card>
            </Col>
          </Row>
          <Divider
            orientation={'left' as any}
            plain
            style={{ marginTop: 24, marginBottom: 16 }}
          >
            团队架构成员 ({selectedNodeData.members?.length || 0}人)
          </Divider>
          <Space wrap>
            {selectedNodeData.members?.map((m: string) => (
              <Tag key={m} color="blue" icon={<UserOutlined />}>
                {m}
              </Tag>
            ))}
          </Space>
        </Card>
      );
    }
    return null;
  };

  return (
    <PageContainer>
      <Row gutter={24}>
        <Col xs={24} sm={24} md={8} lg={6}>
          <Card
            title="组织结构"
            style={{ height: 'calc(100vh - 180px)', overflowY: 'auto' }}
          >
            <Input
              prefix={<SearchOutlined />}
              placeholder="搜索部门或团队"
              style={{ marginBottom: 16 }}
            />
            {deptsLoading ? (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} />
            ) : (
              <Tree
                showIcon
                showLine={{ showLeafIcon: false }}
                blockNode
                defaultExpandAll
                treeData={treeData}
                selectedKeys={selectedKeys}
                onSelect={onSelect}
              />
            )}
          </Card>
        </Col>

        <Col xs={24} sm={24} md={16} lg={18}>
          <Card
            bodyStyle={{ padding: 0 }}
            style={{ height: 'calc(100vh - 180px)', overflowY: 'auto' }}
          >
            {/* 筛选提示标签 */}
            {selectedNodeData && selectedNodeData._type !== 'all' && (
              <div style={{ padding: '12px 24px', background: '#e6f7ff', borderBottom: '1px solid #91d5ff' }}>
                <Space>
                  <Tag color="blue" closable onClose={() => {
                    setSelectedKeys(['all']);
                    setSelectedNodeData({ _type: 'all', name: '全部' });
                  }}>
                    当前筛选：{selectedNodeData.name}
                  </Tag>
                  <Typography.Text type="secondary">
                    显示 {selectedNodeData._type === 'dept' ? '部门' : '团队'} 下的所有成员
                  </Typography.Text>
                </Space>
              </div>
            )}
            
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={[
                { key: 'details', label: '节点详情与看板' },
                { key: 'users', label: '账号管理（全量名单）' },
              ]}
              style={{ padding: '0 24px' }}
            />
            <div style={{ padding: '0 24px 24px' }}>
              {activeTab === 'users' && (
                <>
                  <ProTable
                    cardProps={{ ghost: true }}
                    headerTitle="系统账号列表"
                    actionRef={actionRef}
                    rowKey="id"
                    search={{ labelWidth: 'auto' }}
                    options={{
                      density: true,
                      fullScreen: true,
                      reload: true,
                      setting: true,
                    }}
                    columns={columns}
                    params={{ selectedNode: selectedNodeData }}
                    request={async (params) => {
                      const res = await fetch('/api/users');
                      const json = await res.json();
                      const node = params.selectedNode;

                      let filteredData = json.data;
                      if (node && node._type !== 'all') {
                        if (node._type === 'dept') {
                          const teamLeaderIds =
                            node.teams?.map((t: any) => t.leaderId) || [];
                          const allMemberNames =
                            node.teams?.flatMap((t: any) => t.members) || [];
                          filteredData = json.data.filter(
                            (u: any) =>
                              u.id === node.managerId ||
                              teamLeaderIds.includes(u.id) ||
                              allMemberNames.includes(u.name),
                          );
                        } else if (node._type === 'team') {
                          filteredData = json.data.filter(
                            (u: any) =>
                              u.id === node.leaderId ||
                              node.members?.includes(u.name),
                          );
                        }
                      }

                      return {
                        data: filteredData,
                        success: true,
                        total: filteredData.length,
                      };
                    }}
                    toolBarRender={() => [
                      canAddUser && (
                        <Button
                          key="add"
                          type="primary"
                          icon={<PlusOutlined />}
                          onClick={() => {
                            setCurrentRow(null);
                            setModalVisible(true);
                          }}
                        >
                          新建用户
                        </Button>
                      ),
                    ].filter(Boolean)}
                  />
                  <ModalForm
                    key="account-modal"
                    title={currentRow ? '编辑用户账户' : '新建用户账户'}
                    open={modalVisible}
                    onOpenChange={setModalVisible}
                    initialValues={currentRow || {}}
                    modalProps={{ destroyOnClose: true }}
                    onFinish={async (values) => {
                      if (!currentRow) {
                        const newUserId = `u${Date.now()}`;
                        await fetch('/api/users', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ ...values, id: newUserId }),
                        });

                        if (values.role === 'level1') {
                          await fetch('/api/departments', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              name: values.deptName,
                              managerId: newUserId,
                              managerName: values.name,
                            }),
                          });
                        } else if (values.role === 'level2') {
                          await fetch('/api/teams', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              managerId: values.parentId,
                              name: values.teamName,
                              leaderId: newUserId,
                              leaderName: values.name,
                            }),
                          });
                        }

                        let msg = '新建账户成功（模拟）';
                        if (values.role === 'level1')
                          msg = `新建账户成功，已自动关联创建顶级部门【${values.deptName}】`;
                        if (values.role === 'level2')
                          msg = `新建账户成功，已自动关联创建属下小组【${values.teamName}】`;
                        message.success(msg);
                      } else {
                        await fetch(`/api/users/${currentRow.id}`, {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(values),
                        });
                        message.success('编辑账户成功（模拟）');
                      }
                      setModalVisible(false);
                      actionRef.current?.reload();
                      refreshDepts();
                      return true;
                    }}
                  >
                    <ProFormText
                      name="name"
                      label="姓名"
                      rules={[
                        { required: true, message: '请输入姓名' },
                        {
                          validator: async (_, value) => {
                            if (value && allUsers?.data?.find((u: any) => u.name === value && u.id !== currentRow?.id)) {
                              throw new Error('该姓名在系统中已存在');
                            }
                          }
                        }
                      ]}
                    />
                    <ProFormSelect
                      name="role"
                      label="账号级别"
                      options={[
                        { label: '一级代理', value: 'level1' },
                        { label: '二级代理', value: 'level2' },
                        { label: '三级代理', value: 'level3' },
                      ]}
                    />
                    <ProFormDependency name={['role', 'parentId']}>
                      {({ role, parentId }) => {
                        if (!role) return null;
                        if (role === 'level1') {
                           return <ProFormText name="deptName" label="所属部门名称" rules={[{ required: true }]} placeholder="如：销售部" />;
                        }
                        return (
                          <Space direction="vertical" style={{ width: '100%' }}>
                            <ProFormSelect
                              name="parentId"
                              label="上级组织节点挂载"
                              dependencies={['role']}
                              rules={[{ required: true, message: '请选择直属上级' }]}
                              request={async () => {
                                const res = await fetch('/api/users');
                                const json = await res.json();
                                // 二级代理挂载到一级，三级代理挂载到二级
                                const targetRole = role === 'level2' ? 'level1' : 'level2';
                                return json.data
                                  .filter((u: any) => u.role === targetRole)
                                  .map((u: any) => ({
                                    label: `${u.name} (${targetRole === 'level1' ? '顶级代理' : '二级代理'})`,
                                    value: u.id
                                  }));
                              }}
                            />
                            {role === 'level2' && (
                              <ProFormText 
                                name="teamName" 
                                label="下属小组名称" 
                                rules={[{ required: true, message: '请输入小组名称' }]} 
                                placeholder="如：销售二组"
                              />
                            )}
                            {parentId && (
                              <Card size="small" style={{ background: '#f9f9f9', border: '1px solid #e8e8e8', borderRadius: 4 }}>
                                <Descriptions title="组织架构溯源预览" column={1} size="small" layout="horizontal">
                                  <Descriptions.Item label="直属主管">
                                    {(() => {
                                      const parent = allUsers?.data?.find((u: any) => u.id === parentId);
                                      return (
                                        <Space>
                                          <Tag color="blue">{parent?.name || '未知'}</Tag>
                                          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                                            部门: {parent?.deptName || '系统预设'}
                                          </Typography.Text>
                                        </Space>
                                      );
                                    })()}
                                  </Descriptions.Item>
                                  <Descriptions.Item label="完整链路">
                                    <Space size={4}>
                                      {(() => {
                                        const parent = allUsers?.data?.find((u: any) => u.id === parentId);
                                        const l1Name = role === 'level2' ? parent?.name : parent?.parentL1;
                                        const l2Name = role === 'level3' ? parent?.name : '';

                                        return (
                                          <>
                                            <Tag color="#108ee9">{l1Name || '一级核心'}</Tag>
                                            <span>→</span>
                                            {role === 'level3' && (
                                              <>
                                                <Tag color="#fa8c16">{l2Name || '二级分销'}</Tag>
                                                <span>→</span>
                                              </>
                                            )}
                                            <Tag color={role === 'level2' ? '#fa8c16' : '#13c2c2'} style={{ fontWeight: 800 }}>
                                              本人 ({role === 'level2' ? 'L2' : 'L3'})
                                            </Tag>
                                          </>
                                        );
                                      })()}
                                    </Space>
                                  </Descriptions.Item>
                                </Descriptions>
                              </Card>
                            )}
                          </Space>
                        );
                      }}
                    </ProFormDependency>
                    <ProFormText 
                      name="account" 
                      label="系统登录账号" 
                      rules={[
                        { required: true, message: '请输入账号' },
                        {
                          validator: async (_, value) => {
                            if (value && allUsers?.data?.find((u: any) => u.account === value && u.id !== currentRow?.id)) {
                              throw new Error('账号已存在，请重新输入');
                            }
                          }
                        }
                      ]} 
                    />
                    <ProFormText 
                      name="alipayAccount" 
                      label="支付宝账号" 
                      placeholder="用于结算打款"
                      rules={[
                        {
                          validator: async (_, value) => {
                            if (!value) return; // 非必填，为空时跳过验证
                            
                            // 手机号格式验证
                            const phoneRegex = /^1[3-9]\d{9}$/;
                            // 邮箱格式验证
                            const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
                            
                            if (!phoneRegex.test(value) && !emailRegex.test(value)) {
                              throw new Error('请输入有效的手机号或邮箱');
                            }
                          }
                        }
                      ]}
                    />
                    {!currentRow && (
                      <ProFormText.Password
                        name="password"
                        label="初始登录密码"
                        rules={[{ required: true }]}
                      />
                    )}
                  </ModalForm>
                </>
              )}
              {activeTab === 'details' && renderDetailCard()}
            </div>
          </Card>
        </Col>
      </Row>

      <Modal
        title={statsUser ? `【${statsUser.name}】个人概况` : '个人概况'}
        open={statsModalVisible}
        onCancel={() => setStatsModalVisible(false)}
        footer={null}
        width={400}
        destroyOnClose
      >
        <Descriptions column={1} style={{ marginBottom: 24 }}>
          <Descriptions.Item label="账号">{statsUser?.account}</Descriptions.Item>
          <Descriptions.Item label="支付宝账号">{statsUser?.alipayAccount || '未配置'}</Descriptions.Item>
          <Descriptions.Item label="部门">{statsUser?.deptName}</Descriptions.Item>
          <Descriptions.Item label="团队">{statsUser?.teamName}</Descriptions.Item>
          <Descriptions.Item label="角色">{statsUser?.role}</Descriptions.Item>
        </Descriptions>
        <Divider dashed />
        <Row gutter={[8, 8]}>
          <Col span={24}>
            <Card size="small" style={{ background: '#e6f4ff', border: 'none', marginBottom: 8 }}>
              <Statistic title="本月开卡量" value={statsUser?.monthCards || 0} precision={0} valueStyle={{ color: '#1677ff' }} />
            </Card>
          </Col>
          <Col span={12}>
            <Card size="small" style={{ background: '#f6ffed', border: 'none' }}>
              <Statistic title="年度累计" value={statsUser?.yearCards || 0} />
            </Card>
          </Col>
          <Col span={12}>
            <Card size="small" style={{ background: '#fff7e6', border: 'none' }}>
              <Statistic title="历史总计" value={statsUser?.totalCards || 0} />
            </Card>
          </Col>
        </Row>
      </Modal>

      <ModalForm
        title={`修改${selectedNodeData?._type === 'dept' ? '部门' : '团队'}名称`}
        open={editNodeVisible}
        onOpenChange={setEditNodeVisible}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          const nodeType = selectedNodeData._type;
          const endpoint = nodeType === 'dept' ? '/api/departments' : '/api/teams';
          
          try {
            await fetch(`${endpoint}/${selectedNodeData.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: values.name }),
            });
            
            message.success(`${nodeType === 'dept' ? '部门' : '团队'}名称修改成功`);
            
            // 更新本地状态
            setSelectedNodeData({ ...selectedNodeData, name: values.name });
            refreshDepts();
            setEditNodeVisible(false);
            return true;
          } catch (e) {
            message.error('修改失败');
            return false;
          }
        }}
      >
        <ProFormText
          name="name"
          label={`${selectedNodeData?._type === 'dept' ? '部门' : '团队'}名称`}
          initialValue={selectedNodeData?.name}
          rules={[
            { required: true, message: '请输入名称' },
            { min: 2, message: '名称至少2个字符' },
            { max: 20, message: '名称最多20个字符' }
          ]}
          placeholder={`请输入新的${selectedNodeData?._type === 'dept' ? '部门' : '团队'}名称`}
        />
      </ModalForm>
    </PageContainer>
  );
};

export default Organization;
