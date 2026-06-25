import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PLATFORM_PROMPTS: Record<string, string> = {
  wechat: `你是一位资深公众号运营专家。请根据用户提供的主题，创作一篇适合微信公众号发布的深度长文。
要求：
1. 标题吸引眼球，适合公众号传播
2. 内容结构清晰，使用 Markdown 格式
3. 语言风格专业、有深度
4. 适当使用小标题、列表等排版元素
5. 字数在 1500-3000 字之间
6. 结尾有引导关注或互动的话术`,

  xiaohongshu: `你是一位资深小红书运营专家。请根据用户提供的主题，创作一篇适合小红书发布的种草笔记。
要求：
1. 标题要有吸引力，使用 emoji
2. 内容口语化、真实感强
3. 多使用 emoji 和分段
4. 包含「标签」部分，推荐 5-10 个相关话题标签
5. 字数在 300-800 字之间
6. 结尾有互动引导（如"姐妹们觉得呢？"）`,

  douyin: `你是一位资深抖音运营专家。请根据用户提供的主题，创作一个适合抖音发布的短视频脚本。
要求：
1. 包含视频标题、文案、拍摄建议
2. 文案要口语化、有节奏感
3. 包含 3-5 个相关话题标签
4. 建议视频时长 15-60 秒
5. 开头 3 秒要有钩子吸引注意力`,

  video: `你是一位资深视频号运营专家。请根据用户提供的主题，创作一个适合微信视频号发布的内容。
要求：
1. 包含视频标题、描述文案
2. 文案简洁有力
3. 包含相关话题标签
4. 适合中老年用户群体阅读`,

  bilibili: `你是一位资深 B 站 UP 主。请根据用户提供的主题，创作一个适合 B 站发布的视频脚本/专栏文章。
要求：
1. 语言风格年轻化、有梗
2. 包含标题、正文、标签
3. 适合二次元/知识区/生活区风格
4. 有互动引导（一键三连等）`,
};

const FORBIDDEN_WORDS = [
  "最", "第一", "国家级", "最高级", "最佳", "最大", "唯一",
  "绝对", "永远", "100%", "百分百", "万能", "特效药",
];

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { topic, platform, provider, baseUrl, apiKey, model, temperature, maxTokens } = body;

    if (!topic || !apiKey) {
      return NextResponse.json(
        { error: "缺少必要参数: topic 和 apiKey" },
        { status: 400 }
      );
    }

    const systemPrompt = PLATFORM_PROMPTS[platform] || PLATFORM_PROMPTS.wechat;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || "gpt-4",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `请创作关于"${topic}"的内容` },
        ],
        temperature: temperature ?? 0.7,
        max_tokens: maxTokens ?? 2000,
        stream: true,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: error.error?.message || `API 请求失败: ${response.status}` },
        { status: response.status }
      );
    }

    // Stream the response back to client
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            controller.enqueue(value);
          }
        } catch (e) {
          console.error("Stream error:", e);
        } finally {
          controller.close();
          reader.releaseLock();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("AI Generate API Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "服务器内部错误" },
      { status: 500 }
    );
  }
}

export async function PUT(req: NextRequest) {
  try {
    const body = await req.json();
    const { content, targetPlatform, provider, baseUrl, apiKey, model, temperature, maxTokens } = body;

    if (!content || !apiKey) {
      return NextResponse.json(
        { error: "缺少必要参数" },
        { status: 400 }
      );
    }

    const systemPrompt = PLATFORM_PROMPTS[targetPlatform] || PLATFORM_PROMPTS.wechat;

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: model || "gpt-4",
        messages: [
          { role: "system", content: systemPrompt + "\n\n请将用户提供的原文改写为适合目标平台的内容风格。" },
          { role: "user", content: `请将以下内容改写为适合目标平台的内容：\n\n${content}` },
        ],
        temperature: temperature ?? 0.7,
        max_tokens: maxTokens ?? 2000,
        stream: false,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      return NextResponse.json(
        { error: error.error?.message || `API 请求失败: ${response.status}` },
        { status: response.status }
      );
    }

    const data = await response.json();
    const rewritten = data.choices?.[0]?.message?.content || "";

    return NextResponse.json({ content: rewritten });
  } catch (error) {
    console.error("AI Rewrite API Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "服务器内部错误" },
      { status: 500 }
    );
  }
}
