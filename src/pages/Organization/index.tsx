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
} from 'antd';
import React, { useEffect, useMemo, useState } from 'react';

const Organization: React.FC = () => {
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
  const [selectedNodeData, setSelectedNodeData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('users');

  const actionRef = React.useRef<ActionType>();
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

  // 恢复原始的用户表格配置！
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
        <a
          key="edit"
          onClick={() => {
            setCurrentRow(record);
            setModalVisible(true);
          }}
        >
          编辑
        </a>,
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
        </Popconfirm>,
      ],
    },
  ];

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
              <Button
                type="link"
                icon={<EditOutlined />}
                size="small"
                onClick={() => setEditNodeVisible(true)}
              >
                修改名称
              </Button>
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
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#f9f0ff', border: 'none' }}
              >
                <Statistic
                  title="本月开卡量"
                  value={selectedNodeData.monthCards || 128}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#f0f5ff', border: 'none' }}
              >
                <Statistic
                  title="本年度开卡量"
                  value={selectedNodeData.yearCards || 1580}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#fff1f0', border: 'none' }}
              >
                <Statistic
                  title="总开卡量"
                  value={selectedNodeData.totalCards || 3560}
                />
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
              <Button
                type="link"
                icon={<EditOutlined />}
                size="small"
                onClick={() => setEditNodeVisible(true)}
              >
                修改名称
              </Button>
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
          <Row gutter={[16, 16]}>
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#f9f0ff', border: 'none' }}
              >
                <Statistic
                  title="本月开卡量"
                  value={selectedNodeData.monthCards || 45}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#f0f5ff', border: 'none' }}
              >
                <Statistic
                  title="本年度开卡量"
                  value={selectedNodeData.yearCards || 320}
                />
              </Card>
            </Col>
            <Col span={8}>
              <Card
                size="small"
                style={{ background: '#fff1f0', border: 'none' }}
              >
                <Statistic
                  title="总开卡量"
                  value={selectedNodeData.totalCards || 890}
                />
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
            title="组织与结构"
            style={{ height: 'calc(100vh - 180px)', overflowY: 'auto' }}
          >
            <Input
              prefix={<SearchOutlined />}
              placeholder="搜索部门"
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
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={[
                { key: 'users', label: '账号管理（全量名单）' },
                { key: 'details', label: '节点详情与看板' },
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
                      </Button>,
                    ]}
                  />
                  <ModalForm
                    key="account-modal"
                    title={currentRow ? '编辑用户账户' : '新建用户账户'}
                    open={modalVisible}
                    onOpenChange={setModalVisible}
                    initialValues={currentRow || {}}
                    modalProps={{ destroyOnClose: true }}
                    onFinish={async (values) => {
                      console.log(values);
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
                        } else if (values.role === 'level3') {
                          await fetch('/api/members', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              leaderId: values.parentId,
                              memberName: values.name,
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
                      rules={[{ required: true }]}
                    />
                    <ProFormSelect
                      name="role"
                      label="角色权限"
                      options={[
                        { label: '一级负责人', value: 'level1' },
                        { label: '二级负责人', value: 'level2' },
                        { label: '三级人员', value: 'level3' },
                      ]}
                    />
                    <ProFormDependency name={['role']}>
                      {({ role }) => {
                        if (!role) {
                          return (
                            <ProFormSelect
                              name="parentId"
                              label="绑定上级信息"
                              disabled
                              placeholder="请先选择角色权限"
                            />
                          );
                        }
                        if (role === 'level1') {
                          return (
                            <ProFormSelect
                              name="parentId"
                              label="绑定上级信息"
                              options={[
                                { label: '系统管理员', value: 'admin' },
                              ]}
                              disabled
                              initialValue="admin"
                            />
                          );
                        }
                        return (
                          <ProFormSelect
                            name="parentId"
                            label="绑定上级信息"
                            params={{ role }}
                            request={async (params) => {
                              const res = await fetch('/api/users');
                              const json = await res.json();
                              const targetRole =
                                params.role === 'level2' ? 'level1' : 'level2';
                              return json.data
                                .filter((u: any) => u.role === targetRole)
                                .map((u: any) => ({
                                  label: `${u.name} - ${targetRole === 'level1' ? '一级负责人员' : '二级负责人员'}`,
                                  value: u.id,
                                }));
                            }}
                          />
                        );
                      }}
                    </ProFormDependency>
                    <ProFormDependency name={['role']}>
                      {({ role }) => {
                        if (role === 'level1') {
                          return (
                            <ProFormText
                              name="deptName"
                              label="同步创建部门名称"
                              rules={[{ required: true }]}
                              placeholder="创建一级负责人将自动生成顶级部门，请输入部门名称"
                            />
                          );
                        }
                        if (role === 'level2') {
                          return (
                            <ProFormText
                              name="teamName"
                              label="同步创建小组名称"
                              rules={[{ required: true }]}
                              placeholder="创建二级负责人将自动在选中部门下生成小组，请输入名称"
                            />
                          );
                        }
                        return null;
                      }}
                    </ProFormDependency>
                    <ProFormDependency name={['role', 'parentId', 'name']}>
                      {({ role, parentId, name }) => {
                        if (!role || !name) return null;

                        let path: React.ReactNode[] = [];
                        if (role === 'level1') {
                          path = [
                            <Tag color="purple" key="root">
                              系统总部
                            </Tag>,
                            <Tag color="magenta" key="dept">
                              <ApartmentOutlined /> 【将建部门】
                            </Tag>,
                            <Tag color="blue" key="me">
                              <UserOutlined /> {name} (一级负责人)
                            </Tag>,
                          ];
                        } else if (role === 'level2' && parentId) {
                          const parentDept = depts?.data?.find(
                            (d: any) => d.managerId === parentId,
                          );
                          const parentName = parentDept
                            ? parentDept.managerName
                            : '一级负责人';
                          path = [
                            <Tag color="purple" key="root">
                              系统总部
                            </Tag>,
                            <Tag color="magenta" key="dept">
                              <ApartmentOutlined />{' '}
                              {parentDept ? parentDept.name : '所属部门'}
                            </Tag>,
                            <Tag color="blue" key="l1">
                              <UserOutlined /> {parentName} (一级负责人)
                            </Tag>,
                            <Tag color="orange" key="team">
                              <TeamOutlined /> 【将建小组】
                            </Tag>,
                            <Tag color="cyan" key="me">
                              <UserOutlined /> {name} (二级负责人)
                            </Tag>,
                          ];
                        } else if (role === 'level3' && parentId) {
                          let parentDept: any = null;
                          let parentTeam: any = null;
                          depts?.data?.forEach((d: any) => {
                            const t = d.teams?.find(
                              (t: any) => t.leaderId === parentId,
                            );
                            if (t) {
                              parentDept = d;
                              parentTeam = t;
                            }
                          });
                          const parentL1Name = parentDept
                            ? parentDept.managerName
                            : '一级负责人';
                          const parentL2Name = parentTeam
                            ? parentTeam.leaderName
                            : '二级负责人';

                          path = [
                            <Tag color="magenta" key="dept">
                              <ApartmentOutlined />{' '}
                              {parentDept ? parentDept.name : '所属部门'}
                            </Tag>,
                            <Tag color="blue" key="l1">
                              <UserOutlined /> {parentL1Name} (一级负责人)
                            </Tag>,
                            <Tag color="orange" key="team">
                              <TeamOutlined />{' '}
                              {parentTeam ? parentTeam.name : '所属小组'}
                            </Tag>,
                            <Tag color="cyan" key="l2">
                              <UserOutlined /> {parentL2Name} (二级负责人)
                            </Tag>,
                            <Tag key="me">
                              <UserOutlined /> {name} (三级人员)
                            </Tag>,
                          ];
                        }

                        if (path.length === 0) return null;

                        return (
                          <div
                            style={{
                              marginTop: 8,
                              marginBottom: 24,
                              background: '#fafafa',
                              padding: 12,
                              borderRadius: 8,
                              border: '1px solid #f0f0f0',
                            }}
                          >
                            <div
                              style={{
                                marginBottom: 12,
                                color: '#666',
                                fontSize: 13,
                                fontWeight: 500,
                              }}
                            >
                              分配位置与关联关系预览：
                            </div>
                            <Space
                              wrap
                              separator={
                                <span
                                  style={{ color: '#bfbfbf', margin: '0 4px' }}
                                >
                                  →
                                </span>
                              }
                            >
                              {path}
                            </Space>
                          </div>
                        );
                      }}
                    </ProFormDependency>
                    <ProFormText name="account" label="系统登录账号" />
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
        title={
          statsUser
            ? `【${statsUser.name}】个人办卡业绩看板`
            : '个人办卡业绩看板'
        }
        open={statsModalVisible}
        onCancel={() => setStatsModalVisible(false)}
        footer={null}
        width={650}
        destroyOnClose
      >
        <span
          style={{
            fontSize: 13,
            color: '#888',
            marginBottom: 24,
            display: 'block',
          }}
        >
          实时统计该成员下属及关联业务线所产生的发卡量数据（动态快照）
        </span>
        <Descriptions column={2} style={{ marginBottom: 16 }}>
          <Descriptions.Item label="系统账号">
            <Tag>{statsUser?.account}</Tag>
          </Descriptions.Item>
          <Descriptions.Item label="人员职级">
            <Tag
              color={
                statsUser?.role === 'level1'
                  ? 'purple'
                  : statsUser?.role === 'level2'
                    ? 'magenta'
                    : 'blue'
              }
            >
              {statsUser?.role === 'level1'
                ? '一级负责人'
                : statsUser?.role === 'level2'
                  ? '二级负责人'
                  : '三级人员'}
            </Tag>
          </Descriptions.Item>
        </Descriptions>
        <Row gutter={[16, 16]}>
          <Col span={8}>
            <Card
              size="small"
              style={{ background: '#f9f0ff', border: 'none' }}
            >
              <Statistic
                title="本月开卡量"
                value={
                  statsUser?.monthCards || Math.floor(Math.random() * 30) + 5
                }
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card
              size="small"
              style={{ background: '#f0f5ff', border: 'none' }}
            >
              <Statistic
                title="本年度开卡量"
                value={
                  statsUser?.yearCards || Math.floor(Math.random() * 150) + 20
                }
              />
            </Card>
          </Col>
          <Col span={8}>
            <Card
              size="small"
              style={{ background: '#fff1f0', border: 'none' }}
            >
              <Statistic
                title="总开卡量"
                value={
                  statsUser?.totalCards || Math.floor(Math.random() * 400) + 50
                }
              />
            </Card>
          </Col>
        </Row>
      </Modal>

      <ModalForm
        key="edit-node-modal"
        title={`修改${selectedNodeData?._type === 'dept' ? '部门' : '小组'}名称`}
        open={editNodeVisible}
        onOpenChange={setEditNodeVisible}
        initialValues={{ name: selectedNodeData?.name }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          if (selectedNodeData?._type === 'dept') {
            await fetch(`/api/departments/${selectedNodeData.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: values.name }),
            });
          } else if (selectedNodeData?._type === 'team') {
            await fetch(`/api/teams/${selectedNodeData.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: values.name }),
            });
          }
          message.success('修改组织名称成功');
          setSelectedNodeData({ ...selectedNodeData, name: values.name });
          setEditNodeVisible(false);
          refreshDepts();
          return true;
        }}
        width={400}
      >
        <ProFormText name="name" label="名称" rules={[{ required: true }]} />
      </ModalForm>
    </PageContainer>
  );
};

export default Organization;
