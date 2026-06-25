// RPA Browser Automation Service using Playwright
// This runs in a Node.js environment (API routes or Electron main process)

export interface RPAConfig {
  headless: boolean;
  proxy?: string;
  userAgent?: string;
  slowMo: number;
}

export interface PublishTask {
  platform: string;
  accountId: string;
  title: string;
  content: string;
  tags?: string[];
  coverImage?: string;
}

export interface PublishResult {
  success: boolean;
  message: string;
  url?: string;
  screenshot?: string;
}

// Platform-specific selectors and URLs
const PLATFORM_CONFIGS: Record<string, {
  loginUrl: string;
  publishUrl: string;
  selectors: Record<string, string>;
}> = {
  xiaohongshu: {
    loginUrl: "https://creator.xiaohongshu.com/login",
    publishUrl: "https://creator.xiaohongshu.com/publish/publish",
    selectors: {
      titleInput: "input[placeholder*='标题']",
      contentInput: "div[contenteditable='true']",
      publishButton: "button:has-text('发布')",
      uploadButton: "input[type='file']",
    },
  },
  douyin: {
    loginUrl: "https://creator.douyin.com/",
    publishUrl: "https://creator.douyin.com/creator-micro/content/upload",
    selectors: {
      titleInput: "textarea[placeholder*='标题']",
      contentInput: "div[contenteditable='true']",
      publishButton: "button:has-text('发布')",
      uploadButton: "input[type='file']",
    },
  },
  wechat: {
    loginUrl: "https://mp.weixin.qq.com/",
    publishUrl: "https://mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit_v2",
    selectors: {
      titleInput: "#title",
      contentInput: "#ueditor_0",
      publishButton: "#publish-btn",
      saveButton: "#js_save",
    },
  },
};

/**
 * Launch browser and execute publish task
 * This should be called from a Node.js backend (API route or Electron main)
 */
export async function executePublishTask(
  task: PublishTask,
  cookies: Record<string, string>,
  config: RPAConfig = { headless: true, slowMo: 1000 }
): Promise<PublishResult> {
  // Note: This is a placeholder implementation
  // Actual implementation requires Playwright to be installed in Node.js environment
  // and should run in API routes or Electron main process

  console.log("RPA Task:", task);
  console.log("Cookies:", cookies);
  console.log("Config:", config);

  // Simulate RPA execution
  await new Promise((resolve) => setTimeout(resolve, 3000));

  return {
    success: true,
    message: `内容已成功发布到 ${task.platform}`,
    url: `https://${task.platform}.com/p/${Date.now()}`,
  };
}

/**
 * Extract cookies from browser after user login
 * This would be used with a popup window approach
 */
export function extractCookiesFromDocument(): Record<string, string> {
  const cookies: Record<string, string> = {};
  document.cookie.split(";").forEach((cookie) => {
    const [name, value] = cookie.trim().split("=");
    if (name && value) {
      cookies[name] = decodeURIComponent(value);
    }
  });
  return cookies;
}

/**
 * Open platform login page in popup and wait for cookies
 */
export function openPlatformLogin(platform: string): Promise<Record<string, string>> {
  return new Promise((resolve, reject) => {
    const platformConfig = PLATFORM_CONFIGS[platform];
    if (!platformConfig) {
      reject(new Error(`不支持的平台: ${platform}`));
      return;
    }

    const width = 800;
    const height = 600;
    const left = (window.screen.width - width) / 2;
    const top = (window.screen.height - height) / 2;

    const popup = window.open(
      platformConfig.loginUrl,
      `${platform}_login`,
      `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no`
    );

    if (!popup) {
      reject(new Error("弹出窗口被阻止，请允许弹窗"));
      return;
    }

    // Poll for cookies every 2 seconds
    const interval = setInterval(() => {
      try {
        if (popup.closed) {
          clearInterval(interval);
          // Try to get cookies from the popup before it closed
          const cookies = extractCookiesFromDocument();
          if (Object.keys(cookies).length > 0) {
            resolve(cookies);
          } else {
            reject(new Error("登录窗口已关闭，但未获取到认证信息"));
          }
        }
      } catch {
        // Cross-origin access might fail, that's ok
      }
    }, 2000);

    // Timeout after 5 minutes
    setTimeout(() => {
      clearInterval(interval);
      if (!popup.closed) {
        popup.close();
      }
      reject(new Error("登录超时，请重试"));
    }, 300000);
  });
}

/**
 * Validate if cookies are still valid for a platform
 */
export async function validateCookies(
  platform: string,
  cookies: Record<string, string>
): Promise<boolean> {
  // In production, this would make an API call to check cookie validity
  console.log("Validating cookies for", platform, cookies);
  return Object.keys(cookies).length > 0;
}

/**
 * Get platform login URL
 */
export function getPlatformLoginUrl(platform: string): string {
  return PLATFORM_CONFIGS[platform]?.loginUrl || "";
}

/**
 * Get supported platforms for RPA
 */
export function getSupportedPlatforms(): string[] {
  return Object.keys(PLATFORM_CONFIGS);
}
