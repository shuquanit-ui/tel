import type { Settings as LayoutSettings } from '@ant-design/pro-components';
import type { RequestConfig, RunTimeLayoutConfig } from '@umijs/max';
import { history } from '@umijs/max';
import React, { useEffect } from 'react';
import { Avatar, Space, message } from 'antd';
import {
  AvatarDropdown,
  AvatarName,
  Footer,
  Question,
} from '@/components';
import { currentUser as queryCurrentUser } from '@/services/ant-design-pro/api';
import defaultSettings from '../config/defaultSettings';
import { errorConfig } from './requestErrorConfig';

const loginPath = '/user/login';

const AVATAR_COLORS = ['#1677ff', '#13a8a8', '#722ed1', '#d46b08', '#cf1322', '#389e0d', '#1d39c4', '#531dab'];

const getAvatarText = (name?: string) => {
  if (!name) return '用户';
  const trimmed = name.trim();
  if (!trimmed) return '用户';
  return trimmed.length <= 2 ? trimmed : trimmed.slice(-2);
};

const getAvatarColor = (name?: string) => {
  const text = name?.trim() || '用户';
  const hash = Array.from(text).reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
};

const resolveAssetUrl = (url?: string) => {
  if (!url) return url;
  if (url.startsWith('/api/system/assets/uploads/')) {
    return url.replace('/api/system/assets/uploads/', '/api/system/assets/');
  }
  if (url.startsWith('/uploads/')) {
    return url.replace('/uploads/', '/api/system/assets/');
  }
  return url;
};

const WATERMARK_DENSITY_MAP = {
  low: { gapX: 220, gapY: 220 },
  medium: { gapX: 160, gapY: 160 },
  high: { gapX: 120, gapY: 120 },
} as const;

const buildWatermarkContent = (systemConfig?: API.SystemConfig, currentUser?: API.CurrentUser) => {
  const values: string[] = [];
  const custom = systemConfig?.watermarkContent?.trim();
  if (custom) values.push(custom);

  const variables = Array.isArray(systemConfig?.watermarkVariables) ? systemConfig?.watermarkVariables : [];
  const now = new Date();
  const timeText = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

  variables.forEach((item) => {
    if (item === 'name' && currentUser?.name) values.push(currentUser.name);
    if (item === 'phone' && currentUser?.phone) values.push(currentUser.phone);
    if (item === 'time') values.push(timeText);
  });

  return values.filter(Boolean).join(' · ') || '内部使用';
};

const CHUNK_RELOAD_KEY = 'tel-frontend:chunk-reload-once';

const isChunkLoadError = (message?: string) => {
  if (!message) return false;
  return /Loading chunk .* failed/i.test(message)
    || /ChunkLoadError/i.test(message)
    || /dynamically imported module/i.test(message)
    || /\.async\.js/i.test(message);
};

const recoverFromChunkError = () => {
  if (typeof window === 'undefined') return;
  const hasReloaded = window.sessionStorage.getItem(CHUNK_RELOAD_KEY);
  if (hasReloaded === '1') return;
  window.sessionStorage.setItem(CHUNK_RELOAD_KEY, '1');
  window.location.reload();
};

const ChunkErrorRecovery: React.FC = () => {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const onError = (event: ErrorEvent) => {
      const target = event.target as HTMLScriptElement | null;
      if (target?.tagName === 'SCRIPT' && target.src?.includes('.async.js')) {
        recoverFromChunkError();
        return;
      }
      if (isChunkLoadError(event.message) || isChunkLoadError(event.error?.message)) {
        recoverFromChunkError();
      }
    };

    const onUnhandledRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message = typeof reason === 'string' ? reason : reason?.message;
      if (isChunkLoadError(message)) {
        recoverFromChunkError();
      }
    };

    window.sessionStorage.removeItem(CHUNK_RELOAD_KEY);
    window.addEventListener('error', onError, true);
    window.addEventListener('unhandledrejection', onUnhandledRejection);

    return () => {
      window.removeEventListener('error', onError, true);
      window.removeEventListener('unhandledrejection', onUnhandledRejection);
    };
  }, []);

  return null;
};

/**
 * @see https://umijs.org/docs/api/runtime-config#getinitialstate
 * */
export async function getInitialState(): Promise<{
  settings?: Partial<LayoutSettings>;
  currentUser?: API.CurrentUser;
  systemConfig?: API.SystemConfig;
  authCheckFailed?: boolean;
  loading?: boolean;
  fetchUserInfo?: () => Promise<API.CurrentUser | undefined>;
}> {
  let authCheckFailed = false;
  const fetchUserInfo = async () => {
    try {
      const msg = await queryCurrentUser({
        skipErrorHandler: true,
      });
      return msg.data;
    } catch (error: any) {
      const status = Number(error?.response?.status || 0);
      const showType = Number(error?.info?.showType || 0);
      if (status === 401 || showType === 9) {
        history.push(loginPath);
        return undefined;
      }
      authCheckFailed = true;
      message.error('登录状态校验失败，请检查后端服务是否正常');
    }
    return undefined;
  };

  // 获取系统全局配置
  const fetchSystemConfig = async () => {
    try {
        const res = await fetch('/api/system/config');
        const json = await res.json();
        return json.data;
    } catch {
        return defaultSettings;
    }
  };

  const systemConfig = await fetchSystemConfig();
  const mergedSettings = {
    ...defaultSettings,
    title: systemConfig?.title || defaultSettings.title,
    logo: resolveAssetUrl(systemConfig?.logo) || defaultSettings.logo,
    colorPrimary: systemConfig?.primaryColor || defaultSettings.colorPrimary,
  };

  // 如果不是登录页面，执行
  const { location } = history;
  if (
    ![loginPath, '/user/register', '/user/register-result'].includes(
      location.pathname,
    )
  ) {
    const currentUser = await fetchUserInfo();
    return {
      fetchUserInfo,
      currentUser,
      systemConfig,
      authCheckFailed,
      settings: mergedSettings as Partial<LayoutSettings>,
    };
  }
  return {
    fetchUserInfo,
    systemConfig,
    authCheckFailed,
    settings: mergedSettings as Partial<LayoutSettings>,
  };
}

// ProLayout 支持的api https://procomponents.ant.design/components/layout
export const layout: RunTimeLayoutConfig = ({
  initialState,
}) => {
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const userName = initialState?.currentUser?.name;
  const avatarText = getAvatarText(userName);
  const avatarColor = getAvatarColor(userName);
  const watermarkDensity = initialState?.systemConfig?.watermarkDensity || 'medium';
  const watermarkGap = WATERMARK_DENSITY_MAP[watermarkDensity];
  return {
    actionsRender: () => (isMobile ? [] : [
      <Question key="doc" />,
    ]),
    avatarProps: {
      src: initialState?.currentUser?.avatar,
      title: <AvatarName />,
      render: () => (
        <AvatarDropdown>
          <Space size={isMobile ? 8 : 10} align="center">
            <Avatar
              src={initialState?.currentUser?.avatar}
              style={{
                backgroundColor: initialState?.currentUser?.avatar ? undefined : avatarColor,
                verticalAlign: 'middle',
                fontWeight: 600,
              }}
            >
              {initialState?.currentUser?.avatar ? undefined : avatarText}
            </Avatar>
            <AvatarName />
          </Space>
        </AvatarDropdown>
      ),
    },
    headerContentRender: false,
    waterMarkProps:
      initialState?.systemConfig?.watermarkEnabled === false
        ? undefined
        : {
            content: buildWatermarkContent(initialState?.systemConfig, initialState?.currentUser),
            fontColor: `rgba(0, 0, 0, ${initialState?.systemConfig?.watermarkOpacity ?? 0.12})`,
            gapX: watermarkGap.gapX,
            gapY: watermarkGap.gapY,
          },
    footerRender: () => (isMobile ? null : <Footer />),
    onPageChange: () => {
      const { location } = history;
      // 如果没有登录，重定向到 login
      if (!initialState?.currentUser && !initialState?.authCheckFailed && location.pathname !== loginPath) {
        history.push(loginPath);
      }
    },
    bgLayoutImgList: isMobile ? [] : [
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/D2LWSqNny4sAAAAAAAAAAAAAFl94AQBr',
        left: 85,
        bottom: 100,
        height: '303px',
      },
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/C2TWRpJpiC0AAAAAAAAAAAAAFl94AQBr',
        bottom: -68,
        right: -45,
        height: '303px',
      },
      {
        src: 'https://mdn.alipayobjects.com/yuyan_qk0oxh/afts/img/F6vSTbj8KpYAAAAAAAAAAAAAFl94AQBr',
        bottom: 0,
        left: 0,
        width: '331px',
      },
    ],
    links: [],
    menuHeaderRender: undefined,
    // 自定义 403 页面
    // unAccessible: <div>unAccessible</div>,
    // 增加一个 loading 的状态
    childrenRender: (children) => {
      // if (initialState?.loading) return <PageLoading />;
      return (
        <>
          <ChunkErrorRecovery />
          {children}
        </>
      );
    },
    ...initialState?.settings,
  };
};

/**
 * @name request 配置，可以配置错误处理
 * 它基于 axios 和 ahooks 的 useRequest 提供了一套统一的网络请求和错误处理方案。
 * @doc https://umijs.org/docs/max/request#配置
 */
export const request: RequestConfig = {
  baseURL: '',
  credentials: 'include',
  ...errorConfig,
};
