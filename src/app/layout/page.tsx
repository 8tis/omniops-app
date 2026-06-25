"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Palette, Image, Type, Layout, Smartphone, Monitor } from "lucide-react";

const templates = [
  { id: "default", name: "默认模板", platform: "公众号", preview: "简洁大方，适合大多数场景" },
  { id: "tech", name: "科技风格", platform: "公众号", preview: "深色背景，代码高亮，适合技术类内容" },
  { id: "business", name: "商务风格", platform: "公众号", preview: "专业稳重，适合商业分析类内容" },
  { id: "xiaohongshu-1", name: "小红书图卡 1", platform: "小红书", preview: "3:4 竖版图卡，适合种草笔记" },
  { id: "xiaohongshu-2", name: "小红书图卡 2", platform: "小红书", preview: "拼图风格，适合对比测评" },
  { id: "douyin-1", name: "抖音封面 1", platform: "抖音", preview: "大字报风格，吸睛标题" },
  { id: "douyin-2", name: "抖音封面 2", platform: "抖音", preview: "人物特写 + 标题叠加" },
];

export default function LayoutPage() {
  const [selectedTemplate, setSelectedTemplate] = useState("default");
  const [previewPlatform, setPreviewPlatform] = useState("wechat");

  const filteredTemplates = templates.filter(
    (t) =>
      previewPlatform === "all" ||
      (previewPlatform === "wechat" && t.platform === "公众号") ||
      (previewPlatform === "xiaohongshu" && t.platform === "小红书") ||
      (previewPlatform === "douyin" && t.platform === "抖音")
  );

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">智能排版适配器</h1>
        <p className="text-muted-foreground mt-1">一次创作，自动适配各平台排版规范</p>
      </div>

      <Tabs defaultValue="templates" className="space-y-6">
        <TabsList>
          <TabsTrigger value="templates">模板库</TabsTrigger>
          <TabsTrigger value="preview">实时预览</TabsTrigger>
          <TabsTrigger value="brand">品牌规范</TabsTrigger>
        </TabsList>

        <TabsContent value="templates" className="space-y-6">
          <div className="flex items-center gap-4">
            <Select value={previewPlatform} onValueChange={setPreviewPlatform}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="选择平台" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部平台</SelectItem>
                <SelectItem value="wechat">公众号</SelectItem>
                <SelectItem value="xiaohongshu">小红书</SelectItem>
                <SelectItem value="douyin">抖音</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map((template) => (
              <Card
                key={template.id}
                className={`cursor-pointer transition-colors ${
                  selectedTemplate === template.id
                    ? "border-primary bg-primary/5"
                    : "hover:bg-muted/50"
                }`}
                onClick={() => setSelectedTemplate(template.id)}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{template.name}</CardTitle>
                    <Badge variant="outline">{template.platform}</Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-32 rounded-lg bg-muted/50 flex items-center justify-center mb-3">
                    <Layout className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">{template.preview}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="preview">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>编辑区</CardTitle>
                <CardDescription>输入 Markdown 格式内容</CardDescription>
              </CardHeader>
              <CardContent>
                <Textarea
                  className="min-h-[400px] font-mono"
                  placeholder="# 标题\n\n正文内容...\n\n## 小标题\n\n- 列表项 1\n- 列表项 2\n- 列表项 3"
                  defaultValue={`# AI 工具提效指南

## 为什么需要 AI 工具

在信息爆炸的时代，效率就是竞争力。AI 工具可以帮助我们：

- 自动化重复性工作
- 快速生成内容草稿
- 数据分析与洞察

## 推荐工具清单

1. **ChatGPT** - 通用型 AI 助手
2. **Midjourney** - AI 绘画工具
3. **Notion AI** - 笔记与知识管理

## 结语

掌握 AI 工具，让工作更高效！`}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>预览区</CardTitle>
                <CardDescription>实时预览排版效果</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="p-4 rounded-lg bg-muted/50 min-h-[400px]">
                  <div className="prose prose-invert max-w-none">
                    <h1 className="text-2xl font-bold mb-4">AI 工具提效指南</h1>
                    <h2 className="text-lg font-semibold mt-6 mb-3">为什么需要 AI 工具</h2>
                    <p className="text-muted-foreground mb-4">
                      在信息爆炸的时代，效率就是竞争力。AI 工具可以帮助我们：
                    </p>
                    <ul className="list-disc list-inside space-y-2 text-muted-foreground mb-4">
                      <li>自动化重复性工作</li>
                      <li>快速生成内容草稿</li>
                      <li>数据分析与洞察</li>
                    </ul>
                    <h2 className="text-lg font-semibold mt-6 mb-3">推荐工具清单</h2>
                    <ol className="list-decimal list-inside space-y-2 text-muted-foreground mb-4">
                      <li>
                        <strong>ChatGPT</strong> - 通用型 AI 助手
                      </li>
                      <li>
                        <strong>Midjourney</strong> - AI 绘画工具
                      </li>
                      <li>
                        <strong>Notion AI</strong> - 笔记与知识管理
                      </li>
                    </ol>
                    <h2 className="text-lg font-semibold mt-6 mb-3">结语</h2>
                    <p className="text-muted-foreground">掌握 AI 工具，让工作更高效！</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="brand">
          <Card>
            <CardHeader>
              <CardTitle>品牌规范设置</CardTitle>
              <CardDescription>自定义品牌色、字体和 Logo</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="text-sm font-medium mb-2 block">品牌主色</label>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary" />
                    <Input defaultValue="#38bdf8" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">辅助色</label>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-accent" />
                    <Input defaultValue="#818cf8" />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-2 block">字体</label>
                  <Select defaultValue="system">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="system">系统默认</SelectItem>
                      <SelectItem value="noto">Noto Sans SC</SelectItem>
                      <SelectItem value="pingfang">PingFang SC</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <Button>保存品牌设置</Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
