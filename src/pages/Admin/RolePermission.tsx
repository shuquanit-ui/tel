import {
  AppstoreOutlined,
  BlockOutlined,
} from '@ant-design/icons';
import {
  PageContainer,
  ProCard,
} from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import { Button, Card, Checkbox, Col, Divider, message, Row, Space, Spin, Tabs, Tag } from 'antd';
import React, { useEffect, useState } from 'react';

const { TabPane } = Tabs;

/**
 * 权限定义常量
 */
const MENU_GROUPS = [
  {
    title: '工作台与组织',
    options: [
      { label: '工作台', value: 'workbench' },
      { label: '组织管理', value: 'organization' },
      { label: '账号管理', value: 'organization_users' },
    ],
  },
  {
    title: '结算模块',
    options: [
      { label: '结算管理', value: 'settlement' },
      { label: '结算配置', value: 'settlement_config' },
      { label: '月结对账', value: 'settlement_monthly' },
      { label: '结算账单', value: 'settlement_bills' },
    ],
  },
  {
    title: '台账与审计',
    options: [
      { label: '台账管理', value: 'ledger' },
      { label: '台账列表', value: 'ledger_list' },
      { label: '卡片录入页', value: 'ledger_entry' },
      { label: '审计中心', value: 'audit' },
      { label: '业务操作日志', value: 'audit_business' },
      { label: '卡片专项日志', value: 'audit_cards' },
    ],
  },
  {
    title: '系统管理',
    options: [
      { label: '系统管理', value: 'admin' },
      { label: '系统配置', value: 'admin_system_config' },
      { label: '权限配置', value: 'admin_role_permission' },
      { label: '排名配置', value: 'admin_ranking_config' },
      { label: '团队排名页', value: 'ranking_view' },
    ],
  },
];

const ACTION_OPTIONS = [
  { label: '办卡录入 (card_entry)', value: 'card_entry' },
  { label: '物理删除卡片 (card_delete)', value: 'card_delete' },
  { label: '执行月度结算 (settle_execute)', value: 'settle_execute' },
  { label: '月度归档 (settle_archive)', value: 'settle_archive' },
  { label: '结算配置修改 (settle_config)', value: 'settle_config' },
  { label: '导出台账/账单 (data_export)', value: 'data_export' },
  { label: '管理下级代理 (agent_manage)', value: 'agent_manage' },
  { label: '修改权限矩阵 (perm_manage)', value: 'perm_manage' },
];

const RolePermission: React.FC = () => {
  const [activeRole, setActiveRole] = useState<string>('level1');
  const [editingPermissions, setEditingPermissions] = useState<any>(null);

  // 获取所有角色权限数据
  const { data: roleData, loading, refresh } = useRequest(async () => {
    const res = await fetch('/api/role-permissions');
    return res.json();
  });

  // 当角色切换或数据加载时，更新编辑状态
  useEffect(() => {
    if (roleData?.data) {
      const current = (Array.isArray(roleData?.data) ? roleData.data : []).find((item: any) => item.role === activeRole);
      if (current) {
        setEditingPermissions(JSON.parse(JSON.stringify(current.permissions)));
      } else {
        setEditingPermissions({ menus: [], actions: [] });
      }
    }
  }, [roleData, activeRole]);

  // 处理权限变更
  const handlePermissionChange = (type: 'menus' | 'actions', values: string[]) => {
    setEditingPermissions((prev: any) => ({
      ...prev,
      [type]: values,
    }));
  };

  // 保存权限配置
  const handleSave = async () => {
    try {
      const newData = roleData.data.map((item: any) => {
        if (item.role === activeRole) {
          return { ...item, permissions: editingPermissions };
        }
        return item;
      });

      await fetch('/api/role-permissions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newData),
      });

      message.success(`角色【${activeRole}】权限更新成功，请刷新页面生效。`);
      refresh();
    } catch (e) {
      message.error('保存失败');
    }
  };

  if (loading || !editingPermissions) {
    return (
      <PageContainer>
        <div style={{ textAlign: 'center', padding: '100px 0' }}>
          <Spin size="large" tip="加载权限矩阵中..." />
        </div>
      </PageContainer>
    );
  }

  return (
    <PageContainer
      subTitle="管理不同职级的功能边界，变动后需对应账号重新登录或刷新页面生效"
      extra={[
        <Button key="reset" onClick={() => refresh()}>重置</Button>,
        <Button key="save" type="primary" onClick={handleSave}>保存当前配置</Button>,
      ]}
    >
      <Row gutter={24}>
        <Col span={6}>
          <Card title="职级角色选择" bodyStyle={{ padding: 0 }}>
            <Tabs
              tabPosition="left"
              activeKey={activeRole}
              onChange={setActiveRole}
              style={{ height: '500px' }}
            >
              <TabPane tab={<Space><Tag color="red">Admin</Tag> 管理员</Space>} key="admin" />
              <TabPane tab={<Space><Tag color="blue">L1</Tag> 一级代理</Space>} key="level1" />
              <TabPane tab={<Space><Tag color="green">L2</Tag> 二级代理</Space>} key="level2" />
              <TabPane tab={<Space><Tag color="orange">L3</Tag> 三级代理</Space>} key="level3" />
            </Tabs>
          </Card>
        </Col>
        
        <Col span={18}>
          <Space direction="vertical" style={{ width: '100%' }} size="large">
            <ProCard
              title={<Space><AppstoreOutlined /><span>页面菜单访问权 (Menu Access)</span></Space>}
              headerBordered
              boxShadow
            >
              <Checkbox.Group
                style={{ width: '100%' }}
                value={editingPermissions.menus}
                onChange={(vals) => handlePermissionChange('menus', vals as string[])}
              >
                <Space direction="vertical" style={{ width: '100%' }} size="middle">
                  {MENU_GROUPS.map((group) => (
                    <div key={group.title}>
                      <div style={{ marginBottom: 12, fontWeight: 600 }}>{group.title}</div>
                      <Row gutter={[16, 16]}>
                        {group.options.map((opt) => (
                          <Col span={8} key={opt.value}>
                            <Card size="small" hoverable>
                              <Checkbox value={opt.value}>{opt.label}</Checkbox>
                            </Card>
                          </Col>
                        ))}
                      </Row>
                    </div>
                  ))}
                </Space>
              </Checkbox.Group>
            </ProCard>

            <ProCard
              title={<Space><BlockOutlined /><span>敏感操作鉴权位 (Action Access)</span></Space>}
              headerBordered
              boxShadow
            >
              <Checkbox.Group
                style={{ width: '100%' }}
                value={editingPermissions.actions}
                onChange={(vals) => handlePermissionChange('actions', vals as string[])}
              >
                <Row gutter={[16, 16]}>
                  {ACTION_OPTIONS.map((opt) => (
                    <Col span={8} key={opt.value}>
                      <Card size="small" hoverable>
                        <Checkbox value={opt.value}>{opt.label}</Checkbox>
                      </Card>
                    </Col>
                  ))}
                </Row>
              </Checkbox.Group>
              <Divider dashed />
              <div style={{ color: '#8c8c8c', fontSize: '12px' }}>
                * 注意：操作权限需配合页面逻辑生效。例如，勾选“编辑用户”后，二级负责人才能在组织管理中看到编辑按钮。
              </div>
            </ProCard>
          </Space>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default RolePermission;
