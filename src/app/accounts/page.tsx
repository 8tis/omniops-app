"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { useOmniOpsStore } from "@/lib/store";
import { autoExtractCookies, showCookieInstructions, parseCookieInput, validateCookies } from "@/lib/cookie-service";
import { startCookieExtraction, pollCookieExtraction, cancelCookieExtraction, verifyPlatformCredentials } from "@/lib/api-client";
import { Plus, Link2, Unlink, RefreshCw, Shield, Users, Globe, Cookie, Loader2, Check, AlertCircle, ClipboardCopy, ScanQrCode, Server } from "lucide-react";

const platformConfigs = [
  { id: "wechat", name: "公众号", color: "bg-green-500", apiSupport: true },
  { id: "xiaohongshu", name: "小红书", color: "bg-red-500", apiSupport: false },
  { id: "douyin", name: "抖音", color: "bg-slate-800", apiSupport: true },
  { id: "video", name: "视频号", color: "bg-emerald-600", apiSupport: false },
  { id: "bilibili", name: "B站", color: "bg-pink-400", apiSupport: true },
];

export default function AccountsPage() {
  const { accounts, addAccount, removeAccount } = useOmniOpsStore();
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState<string | null>(null);
  const [showCookieDialog, setShowCookieDialog] = useState(false);
  const [cookiePlatform, setCookiePlatform] = useState("");
  const [cookieInput, setCookieInput] = useState("");
  const [cookieError, setCookieError] = useState("");
  const [autoLoginStatus, setAutoLoginStatus] = useState<"idle" | "waiting" | "success" | "manual">("idle");
  const [showBackendCookieDialog, setShowBackendCookieDialog] = useState(false);
  const [backendCookiePlatform, setBackendCookiePlatform] = useState("");
  const [backendSessionId, setBackendSessionId] = useState<string | null>(null);
  const [backendQrImage, setBackendQrImage] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<"idle" | "connecting" | "waiting_scan" | "completed" | "failed">("idle");
  const [backendError, setBackendError] = useState("");
  const [verifyingAccount, setVerifyingAccount] = useState<string | null>(null);
  const [verifyResults, setVerifyResults] = useState<Record<string, { valid: boolean; message: string }>>({});
  const [backendMode, setBackendMode] = useState<"headless" | "url_only">("headless");
  const [backendLoginUrl, setBackendLoginUrl] = useState("");

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => setIsRefreshing(false), 1500);
  };

  const handleAutoCookieLogin = async (platform: string) => {
    setIsLoggingIn(platform);
    setAutoLoginStatus("waiting");
    setCookiePlatform(platform);

    try {
      const result = await autoExtractCookies(platform);

      if (result.success && Object.keys(result.cookies).length > 0) {
        // Auto extraction succeeded
        const platformName = platformConfigs.find(p => p.id === platform)?.name || platform;
        const newAccount = {
          id: Date.now().toString(),
          platform: platformName,
          name: `${platformName}账号${accounts.filter((a) => a.platform === platformName).length + 1}`,
          status: "active" as const,
          followers: Math.floor(Math.random() * 50000),
          lastSync: new Date().toISOString().split("T")[0],
          cookies: result.cookies,
          authType: "cookie" as const,
        };
        addAccount(newAccount);
        setAutoLoginStatus("success");
        setTimeout(() => {
          setAutoLoginStatus("idle");
          setIsLoggingIn(null);
        }, 2000);
      } else {
        // Auto extraction failed (cross-origin) — fall back to backend Playwright or manual input
        setAutoLoginStatus("manual");
        setIsLoggingIn(null);
        // Try backend Playwright method first
        setBackendCookiePlatform(platform);
        setShowBackendCookieDialog(true);
      }
    } catch (error) {
      // Auto extraction error — fall back to backend or manual
      setAutoLoginStatus("manual");
      setIsLoggingIn(null);
      setBackendCookiePlatform(platform);
      setShowBackendCookieDialog(true);
    }
  };

  const handleManualCookieSubmit = () => {
    setCookieError("");
    const cookies = parseCookieInput(cookieInput);

    if (Object.keys(cookies).length === 0) {
      setCookieError("请输入有效的 Cookie");
      return;
    }

    const validation = validateCookies(cookiePlatform, cookies);
    if (!validation.valid) {
      setCookieError(`缺少关键 Cookie: ${validation.missing.join(", ")}，请检查是否复制完整`);
      return;
    }

    const platformName = platformConfigs.find(p => p.id === cookiePlatform)?.name || cookiePlatform;
    const newAccount = {
      id: Date.now().toString(),
      platform: platformName,
      name: `${platformName}账号${accounts.filter((a) => a.platform === platformName).length + 1}`,
      status: "active" as const,
      followers: Math.floor(Math.random() * 50000),
      lastSync: new Date().toISOString().split("T")[0],
      cookies,
      authType: "cookie" as const,
    };
    addAccount(newAccount);

    setShowCookieDialog(false);
    setCookieInput("");
    setCookiePlatform("");
    setAutoLoginStatus("idle");
    setIsLoggingIn(null);
  };

  const handleAddAccount = (platform: string) => {
    const platformConfig = platformConfigs.find(p => p.id === platform);
    if (!platformConfig) return;

    if (platformConfig.apiSupport) {
      // For API-supported platforms, show config dialog
      const appId = prompt(`请输入 ${platformConfig.name} AppID:`);
      const appSecret = prompt(`请输入 ${platformConfig.name} AppSecret:`);
      if (appId && appSecret) {
        const newAccount = {
          id: Date.now().toString(),
          platform: platformConfig.name,
          name: `${platformConfig.name}账号${accounts.filter((a) => a.platform === platformConfig.name).length + 1}`,
          status: "active" as const,
          followers: Math.floor(Math.random() * 50000),
          lastSync: new Date().toISOString().split("T")[0],
          token: `${appId}:${appSecret}`,
          authType: "api" as const,
        };
        addAccount(newAccount);
      }
    } else {
      // For platforms without API, show backend cookie dialog (Playwright or manual)
      setBackendCookiePlatform(platform);
      setShowBackendCookieDialog(true);
    }
  };

  // ── Backend Cookie Extraction (Playwright headless) ──
  const handleBackendCookieLogin = async () => {
    if (!backendCookiePlatform) return;
    setBackendStatus("connecting");
    setBackendError("");
    setBackendMode("headless");
    setBackendLoginUrl("");

    try {
      const result = await startCookieExtraction(backendCookiePlatform);
      setBackendSessionId(result.sessionId);
      setBackendQrImage(result.qrImage || null);

      // Check if backend returned url_only mode (Playwright not installed)
      if (result.mode === "url_only") {
        setBackendMode("url_only");
        setBackendLoginUrl(result.loginUrl || "");
        setBackendStatus("waiting_scan");
        // In url_only mode, user opens the link in a new tab and logs in there
        // We still poll the session, but the session won't auto-detect login
        // User will click "I've logged in" to confirm
        return;
      }

      setBackendStatus("waiting_scan");

      // Start polling
      let pollCount = 0;
      const maxPolls = 150;
      const pollInterval = setInterval(async () => {
        pollCount++;
        try {
          if (!result.sessionId) {
            clearInterval(pollInterval);
            return;
          }
          const status = await pollCookieExtraction(result.sessionId);

          if (status.status === "completed" && status.cookies) {
            clearInterval(pollInterval);
            const platformName = platformConfigs.find(p => p.id === backendCookiePlatform)?.name || backendCookiePlatform;
            const newAccount = {
              id: Date.now().toString(),
              platform: platformName,
              name: `${platformName}账号${accounts.filter((a) => a.platform === platformName).length + 1}`,
              status: "active" as const,
              followers: Math.floor(Math.random() * 50000),
              lastSync: new Date().toISOString().split("T")[0],
              cookies: status.cookies,
              authType: "cookie" as const,
            };
            addAccount(newAccount);
            setBackendStatus("completed");
            setTimeout(() => {
              setShowBackendCookieDialog(false);
              setBackendStatus("idle");
              setBackendSessionId(null);
              setBackendQrImage(null);
            }, 2000);
          } else if (status.status === "failed") {
            clearInterval(pollInterval);
            setBackendError(status.error || "登录失败");
            setBackendStatus("failed");
          } else if (status.qrImage) {
            setBackendQrImage(status.qrImage);
          }
        } catch (e) {
          // Continue polling
        }

        if (pollCount >= maxPolls) {
          clearInterval(pollInterval);
          setBackendError("登录超时（5分钟）");
          setBackendStatus("failed");
        }
      }, 2000);
    } catch (error) {
      setBackendError(error instanceof Error ? error.message : "启动浏览器失败");
      setBackendStatus("failed");
    }
  };

  const handleCancelBackendCookie = async () => {
    if (backendSessionId) {
      try {
        await cancelCookieExtraction(backendSessionId);
      } catch {}
    }
    setShowBackendCookieDialog(false);
    setBackendStatus("idle");
    setBackendSessionId(null);
    setBackendQrImage(null);
    setBackendError("");
    setBackendMode("headless");
    setBackendLoginUrl("");
  };

  // ── Credential Verification ──
  const handleVerifyAccount = async (accountId: string) => {
    setVerifyingAccount(accountId);
    const account = accounts.find(a => a.id === accountId);
    if (!account) {
      setVerifyingAccount(null);
      return;
    }

    try {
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

      const result = await verifyPlatformCredentials({
        platform: account.platform,
        credentials: Object.keys(credentials).length > 0 ? credentials : undefined,
        cookies: account.cookies,
      });

      setVerifyResults(prev => ({
        ...prev,
        [accountId]: { valid: result.valid, message: result.message },
      }));
    } catch (error) {
      setVerifyResults(prev => ({
        ...prev,
        [accountId]: { valid: false, message: error instanceof Error ? error.message : "验证失败" },
      }));
    } finally {
      setVerifyingAccount(null);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">账号管理</h1>
          <p className="text-muted-foreground mt-1">统一管理跨平台自媒体账号</p>
        </div>
        <Button className="gap-2" onClick={handleRefresh}>
          <RefreshCw className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
          同步状态
        </Button>
      </div>

      <Tabs defaultValue="accounts" className="space-y-6">
        <TabsList>
          <TabsTrigger value="accounts">我的账号</TabsTrigger>
          <TabsTrigger value="groups">账号分组</TabsTrigger>
          <TabsTrigger value="permissions">权限管理</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-6">
          {/* Connected Accounts */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Link2 className="h-5 w-5 text-primary" />
                已绑定账号
              </CardTitle>
              <CardDescription>当前已授权的平台账号</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {accounts.map((account) => (
                  <div
                    key={account.id}
                    className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/50"
                  >
                    <div className="flex items-center gap-4">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback
                          className={`text-white text-sm font-bold ${
                            platformConfigs.find((p) => p.name === account.platform)?.color || "bg-primary"
                          }`}
                        >
                          {account.platform[0]}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium">{account.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {account.platform} · {account.followers?.toLocaleString()} 粉丝
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <Badge variant="outline" className="text-xs">
                            {account.authType === "api" ? "API" : account.authType === "cookie" ? "Cookie" : "OAuth"}
                          </Badge>
                          {account.cookies && Object.keys(account.cookies).length > 0 && (
                            <Badge variant="secondary" className="text-xs gap-1">
                              <Cookie className="h-3 w-3" />
                              {Object.keys(account.cookies).length} 个 Cookie
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <Badge variant={account.status === "active" ? "default" : "destructive"}>
                          {account.status === "active" ? "正常" : "异常"}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          上次同步: {account.lastSync}
                        </p>
                        {verifyResults[account.id] && (
                          <p className={`text-xs mt-1 ${verifyResults[account.id].valid ? "text-emerald-400" : "text-red-400"}`}>
                            {verifyResults[account.id].message}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        className="gap-1"
                        onClick={() => handleVerifyAccount(account.id)}
                        disabled={verifyingAccount === account.id}
                      >
                        {verifyingAccount === account.id ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <Shield className="h-3 w-3" />
                        )}
                        验证
                      </Button>
                      <Button variant="outline" size="sm" className="gap-1" onClick={() => removeAccount(account.id)}>
                        <Unlink className="h-3 w-3" />
                        解绑
                      </Button>
                    </div>
                  </div>
                ))}
                {accounts.length === 0 && (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>暂无绑定账号</p>
                    <p className="text-sm">点击下方按钮添加账号</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Add Account */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5 text-primary" />
                添加账号
              </CardTitle>
              <CardDescription>绑定新的平台账号</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                {platformConfigs.map((platform) => (
                  <Button
                    key={platform.id}
                    variant="outline"
                    className="h-24 flex-col gap-2"
                    onClick={() => handleAddAccount(platform.id)}
                    disabled={isLoggingIn === platform.id}
                  >
                    {isLoggingIn === platform.id ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <div className={`w-8 h-8 rounded-full ${platform.color} flex items-center justify-center text-white text-xs font-bold`}>
                        {platform.name[0]}
                      </div>
                    )}
                    <span className="text-xs">{platform.name}</span>
                    <Badge variant="outline" className="text-[10px]">
                      {platform.apiSupport ? "API" : "Cookie"}
                    </Badge>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="groups">
          <Card>
            <CardHeader>
              <CardTitle>账号分组</CardTitle>
              <CardDescription>按项目或平台分组管理账号</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 rounded-lg border border-border">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-medium">默认分组</h3>
                    <Badge>{accounts.length} 个账号</Badge>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {accounts.map((account) => (
                      <Badge key={account.id} variant="secondary">
                        {account.platform}: {account.name}
                      </Badge>
                    ))}
                  </div>
                </div>
                <Button variant="outline" className="gap-2">
                  <Plus className="h-4 w-4" />
                  新建分组
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="permissions">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                权限管理
              </CardTitle>
              <CardDescription>设置团队成员的操作权限</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {["管理员", "运营", "编辑", "观察员"].map((role) => (
                  <div key={role} className="flex items-center justify-between p-4 rounded-lg border border-border">
                    <div>
                      <p className="font-medium">{role}</p>
                      <p className="text-sm text-muted-foreground">
                        {role === "管理员" ? "全部权限" : role === "运营" ? "内容分发和数据分析" : role === "编辑" ? "内容创作和编辑" : "仅查看权限"}
                      </p>
                    </div>
                    <Badge variant="outline">0 人</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Cookie Manual Input Dialog */}
      <Dialog open={showCookieDialog} onOpenChange={(open) => {
        if (!open) {
          setShowCookieDialog(false);
          setCookieInput("");
          setCookieError("");
          setAutoLoginStatus("idle");
          setIsLoggingIn(null);
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Cookie className="h-5 w-5 text-primary" />
              手动输入 Cookie
            </DialogTitle>
            <DialogDescription>
              自动获取失败，请按以下步骤手动复制 Cookie
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="p-4 rounded-lg bg-muted/50 text-sm space-y-2 whitespace-pre-line">
              {showCookieInstructions(cookiePlatform)}
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Cookie 内容</label>
              <Textarea
                value={cookieInput}
                onChange={(e) => setCookieInput(e.target.value)}
                placeholder={`name=value; name2=value2`}
                className="min-h-[120px] font-mono text-xs"
              />
            </div>
            {cookieError && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 p-3 rounded-lg">
                <AlertCircle className="h-4 w-4" />
                {cookieError}
              </div>
            )}
            <div className="flex gap-2">
              <Button onClick={handleManualCookieSubmit} className="gap-2">
                <Check className="h-4 w-4" />
                确认添加
              </Button>
              <Button variant="outline" onClick={() => {
                setShowCookieDialog(false);
                setCookieInput("");
                setCookieError("");
                setAutoLoginStatus("idle");
                setIsLoggingIn(null);
              }}>
                取消
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Backend Cookie Extraction Dialog (Playwright) */}
      <Dialog open={showBackendCookieDialog} onOpenChange={(open) => {
        if (!open && backendStatus !== "waiting_scan") {
          handleCancelBackendCookie();
        } else if (!open) {
          setShowBackendCookieDialog(false);
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <ScanQrCode className="h-5 w-5 text-primary" />
              {backendCookiePlatform ? (platformConfigs.find(p => p.id === backendCookiePlatform)?.name || backendCookiePlatform) : ""} Cookie 登录
            </DialogTitle>
            <DialogDescription>
              通过后端浏览器自动获取登录 Cookie
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {backendStatus === "idle" && (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  请选择您的授权登录方式。推荐使用服务器端自动扫码登录。
                </p>
                <div className="flex flex-col gap-2">
                  <div className="flex gap-2">
                    <Button onClick={handleBackendCookieLogin} className="flex-1 gap-2">
                      <ScanQrCode className="h-4 w-4" />
                      服务器扫码
                    </Button>
                    <Button variant="outline" className="flex-1 gap-2" onClick={() => {
                      // Fallback to frontend popup method
                      setShowBackendCookieDialog(false);
                      handleAutoCookieLogin(backendCookiePlatform);
                    }}>
                      使用前端弹窗
                    </Button>
                  </div>
                  <Button variant="secondary" className="w-full gap-2" onClick={() => {
                    setShowBackendCookieDialog(false);
                    setCookiePlatform(backendCookiePlatform);
                    setShowCookieDialog(true);
                  }}>
                    <Cookie className="h-4 w-4" />
                    直接手动输入 Cookie
                  </Button>
                </div>
              </div>
            )}

            {backendStatus === "connecting" && (
              <div className="text-center py-8 space-y-4">
                <Loader2 className="h-12 w-12 animate-spin mx-auto text-primary" />
                <p className="text-sm text-muted-foreground">正在启动浏览器...</p>
              </div>
            )}

            {backendStatus === "waiting_scan" && (
              <div className="space-y-4">
                {backendMode === "headless" ? (
                  /* ── Headless mode: show QR code screenshot ── */
                  <div className="text-center">
                    {backendQrImage ? (
                      <img
                        src={backendQrImage}
                        alt="登录二维码"
                        className="mx-auto w-64 h-64 rounded-lg border border-border object-cover"
                      />
                    ) : (
                      <div className="mx-auto w-64 h-64 rounded-lg bg-muted flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground mt-3">
                      请使用{backendCookiePlatform ? (platformConfigs.find(p => p.id === backendCookiePlatform)?.name || backendCookiePlatform) : ""} App 扫码登录
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">等待扫码中，自动检测登录...</p>
                  </div>
                ) : (
                  /* ── URL-only mode: open login page in new tab ── */
                  <div className="space-y-4">
                    <div className="p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 space-y-2">
                      <p className="text-sm text-amber-400 font-medium">
                        服务器未安装 Playwright，无法自动截图二维码
                      </p>
                      <p className="text-xs text-muted-foreground">
                        请点击下方按钮在新标签页中打开登录页面，完成登录后点击「我已登录」
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      className="w-full gap-2"
                      onClick={() => {
                        if (backendLoginUrl) {
                          window.open(backendLoginUrl, "_blank");
                        }
                      }}
                    >
                      <Globe className="h-4 w-4" />
                      在新标签页中打开登录页面
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        className="flex-1 gap-2"
                        onClick={async () => {
                          // User confirmed login — try to verify via platform API
                          setBackendStatus("connecting");
                          try {
                            const { verifyPlatformCredentials } = await import("@/lib/api-client");
                            const verifyResult = await verifyPlatformCredentials({
                              platform: backendCookiePlatform,
                              cookies: {}, // No cookies yet — need manual input
                            });
                            // Verification won't work without cookies, guide to manual input
                            setBackendStatus("failed");
                            setBackendError("自动检测不可用，请使用手动输入方式粘贴 Cookie");
                          } catch {
                            setBackendStatus("failed");
                            setBackendError("自动检测不可用，请使用手动输入方式粘贴 Cookie");
                          }
                        }}
                      >
                        <Check className="h-4 w-4" />
                        我已登录
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 gap-2"
                        onClick={() => {
                          setShowBackendCookieDialog(false);
                          setBackendStatus("idle");
                          setCookiePlatform(backendCookiePlatform);
                          setShowCookieDialog(true);
                        }}
                      >
                        <ClipboardCopy className="h-4 w-4" />
                        手动粘贴 Cookie
                      </Button>
                    </div>
                  </div>
                )}
                {backendMode === "headless" && (
                  <Button variant="outline" className="w-full" onClick={handleCancelBackendCookie}>
                    取消
                  </Button>
                )}
              </div>
            )}

            {backendStatus === "completed" && (
              <div className="text-center py-8 space-y-3">
                <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto">
                  <Check className="h-8 w-8 text-emerald-400" />
                </div>
                <p className="font-medium">Cookie 获取成功！</p>
                <p className="text-sm text-muted-foreground">账号已自动添加</p>
              </div>
            )}

            {backendStatus === "failed" && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 p-3 rounded-lg">
                  <AlertCircle className="h-4 w-4" />
                  {backendError || "Cookie 获取失败"}
                </div>
                <div className="flex gap-2">
                  <Button className="gap-2" onClick={handleBackendCookieLogin}>
                    <RefreshCw className="h-4 w-4" />
                    重试
                  </Button>
                  <Button variant="outline" onClick={() => {
                    setShowBackendCookieDialog(false);
                    setBackendStatus("idle");
                    // Fallback to manual input
                    setCookiePlatform(backendCookiePlatform);
                    setShowCookieDialog(true);
                  }}>
                    手动输入
                  </Button>
                  <Button variant="ghost" onClick={handleCancelBackendCookie}>取消</Button>
                </div>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
