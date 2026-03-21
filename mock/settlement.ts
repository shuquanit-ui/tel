import { Request, Response } from 'express';

const waitTime = (time: number = 100) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, time);
  });
};

let departments = [
  { 
    id: 'd1', 
    name: '华东大区', 
    managerId: '9', 
    managerName: '马云飞', 
    teamCount: 2, 
    memberCount: 15, 
    activeCount: 15, 
    currentTemplateId: 't1',
    teams: [
      { id: 't1-1', name: '上海一团', leaderId: '1', leaderName: '林怀荣', members: ['刘海斌', '维尼熊'] },
      { id: 't1-2', name: '杭州二团', leaderId: '2', leaderName: 'Bin', members: ['石夫党'] },
    ]
  },
];

let templates = [
  {
    id: 't1',
    name: '标准开卡佣金套餐',
    scope: 'dept',
    totalPeriods: 12,
    upstreamPrice: 100,
    includeBroadband: true,
    initialAllocations: [
      { role: 'L3', amount: 50 },
      { role: 'L2', amount: 30 }
    ],
    subsequentAllocations: [
      { role: 'L3', amount: 5 },
      { role: 'L2', amount: 2 }
    ]
  },
  {
    id: 't2',
    name: '二级总代渠道特别包',
    scope: 'dept',
    totalPeriods: 6,
    upstreamPrice: 150,
    includeBroadband: false,
    initialAllocations: [
      { role: 'L2', amount: 80 }
    ],
    subsequentAllocations: [
      { role: 'L2', amount: 10 }
    ]
  },
  {
    id: 't3',
    name: '海斌个人专属返佣',
    scope: 'personal',
    totalPeriods: 24,
    upstreamPrice: 80,
    includeBroadband: true,
    initialAllocations: [
      { role: 'L3', amount: 120 }
    ],
    subsequentAllocations: [
      { role: 'L3', amount: 15 }
    ]
  }
];

let personalOverrides = [
  { id: 'po1', userName: '刘海斌', templateName: '海斌个人专属返佣' }
];

export default {
  // 部门管理
  'GET /api/departments': (req: Request, res: Response) => {
    res.json({
      data: departments,
      success: true,
    });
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
      teams: []
    };
    departments.push(newDept);
    res.json({ success: true, data: newDept });
  },

  'POST /api/teams': (req: Request, res: Response) => {
    const { managerId, name, leaderId, leaderName } = req.body;
    // Auto-associate by looking for the department headed by managerId
    const targetDept = departments.find(d => d.managerId === managerId);
    if (targetDept) {
       targetDept.teams.push({
         id: `t${Date.now()}`,
         name,
         leaderId,
         leaderName,
         members: []
       });
       targetDept.teamCount++;
       targetDept.memberCount++;
    }
    res.json({ success: true });
  },

  'POST /api/members': (req: Request, res: Response) => {
    const { leaderId, memberName } = req.body;
    // Auto-associate member to the team headed by leaderId
    departments.forEach(d => {
       const team = d.teams.find(t => t.leaderId === leaderId);
       if (team) {
         team.members.push(memberName);
         d.memberCount++;
       }
    });
    res.json({ success: true });
  },

  // 卡片台账
  'GET /api/cards': (req: Request, res: Response) => {
    res.json({
      data: [
        { id: 'c1', cardNo: '13800138000', userName: '刘海斌', idCard: '440101***', openDate: '2024-03-01', hasBroadband: true, recorderName: '林怀荣', belongL1: '华东大区', belongL2: '上海团队', belongL3: '浦东', status: 'active' },
        { id: 'c2', cardNo: '13912345678', userName: '维尼熊', idCard: '440101***', openDate: '2024-03-15', hasBroadband: false, recorderName: 'Bin', belongL1: '华东大区', belongL2: '上海团队', belongL3: '徐汇', status: 'active' },
      ],
      success: true,
    });
  },

  // 结算规则与模板
  'GET /api/settings/commission-rules': (req: Request, res: Response) => {
    res.json({
      data: { firstCommissionAge: 3, depositReleaseAge: 6 },
      success: true,
    });
  },

  'PUT /api/departments/:id/template': (req: Request, res: Response) => {
    const { id } = req.params;
    const { currentTemplateId } = req.body;
    const dept = departments.find(d => d.id === id);
    if (dept) dept.currentTemplateId = currentTemplateId;
    res.json({ success: true });
  },
  'GET /api/settings/personal-overrides': (req: Request, res: Response) => {
    res.json({ success: true, data: personalOverrides, total: personalOverrides.length });
  },
  'POST /api/settings/personal-overrides': (req: Request, res: Response) => {
    personalOverrides.unshift({ id: `po${Date.now()}`, ...req.body });
    res.json({ success: true });
  },
  'PUT /api/settings/personal-overrides/:id': (req: Request, res: Response) => {
    const { id } = req.params;
    const index = personalOverrides.findIndex(p => p.id === id);
    if (index > -1) personalOverrides[index] = { ...personalOverrides[index], ...req.body };
    res.json({ success: true });
  },
  'DELETE /api/settings/personal-overrides/:id': (req: Request, res: Response) => {
    const { id } = req.params;
    personalOverrides = personalOverrides.filter(p => p.id !== id);
    res.json({ success: true });
  },
  'GET /api/settings/settlement-templates': (req: Request, res: Response) => {
    res.json({
      data: templates,
      success: true,
    });
  },

  // 审计日志
  'GET /api/audit/logs': (req: Request, res: Response) => {
    res.json({
      data: [
        { id: 'l1', action: '修改规则', target: '结算配置', targetId: 'rule_1', operator: 'Admin', result: '成功', time: '2024-03-21 12:00:00' },
      ],
      success: true,
    });
  },

  // 工作台统计
  'GET /api/workbench/stats': (req: Request, res: Response) => {
    res.json({
      data: {
        pendingTemplates: 12,
        pendingStopCards: 5,
        pendingReturns: 8,
        monthlyAmount: 123456.78,
      },
      success: true,
    });
  },
};
