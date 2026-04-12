import {
  DollarOutlined,
  CalendarOutlined,
  ArrowUpOutlined,
  TeamOutlined,
  PieChartOutlined,
  ExportOutlined,
  FileTextOutlined,
  BlockOutlined,
  CheckCircleOutlined,
  FilterOutlined,
  CheckOutlined,
  ExclamationCircleOutlined,
  FileExcelOutlined,
  HistoryOutlined,
} from '@ant-design/icons';
import {
  PageContainer,
  ProCard,
  ProTable,
  StatisticCard,
} from '@ant-design/pro-components';
import { useAccess, useModel } from '@umijs/max';
import { useRequest } from 'ahooks';
import {
  Badge,
  Button,
  Space,
  Tabs,
  Tag,
  Typography,
  Modal,
  Empty,
  Alert,
  Col,
  Divider,
  Row,
  Statistic,
  message,
  Card,
  Popconfirm,
  Drawer,
  Tooltip,
  Input,
} from 'antd';
import dayjs from 'dayjs';
import React, { useEffect, useMemo, useState } from 'react';
import {
  fetchSecondChargeMonthlySummary,
  listSecondChargeRequests,
  updateSecondChargeRequest,
} from '@/services/second-charge';

const { Text, Title } = Typography;

const openSecondChargeReturnModal = (onSubmit: (reason: string) => Promise<void>) => {
  let reviewNote = '';
  Modal.confirm({
    title: '填写退回原因',
    icon: null,
    content: (
      <div style={{ marginTop: 16 }}>
        <Input.TextArea
          rows={4}
          maxLength={200}
          placeholder="请填写退回原因"
          onChange={(event) => {
            reviewNote = event.target.value;
          }}
        />
      </div>
    ),
    okText: '确认退回',
    cancelText: '取消',
    onOk: async () => {
      const reason = reviewNote.trim();
      if (!reason) {
        message.warning('请填写退回原因');
        throw new Error('RETURN_REASON_REQUIRED');
      }
      await onSubmit(reason);
    },
  });
};

const ROLE_LABEL_MAP: Record<string, string> = {
  level1: '一级负责人',
  level2: '二级代理',
  level3: '三级代理',
};

function getBillCommission(row: any) {
  return Number(row?.commission ?? row?.totalCommission ?? 0);
}

function getBillActiveCount(row: any) {
  return Number(row?.activeCards ?? row?.activeCount ?? 0);
}

function getBillStoppedCount(row: any) {
  return Number(row?.stoppedCards ?? row?.stoppedCount ?? 0);
}

function getBillSettleStatus(row: any) {
  return row?.settleStatus ?? 'pending';
}

const SettlementBills: React.FC = () => {
  const { initialState } = useModel('@@initialState');
  const currentUser = initialState?.currentUser;
  const access = useAccess();
  const isAdmin = currentUser?.role === 'admin' || currentUser?.role === 'superadmin';
  const isLeaderAgent = currentUser?.role === 'level1' || currentUser?.role === 'level2';
  const isLevel3 = currentUser?.role === 'level3';
  const canReviewSecondCharge = access.canSecondChargeApprove;
  
  // 视图模式: list (看板列表) | detail (账单明细)
  const [viewMode, setViewMode] = useState<'list' | 'detail'>('list');
  const [billMode, setBillMode] = useState<'commission' | 'secondCharge'>('commission');
  const [targetMonth, setTargetMonth] = useState(dayjs());
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'settled'>('all');
  const [secondChargeStatusFilter, setSecondChargeStatusFilter] = useState<'all' | 'pending' | 'returned' | 'approved'>('pending');
  const [summaryTab, setSummaryTab] = useState<'processing' | 'archived'>('processing');
  const [auditLogVisible, setAuditLogVisible] = useState(false);

  // 获取月度汇总列表
  const { data: summaryData, loading: summaryLoading, refresh: refreshSummary } = useRequest(async () => {
    const res = await fetch('/api/settlement/bill-summary-list');
    const json = await res.json();
    return json.data || json.items || [];
  });

  // 获取账单数据 (明细)
  const { data: billData, loading, refresh } = useRequest(async () => {
    if (viewMode !== 'detail' || billMode !== 'commission') return null;
    const res = await fetch(`/api/settlement/bills?month=${targetMonth.format('YYYY-MM')}`);
    const json = await res.json();
    return {
      list: json.data || json.items || [],
      message: json.message
    };
  }, { refreshDeps: [targetMonth, viewMode, billMode] });

  const { data: secondChargeListData, loading: secondChargeLoading, refresh: refreshSecondCharge } = useRequest(async () => {
    if (billMode !== 'secondCharge') return { items: [] };
    const items = await listSecondChargeRequests({
      month: targetMonth.format('YYYY-MM'),
      status: secondChargeStatusFilter,
    });
    return { items };
  }, { refreshDeps: [targetMonth, billMode, secondChargeStatusFilter] });

  const { data: secondChargeSummaryData, refresh: refreshSecondChargeSummary } = useRequest(async () => {
    if (billMode !== 'secondCharge') return null;
    return fetchSecondChargeMonthlySummary(targetMonth.format('YYYY-MM'));
  }, { refreshDeps: [targetMonth, billMode] });
  
  const billList = billData?.list;
  const billMessage = billData?.message;
  const secondChargeList = secondChargeListData?.items || [];
  
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentRow, setCurrentRow] = useState<any>(null);

  const scopedAgentBillList = useMemo(() => {
    if (!Array.isArray(billList)) return billList;

    if (currentUser?.role === 'level1') {
      return billList.filter((item: any) => item?.role === 'level2');
    }

    if (currentUser?.role === 'level2') {
      return billList.filter((item: any) => item?.role === 'level2' || item?.role === 'level3');
    }

    if (currentUser?.role === 'level3') {
      return billList.filter((item: any) => Number(item?.agentId) === Number(currentUser?.userid));
    }

    return billList;
  }, [billList, currentUser?.role, currentUser?.userid]);

  const normalizedAgentBill = useMemo(() => {
    if (!scopedAgentBillList) return null;
    if (!Array.isArray(scopedAgentBillList)) return scopedAgentBillList;
    if (scopedAgentBillList.length === 0) return null;

    return scopedAgentBillList.reduce((acc: any, item: any, index: number) => ({
      agentId: acc.agentId || item.agentId || currentUser?.userid || 0,
      agentName: currentUser?.name || acc.agentName || item.agentName || '',
      role: currentUser?.role || acc.role || item.role,
      deptName: acc.deptName || item.deptName || '',
      alipayAccount: acc.alipayAccount || item.alipayAccount || null,
      totalCards: Number(acc.totalCards || 0) + Number(item.totalCards || 0),
      activeCards: Number(acc.activeCards || 0) + Number(item.activeCards || 0),
      stoppedCards: Number(acc.stoppedCards || 0) + Number(item.stoppedCards || 0),
      commission: Number(acc.commission || 0) + Number(item.commission || 0),
      settleStatus:
        acc.settleStatus === 'pending' || item.settleStatus === 'pending'
          ? 'pending'
          : 'settled',
      month: item.month || acc.month || targetMonth.format('YYYY-MM'),
      itemCount: index + 1,
    }), {} as any);
  }, [scopedAgentBillList, currentUser?.name, currentUser?.role, currentUser?.userid, targetMonth]);

  const agentTeamColumns = [
    {
      title: '代理姓名',
      dataIndex: 'agentName',
      render: (dom: any, record: any) => (
        <Space>
          <Text strong>{dom}</Text>
          <Tag color="cyan">{ROLE_LABEL_MAP[record.role] || record.role || '代理'}</Tag>
        </Space>
      ),
    },
    {
      title: '本月收入',
      dataIndex: 'commission',
      align: 'right' as const,
      render: (val: any) => <Text type="danger" strong>¥ {Number(val || 0).toFixed(2)}</Text>,
    },
    {
      title: '办卡总数',
      dataIndex: 'totalCards',
      render: (val: any) => `${Number(val || 0)} 张`,
    },
    {
      title: '正常在网',
      dataIndex: 'activeCards',
      render: (val: any) => <Badge status="success" text={`${Number(val || 0)} 张`} />,
    },
    {
      title: '异常停机',
      dataIndex: 'stoppedCards',
      render: (val: any) => <Badge status="error" text={`${Number(val || 0)} 张`} />,
    },
    {
      title: '状态',
      dataIndex: 'settleStatus',
      render: (val: any) => (
        <Tag color={val === 'settled' ? 'success' : 'processing'}>
          {val === 'settled' ? '已结算' : '进行中'}
        </Tag>
      ),
    },
    {
      title: '操作',
      valueType: 'option' as const,
      width: 120,
      render: (_: any, record: any) => [
        <a key="view" onClick={() => handleShowDetail(record)}>查看详情</a>,
      ],
    },
  ];

  useEffect(() => {
    if (!Array.isArray(summaryData) || summaryData.length === 0) return;
    const currentMonth = targetMonth.format('YYYY-MM');
    const candidate =
      summaryData.find((item: any) => item.month === currentMonth && Number(item?.totalAgentCount || 0) > 0)
      || summaryData.find((item: any) => Number(item?.totalAgentCount || 0) > 0)
      || summaryData[0];
    if (candidate?.month && candidate.month !== targetMonth.format('YYYY-MM')) {
      setTargetMonth(dayjs(candidate.month));
    }
  }, [summaryData, targetMonth]);

  useEffect(() => {
    if (!isAdmin || viewMode !== 'detail' || billMode !== 'commission' || loading) return;
    if (!Array.isArray(billList) || billList.length > 0) return;

    const fallbackMonth = Array.isArray(summaryData)
      ? summaryData.find((item: any) => Number(item?.totalAgentCount || 0) > 0 && item.month !== targetMonth.format('YYYY-MM'))
      : null;

    if (fallbackMonth?.month) {
      setTargetMonth(dayjs(fallbackMonth.month));
      return;
    }

    setViewMode('list');
  }, [isAdmin, viewMode, billMode, loading, billList, summaryData, targetMonth]);

  const archivedMonthList = useMemo(
    () => (Array.isArray(summaryData) ? summaryData.filter((item: any) => item.status === 'archived').map((item: any) => item.month) : []),
    [summaryData],
  );
  const currentMonthArchived = archivedMonthList.includes(targetMonth.format('YYYY-MM'));

  // 获取明细数据 (模拟)
  const { data: detailData, loading: detailLoading, run: fetchDetail } = useRequest(async (agentId: string) => {
    const res = await fetch(`/api/settlement/bill-detail?agentId=${agentId}&month=${targetMonth.format('YYYY-MM')}`);
    const json = await res.json();
    return {
      data: json.data || json.items || [],
      total: json.total ?? (Array.isArray(json.data || json.items) ? (json.data || json.items).length : 0),
    };
  }, { manual: true });

  const handleShowDetail = (record: any) => {
    setCurrentRow(record);
    setDetailVisible(true);
    fetchDetail(record.agentId);
  };

  const handleMarkSettled = async (record: any) => {
    if (currentMonthArchived) {
      message.warning('该月已归档，无法操作');
      return;
    }
    try {
      const settleRes = await fetch('/api/commission/settle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ agentId: record.agentId, settlementMonth: targetMonth.format('YYYY-MM'), role: ({ level1: 'lv1', level2: 'lv2', level3: 'lv3' } as any)[record.role] || 'lv3', note: '账单标记已结算' }),
      });
      const settleJson = await settleRes.json();
      if (!settleRes.ok || settleJson?.success === false) {
        throw new Error(settleJson?.message || settleJson?.errorMessage || '结算标记失败');
      }

      await fetch('/api/settlement/audit-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'mark_settled',
          operator: currentUser?.name,
          target: record.agentName,
          month: targetMonth.format('YYYY-MM'),
          amount: record.commission,
          timestamp: new Date().toISOString(),
        }),
      });

      await Promise.all([refresh(), refreshSummary()]);
      if (detailVisible && currentRow?.agentId === record.agentId) {
        setCurrentRow({ ...record, settleStatus: 'settled' });
        fetchDetail(record.agentId);
      }
      message.success(`代理商 ${record.agentName} 结算标记成功`);
    } catch (e: any) {
      message.error(e?.message || '操作失败');
    }
  };

  const handleExportFlow = async (record: any) => {
    if (!record?.agentId) {
      message.warning('当前记录无可导出的流水');
      return;
    }

    message.loading({ content: `正在生成 ${record.agentName} 的导出流水...`, key: 'export' });

    try {
      const currentDetailRows = detailVisible && Number(currentRow?.agentId) === Number(record.agentId)
        ? (detailData?.data || [])
        : null;
      const rows = Array.isArray(currentDetailRows) && currentDetailRows.length > 0
        ? currentDetailRows
        : await (async () => {
            const res = await fetch(`/api/settlement/bill-detail?agentId=${record.agentId}&month=${targetMonth.format('YYYY-MM')}`);
            const json = await res.json();
            if (!res.ok || json?.success === false) {
              throw new Error(json?.message || '导出流水失败');
            }
            return json.data || json.items || [];
          })();

      if (!Array.isArray(rows) || rows.length === 0) {
        message.warning({ content: '当前记录暂无可导出的流水', key: 'export' });
        return;
      }

      const headers = ['终端手机号', '用户姓名', '佣金组成', '存续月份', '金额', '状态', '一级代理', '二级代理', '三级代理'];
      const csvRows = rows.map((item: any) => [
        item.cardNo || '',
        item.userName || '',
        item.type === 'initial' ? '首月激活奖励' : '月度在网分润',
        `第 ${item.period || '-'} 月`,
        Number(item.amount || 0).toFixed(2),
        item.status === 'settled' ? '已结算' : item.status === 'pending' ? '进行中' : '已跳过',
        item.belongL1 || '',
        item.belongL2 || '',
        item.belongL3 || '',
      ].map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','));

      const csvContent = `\uFEFF${[headers.join(','), ...csvRows].join('\n')}`;
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${record.agentName}_${targetMonth.format('YYYYMM')}_结算流水.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      message.success({ content: `已导出 ${rows.length} 条流水`, key: 'export' });
    } catch (e: any) {
      message.error({ content: e?.message || '导出失败', key: 'export' });
    }
  };

  const handleReviewSecondCharge = async (record: any, action: 'approve' | 'return') => {
    const submitReview = async (reviewNote?: string) => {
      const result = await updateSecondChargeRequest(record.id, {
        action,
        reviewNote,
      });
      const reopenedMonths = Array.isArray((result as any)?.reopenedMonths)
        ? (result as any).reopenedMonths
        : Array.isArray((result as any)?.record?.reopenedMonths)
          ? (result as any).record.reopenedMonths
          : [];
      if (reopenedMonths.length > 0) {
        message.success(`${action === 'approve' ? '已通过' : '已退回'}，并自动取消归档：${reopenedMonths.join('、')}`);
      } else {
        message.success(action === 'approve' ? '二充已通过' : '二充已退回');
      }
      refreshSecondCharge();
      refreshSecondChargeSummary();
      refreshSummary();
    };

    try {
      if (action === 'return') {
        openSecondChargeReturnModal(async (reason) => {
          await submitReview(reason);
        });
        return;
      }
      await submitReview(undefined);
    } catch (error: any) {
      if (error?.message === 'RETURN_REASON_REQUIRED') return;
      message.error(error?.message || '操作失败');
    }
  };

  const handleBatchExport = () => {
    // 获取当前过滤后的数据
    const currentFilteredData = Array.isArray(billList) 
      ? billList.filter((item: any) => {
          if (statusFilter === 'pending') return item.settleStatus === 'pending';
          if (statusFilter === 'settled') return item.settleStatus === 'settled';
          return true;
        })
      : [];
    
    if (!currentFilteredData || currentFilteredData.length === 0) {
      message.warning('当前列表无数据可供导出');
      return;
    }

    // 检查是否有未配置支付宝账号的
    const noAlipayList = currentFilteredData.filter((item: any) => !item.alipayAccount);
    if (noAlipayList.length > 0) {
      Modal.confirm({
        title: '部分代理商未配置支付宝账号',
        content: (
          <div>
            <p>以下 {noAlipayList.length} 个代理商未配置支付宝账号，导出后将显示"无"：</p>
            <div style={{ maxHeight: 200, overflow: 'auto', marginTop: 8 }}>
              {noAlipayList.map((item: any) => (
                <Tag key={item.agentId} style={{ marginBottom: 4 }}>{item.agentName}</Tag>
              ))}
            </div>
            <p style={{ marginTop: 12, color: '#faad14' }}>是否继续导出？</p>
          </div>
        ),
        okText: '继续导出',
        cancelText: '取消',
        onOk: () => showExportFormatModal(currentFilteredData)
      });
    } else {
      showExportFormatModal(currentFilteredData);
    }
  };

  const showExportFormatModal = (data: any[]) => {
    Modal.confirm({
      title: '选择导出格式',
      content: (
        <div style={{ marginTop: 16 }}>
          <Space direction="vertical" style={{ width: '100%' }}>
            <Button 
              block 
              size="large"
              icon={<FileTextOutlined />}
              onClick={() => {
                Modal.destroyAll();
                executeExport(data, 'csv');
              }}
            >
              CSV 格式 (推荐)
            </Button>
            <Button 
              block 
              size="large"
              icon={<FileExcelOutlined />}
              onClick={() => {
                Modal.destroyAll();
                executeExport(data, 'excel');
              }}
            >
              Excel 格式
            </Button>
          </Space>
        </div>
      ),
      footer: null,
      width: 400,
    });
  };

  const executeExport = (data: any[], format: 'csv' | 'excel') => {
    message.loading({ content: `正在生成${format.toUpperCase()}文件...`, key: 'batch_export' });
    
    // 记录审计日志
    fetch('/api/settlement/audit-log', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'export',
        operator: currentUser?.name,
        month: targetMonth.format('YYYY-MM'),
        count: data.length,
        format,
        timestamp: new Date().toISOString(),
      }),
    });
    
    setTimeout(() => {
        const headers = ['账期', '收款姓名', '所属部门', '支付宝账号', '应发金额(元)', '结算状态', '核销日期'];
        const csvRows = data.map((item: any) => [
          targetMonth.format('YYYY-MM'),
          item.agentName,
          item.deptName,
          item.alipayAccount || '无',
          getBillCommission(item).toFixed(2),
          item.settleStatus === 'settled' ? '已核销' : '进行中',
          item.settleStatus === 'settled' ? dayjs().format('YYYY-MM-DD') : '-'
        ].join(','));
        
        const csvContent = `\uFEFF${[headers.join(','), ...csvRows].join('\n')}`;
        const blob = new Blob([csvContent], { type: format === 'csv' ? 'text/csv;charset=utf-8;' : 'application/vnd.ms-excel' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        const ext = format === 'csv' ? 'csv' : 'xls';
        link.download = `财务对账单_${targetMonth.format('YYYYMM')}_${dayjs().format('HHmmss')}.${ext}`;
        link.click();
        
        const noAlipayCount = data.filter((item: any) => !item.alipayAccount).length;
        const successMsg = noAlipayCount > 0 
          ? `导出成功 ${data.length} 条记录，其中 ${noAlipayCount} 条无支付宝账号`
          : `导出成功 ${data.length} 条记录`;
        message.success({ content: successMsg, key: 'batch_export', duration: 3 });
    }, 1200);
  };

  const handleArchiveMonth = async (record: any) => {
    const targetM = record.month;
    const totalAmount = summaryData?.find((item: any) => item.month === targetM)?.totalAmount || 0;
    const agentCount = summaryData?.find((item: any) => item.month === targetM)?.totalAgentCount || 0;
    
    Modal.confirm({
      title: '确认归档月度账单',
      content: (
        <div style={{ marginTop: 16 }}>
          <p>归档月份：<Text strong>{targetM}</Text></p>
          <p>涉及代理商：<Text strong>{agentCount}</Text> 人</p>
          <p>结算总额：<Text strong type="danger">¥ {totalAmount.toFixed(2)}</Text></p>
          <Alert 
            message="归档后代理商将无法查阅此月份账单，请确认所有结算已完成" 
            type="warning" 
            showIcon 
            style={{ marginTop: 12 }}
          />
        </div>
      ),
      okText: '确认归档',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          const res = await fetch('/api/settlement/archive-month', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ month: targetM }),
          });
          const json = await res.json();
          if (!res.ok || json?.success === false) {
            throw new Error(json?.message || '归档失败');
          }
          message.success(`${targetM} 账单已成功归档`);
          refreshSummary();
          if (viewMode === 'detail') refresh();
        } catch (e: any) {
          message.error(e?.message || '归档失败');
        }
      }
    });
  };

  const handleBatchSettle = async () => {
    if (currentMonthArchived) {
      message.warning('该月已归档，无法操作');
      return;
    }
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要结算的代理商');
      return;
    }
    if (!Array.isArray(billList)) {
      message.warning('当前账单数据未加载完成');
      return;
    }
    
    const selectedAgents = billList.filter((item: any) => selectedRowKeys.includes(item.agentId));
    const totalAmount = selectedAgents.reduce((sum: number, item: any) => sum + getBillCommission(item), 0);
    
    Modal.confirm({
      title: '批量标记已结算',
      content: (
        <div style={{ marginTop: 16 }}>
          <p>选中代理商：<Text strong>{selectedRowKeys.length}</Text> 人</p>
          <p>结算总额：<Text strong type="danger">¥ {totalAmount.toFixed(2)}</Text></p>
          <Alert 
            message="请确认已完成线下打款，标记后将更新结算状态" 
            type="info" 
            showIcon 
            style={{ marginTop: 12 }}
          />
        </div>
      ),
      okText: '确认已打款',
      cancelText: '取消',
      onOk: async () => {
        try {
          const results = await Promise.all(
            selectedRowKeys.map((agentId) =>
              fetch('/api/commission/settle', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ agentId, settlementMonth: targetMonth.format('YYYY-MM'), role: ({ level1: 'lv1', level2: 'lv2', level3: 'lv3' } as any)[(billList || []).find((item: any) => item.agentId === agentId)?.role] || 'lv3', note: '批量账单标记已结算' }),
              }).then(async (res) => {
                const json = await res.json();
                if (!res.ok || json?.success === false) {
                  throw new Error(json?.message || `代理 ${agentId} 结算失败`);
                }
                return json;
              })
            )
          );
          message.success(`成功标记 ${results.length} 个代理商为已结算`);
          setSelectedRowKeys([]);
          await Promise.all([refresh(), refreshSummary()]);
        } catch (_e) {
          message.error('批量操作失败');
        }
      }
    });
  };

  // 管理员列定义 (明细页)
  const adminColumns = [
    {
      title: '代理商姓名',
      dataIndex: 'agentName',
      render: (dom: any, record: any) => (
        <Space>
          <Text strong>{dom}</Text>
          <Tag color="cyan">{ROLE_LABEL_MAP[record.role] || record.role || '代理'}</Tag>
          {!record.alipayAccount && (
            <Tag color="red" icon={<ExclamationCircleOutlined />}>未配置支付宝</Tag>
          )}
        </Space>
      ),
    },
    {
      title: '所属部门/小组',
      dataIndex: 'deptName',
      valueType: 'select',
      valueEnum: {
        '总公司': { text: '总公司' },
        '华东大区': { text: '华东大区' },
        '总部': { text: '一级部门 - 总部' },
        '上海团队': { text: '二级部门 - 上海团队' },
        '杭州团队': { text: '二级部门 - 杭州团队' },
      }
    },
    {
      title: '本月办卡总量',
      dataIndex: 'totalCards',
      render: (dom: any) => <Text>{dom} 张</Text>,
    },
    {
      title: '在网/正常',
      dataIndex: 'activeCards',
      render: (dom: any) => <Badge status="success" text={`${dom} 张`} />,
    },
    {
      title: '异常/停机',
      dataIndex: 'stoppedCards',
      render: (dom: any) => <Badge status="error" text={`${dom} 张`} />,
    },
    {
      title: '应结算佣金',
      dataIndex: 'commission',
      align: 'right' as const,
      render: (val: any) => <Text type="danger" strong>¥ {Number(val || 0).toFixed(2)}</Text>,
    },
    {
      title: '结算状态',
      dataIndex: 'settleStatus',
      valueEnum: {
        pending: { text: '进行中', status: 'Processing' },
        settled: { text: '已结算', status: 'Success' },
      },
      onFilter: true,
    },
    {
      title: '操作',
      valueType: 'option' as const,
      fixed: 'right' as const,
      width: 220,
      render: (_: any, record: any) => {
        const actions: React.ReactNode[] = [
          <a key="view" onClick={() => handleShowDetail(record)}>核销详情</a>,
          <a key="export" onClick={() => handleExportFlow(record)}>导出流水</a>,
        ];
        if (access.canSettleExecute && record.settleStatus === 'pending') {
          actions.splice(1, 0,
            currentMonthArchived ? (
              <Tooltip key="settle-disabled" title="该月已归档，无法操作">
                <a style={{ color: '#d9d9d9', cursor: 'not-allowed' }}>标记已结算</a>
              </Tooltip>
            ) : (
              <Popconfirm 
                key="settle" 
                title="确认已线下打款并标记为结算完成吗？" 
                onConfirm={() => handleMarkSettled(record)}
              >
                <a style={{ color: '#52c41a' }}>标记已结算</a>
              </Popconfirm>
            ),
          );
        }
        return actions;
      },
    },
  ];

  // 渲染看板列表
  const renderMonthList = () => {
    const listColumns: any[] = [
        {
            title: '归属月份',
            dataIndex: 'month',
            key: 'month',
            render: (dom: any) => (
                <Space>
                    <Text strong>{dom}</Text>
                    {dom === dayjs().format('YYYY-MM') && <Tag color="blue">本月</Tag>}
                </Space>
            )
        },
        { title: '库中总数', dataIndex: 'totalCards', key: 'totalCards', render: (v: number) => `${v} 张` },
        { title: '应结算卡数', dataIndex: 'settleCards', key: 'settleCards', render: (v: number) => `${v} 张` },
        { title: '正常在网', dataIndex: 'activeCount', key: 'activeCount', render: (v: number) => <span style={{ color: '#52c41a' }}>{v} 张</span> },
        { 
            title: '异常卡数', 
            dataIndex: 'abnormalCount', 
            key: 'abnormalCount', 
            render: (v: number) => v > 0 ? (
                <Badge count={v} style={{ backgroundColor: '#ff4d4f' }} />
            ) : (
                <span style={{ color: '#52c41a' }}>0</span>
            )
        },
        { 
            title: '进行中代理数', 
            dataIndex: 'pendingAgentCount', 
            key: 'pendingAgentCount', 
            render: (v: number) => v > 0 ? (
                <Badge count={v} style={{ backgroundColor: '#faad14' }} />
            ) : (
                <span style={{ color: '#52c41a' }}>
                    <CheckCircleOutlined /> 代理结算完成
                </span>
            )
        },
        { title: '已完成', dataIndex: 'completedCount', key: 'completedCount', render: (v: number) => <span style={{ color: '#fa8c16' }}>{v} 张</span> },
        { 
            title: '未上传数据', 
            dataIndex: 'unuploadedCount', 
            key: 'unuploadedCount',
            render: (v: number) => v > 0 ? <Tag color="warning">{v} 张未上传</Tag> : '0' 
        },
        {
            title: '操作',
            key: 'action',
            fixed: 'right' as const,
            width: 180,
            render: (_: any, record: any) => {
                const canArchive = isAdmin && record.status !== 'archived' && record.canArchive;
                const reasonText =
                  record.archiveReason === 'missing_imports'
                    ? `还有 ${record.missingCount || 0} 张卡未上传本月状态`
                    : record.archiveReason === 'pending_settlements'
                      ? `还有 ${(record.pendingAgents || []).length || 0} 个代理未结算`
                      : '当前月份暂不满足归档条件';
                
                return (
                    <Space>
                        <a onClick={() => {
                            setTargetMonth(dayjs(record.month));
                            setViewMode('detail');
                        }}>查看明细</a>
                        {isAdmin && record.status === 'archived' && <Tag>已归档</Tag>}
                        {isAdmin && record.status !== 'archived' && (
                            canArchive ? (
                                <a style={{ color: '#ff4d4f' }} onClick={() => handleArchiveMonth(record)}>归档</a>
                            ) : (
                                <Tooltip title={reasonText}>
                                  <a 
                                      style={{ color: '#d9d9d9', cursor: 'not-allowed' }}
                                      onClick={(e) => {
                                          e.preventDefault();
                                          message.warning(reasonText);
                                      }}
                                  >
                                      归档
                                  </a>
                                </Tooltip>
                            )
                        )}
                    </Space>
                );
            }
        }
    ];

    const summaryRows = Array.isArray(summaryData)
      ? summaryData.filter((item: any) => item.status === summaryTab)
      : [];
    const processingCount = Array.isArray(summaryData)
      ? summaryData.filter((item: any) => item.status === 'processing').length
      : 0;
    const archivedCount = Array.isArray(summaryData)
      ? summaryData.filter((item: any) => item.status === 'archived').length
      : 0;

    return (
        <ProTable
            headerTitle={
                <Space>
                    <PieChartOutlined />
                    <span>各月度结算统计</span>
                    <Tag>库中在管总卡量：{summaryRows.reduce((a: any, b: any) => a + b.totalCards, 0)} 张</Tag>
                </Space>
            }
            loading={summaryLoading}
            dataSource={summaryRows}
            columns={listColumns}
            search={false}
            rowKey="month"
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 12 }}
            onRow={(record: any) => ({
                onClick: () => {
                    setTargetMonth(dayjs(record.month));
                    setViewMode('detail');
                },
                style: { 
                    cursor: 'pointer',
                }
            })}
            toolbar={{
                menu: {
                    type: 'tab',
                    activeKey: summaryTab,
                    onChange: (key) => setSummaryTab((key as 'processing' | 'archived') || 'processing'),
                    items: [
                        { key: 'processing', label: `进行中 (${processingCount})` },
                        { key: 'archived', label: `已归档 (${archivedCount})` },
                    ]
                }
            }}
        />
    );
  };

  // 渲染管理员明细视图
  const renderAdminView = () => {
    const filteredData = Array.isArray(billList) 
      ? billList.filter((item: any) => {
          if (statusFilter === 'pending') return item.settleStatus === 'pending';
          if (statusFilter === 'settled') return item.settleStatus === 'settled';
          return true;
        }).sort((a: any, b: any) => {
          // 待结算优先排序
          if (a.settleStatus === 'pending' && b.settleStatus !== 'pending') return -1;
          if (a.settleStatus !== 'pending' && b.settleStatus === 'pending') return 1;
          return 0;
        })
      : [];

    const pendingCount = Array.isArray(billList) ? billList.filter((item: any) => item.settleStatus === 'pending').length : 0;
    const settledCount = Array.isArray(billList) ? billList.filter((item: any) => item.settleStatus === 'settled').length : 0;
    const totalCount = Array.isArray(billList) ? billList.length : 0;
    const completionRate = totalCount > 0 ? ((settledCount / totalCount) * 100).toFixed(1) : 0;

    // 如果没有数据，显示提示
    if (!loading && (!billList || (Array.isArray(billList) && billList.length === 0))) {
      return (
        <div style={{ textAlign: 'center', padding: '60px 0' }}>
          <Button icon={<ArrowUpOutlined rotate={-90} />} onClick={() => setViewMode('list')} style={{ marginBottom: 24 }}>
            返回列表
          </Button>
          <Empty 
            description="当前月份暂无结算数据" 
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </div>
      );
    }

    return (
      <>
        <ProCard gutter={[16, 16]} ghost style={{ marginBottom: 16 }}>
          <StatisticCard.Group direction="row">
            <StatisticCard
              colSpan={{ xs: 24, sm: 12, md: 8, lg: 8, xl: 8, xxl: 8 }}
              statistic={{
                title: '本月预计发放',
                value: Array.isArray(billList) ? billList.reduce((acc: number, cur: any) => acc + (cur.commission || 0), 0) : 0,
                prefix: '¥',
                precision: 2,
                icon: <DollarOutlined style={{ color: '#ff4d4f' }} />,
              }}
            />
            <StatisticCard
              colSpan={{ xs: 24, sm: 12, md: 8, lg: 8, xl: 8, xxl: 8 }}
              statistic={{
                title: '进行中代理数',
                value: pendingCount,
                icon: <TeamOutlined style={{ color: '#1890ff' }} />,
              }}
            />
            <StatisticCard
              colSpan={{ xs: 24, sm: 12, md: 8, lg: 8, xl: 8, xxl: 8 }}
              statistic={{
                title: '结算完成率',
                value: completionRate,
                suffix: '%',
                icon: <CheckCircleOutlined style={{ color: '#52c41a' }} />,
              }}
            />
          </StatisticCard.Group>
        </ProCard>

        {/* 进度条 */}
        {totalCount > 0 && (
          <Card size="small" style={{ marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
              <Text type="secondary">结算进度：</Text>
              <div style={{ flex: 1, height: 20, background: '#f0f0f0', borderRadius: 10, overflow: 'hidden' }}>
                <div 
                  style={{ 
                    width: `${completionRate}%`, 
                    height: '100%', 
                    background: 'linear-gradient(to right, #52c41a, #73d13d)',
                    transition: 'width 0.3s ease'
                  }} 
                />
              </div>
              <Text strong>{settledCount}/{totalCount}</Text>
            </div>
          </Card>
        )}

        <ProTable
          headerTitle={
            <Space wrap>
               <Button size="small" icon={<ArrowUpOutlined rotate={-90} />} onClick={() => setViewMode('list')}>返回列表</Button>
              <Title level={5} style={{ margin: 0 }}>代理商月度佣金汇总</Title>
              <Tag color="blue">{targetMonth.format('YYYY-MM')} 账期</Tag>
              {archivedMonthList.includes(targetMonth.format('YYYY-MM')) && <Tag color="default" icon={<CalendarOutlined />}>本月已归档</Tag>}
            </Space>
          }
          loading={loading}
          dataSource={filteredData}
          columns={adminColumns}
          rowKey="agentId"
          scroll={{ x: 'max-content' }}
          rowSelection={
            access.canSettleExecute ? {
              selectedRowKeys,
              onChange: setSelectedRowKeys,
              getCheckboxProps: (record: any) => ({
        disabled: getBillSettleStatus(record) === 'settled' || currentMonthArchived,
              }),
            } : undefined
          }
          search={{
              labelWidth: 'auto',
              defaultCollapsed: false,
              span: { xs: 24, sm: 12, md: 8, lg: 8, xl: 8, xxl: 8 },
          }}
          options={{ density: true, fullScreen: true }}
          pagination={{ pageSize: 10 }}
          toolbar={{
            filter: (
              <Space>
                <Button 
                  type={statusFilter === 'all' ? 'primary' : 'default'}
                  size="small"
                  onClick={() => setStatusFilter('all')}
                >
                  全部 ({totalCount})
                </Button>
                <Button 
                  type={statusFilter === 'pending' ? 'primary' : 'default'}
                  size="small"
                  icon={<FilterOutlined />}
                  onClick={() => setStatusFilter('pending')}
                >
                  进行中 ({pendingCount})
                </Button>
                <Button 
                  type={statusFilter === 'settled' ? 'primary' : 'default'}
                  size="small"
                  icon={<CheckOutlined />}
                  onClick={() => setStatusFilter('settled')}
                >
                  已结算 ({settledCount})
                </Button>
              </Space>
            ),
            actions: [
              access.canSettleExecute && selectedRowKeys.length > 0 && (
                <Button 
                  key="batch-settle"
                  type="primary"
                  icon={<CheckOutlined />}
                  onClick={handleBatchSettle}
                  disabled={currentMonthArchived}
                >
                  批量标记已结算 ({selectedRowKeys.length})
                </Button>
              ),
              access.canDataExport && (
                <Button 
                    key="export" 
                    icon={<ExportOutlined />} 
                    onClick={handleBatchExport}
                >
                    财务导出
                </Button>
              ),
              isAdmin && (
                <Button 
                  key="audit-log"
                  icon={<HistoryOutlined />}
                  onClick={() => setAuditLogVisible(true)}
                >
                  审计日志
                </Button>
              )
            ].filter(Boolean) as React.ReactNode[]
          }}
        />
      </>
    );
  };

  // 渲染代理商明细视图
  const renderAgentView = () => {
    if (isLeaderAgent) {
      const teamRows = Array.isArray(scopedAgentBillList) ? scopedAgentBillList : [];
      const totalIncome = teamRows.reduce((sum: number, row: any) => sum + Number(row.commission || 0), 0);
      const pendingCount = teamRows.filter((row: any) => row.settleStatus === 'pending').length;
      const totalCards = teamRows.reduce((sum: number, row: any) => sum + Number(row.totalCards || 0), 0);

      if (!loading && teamRows.length === 0) {
        return (
          <div style={{ textAlign: 'center' }}>
            <Empty
              description={billMessage?.includes('归档') ? '当前暂无未结算完成的账单' : (billMessage || '当前月份暂无结算账单')}
              style={{ marginTop: 100 }}
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            />
            <Button type="link" onClick={() => setViewMode('list')}>返回月度看板</Button>
          </div>
        );
      }

      return (
        <>
          <ProCard gutter={[16, 16]} ghost style={{ marginBottom: 16 }}>
            <StatisticCard.Group direction="row">
              <StatisticCard
                colSpan={{ xs: 24, sm: 12, md: 8 }}
                statistic={{
                  title: '团队总收入',
                  value: totalIncome,
                  prefix: '¥',
                  precision: 2,
                  icon: <DollarOutlined style={{ color: '#1677ff' }} />,
                }}
              />
              <StatisticCard
                colSpan={{ xs: 24, sm: 12, md: 8 }}
                statistic={{
                  title: '可查看代理数',
                  value: teamRows.length,
                  icon: <TeamOutlined style={{ color: '#722ed1' }} />,
                }}
              />
              <StatisticCard
                colSpan={{ xs: 24, sm: 12, md: 8 }}
                statistic={{
                  title: '团队办卡总数',
                  value: totalCards,
                  suffix: '张',
                  icon: <FileTextOutlined style={{ color: '#52c41a' }} />,
                }}
              />
            </StatisticCard.Group>
          </ProCard>

          <ProTable
            headerTitle={
              <Space wrap>
                <Button size="small" icon={<ArrowUpOutlined rotate={-90} />} onClick={() => setViewMode('list')}>返回月度看板</Button>
                <Title level={5} style={{ margin: 0 }}>团队收益明细</Title>
                <Tag color="blue">{targetMonth.format('YYYY-MM')} 账期</Tag>
                <Tag color={pendingCount > 0 ? 'processing' : 'success'}>
                  {pendingCount > 0 ? `还有 ${pendingCount} 笔进行中` : '本月已全部结算'}
                </Tag>
              </Space>
            }
            loading={loading}
            dataSource={teamRows}
            columns={agentTeamColumns}
            rowKey="agentId"
            search={false}
            pagination={{ pageSize: 10 }}
            scroll={{ x: 'max-content' }}
          />
        </>
      );
    }

    if (!isLevel3 || !normalizedAgentBill) {
      return (
            <div style={{ textAlign: 'center' }}>
                <Empty 
                    description={billMessage?.includes('归档') ? '当前暂无未结算完成的账单' : (billMessage || "当前月份暂无结算账单")} 
                    style={{ marginTop: 100 }} 
                    image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
                <Button type="link" onClick={() => setViewMode('list')}>返回月度列表</Button>
            </div>
      );
    }
    
    return (
      <div style={{ maxWidth: 1000, margin: '0 auto' }}>
        <div style={{ marginBottom: 16 }}>
             <Button icon={<ArrowUpOutlined rotate={-90} />} onClick={() => setViewMode('list')}>返回月度看板</Button>
        </div>
        <Badge.Ribbon 
      text={archivedMonthList.includes(targetMonth.format('YYYY-MM')) ? '已归档' : (getBillSettleStatus(normalizedAgentBill) === 'settled' ? '已结算' : '进行中')} 
      color={archivedMonthList.includes(targetMonth.format('YYYY-MM')) ? 'default' : (getBillSettleStatus(normalizedAgentBill) === 'settled' ? 'green' : 'orange')}
        >
          <ProCard 
            title={<Space><FileTextOutlined /> 个人月度收益对账单</Space>} 
            extra={
              <Space>
                {archivedMonthList.includes(targetMonth.format('YYYY-MM')) && <Tag>已归档</Tag>}
                <Tag color="gold">{targetMonth.format('YYYY-MM')} 账期</Tag>
              </Space>
            }
            boxShadow
          >
          <Row gutter={24} style={{ marginBottom: 32 }}>
            <Col span={8}>
              <div style={{ padding: '16px 24px', background: '#fff7e6', borderRadius: 16 }}>
                <Text type="secondary">本月应收金额</Text>
                <div style={{ fontSize: 32, fontWeight: 'bold', color: '#fa8c16', marginTop: 8 }}>
                  ¥ {getBillCommission(normalizedAgentBill).toFixed(2)}
                </div>
              </div>
            </Col>
            <Col span={16}>
              <Row gutter={16}>
                <Col span={8}>
                  <Statistic title="办卡总数" value={normalizedAgentBill.totalCards || 0} suffix="张" />
                </Col>
                <Col span={8}>
                  <Statistic title="正常在网" value={getBillActiveCount(normalizedAgentBill)} valueStyle={{ color: '#52c41a' }} />
                </Col>
                <Col span={8}>
                  <Statistic title="异常停机" value={getBillStoppedCount(normalizedAgentBill)} valueStyle={{ color: '#ff4d4f' }} />
                </Col>
              </Row>
            </Col>
          </Row>

          <Divider dashed />
          
          <div style={{ background: '#fafafa', padding: 24, borderRadius: 16 }}>
            <Title level={5}><PieChartOutlined /> 办卡质量分析</Title>
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 16 }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <Text>正常在网率</Text>
                  <Text>{(((getBillActiveCount(normalizedAgentBill)) / (Number(normalizedAgentBill?.totalCards || 1))) * 100).toFixed(1)}%</Text>
                </div>
                <div style={{ height: 8, background: '#eee', borderRadius: 16, overflow: 'hidden' }}>
                  <div style={{ 
                    width: `${((getBillActiveCount(normalizedAgentBill)) / (Number(normalizedAgentBill?.totalCards || 1))) * 100}%`, 
                    height: '100%', 
                    background: '#52c41a' 
                  }} />
                </div>
              </div>
            </div>
          </div>
        </ProCard>
        </Badge.Ribbon>
      </div>
    );
  };

  const renderSecondChargeView = () => {
    const summary = secondChargeSummaryData || {
      approvedCount: 0,
      agentAmount: 0,
      salespersonAmount: 0,
      totalAmount: 0,
      archived: false,
    };
    const pendingCount = secondChargeList.filter((item: any) => item.status === 'pending').length;
    const returnedCount = secondChargeList.filter((item: any) => item.status === 'returned').length;
    const approvedCount = secondChargeList.filter((item: any) => item.status === 'approved').length;

    return (
      <>
        <ProCard gutter={[16, 16]} ghost style={{ marginBottom: 16 }}>
          <StatisticCard.Group direction="row">
            <StatisticCard
              colSpan={{ xs: 24, sm: 12, md: 6, lg: 6 }}
              statistic={{ title: '本月二充通过笔数', value: summary.approvedCount || 0, icon: <CheckCircleOutlined style={{ color: '#52c41a' }} /> }}
            />
            <StatisticCard
              colSpan={{ xs: 24, sm: 12, md: 6, lg: 6 }}
              statistic={{ title: '代理支出', value: summary.agentAmount || 0, prefix: '¥', precision: 2, icon: <DollarOutlined style={{ color: '#1677ff' }} /> }}
            />
            <StatisticCard
              colSpan={{ xs: 24, sm: 12, md: 6, lg: 6 }}
              statistic={{ title: '业务员支出', value: summary.salespersonAmount || 0, prefix: '¥', precision: 2, icon: <TeamOutlined style={{ color: '#722ed1' }} /> }}
            />
            <StatisticCard
              colSpan={{ xs: 24, sm: 12, md: 6, lg: 6 }}
              statistic={{ title: '二充总支出', value: summary.totalAmount || 0, prefix: '¥', precision: 2, icon: <PieChartOutlined style={{ color: '#fa8c16' }} /> }}
            />
          </StatisticCard.Group>
        </ProCard>

        <ProTable
          headerTitle={
            <Space wrap>
              <Title level={5} style={{ margin: 0 }}>二充审批</Title>
              <Tag color="blue">{targetMonth.format('YYYY-MM')} 月</Tag>
              {summary.archived && <Tag>本月已归档</Tag>}
            </Space>
          }
          rowKey="id"
          loading={secondChargeLoading}
          dataSource={secondChargeList}
          search={false}
          scroll={{ x: 'max-content' }}
          pagination={{ pageSize: 10 }}
          toolbar={{
            filter: (
              <Space>
                <Button size="small" type={secondChargeStatusFilter === 'all' ? 'primary' : 'default'} onClick={() => setSecondChargeStatusFilter('all')}>全部 ({secondChargeList.length})</Button>
                <Button size="small" type={secondChargeStatusFilter === 'pending' ? 'primary' : 'default'} onClick={() => setSecondChargeStatusFilter('pending')}>待审批 ({pendingCount})</Button>
                <Button size="small" type={secondChargeStatusFilter === 'returned' ? 'primary' : 'default'} onClick={() => setSecondChargeStatusFilter('returned')}>退回修改 ({returnedCount})</Button>
                <Button size="small" type={secondChargeStatusFilter === 'approved' ? 'primary' : 'default'} onClick={() => setSecondChargeStatusFilter('approved')}>已通过 ({approvedCount})</Button>
              </Space>
            ),
          }}
          columns={[
            { title: '卡号', dataIndex: 'cardNo', width: 140, render: (val: any) => <Text copyable>{val}</Text> },
            { title: '用户', dataIndex: 'userName', width: 120 },
            { title: '申请人', dataIndex: 'submitterName', width: 120 },
            { title: '角色', dataIndex: 'applicantRole', width: 100, render: (val: any) => ROLE_LABEL_MAP[val] || val },
            { title: '分组', dataIndex: 'groupNames', width: 160, render: (val: any) => val || '-' },
            { title: '业务员', dataIndex: 'salespersonName', width: 120, render: (val: any) => val || '-' },
            { title: '代理金额', dataIndex: 'agentAmount', width: 100, render: (val: any) => `¥${Number(val || 0).toFixed(2)}` },
            { title: '业务员金额', dataIndex: 'salespersonAmount', width: 110, render: (val: any) => `¥${Number(val || 0).toFixed(2)}` },
            { title: '总额', dataIndex: 'totalAmount', width: 100, render: (val: any) => <Text strong>{`¥${Number(val || 0).toFixed(2)}`}</Text> },
            { title: '提交时间', dataIndex: 'submittedAt', width: 160 },
            { title: '审批月份', dataIndex: 'approvedMonth', width: 110, render: (val: any) => val || '-' },
            {
              title: '状态',
              dataIndex: 'status',
              width: 100,
              render: (val: any) => {
                const map: Record<string, { color: string; text: string }> = {
                  pending: { color: 'processing', text: '待审批' },
                  returned: { color: 'warning', text: '退回修改' },
                  approved: { color: 'success', text: '已通过' },
                };
                const meta = map[val] || { color: 'default', text: val || '-' };
                return <Tag color={meta.color}>{meta.text}</Tag>;
              },
            },
            {
              title: '操作',
              width: 180,
              fixed: 'right',
              render: (_: any, record: any) => {
                if (!canReviewSecondCharge) return <Text type="secondary">仅查看</Text>;
                if (summary.archived || record.status !== 'pending') return <Text type="secondary">-</Text>;
                return (
                  <Space size={8}>
                    <Popconfirm title="确认通过这笔二充？" onConfirm={() => handleReviewSecondCharge(record, 'approve')}>
                      <a>通过</a>
                    </Popconfirm>
                    <a style={{ color: '#fa8c16' }} onClick={() => handleReviewSecondCharge(record, 'return')}>退回</a>
                  </Space>
                );
              },
            },
          ]}
        />
      </>
    );
  };

  return (
    <PageContainer
      header={{
        title: billMode === 'secondCharge'
          ? '二充管理'
          : viewMode === 'list'
            ? '月度结算中心'
            : `${targetMonth.format('YYYY-MM')} 账期详情`,
        subTitle: billMode === 'secondCharge'
          ? (isAdmin ? '查看和审核二充记录' : '查看自己的二充记录')
          : viewMode === 'list'
            ? '数据看板'
            : '代理商分润对账',
        breadcrumb: {
          items: [
            { title: '结算系统' },
            { title: billMode === 'secondCharge' ? '二充管理' : '结算账单' },
            billMode === 'commission' && viewMode === 'detail' ? { title: targetMonth.format('YYYY-MM'), onClick: () => setViewMode('list') } : null,
          ].filter(Boolean) as any,
        },
      }}
      style={{ minWidth: 320 }}
    >
      <Tabs
        activeKey={billMode}
        onChange={(key) => setBillMode(key as 'commission' | 'secondCharge')}
        items={[
          { key: 'commission', label: '结算账单' },
          { key: 'secondCharge', label: '二充记录' },
        ]}
        style={{ marginBottom: 16 }}
      />

      {billMode === 'secondCharge'
        ? renderSecondChargeView()
        : viewMode === 'list'
          ? renderMonthList()
          : (isAdmin ? renderAdminView() : renderAgentView())}

      <Modal
        title={
          <Space>
            <BlockOutlined style={{ color: '#1677ff' }} />
            <span>{currentRow?.agentName || ''} - {targetMonth.format('YYYY-MM')} 结算详情</span>
            <Tag color={getBillSettleStatus(currentRow) === 'settled' ? 'success' : 'processing'}>
              {getBillSettleStatus(currentRow) === 'settled' ? '已结算' : '进行中'}
            </Tag>
          </Space>
        }
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={[
          <Button key="close" onClick={() => setDetailVisible(false)}>关闭</Button>,
          <Button key="export" type="primary" onClick={() => handleExportFlow(currentRow)}>导出本页流水</Button>
        ]}
        width={900}
        destroyOnClose
        bodyStyle={{ padding: '0 0 24px 0' }}
      >
        <div style={{ background: '#f5f7fa', padding: '24px', marginBottom: '24px' }}>
          <Row gutter={24}>
              <Col span={8}>
                <Card size="small" bordered={false} className="premium-statistic-card">
                  <Statistic
                    title="本月结算总额"
                    value={getBillCommission(currentRow)}
                    precision={2}
                    prefix="¥"
                    valueStyle={{ color: '#cf1322', fontWeight: 'bold' }}
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small" bordered={false}>
                  <Statistic
                    title="有效卡总数"
                    value={getBillActiveCount(currentRow)}
                    suffix="张"
                  />
                </Card>
              </Col>
              <Col span={8}>
                <Card size="small" bordered={false}>
                  <Statistic
                    title="当前结算期数"
                    value={targetMonth.format('MM')}
                    prefix="第"
                    suffix="期"
                  />
                </Card>
              </Col>
            </Row>
          </div>

          <div style={{ padding: '0 24px' }}>
            <ProTable
              loading={detailLoading}
              dataSource={detailData?.data || []}
              search={false}
              options={false}
              pagination={{ pageSize: 5 }}
              rowKey="id"
              scroll={{ x: 'max-content' }}
              columns={[
                { 
                  title: '终端手机号', 
                  dataIndex: 'cardNo', 
                  key: 'cardNo',
                  render: (val: any) => <Text copyable strong>{val}</Text>
                },
                { title: '用户姓名', dataIndex: 'userName', key: 'userName' },
                { 
                  title: '佣金组成', 
                  dataIndex: 'type', 
                  key: 'type',
                  render: (val: any) => (
                    <Space>
                      {val === 'initial' ? (
                        <Badge status="processing" text="首月激活奖励" />
                      ) : (
                        <Badge status="success" text="月度在网分润" />
                      )}
                    </Space>
                  )
                },
                { title: '权重', dataIndex: 'period', key: 'period', render: (val: any) => <Tag color="blue">存续第 {val} 月</Tag> },
                { title: '金额', dataIndex: 'amount', key: 'amount', align: 'right', render: (val: any) => <Text type="danger" strong>¥ {Number(val || 0).toFixed(2)}</Text> },
              ]}
            />
          </div>
      </Modal>

      {/* 审计日志抽屉 */}
      <Drawer
        title={<Space><HistoryOutlined /> 结算操作审计日志</Space>}
        width={800}
        open={auditLogVisible}
        onClose={() => setAuditLogVisible(false)}
        destroyOnClose
      >
        <ProTable
          request={async () => {
            const res = await fetch('/api/settlement/audit-log');
            const json = await res.json();
            return { data: json.data || [], success: true };
          }}
          columns={[
            { 
              title: '操作时间', 
              dataIndex: 'timestamp', 
              valueType: 'dateTime',
              width: 180,
            },
            { 
              title: '操作人', 
              dataIndex: 'operator',
              width: 100,
            },
            { 
              title: '操作类型', 
              dataIndex: 'action',
              width: 120,
              valueEnum: {
                mark_settled: { text: '标记已结算', status: 'Success' },
                export: { text: '财务导出', status: 'Processing' },
                archive: { text: '归档账单', status: 'Default' },
              }
            },
            { 
              title: '目标对象', 
              dataIndex: 'target',
            },
            { 
              title: '账期', 
              dataIndex: 'month',
              width: 100,
            },
            { 
              title: '金额/数量', 
              dataIndex: 'amount',
              width: 120,
              render: (val: any, record: any) => {
                if (record.action === 'export') {
                  return `${record.count || 0} 条`;
                }
                return val ? `¥${Number(val).toFixed(2)}` : '-';
              }
            },
          ]}
          rowKey="id"
          scroll={{ x: 'max-content' }}
          search={false}
          pagination={{ pageSize: 20 }}
          options={{ density: true }}
        />
      </Drawer>
    </PageContainer>
  );
};

export default SettlementBills;
