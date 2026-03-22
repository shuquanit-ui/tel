/**
 * @see https://umijs.org/docs/max/access#access
 * */
export default function access(
  initialState: { currentUser?: API.CurrentUser } | undefined,
) {
  const { currentUser } = initialState ?? {};
  const permissions = currentUser?.permissions || { menus: [], actions: [] };
  const { menus = [], actions = [] } = permissions;

  return {
    canAdmin: currentUser && currentUser.role === 'admin',
    // 菜单级可见性
    canShowWorkbench: menus.includes('workbench'),
    canShowOrganization: menus.includes('organization'),
    canShowSettlement: menus.includes('settlement'),
    canShowSettlementConfig: menus.includes('settlement_config') || currentUser?.role === 'admin',
    canShowSettlementMonthly: menus.includes('settlement_monthly') || currentUser?.role === 'admin',
    canShowSettlementBills: menus.includes('settlement_bills') || currentUser?.role === 'settlement' || !!currentUser,
    canShowLedger: menus.includes('ledger'),
    canShowAudit: menus.includes('audit'),
    canShowAdmin: menus.includes('admin'),

    // 功能级颗粒度权限
    canCardEntry: actions.includes('card_entry') || currentUser?.role === 'admin',
    canCardDelete: actions.includes('card_delete') || currentUser?.role === 'admin',
    canSettleExecute: actions.includes('settle_execute') || currentUser?.role === 'admin',
    canSettleArchive: actions.includes('settle_archive') || currentUser?.role === 'admin',
    canSettleConfig: actions.includes('settle_config') || currentUser?.role === 'admin',
    canDataExport: actions.includes('data_export') || currentUser?.role === 'admin',
    canAgentManage: actions.includes('agent_manage') || currentUser?.role === 'admin',
    canPermManage: actions.includes('perm_manage') || currentUser?.role === 'admin',
  };
}
