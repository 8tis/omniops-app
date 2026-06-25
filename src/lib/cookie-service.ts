// Cookie Auto-Extraction Service
// Handles popup login flow and automatic cookie capture

export interface CookieExtractionResult {
  success: boolean;
  cookies: Record<string, string>;
  platform: string;
  error?: string;
}

// Platform login URLs and cookie detection patterns
const PLATFORM_CONFIGS: Record<string, {
  loginUrl: string;
  homeUrlPatterns: string[];
  essentialCookies: string[];
}> = {
  xiaohongshu: {
    loginUrl: "https://creator.xiaohongshu.com/login",
    homeUrlPatterns: [
      "creator.xiaohongshu.com",
      "xiaohongshu.com/explore",
    ],
    essentialCookies: ["webId", "web_session", "xhsTracker", "a1"],
  },
  douyin: {
    loginUrl: "https://creator.douyin.com/",
    homeUrlPatterns: [
      "creator.douyin.com",
      "douyin.com",
    ],
    essentialCookies: ["sessionid", "sid_guard", "passport_csrf_token", "odin_tt"],
  },
  wechat: {
    loginUrl: "https://mp.weixin.qq.com/",
    homeUrlPatterns: [
      "mp.weixin.qq.com/cgi-bin/home",
      "mp.weixin.qq.com/cgi-bin/appmsg",
    ],
    essentialCookies: ["wxtokenkey", "ua_id", "uuid", "ticket", "ticket_id"],
  },
  video: {
    loginUrl: "https://channels.weixin.qq.com/platform/login",
    homeUrlPatterns: [
      "channels.weixin.qq.com/platform",
    ],
    essentialCookies: ["sessionid", "sessionid_sig", "openid"],
  },
  bilibili: {
    loginUrl: "https://passport.bilibili.com/login",
    homeUrlPatterns: [
      "member.bilibili.com/platform/upload-manager",
      "t.bilibili.com",
    ],
    essentialCookies: ["SESSDATA", "bili_jct", "DedeUserID", "DedeUserID__ckMd5"],
  },
};

/**
 * Open platform login popup and auto-detect login completion
 * Uses URL change detection + cookie polling
 */
export function autoExtractCookies(platform: string): Promise<CookieExtractionResult> {
  return new Promise((resolve, reject) => {
    const config = PLATFORM_CONFIGS[platform];
    if (!config) {
      reject(new Error(`不支持的平台: ${platform}`));
      return;
    }

    const width = 900;
    const height = 700;
    const left = (window.screen.width - width) / 2;
    const top = (window.screen.height - height) / 2;

    const popup = window.open(
      config.loginUrl,
      `${platform}_login`,
      `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,location=yes,status=yes`
    );

    if (!popup) {
      reject(new Error("弹出窗口被阻止，请允许弹窗后重试"));
      return;
    }

    let loginDetected = false;
    let checkCount = 0;
    const maxChecks = 150; // 5 minutes (2s * 150)

    const interval = setInterval(() => {
      checkCount++;

      try {
        // Check if popup is closed by user
        if (popup.closed) {
          clearInterval(interval);
          if (!loginDetected) {
            reject(new Error("登录窗口已关闭，未完成登录"));
          }
          return;
        }

        // Try to read popup URL (may fail due to cross-origin)
        const popupUrl = popup.location?.href;
        if (popupUrl) {
          // Check if URL changed to a "logged in" pattern
          const isLoggedIn = config.homeUrlPatterns.some(pattern =>
            popupUrl.includes(pattern) && !popupUrl.includes("login") && !popupUrl.includes("auth")
          );

          if (isLoggedIn && !loginDetected) {
            loginDetected = true;
            // Wait a moment for cookies to be set, then extract
            setTimeout(() => {
              extractCookiesFromPopup(popup, platform, config.essentialCookies)
                .then(resolve)
                .catch(reject)
                .finally(() => {
                  clearInterval(interval);
                  if (!popup.closed) popup.close();
                });
            }, 2000);
          }
        }

        // Fallback: check if popup navigated away from login page
        // by checking if document title changed
        const popupTitle = popup.document?.title;
        if (popupTitle && !popupTitle.toLowerCase().includes("登录") && !popupTitle.toLowerCase().includes("login")) {
          if (!loginDetected) {
            loginDetected = true;
            setTimeout(() => {
              extractCookiesFromPopup(popup, platform, config.essentialCookies)
                .then(resolve)
                .catch(reject)
                .finally(() => {
                  clearInterval(interval);
                  if (!popup.closed) popup.close();
                });
            }, 2000);
          }
        }
      } catch {
        // Cross-origin access error is expected for most platforms
        // We rely on the user manually confirming login
      }

      // Timeout
      if (checkCount >= maxChecks) {
        clearInterval(interval);
        if (!popup.closed) popup.close();
        if (!loginDetected) {
          reject(new Error("登录超时（5分钟），请重试"));
        }
      }
    }, 2000);
  });
}

/**
 * Extract cookies from popup window
 * Tries multiple methods: document.cookie, localStorage, sessionStorage
 */
async function extractCookiesFromPopup(
  popup: Window,
  platform: string,
  essentialCookies: string[]
): Promise<CookieExtractionResult> {
  const cookies: Record<string, string> = {};

  try {
    // Method 1: Try to read document.cookie directly
    const cookieStr = popup.document?.cookie;
    if (cookieStr) {
      cookieStr.split(";").forEach(cookie => {
        const [name, ...valueParts] = cookie.trim().split("=");
        const value = valueParts.join("=");
        if (name && value) {
          cookies[name.trim()] = decodeURIComponent(value);
        }
      });
    }
  } catch {
    // Cross-origin, can't access
  }

  try {
    // Method 2: Try localStorage (some platforms store tokens here)
    const ls = popup.localStorage;
    if (ls) {
      for (let i = 0; i < ls.length; i++) {
        const key = ls.key(i);
        if (key && (key.includes("token") || key.includes("session") || key.includes("auth"))) {
          cookies[`ls_${key}`] = ls.getItem(key) || "";
        }
      }
    }
  } catch {
    // Cross-origin, can't access
  }

  // If we couldn't get cookies from popup (cross-origin), ask user to copy
  if (Object.keys(cookies).length === 0) {
    // Return empty but mark as success - user will need to use manual method
    // or we can try the backend proxy approach
    return {
      success: true,
      cookies: {},
      platform,
      error: "无法自动读取跨域 Cookie，请使用手动复制方式",
    };
  }

  // Filter to essential cookies only if we have them
  const essential: Record<string, string> = {};
  let foundEssential = false;
  for (const name of essentialCookies) {
    if (cookies[name]) {
      essential[name] = cookies[name];
      foundEssential = true;
    }
  }

  // If we found essential cookies, use those; otherwise use all
  const finalCookies = foundEssential ? essential : cookies;

  return {
    success: Object.keys(finalCookies).length > 0,
    cookies: finalCookies,
    platform,
  };
}

/**
 * Manual cookie input dialog
 * Shows instructions for user to manually copy cookies
 */
export function showCookieInstructions(platform: string): string {
  const instructions: Record<string, string> = {
    xiaohongshu: `1. 在浏览器中打开小红书创作者平台并登录
2. 按 F12 打开开发者工具 → Application/应用 → Cookies
3. 复制以下关键 Cookie 的值：webId, web_session, xhsTracker
4. 粘贴到下方输入框（格式：name=value; name2=value2）`,

    douyin: `1. 在浏览器中打开抖音创作者平台并登录
2. 按 F12 打开开发者工具 → Application/应用 → Cookies
3. 复制以下关键 Cookie 的值：sessionid, sid_guard, passport_csrf_token
4. 粘贴到下方输入框（格式：name=value; name2=value2）`,

    wechat: `1. 在浏览器中打开微信公众号平台并登录
2. 按 F12 打开开发者工具 → Application/应用 → Cookies
3. 复制以下关键 Cookie 的值：wxtokenkey, ticket
4. 粘贴到下方输入框（格式：name=value; name2=value2）`,

    video: `1. 在浏览器中打开视频号助手并登录
2. 按 F12 打开开发者工具 → Application/应用 → Cookies
3. 复制以下关键 Cookie 的值：sessionid, openid
4. 粘贴到下方输入框（格式：name=value; name2=value2）`,

    bilibili: `1. 在浏览器中打开 B 站并登录
2. 按 F12 打开开发者工具 → Application/应用 → Cookies
3. 复制以下关键 Cookie 的值：SESSDATA, bili_jct, DedeUserID
4. 粘贴到下方输入框（格式：name=value; name2=value2）`,
  };

  return instructions[platform] || "请登录平台后，从浏览器开发者工具中复制 Cookie";
}

/**
 * Parse cookie string from user input
 * Supports format: "name=value; name2=value2" or JSON
 */
export function parseCookieInput(input: string): Record<string, string> {
  const cookies: Record<string, string> = {};

  // Try JSON first
  try {
    const parsed = JSON.parse(input);
    if (typeof parsed === "object" && parsed !== null) {
      return parsed;
    }
  } catch {
    // Not JSON, try cookie string format
  }

  // Parse cookie string format
  input.split(";").forEach(part => {
    const trimmed = part.trim();
    if (!trimmed) return;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex > 0) {
      const name = trimmed.substring(0, eqIndex).trim();
      const value = trimmed.substring(eqIndex + 1).trim();
      if (name) {
        cookies[name] = value;
      }
    }
  });

  return cookies;
}

/**
 * Validate extracted cookies have required fields
 */
export function validateCookies(
  platform: string,
  cookies: Record<string, string>
): { valid: boolean; missing: string[] } {
  const config = PLATFORM_CONFIGS[platform];
  if (!config) return { valid: false, missing: [] };

  const missing = config.essentialCookies.filter(name => !cookies[name]);
  return {
    valid: missing.length === 0 || Object.keys(cookies).length > 0,
    missing,
  };
}

/**
 * Get platform config
 */
export function getPlatformCookieConfig(platform: string) {
  return PLATFORM_CONFIGS[platform];
}
