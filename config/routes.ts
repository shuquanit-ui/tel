/**
 * @name umi 的路由配置
 */
export default [
  {
    path: '/user',
    layout: false,
    routes: [
      {
        name: 'login',
        path: '/user/login',
        component: './user/login',
      },
    ],
  },
  {
    path: '/account',
    hideInMenu: true,
    routes: [
      {
        path: '/account/center',
        component: './Account/Center',
      },
      {
        path: '/account/settings',
        redirect: '/account/center',
      },
    ],
  },
  {
    path: '/workbench',
    name: '工作台',
    icon: 'dashboard',
    access: 'canShowWorkbench',
    component: './Workbench',
  },
  {
    path: '/guide',
    name: '操作指南',
    icon: 'book',
    access: 'canShowGuide',
    component: './Guide',
  },
  {
    path: '/ranking',
    name: '团队排名',
    icon: 'team',
    access: 'canShowRankingView',
    component: './Ranking',
    hideInMenu: true,
  },
  {
    path: '/organization',
    name: '组织管理',
    icon: 'team',
    access: 'canShowOrganization',
    component: './Organization',
  },
  {
    path: '/settlement',
    name: '结算管理',
    icon: 'payCircle',
    access: 'canShowSettlement',
    routes: [
      {
        path: '/settlement/config',
        name: '结算配置',
        access: 'canShowSettlementConfig',
        component: './Settlement/Config',
      },
      {
        path: '/settlement/monthly',
        name: '月结对账',
        access: 'canShowSettlementMonthly',
        component: './Settlement/Monthly',
      },
      {
        path: '/settlement/bills',
        name: '结算账单',
        access: 'canShowSettlementBills',
        component: './Settlement/Bills',
      },
      {
        path: '/settlement/second-charge',
        name: '二充管理',
        access: 'canShowSettlementSecondCharge',
        component: './Settlement/SecondCharge',
      },
    ],
  },
   {
    path: '/ledger',
    name: '台账管理',
    icon: 'table',
    access: 'canShowLedger',
    routes: [
      {
        path: '/ledger',
        redirect: '/ledger/list',
      },
      {
        path: '/ledger/list',
        name: '台账列表',
        access: 'canShowLedgerList',
        component: './Ledger',
      },
      {
        path: '/ledger/entry',
        name: '卡片录入',
        access: 'canShowLedgerEntry',
        component: './Ledger/Entry',
      },
    ],
  },
  {
    path: '/audit',
    name: '审计中心',
    icon: 'audit',
    access: 'canShowAudit',
    routes: [
      {
        path: '/audit',
        redirect: '/audit/business',
      },
      {
        path: '/audit/business',
        name: '业务操作日志',
        access: 'canShowAuditBusiness',
        component: './Audit',
      },
      {
        path: '/audit/cards',
        name: '卡片专项日志',
        access: 'canShowAuditCards',
        component: './Audit',
      },
    ],
  },
  {
    path: '/admin',
    name: '系统管理',
    icon: 'setting',
    access: 'canShowAdmin',
    routes: [
      {
        path: '/admin/system-config',
        name: '系统配置',
        access: 'canShowAdminSystemConfig',
        component: './Admin/SystemConfig',
      },
      {
        path: '/admin/account-center',
        name: '用户中心',
        access: 'canShowAdminUserCenter',
        component: './Admin/AccountCenter',
      },
      {
        path: '/admin/role-permission',
        name: '权限配置',
        access: 'canShowAdminRolePermission',
        component: './Admin/RolePermission',
      },
      {
        path: '/admin/ranking-config',
        name: '排名配置',
        access: 'canShowAdminRankingConfig',
        component: './Admin/RankingConfig',
      },
      {
        path: '/admin/ranking-view',
        name: '团队排名',
        access: 'canShowRankingView',
        component: './Ranking',
      },
      {
        path: '/admin/sub-page',
        name: '管理概览',
        component: './Admin',
      },
    ],
  },
  {
    path: '/',
    redirect: '/workbench',
  },
  {
    component: '404',
    path: '*',
  },
];
