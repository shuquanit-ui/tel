export const db = {
  sysUsers: [
    { id: 'admin', name: '超级管理员', role: 'admin', account: 'admin', password: 'ant.design', status: 'enabled', deptName: '系统', teamName: '管理组', parentL1: '系统', parentL2: '系统', createdAt: '2023-01-01', monthCards: 0, yearCards: 0, totalCards: 0 },
    { id: '1', name: '林怀荣', role: 'level2', account: 'linhr', password: 'ant.design', status: 'enabled', deptName: '华东大区', teamName: '上海团队', parentL1: '马云飞', parentL2: '林怀荣', createdAt: '2023-01-15', monthCards: 45, yearCards: 120, totalCards: 340 },
    { id: '2', name: 'Bin', role: 'level2', account: 'bin', password: 'ant.design', status: 'enabled', deptName: '华东大区', teamName: '杭州二团', parentL1: '马云飞', parentL2: 'Bin', createdAt: '2023-03-22', monthCards: 30, yearCards: 90, totalCards: 210 },
    { id: '3', name: '何彬鑫', role: 'level3', account: 'hebx', password: 'ant.design', status: 'enabled', deptName: '华东大区', teamName: '上海团队', parentL1: '马云飞', parentL2: '林怀荣', createdAt: '2023-04-10', monthCards: 12, yearCards: 45, totalCards: 88 },
    { id: '4', name: '刘海斌', role: 'level3', account: 'liuhb', password: 'ant.design', status: 'enabled', deptName: '华东大区', teamName: '上海团队', parentL1: '马云飞', parentL2: '林怀荣', createdAt: '2023-05-01', monthCards: 25, yearCards: 80, totalCards: 156 },
    { id: '9', name: '马云飞', role: 'level1', account: 'mayf', password: 'ant.design', status: 'enabled', deptName: '华东大区', teamName: '总部', parentL1: '董事会', parentL2: '马云飞', createdAt: '2024-03-01', monthCards: 110, yearCards: 350, totalCards: 890 },
  ],
  departments: [
    { 
      id: 'd1', 
      name: '华东大区', 
      managerId: '9', 
      managerName: '马云飞', 
      teamCount: 2, 
      memberCount: 15, 
      activeCount: 15, 
      currentTemplateId: 't1',
      monthCards: 110, 
      yearCards: 350, 
      totalCards: 890,
      teams: [
        { id: 't1-1', name: '上海团队', leaderId: '1', leaderName: '林怀荣', members: ['刘海斌', '维尼熊'], monthCards: 85, yearCards: 240, totalCards: 650 },
        { id: 't1-2', name: '杭州二团', leaderId: '2', leaderName: 'Bin', members: ['石夫党'], monthCards: 35, yearCards: 110, totalCards: 240 },
      ]
    },
  ],
  templates: [
    { id: 't1', name: '标准开卡佣金套餐', scope: 'dept', totalPeriods: 12, upstreamPrice: 100, includeBroadband: true, initialAllocations: [{ role: 'L3', amount: 50 }, { role: 'L2', amount: 30 }], subsequentAllocations: [{ role: 'L3', amount: 5 }, { role: 'L2', amount: 2 }] },
    { id: 't2', name: '六月短效补贴方案', scope: 'dept', totalPeriods: 6, upstreamPrice: 200, includeBroadband: false, initialAllocations: [{ role: 'L3', amount: 100 }], subsequentAllocations: [{ role: 'L3', amount: 20 }] },
  ],
  cards: [
    { 
      id: 'c1', 
      cardNo: '13859298340', 
      userName: '维尼', 
      idCard: '440101***', 
      openDate: '2025-08-01', 
      hasBroadband: true, 
      recorderName: '林怀荣', 
      belongL1: '华东大区', 
      belongL2: '上海团队', 
      status: 'stopped', 
      upstreamAmount: 70, 
      templateId: 't1',
      totalAmount: 70,
      returnedAmount: 0,
      totalPeriods: 12,
      returnedPeriods: 0,
      historyStatuses: {
        '2025-08': 'active',
        '2025-09': 'active',
        '2025-10': 'active',
        '2025-11': 'stopped',
        '2025-12': 'stopped',
        '2026-01': 'active',
        '2026-02': 'active',
      },
      settlementCycles: [
        { period: 1, amount: 5.8, status: 'stopped', date: '2025-09-21' },
      ]
    },
    { 
      id: 'c2', 
      cardNo: '18800000002', 
      userName: '李四', 
      idCard: '440101***', 
      openDate: '2025-10-15', 
      hasBroadband: false, 
      recorderName: '林怀荣', 
      belongL1: '华东大区', 
      belongL2: '上海团队', 
      status: 'active', 
      upstreamAmount: 70, 
      templateId: 't2',
      totalAmount: 70,
      returnedAmount: 10,
      totalPeriods: 6,
      returnedPeriods: 1,
      historyStatuses: {
        '2025-10': 'active',
        '2025-11': 'active',
        '2025-12': 'active',
        '2026-01': 'active',
        '2026-02': 'active',
      },
      settlementCycles: [
        { period: 1, amount: 11.6, status: 'settled', date: '2025-11-15' },
      ]
    },
    { 
      id: 'c3', 
      cardNo: '13988888888', 
      userName: '成功人士', 
      idCard: '440101***', 
      openDate: '2025-11-20', 
      hasBroadband: true, 
      recorderName: '林怀荣', 
      belongL1: '华东大区', 
      belongL2: '上海团队', 
      status: 'settled', 
      upstreamAmount: 120, 
      templateId: 't1',
      totalAmount: 120,
      returnedAmount: 120,
      totalPeriods: 12,
      returnedPeriods: 12,
      historyStatuses: {
        '2025-11': 'active',
        '2025-12': 'active',
        '2026-01': 'active',
        '2026-02': 'active',
        '2026-03': 'active',
      },
      settlementCycles: Array.from({ length: 4 }, (_, i) => ({
        period: i + 1,
        amount: 10,
        status: 'settled',
        date: `2025-${String(i + 11).padStart(2, '0')}-01`
      }))
    },
  ],
  personalOverrides: [
    { id: 'po1', userName: '刘海斌', templateName: '海斌个人专属返佣' }
  ],
  rolePermissions: [
    { role: 'admin', permissions: { menus: ['workbench', 'ledger', 'organization', 'settlement', 'audit', 'admin'], actions: ['user_add', 'user_edit', 'user_delete', 'ledger_export', 'perm_manage'] } },
    { role: 'level1', permissions: { menus: ['workbench', 'ledger', 'organization', 'settlement'], actions: ['user_add', 'user_edit', 'ledger_export'] } },
    { role: 'level2', permissions: { menus: ['workbench', 'ledger', 'organization'], actions: [] } },
    { role: 'level3', permissions: { menus: ['workbench', 'ledger'], actions: [] } },
  ],
  auditLogs: [
    { id: 'l1', type: 'business', action: '系统启动', target: '结算配置', targetId: 'sys_0', operator: 'System', result: '成功', time: '2024-03-21 00:00:00' },
    { id: 'l2', type: 'card', action: '状态修复', target: '卡号: 13955555555', targetId: 'c1', operator: '管理员', result: '成功', time: '2024-03-22 09:00:00' },
  ],
  monthlyArchived: ['2025-11'], // 默认归档一个较早的月份作为演示
};
