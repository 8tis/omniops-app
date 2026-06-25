import { NextRequest, NextResponse } from "next/server";
import {
  createSession,
  updateSession,
  getSession,
  deleteSession,
  PLATFORM_LOGIN_CONFIGS,
  parseBrowserCookies,
  filterEssentialCookies,
  cleanExpiredSessions,
} from "@/lib/cookie-backend";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Load Playwright at runtime — bypass Next.js bundler
function loadPlaywright() {
  try {
    // eslint-disable-next-line no-eval
    const req = eval('require');
    return req('playwright');
  } catch {}
  try {
    // eslint-disable-next-line no-eval
    const req = eval('require');
    const path = req('path');
    const playwrightPath = path.join(process.cwd(), 'node_modules', 'playwright', 'index.js');
    // eslint-disable-next-line no-eval
    return eval('require')(playwrightPath);
  } catch {}
  try {
    // eslint-disable-next-line no-eval
    const req = eval('require');
    const Module = req('module');
    const resolved = Module._resolveFilename('playwright', { paths: [process.cwd()] });
    return req(resolved);
  } catch {}
  return null;
}

// Store active browser instances
const activeBrowsers = new Map<
  string,
  { browser: any; context: any; page: any }
>();

/**
 * POST /api/cookies/extract
 * Starts a headless browser login session for the given platform
 * Body: { platform: string }
 * Returns: { sessionId, loginUrl, type, qrImage? }
 */
export async function POST(req: NextRequest) {
  cleanExpiredSessions();

  try {
    const body = await req.json();
    const { platform } = body;

    if (!platform || !PLATFORM_LOGIN_CONFIGS[platform]) {
      return NextResponse.json(
        { error: `不支持的平台: ${platform}` },
        { status: 400 }
      );
    }

    const config = PLATFORM_LOGIN_CONFIGS[platform];
    const sessionId = createSession(platform, config.loginUrl);

    // Try launching Playwright for QR code capture
    const playwrightModule = loadPlaywright();
    if (!playwrightModule) {
      // Playwright not installed – fall back to URL-only mode
      return NextResponse.json({
        sessionId,
        loginUrl: config.loginUrl,
        type: config.type,
        mode: "url_only",
        message: "请在新标签页中打开登录地址完成登录",
      });
    }

    // Playwright is available – launch headless browser
    try {
      const browser = await playwrightModule.chromium.launch({
        headless: true,
        args: ["--no-sandbox"],
      });

      const context = await browser.newContext({
        userAgent:
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        locale: "zh-CN",
      });

      const page = await context.newPage();
      await page.goto(config.loginUrl, { waitUntil: "domcontentloaded", timeout: 30000 });

      // Wait for the QR code element to load if configured
      if (config.qrCodeSelector) {
        try {
          await page.waitForSelector(config.qrCodeSelector, { timeout: 10000 });
        } catch (e) {
          console.warn(`QR code selector ${config.qrCodeSelector} not found within 10s, falling back to full page screenshot`);
        }
      } else {
        await page.waitForTimeout(3000);
      }

      let qrImage: string | undefined;

      // Try element-level screenshot for high quality QR rendering
      if (config.qrCodeSelector) {
        try {
          const qrElement = page.locator(config.qrCodeSelector).first();
          if (await qrElement.isVisible()) {
            const screenshot = await qrElement.screenshot({
              type: "png",
              timeout: 5000,
            });
            qrImage = `data:image/png;base64,${screenshot.toString("base64")}`;
          }
        } catch (screenshotError) {
          console.error("Failed to capture element-level QR screenshot:", screenshotError);
        }
      }

      // Fallback: take screenshot of the entire page
      if (!qrImage) {
        try {
          const screenshot = await page.screenshot({
            type: "png",
            quality: 70,
            fullPage: false,
          });
          qrImage = `data:image/png;base64,${screenshot.toString("base64")}`;
        } catch (pageScreenshotError) {
          console.error("Failed to capture fallback page screenshot:", pageScreenshotError);
        }
      }

      if (qrImage) {
        updateSession(sessionId, { qrImage });
      }

      // Store browser reference for polling
      activeBrowsers.set(sessionId, { browser, context, page });

      // Start background login detection
      detectLogin(sessionId, platform, config.successUrlPatterns).catch(
        () => {}
      );

      return NextResponse.json({
        sessionId,
        loginUrl: config.loginUrl,
        type: config.type,
        qrImage,
        mode: "headless",
        message: "请使用扫码或账号密码登录",
      });
    } catch (playwrightError) {
      // Playwright launch failed – fall back
      const errMsg =
        playwrightError instanceof Error
          ? playwrightError.message
          : "浏览器启动失败";
      console.error("Playwright launch error:", errMsg);

      // Close partial resources
      try {
        const existing = activeBrowsers.get(sessionId);
        if (existing) {
          await existing.browser.close().catch(() => {});
          activeBrowsers.delete(sessionId);
        }
      } catch {}

      return NextResponse.json({
        sessionId,
        loginUrl: config.loginUrl,
        type: config.type,
        mode: "url_only",
        message: "请在新标签页中打开登录地址完成登录",
      });
    }
  } catch (error) {
    console.error("Cookie Extract API Error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "启动登录会话失败",
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/cookies/extract?sessionId=xxx
 * Polls the login session status
 */
export async function GET(req: NextRequest) {
  cleanExpiredSessions();

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");
  const action = searchParams.get("action") || "status";

  if (!sessionId) {
    return NextResponse.json(
      { error: "缺少 sessionId 参数" },
      { status: 400 }
    );
  }

  if (action === "list") {
    // Return all active sessions (admin use)
    const allSessions: any[] = [];
    for (const [id, _] of activeBrowsers) {
      const session = getSession(id);
      if (session) {
        allSessions.push({
          id: session.id,
          platform: session.platform,
          status: session.status,
          createdAt: session.createdAt,
        });
      }
    }
    return NextResponse.json({ sessions: allSessions });
  }

  const session = getSession(sessionId);
  if (!session) {
    return NextResponse.json(
      { error: "会话不存在或已过期" },
      { status: 404 }
    );
  }

  if (session.status === "completed") {
    return NextResponse.json({
      status: "completed",
      cookies: session.cookies,
      platform: session.platform,
    });
  }

  if (session.status === "failed") {
    return NextResponse.json({
      status: "failed",
      error: session.error || "登录失败",
    });
  }

  return NextResponse.json({
    status: "waiting",
    platform: session.platform,
    loginUrl: session.loginUrl,
    qrImage: session.qrImage,
    elapsed: Date.now() - session.createdAt,
  });
}

/**
 * DELETE /api/cookies/extract?sessionId=xxx
 * Cancels a login session
 */
export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get("sessionId");

  if (!sessionId) {
    return NextResponse.json(
      { error: "缺少 sessionId 参数" },
      { status: 400 }
    );
  }

  // Close browser
  const browserData = activeBrowsers.get(sessionId);
  if (browserData) {
    try {
      await browserData.browser.close();
    } catch {}
    activeBrowsers.delete(sessionId);
  }

  deleteSession(sessionId);

  return NextResponse.json({
    success: true,
    message: "登录会话已取消",
  });
}

/**
 * Background login detection via URL polling
 */
async function detectLogin(
  sessionId: string,
  platform: string,
  successPatterns: string[]
): Promise<void> {
  const maxWait = 5 * 60 * 1000; // 5 minutes
  const pollInterval = 2000;
  const startTime = Date.now();

  while (Date.now() - startTime < maxWait) {
    const browserData = activeBrowsers.get(sessionId);
    if (!browserData) {
      updateSession(sessionId, {
        status: "cancelled",
        error: "会话已取消",
      });
      return;
    }

    try {
      const { page, context, browser } = browserData;
      const currentUrl = page.url();

      const config = PLATFORM_LOGIN_CONFIGS[platform];
      const isOriginalLoginUrl = currentUrl === config?.loginUrl;
      const hasLoginKeyword = currentUrl.includes("login") || currentUrl.includes("auth") || currentUrl.includes("signin");
      const isLoginPage = isOriginalLoginUrl || hasLoginKeyword;

      // Also check if the page title changed away from login
      const title = await page.title().catch(() => "");
      const titleNotLogin =
        title &&
        !title.includes("登录") &&
        !title.includes("login") &&
        !title.includes("认证");

      const isLoggedIn = !isLoginPage && (
        successPatterns.some((pattern) => currentUrl.includes(pattern)) ||
        (titleNotLogin && currentUrl !== "about:blank" && currentUrl !== config?.loginUrl)
      );

      if (isLoggedIn) {
        // Login detected – wait for cookies to settle
        await new Promise((r) => setTimeout(r, 2000));

        // Extract cookies
        const cookiesArray = await context.cookies();
        const allCookies = parseBrowserCookies(cookiesArray);
        const essentialCookies = filterEssentialCookies(platform, allCookies);

        updateSession(sessionId, {
          status: "completed",
          cookies: essentialCookies,
        });

        // Close browser
        await browser.close().catch(() => {});
        activeBrowsers.delete(sessionId);
        return;
      }

      // Update screenshot periodically (every 15 seconds) for QR refresh
      const elapsed = Date.now() - startTime;
      if (elapsed % 15000 < pollInterval) {
        const config = PLATFORM_LOGIN_CONFIGS[platform];
        let screenshot: Buffer | null = null;
        if (config?.qrCodeSelector) {
          try {
            const qrElement = page.locator(config.qrCodeSelector).first();
            if (await qrElement.isVisible()) {
              screenshot = await qrElement.screenshot({ type: "png", timeout: 3000 });
            }
          } catch {}
        }
        if (!screenshot) {
          screenshot = await page.screenshot({ type: "png" }).catch(() => null);
        }
        if (screenshot) {
          updateSession(sessionId, {
            qrImage: `data:image/png;base64,${screenshot.toString("base64")}`,
          });
        }
      }
    } catch (err) {
      // Page might have navigated or closed
      console.error("Polling error:", err);
    }

    await new Promise((r) => setTimeout(r, pollInterval));
  }

  // Timeout
  updateSession(sessionId, {
    status: "failed",
    error: "登录超时（5分钟），请重试",
  });

  const browserData = activeBrowsers.get(sessionId);
  if (browserData) {
    try {
      await browserData.browser.close();
    } catch {}
    activeBrowsers.delete(sessionId);
  }
}