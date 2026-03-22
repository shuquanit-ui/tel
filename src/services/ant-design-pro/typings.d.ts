declare namespace API {
  type CurrentUser = {
    name?: string;
    avatar?: string;
    userid?: string;
    email?: string;
    signature?: string;
    title?: string;
    group?: string;
    tags?: { key?: string; label?: string }[];
    notifyCount?: number;
    unreadCount?: number;
    country?: string;
    access?: string;
    geographic?: {
      province?: { label?: string; key?: string };
      city?: { label?: string; key?: string };
    };
    address?: string;
    phone?: string;
    role?: string;
    permissions?: {
      menus: string[];
      actions: string[];
    };
  };

  /** 组织成员 */
  type OrgUser = {
    id: string;
    name: string;
    role: 'level1' | 'level2' | 'level3';
    account: string;
    status: 'enabled' | 'disabled';
    parentL1?: string;
    parentL2?: string;
    createdAt: string;
  };

  /** 部门 */
  type Department = {
    id: string;
    name: string;
    managerName: string;
    teamCount: number;
    memberCount: number;
    activeCount: number;
    currentTemplateId: string;
  };

  /** 卡片 */
  type CardItem = {
    id: string;
    cardNo: string;
    userName: string;
    idCard: string;
    openDate: string;
    hasBroadband: boolean;
    recorderName: string;
    belongL1: string;
    belongL2: string;
    belongL3: string;
    upstreamAmount?: number;
    status: 'active' | 'pending_stop' | 'stopped';
  };

  /** 结算模板 */
  type SettlementTemplate = {
    id: string;
    name: string;
    scope: string;
    totalPeriods: number;
    upstreamPrice: number;
    includeBroadband: boolean;
    initialAllocations: Allocation[];
    subsequentAllocations: Allocation[];
  };

  type Allocation = {
    role: string;
    amount: number;
  };

  /** 操作日志 */
  type AuditLog = {
    id: string;
    action: string;
    target: string;
    targetId: string;
    operator: string;
    result: string;
    time: string;
    diff?: any;
  };
}
