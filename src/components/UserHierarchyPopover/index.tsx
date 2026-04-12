import { Timeline, Popover, Spin, Typography, Space, Tag, Divider } from 'antd';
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
    <div style={{ width: 280, padding: '4px 4px 2px' }}>
      {loading ? (
        <div style={{ textAlign: 'center', padding: '20px 0' }}>
          <Spin size="small" />
        </div>
      ) : data?.success ? (
        <>
          <div style={{ marginBottom: 10, paddingBottom: 2 }}>
            <Space direction="vertical" size={3} style={{ width: '100%' }}>
              <Text strong style={{ fontSize: 16, lineHeight: 1.3 }}>{data.data.name}</Text>
              <Space size={[6, 6]} wrap>
                <Tag color="blue" bordered={false} style={{ marginInlineEnd: 0 }}>
                  {data.data.deptName}
                </Tag>
                <Tag bordered={false} style={{ marginInlineEnd: 0, background: '#f5f5f5', color: '#595959' }}>
                  {data.data.teamName}
                </Tag>
              </Space>
            </Space>
          </div>
          <Divider style={{ margin: '0 0 12px' }} />
          <Timeline
            mode="left"
            items={(data.data.hierarchy || []).map((item: HierarchyItem, index: number) => ({
              label: <span style={{ fontSize: 12, color: '#8c8c8c', whiteSpace: 'nowrap' }}>{item.label}</span>,
              children: (
                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                  <Text style={{ fontSize: 14, lineHeight: 1.35 }}>{item.name}</Text>
                  {item.role && (
                    <Tag color="blue" bordered={false} style={{ width: 'fit-content', marginInlineEnd: 0, fontSize: 11, lineHeight: '18px' }}>
                      {item.role}
                    </Tag>
                  )}
                </Space>
              ),
              color: index === data.data.hierarchy.length - 1 ? 'blue' : 'gray',
            }))}
          />
        </>
      ) : (
        <Text type="secondary">{data?.errorMessage || '暂无组织架构信息'}</Text>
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
