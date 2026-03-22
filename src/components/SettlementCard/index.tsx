import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  InfoCircleOutlined,
  RightOutlined,
} from '@ant-design/icons';
import { Badge, Card, Divider, Progress, Space, Tag, Timeline, Typography } from 'antd';
import clsx from 'clsx';
import React, { useState } from 'react';
import UserHierarchyPopover from '../UserHierarchyPopover';
import styles from './index.less';

const { Text } = Typography;

export interface SettlementCycle {
  period: number;
  amount: number;
  status: 'settled' | 'pending' | 'stopped' | 'error';
  date: string;
}

export interface SettlementCardProps {
  cardNo: string;
  userName: string;
  recorderName: string;
  belongL2: string;
  status: string;
  totalAmount: number;
  returnedAmount: number;
  totalPeriods: number;
  returnedPeriods: number;
  settlementCycles: SettlementCycle[];
  hasBroadband?: boolean;
}

const SettlementCard: React.FC<SettlementCardProps> = (props) => {
  const {
    cardNo,
    userName,
    recorderName,
    belongL2,
    status,
    totalAmount,
    returnedAmount,
    totalPeriods,
    returnedPeriods,
    settlementCycles,
    hasBroadband,
  } = props;

  const [expanded, setExpanded] = useState(false);

  // 计算百分比
  const percent = Math.round((returnedPeriods / totalPeriods) * 100);

  // 状态解析
  const getStatusInfo = (s: string) => {
    switch (s) {
      case 'stopped':
        return { label: '已停发', color: 'default', icon: <ExclamationCircleOutlined /> };
      case 'pending':
        return { label: '待返还', color: 'orange', icon: <ClockCircleOutlined /> };
      case 'settled':
        return { label: '已完成', color: 'gold', icon: <CheckCircleOutlined /> };
      default:
        return { label: '进行中', color: 'blue', icon: <InfoCircleOutlined /> };
    }
  };

  const statusInfo = getStatusInfo(status);

  return (
    <Card className={styles.settlementCard} onClick={() => setExpanded(!expanded)}>
      <div className={styles.cardHeader}>
        {/* 第一部分：卡号与核心标签 */}
        <div className={styles.titleSection}>
          <Typography.Text strong style={{ fontSize: '16px', color: '#1a1a1a', letterSpacing: '0.5px' }}>
            {cardNo}
          </Typography.Text>
          <Tag color={statusInfo.color} bordered={false} style={{ margin: 0, fontWeight: 600 }}>
            {statusInfo.label}
          </Tag>
          {hasBroadband && (
            <Tag color="cyan" bordered={false} style={{ margin: 0 }}>宽带</Tag>
          )}
        </div>

        <Divider type="vertical" className={styles.headerDivider} style={{ height: '24px' }} />

        <div className={styles.businessInfo}>
          <Typography.Text strong style={{ fontSize: '15px' }}>{userName}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: '13px' }}>{belongL2}</Typography.Text>
          <Divider type="vertical" />
          <Typography.Text type="secondary" style={{ fontSize: '12px' }}>
            办卡人: <UserHierarchyPopover userName={recorderName}>{recorderName}</UserHierarchyPopover>
          </Typography.Text>
        </div>

        <Divider type="vertical" className={styles.headerDivider} style={{ height: '24px' }} />

        {/* 第三部分：核心对账指标 (去冗余后) */}
        <div className={styles.metricsGrid}>
          <div className={styles.metricItem}>
            <span className={styles.label}>下返:</span>
            <span className={clsx(styles.value, styles.highlight)}>
              {settlementCycles.find(c => c.status === 'pending')?.amount ? `¥${settlementCycles.find(c => c.status === 'pending')?.amount}` : '无'}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.label}>末结:</span>
            <span className={styles.value}>{returnedPeriods === totalPeriods ? '已结清' : '未结'}</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.label}>进度:</span>
            <span className={styles.value}>{returnedPeriods}/{totalPeriods}期</span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.label}>已返:</span>
            <span className={styles.value}>¥{returnedAmount}</span>
          </div>
        </div>

        <Divider type="vertical" className={styles.headerDivider} style={{ height: '24px' }} />

        {/* 第四部分：总价与操作 */}
        <div className={styles.priceAndAction}>
          <div className={styles.priceBox}>
             <Typography.Text style={{ fontSize: '20px', color: '#1677ff', fontWeight: 800 }}>
              ¥{totalAmount}
            </Typography.Text>
          </div>
          <Typography.Link 
            className={styles.detailLink}
            onClick={(e) => { e.stopPropagation(); setExpanded(!expanded); }}
          >
            {expanded ? '收起' : '明细'} <RightOutlined rotate={expanded ? -90 : 90} />
          </Typography.Link>
        </div>
      </div>

      <Progress percent={percent} strokeColor="#1677ff" showInfo={false} size={["100%", 1.5]} style={{ margin: 0, position: 'absolute', bottom: 0, left: 0 }} />

      {expanded && (
        <div className={styles.expandSection} onClick={(e) => e.stopPropagation()}>
          <Timeline
            mode="left"
            items={settlementCycles.map((item) => ({
              label: <span style={{ fontSize: '14px', color: '#8c8c8c' }}>{item.period}期</span>,
              color: item.status === 'settled' ? 'green' : item.status === 'stopped' ? 'red' : 'gray',
              children: (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '14px' }}>
                  <Space size={8}>
                    <Badge 
                      status={item.status === 'settled' ? 'success' : item.status === 'stopped' ? 'error' : 'default'} 
                      text={item.status === 'settled' ? '已到账' : item.status === 'stopped' ? '关停' : '待结算'}
                    />
                    <Typography.Text strong>¥{item.amount}</Typography.Text>
                  </Space>
                  <Typography.Text type="secondary" style={{ fontSize: '14px' }}>{item.date}</Typography.Text>
                </div>
              ),
            }))}
          />
        </div>
      )}
    </Card>
  );
};

export default SettlementCard;
