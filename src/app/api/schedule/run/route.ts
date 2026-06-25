import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/schedule/run
 * Execute pending scheduled tasks that are due
 * This can be called by a cron job or manually
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { schedules, accounts, contents } = body;

    if (!schedules || !Array.isArray(schedules)) {
      return NextResponse.json(
        { error: "缺少 schedules 参数" },
        { status: 400 }
      );
    }

    const now = new Date();
    const results = [];

    for (const schedule of schedules) {
      // Only process pending schedules that are due
      if (schedule.status !== "pending") continue;

      const scheduledTime = new Date(schedule.scheduledAt);
      if (scheduledTime > now) continue;

      const content = contents?.find((c: any) => c.id === schedule.contentId);
      const account = accounts?.find((a: any) => a.id === schedule.accountId);

      if (!content || !account) {
        results.push({
          scheduleId: schedule.id,
          status: "failed",
          error: "内容或账号不存在",
        });
        continue;
      }

      try {
        // Determine publish method based on auth type
        if (account.authType === "api") {
          // Use platform API
          const response = await fetch(`${req.nextUrl.origin}/api/platform/publish`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              platform: account.platform,
              title: content.title,
              content: content.content,
              credentials: parseCredentials(account),
            }),
          });

          const data = await response.json();
          results.push({
            scheduleId: schedule.id,
            status: data.success ? "completed" : "failed",
            result: data,
          });
        } else {
          // Use RPA
          const response = await fetch(`${req.nextUrl.origin}/api/rpa/publish`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              platform: account.platform,
              title: content.title,
              content: content.content,
              cookies: account.cookies,
            }),
          });

          const data = await response.json();
          results.push({
            scheduleId: schedule.id,
            status: data.success ? "completed" : "failed",
            result: data,
          });
        }
      } catch (error) {
        results.push({
          scheduleId: schedule.id,
          status: "failed",
          error: error instanceof Error ? error.message : "执行失败",
        });
      }
    }

    return NextResponse.json({
      success: true,
      executed: results.length,
      results,
    });
  } catch (error) {
    console.error("Schedule Run API Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "调度执行失败" },
      { status: 500 }
    );
  }
}

function parseCredentials(account: any) {
  const { token, platform } = account;

  switch (platform) {
    case "wechat": {
      const parts = token?.split(":");
      return {
        appId: parts?.[0] || "",
        appSecret: parts?.[1] || "",
      };
    }
    case "douyin":
      return { accessToken: token };
    case "bilibili":
      return { sessData: token };
    default:
      return { token };
  }
}
