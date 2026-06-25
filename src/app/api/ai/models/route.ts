import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/ai/models?baseUrl=...&apiKey=...&provider=...
 * Fetch available models from the AI provider's /models endpoint
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const baseUrl = searchParams.get("baseUrl");
    const apiKey = searchParams.get("apiKey");
    const provider = searchParams.get("provider") || "openai";

    if (!baseUrl || !apiKey) {
      return NextResponse.json(
        { error: "缺少 baseUrl 或 apiKey 参数" },
        { status: 400 }
      );
    }

    // Anthropic uses a different API format
    if (provider === "anthropic") {
      // Anthropic doesn't have a public /models endpoint, return known models
      return NextResponse.json({
        models: [
          { id: "claude-sonnet-4-20250514", name: "Claude Sonnet 4" },
          { id: "claude-opus-4-20250514", name: "Claude Opus 4" },
          { id: "claude-3-7-sonnet-20250219", name: "Claude 3.7 Sonnet" },
          { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet" },
          { id: "claude-3-5-haiku-20241022", name: "Claude 3.5 Haiku" },
          { id: "claude-3-opus-20240229", name: "Claude 3 Opus" },
        ],
      });
    }

    // OpenAI-compatible API (includes custom proxies)
    const url = `${baseUrl.replace(/\/$/, "")}/models`;
    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      return NextResponse.json(
        {
          error: errorData.error?.message || `获取模型列表失败: HTTP ${response.status}`,
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    // Normalize the response — OpenAI returns { data: [{ id, ... }] }
    const models = (data.data || data.models || []).map((m: any) => ({
      id: m.id || m.name,
      name: m.id || m.name,
      owned_by: m.owned_by || m.owned_by || "",
    }));

    // Sort models alphabetically
    models.sort((a: any, b: any) => a.id.localeCompare(b.id));

    return NextResponse.json({ models });
  } catch (error) {
    console.error("AI Models API Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "获取模型列表失败" },
      { status: 500 }
    );
  }
}
