"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useOmniOpsStore } from "@/lib/store";
import {
  FileText, Send, Calendar, Users, TrendingUp, Eye, Heart, MessageCircle,
  Plus, ArrowRight, Pencil, Trash2, Check, X
} from "lucide-react";
import Link from "next/link";

export default function DashboardPage() {
  const { accounts, contents, schedules, updateContent, removeAccount } = useOmniOpsStore();
  const [editContent, setEditContent] = useState<{ id: string; title: string; content: string } | null>(null);

  const stats = [
    { title: "已绑定账号", value: accounts.length, icon: Users, trend: "+2 本周", color: "text-blue-400" },
    { title: "内容草稿", value: contents.filter((c) => c.status === "draft").length, icon: FileText, trend: "+5 今日", color: "text-amber-400" },
    { title: "待发布任务", value: schedules.filter((s) => s.status === "pending").length, icon: Calendar, trend: "3 小时内", color: "text-emerald-400" },
    { title: "本月发布", value: contents.filter((c) => c.status === "published").length, icon: Send, trend: "+12% 环比", color: "text-violet-400" },
  ];

  const platformStats = [
    { platform: "公众号", posts: 45, views: 12800, likes: 890, comments: 234 },
    { platform: "小红书", posts: 32, views: 25600, likes: 3400, comments: 567 },
    { platform: "抖音", posts: 28, views: 89200, likes: 12500, comments: 1890 },
  ];

  const recentActivities = [
    { action: "AI 生成内容", target: "AI 工具提效指南", time: "10 分钟前", type: "create" },
    { action: "发布成功", target: "小红书: 2026 AI 趋势预测", time: "1 小时前", type: "publish" },
    { action: "定时任务", target: "公众号: 深度长文", time: "2 小时后", type: "schedule" },
    { action: "账号同步", target: "抖音: 数码研究所", time: "3 小时前", type: "sync" },
  ];

  const handleSaveEdit = () => {
    if (!editContent) return;
    updateContent(editContent.id, {
      title: editContent.title,
      content: editContent.content,
    });
    setEditContent(null);
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">工作台总览</h1>
          <p className="text-muted-foreground mt-1">
            欢迎回来，今日有 {schedules.filter((s) => s.status === "pending").length} 个待发布任务
          </p>
        </div>
        <Link href="/create">
          <Button className="gap-2">
            <Plus className="h-4 w-4" />
            新建内容
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <Card key={stat.title}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">{stat.title}</CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stat.value}</div>
              <p className="text-xs text-muted-foreground mt-1">{stat.trend}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>平台数据表现</CardTitle>
            <CardDescription>近 30 天各平台内容表现汇总</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {platformStats.map((platform) => (
                <div key={platform.platform} className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-bold text-primary">{platform.platform[0]}</span>
                    </div>
                    <div>
                      <p className="font-medium">{platform.platform}</p>
                      <p className="text-sm text-muted-foreground">{platform.posts} 篇内容</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-6 text-sm">
                    <div className="flex items-center gap-1"><Eye className="h-4 w-4 text-muted-foreground" /><span>{platform.views.toLocaleString()}</span></div>
                    <div className="flex items-center gap-1"><Heart className="h-4 w-4 text-muted-foreground" /><span>{platform.likes.toLocaleString()}</span></div>
                    <div className="flex items-center gap-1"><MessageCircle className="h-4 w-4 text-muted-foreground" /><span>{platform.comments.toLocaleString()}</span></div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>最近动态</CardTitle>
            <CardDescription>系统操作记录</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivities.map((activity, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className={`w-2 h-2 rounded-full mt-2 ${activity.type === "create" ? "bg-blue-400" : activity.type === "publish" ? "bg-emerald-400" : activity.type === "schedule" ? "bg-amber-400" : "bg-violet-400"}`} />
                  <div className="flex-1">
                    <p className="text-sm font-medium">{activity.action}</p>
                    <p className="text-sm text-muted-foreground">{activity.target}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/analytics">
              <Button variant="ghost" className="w-full mt-4 gap-2">
                查看全部数据 <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Content Drafts with Edit */}
      <Card>
        <CardHeader>
          <CardTitle>内容草稿</CardTitle>
          <CardDescription>可编辑的草稿内容</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {contents.filter((c) => c.status === "draft").length > 0 ? (
              contents.filter((c) => c.status === "draft").map((content) => (
                <div key={content.id} className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/30 transition-colors">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">{content.title}</p>
                      <Badge variant="outline" className="text-xs">{content.platform}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-1">{content.content.substring(0, 100)}...</p>
                  </div>
                  <div className="flex items-center gap-2 ml-4">
                    <Button variant="ghost" size="sm" className="gap-1" onClick={() => setEditContent({ id: content.id, title: content.title, content: content.content })}>
                      <Pencil className="h-3.5 w-3.5" /> 编辑
                    </Button>
                    <Link href="/dispatch">
                      <Button size="sm" variant="outline">分发</Button>
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-10 w-10 mx-auto mb-3 opacity-50" />
                <p>暂无草稿内容</p>
                <Link href="/create">
                  <Button variant="link" className="mt-2">去 AI 创作台生成内容</Button>
                </Link>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader><CardTitle>快捷操作</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/create"><Button variant="outline" className="w-full h-20 flex-col gap-2"><FileText className="h-5 w-5" /><span className="text-xs">AI 创作</span></Button></Link>
            <Link href="/dispatch"><Button variant="outline" className="w-full h-20 flex-col gap-2"><Send className="h-5 w-5" /><span className="text-xs">一键分发</span></Button></Link>
            <Link href="/schedule"><Button variant="outline" className="w-full h-20 flex-col gap-2"><Calendar className="h-5 w-5" /><span className="text-xs">任务排期</span></Button></Link>
            <Link href="/accounts"><Button variant="outline" className="w-full h-20 flex-col gap-2"><Users className="h-5 w-5" /><span className="text-xs">账号管理</span></Button></Link>
          </div>
        </CardContent>
      </Card>

      {/* Edit Dialog */}
      <Dialog open={!!editContent} onOpenChange={() => setEditContent(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>编辑内容</DialogTitle></DialogHeader>
          {editContent && (
            <div className="space-y-4 pt-4">
              <div className="space-y-2">
                <label className="text-sm font-medium">标题</label>
                <Input value={editContent.title} onChange={(e) => setEditContent({ ...editContent, title: e.target.value })} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">内容</label>
                <Textarea value={editContent.content} onChange={(e) => setEditContent({ ...editContent, content: e.target.value })} className="min-h-[300px]" />
              </div>
              <div className="flex gap-2">
                <Button onClick={handleSaveEdit}><Check className="h-4 w-4 mr-2" />保存</Button>
                <Button variant="outline" onClick={() => setEditContent(null)}><X className="h-4 w-4 mr-2" />取消</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
