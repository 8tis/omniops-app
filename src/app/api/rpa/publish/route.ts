import { NextRequest, NextResponse } from "next/server";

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

// Helper function to generate a styled post card image using Playwright
async function generatePostCardImage(
  playwright: any,
  title: string,
  content: string
): Promise<string> {
  const fs = require("fs");
  const path = require("path");
  
  const browser = await playwright.chromium.launch({ headless: true });
  const page = await browser.newPage();
  await page.setViewportSize({ width: 600, height: 800 });

  const escapeHtml = (text: string) => {
    return text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  };

  const formattedContent = content
    .split("\n")
    .map((line: string) => line.trim())
    .filter(Boolean)
    .map((line: string) => `<p>${escapeHtml(line)}</p>`)
    .join("");

  const htmlContent = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        * {
          box-sizing: border-box;
        }
        body {
          margin: 0;
          padding: 0;
          width: 600px;
          height: 800px;
          background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #311042 100%);
          color: #f8fafc;
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          display: flex;
          flex-direction: column;
          justify-content: space-between;
          padding: 50px 40px;
        }
        .header {
          display: flex;
          align-items: center;
          gap: 12px;
        }
        .logo {
          width: 36px;
          height: 36px;
          background: linear-gradient(135deg, #38bdf8, #818cf8);
          border-radius: 10px;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 800;
          color: #0f172a;
          font-size: 20px;
        }
        .brand {
          font-size: 16px;
          font-weight: 700;
          letter-spacing: 1.5px;
          color: #38bdf8;
          text-transform: uppercase;
        }
        .content-card {
          background: rgba(255, 255, 255, 0.03);
          border: 1px solid rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(20px);
          border-radius: 24px;
          padding: 35px;
          flex: 1;
          margin: 30px 0;
          display: flex;
          flex-direction: column;
          justify-content: center;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
        }
        .title {
          font-size: 28px;
          font-weight: 800;
          line-height: 1.4;
          margin-bottom: 20px;
          background: linear-gradient(to right, #38bdf8, #818cf8);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .body {
          font-size: 16px;
          line-height: 1.6;
          color: #cbd5e1;
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 12;
          -webkit-box-orient: vertical;
          text-overflow: ellipsis;
        }
        .body p {
          margin: 0 0 10px 0;
        }
        .body p:last-child {
          margin-bottom: 0;
        }
        .footer {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-top: 1px solid rgba(255, 255, 255, 0.08);
          padding-top: 20px;
          font-size: 13px;
          color: #64748b;
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="logo">O</div>
        <div class="brand">OmniOps AI</div>
      </div>
      <div class="content-card">
        <div class="title">${escapeHtml(title)}</div>
        <div class="body">${formattedContent}</div>
      </div>
      <div class="footer">
        <div>智能创作 · 全域分发</div>
        <div>OmniOps Studio</div>
      </div>
    </body>
    </html>
  `;

  await page.setContent(htmlContent);
  await page.waitForTimeout(500);

  const tempDir = path.join(process.cwd(), "public", "temp");
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const filePath = path.join(tempDir, `post_card_${Date.now()}_${Math.random().toString(36).substring(2, 8)}.png`);
  await page.screenshot({ path: filePath, type: "png" });
  await browser.close();
  return filePath;
}

// Platform name mapping: Chinese name → config key
const PLATFORM_ALIASES: Record<string, string> = {
  "小红书": "xiaohongshu",
  "抖音": "douyin",
  "公众号": "wechat",
  "微信": "wechat",
  "B站": "bilibili",
  "b站": "bilibili",
  "哔哩哔哩": "bilibili",
  "视频号": "video",
};

// Platform configurations for RPA
const PLATFORM_CONFIGS: Record<string, {
  loginUrl: string;
  publishUrl: string;
  selectors: {
    titleInput: string[];
    contentInput: string[];
    publishButton: string[];
  };
}> = {
  xiaohongshu: {
    loginUrl: "https://creator.xiaohongshu.com/login",
    publishUrl: "https://creator.xiaohongshu.com/publish/publish",
    selectors: {
      titleInput: [
        "#title",
        "input[placeholder*='标题']",
        "input.d-title",
        "input[name='title']",
        "[class*='title'] input",
      ],
      contentInput: [
        "#post-text",
        "textarea[placeholder*='描述']",
        "textarea[placeholder*='正文']",
        ".ql-editor",
        "[contenteditable='true']",
        "div[class*='content'] textarea",
      ],
      publishButton: [
        "button:has-text('发布')",
        "button:has-text('发布笔记')",
        "button.publishBtn",
        "[class*='publish'] button",
        "button[type='submit']",
      ],
    },
  },
  bilibili: {
    loginUrl: "https://passport.bilibili.com/login",
    publishUrl: "https://member.bilibili.com/platform/upload-manager/article",
    selectors: {
      titleInput: [
        "input[placeholder*='标题']",
        "#title",
        "input[name='title']",
      ],
      contentInput: [
        "#editor",
        ".ql-editor",
        "[contenteditable='true']",
      ],
      publishButton: [
        "button:has-text('发布')",
        "button:has-text('提交')",
        "button[type='submit']",
      ],
    },
  },
  douyin: {
    loginUrl: "https://creator.douyin.com/",
    publishUrl: "https://creator.douyin.com/creator-micro/content/upload",
    selectors: {
      titleInput: [
        "input[placeholder*='标题']",
        "#title",
        "input[name='title']",
      ],
      contentInput: [
        "textarea[placeholder*='描述']",
        ".ql-editor",
        "[contenteditable='true']",
      ],
      publishButton: [
        "button:has-text('发布')",
        "button[type='submit']",
      ],
    },
  },
  wechat: {
    loginUrl: "https://mp.weixin.qq.com/",
    publishUrl: "https://mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit_v2",
    selectors: {
      titleInput: ["#title", "input[name='title']"],
      contentInput: ["#editor", "#ueditor_0", "[contenteditable='true']"],
      publishButton: ["#js_send", "button:has-text('群发')", "button:has-text('发布')"],
    },
  },
  video: {
    loginUrl: "https://channels.weixin.qq.com/platform/login",
    publishUrl: "https://channels.weixin.qq.com/platform/post/create",
    selectors: {
      titleInput: ["input[placeholder*='标题']", "#title", "input[name='title']"],
      contentInput: ["textarea[placeholder*='描述']", ".ql-editor", "[contenteditable='true']"],
      publishButton: ["button:has-text('发表')", "button:has-text('发布')", "button[type='submit']"],
    },
  },
};

export async function POST(req: NextRequest) {
  let tempCardPath: string | null = null;
  try {
    const body = await req.json();
    const { platform, title, content, cookies } = body;

    if (!platform || !title || !content) {
      return NextResponse.json(
        { error: "缺少必要参数: platform, title, content" },
        { status: 400 }
      );
    }

    // Resolve platform alias (Chinese name → config key)
    const configKey = PLATFORM_ALIASES[platform] || platform;
    const config = PLATFORM_CONFIGS[configKey];
    if (!config) {
      return NextResponse.json(
        { error: `不支持的平台: ${platform}` },
        { status: 400 }
      );
    }

    // Check if Playwright is available
    const playwright = loadPlaywright();
    if (!playwright) {
      return NextResponse.json(
        {
          error: "Playwright 未安装，请运行: npm install playwright && npx playwright install chromium",
          hint: "RPA 功能需要 Playwright 和 Chromium 浏览器",
        },
        { status: 503 }
      );
    }

    const browser = await playwright.chromium.launch({
      headless: true,
      slowMo: 500,
    });

    const context = await browser.newContext({
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    });

    // Set cookies if provided — add to both root domain and subdomain
    if (cookies && Object.keys(cookies).length > 0) {
      const publishHost = new URL(config.publishUrl).hostname;
      // Extract root domain (e.g., creator.xiaohongshu.com → xiaohongshu.com)
      const parts = publishHost.split(".");
      const rootDomain = parts.length > 2 ? parts.slice(-2).join(".") : publishHost;

      const cookieArray = Object.entries(cookies).flatMap(([name, value]) => [
        // Add to subdomain
        { name, value: value as string, domain: publishHost, path: "/" },
        // Add to root domain (with leading dot for wildcard)
        { name, value: value as string, domain: `.${rootDomain}`, path: "/" },
      ]);
      await context.addCookies(cookieArray);
    }

    const page = await context.newPage();

    try {
      // Navigate to publish page
      await page.goto(config.publishUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
      // Wait for page to settle
      await page.waitForTimeout(3000);

      // Check if logged in (redirected to login page means not logged in)
      const currentUrl = page.url();
      if (currentUrl.includes("login") || currentUrl.includes("auth") || currentUrl.includes("redirectReason") || currentUrl.includes("401")) {
        await browser.close();
        return NextResponse.json(
          {
            error: "Cookie 已过期或无效，页面被重定向到登录页。请重新获取 Cookie",
            needsReauth: true,
            debug: { url: currentUrl },
          },
          { status: 401 }
        );
      }

      // Generate and upload styled quote card image for platforms that require media (like Xiaohongshu)
      if (configKey === "xiaohongshu" || configKey === "douyin") {
        try {
          tempCardPath = await generatePostCardImage(playwright, title, content);
          // Wait for upload input to appear
          await page.waitForSelector('input[type="file"]', { timeout: 10000 });
          const fileInput = page.locator('input[type="file"]').first();
          await fileInput.setInputFiles(tempCardPath);
          // Wait for the upload process to finish
          await page.waitForTimeout(5000);
        } catch (uploadError) {
          console.error("Failed to generate or upload post card image:", uploadError);
        }
      }

      // Helper: try multiple selectors and return the first visible one
      const trySelectors = async (selectors: string[], action: "fill" | "click", value?: string) => {
        for (const selector of selectors) {
          try {
            await page.waitForSelector(selector, { timeout: 5000 });
            if (action === "fill" && value) {
              // Handle contenteditable elements differently
              if (selector.includes("contenteditable") || selector.includes("ql-editor")) {
                await page.click(selector);
                await page.keyboard.type(value, { delay: 10 });
              } else {
                await page.fill(selector, value);
              }
            } else if (action === "click") {
              await page.click(selector);
            }
            return selector;
          } catch {
            // Try next selector
          }
        }
        return null;
      };

      // Fill in title
      const titleSelector = await trySelectors(config.selectors.titleInput, "fill", title);
      if (!titleSelector) {
        // Take screenshot for debugging
        const screenshot = await page.screenshot({ fullPage: true });
        const screenshotBase64 = screenshot.toString("base64");
        await browser.close();
        
        // Clean up temp image file if generated
        if (tempCardPath) {
          const fs = require("fs");
          try {
            if (fs.existsSync(tempCardPath)) {
              fs.unlinkSync(tempCardPath);
            }
          } catch {}
        }

        return NextResponse.json(
          {
            error: `找不到标题输入框，页面可能未加载完成或选择器需要更新`,
            debug: {
              url: page.url(),
              screenshot: `data:image/png;base64,${screenshotBase64.substring(0, 200)}...`,
              triedSelectors: config.selectors.titleInput,
            },
          },
          { status: 500 }
        );
      }

      // Fill in content
      const contentSelector = await trySelectors(config.selectors.contentInput, "fill", content);
      if (!contentSelector) {
        const screenshot = await page.screenshot({ fullPage: true });
        const screenshotBase64 = screenshot.toString("base64");
        await browser.close();

        // Clean up temp image file if generated
        if (tempCardPath) {
          const fs = require("fs");
          try {
            if (fs.existsSync(tempCardPath)) {
              fs.unlinkSync(tempCardPath);
            }
          } catch {}
        }

        return NextResponse.json(
          {
            error: `找不到内容输入框`,
            debug: {
              url: page.url(),
              screenshot: `data:image/png;base64,${screenshotBase64.substring(0, 200)}...`,
              triedSelectors: config.selectors.contentInput,
            },
          },
          { status: 500 }
        );
      }

      // Random delay to simulate human behavior
      await page.waitForTimeout(1000 + Math.random() * 2000);

      // Click publish button
      const publishSelector = await trySelectors(config.selectors.publishButton, "click");
      if (!publishSelector) {
        const screenshot = await page.screenshot({ fullPage: true });
        const screenshotBase64 = screenshot.toString("base64");
        await browser.close();

        // Clean up temp image file if generated
        if (tempCardPath) {
          const fs = require("fs");
          try {
            if (fs.existsSync(tempCardPath)) {
              fs.unlinkSync(tempCardPath);
            }
          } catch {}
        }

        return NextResponse.json(
          {
            error: `找不到发布按钮`,
            debug: {
              url: page.url(),
              screenshot: `data:image/png;base64,${screenshotBase64.substring(0, 200)}...`,
              triedSelectors: config.selectors.publishButton,
            },
          },
          { status: 500 }
        );
      }

      // Wait for publish confirmation
      await page.waitForTimeout(5000);

      // Get result URL if available
      const resultUrl = page.url();

      await browser.close();

      // Clean up temp image file if generated
      if (tempCardPath) {
        const fs = require("fs");
        try {
          if (fs.existsSync(tempCardPath)) {
            fs.unlinkSync(tempCardPath);
          }
        } catch (err) {
          console.error("Failed to delete temporary card image:", err);
        }
      }

      return NextResponse.json({
        success: true,
        platform,
        url: resultUrl,
        message: "内容发布成功",
      });
    } catch (error) {
      // Take screenshot on error for debugging
      try {
        const screenshot = await page.screenshot({ fullPage: true });
        const screenshotBase64 = screenshot.toString("base64");
        await browser.close();
        
        // Clean up temp image file if generated
        if (tempCardPath) {
          const fs = require("fs");
          try {
            if (fs.existsSync(tempCardPath)) {
              fs.unlinkSync(tempCardPath);
            }
          } catch {}
        }

        return NextResponse.json(
          {
            error: error instanceof Error ? error.message : "RPA 发布失败",
            debug: {
              url: page.url(),
              screenshot: `data:image/png;base64,${screenshotBase64.substring(0, 200)}...`,
            },
            hint: "请检查 Cookie 是否有效，或尝试重新登录",
          },
          { status: 500 }
        );
      } catch {
        await browser.close();
        if (tempCardPath) {
          const fs = require("fs");
          try {
            if (fs.existsSync(tempCardPath)) {
              fs.unlinkSync(tempCardPath);
            }
          } catch {}
        }
        throw error;
      }
    }
  } catch (error) {
    console.error("RPA Publish API Error:", error);
    if (tempCardPath) {
      const fs = require("fs");
      try {
        if (fs.existsSync(tempCardPath)) {
          fs.unlinkSync(tempCardPath);
        }
      } catch {}
    }
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "RPA 发布失败",
        hint: "请检查 Cookie 是否有效，或尝试重新登录",
      },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const platform = searchParams.get("platform");

    if (!platform) {
      return NextResponse.json(
        { error: "缺少 platform 参数" },
        { status: 400 }
      );
    }

    const configKey = PLATFORM_ALIASES[platform] || platform;
    const config = PLATFORM_CONFIGS[configKey];
    if (!config) {
      return NextResponse.json(
        { error: `不支持的平台: ${platform}` },
        { status: 400 }
      );
    }

    return NextResponse.json({
      platform,
      loginUrl: config.loginUrl,
      publishUrl: config.publishUrl,
      selectors: config.selectors,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "获取配置失败" },
      { status: 500 }
    );
  }
}
