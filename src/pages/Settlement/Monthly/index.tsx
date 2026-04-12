import {
  UploadOutlined,
  CalculatorOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  DownloadOutlined,
  ClockCircleOutlined,
  StopOutlined,
  CalendarOutlined,
  InteractionOutlined,
  QuestionCircleOutlined,
} from '@ant-design/icons';
import { PageContainer, ProCard, ProTable } from '@ant-design/pro-components';
import {
  Alert,
  Button,
  Card,
  Col,
  message,
  Modal,
  Popconfirm,
  Row,
  Space,
  Statistic,
  Tabs,
  Tag,
  Typography,
  Drawer,
  DatePicker,
  Upload,
  Progress,
} from 'antd';
import React, { useState } from 'react';
import { useAccess } from '@umijs/max';
import { useRequest } from 'ahooks';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

const { Dragger } = Upload;
const { Text } = Typography;

type TimelineCardItem = {
  id: number;
  cardNo: string;
  userName: string;
  openDate: string;
  totalPeriods: number;
  returnedPeriods: number;
  status: 'active' | 'stopped' | 'settled';
  historyStatuses: Record<string, 'active' | 'stopped' | 'settled'>;
  agentLv1Name?: string;
  agentLv2Name?: string;
  agentLv3Name?: string;
};

type MonthSummaryRow = {
  month: string;
  inventoryCount: number;
  importedCount: number;
  settleCards: number;
  billingActiveCount: number;
  billingStoppedCount: number;
  pendingAgentCount: number;
  completedCount: number;
  totalAmount: number;
  status: 'processing' | 'archived';
};

type MonthTrackingDetailRow = {
  id: number;
  card_no: string;
  user_name: string;
  status: string;
  upload_status?: 'uploaded' | 'stopped' | 'unuploaded';
  period_list?: string | null;
  activated_at: string;
  agent_lv1_name: string;
  agent_lv2_name: string;
  agent_lv3_name: string;
};

function normalizeTimelineCard(item: any): TimelineCardItem {
  const openDate = item.activatedAt || item.openDate || dayjs().format('YYYY-MM-DD');
  const totalPeriods = Number(item.periodCount || item.totalPeriods || item.totalCount || 1);
  const returnedPeriods = Number(item.settledPeriodCount || item.settledCount || item.returnedPeriods || 0);
  const currentStatus = String(item.currentStatus || '').toLowerCase();
  const cardStatus = String(item.cardStatus || item.status || '').toLowerCase();
  const status: TimelineCardItem['status'] =
    currentStatus === 'settled'
      ? 'settled'
      : cardStatus === 'suspended' || currentStatus === 'skipped'
        ? 'stopped'
        : 'active';
  const historyStatus: 'active' | 'stopped' = cardStatus === 'suspended' || currentStatus === 'skipped' ? 'stopped' : 'active';
  const historyStatuses: TimelineCardItem['historyStatuses'] = {};
  const startMonth = dayjs(openDate).startOf('month');
  const nowMonth = dayjs().startOf('month');
  for (let cursor = startMonth; cursor.isSameOrBefore(nowMonth); cursor = cursor.add(1, 'month')) {
    historyStatuses[cursor.format('YYYY-MM')] = historyStatus;
  }
  return {
    id: Number(item.id || item.cardId || 0),
    cardNo: String(item.cardNo || ''),
    userName: String(item.userName || ''),
    openDate,
    totalPeriods,
    returnedPeriods,
    status,
    historyStatuses,
    agentLv1Name: item.agentLv1Name || item.belongL1 || '',
    agentLv2Name: item.agentLv2Name || item.belongL2 || '',
    agentLv3Name: item.agentLv3Name || item.belongL3 || item.recorderName || '',
  };
}

// ====== 视图2：全周期大盘日历 (按月统一下钻) ======
const TimelineDashboard: React.FC<{
  summaryData: MonthSummaryRow[];
  loading: boolean;
  archivedMonths?: string[];
}> = ({ summaryData, loading, archivedMonths }) => {
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentMonthData, setCurrentMonthData] = useState<MonthSummaryRow | null>(null);
  const [viewType, setViewType] = useState<'active' | 'archived'>('active');
  const [detailFilter, setDetailFilter] = useState<'all' | 'uploaded' | 'stopped' | 'unuploaded'>('all');
  const archivedMonthList = Array.isArray(archivedMonths) ? archivedMonths : [];
  const { data: monthDetailRows, loading: detailLoading, run: loadMonthDetail } = useRequest(
    async (month: string) => {
      const res = await fetch(`/api/settlement/monthly-tracking-detail?month=${month}`);
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message || '获取月度明细失败');
      }
      return (json.data || json.items || []) as MonthTrackingDetailRow[];
    },
    { manual: true },
  );

  const monthDataRows = (summaryData || []).filter((item) =>
    viewType === 'active' ? item.status === 'processing' : item.status === 'archived',
  );

  const columns: any[] = [
    { 
        title: '归属月份', 
        dataIndex: 'month', 
        render: (dom: any, record: any) => (
            <Space>
                <Text strong style={{ fontSize: 16 }}>{dom}</Text>
                {record.month === dayjs().format('YYYY-MM') && <Tag color="blue">本月</Tag>}
                {record.status === 'archived' && <Tag>已归档</Tag>}
            </Space>
        )
    },
    { 
        title: '库中总数', 
        dataIndex: 'inventoryCount',
        render: (val: number) => <Text>{val} 张</Text>
    },
    { 
        title: '已上传在网名单', 
        dataIndex: 'importedCount',
        render: (val: number) => <Text strong>{val} 张</Text>
    },
    { 
        title: '应结算卡数', 
        dataIndex: 'settleCards',
        render: (val: number) => <Text>{val} 张</Text>
    },
    { 
        title: '账单在网', 
        dataIndex: 'billingActiveCount',
        render: (val: number) => <Text type="success">{val} 张</Text>
    },
    { 
        title: '账单停机', 
        dataIndex: 'billingStoppedCount',
        render: (val: number) => <Text style={{ color: '#ff4d4f' }}>{val} 张</Text>
    },
    { 
        title: '已完成代理数', 
        dataIndex: 'completedCount',
        render: (val: number) => <Text style={{ color: '#faad14' }}>{val} 张</Text>
    },
    {
        title: '操作',
        valueType: 'option',
        fixed: 'right' as const,
        width: 120,
        render: (_: any, record: any) => {
          const actions = [
            <a 
              key="detail" 
              onClick={() => {
                setCurrentMonthData(record);
                setDetailFilter('all');
                setDetailVisible(true);
                loadMonthDetail(record.month);
              }}
            >
              查看明细
            </a>,
          ];

          return actions;
        }
    }
  ];

  const detailColumns = [
    { title: '卡号', dataIndex: 'card_no', copyable: true },
    { title: '姓名', dataIndex: 'user_name' },
    {
      title: '周期',
      dataIndex: 'period_list',
      render: (val: string | null | undefined) => {
        if (!val) return <Text type="secondary">-</Text>;
        const periods = String(val)
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean);
        return (
          <Tag color="blue">
            第 {periods.join(' / ')} 期
          </Tag>
        );
      },
    },
    {
      title: '名单状态',
      dataIndex: 'upload_status',
      render: (val: string) =>
        val === 'uploaded'
          ? <Tag color="green">已上传在网</Tag>
          : val === 'stopped'
            ? <Tag color="red">已上传停机</Tag>
            : <Tag color="orange">未上传</Tag>,
    },
    {
      title: '当前状态',
      dataIndex: 'status',
      render: (val: string) => (val === 'active' ? <Tag color="green">在网</Tag> : <Tag color="red">停机</Tag>),
    },
    { title: '办理日期', dataIndex: 'activated_at' },
    {
      title: '一级 / 二级 / 三级',
      render: (_: any, record: MonthTrackingDetailRow) => (
        <Space direction="vertical" size={0}>
          <Text type="secondary">一级：{record.agent_lv1_name}</Text>
          <Text type="secondary">二级：{record.agent_lv2_name}</Text>
          <Text type="secondary">三级：{record.agent_lv3_name}</Text>
        </Space>
      ),
    },
  ];

  const filteredDetailRows = (monthDetailRows || []).filter((row) => {
    if (detailFilter === 'uploaded') return row.upload_status === 'uploaded';
    if (detailFilter === 'stopped') return row.upload_status === 'stopped';
    if (detailFilter === 'unuploaded') return row.upload_status === 'unuploaded';
    return true;
  });

  return (
    <>
      <Alert
        message="月度数据追踪面板"
        description="系统默认展示当前活跃（未归档）的月度统计。当某月所有对账单上传完成且无遗漏时，建议执行归档操作以精简主视图。"
        type="info"
        showIcon
        icon={<CalendarOutlined />}
        style={{ marginBottom: 16 }}
      />
      
      <Tabs 
        activeKey={viewType} 
        onChange={(k: any) => setViewType(k)}
        items={[
          { key: 'active', label: <Space><ClockCircleOutlined /> 进行中 ({monthDataRows.length})</Space> },
          { key: 'archived', label: <Space><CheckCircleOutlined /> 已归档 ({archivedMonthList.length})</Space> }
        ]}
        style={{ marginBottom: 16 }}
      />

      <ProTable
        headerTitle={
          <Space>
            <span>{viewType === 'active' ? '各月度结算统计' : '历史归档记录'}</span>
            <Tag color="processing" style={{ fontWeight: 'normal' }}>
              已上传月份：{summaryData?.length || 0} 个
            </Tag>
          </Space>
        }
        columns={columns}
        dataSource={monthDataRows}
        loading={loading}
        rowKey="month"
        search={false}
        options={false}
        scroll={{ x: 'max-content' }}
        pagination={{ pageSize: 12 }}
      />

      <Drawer
        title={`${currentMonthData?.month} 月度结算明细`}
        width={800}
        open={detailVisible}
        onClose={() => setDetailVisible(false)}
        destroyOnClose
      >
        <ProCard boxShadow>
            <Space size="large" align="center">
                <Statistic title="已上传在网名单" value={currentMonthData?.importedCount} suffix="张" />
                <Statistic title="应结算卡数" value={currentMonthData?.settleCards} valueStyle={{ color: '#1677ff' }} />
                <Statistic title="账单在网" value={currentMonthData?.billingActiveCount} valueStyle={{ color: '#52c41a' }} />
                <Statistic title="账单停机" value={currentMonthData?.billingStoppedCount} valueStyle={{ color: '#ff4d4f' }} />
                <Statistic title="待处理代理" value={currentMonthData?.pendingAgentCount} valueStyle={{ color: '#1677ff' }} />
            </Space>
        </ProCard>

        <Space style={{ marginTop: 16, marginBottom: 8 }} wrap>
          <Button type={detailFilter === 'all' ? 'primary' : 'default'} size="small" onClick={() => setDetailFilter('all')}>
            全部 ({(monthDetailRows || []).length})
          </Button>
          <Button
            type={detailFilter === 'uploaded' ? 'primary' : 'default'}
            size="small"
            onClick={() => setDetailFilter('uploaded')}
          >
            在网 ({(monthDetailRows || []).filter((row) => row.upload_status === 'uploaded').length})
          </Button>
          <Button
            type={detailFilter === 'stopped' ? 'primary' : 'default'}
            size="small"
            danger={detailFilter === 'stopped'}
            onClick={() => setDetailFilter('stopped')}
          >
            停机 ({(monthDetailRows || []).filter((row) => row.upload_status === 'stopped').length})
          </Button>
          <Button
            type={detailFilter === 'unuploaded' ? 'primary' : 'default'}
            size="small"
            onClick={() => setDetailFilter('unuploaded')}
          >
            未上传 ({(monthDetailRows || []).filter((row) => row.upload_status === 'unuploaded').length})
          </Button>
        </Space>
        
        <ProTable
          style={{ marginTop: 16 }}
          columns={detailColumns}
          dataSource={filteredDetailRows}
          loading={detailLoading}
          rowKey="id"
          scroll={{ x: 'max-content' }}
          search={false}
          options={false}
          pagination={{ pageSize: 10 }}
        />
      </Drawer>
    </>
  );
};


// ====== 主容器 ======
const MonthlySettlement: React.FC = () => {
  const [auditData, setAuditData] = useState<any[]>([]);
  const [isSettled, setIsSettled] = useState(false);
  const [targetMonth, setTargetMonth] = useState(dayjs().startOf('month'));
  const [stats, setStats] = useState({
    total: 0,
    willSettle: 0,
    willPause: 0,
    willComplete: 0,
    extraCount: 0,
    invalidCycleCount: 0,
    completedCount: 0,
  });
  const [extraCards, setExtraCards] = useState<any[]>([]);
  const [uploadPreview, setUploadPreview] = useState<any | null>(null);
  const [uploading, setUploading] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const access = useAccess(); // Initialize useAccess

  // 获取系统存量数据作为基准
  // 注意：沙盘需要过滤 `settled` 的记录，但【大全景日历】不需要，因此分开拿
  const { data: allCards, loading: systemLoading } = useRequest(async () => {
    const res = await fetch('/api/settlement-plans');
    const json = await res.json();
    return (Array.isArray(json.data) ? json.data : []).map(normalizeTimelineCard);
  });
  const unCompletedCards = (allCards || []).filter((c: TimelineCardItem) => c.status !== 'settled');

  // 计算周期内未上传数据的月份及数量
  const missingMonthsSummary = React.useMemo(() => {
    if (!allCards || allCards.length === 0) return [];
    
    const missingStats: Record<string, number> = {};
    const currentMonth = dayjs().startOf('month');

    allCards.forEach((card: any) => {
       const openM = dayjs(card.openDate || '2024-01-01').startOf('month');
       
       let tempM = openM;
       while ((tempM as any).isSameOrBefore(currentMonth)) {
           const monthStr = tempM.format('YYYY-MM');
           const periodsPassed = tempM.diff(openM, 'month');
           
           if (periodsPassed >= 0 && periodsPassed < card.totalPeriods) {
               const st = card.historyStatuses?.[monthStr];
               if (!st) {
                   missingStats[monthStr] = (missingStats[monthStr] || 0) + 1;
               }
           }
           tempM = tempM.add(1, 'month');
       }
    });

    const missingMonths = Object.keys(missingStats).sort((a, b) => b.localeCompare(a));
    return missingMonths.map(m => ({ month: m, count: missingStats[m] }));
  }, [allCards]);

  // 获取已归档月份
  const { data: archivedMonths, refresh: refreshArchived } = useRequest(async () => {
    const res = await fetch('/api/settlement/archived-months');
    const json = await res.json();
    return json.data || [];
  });

  const { data: summaryData = [], loading: summaryLoading, refresh: refreshSummary } = useRequest(async () => {
    const res = await fetch('/api/settlement/monthly-tracking');
    const json = await res.json();
    return (json.data || json.items || []) as MonthSummaryRow[];
  });

  const downloadTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8,\uFEFF卡号,状态\n13859298340,在网\n18800000002,停机\n";
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', '月度对账模板.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (file: File) => {
    const run = async () => {
      setUploading(true);
      try {
        const form = new FormData();
        form.append('file', file);
        form.append('importMonth', targetMonth.format('YYYY-MM'));
        const res = await fetch('/api/imports/upload', {
          method: 'POST',
          body: form,
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.message || '上传预览失败');
        }

        const matched = Array.isArray(json.matched) ? json.matched : [];
        const matchedRows = Array.isArray(json.matchedRows) ? json.matchedRows : [];
        const importStatusMap = new Map(
          matchedRows.map((item: any) => [String(item.cardNo), String(item.status || 'active')]),
        );
        const matchedItems = Array.isArray(json.matchedItems) ? json.matchedItems : [];
        const unmatched = Array.isArray(json.unmatched) ? json.unmatched : [];
        const invalidCycle = Array.isArray(json.invalidCycle) ? json.invalidCycle : [];
        const completed = Array.isArray(json.completed) ? json.completed : [];
        const matchedItemMap = new Map(matchedItems.map((item: any) => [String(item.cardNo), item]));
        const previewRows = matched.map((cardNo: string) => {
          const backendItem = matchedItemMap.get(String(cardNo));
          const sysItem = (allCards || []).find((item: any) => String(item.cardNo) === String(cardNo));
          const totalPeriods = Math.max(Number(backendItem?.totalPeriods ?? sysItem?.totalPeriods ?? 1), 1);
          const currentPeriod = Math.min(Math.max(Number(backendItem?.currentPeriod ?? 0), 0), totalPeriods);
          return {
            id: cardNo,
            cardNo,
            userName: backendItem?.userName || sysItem?.userName || '-',
            currentPeriod,
            totalPeriods,
            action: importStatusMap.get(String(cardNo)) === 'stopped' ? 'pause' : 'settle',
            nextStatus: importStatusMap.get(String(cardNo)) === 'stopped'
              ? 'stopped'
              : (currentPeriod >= totalPeriods ? 'final' : 'active'),
          };
        });

        setUploadPreview(json);
        setAuditData(previewRows);
        setExtraCards([
          ...unmatched.map((cardNo: string) => ({ cardNo, excelStatus: '系统未建档' })),
          ...invalidCycle.map((cardNo: string) => ({ cardNo, excelStatus: '超出结算周期' })),
          ...completed.map((cardNo: string) => ({ cardNo, excelStatus: '已全部结算，无需上传' })),
        ]);
        setIsSettled(false);
        setStats({
          total: matched.length,
          willSettle: previewRows.filter((item: any) => item.action === 'settle').length,
          willPause: previewRows.filter((item: any) => item.action === 'pause').length,
          willComplete: previewRows.filter((item: any) => item.nextStatus === 'final').length,
          extraCount: unmatched.length,
          invalidCycleCount: invalidCycle.length,
          completedCount: completed.length,
        });
        message.success(`上传预览完成，匹配 ${matched.length} 张，未识别 ${unmatched.length} 张，超期 ${invalidCycle.length} 张，已完成 ${completed.length} 张`);
      } catch (error: any) {
        message.error(error?.message || '上传预览失败');
      } finally {
        setUploading(false);
      }
    };
    run();
    return false;
  };

  const executeSettlement = () => {
    const run = async () => {
      if (!uploadPreview?.matched?.length) {
        message.warning('请先上传并预览月结数据');
        return;
      }

      const existingMonthSummary = Array.isArray(summaryData)
        ? summaryData.find((item: any) => item.month === targetMonth.format('YYYY-MM'))
        : undefined;
      const hasExistingImport = Number(existingMonthSummary?.importedCount || 0) > 0;

      if (hasExistingImport) {
        Modal.confirm({
          title: `覆盖 ${targetMonth.format('YYYY-MM')} 已上传名单`,
          content: (
            <div style={{ marginTop: 12 }}>
              <p>
                当前月份已存在 <Text strong>{existingMonthSummary?.importedCount || 0}</Text> 张已上传记录。
              </p>
              <p>
                本次确认后会：
              </p>
              <ul style={{ paddingLeft: 20, marginBottom: 0 }}>
                <li>删除该月份旧的上传名单</li>
                <li>按本次新名单重新写入</li>
                <li>按新名单重新同步卡片在网/停机状态</li>
              </ul>
            </div>
          ),
          okText: '确认覆盖',
          cancelText: '取消',
          okButtonProps: { danger: true },
          onOk: () => runConfirmImport(),
        });
        return;
      }

      Modal.confirm({
        title: `即将导入到 ${targetMonth.format('YYYY-MM')}`,
        content: (
          <div style={{ marginTop: 12 }}>
            <p>
              本次将把当前上传名单写入 <Text strong>{targetMonth.format('YYYY-MM')}</Text>。
            </p>
            <ul style={{ paddingLeft: 20, marginBottom: 0 }}>
              <li>名单里标记“在网”的卡会更新为在网</li>
              <li>名单里标记“停机”的卡会保持停机</li>
              <li>未出现在名单中的卡不改状态</li>
              <li>并按该月份名单同步对应期次结算状态</li>
            </ul>
          </div>
        ),
        okText: '确认导入',
        cancelText: '取消',
        onOk: () => runConfirmImport(),
      });
    };

    const runConfirmImport = async () => {
      setConfirming(true);
      message.loading({ content: '正在确认导入并更新卡状态...', key: 'settle' });
      try {
        const res = await fetch('/api/imports/confirm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            importMonth: targetMonth.format('YYYY-MM'),
            matchedRows: Array.isArray(uploadPreview?.matchedRows) ? uploadPreview.matchedRows : [],
            cardNos: uploadPreview.matched,
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json?.message || '确认导入失败');
        }
        await Promise.all([refreshArchived(), refreshSummary()]);
        setIsSettled(true);
        const reopenedMonths = Array.isArray(json.reopenedMonths) ? json.reopenedMonths : [];
        if (reopenedMonths.length) {
          reopenedMonths.forEach((month: string) => {
            message.warning({
              content: `${month} 因新增补录数据，已自动取消归档`,
              duration: 4,
            });
          });
        }
        message.success({ content: `月结确认完成，已更新 ${json.updated || 0} 张卡片状态`, key: 'settle' });
        Modal.success({
          title: `${targetMonth.format('YYYY-MM')} 月结确认完成`,
          width: 520,
          content: (
            <div style={{ marginTop: 16 }}>
              {reopenedMonths.length > 0 ? (
                <Alert
                  style={{ marginBottom: 16 }}
                  type="warning"
                  showIcon
                  message="检测到归档月被重新打开"
                  description={reopenedMonths.map((month: string) => `${month} 因新增补录数据，已自动取消归档`).join('；')}
                />
              ) : null}
              <Alert
                message="卡片状态已更新"
                description={`本次已将 ${json.activeMatchedCount || 0} 张匹配卡片更新为在网，${json.stoppedMatchedCount || 0} 张匹配卡片保持停机，并写入该月份账单数据。`}
                type="success"
                showIcon
                style={{ marginBottom: 16 }}
              />
              <Row gutter={16}>
                <Col span={12}>
                  <Statistic title="匹配卡数" value={uploadPreview.matchedCount || 0} suffix="张" />
                </Col>
                <Col span={12}>
                  <Statistic title="未识别卡数" value={uploadPreview.unmatchedCount || 0} suffix="张" />
                </Col>
                <Col span={12}>
                  <Statistic title="超期卡数" value={uploadPreview.invalidCycleCount || 0} suffix="张" />
                </Col>
                <Col span={12}>
                  <Statistic title="已完成卡数" value={uploadPreview.completedCount || 0} suffix="张" />
                </Col>
              </Row>
            </div>
          ),
          okText: '好的',
        });
      } catch (error: any) {
        message.error({ content: error?.message || '确认导入失败', key: 'settle' });
      } finally {
        setConfirming(false);
      }
    };

    run();
  };

  const auditColumns = [
    { title: '卡号', dataIndex: 'cardNo', width: 120, copyable: true },
    { title: '姓名', dataIndex: 'userName', width: 80 },
    { 
      title: '当前期数', 
      width: 100,
      render: (_: any, record: any) => (
        <Text>第 {record.currentPeriod || 0} 期 / 共 {record.totalPeriods} 期</Text>
      )
    },
    {
      title: '导入结果',
      dataIndex: 'action',
      width: 140,
      render: (val: any) => {
          if (val === 'settle') return <Tag color="success" icon={<CheckCircleOutlined />}>匹配成功</Tag>;
          if (val === 'pause') return <Tag color="warning" icon={<StopOutlined />}>停机匹配</Tag>;
          if (val === 'missing') return <Tag color="error" icon={<WarningOutlined />}>系统未建档</Tag>;
          return <Tag>-</Tag>;
      }
    },
    {
      title: '导入后状态',
      dataIndex: 'nextStatus',
      width: 100,
      render: (val: any) => {
          if (val === 'settled') return <Tag color="gold">已完成</Tag>;
          if (val === 'final') return <Tag color="gold">最后一期</Tag>;
          if (val === 'active') return <Tag color="green">在网</Tag>;
          if (val === 'stopped') return <Tag color="red">停机</Tag>;
          return <Tag>{val}</Tag>;
      }
    }
  ];

  // 图前视图：当月沙盒推演页
  const renderAuditSandbox = () => (
    <>
      <Alert
        message="📋 对账流程说明"
        description={
          <div>
            <p style={{ marginBottom: 8 }}>请按以下步骤完成本月对账：</p>
            <ol style={{ marginBottom: 0, paddingLeft: 20 }}>
              <li>选择对账月份（默认为当前月份）</li>
              <li>下载并填写对账模板</li>
              <li>上传填写完成的对账单</li>
              <li>预览核销结果并确认执行</li>
            </ol>
          </div>
        }
        type="info"
        showIcon
        closable
        style={{ marginBottom: 16 }}
      />

      {missingMonthsSummary.length > 0 && (
        <Alert
          message="遗漏上传月份提醒"
          description={
            <Space wrap>
              {missingMonthsSummary.map((item: any) => (
                 <Tag 
                  color="warning" 
                  key={item.month} 
                  style={{ cursor: 'pointer' }}
                  onClick={() => setTargetMonth(dayjs(item.month))}
                 >
                   {item.month} (待补录 {item.count} 张)
                 </Tag>
              ))}
            </Space>
          }
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}
      
      {!isSettled && (
        <Card 
          title={
            <Space size="large">
              <span>第一步：上传【运营商对账单】</span>
              <Space>
                <span style={{ fontSize: 14, fontWeight: 'normal', color: '#666' }}>账单所属月份：</span>
                <DatePicker 
                  picker="month" 
                  value={targetMonth} 
                  onChange={(val) => val && setTargetMonth(val)}
                  allowClear={false}
                />
              </Space>
            </Space>
          } 
          style={{ marginBottom: 16 }}
          extra={
            <Space>
              <Button type="link" icon={<DownloadOutlined />} onClick={downloadTemplate}>下载对账模板</Button>
            </Space>
          }
        >
          <Dragger accept=".csv,.xlsx" beforeUpload={handleFileUpload} showUploadList={false} disabled={uploading}>
            <p className="ant-upload-drag-icon"><UploadOutlined /></p>
            <p className="ant-upload-text">{uploading ? '正在上传预览...' : '点击或将文件拖拽到这里上传'}</p>
            <p className="ant-upload-hint">支持 .csv / .xlsx，系统按第一列卡号进行识别</p>
          </Dragger>
          {uploadPreview && (
            <div style={{ marginTop: 16 }}>
              <Alert
                type="info"
                showIcon
                message={`${targetMonth.format('YYYY-MM')} 月导入预览`}
                description={`导入确认后将自动：名单里标记“在网”的卡更新为在网，标记“停机”的卡保持停机，未出现在名单中的卡不改状态。当前在网卡数：${uploadPreview.activeCount || 0}，匹配 ${uploadPreview.matchedCount || 0} 张，未识别 ${uploadPreview.unmatchedCount || 0} 张`}
              />
              <div style={{ marginTop: 12 }}>
                <Progress percent={uploadPreview.matchedCount + uploadPreview.unmatchedCount > 0 ? Math.round((uploadPreview.matchedCount / (uploadPreview.matchedCount + uploadPreview.unmatchedCount)) * 100) : 0} />
              </div>
            </div>
          )}
        </Card>
      )}

      {extraCards.length > 0 && (
        <Alert
          message={`识别到 ${extraCards.length} 笔系统外卡片`}
          description={
             <div style={{ maxHeight: 80, overflowY: 'auto' }}>
                这些卡号在 Excel 中存在但在系统中未建档：
                {extraCards.map(c => <Tag key={c.cardNo} color="default" style={{ marginBottom: 4 }}>{c.cardNo}</Tag>)}
             </div>
          }
          type="error"
          showIcon
          style={{ marginBottom: 16 }}
        />
      )}
      
      {auditData.length > 0 && (
        <>
          <ProCard gutter={12} ghost style={{ marginBottom: 16 }}>
            <ProCard boxShadow colSpan={4}>
              <Statistic title="系统台账总数" value={allCards?.length || 0} suffix="张" />
            </ProCard>
            <ProCard boxShadow colSpan={5}>
              <Statistic title="本次匹配卡数" value={uploadPreview?.matchedCount || stats.total} suffix="张" />
            </ProCard>
            <ProCard boxShadow colSpan={5}>
              <Statistic title="导入前在网数" value={uploadPreview?.activeCount || 0} valueStyle={{ color: '#1677ff' }} prefix={<CalendarOutlined />} />
            </ProCard>
            <ProCard boxShadow colSpan={5}>
              <Statistic title="未识别卡数" value={uploadPreview?.unmatchedCount || stats.extraCount} valueStyle={{ color: '#fa8c16' }} prefix={<WarningOutlined />} />
            </ProCard>
            <ProCard boxShadow colSpan={5}>
              <Statistic title="名单标记在网" value={Array.isArray(uploadPreview?.matchedRows) ? uploadPreview.matchedRows.filter((item: any) => item?.status !== 'stopped').length : (uploadPreview?.matchedCount || 0)} valueStyle={{ color: '#52c41a' }} prefix={<InteractionOutlined />} />
            </ProCard>
          </ProCard>

          <ProTable
            headerTitle="本次导入预览清单"
            columns={auditColumns}
            dataSource={auditData}
            rowKey="id"
            search={false}
            options={{ density: true }}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
            toolBarRender={() => [
              auditData.length > 0 && !isSettled && access.canSettleExecute && (
                <Popconfirm
                   title="核销执行确认"
                   description="确认后将把本次匹配到的卡片更新为在网，并写入该月份导入记录。"
                   onConfirm={executeSettlement}
                >
                  <Button type="primary" danger loading={confirming} icon={<InteractionOutlined />}>
                    确认无误，执行月结导入
                  </Button>
                </Popconfirm>
              )
            ]}
          />
        </>
      )}
    </>
  );

  const tabItems = [
    {
      key: 'sandbox',
      label: (
        <Space>
          <CalculatorOutlined />
          本月对账
          <Tag color="blue">当前任务</Tag>
        </Space>
      ),
      children: renderAuditSandbox(),
    },
    {
      key: 'timeline',
      label: (
        <Space>
          <ClockCircleOutlined />
          月度数据追踪
        </Space>
      ),
      children: (
        <TimelineDashboard 
          summaryData={summaryData}
          loading={summaryLoading || systemLoading} 
          archivedMonths={archivedMonths || []}
        />
      ),
    }
  ];

  return (
    <PageContainer
      header={{
        title: '月结对账管理',
        subTitle: '每月 5 号前完成对账核销',
        extra: [
          <Button key="help" type="link" icon={<QuestionCircleOutlined />}>
            使用帮助
          </Button>
        ]
      }}
    >
      <Tabs defaultActiveKey="sandbox" items={tabItems} size="large" />
    </PageContainer>
  );
};

export default MonthlySettlement;
