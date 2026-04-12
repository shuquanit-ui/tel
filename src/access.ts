/**
 * @see https://umijs.org/docs/max/access#access
 */
const ROLE_MENU_FALLBACK: Record<string, string[]> = {
  admin: [
    'workbench',
    'organization',
    'organization_users',
    'settlement',
    'settlement_config',
    'settlement_monthly',
    'settlement_bills',
    'ledger',
    'ledger_list',
    'ledger_entry',
    'audit',
    'audit_business',
    'audit_cards',
    'admin',
    'admin_system_config',
    'admin_account_center',
    'admin_role_permission',
    'admin_ranking_config',
    'ranking_view',
  ],
  level1: [
    'workbench',
    'organization',
    'organization_users',
    'settlement',
    'settlement_bills',
    'ledger',
    'ledger_list',
    'ledger_entry',
  ],
  level2: ['workbench', 'settlement', 'settlement_bills', 'ledger', 'ledger_list', 'ledger_entry'],
  level3: ['workbench', 'settlement_bills', 'ranking_view'],
  groupManager: ['workbench', 'organization', 'organization_users', 'settlement', 'settlement_bills', 'ledger', 'ledger_list', 'admin', 'admin_ranking_config', 'ranking_view'],
};

const ROLE_ACTION_FALLBACK: Record<string, string[]> = {
  admin: [
    'card_entry',
    'card_delete',
    'settle_execute',
    'settle_archive',
    'settle_config',
    'data_export',
    'agent_manage',
    'perm_manage',
  ],
  level1: ['card_entry', 'data_export', 'agent_manage'],
  level2: ['card_entry'],
  level3: [],
  groupManager: ['data_export'],
};

export default function access(
  initialState: { currentUser?: API.CurrentUser } | undefined,
) {
  const { currentUser } = initialState ?? {};
  const role = currentUser?.role || '';
  const permissions = currentUser?.permissions;
  const menus = permissions?.menus?.length ? permissions.menus : ROLE_MENU_FALLBACK[role] || [];
  const actions = permissions?.actions?.length ? permissions.actions : ROLE_ACTION_FALLBACK[role] || [];
  const isAdmin = role === 'admin';
  const hasMenu = (...keys: string[]) => keys.some((key) => menus.includes(key));
  const canSecondChargeSubmit = isAdmin || role === 'level1' || role === 'level2' || role === 'level3';
  const canSecondChargeApprove = isAdmin;

  return {
    canAdmin: isAdmin,
    canShowGuide: !!currentUser,
    canShowWorkbench: hasMenu('workbench'),
    canShowOrganization: hasMenu('organization', 'organization_users'),
    canShowOrganizationUsers: hasMenu('organization_users', 'organization'),
    canShowSettlement: hasMenu('settlement', 'settlement_config', 'settlement_monthly', 'settlement_bills') || canSecondChargeSubmit || canSecondChargeApprove,
    canShowSettlementConfig: hasMenu('settlement_config') || isAdmin,
    canShowSettlementMonthly: hasMenu('settlement_monthly') || isAdmin,
    canShowSettlementBills: hasMenu('settlement_bills') || isAdmin,
    canShowSettlementSecondCharge: canSecondChargeSubmit || canSecondChargeApprove,
    canShowLedger: hasMenu('ledger', 'ledger_list', 'ledger_entry'),
    canShowLedgerList: hasMenu('ledger_list', 'ledger'),
    canShowLedgerEntry: hasMenu('ledger_entry') || actions.includes('card_entry') || isAdmin,
    canShowAudit: hasMenu('audit', 'audit_business', 'audit_cards'),
    canShowAuditBusiness: hasMenu('audit_business'),
    canShowAuditCards: hasMenu('audit_cards'),
    canShowAdmin: hasMenu('admin', 'admin_system_config', 'admin_role_permission', 'admin_ranking_config'),
    canShowAdminSystemConfig: isAdmin && hasMenu('admin_system_config'),
    canShowAdminUserCenter: isAdmin && hasMenu('admin_account_center', 'admin_system_config', 'admin'),
    canShowAdminRolePermission: isAdmin || actions.includes('perm_manage'),
    canShowAdminRankingConfig: (isAdmin || role === 'groupManager') && hasMenu('admin_ranking_config'),
    canShowRankingView: hasMenu('ranking_view') || isAdmin || role === 'level1' || role === 'level2' || role === 'level3' || role === 'groupManager',

    canCardEntry: actions.includes('card_entry') || isAdmin,
    canCardDelete: actions.includes('card_delete') || isAdmin,
    canSettleExecute: actions.includes('settle_execute') || isAdmin,
    canSettleArchive: actions.includes('settle_archive') || isAdmin,
    canSettleConfig: actions.includes('settle_config') || isAdmin,
    canDataExport: actions.includes('data_export') || isAdmin,
    canAgentManage: actions.includes('agent_manage') || isAdmin,
    canPermManage: actions.includes('perm_manage') || isAdmin,
    canSecondChargeSubmit,
    canSecondChargeApprove,
  };
}
