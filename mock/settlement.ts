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
    const baseStats = { pendingTemplates: 12, pendingStopCards: 5, pendingReturns: 8, monthlyAmount: 123456.78 };
    if (user?.role === 'level2') {
       res.json({ data: { ...baseStats, monthlyAmount: 45678.90 }, success: true });
    } else if (user?.role === 'level3') {
       res.json({ data: { ...baseStats, monthlyAmount: 1234.56 }, success: true });
    } else {
       res.json({ data: baseStats, success: true });
    }
  },

  // 用户层级追溯
  'GET /api/users/hierarchy': (req: Request, res: Response) => {
    const { name } = req.query;
    const user = db.sysUsers.find(u => u.name === name);
    if (!user) {
      return res.json({ success: false, message: '用户不存在' });
    }

    // 构建层级链 (L1 -> L2 -> Team -> Self)
    const hierarchy = [];
    if (user.parentL1 && user.parentL1 !== '董事会' && user.parentL1 !== '系统') {
      hierarchy.push({ label: '一级主管', name: user.parentL1 });
    }
    if (user.parentL2 && user.parentL2 !== user.name) {
      hierarchy.push({ label: '二级主管', name: user.parentL2 });
    }
    hierarchy.push({ label: '所属核心团队', name: user.teamName });
    hierarchy.push({ label: '本人', name: user.name, role: user.role });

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
    // 辅助库导入假设 (实际在 umi mock 环境中推荐直接使用或 dayjs)
    const dayjs = require('dayjs');
    const user = getCurrentUser(req);
    const { month = dayjs().format('YYYY-MM') } = req.query;
    
    const allCards = db.cards;
    
    if (user?.role === 'admin') {
      const agentsMap: Record<string, any> = {};
      
      db.sysUsers.filter(u => u.role !== 'admin').forEach(u => {
        agentsMap[u.name] = {
          agentId: u.id,
          agentName: u.name,
          role: u.role,
          deptName: u.deptName,
          totalCards: 0,
          activeCards: 0,
          stoppedCards: 0,
          commission: 0,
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
            agentsMap[recorder].stoppedCards++;
          }
        }
      });

      return res.json({ data: Object.values(agentsMap), success: true });
    } else {
      const myCards = allCards.filter(c => c.recorderName === user?.name);
      let totalCommission = 0;
      let activeCount = 0;
      let stoppedCount = 0;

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
        }, 
        success: true 
      });
    }
  },
};
