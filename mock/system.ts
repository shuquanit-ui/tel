import { Request, Response } from 'express';
import { db } from './db';

export default {
  'GET /api/system/config': (req: Request, res: Response) => {
    res.json({
      success: true,
      data: db.systemConfig,
    });
  },

  'POST /api/system/config': (req: Request, res: Response) => {
    const { title, logo, primaryColor, icp } = req.body;
    db.systemConfig = {
      ...db.systemConfig,
      title: title || db.systemConfig.title,
      logo: logo || db.systemConfig.logo,
      primaryColor: primaryColor || db.systemConfig.primaryColor,
      icp: icp || db.systemConfig.icp,
    };
    res.json({
      success: true,
      data: db.systemConfig,
    });
  },

  'POST /api/system/upload': (req: Request, res: Response) => {
    res.json({
      success: true,
      data: {
        url: 'https://gw.alipayobjects.com/zos/rmsportal/KDpgvguMpGfqaHPjicRK.svg', // 模拟返回一个默认 logo 地址
        name: 'logo.svg',
        status: 'done',
      },
    });
  },
};
