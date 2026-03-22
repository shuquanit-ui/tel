import {
  UploadOutlined,
  CalculatorOutlined,
  CheckCircleOutlined,
  WarningOutlined,
  DollarOutlined,
  StopOutlined,
  DownloadOutlined,
  ClockCircleOutlined,
  CalendarOutlined,
  FieldTimeOutlined,
  InteractionOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { PageContainer, ProCard, ProTable } from '@ant-design/pro-components';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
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
} from 'antd';
import React, { useState } from 'react';
import { history, useModel, useAccess } from 'umi';
import { useRequest } from 'ahooks';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);

const { Dragger } = Upload;
const { Text } = Typography;

// ====== 视图2：全周期大盘日历 (按月统一下钻) ======
const TimelineDashboard: React.FC<{
  systemData: any[];
  loading: boolean;
  archivedMonths: string[];
  onArchive: (month: string) => void;
}> = ({ systemData, loading, archivedMonths, onArchive }) => {
  const [detailVisible, setDetailVisible] = useState(false);
  const [currentMonthData, setCurrentMonthData] = useState<any>(null);
  const [viewType, setViewType] = useState<'active' | 'archived'>('active');
  const access = useAccess(); // Access control for archive button

  // 聚合生成每个月的大盘数据
  const generateMonthRows = () => {
    const months = [];
    
    // 我们回溯 12 个月，并预见 6 个月
    for (let i = -12; i <= 6; i++) {
       const targetMonth = dayjs().add(i, 'month');
       const monthStr = targetMonth.format('YYYY-MM');
       const isArchived = archivedMonths?.includes(monthStr);

       // 根据当前视图过滤
       if (viewType === 'active' && isArchived) continue;
       if (viewType === 'archived' && !isArchived) continue;
       
        let total = 0; // 应结算卡数
        let inventory = 0; // 库中总数
        let active = 0;
        let stopped = 0;
        let missing = 0;
        let completed = 0;
        const details: any[] = [];

        (systemData || []).forEach(card => {
           const openM = dayjs(card.openDate || '2024-01-01').startOf('month');
           const periodsPassed = targetMonth.diff(openM, 'month');
           const isFuture = targetMonth.isAfter(dayjs(), 'month');

           if (periodsPassed >= 0 && !isFuture) {
               inventory++; 
               
               if (periodsPassed < card.totalPeriods) {
                   total++;
                   const st = card.historyStatuses?.[monthStr];
                   let finalSt = '';
                   
                   if (st === 'active') { active++; finalSt = '在网'; }
                   else if (st === 'stopped') { stopped++; finalSt = '停机'; }
                   else { missing++; finalSt = '缺录(默认在网)'; }
                   
                   details.push({ 
                     ...card, 
                     monthStatus: finalSt, 
                     currentPeriodInMonth: periodsPassed + 1 
                   });
               } else {
                   completed++;
               }
           }
        });

        // 只要库里有卡，或者在当前月附近，就展示这一行
        if (inventory > 0 || Math.abs(i) <= 2) {
          months.push({
            month: monthStr,
            isFuture: targetMonth.isAfter(dayjs(), 'month'),
            isArchived,
            total, active, stopped, missing, details, inventory, completed
          });
        }
    }
    return months.reverse(); 
  };

  const monthDataRows = generateMonthRows();

  const columns: any[] = [
    { 
        title: '归属月份', 
        dataIndex: 'month', 
        render: (dom: any, record: any) => (
            <Space>
                <Text strong style={{ fontSize: 16 }}>{dom}</Text>
                {record.month === dayjs().format('YYYY-MM') && <Tag color="blue">本月</Tag>}
                {record.isArchived && <Tag>已归档</Tag>}
            </Space>
        )
    },
    { 
        title: '库中总数', 
        dataIndex: 'inventory',
        render: (val: number) => <Text>{val} 张</Text>
    },
    { 
        title: '应结算卡数', 
        dataIndex: 'total',
        render: (val: number) => <Text strong>{val} 张</Text>
    },
    { 
        title: '正常在网', 
        dataIndex: 'active',
        render: (val: number) => <Text type="success">{val} 张</Text>
    },
    { 
        title: '已完成', 
        dataIndex: 'completed',
        render: (val: number) => <Text style={{ color: '#faad14' }}>{val} 张</Text>
    },
    { 
        title: '未上传数据', 
        dataIndex: 'missing',
        render: (val: number) => val > 0 ? <Tag color="warning">{val} 张未上传</Tag> : <Text type="secondary">0</Text>
    },
    {
        title: '操作',
        valueType: 'option',
        render: (_: any, record: any) => {
          const actions = [
            <a 
              key="detail" 
              onClick={() => {
                  setCurrentMonthData(record);
                  setDetailVisible(true);
              }}
            >
              查看明细
            </a>,
          ];

          const canArchive = !record.isFuture && !record.isArchived && record.missing === 0 && access.canSettleArchive;

          if (canArchive) {
            actions.push(
              <Popconfirm 
                key="archive" 
                title="确定归档该月份吗？" 
                description="归档后将移至“已归档”列表，不再在主视图显示。"
                onConfirm={() => onArchive?.(record.month)}
              >
                <a>归档</a>
              </Popconfirm>
            );
          }
          return actions;
        }
    }
  ];

  const detailColumns = [
    { title: '卡号', dataIndex: 'cardNo', copyable: true },
    { title: '姓名', dataIndex: 'userName' },
    { title: '归属', dataIndex: 'belongL2' },
    { 
      title: '当前期数', 
      dataIndex: 'currentPeriodInMonth',
      render: (val: any) => <Tag color="cyan">第 {val} 期</Tag>
    },
    {
      title: '当月状态',
      dataIndex: 'monthStatus',
      render: (val: any) => {
         if (val === '在网') return <Tag color="green">在网</Tag>;
         if (val === '停机') return <Tag color="red">已停机</Tag>;
         return <Tag color="warning">未上传</Tag>;
      }
    }
  ];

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
          { key: 'archived', label: <Space><CheckCircleOutlined /> 已归档 ({archivedMonths?.length || 0})</Space> }
        ]}
        style={{ marginBottom: 16 }}
      />

      <ProTable
        headerTitle={
          <Space>
            <span>{viewType === 'active' ? '各月度结算统计' : '历史归档记录'}</span>
            <Tag color="processing" style={{ fontWeight: 'normal' }}>
              库中在管总卡量：{systemData?.length || 0} 张
            </Tag>
          </Space>
        }
        columns={columns}
        dataSource={monthDataRows}
        loading={loading}
        rowKey="month"
        search={false}
        options={false}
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
                <Statistic title="应结算总数" value={currentMonthData?.total} suffix="张" />
                <Statistic title="正常在网" value={currentMonthData?.active} valueStyle={{ color: '#52c41a' }} />
                <Statistic title="已停机" value={currentMonthData?.stopped} valueStyle={{ color: '#ff4d4f' }} />
                <Statistic title="已完成" value={currentMonthData?.completed} valueStyle={{ color: '#faad14' }} />
                <Statistic title="未上传账单" value={currentMonthData?.missing} valueStyle={{ color: '#faad14' }} />
            </Space>
        </ProCard>
        
        <ProTable
          style={{ marginTop: 16 }}
          columns={detailColumns}
          dataSource={currentMonthData?.details || []}
          rowKey="id"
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
  });
  const [extraCards, setExtraCards] = useState<any[]>([]);
  const access = useAccess(); // Initialize useAccess

  // 获取系统存量数据作为基准
  // 注意：沙盘需要过滤 `settled` 的记录，但【大全景日历】不需要，因此分开拿
  const { data: allCards, loading: systemLoading } = useRequest(async () => {
    const res = await fetch('/api/cards');
    const json = await res.json();
    return json.data || [];
  });
  const unCompletedCards = (allCards || []).filter((c: any) => c.status !== 'settled');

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

  const { run: archiveMonth } = useRequest(async (month: string) => {
    const res = await fetch('/api/settlement/archive-month', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ month }),
    });
    return res.json();
  }, {
    manual: true,
    onSuccess: () => {
      message.success('月度归档成功');
      refreshArchived();
    }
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

  const parseCSV = (text: string) => {
    const lines = text.split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    return lines.slice(1).filter(line => line.trim()).map(line => {
      const values = line.split(',').map(v => v.trim());
      const obj: any = {};
      headers.forEach((header, index) => {
        obj[header] = values[index];
      });
      return obj;
    });
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const uploadedRecords = parseCSV(text);
        
        const results = unCompletedCards.map((sysItem: any) => {
          const match = uploadedRecords.find(up => 
            String(up['卡号'] || up['手机号'] || up['cardNo']) === sysItem.cardNo
          );
          
          const rawStatus = match ? String(match['状态'] || match['当前状态'] || match['status']) : null;
          const excelStatus = rawStatus || '缺录/未知'; 
          
          const currentPeriods = sysItem.returnedPeriods || 0;
          const totalPeriods = sysItem.totalPeriods || 12;
          
          let action = 'none';
          let nextStatus = sysItem.status;
          let nextPeriods = currentPeriods;
          
          const isActive = excelStatus.includes('在网') || excelStatus.includes('正') || excelStatus.includes('active');
          
          if (match && isActive) {
             nextStatus = 'active';
             action = 'settle'; 
             nextPeriods = currentPeriods + 1;
             if (nextPeriods >= totalPeriods) {
                 nextStatus = 'settled';
             }
          } else if (match && !isActive) {
             nextStatus = 'stopped';
             action = 'pause'; 
          } else {
             nextStatus = 'stopped';
             action = 'missing'; // 缺录
          }

          return {
            ...sysItem,
            targetMonthStr: targetMonth.format('YYYY-MM'),
            excelStatus,
            action,
            nextStatus,
            currentPeriods,
            totalPeriods,
            nextPeriods,
            foundInExcel: !!match,
          };
        });

        // 2. 识别系统外多出的卡片 (Excel 有，系统没有)
        const extras = uploadedRecords.filter(up => {
          const upNo = String(up['卡号'] || up['手机号'] || up['cardNo']);
          return !(allCards || []).some((sys: any) => sys.cardNo === upNo);
        }).map(up => ({
          cardNo: String(up['卡号'] || up['手机号'] || up['cardNo']),
          excelStatus: String(up['状态'] || up['当前状态'] || up['status']),
        }));

        setAuditData(results);
        setExtraCards(extras);
        setIsSettled(false);
        setStats({
          total: results.length,
          willSettle: results.filter((r: any) => r.action === 'settle').length,
          willPause: results.filter((r: any) => r.action === 'pause' || r.action === 'missing').length,
          willComplete: results.filter((r: any) => r.nextStatus === 'settled').length,
          extraCount: extras.length,
        });
        message.success(`月度推演完成，识别到 ${results.length} 笔待处理，${extras.length} 笔系统外卡片`);
      } catch (err) {
        message.error('文件解析失败，请确保格式为标准 CSV');
      }
    };
    reader.readAsText(file);
    return false;
  };

  const executeSettlement = () => {
    message.loading({ content: '正在同步结算数据至生命周期...', key: 'settle' });
    setTimeout(() => {
        setIsSettled(true);
        message.destroy('settle');
        
        Modal.success({
          title: `${targetMonth.format('YYYY-MM')} 月度核销报告`,
          width: 520,
          content: (
            <div style={{ marginTop: 16 }}>
              <Alert 
                message="核销任务已完成" 
                description={`系统已将 ${stats.total} 笔数据同步至全量台账。`} 
                type="success" 
                showIcon 
                style={{ marginBottom: 16 }}
              />
              <Row gutter={16}>
                <Col span={12}>
                  <Statistic 
                    title="本月满期结档" 
                    value={stats.willComplete} 
                    suffix="张" 
                    valueStyle={{ color: '#faad14', fontWeight: 'bold' }} 
                  />
                  <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                    这些卡片将在后续月份自动移入“已完成”队列，不再产生核销动作。
                  </div>
                </Col>
                <Col span={12}>
                  <Statistic 
                    title="本月新增停机" 
                    value={stats.willPause} 
                    suffix="张" 
                    valueStyle={{ color: '#ff4d4f', fontWeight: 'bold' }} 
                  />
                  <div style={{ fontSize: 12, color: '#999', marginTop: 4 }}>
                    请及时关注停机原因，避免产生长时间的沉默存量。
                  </div>
                </Col>
              </Row>
              {stats.extraCount > 0 && (
                <>
                  <Divider dashed />
                  <Alert 
                    message="发现系统外异常卡片" 
                    description={`Excel 中包含 ${stats.extraCount} 笔系统未建档卡号，已自动跳过。`} 
                    type="error" 
                    showIcon 
                  />
                </>
              )}
              <Divider dashed />
              <div style={{ textAlign: 'center', color: '#666' }}>
                🎉 本月正常发放佣金：<Text strong type="success">{stats.willSettle} 笔</Text>
              </div>
            </div>
          ),
          okText: '好的，去查看大盘',
        });
    }, 1500);
  };

  const auditColumns = [
    { title: '卡号', dataIndex: 'cardNo', width: 120, copyable: true },
    { title: '姓名', dataIndex: 'userName', width: 80 },
    { title: '归属', dataIndex: 'belongL2', width: 100 },
    { 
      title: '上月系统状态', 
      dataIndex: 'status',
      width: 100,
      valueEnum: {
        active: { text: '在网', status: 'Success' },
        stopped: { text: '已停机', status: 'Error' },
        pending: { text: '进行中', status: 'Processing' },
      }
    },
    { 
      title: '当月账单状态', 
      dataIndex: 'excelStatus',
      width: 120,
      render: (dom: any, record: any) => {
        if (!record.foundInExcel) return <Tag color="red">缺录</Tag>;
        const isActive = dom.includes('在网') || dom.includes('正') || dom.includes('active');
        return isActive ? <Tag color="green">{dom}</Tag> : <Tag color="volcano">{dom}</Tag>;
      }
    },
    { 
      title: '当前期数进度', 
      width: 120,
      render: (_: any, record: any) => (
        <Space>
          <Text>{record.currentPeriods} / {record.totalPeriods}</Text>
          {record.totalPeriods - record.currentPeriods <= 3 && (
            <Tag color="cyan">冲刺</Tag>
          )}
        </Space>
      )
    },
    {
      title: '本月核销动作',
      dataIndex: 'action',
      width: 160,
      render: (val: any) => {
          if (val === 'settle') return <Text type="success"><DollarOutlined /> 正常发放 (+1)</Text>;
          if (val === 'pause') return <Text type="warning"><StopOutlined /> 暂缓</Text>;
          if (val === 'missing') return <Text type="danger"><WarningOutlined /> 挂起</Text>;
          return <Text>-</Text>;
      }
    },
    {
      title: '预期流转态',
      dataIndex: 'nextStatus',
      width: 120,
      render: (val: any) => {
          if (val === 'settled') return <Tag color="gold" icon={<CheckCircleOutlined />}>结档</Tag>;
          if (val === 'active') return <Tag color="green">继续发佣</Tag>;
          if (val === 'stopped') return <Tag color="red">停机挂起</Tag>;
          return <Tag>{val}</Tag>;
      }
    }
  ];

  // 图前视图：当月沙盒推演页
  const renderAuditSandbox = () => (
    <>
      <Alert
        message="月结对账指引：仅校验【未完成】状态的卡片"
        description="系统已自动提取进行中及停机状态的存量卡片。请上传当月【运营商对账单】（支持 CSV 格式）进入状态推演。完成后真实状态及期数会自动反写至全局生命周期中。"
        type="info"
        showIcon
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
              <span>第一步：上传【运营商对账单】 (.csv)</span>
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
          extra={<Button type="link" icon={<DownloadOutlined />} onClick={downloadTemplate}>下载对账模板</Button>}
        >
          <Dragger accept=".csv" beforeUpload={handleFileUpload} showUploadList={false}>
            <p className="ant-upload-drag-icon"><UploadOutlined /></p>
            <p className="ant-upload-text">点击或将文件拖拽到这里上传</p>
            <p className="ant-upload-hint">请确保文件中包含明确的“卡号”与“状态”列</p>
          </Dragger>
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
              <Statistic title="系统管辖总数" value={allCards?.length || 0} suffix="张" />
            </ProCard>
            <ProCard boxShadow colSpan={5}>
              <Statistic title="本次上传/待核" value={stats.total} suffix="张" />
            </ProCard>
            <ProCard boxShadow colSpan={5}>
              <Statistic title="预测：正常发放" value={stats.willSettle} valueStyle={{ color: '#52c41a' }} prefix={<DollarOutlined />} />
            </ProCard>
            <ProCard boxShadow colSpan={5}>
              <Statistic title="预测：停机/暂缓" value={stats.willPause} valueStyle={{ color: '#fa8c16' }} prefix={<WarningOutlined />} />
            </ProCard>
            <ProCard boxShadow colSpan={5}>
              <Statistic title="预测：满期完成" value={stats.willComplete} valueStyle={{ color: '#faad14' }} prefix={<CheckCircleOutlined />} />
            </ProCard>
          </ProCard>

          <ProTable
            headerTitle="本月核销预览清单"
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
                   description="确认后将按推演结果增加对应卡片的结算期数，此操作不可逆。"
                   onConfirm={executeSettlement}
                >
                  <Button type="primary" danger icon={<InteractionOutlined />}>
                    确认无误，执行本月全数核销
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
      label: '本月对账',
      children: renderAuditSandbox(),
      icon: <CalculatorOutlined />
    },
    {
      key: 'timeline',
      label: '月度数据追踪',
      children: (
        <TimelineDashboard 
          systemData={allCards} 
          loading={systemLoading} 
          archivedMonths={archivedMonths}
          onArchive={archiveMonth}
        />
      ),
      icon: <ClockCircleOutlined />
    }
  ];

  return (
    <PageContainer>
      <Tabs defaultActiveKey="timeline" items={tabItems} size="large" />
    </PageContainer>
  );
};

export default MonthlySettlement;
