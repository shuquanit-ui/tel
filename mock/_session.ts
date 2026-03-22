import type { Request } from 'express';

// 使用对象作为会话存储池，以 sessionId 为键
export const sessions: Record<string, string> = {};

/**
 * 从请求中提取 Session ID 
 */
export const getSessionId = (req: Request) => {
  const cookie = req.headers.cookie || '';
  const match = cookie.match(/mock_sid=([^;]+)/);
  return match ? match[1] : null;
};

/**
 * 获取当前请求对应的用户账号
 */
export const getCurrentAccount = (req: Request) => {
  const sid = getSessionId(req);
  return sid ? sessions[sid] : '';
};
