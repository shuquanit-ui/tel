import type { Request, Response } from 'express';
import { getCurrentAccount, getSessionId, sessions } from './_session';
import { db } from './db';

const waitTime = (time: number = 100) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, time);
  });
};

/**
 * 获取当前登录用户的权限
 */
const getAccess = (req: Request) => {
  const account = getCurrentAccount(req);
  const user = db.sysUsers.find(u => u.account === account);
  return user?.role || '';
};

export default {
  // 获取当前用户信息
  'GET /api/currentUser': (req: Request, res: Response) => {
    const account = getCurrentAccount(req);
    const user = db.sysUsers.find(u => u.account === account);
    
    // 获取动态权限集
    const permissionEntry = db.rolePermissions.find(p => p.role === user?.role);
    const permissions = permissionEntry ? permissionEntry.permissions : { menus: [], actions: [] };

    if (!user && !getAccess(req)) {
      res.status(401).send({
        data: { isLogin: false },
        errorCode: '401',
        errorMessage: '请先登录！',
        success: true,
      });
      return;
    }
    
    res.send({
      success: true,
      data: {
        ...user,
        userid: user?.id || '00000001',
        avatar: 'https://gw.alipayobjects.com/zos/antfincdn/XAosXuNZyF/BiazfanxmamNRoxxVxka.png',
        access: user?.role === 'admin' ? 'admin' : getAccess(req),
        permissions: permissions,
      },
    });
  },

  // 用户列表管理 (增加层级过滤)
  'GET /api/users': (req: Request, res: Response) => {
    const account = getCurrentAccount(req);
    const user = db.sysUsers.find(u => u.account === account);
    let data = db.sysUsers;
    
    if (user?.role === 'admin') {
       // 超级管理员看全量
       data = db.sysUsers;
    } else if (user?.role === 'level1') {
       // 一级负责人看到该大区所有名录
       data = db.sysUsers.filter(u => u.deptName === user.deptName);
    } else if (user?.role === 'level2') {
       // 二级负责人仅看到该团队及下属三级人员
       data = db.sysUsers.filter(u => u.teamName === user.teamName);
    } else if (user?.role === 'level3') {
       // 三级人员看到自己所在的团队成员 (或者仅看自己)
       data = db.sysUsers.filter(u => u.id === user.id);
    }

    res.json({
      success: true,
      data: data,
      total: data.length
    });
  },

  // 部门数据 (增加层级过滤)
  'GET /api/departments': (req: Request, res: Response) => {
    const account = getCurrentAccount(req);
    const user = db.sysUsers.find(u => u.account === account);
    let data = db.departments;

    if (user?.role === 'level1') {
      // 一级看到自己的大区
      data = db.departments.filter(d => d.name === user.deptName);
    } else if (user?.role === 'level2') {
      // 二级看到所属大区，但可能需要特殊处理展示逻辑
      data = db.departments.filter(d => d.name === user.deptName);
    } else if (user?.role === 'level3') {
        data = [];
    }

    res.json({
      success: true,
      data: data,
    });
  },

  'POST /api/users': (req: Request, res: Response) => {
    const { name, role, account, id, password } = req.body;
    db.sysUsers.unshift({
       id: id || `u${Date.now()}`,
       name,
       role,
       account,
       password: password || 'ant.design',
       status: 'enabled',
       deptName: '华东大区',
       teamName: '上海团队',
       parentL1: '马云飞',
        parentL2: '林怀荣',
        createdAt: new Date().toISOString().split('T')[0],
        monthCards: 0,
        yearCards: 0,
        totalCards: 0,
     });
    res.json({ success: true });
  },

  'PUT /api/users/:id': (req: Request, res: Response) => {
    const { id } = req.params;
    const userIndex = db.sysUsers.findIndex(u => u.id === id);
    if (userIndex > -1) {
       db.sysUsers[userIndex] = { ...db.sysUsers[userIndex], ...req.body };
    }
    res.json({ success: true });
  },

  'DELETE /api/users/:id': (req: Request, res: Response) => {
    const { id } = req.params;
    db.sysUsers = db.sysUsers.filter(u => u.id !== id);
    res.json({ success: true });
  },

  /** 角色权限管理接口 */
  'GET /api/role-permissions': (req: Request, res: Response) => {
    res.json({ success: true, data: db.rolePermissions });
  },

  'PUT /api/role-permissions': (req: Request, res: Response) => {
    const newPermissions = req.body; // Array
    db.rolePermissions = newPermissions;
    res.json({ success: true });
  },

  // 登录鉴权 (支持多个 Session ID)
  'POST /api/login/account': (req: Request, res: Response) => {
    const { password, username, type } = req.body;
    const user = db.sysUsers.find(u => u.account === username);
    
    // 生成或获取 SID
    let sid = getSessionId(req);
    if (!sid) {
      sid = Math.random().toString(36).substring(2) + Date.now();
      res.setHeader('Set-Cookie', `mock_sid=${sid}; Path=/; HttpOnly`);
    }

    const loginSuccess = (account: string, role: string) => {
      sessions[sid!] = account;
      res.send({
        status: 'ok',
        type,
        currentAuthority: role,
      });
    };

    if (user && password === user.password) {
       loginSuccess(user.account, user.role);
       return;
    }
    
    // 兼容逻辑
    if (!user && password === 'ant.design') {
       if (username === 'admin') {
          loginSuccess('admin', 'admin');
          return;
       }
       if (username === 'user') {
          loginSuccess('linhr', 'level2');
          return;
       }
    }

    if (type === 'mobile') {
      loginSuccess('admin', 'admin');
      return;
    }

    res.send({
      status: 'error',
      type,
      currentAuthority: 'guest',
    });
  },

  'POST /api/login/outLogin': (req: Request, res: Response) => {
    const sid = getSessionId(req);
    if (sid) delete sessions[sid];
    res.send({ data: {}, success: true });
  },

  'POST /api/register': (_req: Request, res: Response) => {
    res.send({ status: 'ok', currentAuthority: 'user', success: true });
  },

  'GET /api/500': (_req: Request, res: Response) => {
    res.status(500).send({
      timestamp: 1513932555104,
      status: 500,
      error: 'Error',
      message: 'error',
      path: '/api/error',
    });
  },

  'GET /api/login/captcha': (req: Request, res: Response) => {
    res.send('captcha-txt');
  },
};
