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

  type SystemConfig = {
    title?: string;
    logo?: string;
    primaryColor?: string;
    icp?: string;
    watermarkEnabled?: boolean;
    watermarkContent?: string;
    watermarkOpacity?: number;
    watermarkDensity?: 'low' | 'medium' | 'high';
    watermarkVariables?: string[];
    archivedMonthPolicy?: 'auto_unarchive' | 'block_backfill';
    secondChargeEnabled?: boolean;
    secondChargeAgentAmount?: number;
    secondChargeSalespersonAmount?: number;
    secondChargeValidDays?: number;
  };

  type SecondChargeRequest = {
    id: number;
    cardId: number;
    cardNo: string;
    userName: string;
    customerPhone?: string | null;
    salespersonName: string;
    submitterUserId: number;
    submitterName: string;
    applicantRole: string;
    agentLv1Id: number;
    agentLv2Id: number;
    agentLv3Id: number;
    agentLv1Name: string;
    agentLv2Name: string;
    agentLv3Name: string;
    agentAmount: number;
    salespersonAmount: number;
    totalAmount: number;
    status: 'pending' | 'returned' | 'approved';
    submitNote?: string | null;
    reviewNote?: string | null;
    submittedAt: string;
    reviewedAt?: string | null;
    reviewedBy?: number | null;
    reviewerName?: string | null;
    approvedMonth?: string | null;
    approvedAt?: string | null;
    salespersonFromCard?: string | null;
    groupNames?: string;
    activatedAt?: string;
  };

  type SecondChargeMonthlySummary = {
    month: string;
    recordCount: number;
    pendingCount: number;
    returnedCount: number;
    approvedCount: number;
    agentAmount: number;
    salespersonAmount: number;
    totalAmount: number;
  };

  /** 组织成员 */
  type OrgUser = {
    id: string;
    name: string;
    role: 'level1' | 'level2' | 'level3' | 'groupManager';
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
    customerPhone?: string;
    salespersonName?: string;
    groupNames?: string;
    isNewCustomer?: boolean;
    openDate: string;
    hasBroadband: boolean;
    recorderName: string;
    belongL1: string;
    belongL2: string;
    belongL3: string;
    upstreamAmount?: number;
    status: 'active' | 'pending_stop' | 'stopped';
    lifecycleStatus?: 'pending' | 'partial' | 'settled' | 'skipped' | 'pending_upload' | 'pending_settlement' | 'disqualified';
    displayStatus?: 'partial' | 'settled' | 'pending_upload' | 'pending_settlement' | 'disqualified';
    secondChargeId?: number | null;
    secondChargeStatus?: 'pending' | 'returned' | 'approved' | null;
    secondChargeSalespersonName?: string | null;
    secondChargeAgentAmount?: number | null;
    secondChargeSalespersonAmount?: number | null;
    secondChargeSubmitNote?: string | null;
    secondChargeReviewNote?: string | null;
    secondChargeApprovedMonth?: string | null;
    secondChargeApprovedAt?: string | null;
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
