"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useOmniOpsStore } from "@/lib/store";
import { Eye, Heart, MessageCircle, Share2, TrendingUp, BarChart3, Download, FileSpreadsheet, FileJson, FileText } from "lucide-react";

const platformStats = [
  { platform: "公众号", posts: 45, views: 12800, likes: 890, comments: 234, shares: 156, followers: 8500, growth: 3.2 },
  { platform: "小红书", posts: 32, views: 25600, likes: 3400, comments: 567, shares: 890, followers: 12500, growth: 8.7 },
  { platform: "抖音", posts: 28, views: 89200, likes: 12500, comments: 1890, shares: 2340, followers: 38000, growth: 12.4 },
  { platform: "B站", posts: 15, views: 3200, likes: 567, comments: 89, shares: 123, followers: 5600, growth: 5.1 },
  { platform: "视频号", posts: 22, views: 8900, likes: 1234, comments: 345, shares: 456, followers: 3200, growth: 6.8 },
];

const topContents = [
  { title: "2026 AI 趋势预测", platform: "公众号", views: 5200, likes: 340, comments: 89, shares: 56, date: "2026-06-15" },
  { title: "ChatGPT 进阶技巧", platform: "小红书", views: 8900, likes: 1200, comments: 234, shares: 345, date: "2026-06-14" },
  { title: "自媒体变现方法论", platform: "抖音", views: 15600, likes: 2300, comments: 567, shares: 789, date: "2026-06-13" },
  { title: "AIGC 工具实测", platform: "公众号", views: 3800, likes: 267, comments: 56, shares: 34, date: "2026-06-12" },
  { title: "短视频爆款公式", platform: "小红书", views: 6700, likes: 890, comments: 178, shares: 234, date: "2026-06-11" },
];

const weeklyData = [
  { week: "第18周", views: 18200, likes: 2450, comments: 380, shares: 520 },
  { week: "第19周", views: 21500, likes: 3100, comments: 420, shares: 610 },
  { week: "第20周", views: 19800, likes: 2800, comments: 390, shares: 580 },
  { week: "第21周", views: 25600, likes: 3600, comments: 510, shares: 720 },
  { week: "第22周", views: 28900, likes: 4200, comments: 580, shares: 850 },
  { week: "第23周", views: 32100, likes: 4700, comments: 620, shares: 920 },
];

const MAX_BAR_WIDTH = 200;

export default function AnalyticsPage() {
  const { accounts } = useOmniOpsStore();
  const [exporting, setExporting] = useState<string | null>(null);

  // ── Export Functions ──
  const exportCSV = () => {
    setExporting("csv");
    try {
      const headers = ["平台", "内容数", "阅读量", "点赞", "评论", "分享", "粉丝", "增长率(%)"];
      const rows = platformStats.map(p => [
        p.platform, p.posts, p.views, p.likes, p.comments, p.shares, p.followers, p.growth
      ]);

      const csvContent = [
        headers.join(","),
        ...rows.map(r => r.join(",")),
        "",
        "爆款内容排行",
        "标题,平台,阅读量,点赞,评论,分享,日期",
        ...topContents.map(c => `"${c.title}",${c.platform},${c.views},${c.likes},${c.comments},${c.shares},${c.date}`),
      ].join("\n");

      downloadFile(csvContent, `omniops_analytics_${new Date().toISOString().split("T")[0]}.csv`, "text/csv");
    } finally {
      setTimeout(() => setExporting(null), 1000);
    }
  };

  const exportJSON = () => {
    setExporting("json");
    try {
      const data = {
        exportDate: new Date().toISOString(),
        platformStats,
        topContents,
        weeklyData,
        accounts: accounts.map(a => ({
          name: a.name,
          platform: a.platform,
          followers: a.followers,
          authType: a.authType,
          status: a.status,
        })),
      };
      downloadFile(JSON.stringify(data, null, 2), `omniops_analytics_${new Date().toISOString().split("T")[0]}.json`, "application/json");
    } finally {
      setTimeout(() => setExporting(null), 1000);
    }
  };

  const exportReport = () => {
    setExporting("report");
    try {
      const totalViews = platformStats.reduce((s, p) => s + p.views, 0);
      const totalLikes = platformStats.reduce((s, p) => s + p.likes, 0);
      const totalComments = platformStats.reduce((s, p) => s + p.comments, 0);
      const totalShares = platformStats.reduce((s, p) => s + p.shares, 0);
      const totalPosts = platformStats.reduce((s, p) => s + p.posts, 0);

      const report = `OmniOps 数据分析报告
生成日期: ${new Date().toLocaleDateString()}

━━━ 总体概览 ━━━
总阅读量: ${totalViews.toLocaleString()}
总点赞: ${totalLikes.toLocaleString()}
总评论: ${totalComments.toLocaleString()}
总分享: ${totalShares.toLocaleString()}
总内容: ${totalPosts} 篇
平均互动率: ${((totalLikes + totalComments + totalShares) / totalViews * 100).toFixed(1)}%

━━━ 平台对比 ━━━
${platformStats.map(p =>
  `${p.platform}: ${p.views.toLocaleString()} 阅读 | ${p.likes.toLocaleString()} 点赞 | ${p.followers.toLocaleString()} 粉丝 | 增长率 ${p.growth}%`
).join("\n")}

━━━ 排行 Top 5 ━━━
${topContents.map((c, i) =>
  `${i + 1}. 《${c.title}》(${c.platform}) - ${c.views.toLocaleString()} 阅读`
).join("\n")}

━━━ 周趋势 ━━━
${weeklyData.map(w =>
  `${w.week}: ${w.views.toLocaleString()} 阅读 | ${w.likes.toLocaleString()} 点赞 | ${w.shares.toLocaleString()} 分享`
).join("\n")}

━━━ 账号概览 ━━━
${accounts.map(a =>
  `${a.name}(${a.platform}): ${a.followers?.toLocaleString() || 0} 粉丝 - ${a.status === "active" ? "正常" : "异常"}`
).join("\n") || "(暂无绑定账号)"}
`;

      downloadFile(report, `omniops_report_${new Date().toISOString().split("T")[0]}.txt`, "text/plain");
    } finally {
      setTimeout(() => setExporting(null), 1000);
    }
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const maxViews = Math.max(...platformStats.map(p => p.views));

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">数据驾驶舱</h1>
          <p className="text-muted-foreground mt-1">跨平台数据聚合与智能分析</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" className="gap-1" onClick={exportCSV} disabled={exporting === "csv"}>
            <FileSpreadsheet className="h-4 w-4" />
            {exporting === "csv" ? "导出中..." : "CSV"}
          </Button>
          <Button variant="outline" size="sm" className="gap-1" onClick={exportJSON} disabled={exporting === "json"}>
            <FileJson className="h-4 w-4" />
            {exporting === "json" ? "导出中..." : "JSON"}
          </Button>
          <Button variant="outline" size="sm" className="gap-1" onClick={exportReport} disabled={exporting === "report"}>
            <FileText className="h-4 w-4" />
            {exporting === "report" ? "导出中..." : "报告"}
          </Button>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总阅读量</CardTitle>
            <Eye className="h-4 w-4 text-blue-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{platformStats.reduce((s, p) => s + p.views, 0).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">+15% 环比</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总点赞</CardTitle>
            <Heart className="h-4 w-4 text-red-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{platformStats.reduce((s, p) => s + p.likes, 0).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">+23% 环比</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总评论</CardTitle>
            <MessageCircle className="h-4 w-4 text-emerald-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{platformStats.reduce((s, p) => s + p.comments, 0).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">+8% 环比</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">总分享</CardTitle>
            <Share2 className="h-4 w-4 text-violet-400" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{platformStats.reduce((s, p) => s + p.shares, 0).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground mt-1">+31% 环比</p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="platforms" className="space-y-6">
        <TabsList>
          <TabsTrigger value="platforms">平台对比</TabsTrigger>
          <TabsTrigger value="contents">内容排行</TabsTrigger>
          <TabsTrigger value="trends">趋势分析</TabsTrigger>
        </TabsList>

        <TabsContent value="platforms">
          <Card>
            <CardHeader>
              <CardTitle>平台数据表现</CardTitle>
              <CardDescription>各平台内容表现对比（含可视化柱状图）</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {platformStats.map((platform) => {
                  const barWidth = (platform.views / maxViews) * 100;
                  const engagement = ((platform.likes + platform.comments + platform.shares) / platform.views * 100).toFixed(1);
                  return (
                    <div key={platform.platform} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center">
                            <span className="text-sm font-bold text-primary">{platform.platform[0]}</span>
                          </div>
                          <div>
                            <p className="font-medium text-sm">{platform.platform}</p>
                            <p className="text-xs text-muted-foreground">{platform.posts} 篇内容</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4 text-sm">
                          <span className="text-muted-foreground">互动率 {engagement}%</span>
                          <span className="font-medium">{platform.followers.toLocaleString()} 粉丝</span>
                          <span className="text-emerald-400">+{platform.growth}%</span>
                        </div>
                      </div>
                      {/* Visual bar chart */}
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground w-8 text-right">阅读</span>
                        <div className="flex-1 h-5 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full transition-all duration-500"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium w-16 text-right">{platform.views.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground w-8 text-right">点赞</span>
                        <div className="flex-1 h-4 bg-muted rounded-full overflow-hidden">
                          <div
                            className="h-full bg-red-400 rounded-full transition-all duration-500"
                            style={{ width: `${(platform.likes / maxViews) * 100}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium w-16 text-right">{platform.likes.toLocaleString()}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="contents">
          <Card>
            <CardHeader>
              <CardTitle>爆款内容排行</CardTitle>
              <CardDescription>表现最佳的内容 Top 5</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topContents.map((content, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/30"
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                        index === 0 ? "bg-yellow-500/20 text-yellow-400" :
                        index === 1 ? "bg-gray-400/20 text-gray-400" :
                        index === 2 ? "bg-orange-500/20 text-orange-400" :
                        "bg-primary/10 text-primary"
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium text-sm">{content.title}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <Badge variant="outline" className="text-[10px]">{content.platform}</Badge>
                          <span className="text-xs text-muted-foreground">{content.date}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 text-xs">
                      <div className="flex items-center gap-1">
                        <Eye className="h-3 w-3 text-muted-foreground" />
                        <span>{content.views.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Heart className="h-3 w-3 text-muted-foreground" />
                        <span>{content.likes.toLocaleString()}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <MessageCircle className="h-3 w-3 text-muted-foreground" />
                        <span>{content.comments.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="trends">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Weekly Trend Chart */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>周趋势图（近 6 周）</CardTitle>
                <CardDescription>阅读量 & 互动趋势</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {weeklyData.map((week) => {
                    const maxWeekly = Math.max(...weeklyData.map(w => w.views));
                    const barWidth = (week.views / maxWeekly) * 100;
                    return (
                      <div key={week.week} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-muted-foreground">{week.week}</span>
                          <div className="flex gap-3">
                            <span>👍 {week.likes.toLocaleString()}</span>
                            <span>💬 {week.comments.toLocaleString()}</span>
                            <span>🔗 {week.shares.toLocaleString()}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-6 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-blue-500 to-violet-500 rounded-full transition-all duration-500"
                              style={{ width: `${barWidth}%` }}
                            />
                          </div>
                          <span className="text-xs font-medium w-16 text-right">{week.views.toLocaleString()}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* Account Growth */}
            {accounts.map((account) => (
              <Card key={account.id}>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-primary" />
                    {account.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">平台</span>
                      <span className="font-medium">{account.platform}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">粉丝数</span>
                      <span className="font-medium">{account.followers?.toLocaleString() || "未知"}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">认证方式</span>
                      <Badge variant="outline" className="text-xs">
                        {account.authType === "api" ? "API" : account.authType === "cookie" ? "Cookie" : "OAuth"}
                      </Badge>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-muted-foreground">状态</span>
                      <Badge variant={account.status === "active" ? "default" : "destructive"} className="text-xs">
                        {account.status === "active" ? "正常" : "异常"}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}