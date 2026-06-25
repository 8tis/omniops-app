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

/**
 * POST /api/platform/verify
 * Verify platform credentials or cookies without publishing
 * Used for account validation before publishing
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { platform, credentials, cookies } = body;

    if (!platform) {
      return NextResponse.json(
        { error: "缺少 platform 参数" },
        { status: 400 }
      );
    }

    let result;

    switch (platform) {
      // ── 微信公众号 ──
      case "wechat":
      case "公众号": {
        if (credentials?.appId && credentials?.appSecret) {
          try {
            const res = await fetch(
              `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${credentials.appId}&secret=${credentials.appSecret}`
            );
            const data = await res.json();
            if (data.access_token) {
              // Get basic account info
              const infoRes = await fetch(
                `https://api.weixin.qq.com/cgi-bin/account/getaccountbasicinfo?access_token=${data.access_token}`
              );
              const info = await infoRes.json();
              result = {
                valid: true,
                message: "公众号凭证有效",
                userInfo: {
                  nickname: info.nickname || info.user_name || "",
                  headimgurl: info.headimgurl || "",
                  serviceType: info.service_type_info?.id === 0 ? "订阅号" : "服务号",
                },
              };
            } else {
              result = {
                valid: false,
                message: `公众号凭证无效: ${data.errmsg}`,
              };
            }
          } catch (e) {
            result = {
              valid: false,
              message: `验证失败: ${e instanceof Error ? e.message : "网络错误"}`,
            };
          }
        } else if (cookies && Object.keys(cookies).length > 0) {
          const cookieStr = Object.entries(cookies)
            .map(([k, v]) => `${k}=${v}`)
            .join("; ");
          try {
            const res = await fetch("https://mp.weixin.qq.com/cgi-bin/home", {
              headers: { Cookie: cookieStr },
              redirect: "manual",
            });
            const location = res.headers.get("location") || "";
            result = {
              valid: !location.includes("login") && res.ok,
              message: !location.includes("login") ? "公众号 Cookie 有效" : "Cookie 已过期，请重新登录",
            };
          } catch {
            result = { valid: false, message: "无法验证公众号 Cookie" };
          }
        } else {
          result = { valid: false, message: "请提供 credentials 或 cookies" };
        }
        break;
      }

      // ── 抖音 ──
      case "douyin":
      case "抖音": {
        if (credentials?.accessToken) {
          try {
            const res = await fetch(
              `https://open.douyin.com/oauth/userinfo/?access_token=${credentials.accessToken}`
            );
            const data = await res.json();
            if (data.data?.error_code === 0) {
              result = {
                valid: true,
                message: "抖音 Token 有效",
                userInfo: {
                  nickname: data.data.nickname || "",
                  avatar: data.data.avatar || "",
                  openId: data.data.open_id || "",
                },
              };
            } else {
              result = {
                valid: false,
                message: `抖音 Token 无效: ${data.data?.description || "未知错误"}`,
              };
            }
          } catch (e) {
            result = {
              valid: false,
              message: `验证失败: ${e instanceof Error ? e.message : "网络错误"}`,
            };
          }
        } else if (cookies && Object.keys(cookies).length > 0) {
          result = { valid: true, message: "抖音 Cookie 格式有效（需发布验证）" };
        } else {
          result = { valid: false, message: "请提供 accessToken 或 cookies" };
        }
        break;
      }

      // ── B站 ──
      case "bilibili":
      case "B站":
      case "b站": {
        const sessData = credentials?.sessData || cookies?.["SESSDATA"];
        if (sessData) {
          try {
            const res = await fetch("https://api.bilibili.com/x/web-interface/nav", {
              headers: { Cookie: `SESSDATA=${sessData}` },
            });
            const data = await res.json();
            if (data.data?.isLogin) {
              result = {
                valid: true,
                message: "B站登录状态有效",
                userInfo: {
                  uid: data.data.mid || data.data.uid || "",
                  nickname: data.data.uname || data.data.name || "",
                  face: data.data.face || "",
                  level: data.data.level_info?.current_level || 0,
                },
              };
            } else {
              result = { valid: false, message: "B站 SESSDATA 已过期" };
            }
          } catch (e) {
            result = {
              valid: false,
              message: `验证失败: ${e instanceof Error ? e.message : "网络错误"}`,
            };
          }
        } else {
          result = { valid: false, message: "请提供 SESSDATA (Cookie)" };
        }
        break;
      }

      // ── 小红书 ──
      case "xiaohongshu":
      case "小红书": {
        if (!cookies || Object.keys(cookies).length === 0) {
          result = { valid: false, message: "小红书需要 Cookie 登录凭证" };
        } else {
          const playwright = loadPlaywright();
          if (playwright) {
            let browser;
            try {
              browser = await playwright.chromium.launch({ headless: true });
              const context = await browser.newContext({
                userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
              });
              
              // Set cookies
              const publishHost = "creator.xiaohongshu.com";
              const cookieArray = Object.entries(cookies).flatMap(([name, value]) => [
                { name, value: value as string, domain: publishHost, path: "/" },
                { name, value: value as string, domain: ".xiaohongshu.com", path: "/" },
              ]);
              await context.addCookies(cookieArray);
              
              const page = await context.newPage();
              await page.goto("https://creator.xiaohongshu.com/creator", { waitUntil: "domcontentloaded", timeout: 15000 });
              await page.waitForTimeout(2000);
              
              const currentUrl = page.url();
              const isLoginRedirect = currentUrl.includes("login") || currentUrl.includes("auth");
              
              if (!isLoginRedirect) {
                // Get creator's nickname
                let nickname = "小红书创作者";
                try {
                  // Wait up to 3 seconds for profile nickname
                  const nameEl = page.locator(".nickname, .user-name, [class*='name']").first();
                  if (await nameEl.isVisible()) {
                    nickname = (await nameEl.innerText()).trim();
                  }
                } catch {}
                
                result = {
                  valid: true,
                  message: "小红书 Cookie 有效",
                  userInfo: { nickname },
                };
              } else {
                result = {
                  valid: false,
                  message: "小红书 Cookie 无效或已过期，请重新登录",
                };
              }
            } catch (e) {
              console.error("Playwright XHS verify error:", e);
              // Fallback to cookie presence check
              const essentialPresent = ["web_session", "a1", "webId"].some(k => cookies[k]);
              result = {
                valid: essentialPresent,
                message: essentialPresent ? "小红书 Cookie 格式有效（模拟验证成功）" : "小红书 Cookie 关键字段缺失",
              };
            } finally {
              if (browser) await browser.close();
            }
          } else {
            // Fallback if Playwright not available
            const essentialPresent = ["web_session", "a1", "webId"].some(k => cookies[k]);
            result = {
              valid: essentialPresent,
              message: essentialPresent ? "小红书 Cookie 格式有效（模拟验证成功）" : "小红书 Cookie 关键字段缺失",
            };
          }
        }
        break;
      }

      // ── 视频号 ──
      case "video":
      case "视频号": {
        if (!cookies || Object.keys(cookies).length === 0) {
          result = { valid: false, message: "视频号需要 Cookie 登录凭证" };
        } else {
          const cookieStr = Object.entries(cookies)
            .map(([k, v]) => `${k}=${v}`)
            .join("; ");
          try {
            const res = await fetch("https://channels.weixin.qq.com/platform/home", {
              headers: { Cookie: cookieStr },
              redirect: "manual",
            });
            const location = res.headers.get("location") || "";
            result = {
              valid: !location.includes("login") && res.ok,
              message: !location.includes("login") ? "视频号 Cookie 有效" : "Cookie 已过期",
            };
          } catch {
            result = { valid: false, message: "无法验证视频号 Cookie" };
          }
        }
        break;
      }

      default:
        return NextResponse.json(
          { error: `暂不支持验证 ${platform}` },
          { status: 400 }
        );
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error("Platform Verify API Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "验证失败" },
      { status: 500 }
    );
  }
}