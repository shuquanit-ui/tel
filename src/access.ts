/**
 * @see https://umijs.org/docs/max/access#access
 * */
export default function access(
  initialState: { currentUser?: API.CurrentUser } | undefined,
) {
  const { currentUser } = initialState ?? {};
  const menus = currentUser?.permissions?.menus || [];

  return {
    canAdmin: currentUser && currentUser.role === 'admin',
    canShowWorkbench: menus.includes('workbench'),
    canShowOrganization: menus.includes('organization'),
    canShowSettlement: menus.includes('settlement'),
    canShowLedger: menus.includes('ledger'),
    canShowAudit: menus.includes('audit'),
    canShowAdmin: menus.includes('admin'),
  };
}
