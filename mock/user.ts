import type { Request, Response } from 'express';

const waitTime = (time: number = 100) => {
  return new Promise((resolve) => {
    setTimeout(() => {
      resolve(true);
    }, time);
  });
};

async function getFakeCaptcha(_req: Request, res: Response) {
  await waitTime(2000);
  return res.json('captcha-xxx');
}

const { ANT_DESIGN_PRO_ONLY_DO_NOT_USE_IN_YOUR_PRODUCTION } = process.env;

/**
 * 当前用户的权限，如果为空代表没登录
 * current user access， if is '', user need login
 * 如果是 pro 的预览，默认是有权限的
 */
let access =
  ANT_DESIGN_PRO_ONLY_DO_NOT_USE_IN_YOUR_PRODUCTION === 'site' ? 'admin' : '';

const getAccess = () => {
  return access;
};

let sysUsers = [
  { id: '1', name: '林怀荣', role: 'level1', account: 'linhr', status: 'enabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2023-01-15' },
  { id: '2', name: 'Bin', role: 'level2', account: 'bin', status: 'enabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2023-03-22' },
  { id: '3', name: '何彬鑫', role: 'level2', account: 'hebx', status: 'enabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2023-04-10' },
  { id: '4', name: '刘海斌', role: 'level3', account: 'liuhb', status: 'enabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2023-05-01' },
  { id: '5', name: '石夫党', role: 'level3', account: 'shifd', status: 'disabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2023-06-12' },
  { id: '6', name: '维尼熊', role: 'level3', account: 'weini', status: 'enabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2023-08-20' },
  { id: '7', name: '王大锤', role: 'level2', account: 'wangdc', status: 'enabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2024-01-05' },
  { id: '8', name: '李小龙', role: 'level3', account: 'lixl', status: 'disabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2024-02-18' },
  { id: '9', name: '马云飞', role: 'level1', account: 'mayf', status: 'enabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2024-03-01' },
  { id: '10', name: '赵四', role: 'level3', account: 'zhaos', status: 'enabled', deptName: '华东大区', teamName: '上海团队', createdAt: '2024-03-15' },
];

// 代码中会兼容本地 service mock 以及部署站点的静态数据
export default {
  // 支持值为 Object 和 Array
  'GET /api/currentUser': (_req: Request, res: Response) => {
    if (!getAccess()) {
      res.status(401).send({
        data: {
          isLogin: false,
        },
        errorCode: '401',
        errorMessage: '请先登录！',
        success: true,
      });
      return;
    }
    res.send({
      success: true,
      data: {
        name: 'Serati Ma',
        avatar:
          'https://gw.alipayobjects.com/zos/antfincdn/XAosXuNZyF/BiazfanxmamNRoxxVxka.png',
        userid: '00000001',
        email: 'antdesign@alipay.com',
        signature: '海纳百川，有容乃大',
        title: '交互专家',
        group: '蚂蚁金服－某某某事业群－某某平台部－某某技术部－UED',
        tags: [
          {
            key: '0',
            label: '很有想法的',
          },
          {
            key: '1',
            label: '专注设计',
          },
          {
            key: '2',
            label: '辣~',
          },
          {
            key: '3',
            label: '大长腿',
          },
          {
            key: '4',
            label: '川妹子',
          },
          {
            key: '5',
            label: '海纳百川',
          },
        ],
        notifyCount: 12,
        unreadCount: 11,
        country: 'China',
        access: getAccess(),
        geographic: {
          province: {
            label: '浙江省',
            key: '330000',
          },
          city: {
            label: '杭州市',
            key: '330100',
          },
        },
        address: '西湖区工专路 77 号',
        phone: '0752-268888888',
      },
    });
  },
  // GET POST 可省略
  'GET /api/users': (req: Request, res: Response) => {
    res.json({
      success: true,
      data: sysUsers,
      total: sysUsers.length
    });
  },
  'POST /api/users': (req: Request, res: Response) => {
    const { name, role, account, id } = req.body;
    sysUsers.unshift({
       id: id || `u${Date.now()}`,
       name,
       role,
       account,
       status: 'enabled',
       deptName: '华东大区',
       teamName: '上海团队',
       createdAt: new Date().toISOString().split('T')[0]
    });
    res.json({ success: true });
  },
  'PUT /api/users/:id': (req: Request, res: Response) => {
    const { id } = req.params;
    const userIndex = sysUsers.findIndex(u => u.id === id);
    if (userIndex > -1) {
       sysUsers[userIndex] = { ...sysUsers[userIndex], ...req.body };
    }
    res.json({ success: true });
  },
  'DELETE /api/users/:id': (req: Request, res: Response) => {
    const { id } = req.params;
    sysUsers = sysUsers.filter(u => u.id !== id);
    res.json({ success: true });
  },
  'POST /api/login/account': (req: Request, res: Response) => {
    const { password, username, type } = req.body;
    if (password === 'ant.design' && username === 'admin') {
      res.send({
        status: 'ok',
        type,
        currentAuthority: 'admin',
      });
      access = 'admin';
      return;
    }
    if (password === 'ant.design' && username === 'user') {
      res.send({
        status: 'ok',
        type,
        currentAuthority: 'user',
      });
      access = 'user';
      return;
    }
    if (type === 'mobile') {
      res.send({
        status: 'ok',
        type,
        currentAuthority: 'admin',
      });
      access = 'admin';
      return;
    }

    res.send({
      status: 'error',
      type,
      currentAuthority: 'guest',
    });
    access = 'guest';
  },
  'POST /api/login/outLogin': (_req: Request, res: Response) => {
    access = '';
    res.send({ data: {}, success: true });
  },
  'POST /api/register': (_req: Request, res: Response) => {
    res.send({ status: 'ok', currentAuthority: 'user', success: true });
  },
  'GET /api/500': (_req: Request, res: Response) => {
    res.status(500).send({
      timestamp: 1513932555104,
      status: 500,
      error: 'error',
      message: 'error',
      path: '/base/category/list',
    });
  },
  'GET /api/404': (_req: Request, res: Response) => {
    res.status(404).send({
      timestamp: 1513932643431,
      status: 404,
      error: 'Not Found',
      message: 'No message available',
      path: '/base/category/list/2121212',
    });
  },
  'GET /api/403': (_req: Request, res: Response) => {
    res.status(403).send({
      timestamp: 1513932555104,
      status: 403,
      error: 'Forbidden',
      message: 'Forbidden',
      path: '/base/category/list',
    });
  },
  'GET /api/401': (_req: Request, res: Response) => {
    res.status(401).send({
      timestamp: 1513932555104,
      status: 401,
      error: 'Unauthorized',
      message: 'Unauthorized',
      path: '/base/category/list',
    });
  },

  'GET  /api/login/captcha': getFakeCaptcha,
};
