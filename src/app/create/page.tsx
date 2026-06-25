"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOmniOpsStore } from "@/lib/store";
import { generateContentStream, rewriteContent, checkForbiddenWords } from "@/lib/api-client";
import { Sparkles, Wand2, Copy, Check, AlertTriangle, Loader2, Settings } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

const platforms = [
  { value: "wechat", label: "公众号", style: "长文、深度、分段清晰" },
  { value: "xiaohongshu", label: "小红书", style: "短笔记、emoji、种草语气" },
  { value: "douyin", label: "抖音", style: "短文案、钩子开头、互动引导" },
  { value: "video", label: "视频号", style: "中长视频、微信生态导向" },
];

const hotTopics = [
  "2026 AI 趋势预测",
  "ChatGPT 进阶使用技巧",
  "自媒体变现方法论",
  "AIGC 工具实测对比",
  "短视频爆款公式拆解",
];

export default function CreatePage() {
  const router = useRouter();
  const [topic, setTopic] = useState("");
  const [platform, setPlatform] = useState("wechat");
  const [generatedContent, setGeneratedContent] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("create");
  const [error, setError] = useState("");
  const [checkResult, setCheckResult] = useState<{ hasForbidden: boolean; words: string[]; suggestions: string[] } | null>(null);
  const { addContent, aiConfig } = useOmniOpsStore();

  // Rewrite tab states
  const [rewriteSource, setRewriteSource] = useState("");
  const [rewritePlatform, setRewritePlatform] = useState("xiaohongshu");
  const [rewriteResult, setRewriteResult] = useState("");
  const [isRewriting, setIsRewriting] = useState(false);
  const [rewriteError, setRewriteError] = useState("");

  const handleGenerate = async () => {
    if (!topic.trim()) return;
    setIsGenerating(true);
    setError("");
    setGeneratedContent("");

    try {
      if (!aiConfig.apiKey) {
        setError("请先配置 AI API Key，前往设置页面配置");
        setIsGenerating(false);
        return;
      }

      // Use streaming for better UX
      const stream = generateContentStream(aiConfig, {
        topic,
        platform,
      });

      let fullContent = "";
      for await (const chunk of stream) {
        fullContent += chunk;
        setGeneratedContent(fullContent);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "生成失败，请检查 API 配置");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(generatedContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSave = () => {
    const platformName = platforms.find(p => p.value === platform)?.label || "公众号";
    addContent({
      id: Date.now().toString(),
      title: topic,
      content: generatedContent,
      platform: platformName,
      status: "draft",
      createdAt: new Date().toISOString(),
    });
    setTopic("");
    setGeneratedContent("");
    alert("内容已保存到草稿箱！");
  };

  const handleSaveAndDispatch = () => {
    const platformName = platforms.find(p => p.value === platform)?.label || "公众号";
    addContent({
      id: Date.now().toString(),
      title: topic,
      content: generatedContent,
      platform: platformName,
      status: "draft",
      createdAt: new Date().toISOString(),
    });
    setTopic("");
    setGeneratedContent("");
    router.push("/dispatch");
  };

  const handleRewrite = async () => {
    if (!rewriteSource.trim()) return;
    setIsRewriting(true);
    setRewriteError("");
    setRewriteResult("");

    try {
      if (!aiConfig.apiKey) {
        setRewriteError("请先配置 AI API Key，前往设置页面配置");
        setIsRewriting(false);
        return;
      }
      const result = await rewriteContent(aiConfig, rewriteSource, rewritePlatform);
      setRewriteResult(result);
    } catch (err) {
      setRewriteError(err instanceof Error ? err.message : "改写失败");
    } finally {
      setIsRewriting(false);
    }
  };

  const handleCheck = async () => {
    if (!generatedContent) return;
    const result = await checkForbiddenWords(generatedContent);
    setCheckResult(result);
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">AI 内容创作台</h1>
          <p className="text-muted-foreground mt-1">输入主题，AI 自动生成多平台适配内容</p>
        </div>
        <Link href="/settings">
          <Button variant="outline" className="gap-2">
            <Settings className="h-4 w-4" />
            AI 配置
          </Button>
        </Link>
      </div>

      {!aiConfig.apiKey && (
        <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            <span>尚未配置 AI API Key，当前使用模拟数据。请前往设置页面配置真实 API。</span>
          </div>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList>
          <TabsTrigger value="create">智能创作</TabsTrigger>
          <TabsTrigger value="rewrite">风格改写</TabsTrigger>
          <TabsTrigger value="check">违禁词检测</TabsTrigger>
        </TabsList>

        <TabsContent value="create" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Input Panel */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-primary" />
                  创作参数
                </CardTitle>
                <CardDescription>设置内容主题和目标平台</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium mb-2 block">内容主题</label>
                  <Input
                    placeholder="输入你想创作的主题..."
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">目标平台</label>
                  <Select value={platform} onValueChange={setPlatform}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {platforms.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          {p.label} - {p.style}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-sm font-medium mb-2 block">热门选题推荐</label>
                  <div className="flex flex-wrap gap-2">
                    {hotTopics.map((t) => (
                      <Badge
                        key={t}
                        variant="secondary"
                        className="cursor-pointer hover:bg-primary/20"
                        onClick={() => setTopic(t)}
                      >
                        {t}
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-lg bg-muted/50 text-sm">
                  <p className="text-muted-foreground">当前 AI 配置:</p>
                  <p className="font-medium">{aiConfig.provider} / {aiConfig.model}</p>
                  <p className="text-xs text-muted-foreground mt-1">{aiConfig.baseUrl}</p>
                </div>

                <Button
                  className="w-full gap-2"
                  onClick={handleGenerate}
                  disabled={isGenerating || !topic.trim()}
                >
                  {isGenerating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      AI 生成中...
                    </>
                  ) : (
                    <>
                      <Wand2 className="h-4 w-4" />
                      生成内容
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            {/* Output Panel */}
            <Card>
              <CardHeader>
                <CardTitle>生成结果</CardTitle>
                <CardDescription>AI 生成的内容预览</CardDescription>
              </CardHeader>
              <CardContent>
                {error ? (
                  <div className="p-4 rounded-lg bg-destructive/10 text-destructive text-sm">
                    {error}
                  </div>
                ) : generatedContent ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-muted/50 min-h-[300px] whitespace-pre-wrap text-sm">
                      {generatedContent}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="gap-2" onClick={handleCopy}>
                        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                        {copied ? "已复制" : "复制"}
                      </Button>
                      <Button variant="outline" className="gap-2" onClick={handleSave}>
                        保存草稿
                      </Button>
                      <Button className="gap-2" onClick={handleSaveAndDispatch}>
                        去分发
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                    <div className="text-center">
                      <Sparkles className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>输入主题后点击生成，AI 将为你创作内容</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="rewrite">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>原文</CardTitle>
                <CardDescription>粘贴需要改写的内容</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Textarea
                  placeholder="粘贴需要改写的内容..."
                  className="min-h-[300px]"
                  value={rewriteSource}
                  onChange={(e) => setRewriteSource(e.target.value)}
                />
                <div className="flex gap-4">
                  <Select value={rewritePlatform} onValueChange={setRewritePlatform}>
                    <SelectTrigger className="w-[200px]">
                      <SelectValue placeholder="选择目标平台" />
                    </SelectTrigger>
                    <SelectContent>
                      {platforms.map((p) => (
                        <SelectItem key={p.value} value={p.value}>
                          {p.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button className="gap-2" onClick={handleRewrite} disabled={isRewriting || !rewriteSource.trim()}>
                    {isRewriting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
                    {isRewriting ? "改写中..." : "一键改写"}
                  </Button>
                </div>
                {rewriteError && (
                  <div className="p-4 rounded-lg bg-destructive/10 text-destructive text-sm">
                    {rewriteError}
                  </div>
                )}
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>改写结果</CardTitle>
                <CardDescription>AI 改写后的内容</CardDescription>
              </CardHeader>
              <CardContent>
                {rewriteResult ? (
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-muted/50 min-h-[300px] whitespace-pre-wrap text-sm">
                      {rewriteResult}
                    </div>
                    <div className="flex gap-2">
                      <Button variant="outline" className="gap-2" onClick={() => { navigator.clipboard.writeText(rewriteResult); }}>
                        <Copy className="h-4 w-4" /> 复制
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-[300px] text-muted-foreground">
                    <p>输入内容后点击改写</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="check">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-amber-400" />
                违禁词检测
              </CardTitle>
              <CardDescription>自动检测各平台敏感词汇</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                placeholder="粘贴需要检测的内容..."
                className="min-h-[200px]"
                value={generatedContent}
                onChange={(e) => setGeneratedContent(e.target.value)}
              />
              <Button className="gap-2" onClick={handleCheck}>
                <AlertTriangle className="h-4 w-4" />
                开始检测
              </Button>
              {checkResult && (
                <div className={`p-4 rounded-lg ${checkResult.hasForbidden ? 'bg-destructive/10 text-destructive' : 'bg-emerald-500/10 text-emerald-400'}`}>
                  {checkResult.hasForbidden ? (
                    <div>
                      <p className="font-medium">检测到违禁词：</p>
                      <ul className="mt-2 space-y-1">
                        {checkResult.words.map((word, i) => (
                          <li key={i} className="text-sm">{word} - {checkResult.suggestions[i]}</li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p>未检测到违禁词，内容安全</p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
