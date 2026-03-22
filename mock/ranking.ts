// 排名配置存储
let rankingConfig = {
  enabled: true,
  showFullName: false,
  showDetailData: true,
};

export default {
  'GET /api/ranking/list': (req: any, res: any) => {
    const { period = 'month' } = req.query;
    
    // 模拟不同周期的排名数据
    const rankings = [
      {
        rank: 1,
        userId: 'user003',
        name: '王五',
        deptName: '上海团队',
        amount: 15680.50,
        cards: 156,
        growth: 23.5,
      },
      {
        rank: 2,
        userId: 'user002',
        name: '李四',
        deptName: '杭州团队',
        amount: 14230.00,
        cards: 142,
        growth: 18.2,
      },
      {
        rank: 3,
        userId: 'user004',
        name: '赵六',
        deptName: '上海团队',
        amount: 12890.75,
        cards: 128,
        growth: 15.8,
      },
      {
        rank: 4,
        userId: 'user005',
        name: '孙七',
        deptName: '杭州团队',
        amount: 11450.00,
        cards: 114,
        growth: 12.3,
      },
      {
        rank: 5,
        userId: 'user006',
        name: '周八',
        deptName: '上海团队',
        amount: 10230.50,
        cards: 102,
        growth: 8.7,
      },
      {
        rank: 6,
        userId: 'user007',
        name: '吴九',
        deptName: '杭州团队',
        amount: 9560.00,
        cards: 95,
        growth: 5.2,
      },
      {
        rank: 7,
        userId: 'user008',
        name: '郑十',
        deptName: '上海团队',
        amount: 8890.25,
        cards: 88,
        growth: 3.1,
      },
      {
        rank: 8,
        userId: 'user009',
        name: '钱十一',
        deptName: '杭州团队',
        amount: 8120.00,
        cards: 81,
        growth: -2.5,
      },
      {
        rank: 9,
        userId: 'user010',
        name: '陈十二',
        deptName: '上海团队',
        amount: 7450.50,
        cards: 74,
        growth: -5.8,
      },
      {
        rank: 10,
        userId: 'user011',
        name: '林十三',
        deptName: '杭州团队',
        amount: 6780.00,
        cards: 67,
        growth: -8.2,
      },
    ];

    // 根据周期调整数据
    let adjustedRankings = rankings;
    if (period === 'quarter') {
      adjustedRankings = rankings.map(item => ({
        ...item,
        amount: item.amount * 3,
        cards: item.cards * 3,
      }));
    } else if (period === 'year') {
      adjustedRankings = rankings.map(item => ({
        ...item,
        amount: item.amount * 12,
        cards: item.cards * 12,
      }));
    }

    res.json({
      success: true,
      data: adjustedRankings,
    });
  },

  'GET /api/admin/ranking-config': (req: any, res: any) => {
    res.json({
      success: true,
      data: rankingConfig,
    });
  },

  'POST /api/admin/ranking-config': (req: any, res: any) => {
    // 保存配置
    rankingConfig = { ...rankingConfig, ...req.body };
    res.json({
      success: true,
      message: '配置已保存',
      data: rankingConfig,
    });
  },
};
