// Backend Cookie Extraction Service
// Manages Playwright browser sessions for login -> cookie extraction

export interface CookieSession {
  id: string;
  platform: string;
  status: "waiting" | "completed" | "failed" | "cancelled";
  loginUrl: string;
  qrImage?: string;
  cookies: Record<string, string>;
  error?: string;
  createdAt: number;
}

// In-memory session store (in production, use Redis)
const sessions = new Map<string, CookieSession>();

// Cleanup old sessions every 10 minutes
setInterval(() => {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now - session.createdAt > 10 * 60 * 1000) {
      sessions.delete(id);
    }
  }
}, 10 * 60 * 1000);

export function createSession(platform: string, loginUrl: string): string {
  const id = `cookie_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  sessions.set(id, {
    id,
    platform,
    status: "waiting",
    loginUrl,
    cookies: {},
    createdAt: Date.now(),
  });
  return id;
}

export function updateSession(
  id: string,
  updates: Partial<CookieSession>
): CookieSession | undefined {
  const session = sessions.get(id);
  if (!session) return undefined;
  Object.assign(session, updates);
  return session;
}

export function getSession(id: string): CookieSession | undefined {
  return sessions.get(id);
}

export function deleteSession(id: string): boolean {
  return sessions.delete(id);
}

// Platform login page configurations
export const PLATFORM_LOGIN_CONFIGS: Record<string, {
  loginUrl: string;
  successUrlPatterns: string[];
  essentialCookies: string[];
  type: "qrcode" | "password" | "sms";
  qrCodeSelector?: string;
}> = {
  xiaohongshu: {
    loginUrl: "https://creator.xiaohongshu.com/login",
    successUrlPatterns: ["creator.xiaohongshu.com/publish", "creator.xiaohongshu.com/creator"],
    essentialCookies: ["webId", "web_session", "xhsTracker", "a1"],
    type: "qrcode",
    qrCodeSelector: "img.qrcode",
  },
  douyin: {
    loginUrl: "https://creator.douyin.com/",
    successUrlPatterns: ["creator.douyin.com/creator"],
    essentialCookies: ["sessionid", "sid_guard", "passport_csrf_token", "odin_tt"],
    type: "qrcode",
    qrCodeSelector: "canvas, .login-qr-code-content, [class*='qr']",
  },
  wechat: {
    loginUrl: "https://mp.weixin.qq.com/",
    successUrlPatterns: ["mp.weixin.qq.com/cgi-bin/home", "mp.weixin.qq.com/cgi-bin/appmsg"],
    essentialCookies: ["wxtokenkey", "ua_id", "ticket"],
    type: "qrcode",
    qrCodeSelector: "img.login__qr-code__img, iframe.login_iframe, .login_iframe",
  },
  video: {
    loginUrl: "https://channels.weixin.qq.com/platform",
    successUrlPatterns: ["channels.weixin.qq.com/platform/home"],
    essentialCookies: ["sessionid", "sessionid_sig", "openid"],
    type: "qrcode",
    qrCodeSelector: "img.qr-code-img, .login-qrcode, .login-qr-code, img",
  },
  bilibili: {
    loginUrl: "https://passport.bilibili.com/login",
    successUrlPatterns: ["member.bilibili.com/platform", "t.bilibili.com"],
    essentialCookies: ["SESSDATA", "bili_jct", "DedeUserID", "DedeUserID__ckMd5"],
    type: "qrcode",
    qrCodeSelector: ".bili-mini-qr, .qrcode-box, .qrcode-con, canvas",
  },
};

/**
 * Parse cookies from Playwright browser context JSON
 */
export function parseBrowserCookies(
  cookieArray: Array<{ name: string; value: string; domain?: string }>
): Record<string, string> {
  const cookies: Record<string, string> = {};
  for (const c of cookieArray) {
    cookies[c.name] = c.value;
  }
  return cookies;
}

/**
 * Filter essential cookies based on platform
 */
export function filterEssentialCookies(
  platform: string,
  allCookies: Record<string, string>
): Record<string, string> {
  const config = PLATFORM_LOGIN_CONFIGS[platform];
  if (!config) return allCookies;

  // Always include all cookies for the platform's domain
  const filtered: Record<string, string> = {};

  for (const name of config.essentialCookies) {
    if (allCookies[name]) {
      filtered[name] = allCookies[name];
    }
  }

  // Also include any session-related cookies
  for (const [name, value] of Object.entries(allCookies)) {
    if (
      name.toLowerCase().includes("session") ||
      name.toLowerCase().includes("token") ||
      name.toLowerCase().includes("sid") ||
      name.toLowerCase().includes("auth")
    ) {
      if (!filtered[name]) {
        filtered[name] = value;
      }
    }
  }

  return Object.keys(filtered).length > 0 ? filtered : allCookies;
}

export function cleanExpiredSessions(): void {
  const now = Date.now();
  for (const [id, session] of sessions.entries()) {
    if (now - session.createdAt > 10 * 60 * 1000) {
      sessions.delete(id);
    }
  }
}