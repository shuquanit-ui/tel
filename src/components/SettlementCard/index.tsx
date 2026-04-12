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

export interface SettlementCycle {
  period: number;
  amount: number;
  status: 'settled' | 'pending' | 'stopped' | 'partial' | 'error';
  date: string;
  displayStatus?: 'pending_upload' | 'pending_settlement' | 'settled' | 'disqualified';
  usageMonth?: string;
  uploadMonth?: string;
}

export interface SettlementCardProps {
  cardNo: string;
  userName: string;
  recorderName: string;
  belongL2: string;
  status: string;
  totalAmount: number;
  returnedAmount: number;
  remainingPayableAmount?: number;
  nextPendingAmount?: number;
  totalPeriods: number;
  returnedPeriods: number;
  settlementCycles: SettlementCycle[];
  isNewCustomer?: boolean;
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
    remainingPayableAmount,
    nextPendingAmount,
    totalPeriods,
    returnedPeriods,
    settlementCycles,
    isNewCustomer,
    hasBroadband,
  } = props;

  const [expanded, setExpanded] = useState(false);
  const cycles = Array.isArray(settlementCycles) ? settlementCycles : [];
  const nextCycle = cycles.find((c) => c.displayStatus === 'pending_settlement' || c.displayStatus === 'pending_upload') || cycles.find((c) => c.status === 'pending');
  const payableRemainingAmount = remainingPayableAmount ?? Math.max(Number(totalAmount || 0) - Number(returnedAmount || 0), 0);

  // 计算百分比
  const safeTotalPeriods = totalPeriods > 0 ? totalPeriods : 1;
  const percent = totalPeriods > 0 ? Math.round((returnedPeriods / safeTotalPeriods) * 100) : 0;

  // 状态解析
  const getStatusInfo = (s: string) => {
    switch (s) {
      case 'pending_upload':
        return { label: '待上传', color: 'default', icon: <ClockCircleOutlined /> };
      case 'pending_settlement':
        return { label: '待结算', color: 'blue', icon: <ClockCircleOutlined /> };
      case 'disqualified':
        return { label: '无效/停机', color: 'error', icon: <ExclamationCircleOutlined /> };
      case 'stopped':
        return { label: '已停机', color: 'default', icon: <ExclamationCircleOutlined /> };
      case 'pending':
        return { label: '待返还', color: 'orange', icon: <ClockCircleOutlined /> };
      case 'partial':
        return { label: '部分发放', color: 'orange', icon: <InfoCircleOutlined /> };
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
          {isNewCustomer && (
            <Tag color="blue" bordered={false} style={{ margin: 0 }}>新客</Tag>
          )}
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
              {Number(nextPendingAmount ?? nextCycle?.amount ?? 0) > 0 ? `¥${Number(nextPendingAmount ?? nextCycle?.amount ?? 0)}` : '无'}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.label}>未结:</span>
            <span className={styles.value}>
              {payableRemainingAmount > 0 ? `¥${payableRemainingAmount}` : '¥0'}
            </span>
          </div>
          <div className={styles.metricItem}>
            <span className={styles.label}>进度:</span>
            <span className={styles.value}>{returnedPeriods}/{totalPeriods || 0}期</span>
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
            items={cycles.map((item) => {
              const timelineMeta = item.status === 'stopped'
                ? { color: 'red' as const, badge: 'error' as const, text: '已停机' }
                : item.displayStatus === 'settled'
                  ? { color: 'green' as const, badge: 'success' as const, text: '已结算' }
                : item.displayStatus === 'disqualified'
                  ? { color: 'red' as const, badge: 'error' as const, text: '无效/停机' }
                  : item.displayStatus === 'pending_settlement'
                    ? { color: 'blue' as const, badge: 'processing' as const, text: '待结算' }
                    : { color: 'gray' as const, badge: 'default' as const, text: '待上传' };

              return {
                label: <span style={{ fontSize: '14px', color: '#8c8c8c' }}>{item.period}期</span>,
                color: timelineMeta.color,
                children: (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '14px' }}>
                    <Space size={8}>
                      <Badge status={timelineMeta.badge} text={timelineMeta.text} />
                      <Typography.Text strong>¥{item.amount}</Typography.Text>
                    </Space>
                    <Typography.Text type="secondary" style={{ fontSize: '14px' }}>
                      {item.usageMonth ? `${item.usageMonth}` : item.date}
                    </Typography.Text>
                  </div>
                ),
              };
            })}
          />
        </div>
      )}
    </Card>
  );
};

export default SettlementCard;
