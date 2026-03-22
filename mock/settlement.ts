import { Request, Response } from 'express';
import { db } from './db';
import { getCurrentAccount } from './_session';

const waitTime = (time: number = 100) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, time);
  });
};

const getCurrentUser = (req: Request) => db.sysUsers.find(u => u.account === getCurrentAccount(req));

export default {
  // 部门管理
  'GET /api/departments': (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    let data = db.departments;
    if (user?.role === 'level2') {
      data = db.departments.map(d => ({
        ...d,
        teams: d.teams.filter(t => t.leaderId === user.id)
      })).filter(d => d.teams.length > 0);
    } else if (user?.role === 'level3') {
       data = [];
    }
    res.json({ data, success: true });
  },

  'POST /api/departments': (req: Request, res: Response) => {
    const { name, managerId, managerName } = req.body;
    const newDept = {
      id: `d${Date.now()}`,
      name,
      managerId,
      managerName,
      teamCount: 0,
      memberCount: 1,
      activeCount: 1,
      currentTemplateId: '尚未配置',
      monthCards: 0,
      yearCards: 0,
      totalCards: 0,
      teams: []
    };
    db.departments.push(newDept);
    res.json({ success: true, data: newDept });
  },

  'POST /api/teams': (req: Request, res: Response) => {
    const { managerId, name, leaderId, leaderName } = req.body;
    const targetDept = db.departments.find(d => d.managerId === managerId);
    if (targetDept) {
       targetDept.teams.push({ 
         id: `t${Date.now()}`, 
         name, 
         leaderId, 
         leaderName, 
         members: [],
         monthCards: 0,
         yearCards: 0,
         totalCards: 0,
       });
       targetDept.teamCount++;
       targetDept.memberCount++;
    }
    res.json({ success: true });
  },

  // 卡片台账
  'GET /api/cards': (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    const { userName: searchName } = req.query;
    let data = db.cards;
    
    // 权限过滤
    if (user?.role === 'level2') {
      data = db.cards.filter(c => c.belongL2 === user.teamName);
    } else if (user?.role === 'level3') {
      data = db.cards.filter(c => (c.userName === user.name || c.recorderName === user.name));
    }

    // 搜索过滤
    if (searchName) {
       data = data.filter(c => c.userName.includes(searchName as string) || c.recorderName?.includes(searchName as string));
    }

    res.json({ data, success: true });
  },

  'DELETE /api/cards/:id': (req: Request, res: Response) => {
    const { id } = req.params;
    const user = db.sysUsers.find(u => u.account === getCurrentAccount(req));
    const cardIndex = db.cards.findIndex(c => c.id === id);
    if (cardIndex > -1) {
      const card = db.cards[cardIndex];
      db.cards.splice(cardIndex, 1);
      // 写入审计日志
      db.auditLogs.unshift({
        id: `del_${Date.now()}`,
        type: 'card', 
        action: '物理删除卡片',
        target: `卡号: ${card.cardNo}`,
        targetId: id as string,
        operator: user?.name || '管理员',
        result: '成功',
        time: new Date().toLocaleString(),
      });
      res.json({ success: true });
    } else {
      res.status(404).json({ success: false });
    }
  },

  // 结算规则与模板
  'GET /api/settings/commission-rules': (req: Request, res: Response) => {
    res.json({ data: { firstCommissionAge: 3, depositReleaseAge: 6 }, success: true });
  },

  'PUT /api/departments/:id/template': (req: Request, res: Response) => {
    const { id } = req.params;
    const { currentTemplateId } = req.body;
    const dept = db.departments.find(d => d.id === id);
    if (dept) dept.currentTemplateId = currentTemplateId;
    res.json({ success: true });
  },
  'GET /api/settings/personal-overrides': (req: Request, res: Response) => {
    res.json({ success: true, data: db.personalOverrides, total: db.personalOverrides.length });
  },
  'GET /api/settings/settlement-templates': (req: Request, res: Response) => {
    res.json({ data: db.templates, success: true });
  },

  // 审计日志
  'GET /api/audit/logs': (req: Request, res: Response) => {
    const { type } = req.query;
    let data = db.auditLogs;
    if (type) {
       data = db.auditLogs.filter(l => l.type === type);
    }
    res.json({
      data,
      success: true,
    });
  },

  // 工作台统计
  'GET /api/workbench/stats': (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    // 模拟不同角色的统计数据表现差异
    const baseStats = { pendingTemplates: 12, pendingStopCards: 5, pendingReturns: 8, monthlyAmount: 123456.78, monthlyCards: 45 };
    if (user?.role === 'level2') {
       res.json({ data: { ...baseStats, monthlyAmount: 45678.90, monthlyCards: 32 }, success: true });
    } else if (user?.role === 'level3') {
       res.json({ data: { ...baseStats, monthlyAmount: 1234.56, monthlyCards: 12 }, success: true });
    } else {
       res.json({ data: baseStats, success: true });
    }
  },

  // 工作台待办事项
  'GET /api/workbench/todos': (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    const todos = [
      {
        id: '1',
        title: '2026-02月度结算待处理',
        description: '还有5个代理商未完成结算',
        priority: 'high',
        link: '/settlement/bills',
      },
      {
        id: '2',
        title: '待绑定结算模板',
        description: '12个代理商未绑定结算模板',
        priority: 'normal',
        link: '/settlement/config',
      },
      {
        id: '3',
        title: '异常卡片待处理',
        description: '5张卡片状态异常需要跟进',
        priority: 'high',
        link: '/ledger/list',
      },
    ];
    res.json({ data: todos, success: true });
  },

  // 工作台收益统计
  'GET /api/workbench/earnings': (req: Request, res: Response) => {
    const user = getCurrentUser(req);
    const earnings = {
      currentMonth: 3456.78,
      totalEarnings: 45678.90,
      currentMonthCards: 34,
      lastMonth: 3123.45,
      avgMonth: 3800.50,
      ranking: 5,
      growthRate: 10.7,
    };
    
    // 根据用户角色调整数据
    if (user?.role === 'level2') {
      earnings.ranking = 3;
      earnings.currentMonth = 8900.50;
      earnings.growthRate = 15.3;
    }
    
    res.json({ data: earnings, success: true });
  },

  // 用户层级追溯
  'GET /api/users/hierarchy': (req: Request, res: Response) => {
    const { name } = req.query;
    const user = db.sysUsers.find(u => u.name === name);
    if (!user) {
      return res.json({ success: false, message: '用户不存在' });
    }

    // 构建层级链 (Dept -> Team -> Self)
    const hierarchy = [
      { label: '所属分公司', name: user.deptName },
      { label: '所属核心团队', name: user.teamName },
      { label: '本人', name: user.name, role: user.role }
    ];

    return res.json({
      success: true,
      data: {
        ...user,
        hierarchy,
      }
    });
  },
  'GET /api/settlement/archived-months': (req: Request, res: Response) => {
    res.json({ data: (db as any).monthlyArchived || [], success: true });
  },
  'POST /api/settlement/archive-month': (req: Request, res: Response) => {
    const { month } = req.body;
    if (!(db as any).monthlyArchived) (db as any).monthlyArchived = [];
    if (!(db as any).monthlyArchived.includes(month)) {
      (db as any).monthlyArchived.push(month);
    }
    res.json({ success: true });
  },

  'GET /api/settlement/bills': (req: Request, res: Response) => {
    const dayjs = require('dayjs');
    const user = getCurrentUser(req);
    const { month = dayjs().format('YYYY-MM') } = req.query;
    
    const allCards = db.cards;
    const archivedMonths = db.billArchivedMonths || [];

    // 代理商视角：禁止查看已归档月份及未来月份
    if (user?.role !== 'admin') {
      const isFuture = dayjs(month as string).isAfter(dayjs(), 'month');
      const isArchived = archivedMonths.includes(month as string);
      if (isFuture || isArchived) {
          return res.json({ data: null, success: true, message: isFuture ? '暂无后续账单' : '该账期已归档' });
      }
    }
    
    // 如果是 管理员、一级代理 或 二级代理，返回下属列表汇总
    if (user?.role === 'admin' || user?.role === 'level1' || user?.role === 'level2') {
      const agentsMap: Record<string, any> = {};
      
      // 过滤出该角色可见的账号
      let subAgents = db.sysUsers.filter(u => u.role !== 'admin');
      
      if (user.role === 'level1') {
        // 一级代理看该大区所有代理
        subAgents = subAgents.filter(u => u.deptName === user.deptName);
      } else if (user.role === 'level2') {
        // 二级代理看该团队所有代理
        subAgents = subAgents.filter(u => u.teamName === user.teamName);
      }

      const settledList = db.settledRecords[month as string] || [];

      subAgents.forEach(u => {
        agentsMap[u.name] = {
          agentId: u.id,
          agentName: u.name,
          role: u.role,
          deptName: u.role === 'level1' ? u.deptName : u.teamName,
          alipayAccount: u.alipayAccount || null,
          totalCards: 0,
          activeCards: 0,
          stoppedCards: 0,
          abnormalCards: 0,
          commission: 0,
          settleStatus: settledList.includes(u.id) ? 'settled' : 'pending',
        };
      });

      allCards.forEach(card => {
        const recorder = card.recorderName; 
        if (agentsMap[recorder]) {
          agentsMap[recorder].totalCards++;

          const st = (card.historyStatuses as any)?.[month as string];
          if (st === 'active') {
            agentsMap[recorder].activeCards++;
            const template = db.templates.find(t => t.id === card.templateId);
            const openM = dayjs(card.openDate).startOf('month');
            const targetM = dayjs(month as string).startOf('month');
            const diff = targetM.diff(openM, 'month');
            
            if (template && diff >= 0 && diff < card.totalPeriods) {
              const allocation = diff === 0 ? template.initialAllocations : template.subsequentAllocations;
              const roleKey = agentsMap[recorder].role === 'level2' ? 'L2' : 'L3';
              const amount = allocation.find((a: any) => a.role === roleKey)?.amount || 10;
              agentsMap[recorder].commission += amount;
            }
          } else if (st === 'stopped') {
            agentsMap[recorder].abnormalCards++;
          }
        }
      });

      const { agentName, deptName, settleStatus } = req.query;

      let result = Object.values(agentsMap);

      // 模拟筛选逻辑
      if (agentName) {
        result = result.filter(a => a.agentName.includes(agentName as string));
      }
      if (deptName) {
        // 穿透式筛选：匹配一级部门 (deptName) 或 二级团队 (teamName)
        result = result.filter(a => {
            const userRef = db.sysUsers.find(u => u.id === a.agentId);
            return userRef?.deptName.includes(deptName as string) || userRef?.teamName.includes(deptName as string);
        });
      }
      if (settleStatus) {
        result = result.filter(a => a.settleStatus === settleStatus);
      }

      return res.json({ data: result, success: true });
    } else {
      // 三级代理 仅返回个人汇总
      const myCards = allCards.filter(c => c.recorderName === user?.name);
      let totalCommission = 0;
      let activeCount = 0;
      let stoppedCount = 0;
      
      const settledList = db.settledRecords[month as string] || [];
      const isSettled = settledList.includes(user?.id || '');

      myCards.forEach(card => {
        const st = (card.historyStatuses as any)?.[month as string];
        if (st === 'active') {
          activeCount++;
          const template = db.templates.find(t => t.id === card.templateId);
          const openM = dayjs(card.openDate).startOf('month');
          const targetM = dayjs(month as string).startOf('month');
          const diff = targetM.diff(openM, 'month');
          if (template && diff >= 0 && diff < card.totalPeriods) {
             const allocation = (diff === 0 ? template.initialAllocations : template.subsequentAllocations) as any;
             const roleKey = user?.role === 'level2' ? 'L2' : 'L3';
             const amount = allocation.find((a: any) => a.role === roleKey)?.amount || 10;
             totalCommission += amount;
          }
        } else if (st === 'stopped') {
          stoppedCount++;
        }
      });

      return res.json({ 
        data: {
          month: month as string,
          totalCards: myCards.length,
          activeCount,
          stoppedCount,
          totalCommission,
          settleStatus: isSettled ? 'settled' : 'pending',
        }, 
        success: true 
      });
    }
  },
  'GET /api/settlement/bill-detail': (req: Request, res: Response) => {
    const { agentId, month } = req.query;
    // 模拟数据
    res.json({
        success: true,
        data: [
            { id: 'cd1', cardNo: '13859298340', userName: '维尼', period: 3, type: 'subsequent', amount: 10.00 },
            { id: 'cd2', cardNo: '18800000002', userName: '李四', period: 5, type: 'subsequent', amount: 4.00 },
        ]
    });
  },
  
  'GET /api/settlement/bill-summary-list': (req: Request, res: Response) => {
    const dayjs = require('dayjs');
    const user = getCurrentUser(req);
    const archivedMonths = db.billArchivedMonths || [];
    
    // 生成过去一年的月份
    const months = [];
    for (let i = 0; i < 12; i++) {
        const m = dayjs().subtract(i, 'month').format('YYYY-MM');
        
        // 模拟数据
        const isFuture = dayjs(m).isAfter(dayjs(), 'month');
        const isArchived = archivedMonths.includes(m);
        
        // 如果管理员还没“上传” (模拟：如果是当月以后或特定月份，标记为未上传)
        // 用户要求：若管理员没上传，代理商看不见。
        const isUploaded = !isFuture && m !== dayjs().add(1, 'month').format('YYYY-MM'); 
        
        if (user?.role !== 'admin' && (!isUploaded || isArchived)) {
            // 代理商不看未来、未上传或已归档 (用户说已归档不要显示了)
            // 注意：用户原话是“如果都归档了，代理那里不要显示了，就显示当前暂无未结算完成的账单”
            // 这意味着列表页可能为空。
            continue;
        }

        months.push({
            month: m,
            totalCards: 3,
            settleCards: 3,
            activeCount: isArchived ? 3 : 1,
            abnormalCount: isArchived ? 0 : (m === '2026-03' ? 1 : 0),
            pendingAgentCount: isArchived ? 0 : (m === dayjs().format('YYYY-MM') ? 2 : 0),
            completedCount: isArchived ? 3 : 0,
            unuploadedCount: m === '2026-03' ? 2 : 0,
            status: isArchived ? 'archived' : 'processing',
            isUploaded,
        });
    }
    
    return res.json({ data: months, success: true });
  },

  'POST /api/settlement/mark-settled': (req: Request, res: Response) => {
    const { agentId, month } = req.body;
    if (!db.settledRecords[month]) {
      db.settledRecords[month] = [];
    }
    if (!db.settledRecords[month].includes(agentId)) {
        db.settledRecords[month].push(agentId);
    }
    res.json({ success: true, message: '结算成功' });
  },

  'GET /api/settlement/bill-archived-months': (req: Request, res: Response) => {
      res.json({ data: db.billArchivedMonths || [], success: true });
  },

  'POST /api/settlement/archive-month-bills': (req: Request, res: Response) => {
      const { month } = req.body;
      if (!db.billArchivedMonths) db.billArchivedMonths = [];
      if (!db.billArchivedMonths.includes(month)) {
          db.billArchivedMonths.push(month);
      }
      res.json({ success: true });
  },
};
