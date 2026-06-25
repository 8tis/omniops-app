// Frontend API Client - talks to Next.js API Routes
// This keeps API keys secure on the server side

import { AIConfig } from "./store";

export interface GenerateOptions {
  topic: string;
  platform: string;
}

export async function* generateContentStream(
  config: AIConfig,
  options: GenerateOptions
): AsyncGenerator<string, void, unknown> {
  const response = await fetch("/api/ai/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: options.topic,
      platform: options.platform,
      provider: config.provider,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model: config.model,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `生成失败: HTTP ${response.status}`);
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
        if (!trimmed || !trimmed.startsWith("data:")) continue;
        const data = trimmed.slice(5).trim();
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
  const response = await fetch("/api/ai/generate", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      content,
      targetPlatform,
      provider: config.provider,
      baseUrl: config.baseUrl,
      apiKey: config.apiKey,
      model: config.model,
      temperature: config.temperature,
      maxTokens: config.maxTokens,
    }),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new Error(error.error || `改写失败: HTTP ${response.status}`);
  }

  const data = await response.json();
  return data.content || "";
}

export async function publishViaRPA(params: {
  platform: string;
  title: string;
  content: string;
  cookies?: Record<string, string>;
}) {
  const response = await fetch("/api/rpa/publish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "RPA 发布失败");
  }
  return data;
}

export async function publishViaPlatformAPI(params: {
  platform: string;
  title: string;
  content: string;
  credentials: Record<string, string>;
  cookies?: Record<string, string>;
}) {
  const response = await fetch("/api/platform/publish", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "平台 API 发布失败");
  }
  return data;
}

export async function runScheduledTasks(params: {
  schedules: any[];
  accounts: any[];
  contents: any[];
}) {
  const response = await fetch("/api/schedule/run", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "调度执行失败");
  }
  return data;
}

export async function checkForbiddenWords(text: string): Promise<{
  hasForbidden: boolean;
  words: string[];
  suggestions: string[];
}> {
  const forbiddenWords = [
    "最", "第一", "国家级", "最高级", "最佳", "最大", "唯一",
    "绝对", "永远", "100%", "百分百", "万能", "特效药",
  ];

  const found: string[] = [];
  for (const word of forbiddenWords) {
    if (text.includes(word)) found.push(word);
  }

  return {
    hasForbidden: found.length > 0,
    words: found,
    suggestions: found.map((w) => `建议替换"${w}"为更中性的表达`),
  };
}

// ─── Cookie Extraction API ───────────────────────────────────
export interface CookieExtractionStartResponse {
  sessionId: string;
  loginUrl: string;
  type: "qrcode" | "password" | "sms";
  qrImage?: string;
  mode: "headless" | "url_only";
  message: string;
}

export interface CookieExtractionStatusResponse {
  status: "waiting" | "completed" | "failed";
  platform: string;
  cookies?: Record<string, string>;
  error?: string;
  loginUrl: string;
  qrImage?: string;
  elapsed: number;
}

/**
 * Start backend cookie extraction session
 */
export async function startCookieExtraction(platform: string): Promise<CookieExtractionStartResponse> {
  const response = await fetch("/api/cookies/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ platform }),
  });

  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "启动 Cookie 提取失败");
  }
  return data;
}

/**
 * Poll for cookie extraction status
 */
export async function pollCookieExtraction(sessionId: string): Promise<CookieExtractionStatusResponse> {
  const response = await fetch(`/api/cookies/extract?sessionId=${sessionId}`);
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "获取会话状态失败");
  }
  return data;
}

/**
 * Cancel cookie extraction session
 */
export async function cancelCookieExtraction(sessionId: string): Promise<{ success: boolean; message: string }> {
  const response = await fetch(`/api/cookies/extract?sessionId=${sessionId}`, {
    method: "DELETE",
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "取消会话失败");
  }
  return data;
}

// ─── Credential Verification API ─────────────────────────────
export interface VerificationResult {
  valid: boolean;
  message: string;
  userInfo?: any;
}

/**
 * Verify platform credentials/cookies
 */
export async function verifyPlatformCredentials(params: {
  platform: string;
  credentials?: Record<string, string>;
  cookies?: Record<string, string>;
}): Promise<VerificationResult> {
  const response = await fetch("/api/platform/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(params),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error || "验证失败");
  }
  return data;
}
