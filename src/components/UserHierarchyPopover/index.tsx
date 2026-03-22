import { Timeline, Popover, Spin, Typography, Space, Tag } from 'antd';
import React, { useState } from 'react';
import { useRequest } from 'ahooks';

const { Text } = Typography;

interface HierarchyItem {
  label: string;
  name: string;
  role?: string;
}

interface UserHierarchyPopoverProps {
  userName: string;
  children: React.ReactNode;
}

const UserHierarchyPopover: React.FC<UserHierarchyPopoverProps> = ({ userName, children }) => {
  const [open, setOpen] = useState(false);

  const { data, loading, run } = useRequest(
    async () => {
      const res = await fetch(`/api/users/hierarchy?name=${encodeURIComponent(userName)}`);
      return res.json();
    },
    {
      manual: true,
    }
  );

  const content = (
    <div style={{ width: 240, padding: '4px 0' }}>
      {loading ? (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <Spin size="small" />
        </div>
      ) : data?.success ? (
        <>
          <div style={{ marginBottom: 16, borderBottom: '1px solid #f0f0f0', paddingBottom: 8 }}>
            <Space direction="vertical" size={0}>
              <Text strong style={{ fontSize: 16 }}>{data.data.name}</Text>
              <Text type="secondary" style={{ fontSize: 12 }}>{data.data.deptName} / {data.data.teamName}</Text>
            </Space>
          </div>
          <Timeline
            mode="left"
            items={(data.data.hierarchy || []).map((item: HierarchyItem, index: number) => ({
              label: <span style={{ fontSize: 12, color: '#8c8c8c' }}>{item.label}</span>,
              children: (
                <Space>
                  <Text style={{ fontSize: 13 }}>{item.name}</Text>
                  {item.role && <Tag color="blue" bordered={false} style={{ fontSize: 11, lineHeight: '16px' }}>{item.role}</Tag>}
                </Space>
              ),
              color: index === data.data.hierarchy.length - 1 ? 'blue' : 'gray',
            }))}
          />
        </>
      ) : (
        <Text type="secondary">暂无组织架构信息</Text>
      )}
    </div>
  );

  return (
    <Popover
      content={content}
      title="组织架构追溯"
      open={open}
      onOpenChange={(newOpen) => {
        setOpen(newOpen);
        if (newOpen && !data) {
          run();
        }
      }}
      trigger="click"
      placement="rightTop"
    >
      <span style={{ cursor: 'pointer', color: '#1677ff' }}>{children}</span>
    </Popover>
  );
};

export default UserHierarchyPopover;
