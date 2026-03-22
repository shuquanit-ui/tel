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
const MENU_OPTIONS = [
  { label: '工作台 (Workbench)', value: 'workbench' },
  { label: '卡平台账 (Ledger)', value: 'ledger' },
  { label: '组织管理 (Organization)', value: 'organization' },
  { label: '结算中心 (Settlement)', value: 'settlement' },
  { label: '审计日志 (Audit)', value: 'audit' },
  { label: '系统管理 (Admin)', value: 'admin' },
];

const ACTION_OPTIONS = [
  { label: '新增用户 (user_add)', value: 'user_add' },
  { label: '编辑用户 (user_edit)', value: 'user_edit' },
  { label: '删除用户 (user_delete)', value: 'user_delete' },
  { label: '导出台账 (ledger_export)', value: 'ledger_export' },
  { label: '修改权限 (perm_manage)', value: 'perm_manage' },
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
      const current = roleData.data.find((item: any) => item.role === activeRole);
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
              <TabPane tab={<Space><Tag color="red">Admin</Tag> 超级管理员</Space>} key="admin" />
              <TabPane tab={<Space><Tag color="blue">Level 1</Tag> 一级负责人</Space>} key="level1" />
              <TabPane tab={<Space><Tag color="green">Level 2</Tag> 二级负责人</Space>} key="level2" />
              <TabPane tab={<Space><Tag color="orange">Level 3</Tag> 三级人员</Space>} key="level3" />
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
                <Row gutter={[16, 16]}>
                  {MENU_OPTIONS.map((opt) => (
                    <Col span={8} key={opt.value}>
                      <Card size="small" hoverable>
                        <Checkbox value={opt.value}>{opt.label}</Checkbox>
                      </Card>
                    </Col>
                  ))}
                </Row>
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
