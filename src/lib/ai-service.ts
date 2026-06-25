import { AIConfig } from "./store";

export interface GenerateOptions {
  topic: string;
  platform: string;
  style?: string;
  length?: number;
}

const PLATFORM_PROMPTS: Record<string, string> = {
  wechat: `你是一位资深公众号运营专家。请将以下主题改写为公众号长文风格。
要求：
1. 字数控制在 1500-3000 字
2. 分段清晰，使用小标题
3. 深度分析，有理有据
4. 结尾有总结和引导关注

主题：`,
  xiaohongshu: `你是一位资深小红书运营专家。请将以下主题改写为小红书笔记风格。
要求：
1. 字数控制在 300-800 字
2. 使用大量 emoji 增加可读性
3. 添加 3-5 个相关 #话题标签
4. 语气亲切、口语化，像朋友分享
5. 开头要有吸引力强的 hook
6. 结尾引导互动（提问/求点赞/求关注）

主题：`,
  douyin: `你是一位资深抖音运营专家。请将以下主题改写为抖音文案风格。
要求：
1. 生成 100-300 字脚本
2. 强 hook 开头，前 3 秒抓住注意力
3. 增加互动话术（提问、挑战、投票）
4. 节奏感强，适合口播

主题：`,
  video: `你是一位资深视频号运营专家。请将以下主题改写为视频号脚本风格。
要求：
1. 生成 500-1000 字脚本
2. 增加微信生态引导语（关注公众号、添加微信等）
3. 适合中长视频，内容有深度

主题：`,
};

export async function generateContent(
  config: AIConfig,
  options: GenerateOptions
): Promise<string> {
  const { topic, platform } = options;
  const systemPrompt = PLATFORM_PROMPTS[platform] || PLATFORM_PROMPTS.wechat;
  const userPrompt = `${systemPrompt}${topic}`;

  if (!config.apiKey) {
    throw new Error("请先配置 AI API Key");
  }

  try {
    const response = await fetch(`${config.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.apiKey}`,
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          {
            role: "system",
            content: "你是一位专业的内容创作助手，擅长根据不同平台的特点生成优质内容。",
          },
          { role: "user", content: userPrompt },
        ],
        temperature: config.temperature,
        max_tokens: config.maxTokens,
        stream: false,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.error?.message || `API 请求失败: ${response.status}`);
    }

    const data = await response.json();
    return data.choices?.[0]?.message?.content || "";
  } catch (error) {
    console.error("AI 生成失败:", error);
    throw error;
  }
}

export async function* generateContentStream(
  config: AIConfig,
  options: GenerateOptions
): AsyncGenerator<string, void, unknown> {
  const { topic, platform } = options;
  const systemPrompt = PLATFORM_PROMPTS[platform] || PLATFORM_PROMPTS.wechat;
  const userPrompt = `${systemPrompt}${topic}`;

  if (!config.apiKey) {
    throw new Error("请先配置 AI API Key");
  }

  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: [
        {
          role: "system",
          content: "你是一位专业的内容创作助手，擅长根据不同平台的特点生成优质内容。",
        },
        { role: "user", content: userPrompt },
      ],
      temperature: config.temperature,
      max_tokens: config.maxTokens,
      stream: true,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error?.message || `API 请求失败: ${response.status}`);
  }

  const reader = response.body?.getReader();
  if (!reader) throw new Error("无法读取响应流");

  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || !trimmed.startsWith("data: ")) continue;
        const data = trimmed.slice(6);
        if (data === "[DONE]") return;

        try {
          const parsed = JSON.parse(data);
          const content = parsed.choices?.[0]?.delta?.content;
          if (content) yield content;
        } catch {
          // Ignore parse errors for incomplete chunks
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export async function rewriteContent(
  config: AIConfig,
  content: string,
  targetPlatform: string
): Promise<string> {
  const prompt = `请将以下内容改写为${targetPlatform}风格：\n\n${content}`;

  return generateContent(config, {
    topic: prompt,
    platform: targetPlatform,
  });
}

export async function checkForbiddenWords(text: string): Promise<{
  hasForbidden: boolean;
  words: string[];
  suggestions: string[];
}> {
  // 基础违禁词库
  const forbiddenWords = [
    "赌博", "色情", "暴力", "毒品", "诈骗",
    // 可扩展更多
  ];

  const found: string[] = [];
  for (const word of forbiddenWords) {
    if (text.includes(word)) {
      found.push(word);
    }
  }

  return {
    hasForbidden: found.length > 0,
    words: found,
    suggestions: found.map((w) => `建议替换 "${w}" 为其他表述`),
  };
}
