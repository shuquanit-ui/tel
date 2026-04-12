import {
  ApartmentOutlined,
  AppstoreOutlined,
  DeleteOutlined,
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
  ProFormCheckbox,
  ProFormDependency,
  ProFormSelect,
  ProFormText,
  ProFormTextArea,
  ProTable,
} from '@ant-design/pro-components';
import { useModel } from '@umijs/max';
import { useRequest } from 'ahooks';
import {
  Badge,
  Button,
  Card,
  Col,
  Descriptions,
  Divider,
  Empty,
  Grid,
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

const FRONTEND_ROLE_TO_BACKEND_ROLE: Record<'level1' | 'level2' | 'level3' | 'groupManager', 'lv1' | 'lv2' | 'lv3' | 'groupManager'> = {
  level1: 'lv1',
  level2: 'lv2',
  level3: 'lv3',
  groupManager: 'groupManager',
};

async function requestJson(url: string, init?: RequestInit) {
  const res = await fetch(url, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const json = await res.json();

  if (!res.ok || json?.success === false) {
    throw new Error(json?.errorMessage || json?.message || '请求失败');
  }

  return json;
}

const Organization: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const isAdmin = currentUser?.role === 'admin';
  const isLevel1 = currentUser?.role === 'level1';
  const isLevel2 = currentUser?.role === 'level2';
  const isGroupManager = currentUser?.role === 'groupManager';
  
  const canAddUser = isAdmin;
  const canEditUser = isAdmin;
  const canDeleteUser = isAdmin;
  const [selectedKeys, setSelectedKeys] = useState<React.Key[]>([]);
  const [selectedNodeData, setSelectedNodeData] = useState<any>(null);
  const [activeTab, setActiveTab] = useState('users');
  const [userSearchText, setUserSearchText] = useState('');

  const actionRef = React.useRef<ActionType>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<any>(null);
  const [statsModalVisible, setStatsModalVisible] = useState(false);
  const [statsUser, setStatsUser] = useState<any>(null);
  const [editNodeVisible, setEditNodeVisible] = useState(false);
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  const [currentGroup, setCurrentGroup] = useState<any>(null);

  // 获取部门树数据
  const {
    data: depts,
    loading: deptsLoading,
    refresh: refreshDepts,
  } = useRequest(async () => {
    const res = await fetch('/api/departments');
    return res.json();
  });

  const { data: settlementTemplateOptions } = useRequest(async () => {
    const res = await fetch('/api/settings/settlement-templates');
    const json = await res.json();
    const items = Array.isArray(json?.items) ? json.items : [];
    return items.map((item: any) => ({
      label: item.name,
      value: item.id,
    }));
  }, {
    ready: isAdmin,
  });

  const { data: groupsResponse, refresh: refreshGroups } = useRequest(async () => {
    const res = await fetch('/api/groups');
    return res.json();
  });

  const groups = useMemo(() => (Array.isArray(groupsResponse?.data) ? groupsResponse.data : []), [groupsResponse]);
  const groupOptions = useMemo(
    () => groups.map((item: any) => ({ label: item.name, value: item.id })),
    [groups],
  );
  const allLv1Departments = useMemo(() => {
    return Array.isArray(depts?.data) ? depts.data.filter((item: any) => item.level === '大部门') : [];
  }, [depts?.data]);

  const availableLv1Departments = useMemo(() => {
    const departments = allLv1Departments;
    const occupiedDepartmentIds = new Set(
      groups
        .filter((group: any) => !currentGroup || group.id !== currentGroup.id)
        .flatMap((group: any) => Array.isArray(group.departmentIds) ? group.departmentIds : []),
    );
    return departments
      .filter((item: any) => !occupiedDepartmentIds.has(item.id) || currentGroup?.departmentIds?.includes(item.id))
      .map((item: any) => ({ label: item.name, value: item.id }));
  }, [allLv1Departments, currentGroup, groups]);

  // 获取全量用户数据用于表单预览
  const { data: allUsers, refresh: refreshAllUsers } = useRequest(async () => {
    const res = await fetch('/api/users');
    return res.json();
  });

  const activeUserIdSet = React.useMemo(() => {
    const users = Array.isArray(allUsers?.data) ? allUsers.data : [];
    return new Set(
      users
        .filter((user: any) => user?.status === 'enabled' || user?.isActive === true || user?.is_active === 1)
        .map((user: any) => Number(user.id))
        .filter((id: number) => Number.isFinite(id) && id > 0),
    );
  }, [allUsers]);
  const activeUserNameSet = React.useMemo(() => {
    const users = Array.isArray(allUsers?.data) ? allUsers.data : [];
    return new Set(
      users
        .filter((user: any) => user?.status === 'enabled' || user?.isActive === true || user?.is_active === 1)
        .map((user: any) => String(user.name || '').trim())
        .filter((name: string) => Boolean(name)),
    );
  }, [allUsers]);
  const hasLoadedUsers = Array.isArray(allUsers?.data);

  const isUserActive = React.useCallback(
    (userId?: number | null) => {
      if (!hasLoadedUsers) return true;
      if (!userId) return true;
      return activeUserIdSet.has(Number(userId));
    },
    [activeUserIdSet, hasLoadedUsers],
  );

  const filterVisibleDepartments = React.useCallback(
    (departments?: any[]) => (Array.isArray(departments) ? departments.filter((department: any) => isUserActive(department.managerId)) : []),
    [isUserActive],
  );

  const filterVisibleTeams = React.useCallback(
    (teams?: any[]) => (Array.isArray(teams) ? teams.filter((team: any) => isUserActive(team.leaderId)) : []),
    [isUserActive],
  );

  const filterVisibleMembers = React.useCallback(
    (members?: any[]) => (Array.isArray(members) ? members.filter((member: any) => activeUserNameSet.has(String(member))) : []),
    [activeUserNameSet],
  );

  const toggleUserActive = React.useCallback(
    async (userId: number, nextActive: boolean, successMessage: string) => {
      await requestJson(`/api/users/${userId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          isActive: nextActive,
        }),
      });
      message.success(successMessage);
      actionRef.current?.reload();
      refreshAllUsers();
    },
    [refreshAllUsers],
  );


  useEffect(() => {
    if (depts?.data && depts.data.length > 0 && selectedKeys.length === 0) {
      setSelectedKeys(['all']);
      setSelectedNodeData({ _type: 'all', name: isAdmin ? '全部' : isLevel1 ? '我的团队结构' : isLevel2 ? '我的小组结构' : isGroupManager ? '我负责的分组' : '我的可见范围' });
    }
  }, [depts, selectedKeys.length, isAdmin, isLevel1, isLevel2, isGroupManager]);

  const treeData = useMemo(() => {
    const rootTitle = isAdmin ? '全部' : isLevel1 ? '我的团队结构' : isLevel2 ? '我的小组结构' : isGroupManager ? '我负责的分组' : '我的可见范围';
    const defaultNode = {
      title: rootTitle,
      key: 'all',
      icon: <ApartmentOutlined />,
      data: { _type: 'all', name: rootTitle },
    };
    if (!depts?.data) return [defaultNode];

    if (isGroupManager && groups.length > 0) {
      return [
        defaultNode,
        ...groups.map((group: any) => ({
          title: group.name,
          key: `group-${group.id}`,
          icon: <AppstoreOutlined style={{ color: '#722ed1' }} />,
          data: { ...group, _type: 'group' },
          children: filterVisibleDepartments(group.departments).map((department: any) => ({
            title: department.name,
            key: `dept-${department.id}`,
            icon: <ApartmentOutlined />,
            data: {
              ...department,
              _groupId: group.id,
              _groupName: group.name,
              _type: 'dept',
            },
            children: filterVisibleTeams(department.teams).map((team: any) => ({
              title: team.name,
              key: `team-${team.id || team.name}-${department.id}`,
              icon: <TeamOutlined />,
              data: {
                ...team,
                members: filterVisibleMembers(team.members),
                _groupId: group.id,
                _groupName: group.name,
                _parentDept: department.name,
                _parentManagerName: department.managerName,
                _type: 'team',
              },
            })),
          })),
        })),
      ];
    }

    return [
      defaultNode,
      ...filterVisibleDepartments(depts.data).map((d: any) => ({
        title: d.name,
        key: `dept-${d.id}`,
        icon: <ApartmentOutlined />,
        data: { ...d, _type: 'dept' },
        children: filterVisibleTeams(d.teams).map((t: any) => ({
          title: t.name,
          key: `team-${t.id || t.name}-${d.id}`,
          icon: <TeamOutlined />,
          data: {
            ...t,
            members: filterVisibleMembers(t.members),
            _parentDept: d.name,
            _parentManagerName: d.managerName,
            _type: 'team',
          },
        })),
      })),
    ];
  }, [depts, groups, isAdmin, isLevel1, isLevel2, isGroupManager, filterVisibleDepartments, filterVisibleTeams, filterVisibleMembers]);

  const onSelect = (keys: React.Key[], info: any) => {
    if (keys.length > 0) {
      setSelectedKeys(keys);
      setSelectedNodeData(info.node.data);
    }
  };

  const resetSelectedNode = React.useCallback(() => {
    setSelectedKeys(['all']);
    setSelectedNodeData({
      _type: 'all',
      name: isAdmin ? '全部' : isLevel1 ? '我的团队结构' : isLevel2 ? '我的小组结构' : isGroupManager ? '我负责的分组' : '我的可见范围',
    });
    setActiveTab('details');
  }, [isAdmin, isLevel1, isLevel2, isGroupManager]);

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
        groupManager: { text: '分组管理员', status: 'Warning' },
      },
    },
    ...(isAdmin && !isMobile ? [{ title: '登录账号', dataIndex: 'account' }] : []),
    ...(!isMobile ? [{ title: '支付宝账号', dataIndex: 'alipayAccount', render: (val: any) => val || '-' }] : []),
    { title: '所属部门', dataIndex: 'deptName', render: (val: any) => val || '-', responsive: ['sm'] as any },
    { title: '所属团队', dataIndex: 'teamName', render: (val: any) => val || '-', responsive: ['sm'] as any },
    ...(!isMobile ? [{ title: '上级负责人', dataIndex: 'parentL1', render: (val: any, record: any) => val || record.parentL2 || '-' }] : []),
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
    ...(!isMobile ? [{ title: '创建日期', dataIndex: 'createdAt', valueType: 'date' as const }] : []),
    ...(isAdmin ? [{
      title: '操作',
      valueType: 'option' as const,
      fixed: 'right' as const,
      width: isMobile ? 110 : 160,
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
            key="toggle"
            title={record.status === 'enabled' ? '确定要删除该账户吗？删除后会在组织结构中隐藏，可重新恢复。' : '确定要恢复该账户吗？'}
            onConfirm={async () => {
              await toggleUserActive(record.id, record.status !== 'enabled', record.status === 'enabled' ? '已删除' : '已恢复');
            }}
          >
            <a style={{ color: record.status === 'enabled' ? 'red' : '#1677ff' }}>
              {record.status === 'enabled' ? '删除' : '恢复'}
            </a>
          </Popconfirm>
        ),
      ].filter(Boolean),
    }] : [{
      title: '操作',
      valueType: 'option' as const,
      fixed: 'right' as const,
      width: 88,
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
      ],
    }]),
  ];

  const editingInitialValues = React.useMemo(() => {
    if (!currentRow) return {};
    return {
      ...currentRow,
      parentId:
        currentRow.role === 'level2'
          ? currentRow.parentLv1Id ?? null
          : currentRow.role === 'level3'
            ? currentRow.parentLv2Id ?? null
            : undefined,
      role: currentRow.isGroupManager ? 'groupManager' : currentRow.role,
      managedGroupIds: currentRow.managedGroupIds ?? [],
      teamName: currentRow.teamName ?? '',
      deptName: currentRow.deptName ?? '',
    };
  }, [currentRow]);

  // 部门/团队的详情看板面板
  const panelCardStyle: React.CSSProperties = isMobile
    ? { borderRadius: 24, overflow: 'hidden' }
    : { height: 'calc(100vh - 180px)', overflowY: 'auto', borderRadius: 24 };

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
              {canDeleteUser && selectedNodeData.managerId ? (
                <Popconfirm
                  title="确定删除这个部门吗？"
                  description="删除后会停用负责人账号，并从组织结构中隐藏。需要时可以重新恢复。"
                  onConfirm={async () => {
                    await toggleUserActive(selectedNodeData.managerId, false, '部门已删除');
                    resetSelectedNode();
                  }}
                >
                  <Button
                    type="link"
                    danger
                    icon={<DeleteOutlined />}
                    size="small"
                  >
                    删除部门
                  </Button>
                </Popconfirm>
              ) : null}
            </Space>
          }
        >
          <Descriptions column={isMobile ? 1 : 2} style={{ marginBottom: 24 }}>
            <Descriptions.Item label="一级负责人">
              <Tag color="blue">{selectedNodeData.managerName}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="绑定分配模板">
              <Tag color="processing">{selectedNodeData.currentTemplateId}</Tag>
            </Descriptions.Item>
          </Descriptions>
          <Row gutter={[12, 12]}>
            <Col xs={12} md={8}>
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
            <Col xs={12} md={8}>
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
            <Col xs={24} md={8}>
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
          <Row gutter={[12, 12]}>
            <Col xs={12} md={8}>
              <Card size="small" style={{ background: '#e6f4ff', border: 'none' }}>
                <Statistic title="本月开卡量" value={selectedNodeData.monthCards} valueStyle={{ color: '#1677FF' }} />
              </Card>
            </Col>
            <Col xs={12} md={8}>
              <Card size="small" style={{ background: '#f6ffed', border: 'none' }}>
                <Statistic title="年度累计" value={selectedNodeData.yearCards} />
              </Card>
            </Col>
            <Col xs={24} md={8}>
              <Card size="small" style={{ background: '#fff7e6', border: 'none' }}>
                <Statistic title="历史总计" value={selectedNodeData.totalCards} />
              </Card>
            </Col>
          </Row>
        </Card>
      );
    }
    if (selectedNodeData._type === 'group') {
      const visibleDepartments = filterVisibleDepartments(selectedNodeData.departments);
      const visibleTeams = visibleDepartments.flatMap((department: any) => filterVisibleTeams(department.teams));
      const visibleMembers = visibleTeams.flatMap((team: any) => filterVisibleMembers(team.members));
      return (
        <Card
          bordered={false}
          title={
            <Space>
              <TeamOutlined style={{ color: '#722ed1' }} />
              <span>分组档案: {selectedNodeData.name}</span>
              {isAdmin && (
                <Button
                  type="link"
                  icon={<EditOutlined />}
                  size="small"
                  onClick={() => {
                    setCurrentGroup(selectedNodeData);
                    setGroupModalVisible(true);
                  }}
                >
                  编辑分组
                </Button>
              )}
            </Space>
          }
        >
          <Descriptions column={isMobile ? 1 : 2} style={{ marginBottom: 24 }}>
            <Descriptions.Item label="分组说明">{selectedNodeData.description || '未填写说明'}</Descriptions.Item>
            <Descriptions.Item label="覆盖一级部门">
              <Tag color="purple">{visibleDepartments.length || 0} 个</Tag>
            </Descriptions.Item>
          </Descriptions>
          <Row gutter={[12, 12]}>
            <Col xs={12} md={6}>
              <Card size="small" style={{ background: '#f9f0ff', border: 'none' }}>
                <Statistic title="部门数" value={visibleDepartments.length || 0} />
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small" style={{ background: '#e6f4ff', border: 'none' }}>
                <Statistic title="团队数" value={visibleTeams.length || 0} />
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small" style={{ background: '#f6ffed', border: 'none' }}>
                <Statistic title="成员数" value={visibleMembers.length || 0} />
              </Card>
            </Col>
            <Col xs={12} md={6}>
              <Card size="small" style={{ background: '#fff7e6', border: 'none' }}>
                <Statistic title="本月开卡" value={selectedNodeData.monthCards || 0} />
              </Card>
            </Col>
          </Row>
          <Divider dashed style={{ margin: '16px 0' }} />
          <Space wrap>
            {visibleDepartments.map((department: any) => (
              <Tag key={department.id} color="purple">
                {department.name}
              </Tag>
            ))}
          </Space>
        </Card>
      );
    }
    if (selectedNodeData._type === 'team') {
      const visibleMembers = filterVisibleMembers(selectedNodeData.members);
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
              {canDeleteUser && selectedNodeData.leaderId ? (
                <Popconfirm
                  title="确定删除这个团队吗？"
                  description="删除后会停用负责人账号，并从组织结构中隐藏。需要时可以重新恢复。"
                  onConfirm={async () => {
                    await toggleUserActive(selectedNodeData.leaderId, false, '团队已删除');
                    resetSelectedNode();
                  }}
                >
                  <Button
                    type="link"
                    danger
                    icon={<DeleteOutlined />}
                    size="small"
                  >
                    删除团队
                  </Button>
                </Popconfirm>
              ) : null}
            </Space>
          }
        >
          <Descriptions column={isMobile ? 1 : 2} style={{ marginBottom: 24 }}>
            <Descriptions.Item label="二级负责人">
              <Tag color="orange">{selectedNodeData.leaderName}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="一级负责人">
              <Tag color="blue">{selectedNodeData._parentManagerName}</Tag>
            </Descriptions.Item>
          </Descriptions>
          <Row gutter={[12, 12]} style={{ marginBottom: 24 }}>
            <Col xs={12} md={8}>
              <Card size="small" style={{ background: '#e6f4ff', border: 'none' }}>
                <Statistic title="本月开卡量" value={selectedNodeData.monthCards} valueStyle={{ color: '#1677FF' }} />
              </Card>
            </Col>
            <Col xs={12} md={8}>
              <Card size="small" style={{ background: '#f6ffed', border: 'none' }}>
                <Statistic title="年度累计" value={selectedNodeData.yearCards} />
              </Card>
            </Col>
            <Col xs={24} md={8}>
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
            团队架构成员 ({visibleMembers.length || 0}人)
          </Divider>
          <Space wrap>
            {visibleMembers.map((m: string) => (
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
      {isAdmin || isGroupManager ? (
        <Card
          title={isGroupManager ? '我负责的分组' : '分组'}
          extra={
            isAdmin ? (
              <Button
                type="primary"
                size="middle"
                icon={<PlusOutlined />}
                onClick={() => {
                  setCurrentGroup(null);
                  setGroupModalVisible(true);
                }}
              >
                新建分组
              </Button>
            ) : null
          }
          style={{ borderRadius: 20, marginBottom: 12 }}
          bodyStyle={{ padding: 12 }}
        >
          {groups.length > 0 ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: isMobile ? '1fr' : 'repeat(3, minmax(0, 1fr))',
                gap: 10,
                width: '100%',
              }}
            >
              {groups.map((group: any) => {
                const visibleDepartments = filterVisibleDepartments(group.departments);
                const visibleTeams = visibleDepartments.flatMap((department: any) => filterVisibleTeams(department.teams));
                const visibleMembers = visibleTeams.flatMap((team: any) => filterVisibleMembers(team.members));
                const isSelected = selectedNodeData?._type === 'group' && selectedNodeData?.id === group.id;
                return (
                  <div
                    key={group.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => {
                      setSelectedKeys([`group-${group.id}`]);
                      setSelectedNodeData({ ...group, _type: 'group' });
                      setActiveTab('details');
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        setSelectedKeys([`group-${group.id}`]);
                        setSelectedNodeData({ ...group, _type: 'group' });
                        setActiveTab('details');
                      }
                    }}
                    style={{
                      borderRadius: 14,
                      border: isSelected ? '1px solid #9254de' : '1px solid #ebeef5',
                      background: isSelected ? '#faf5ff' : '#fff',
                      padding: isMobile ? '10px 12px' : '12px 14px',
                      cursor: 'pointer',
                      minWidth: 0,
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <Space size={6} wrap>
                          <Tag color="purple" style={{ marginInlineEnd: 0 }}>分组</Tag>
                          <Typography.Text strong ellipsis style={{ maxWidth: '100%', fontSize: 15 }}>
                            {group.name}
                          </Typography.Text>
                        </Space>
                        {group.description ? (
                          <Typography.Text type="secondary" ellipsis style={{ display: 'block', marginTop: 6, fontSize: 12 }}>
                            {group.description}
                          </Typography.Text>
                        ) : null}
                        <Space size={6} wrap style={{ marginTop: 8 }}>
                          <Tag style={{ marginInlineEnd: 0 }}>{visibleDepartments.length || 0} 个一级部门</Tag>
                          <Tag style={{ marginInlineEnd: 0 }}>{visibleTeams.length || 0} 个团队</Tag>
                          <Tag style={{ marginInlineEnd: 0 }}>{visibleMembers.length || 0} 名成员</Tag>
                        </Space>
                      </div>
                      {isAdmin ? (
                        <Space size={2} direction={isMobile ? 'vertical' : 'horizontal'}>
                          <Button
                            size="small"
                            type="text"
                            icon={<EditOutlined />}
                            onClick={(event) => {
                              event.stopPropagation();
                              setCurrentGroup(group);
                              setGroupModalVisible(true);
                            }}
                          >
                            编辑
                          </Button>
                          <Popconfirm
                            title="确定删除这个分组吗？"
                            description="删除后不会影响部门和人员，只会解除分组关系。"
                            onConfirm={async (event) => {
                              event?.stopPropagation?.();
                              try {
                              await requestJson(`/api/groups/${group.id}`, { method: 'DELETE' });
                              message.success('分组已删除');
                              if (selectedNodeData?._type === 'group' && selectedNodeData?.id === group.id) {
                                  resetSelectedNode();
                                }
                                refreshGroups();
                              } catch (error) {
                                message.error(error instanceof Error ? error.message : '删除失败');
                              }
                            }}
                          >
                            <Button
                              size="small"
                              type="text"
                              danger
                              icon={<DeleteOutlined />}
                              onClick={(event) => event.stopPropagation()}
                            >
                              删除
                            </Button>
                          </Popconfirm>
                        </Space>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={isAdmin ? '当前还没有分组，可直接创建第一组。' : '当前没有可见分组。'}
            />
          )}
        </Card>
      ) : null}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={24} md={8} lg={6}>
          <Card
            title={isGroupManager ? (isMobile ? '分组筛选' : '分组结构') : isMobile ? '组织筛选' : '组织结构'}
            style={panelCardStyle}
          >
            <Input
              prefix={isGroupManager ? <AppstoreOutlined style={{ color: '#722ed1' }} /> : <SearchOutlined />}
              placeholder={isGroupManager ? '搜索分组 / 一级部门 / 团队' : isMobile ? '搜索团队或成员' : '搜索部门或团队'}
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
            style={panelCardStyle}
          >
            {/* 筛选提示标签 */}
            {selectedNodeData && selectedNodeData._type !== 'all' && (
              <div style={{ padding: isMobile ? '12px 16px' : '12px 24px', background: '#e6f7ff', borderBottom: '1px solid #91d5ff' }}>
                <Space wrap>
                  <Tag color="blue" closable onClose={() => {
                    setSelectedKeys(['all']);
                    setSelectedNodeData({ _type: 'all', name: isAdmin ? '全部' : isLevel1 ? '我的团队结构' : isLevel2 ? '我的小组结构' : isGroupManager ? '我负责的分组' : '我的可见范围' });
                  }}>
                    当前筛选：{selectedNodeData.name}
                  </Tag>
                  <Typography.Text type="secondary">
                    {selectedNodeData._type === 'group' ? '显示该分组下所有一级部门与成员' : isGroupManager ? '显示当前负责分组下的可见成员' : '显示当前负责范围下的可见成员'}
                  </Typography.Text>
                </Space>
              </div>
            )}
            
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              items={[
                { key: 'details', label: '节点详情与看板' },
                { key: 'users', label: isAdmin ? '账号管理' : isLevel1 ? '代理列表' : isGroupManager ? '分组成员' : '团队成员' },
              ]}
              size={isMobile ? 'small' : 'middle'}
              style={{ padding: isMobile ? '0 12px' : '0 24px' }}
            />
            <div style={{ padding: isMobile ? '0 12px 16px' : '0 24px 24px' }}>
              {activeTab === 'users' && (
                <>
                  <ProTable
                    cardProps={{ ghost: true }}
                    headerTitle={isMobile ? undefined : (isAdmin ? '系统账号列表' : isLevel1 ? '团队代理列表' : isGroupManager ? '分组内成员列表' : '范围内成员列表')}
                    actionRef={actionRef}
                    rowKey="id"
                    search={isMobile ? false : { labelWidth: 'auto' }}
                    options={{
                      density: !isMobile,
                      fullScreen: !isMobile,
                      reload: true,
                      setting: !isMobile,
                    }}
                    form={{
                      ignoreRules: true,
                    }}
                    columns={columns}
                    scroll={{ x: 'max-content' }}
                    pagination={{ pageSize: isMobile ? 6 : 10, showSizeChanger: !isMobile }}
                    params={{ selectedNode: selectedNodeData }}
                    tableExtraRender={() =>
                      isMobile ? (
                        <div style={{ paddingBottom: 10 }}>
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 12,
                              marginBottom: 10,
                            }}
                          >
                            <Typography.Title level={4} style={{ margin: 0, fontSize: 18 }}>
                              {isAdmin ? '系统账号列表' : isLevel1 ? '团队代理列表' : isGroupManager ? '分组内成员列表' : '范围内成员列表'}
                            </Typography.Title>
                            <Button
                              type="text"
                              style={{ paddingInline: 8 }}
                              onClick={() => actionRef.current?.reload()}
                            >
                              刷新
                            </Button>
                          </div>
                          <Space.Compact style={{ width: '100%' }}>
                            <Input
                              value={userSearchText}
                              onChange={(event) => setUserSearchText(event.target.value)}
                              placeholder="搜索姓名"
                              allowClear
                            />
                            <Button type="primary" onClick={() => actionRef.current?.reload()}>
                              查询
                            </Button>
                          </Space.Compact>
                        </div>
                      ) : undefined
                    }
                    request={async (params) => {
                      const res = await fetch('/api/users');
                      const json = await res.json();
                      const node = params.selectedNode;

                      let filteredData = Array.isArray(json?.data) ? json.data : [];
                      const keyword = (isMobile ? userSearchText : params.name || '').trim();
                      if (node && node._type !== 'all') {
                        if (node._type === 'group') {
                          const teamLeaderIds = node.departments?.flatMap((dept: any) => dept.teams?.map((team: any) => team.leaderId) || []) || [];
                          const allMemberNames = node.departments?.flatMap((dept: any) => dept.teams?.flatMap((team: any) => team.members) || []) || [];
                          const managerIds = node.departments?.map((dept: any) => dept.managerId).filter(Boolean) || [];
                          filteredData = json.data.filter(
                            (u: any) => managerIds.includes(u.id) || teamLeaderIds.includes(u.id) || allMemberNames.includes(u.name),
                          );
                        } else if (node._type === 'dept') {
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
                      if (keyword) {
                        filteredData = filteredData.filter((user: any) =>
                          String(user.name || '').includes(keyword),
                        );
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
                    initialValues={editingInitialValues}
                    modalProps={{ destroyOnClose: true }}
                  onFinish={async (values) => {
                      const role = values.role as 'level1' | 'level2' | 'level3' | 'groupManager';
                      const backendRole = FRONTEND_ROLE_TO_BACKEND_ROLE[role];
                      try {
                        if (!currentRow) {
                          const createdUser = await requestJson('/api/users', {
                            method: 'POST',
                            body: JSON.stringify({
                              name: values.name,
                              role: backendRole,
                              username: values.account,
                              password: values.password,
                              parentLv1Id: role === 'level2' ? values.parentId : undefined,
                              parentLv2Id: role === 'level3' ? values.parentId : undefined,
                              isGroupManager: role === 'groupManager',
                              managedGroupIds: role === 'groupManager' ? values.managedGroupIds : undefined,
                            }),
                          });

                          if (role === 'level1') {
                            await requestJson('/api/departments', {
                              method: 'POST',
                              body: JSON.stringify({
                                name: values.deptName,
                                level: 'lv1',
                                ownerUserId: createdUser.id,
                                settlementTemplateId: values.settlementTemplateId,
                              }),
                            });
                          }

                          if (role === 'level2') {
                            await requestJson('/api/teams', {
                              method: 'POST',
                              body: JSON.stringify({
                                managerId: values.parentId,
                                leaderId: createdUser.id,
                                name: values.teamName,
                              }),
                            });
                          }

                          message.success(
                            role === 'level1'
                              ? `新建账户成功，已自动关联创建顶级部门【${values.deptName}】`
                              : role === 'level2'
                                ? `新建账户成功，已自动关联创建属下小组【${values.teamName}】`
                                : '新建账户成功',
                          );
                        } else {
                          await requestJson(`/api/users/${currentRow.id}`, {
                            method: 'PUT',
                            body: JSON.stringify({
                              name: values.name,
                              username: values.account,
                              password: values.password || undefined,
                              parentLv1Id: role === 'level2' ? values.parentId : undefined,
                              parentLv2Id: role === 'level3' ? values.parentId : undefined,
                              isGroupManager: role === 'groupManager',
                              managedGroupIds: role === 'groupManager' ? values.managedGroupIds : undefined,
                            }),
                          });
                          message.success('编辑账户成功');
                        }
                      } catch (error) {
                        message.error(error instanceof Error ? error.message : '保存失败');
                        return false;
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
                      disabled={!!currentRow}
                      options={[
                        { label: '一级代理', value: 'level1' },
                        { label: '二级代理', value: 'level2' },
                        { label: '三级代理', value: 'level3' },
                        { label: '分组管理员', value: 'groupManager' },
                      ]}
                    />
                    <ProFormDependency name={['role', 'parentId']}>
                      {({ role, parentId }) => {
                        if (!role) return null;
                        if (role === 'groupManager') {
                          return (
                            <Space direction="vertical" style={{ width: '100%' }}>
                              <ProFormSelect
                                name="managedGroupIds"
                                label="负责分组"
                                mode="multiple"
                                options={groupOptions}
                                rules={[{ required: true, message: '请选择至少一个分组' }]}
                                placeholder="一个分组管理员可管理多个分组"
                              />
                            </Space>
                          );
                        }
                        if (role === 'level1') {
                           return (
                             <Space direction="vertical" style={{ width: '100%' }}>
                               <ProFormText name="deptName" label="所属部门名称" rules={[{ required: true }]} placeholder="如：销售部" />
                               <ProFormSelect
                                 name="settlementTemplateId"
                                 label="结算模板"
                                 options={settlementTemplateOptions || []}
                                 rules={[{ required: true, message: '请选择结算模板' }]}
                                 placeholder="请选择结算模板"
                               />
                             </Space>
                           );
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
                              <Card size="small" style={{ background: '#f9f9f9', border: '1px solid #e8e8e8', borderRadius: 'var(--tel-inner-card-radius)' }}>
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
                        },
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
                    {currentRow ? (
                      <ProFormText.Password
                        name="password"
                        label="重置登录密码"
                        placeholder="不填写则保持原密码不变"
                        extra="管理员可在这里直接为该账号设置新密码"
                      />
                    ) : (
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
        width={isMobile ? '92vw' : 400}
        destroyOnClose
      >
        <Descriptions column={1} style={{ marginBottom: 24 }}>
          {isAdmin && <Descriptions.Item label="账号">{statsUser?.account}</Descriptions.Item>}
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
          <Col xs={12} md={12}>
            <Card size="small" style={{ background: '#f6ffed', border: 'none' }}>
              <Statistic title="年度累计" value={statsUser?.yearCards || 0} />
            </Card>
          </Col>
          <Col xs={12} md={12}>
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
            const res = await fetch(`${endpoint}/${selectedNodeData.id}`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ name: values.name }),
            });
            const json = await res.json().catch(() => ({}));
            if (!res.ok || json?.success === false) {
              throw new Error(json?.errorMessage || json?.message || '修改失败');
            }
            
            message.success(`${nodeType === 'dept' ? '部门' : '团队'}名称修改成功`);
            
            // 更新本地状态
            setSelectedNodeData({ ...selectedNodeData, name: values.name });
            refreshDepts();
            setEditNodeVisible(false);
            return true;
          } catch (error) {
            message.error(error instanceof Error ? error.message : '修改失败');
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

      <ModalForm
        title={currentGroup ? '编辑分组' : '新建分组'}
        open={groupModalVisible}
        onOpenChange={setGroupModalVisible}
        initialValues={{
          name: currentGroup?.name,
          description: currentGroup?.description,
          departmentIds: currentGroup?.departmentIds || [],
          isActive: currentGroup?.isActive ?? true,
        }}
        modalProps={{ destroyOnClose: true }}
        onFinish={async (values) => {
          try {
            if (currentGroup) {
              await requestJson(`/api/groups/${currentGroup.id}`, {
                method: 'PATCH',
                body: JSON.stringify(values),
              });
              message.success('分组已更新');
            } else {
              await requestJson('/api/groups', {
                method: 'POST',
                body: JSON.stringify(values),
              });
              message.success('分组已创建');
            }
            refreshGroups();
            setGroupModalVisible(false);
            return true;
          } catch (error) {
            message.error(error instanceof Error ? error.message : '保存失败');
            return false;
          }
        }}
      >
        <ProFormText name="name" label="分组名称" rules={[{ required: true, message: '请输入分组名称' }]} />
        <ProFormTextArea name="description" label="分组说明" fieldProps={{ rows: 3 }} />
        <ProFormSelect
          name="departmentIds"
          label="包含的一级部门"
          mode="multiple"
          options={availableLv1Departments}
          rules={[{ required: true, message: '请至少选择一个一级部门' }]}
          extra={
            allLv1Departments.length === 0
              ? '当前还没有一级部门，请先创建一级部门'
              : availableLv1Departments.length === 0
                ? '所有一级部门都已被其他分组占用'
                : '已被其他分组使用的一级部门不会出现在这里'
          }
        />
        <ProFormCheckbox name="isActive">启用分组</ProFormCheckbox>
      </ModalForm>
    </PageContainer>
  );
};

export default Organization;
