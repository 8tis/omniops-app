"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useOmniOpsStore } from "@/lib/store";
import { publishViaRPA, publishViaPlatformAPI } from "@/lib/api-client";
import { Separator } from "@/components/ui/separator";
import { Send, Clock, CheckCircle, AlertCircle, Loader2, Zap, Globe, Cookie, Server } from "lucide-react";

const platforms = [
  { id: "wechat", name: "公众号", icon: "微", color: "bg-green-500", apiSupport: true },
  { id: "xiaohongshu", name: "小红书", icon: "红", color: "bg-red-500", apiSupport: false },
  { id: "douyin", name: "抖音", icon: "抖", color: "bg-slate-800", apiSupport: true },
  { id: "video", name: "视频号", icon: "视", color: "bg-emerald-600", apiSupport: false },
  { id: "bilibili", name: "B站", icon: "B", color: "bg-pink-400", apiSupport: true },
];

export default function DispatchPage() {
  const { accounts, contents, schedules, addSchedule, updateSchedule } = useOmniOpsStore();
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [selectedContent, setSelectedContent] = useState<string>("");
  const [isDispatching, setIsDispatching] = useState(false);
  const [publishMode, setPublishMode] = useState<"api" | "rpa">("api");

  // Auto-select publish mode based on account auth type and platform
  // Cookie-based accounts and platforms without official API should use RPA
  const getRecommendedMode = (account: typeof accounts[0]): "api" | "rpa" => {
    // Cookie auth → always RPA
    if (account.authType === "cookie") return "rpa";
    // API auth → always API
    if (account.authType === "api") return "api";
    // No authType set — decide by platform name
    const rpaPlatforms = ["小红书", "视频号", "xiaohongshu", "video"];
    if (rpaPlatforms.includes(account.platform)) return "rpa";
    const apiPlatforms = ["公众号", "抖音", "B站", "wechat", "douyin", "bilibili"];
    if (apiPlatforms.includes(account.platform)) return "api";
    // Default: RPA (safer, works for all platforms)
    return "rpa";
  };
  const [showModeDialog, setShowModeDialog] = useState(false);
  const [pendingDispatch, setPendingDispatch] = useState(false);
  const [rePublishing, setRePublishing] = useState<string | null>(null);

  const draftContents = contents.filter((c) => c.status === "draft");

  const toggleAccount = (accountId: string) => {
    setSelectedAccounts((prev) =>
      prev.includes(accountId)
        ? prev.filter((id) => id !== accountId)
        : [...prev, accountId]
    );
  };

  const getAccountPublishMethod = (accountId: string) => {
    const account = accounts.find((a) => a.id === accountId);
    if (!account) return "rpa" as const;
    return getRecommendedMode(account);
  };

  const handleDispatch = async () => {
    if (selectedAccounts.length === 0 || !selectedContent) return;

    // Check if any account needs RPA
    const needsRPA = selectedAccounts.some(
      (id) => getAccountPublishMethod(id) === "rpa"
    );
    const hasAPI = selectedAccounts.some(
      (id) => getAccountPublishMethod(id) === "api"
    );

    if (needsRPA && hasAPI) {
      setShowModeDialog(true);
      setPendingDispatch(true);
      return;
    }

    if (needsRPA) {
      setPublishMode("rpa");
    } else {
      setPublishMode("api");
    }

    await executeDispatch(needsRPA ? "rpa" : "api");
  };

  const executeDispatch = async (mode: "api" | "rpa") => {
    setIsDispatching(true);
    setShowModeDialog(false);

    const content = draftContents.find((c) => c.id === selectedContent);
    if (!content) {
      setIsDispatching(false);
      return;
    }

    for (const accountId of selectedAccounts) {
      const account = accounts.find((a) => a.id === accountId);
      if (!account) continue;

      // Use recommended mode for this specific account
      const accountMode = getRecommendedMode(account);

      const scheduleId = Date.now().toString() + accountId;
      addSchedule({
        id: scheduleId,
        contentId: selectedContent,
        accountId,
        scheduledAt: new Date().toISOString(),
        status: "processing",
      });

      try {
        if (accountMode === "api") {
          // Use official API via backend (supports both API credentials and Cookie-based platforms)
          const credentials: Record<string, string> = {};
          if (account.token) {
            const parts = account.token.split(":");
            if (parts.length === 2) {
              credentials.appId = parts[0];
              credentials.appSecret = parts[1];
            } else {
              credentials.accessToken = account.token;
            }
          }
          const result = await publishViaPlatformAPI({
            platform: account.platform,
            title: content.title,
            content: content.content,
            credentials: Object.keys(credentials).length > 0 ? credentials : {
              sessData: account.cookies?.["SESSDATA"] || "",
              biliJct: account.cookies?.["bili_jct"] || "",
            },
            cookies: account.authType === "cookie" ? account.cookies : undefined,
          });
          const successMsg = result.draftOnly
            ? `草稿已创建（需手动发布）: ${result.url || ""}`
            : `发布成功: ${result.url || result.itemId || result.bvid || result.dynamicId || result.noteId || result.postId || ""}`;
          updateSchedule(scheduleId, {
            status: "completed",
            result: successMsg,
          });
        } else {
          // Use RPA via backend
          const result = await publishViaRPA({
            platform: account.platform,
            title: content.title,
            content: content.content,
            cookies: account.cookies,
          });
          updateSchedule(scheduleId, {
            status: "completed",
            result: `RPA 发布成功: ${result.url || ""}`,
          });
        }
      } catch (error) {
        updateSchedule(scheduleId, {
          status: "failed",
          result: error instanceof Error ? error.message : "发布失败",
        });
      }

      // Delay between publishes to avoid rate limiting
      if (selectedAccounts.indexOf(accountId) < selectedAccounts.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 3000));
      }
    }

    setIsDispatching(false);
    setSelectedAccounts([]);
    setSelectedContent("");
    setPendingDispatch(false);
  };

  // ── Re-Publish a failed schedule ──
  const handleRePublish = async (scheduleId: string) => {
    const schedule = schedules.find(s => s.id === scheduleId);
    if (!schedule) return;

    setRePublishing(scheduleId);
    const content = contents.find(c => c.id === schedule.contentId);
    const account = accounts.find(a => a.id === schedule.accountId);
    if (!content || !account) {
      setRePublishing(null);
      return;
    }

    updateSchedule(scheduleId, { status: "processing", result: "重新发布中..." });

    try {
      const accountMode = getRecommendedMode(account);
      if (accountMode === "api") {
        const credentials: Record<string, string> = {};
        if (account.token) {
          const parts = account.token.split(":");
          if (parts.length === 2) {
            credentials.appId = parts[0];
            credentials.appSecret = parts[1];
          } else {
            credentials.accessToken = account.token;
          }
        }
        const result = await publishViaPlatformAPI({
          platform: account.platform,
          title: content.title,
          content: content.content,
          credentials: Object.keys(credentials).length > 0 ? credentials : {
            sessData: account.cookies?.["SESSDATA"] || "",
            biliJct: account.cookies?.["bili_jct"] || "",
          },
          cookies: account.authType === "cookie" ? account.cookies : undefined,
        });
        const reSuccessMsg = result.draftOnly
          ? `草稿已重新创建（需手动发布）: ${result.url || ""}`
          : `重新发布成功: ${result.url || result.itemId || result.bvid || result.dynamicId || result.noteId || result.postId || ""}`;
        updateSchedule(scheduleId, {
          status: "completed",
          result: reSuccessMsg,
        });
      } else {
        const result = await publishViaRPA({
          platform: account.platform,
          title: content.title,
          content: content.content,
          cookies: account.cookies,
        });
        updateSchedule(scheduleId, {
          status: "completed",
          result: `RPA 重新发布成功: ${result.url || ""}`,
        });
      }
    } catch (error) {
      updateSchedule(scheduleId, {
        status: "failed",
        result: error instanceof Error ? error.message : "重新发布失败",
      });
    } finally {
      setRePublishing(null);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "completed":
        return <CheckCircle className="h-4 w-4 text-emerald-400" />;
      case "processing":
        return <Loader2 className="h-4 w-4 text-amber-400 animate-spin" />;
      case "failed":
        return <AlertCircle className="h-4 w-4 text-red-400" />;
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge variant="default" className="bg-emerald-500/20 text-emerald-400">成功</Badge>;
      case "processing":
        return <Badge variant="default" className="bg-amber-500/20 text-amber-400">发布中</Badge>;
      case "failed":
        return <Badge variant="destructive">失败</Badge>;
      default:
        return <Badge variant="secondary">待发布</Badge>;
    }
  };

  const getAuthTypeBadge = (authType?: string) => {
    switch (authType) {
      case "api":
        return (
          <Badge variant="outline" className="text-xs gap-1">
            <Server className="h-3 w-3" />
            API
          </Badge>
        );
      case "cookie":
        return (
          <Badge variant="outline" className="text-xs gap-1">
            <Cookie className="h-3 w-3" />
            Cookie
          </Badge>
        );
      default:
        return (
          <Badge variant="outline" className="text-xs gap-1">
            <Globe className="h-3 w-3" />
            OAuth
          </Badge>
        );
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">一键分发</h1>
        <p className="text-muted-foreground mt-1">选择内容和目标账号，一键分发到多平台</p>
      </div>

      <Tabs defaultValue="dispatch" className="space-y-6">
        <TabsList>
          <TabsTrigger value="dispatch">分发控制台</TabsTrigger>
          <TabsTrigger value="history">发布历史</TabsTrigger>
        </TabsList>

        <TabsContent value="dispatch" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Content Selection */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>选择内容</CardTitle>
                <CardDescription>从草稿箱选择要分发的内容</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {draftContents.length > 0 ? (
                    draftContents.map((content) => (
                      <div
                        key={content.id}
                        className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                          selectedContent === content.id
                            ? "border-primary bg-primary/10"
                            : "border-border hover:bg-muted/50"
                        }`}
                        onClick={() => setSelectedContent(content.id)}
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-medium text-sm truncate">{content.title}</p>
                          <Badge variant="outline" className="text-xs">
                            {content.platform}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {content.content.substring(0, 100)}...
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>暂无草稿内容</p>
                      <p className="text-sm">先去 AI 创作台生成内容吧</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Account Selection */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>选择账号</CardTitle>
                <CardDescription>选择要分发的目标账号</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-[400px] overflow-y-auto">
                  {accounts.map((account) => (
                    <div
                      key={account.id}
                      className={`flex items-center space-x-3 p-3 rounded-lg border transition-colors ${
                        selectedAccounts.includes(account.id)
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/50"
                      }`}
                    >
                      <Checkbox
                        checked={selectedAccounts.includes(account.id)}
                        onCheckedChange={() => toggleAccount(account.id)}
                      />
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold">
                        {account.platform[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{account.name}</p>
                        <div className="flex items-center gap-2">
                          <p className="text-xs text-muted-foreground">
                            {account.platform} · {account.followers?.toLocaleString()} 粉丝
                          </p>
                          {getAuthTypeBadge(account.authType)}
                        </div>
                      </div>
                      <div
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          account.status === "active" ? "bg-emerald-400" : "bg-red-400"
                        }`}
                      />
                    </div>
                  ))}
                  {accounts.length === 0 && (
                    <div className="text-center py-8 text-muted-foreground">
                      <p>暂无账号</p>
                      <p className="text-sm">先去账号管理添加平台账号</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Dispatch Action */}
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle>分发操作</CardTitle>
                <CardDescription>确认并执行分发</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="p-4 rounded-lg bg-muted/50 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">选中内容</span>
                    <span className="font-medium truncate max-w-[150px]">
                      {selectedContent
                        ? draftContents.find((c) => c.id === selectedContent)?.title
                        : "未选择"}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">目标账号</span>
                    <span className="font-medium">{selectedAccounts.length} 个</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">API 账号</span>
                    <span className="font-medium">
                      {selectedAccounts.filter((id) => getAccountPublishMethod(id) === "api").length} 个
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">RPA 账号</span>
                    <span className="font-medium">
                      {selectedAccounts.filter((id) => getAccountPublishMethod(id) === "rpa").length} 个
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">预计耗时</span>
                    <span className="font-medium">{selectedAccounts.length * 30} 秒</span>
                  </div>
                </div>

                <Button
                  className="w-full gap-2"
                  disabled={
                    isDispatching ||
                    selectedAccounts.length === 0 ||
                    !selectedContent
                  }
                  onClick={handleDispatch}
                >
                  {isDispatching ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      分发中...
                    </>
                  ) : (
                    <>
                      <Zap className="h-4 w-4" />
                      一键分发
                    </>
                  )}
                </Button>

                <div className="text-xs text-muted-foreground text-center space-y-1">
                  <p>API 账号使用官方接口直接发布</p>
                  <p>Cookie 账号使用 RPA 模拟人工操作</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="history">
          <Card>
            <CardHeader>
              <CardTitle>发布历史</CardTitle>
              <CardDescription>查看所有分发任务的状态</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {schedules.length > 0 ? (
                  schedules.map((schedule) => {
                    const content = contents.find((c) => c.id === schedule.contentId);
                    const account = accounts.find((a) => a.id === schedule.accountId);
                    return (
                      <div
                        key={schedule.id}
                        className="flex items-center justify-between p-4 rounded-lg border border-border"
                      >
                        <div className="flex items-center gap-4">
                          {getStatusIcon(schedule.status)}
                          <div>
                            <p className="font-medium text-sm">
                              {content?.title || "未知内容"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {account?.platform} · {account?.name}
                            </p>
                            {schedule.result && (
                              <p className="text-xs text-muted-foreground mt-1">
                                {schedule.result}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-xs text-muted-foreground">
                            {new Date(schedule.scheduledAt).toLocaleString()}
                          </span>
                          {getStatusBadge(schedule.status)}
                          {schedule.status === "failed" && (
                            <Button
                              variant="outline"
                              size="sm"
                              className="gap-1 text-amber-400 border-amber-500/30 hover:bg-amber-500/10"
                              onClick={() => handleRePublish(schedule.id)}
                              disabled={rePublishing === schedule.id}
                            >
                              {rePublishing === schedule.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Send className="h-3 w-3" />
                              )}
                              重发
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Send className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>暂无分发记录</p>
                    <p className="text-sm">开始你的第一次一键分发吧</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Publish Mode Dialog */}
      <Dialog open={showModeDialog} onOpenChange={setShowModeDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>选择发布模式</DialogTitle>
            <DialogDescription>
              选中的账号包含 API 和 Cookie 两种认证方式，请选择发布策略
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4"
              onClick={() => executeDispatch("api")}
            >
              <Server className="h-5 w-5 text-primary" />
              <div className="text-left">
                <p className="font-medium">仅 API 账号</p>
                <p className="text-sm text-muted-foreground">
                  只发布到支持官方 API 的账号，跳过 Cookie 账号
                </p>
              </div>
            </Button>
            <Button
              variant="outline"
              className="w-full justify-start gap-3 h-auto py-4"
              onClick={() => executeDispatch("rpa")}
            >
              <Globe className="h-5 w-5 text-primary" />
              <div className="text-left">
                <p className="font-medium">全部使用 RPA</p>
                <p className="text-sm text-muted-foreground">
                  所有账号都使用浏览器自动化发布（较慢但更兼容）
                </p>
              </div>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
