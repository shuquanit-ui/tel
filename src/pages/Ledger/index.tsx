import {
  AppstoreOutlined,
  BarsOutlined,
  PlusOutlined,
  SearchOutlined,
  FilterOutlined,
  CalendarOutlined,
  LineChartOutlined,
} from '@ant-design/icons';
import {
  PageContainer,
  ProTable,
} from '@ant-design/pro-components';
import { useRequest } from 'ahooks';
import {
  AutoComplete,
  Button,
  Col,
  Drawer,
  Form,
  Grid,
  List,
  Popconfirm,
  Radio,
  Row,
  message,
  Input,
  Space,
  Tag,
  Tooltip,
  Modal,
  DatePicker,
  Select,
  Progress,
  Timeline,
  Card,
  Statistic,
  Alert,
} from 'antd';
import React, { useState } from 'react';
import { history, useModel, useAccess } from 'umi';
import SettlementCard from '@/components/SettlementCard';
import UserHierarchyPopover from '@/components/UserHierarchyPopover';
import {
  createSecondChargeRequest,
  fetchSecondChargeConfig,
  getDefaultSecondChargeConfig,
  updateSecondChargeRequest,
} from '@/services/second-charge';
import dayjs from 'dayjs';

const buildLifecycleDisplayPeriods = (lifecycleData: any, lifecycleCard: any) => {
  const periods = Array.isArray(lifecycleData?.periods) ? lifecycleData.periods : [];
  const importedMonths = new Set(Array.isArray(lifecycleData?.summary?.importedMonths) ? lifecycleData.summary.importedMonths : []);
  const qualifiedMonths = new Set(Array.isArray(lifecycleData?.summary?.qualifiedMonths) ? lifecycleData.summary.qualifiedMonths : []);
  const planPeriodAmounts = new Map(
    (Array.isArray(lifecycleData?.plan?.periodAmounts) ? lifecycleData.plan.periodAmounts : []).map((item: any) => [Number(item.periodNo), Number(item.amount || 0)]),
  );
  const sourcePeriods = (periods.length > 0 ? periods : (Array.isArray(lifecycleData?.plan?.periodAmounts) ? lifecycleData.plan.periodAmounts.map((item: any) => ({
    periodNo: Number(item.periodNo),
    settlementMonth: item.settlementMonth,
    amount: Number(item.amount || 0),
    status: 'pending',
    beneficiaries: [],
  })) : []))
    .filter((item: any) => Number(item.periodNo) > 0)
    .sort((a: any, b: any) => Number(a.periodNo) - Number(b.periodNo));

  return sourcePeriods.map((item: any, index: number) => {
    const settlementMonth = item.settlementMonth;
    const usageMonth = item.usageMonth || (lifecycleCard?.openDate
      ? dayjs(lifecycleCard.openDate).add(index, 'month').format('YYYY-MM')
      : settlementMonth);
    const uploadMonth = item.uploadMonth || (usageMonth
      ? dayjs(`${usageMonth}-01`).add(1, 'month').format('YYYY-MM')
      : settlementMonth);
    let displayStatus: 'pending_upload' | 'pending_settlement' | 'settled' | 'disqualified' = item.displayStatus || 'pending_upload';
    if (!item.displayStatus) {
      if (item.status === 'settled') {
        displayStatus = 'settled';
      } else if (importedMonths.has(uploadMonth)) {
        displayStatus = qualifiedMonths.has(uploadMonth)
          ? 'pending_settlement'
          : 'disqualified';
      }
    }

  return {
      ...item,
      displayIndex: index + 1,
      usageMonth,
      uploadMonth,
      amount: Number(planPeriodAmounts.get(Number(item.periodNo)) ?? item.amount ?? 0),
      displayStatus,
    };
  });
};

const getLifecyclePeriodStatusMeta = (status: string) => {
  switch (status) {
    case 'settled':
      return { label: '已结算', color: 'success' as const };
    case 'disqualified':
      return { label: '停机', color: 'error' as const };
    case 'pending_settlement':
      return { label: '待结算', color: 'blue' as const };
    default:
      return { label: '待上传', color: 'default' as const };
  }
};

const formatLifecycleScheduleMeta = (usageMonth?: string, settlementMonth?: string, uploadMonth?: string) => {
  if (!usageMonth || !settlementMonth) {
    return {
      usageMonth: usageMonth || '--',
      uploadMonth: uploadMonth || '--',
      settlementMonth: settlementMonth || '--',
      offsetLabel: 'T+0',
    };
  }

  const offset = dayjs(`${settlementMonth}-01`).diff(dayjs(`${usageMonth}-01`), 'month');

  return {
    usageMonth,
    uploadMonth: uploadMonth || dayjs(`${usageMonth}-01`).add(1, 'month').format('YYYY-MM'),
    settlementMonth,
    offsetLabel: `T+${Math.max(offset, 0)}`,
  };
};

const SECOND_CHARGE_STATUS_META: Record<string, { label: string; color: string }> = {
  pending: { label: '待审批', color: 'processing' },
  returned: { label: '退回修改', color: 'warning' },
  approved: { label: '已通过', color: 'success' },
};

const getLedgerProcessStatus = (item: any) => {
  const lifecycleStatus = item?.lifecycleStatus;
  const displayStatus = item?.displayStatus;
  const cardStatus = item?.status;

  if (cardStatus === 'stopped' || lifecycleStatus === 'skipped' || displayStatus === 'disqualified') return 'stopped';
  if (lifecycleStatus === 'partial' || displayStatus === 'partial') return 'partial';
  if (lifecycleStatus === 'settled' || displayStatus === 'settled') return 'settled';
  if (lifecycleStatus === 'pending' || displayStatus === 'pending_upload' || displayStatus === 'pending_settlement') {
    return 'pending';
  }
  return cardStatus;
};

const getLedgerCardStatus = (item: any) => {
  const processStatus = getLedgerProcessStatus(item);
  if (processStatus === 'stopped') return 'stopped';
  return item?.displayStatus || (item?.lifecycleStatus === 'skipped' ? 'disqualified' : item?.lifecycleStatus) || item?.status;
};

const getLedgerStatusTagMeta = (item: any) => {
  switch (getLedgerProcessStatus(item)) {
    case 'active':
      return { label: '在网', color: 'green' };
    case 'pending_stop':
      return { label: '待停机', color: 'orange' };
    case 'stopped':
      return { label: '已停机', color: 'red' };
    case 'partial':
      return { label: '部分完成', color: 'purple' };
    case 'settled':
      return { label: '已完成', color: 'gold' };
    case 'pending':
      return { label: '进行中', color: 'blue' };
    default:
      return { label: '-', color: 'default' };
  }
};

const Ledger: React.FC = () => {
  const screens = Grid.useBreakpoint();
  const isMobile = !screens.md;
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const access = useAccess();

  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [currentRow, setCurrentRow] = useState<any>();
  const [showDetail, setShowDetail] = useState<boolean>(false);
  const [searchText, setSearchText] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [advancedFilterVisible, setAdvancedFilterVisible] = useState(false);
  const [dateRange, setDateRange] = useState<[any, any] | null>(null);
  const [deptFilter, setDeptFilter] = useState<string>('all');
  const [lifecycleVisible, setLifecycleVisible] = useState(false);
  const [lifecycleCard, setLifecycleCard] = useState<any>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailCardData, setDetailCardData] = useState<any>(null);
  const [lifecycleLoading, setLifecycleLoading] = useState(false);
  const [lifecycleData, setLifecycleData] = useState<any>(null);
  const [secondChargeVisible, setSecondChargeVisible] = useState(false);
  const [secondChargeSubmitting, setSecondChargeSubmitting] = useState(false);
  const [secondChargeCard, setSecondChargeCard] = useState<any>(null);
  const [secondChargeAction, setSecondChargeAction] = useState<'create' | 'resubmit' | 'view'>('create');
  const [secondChargeForm] = Form.useForm();

  const { data: cardsData, loading: cardsLoading, refresh } = useRequest(async () => {
    const res = await fetch('/api/cards');
    const json = await res.json();
    if (!res.ok || json?.success === false) {
      throw new Error(json?.message || json?.errorMessage || '台账数据加载失败');
    }
    return json;
  }, {
    onError: (error: any) => {
      message.error(error?.message || '台账数据加载失败');
    },
  });

  const { data: secondChargeConfigData } = useRequest(async () => {
    return fetchSecondChargeConfig();
  });

  const { data: salespeopleData } = useRequest(async () => {
    const res = await fetch('/api/salespeople');
    const json = await res.json();
    if (!res.ok || json?.success === false) {
      throw new Error(json?.message || json?.errorMessage || '业务员列表加载失败');
    }
    return json;
  }, {
    onError: (error: any) => {
      message.error(error?.message || '业务员列表加载失败');
    },
  });

  const secondChargeConfig = secondChargeConfigData || getDefaultSecondChargeConfig();
  const salespersonOptions = Array.isArray(salespeopleData?.data)
    ? salespeopleData.data
        .filter((item: any) => item.isActive !== false)
        .map((item: any) => ({ label: item.name, value: item.name }))
    : [];

  const fetchCardLifecycle = async (cardId: string | number) => {
    const res = await fetch(`/api/cards/${cardId}`);
    const json = await res.json();
    if (!json.success) {
      throw new Error(json.errorMessage || '获取卡片详情失败');
    }
    return json.data;
  };

  const mapLifecycleToSettlementCard = (payload: any) => {
    if (!payload) return null;
    const card = payload.card || {};
    const summary = payload.summary || {};
    const periods = Array.isArray(payload.periods) ? payload.periods : [];
    return {
      id: card.id,
      cardNo: card.cardNo,
      userName: card.userName,
      customerPhone: card.customerPhone,
      salespersonName: card.salespersonName,
      groupNames: card.groupNames,
      isNewCustomer: card.isNewCustomer,
      secondChargeStatus: card.secondChargeStatus,
      secondChargeSalespersonName: card.secondChargeSalespersonName,
      secondChargeSubmitNote: card.secondChargeSubmitNote,
      secondChargeReviewNote: card.secondChargeReviewNote,
      secondChargeApprovedMonth: card.secondChargeApprovedMonth,
      recorderName: card.recorderName || card.agentLv3Name,
      belongL2: card.belongL2 || card.agentLv2Name,
      status:
        card.status === 'stopped'
          ? 'stopped'
          : summary.overallStatus === 'skipped'
            ? 'disqualified'
          : summary.overallStatus === 'settled'
            ? 'settled'
            : summary.overallStatus === 'partial'
              ? 'partial'
              : periods.some((item: any) => item.displayStatus === 'pending_upload')
                ? 'pending_upload'
                : periods.some((item: any) => item.displayStatus === 'pending_settlement')
                  ? 'pending_settlement'
                  : 'pending_upload',
      totalAmount: summary.totalAmount || 0,
      returnedAmount: summary.settledAmount || 0,
      remainingPayableAmount: summary.remainingAmount || 0,
      nextPendingAmount:
        periods.find((item: any) => item.displayStatus === 'pending_settlement' || item.displayStatus === 'pending_upload')?.amount || 0,
      totalPeriods: summary.totalPeriods || 0,
      returnedPeriods: summary.settledPeriods || 0,
      hasBroadband: card.hasBroadband,
      settlementCycles: periods.map((item: any) => ({
        period: item.periodNo,
        amount: item.amount,
        status: item.status === 'skipped'
          ? (item.displayStatus === 'disqualified' ? 'stopped' : 'pending')
          : item.status,
        date: item.settlementMonth,
        displayStatus: item.displayStatus,
        usageMonth: item.usageMonth,
        uploadMonth: item.uploadMonth,
      })),
    };
  };

  const handleRemove = async (id: string) => {
    try {
      const res = await fetch(`/api/cards/${id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        message.success('记录已从系统移除并存证审计');
        refresh();
      } else {
        message.error('删除失败');
      }
    } catch (e) {
      message.error('网络错误');
    }
  };

  const openSecondChargeModal = (record: any, forcedMode?: 'create' | 'resubmit' | 'view') => {
    const action = forcedMode || (record.secondChargeStatus === 'returned'
      ? 'resubmit'
      : record.secondChargeStatus === 'pending' || record.secondChargeStatus === 'approved'
        ? 'view'
        : 'create');
    if (action !== 'view' && !secondChargeConfig?.enabled) {
      message.warning('二充功能未开启');
      return;
    }
    setSecondChargeAction(action);
    setSecondChargeCard(record);
    secondChargeForm.setFieldsValue({
      salespersonName: record.secondChargeSalespersonName || record.salespersonName || undefined,
      submitNote: record.secondChargeSubmitNote || '',
    });
    setSecondChargeVisible(true);
  };

  const handleSubmitSecondCharge = async () => {
    try {
      if (secondChargeAction === 'view') {
        setSecondChargeVisible(false);
        setSecondChargeCard(null);
        secondChargeForm.resetFields();
        return;
      }
      const values = await secondChargeForm.validateFields();
      if (!secondChargeCard) return;
      setSecondChargeSubmitting(true);
      if (secondChargeAction === 'resubmit') {
        await updateSecondChargeRequest(Number(secondChargeCard.secondChargeId), {
          action: 'resubmit',
          salespersonName: values.salespersonName,
          submitNote: values.submitNote,
        });
      } else {
        await createSecondChargeRequest({
          cardId: secondChargeCard.id,
          salespersonName: values.salespersonName,
          submitNote: values.submitNote,
        });
      }
      message.success(secondChargeAction === 'resubmit' ? '二充申请已重新提交' : '二充申请已提交');
      setSecondChargeVisible(false);
      setSecondChargeCard(null);
      secondChargeForm.resetFields();
      refresh();
    } catch (error: any) {
      if (error?.errorFields) return;
      message.error(error?.message || '提交失败');
    } finally {
      setSecondChargeSubmitting(false);
    }
  };

  const handleBatchExport = () => {
    const dataToExport = filteredData || [];
    
    if (!dataToExport || dataToExport.length === 0) {
      message.warning('当前没有可导出的数据');
      return;
    }

    message.loading({ content: '正在生成导出文件...', key: 'export' });

    setTimeout(() => {
      const headers = ['卡号', '姓名', '身份证号', '客户联系电话', '业务员', '分组', '是否新客', '宽带办理', '状态', '办理日期', '一级归属', '二级归属', '实际办卡人'];
      const csvRows = dataToExport.map((item: any) => [
        item.cardNo,
        item.userName,
        item.idCard,
        item.customerPhone || '',
        item.salespersonName || '',
        item.groupNames || '',
        item.isNewCustomer ? '是' : '否',
        item.hasBroadband ? '是' : '否',
        getLedgerStatusTagMeta(item).label,
        item.openDate,
        item.belongL1,
        item.belongL2,
        item.recorderName
      ].join(','));

      const csvContent = `\uFEFF${[headers.join(','), ...csvRows].join('\n')}`;
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `卡片台账_${new Date().toISOString().slice(0, 10)}_${Date.now()}.csv`;
      link.click();

      message.success({ 
        content: `成功导出 ${dataToExport.length} 条记录`, 
        key: 'export' 
      });
    }, 800);
  };

  // 统计各状态数量
  const statusCounts = React.useMemo(() => {
    const data = cardsData?.data || [];
    return {
      all: data.length,
      active: data.filter((item: any) => getLedgerProcessStatus(item) === 'active').length,
      pending: data.filter((item: any) => getLedgerProcessStatus(item) === 'pending').length,
      partial: data.filter((item: any) => getLedgerProcessStatus(item) === 'partial').length,
      stopped: data.filter((item: any) => getLedgerProcessStatus(item) === 'stopped').length,
      settled: data.filter((item: any) => getLedgerProcessStatus(item) === 'settled').length,
    };
  }, [cardsData]);

  // 快速搜索和状态过滤
  const filteredData = React.useMemo(() => {
    let data = cardsData?.data || [];
    
    // 搜索过滤
    if (searchText) {
      data = data.filter((item: any) => 
        item.cardNo?.includes(searchText) ||
        item.userName?.includes(searchText) ||
        item.idCard?.includes(searchText)
      );
    }
    
    // 状态过滤
    if (statusFilter !== 'all') {
      data = data.filter((item: any) => getLedgerProcessStatus(item) === statusFilter);
    }
    
    // 日期范围过滤
    if (dateRange && dateRange[0] && dateRange[1]) {
      data = data.filter((item: any) => {
        const openDate = dayjs(item.openDate);
        return (openDate.isAfter(dateRange[0], 'day') || openDate.isSame(dateRange[0], 'day'))
          && (openDate.isBefore(dateRange[1], 'day') || openDate.isSame(dateRange[1], 'day'));
      });
    }
    
    // 部门过滤
    if (deptFilter !== 'all') {
      data = data.filter((item: any) => item.belongL1 === deptFilter || item.belongL2 === deptFilter);
    }
    
    return data;
  }, [cardsData, searchText, statusFilter, dateRange, deptFilter]);

  const lifecycleDisplayPeriods = React.useMemo(
    () => buildLifecycleDisplayPeriods(lifecycleData, lifecycleCard),
    [lifecycleData, lifecycleCard],
  );

  const lifecycleDisplayTotalPeriods = React.useMemo(
    () => lifecycleDisplayPeriods.length,
    [lifecycleDisplayPeriods],
  );

  const detailCard = React.useMemo(
    () => ({ ...(currentRow || {}), ...(detailCardData || {}) }),
    [currentRow, detailCardData],
  );

  const lifecycleFinishedPeriods = lifecycleDisplayPeriods.filter((item: any) => ['settled', 'disqualified'].includes(item.displayStatus)).length;
  const lifecycleInvalidPeriods = lifecycleDisplayPeriods.filter((item: any) => item.displayStatus === 'disqualified').length;
  const lifecycleValidPeriods = Math.max(
    lifecycleDisplayTotalPeriods - lifecycleInvalidPeriods,
    0,
  );
  const lifecycleSettledPeriods = lifecycleDisplayPeriods.filter((item: any) => item.displayStatus === 'settled').length;
  const lifecycleRemainingPeriods = Math.max(
    lifecycleDisplayTotalPeriods - lifecycleFinishedPeriods,
    0,
  );
  const lifecycleValidCompletionPercent = lifecycleValidPeriods > 0
    ? Math.round((lifecycleSettledPeriods / lifecycleValidPeriods) * 100)
    : 0;

  return (
    <PageContainer>
      <Row gutter={[16, 16]}>
        <Col span={24}>
          {/* 第一行：搜索框 + 操作按钮（右对齐） */}
          <div style={{ marginBottom: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
            <Input.Search
              placeholder="搜索卡号/姓名/身份证"
              allowClear
              size={isMobile ? 'large' : 'middle'}
              style={{ width: isMobile ? '100%' : 300 }}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onSearch={(value) => setSearchText(value)}
            />
            
            {isMobile ? (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                  {access.canCardEntry && (
                    <Button type="primary" icon={<PlusOutlined />} size="large" onClick={() => history.push('/ledger/entry')}>
                      新增录入
                    </Button>
                  )}
                  <Button icon={<FilterOutlined />} size="large" onClick={() => setAdvancedFilterVisible(true)}>
                    高级筛选
                  </Button>
                  {access.canDataExport && (
                    <Button icon={<BarsOutlined />} size="large" onClick={handleBatchExport}>
                      批量导出
                    </Button>
                  )}
                </div>
                <Radio.Group
                  value={viewMode}
                  onChange={(e) => setViewMode(e.target.value)}
                  buttonStyle="solid"
                  size="large"
                  style={{ width: '100%', display: 'flex' }}
                >
                  <Radio.Button value="table" style={{ flex: 1, textAlign: 'center' }}>
                    <BarsOutlined />
                  </Radio.Button>
                  <Radio.Button value="card" style={{ flex: 1, textAlign: 'center' }}>
                    <AppstoreOutlined />
                  </Radio.Button>
                </Radio.Group>
              </>
            ) : (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: 12,
                  justifyContent: 'flex-end',
                  alignItems: 'center',
                }}
              >
                {access.canCardEntry && (
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => history.push('/ledger/entry')}>
                    新增录入
                  </Button>
                )}
                <Button icon={<FilterOutlined />} onClick={() => setAdvancedFilterVisible(true)}>
                  高级筛选
                </Button>
                {access.canDataExport && (
                  <Button icon={<BarsOutlined />} onClick={handleBatchExport}>
                    批量导出
                  </Button>
                )}
                <Radio.Group value={viewMode} onChange={(e) => setViewMode(e.target.value)} buttonStyle="solid">
                  <Radio.Button value="table">
                    <BarsOutlined /> 表格
                  </Radio.Button>
                  <Radio.Button value="card">
                    <AppstoreOutlined /> 卡片
                  </Radio.Button>
                </Radio.Group>
              </div>
            )}
          </div>

          {/* 第二行：状态筛选 */}
          <div style={{ marginBottom: 16 }}>
            <div style={isMobile ? { overflowX: 'auto', paddingBottom: 4 } : undefined}>
              <Radio.Group
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                buttonStyle="solid"
                size={isMobile ? 'large' : 'middle'}
                style={isMobile ? { whiteSpace: 'nowrap', display: 'inline-flex' } : undefined}
              >
                <Radio.Button value="all">全部 ({statusCounts.all})</Radio.Button>
                <Radio.Button value="active">在网 ({statusCounts.active})</Radio.Button>
                <Radio.Button value="pending">进行中 ({statusCounts.pending})</Radio.Button>
                <Radio.Button value="partial">部分完成 ({statusCounts.partial})</Radio.Button>
                <Radio.Button value="stopped">已停机 ({statusCounts.stopped})</Radio.Button>
                <Radio.Button value="settled">已完成 ({statusCounts.settled})</Radio.Button>
              </Radio.Group>
            </div>
            {(searchText || statusFilter !== 'all') && (
              <div style={{ marginTop: 8 }}>
                <Tag color="blue">
                  筛选结果：{filteredData?.length || 0} 条
                </Tag>
              </div>
            )}
          </div>

          {viewMode === 'table' ? (
            <ProTable
              headerTitle="卡片台账列表"
              rowKey="id"
              dataSource={filteredData}
              loading={cardsLoading}
              search={false}
              columns={[
                { title: '卡号', dataIndex: 'cardNo', copyable: true },
                { title: '姓名', dataIndex: 'userName' },
                { 
                  title: '身份证', 
                  dataIndex: 'idCard',
                  render: (val: any) => {
                    if (!val) return '-';
                    return val;
                  }
                },
                { title: '客户联系电话', dataIndex: 'customerPhone', search: false, width: 140, render: (val: any) => val || '-' },
                { title: '业务员', dataIndex: 'salespersonName', search: false, width: 120, render: (val: any) => val || '-' },
                {
                  title: '是否新客',
                  dataIndex: 'isNewCustomer',
                  search: false,
                  width: 100,
                  render: (val: any) => <Tag color={val ? 'blue' : 'default'}>{val ? '是' : '否'}</Tag>,
                },
                {
                  title: '二充状态',
                  dataIndex: 'secondChargeStatus',
                  search: false,
                  width: 110,
                  render: (val: any) => {
                    const meta = SECOND_CHARGE_STATUS_META[String(val || '')];
                    if (!meta) return <Tag>未申请</Tag>;
                    return <Tag color={meta.color}>{meta.label}</Tag>;
                  },
                },
                { title: '分组', dataIndex: 'groupNames', search: false, width: 180, render: (val: any) => val || '-' },
                { 
                  title: '宽带办理', 
                  dataIndex: 'hasBroadband', 
                  valueEnum: {
                    true: { text: '是', status: 'Success' },
                    false: { text: '否', status: 'Default' },
                  }
                },
                {
                  title: '状态',
                  dataIndex: 'status',
                  render: (_: any, record: any) => {
                    const meta = getLedgerStatusTagMeta(record);
                    return <Tag color={meta.color}>{meta.label}</Tag>;
                  },
                },
                {
                  title: '办理日期',
                  dataIndex: 'openDate',
                  valueType: 'date',
                  search: false,
                },
                {
                  title: '归属',
                  dataIndex: 'belonging',
                  render: (_, record: any) =>
                    `${record.belongL1} / ${record.belongL2}`,
                  search: false,
                },
                {
                  title: '实际办卡人',
                  dataIndex: 'recorderName',
                  render: (dom: any) => <UserHierarchyPopover userName={dom as string}>{dom}</UserHierarchyPopover>,
                  search: false,
                },
                {
                  title: '操作',
                  valueType: 'option',
                  fixed: 'right',
                  width: 240,
                  render: (_: any, record: any) => {
                    const actions = [
                      <a key="view" onClick={() => {
                          setCurrentRow(record);
                          setDetailCardData(null);
                          setShowDetail(true);
                          setDetailLoading(true);
                          fetchCardLifecycle(record.id)
                            .then((data) => setDetailCardData(mapLifecycleToSettlementCard(data)))
                            .catch(() => message.error('加载卡片详情失败'))
                            .finally(() => setDetailLoading(false));
                      }}>详情</a>,
                      <a key="lifecycle" onClick={() => {
                          setLifecycleCard(record);
                          setLifecycleData(null);
                          setLifecycleVisible(true);
                          setLifecycleLoading(true);
                          fetchCardLifecycle(record.id)
                            .then((data) => setLifecycleData(data))
                            .catch(() => message.error('加载生命周期失败'))
                            .finally(() => setLifecycleLoading(false));
                      }}>
                        <LineChartOutlined /> 生命周期
                      </a>
                    ];

                    if (record.secondChargeStatus && access.canSecondChargeSubmit) {
                      const canResubmit = record.secondChargeStatus === 'returned';
                      actions.push(
                        canResubmit ? (
                          <a key="second-charge-resubmit" onClick={() => openSecondChargeModal(record)}>重新提交</a>
                        ) : (
                          <a key="second-charge-view" onClick={() => openSecondChargeModal(record, 'view')}>查看二充</a>
                        ),
                      );
                    } else if (access.canSecondChargeSubmit) {
                      actions.push(
                        <a key="second-charge-create" onClick={() => openSecondChargeModal(record)}>申请二充</a>,
                      );
                    }

                    // 删除逻辑：受控于 canCardDelete，且仅限已完成 (settled) 或 已停机 (stopped)
                    const canDelete = access.canCardDelete && ['settled', 'stopped'].includes(getLedgerProcessStatus(record));
                    
                    if (canDelete) {
                      actions.push(
                        <Popconfirm 
                          key="delete" 
                          title="确认彻底删除此记录吗？" 
                          onConfirm={() => handleRemove(record.id)}
                          okText="确认"
                          cancelText="取消"
                        >
                          <a style={{ color: '#ff4d4f' }}>删除</a>
                        </Popconfirm>
                      );
                    } else if (access.canCardDelete) {
                      actions.push(
                        <Tooltip key="delete-disabled" title="仅可删除已完成或已停机的卡片">
                          <a style={{ color: '#d9d9d9', cursor: 'not-allowed' }}>删除</a>
                        </Tooltip>
                      );
                    }

                    return actions;
                  },
                },
              ]}
              scroll={{ x: 'max-content' }}
              pagination={{ pageSize: 10, showSizeChanger: true }}
            />
          ) : (
            <List
              grid={{ gutter: 16, column: 1 }}
              loading={cardsLoading}
              pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: ['10', '20', '50'] }}
              renderItem={(item: any) => (
                <List.Item>
                  <SettlementCard
                    {...item}
                    status={getLedgerCardStatus(item)}
                  />
                </List.Item>
              )}
              dataSource={filteredData || []}
            />
          )}

          <Modal
            title={secondChargeAction === 'resubmit' ? '重新提交二充申请' : secondChargeAction === 'view' ? '二充详情' : '申请二充'}
            open={secondChargeVisible}
            onCancel={() => {
              setSecondChargeVisible(false);
              setSecondChargeCard(null);
              secondChargeForm.resetFields();
            }}
            onOk={handleSubmitSecondCharge}
            confirmLoading={secondChargeSubmitting}
            okText={secondChargeAction === 'resubmit' ? '重新提交' : secondChargeAction === 'view' ? '关闭' : '提交申请'}
            cancelText="取消"
            destroyOnClose
            footer={secondChargeAction === 'view' ? [
              <Button key="close" onClick={() => {
                setSecondChargeVisible(false);
                setSecondChargeCard(null);
                secondChargeForm.resetFields();
              }}>关闭</Button>,
            ] : undefined}
          >
            <Alert
              type="info"
              showIcon
              style={{ marginBottom: 16 }}
              message="审批通过后直接计入当月二充支出，不再进入二次核销。"
            />
            {secondChargeAction === 'view' && (
              <Alert
                type="success"
                showIcon
                style={{ marginBottom: 16 }}
                message={`当前状态：${SECOND_CHARGE_STATUS_META[secondChargeCard?.secondChargeStatus || 'pending']?.label || '待审批'}`}
                description={secondChargeCard?.secondChargeReviewNote ? `审批备注：${secondChargeCard.secondChargeReviewNote}` : undefined}
              />
            )}
            <Form layout="vertical" form={secondChargeForm}>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item label="卡号">
                    <Input value={secondChargeCard?.cardNo} disabled />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="用户">
                    <Input value={secondChargeCard?.userName} disabled />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item label="办理日期">
                    <Input value={secondChargeCard?.openDate || secondChargeCard?.activatedAt || '-'} disabled />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item
                    name="salespersonName"
                    label="业务员"
                    rules={[{ required: true, message: '请选择或填写业务员' }]}
                  >
                    <AutoComplete
                      allowClear
                      options={salespersonOptions}
                      placeholder="请选择或填写业务员"
                      disabled={secondChargeAction === 'view'}
                      filterOption={(inputValue, option) =>
                        String(option?.value || '').toLowerCase().includes(inputValue.toLowerCase())
                      }
                    />
                  </Form.Item>
                </Col>
              </Row>
              <Row gutter={12}>
                <Col span={12}>
                  <Form.Item label="代理金额">
                    <Input value={`¥ ${Number(secondChargeConfig?.agentAmount || 0).toFixed(2)}`} disabled />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="业务员金额">
                    <Input value={`¥ ${Number(secondChargeConfig?.salespersonAmount || 0).toFixed(2)}`} disabled />
                  </Form.Item>
                </Col>
              </Row>
              <Form.Item name="submitNote" label="申请备注">
                <Input.TextArea rows={4} placeholder="可填写申请说明" maxLength={500} disabled={secondChargeAction === 'view'} />
              </Form.Item>
              {secondChargeCard?.secondChargeReviewNote && secondChargeAction === 'resubmit' && (
                <Alert
                  type="warning"
                  showIcon
                  message={`管理员退回原因：${secondChargeCard.secondChargeReviewNote}`}
                />
              )}
            </Form>
          </Modal>

          {/* 详情抽屉 */}
          <Drawer
            width={600}
            open={showDetail}
            onClose={() => {
              setCurrentRow(undefined);
              setDetailCardData(null);
              setShowDetail(false);
            }}
            closable={false}
            destroyOnClose
          >
            {currentRow?.cardNo && (
              <div style={{ opacity: detailLoading ? 0.7 : 1 }}>
                <SettlementCard {...detailCard} />
                <Card size="small" style={{ marginTop: 12, borderRadius: 20 }} bodyStyle={{ padding: 16 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 12 }}>
                    <div>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>客户联系电话</div>
                      <div style={{ fontWeight: 600 }}>{detailCard?.customerPhone || '-'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>业务员</div>
                      <div style={{ fontWeight: 600 }}>{detailCard?.salespersonName || '-'}</div>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>所属分组</div>
                      <div style={{ fontWeight: 600 }}>{detailCard?.groupNames || '-'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>是否新客</div>
                      <div style={{ fontWeight: 600 }}>{detailCard?.isNewCustomer ? '是' : '否'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>二充状态</div>
                      <div style={{ fontWeight: 600 }}>
                        {{
                          pending: '待审批',
                          returned: '退回修改',
                          approved: '已通过',
                        }[detailCard?.secondChargeStatus as string] || '未申请'}
                      </div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>二充业务员</div>
                      <div style={{ fontWeight: 600 }}>{detailCard?.secondChargeSalespersonName || '-'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>二充申请备注</div>
                      <div style={{ fontWeight: 600 }}>{detailCard?.secondChargeSubmitNote || '-'}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>审批月份</div>
                      <div style={{ fontWeight: 600 }}>{detailCard?.secondChargeApprovedMonth || '-'}</div>
                    </div>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>审批备注</div>
                      <div style={{ fontWeight: 600 }}>{detailCard?.secondChargeReviewNote || '-'}</div>
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </Drawer>

          {/* 高级筛选抽屉 */}
          <Drawer
            title={<Space><FilterOutlined /> 高级筛选</Space>}
            width={400}
            open={advancedFilterVisible}
            onClose={() => setAdvancedFilterVisible(false)}
            extra={
              <Button 
                type="link" 
                onClick={() => {
                  setDateRange(null);
                  setDeptFilter('all');
                  setStatusFilter('all');
                  setSearchText('');
                }}
              >
                重置
              </Button>
            }
          >
            <Space direction="vertical" style={{ width: '100%' }} size="large">
              <div>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>办理日期范围</div>
                <DatePicker.RangePicker 
                  style={{ width: '100%' }}
                  value={dateRange}
                  onChange={(dates) => setDateRange(dates as [any, any])}
                  placeholder={['开始日期', '结束日期']}
                />
              </div>
              
              <div>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>归属部门</div>
                <Select
                  style={{ width: '100%' }}
                  value={deptFilter}
                  onChange={setDeptFilter}
                  options={[
                    { label: '全部部门', value: 'all' },
                    ...(Array.from(new Set((cardsData?.data || []).map((item: any) => item.belongL1))).map((dept: any) => ({
                      label: dept,
                      value: dept
                    })))
                  ]}
                />
              </div>
              
              <div>
                <div style={{ marginBottom: 8, fontWeight: 500 }}>卡片状态</div>
                <Radio.Group 
                  value={statusFilter} 
                  onChange={(e) => setStatusFilter(e.target.value)}
                  style={{ width: '100%' }}
                >
                  <Space direction="vertical" style={{ width: '100%' }}>
                    <Radio value="all">全部状态</Radio>
                    <Radio value="active">在网</Radio>
                    <Radio value="pending">进行中</Radio>
                    <Radio value="partial">部分完成</Radio>
                    <Radio value="stopped">已停机</Radio>
                    <Radio value="settled">已完成</Radio>
                  </Space>
                </Radio.Group>
              </div>
              
              <Button 
                type="primary" 
                block 
                onClick={() => setAdvancedFilterVisible(false)}
              >
                应用筛选
              </Button>
            </Space>
          </Drawer>

          {/* 卡片生命周期可视化抽屉 */}
          <Drawer
            title={<Space><LineChartOutlined /> 卡片生命周期</Space>}
            width={640}
            open={lifecycleVisible}
            onClose={() => {
              setLifecycleVisible(false);
              setLifecycleData(null);
            }}
            destroyOnClose
          >
            {lifecycleCard && (
              <div>
                <Card
                  size="small"
                  style={{ marginBottom: 12, background: '#f7f8fa', borderRadius: 20 }}
                  bodyStyle={{ padding: 18 }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                      gap: 12,
                    }}
                  >
                    {[
                      { label: '卡号', value: lifecycleCard.cardNo },
                      { label: '用户', value: lifecycleCard.userName },
                      { label: '办理日期', value: lifecycleCard.openDate },
                      { label: '结算方案', value: lifecycleData?.plan?.name || '--' },
                    ].map((item) => (
                      <div
                        key={item.label}
                        style={{
                          padding: '12px 14px',
                          background: '#fff',
                          borderRadius: 14,
                          border: '1px solid #f0f0f0',
                          minHeight: 72,
                        }}
                      >
                        <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 6 }}>{item.label}</div>
                        <div style={{ fontSize: 16, lineHeight: 1.45, fontWeight: 600, color: '#1f1f1f', wordBreak: 'break-all' }}>
                          {item.value}
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card title="结算进度" size="small" style={{ marginBottom: 12, borderRadius: 20 }} bodyStyle={{ padding: 18 }}>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                      <span>有效期次完成度</span>
                      <strong>
                        {lifecycleSettledPeriods} / {lifecycleValidPeriods}
                      </strong>
                    </div>
                    <Progress 
                      percent={lifecycleValidCompletionPercent}
                      status={lifecycleData?.summary?.overallStatus === 'settled' ? 'success' : lifecycleData?.summary?.overallStatus === 'partial' ? 'normal' : 'active'}
                      strokeColor={{
                        '0%': '#108ee9',
                        '100%': '#87d068',
                      }}
                    />
                  </div>
                  
                  <Row gutter={16}>
                    <Col span={12}>
                      <Statistic 
                        title="总期数" 
                        value={lifecycleDisplayTotalPeriods}
                        suffix="期"
                      />
                    </Col>
                    <Col span={12}>
                      <Statistic 
                        title="有效期数" 
                        value={lifecycleValidPeriods}
                        suffix="期"
                        valueStyle={{ color: '#1677ff' }}
                      />
                    </Col>
                    <Col span={12} style={{ marginTop: 16 }}>
                      <Statistic 
                        title="无效期数" 
                        value={lifecycleInvalidPeriods}
                        suffix="期"
                        valueStyle={{ color: '#ff4d4f' }}
                      />
                    </Col>
                    <Col span={12} style={{ marginTop: 16 }}>
                      <Statistic 
                        title="待处理期数" 
                        value={lifecycleRemainingPeriods} 
                        suffix="期"
                      />
                    </Col>
                    <Col span={12} style={{ marginTop: 16 }}>
                      <Statistic 
                        title="已发放佣金" 
                        value={lifecycleData?.summary?.settledAmount || 0} 
                        prefix="¥"
                        valueStyle={{ color: '#52c41a' }}
                      />
                    </Col>
                    <Col span={12} style={{ marginTop: 16 }}>
                      <Statistic 
                        title="已结算有效期" 
                        value={lifecycleSettledPeriods}
                        suffix="期"
                        valueStyle={{ color: '#52c41a' }}
                      />
                    </Col>
                </Row>
              </Card>

                <Card title="返还期次记录" size="small" loading={lifecycleLoading} style={{ borderRadius: 20 }} bodyStyle={{ padding: 18 }}>
                  <Timeline
                    items={[
                      {
                        color: 'green',
                        children: (
                          <div>
                            <div><strong>办卡成功</strong></div>
                            <div style={{ fontSize: 12, color: '#999' }}>{lifecycleCard.openDate}</div>
                          </div>
                        ),
                      },
                      {
                        color: lifecycleData?.summary?.overallStatus === 'settled' ? 'green' : 'blue',
                        children: (
                          <div style={{ width: '100%' }}>
                            <div style={{ marginBottom: 10 }}>
                              <strong>进行中</strong>
                            </div>
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                                gap: 10,
                              }}
                            >
                              {lifecycleDisplayPeriods.map((period: any) => {
                                const statusMeta = getLifecyclePeriodStatusMeta(period.displayStatus);
                                const scheduleMeta = formatLifecycleScheduleMeta(period.usageMonth, period.settlementMonth, period.uploadMonth);
                                return (
                                  <Card
                                    key={`period-${period.periodNo}`}
                                    size="small"
                                    bodyStyle={{ padding: 12 }}
                                    style={{ borderRadius: 16, background: '#fafafa', boxShadow: 'none' }}
                                  >
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                                      <strong>第 {period.displayIndex} 期</strong>
                                      <Tag color={statusMeta.color} style={{ margin: 0 }}>
                                        {statusMeta.label}
                                      </Tag>
                                    </div>
                                    <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
                                      使用月份 {scheduleMeta.usageMonth} · {scheduleMeta.offsetLabel}
                                    </div>
                                    <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 2 }}>
                                      回传月份 {scheduleMeta.uploadMonth}
                                    </div>
                                    <div style={{ fontSize: 12, color: '#8c8c8c', marginBottom: 4 }}>
                                      结算账期
                                    </div>
                                    <div style={{ fontSize: 16, color: '#1677ff', fontWeight: 700, marginBottom: 8 }}>
                                      {scheduleMeta.settlementMonth}
                                    </div>
                                    <div style={{ fontSize: 13, color: '#1f1f1f', fontWeight: 600 }}>
                                      ¥{Number(period.amount || 0).toFixed(2)}
                                    </div>
                                  </Card>
                                );
                              })}
                            </div>
                          </div>
                        ),
                      },
                      {
                        color: lifecycleData?.summary?.overallStatus === 'settled' ? 'green' : 'gray',
                        children: (
                          <div>
                            <div><strong>第 {lifecycleDisplayTotalPeriods + 1} 期 · 已完成</strong></div>
                            <div style={{ fontSize: 12, color: '#999' }}>
                              {lifecycleData?.summary?.overallStatus === 'settled'
                                ? '所有期数已结算'
                                : `第 ${lifecycleDisplayTotalPeriods} 期全部走完后进入完成状态`}
                            </div>
                          </div>
                        ),
                      },
                    ]}
                  />
                </Card>
              </div>
            )}
          </Drawer>
        </Col>
      </Row>
    </PageContainer>
  );
};

export default Ledger;
