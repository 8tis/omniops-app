"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOmniOpsStore } from "@/lib/store";
import { Settings, Bell, Shield, Key, Globe, Check, AlertCircle, TestTube, RefreshCw, Loader2 } from "lucide-react";

const PROVIDER_OPTIONS = [
  { value: "openai", label: "OpenAI", baseUrl: "https://api.openai.com/v1" },
  { value: "anthropic", label: "Anthropic", baseUrl: "https://api.anthropic.com/v1" },
  { value: "custom", label: "自定义中转", baseUrl: "" },
];

// Fallback models used when API fetch fails
const FALLBACK_MODELS: Record<string, string[]> = {
  openai: ["gpt-4o", "gpt-4o-mini", "gpt-4-turbo", "gpt-4", "gpt-3.5-turbo"],
  anthropic: ["claude-sonnet-4-20250514", "claude-opus-4-20250514", "claude-3-5-sonnet-20241022"],
  custom: [],
};

interface AppSettings {
  workbenchName: string;
  publishInterval: number;
  autoSave: boolean;
  confirmBeforePublish: boolean;
  notifySuccess: boolean;
  notifyFailure: boolean;
  dailySummary: boolean;
  notifyAccountError: boolean;
  ipProxy: boolean;
  simulateHuman: boolean;
  auditLog: boolean;
  publishRateLimit: number;
}

export default function SettingsPage() {
  const { aiConfig, updateAIConfig } = useOmniOpsStore();
  const [localConfig, setLocalConfig] = useState(aiConfig);
  const [testStatus, setTestStatus] = useState<"idle" | "testing" | "success" | "error">("idle");
  const [testMessage, setTestMessage] = useState("");
  const [saved, setSaved] = useState(false);

  // Dynamic model list state
  const [modelList, setModelList] = useState<string[]>([]);
  const [modelsLoading, setModelsLoading] = useState(false);
  const [modelsError, setModelsError] = useState("");
  const [customModelInput, setCustomModelInput] = useState("");

  const [appSettings, setAppSettings] = useState<AppSettings>({
    workbenchName: "OmniOps",
    publishInterval: 30,
    autoSave: true,
    confirmBeforePublish: false,
    notifySuccess: true,
    notifyFailure: true,
    dailySummary: false,
    notifyAccountError: true,
    ipProxy: false,
    simulateHuman: true,
    auditLog: true,
    publishRateLimit: 10,
  });

  // Fetch models from API
  const fetchModels = useCallback(async (baseUrl: string, apiKey: string, provider: string) => {
    if (!baseUrl || !apiKey) {
      setModelList(FALLBACK_MODELS[provider] || []);
      return;
    }
    setModelsLoading(true);
    setModelsError("");
    try {
      const res = await fetch(`/api/ai/models?baseUrl=${encodeURIComponent(baseUrl)}&apiKey=${encodeURIComponent(apiKey)}&provider=${provider}`);
      const data = await res.json();
      if (res.ok && data.models) {
        const ids = data.models.map((m: any) => m.id);
        setModelList(ids);
      } else {
        setModelsError(data.error || "获取模型列表失败");
        setModelList(FALLBACK_MODELS[provider] || []);
      }
    } catch (e) {
      setModelsError(e instanceof Error ? e.message : "获取模型列表失败");
      setModelList(FALLBACK_MODELS[provider] || []);
    } finally {
      setModelsLoading(false);
    }
  }, []);

  // Fetch models when provider/baseUrl/apiKey changes
  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchModels(localConfig.baseUrl, localConfig.apiKey, localConfig.provider);
    }, 500);
    return () => clearTimeout(debounce);
  }, [localConfig.baseUrl, localConfig.apiKey, localConfig.provider, fetchModels]);

  const handleProviderChange = (provider: string) => {
    const option = PROVIDER_OPTIONS.find((p) => p.value === provider);
    setLocalConfig((prev) => ({
      ...prev,
      provider: provider as "openai" | "anthropic" | "custom",
      baseUrl: option?.baseUrl || prev.baseUrl,
      model: "", // Clear model — will be set after fetching
    }));
  };

  const handleSaveAI = () => {
    updateAIConfig(localConfig);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleSaveAppSettings = () => {
    localStorage.setItem("omniops-app-settings", JSON.stringify(appSettings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleTestConnection = async () => {
    if (!localConfig.apiKey) {
      setTestStatus("error");
      setTestMessage("请先填写 API Key");
      return;
    }
    setTestStatus("testing");
    setTestMessage("正在测试连接...");

    try {
      const response = await fetch(`${localConfig.baseUrl}/models`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${localConfig.apiKey}`,
        },
      });

      if (response.ok) {
        setTestStatus("success");
        setTestMessage("连接成功！API 服务正常");
      } else {
        const error = await response.json().catch(() => ({}));
        setTestStatus("error");
        setTestMessage(error.error?.message || `连接失败: HTTP ${response.status}`);
      }
    } catch (err) {
      setTestStatus("error");
      setTestMessage(`连接失败: ${err instanceof Error ? err.message : "未知错误"}`);
    }
  };

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">系统设置</h1>
        <p className="text-muted-foreground mt-1">配置 OmniOps 工作台参数</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* AI Configuration */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5 text-primary" />
              AI 引擎配置
            </CardTitle>
            <CardDescription>
              配置 AI 服务提供商、模型和参数，支持 OpenAI、Anthropic 及自定义中转
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label>服务提供商</Label>
                <Select
                  value={localConfig.provider}
                  onValueChange={handleProviderChange}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PROVIDER_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>模型</Label>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs gap-1"
                    onClick={() => fetchModels(localConfig.baseUrl, localConfig.apiKey, localConfig.provider)}
                    disabled={modelsLoading || !localConfig.apiKey}
                  >
                    {modelsLoading ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <RefreshCw className="h-3 w-3" />
                    )}
                    刷新
                  </Button>
                </div>
                <Select
                  value={localConfig.model}
                  onValueChange={(model) =>
                    setLocalConfig((prev) => ({ ...prev, model }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={modelsLoading ? "加载模型列表..." : "选择模型"} />
                  </SelectTrigger>
                  <SelectContent>
                    {modelList.length > 0 ? (
                      modelList.map((m) => (
                        <SelectItem key={m} value={m}>
                          {m}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value={localConfig.model || "gpt-4o"} disabled>
                        {modelsLoading ? "加载中..." : "暂无模型，请检查 API Key"}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                {/* Allow custom model input */}
                <div className="flex gap-2">
                  <Input
                    value={customModelInput}
                    onChange={(e) => setCustomModelInput(e.target.value)}
                    placeholder="或手动输入模型名称"
                    className="text-xs"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => {
                      if (customModelInput.trim()) {
                        setLocalConfig((prev) => ({ ...prev, model: customModelInput.trim() }));
                        setCustomModelInput("");
                      }
                    }}
                  >
                    使用
                  </Button>
                </div>
                {modelsError && (
                  <p className="text-xs text-amber-400 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {modelsError}（使用备用列表）
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  模型列表从 API 动态获取，也可手动输入
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Base URL（中转地址）</Label>
              <Input
                value={localConfig.baseUrl}
                onChange={(e) =>
                  setLocalConfig((prev) => ({ ...prev, baseUrl: e.target.value }))
                }
                placeholder="https://api.openai.com/v1"
              />
              <p className="text-xs text-muted-foreground">
                使用第三方中转时，填写中转服务地址。默认使用官方 API。
              </p>
            </div>

            <div className="space-y-2">
              <Label>API Key</Label>
              <Input
                type="password"
                value={localConfig.apiKey}
                onChange={(e) =>
                  setLocalConfig((prev) => ({ ...prev, apiKey: e.target.value }))
                }
                placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxx"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex justify-between">
                  <Label>生成温度 ({localConfig.temperature})</Label>
                  <span className="text-xs text-muted-foreground">
                    {localConfig.temperature < 0.3
                      ? "保守"
                      : localConfig.temperature < 0.7
                      ? "平衡"
                      : "创意"}
                  </span>
                </div>
                <Slider
                  value={[localConfig.temperature]}
                  onValueChange={([v]) =>
                    setLocalConfig((prev) => ({ ...prev, temperature: v }))
                  }
                  min={0}
                  max={2}
                  step={0.1}
                />
                <p className="text-xs text-muted-foreground">
                  较低值生成更确定的内容，较高值更具创意
                </p>
              </div>

              <div className="space-y-2">
                <Label>最大 Token 数</Label>
                <Input
                  type="number"
                  value={localConfig.maxTokens}
                  onChange={(e) =>
                    setLocalConfig((prev) => ({
                      ...prev,
                      maxTokens: parseInt(e.target.value) || 2000,
                    }))
                  }
                  min={100}
                  max={8000}
                  step={100}
                />
              </div>
            </div>

            <Separator />

            <div className="flex items-center gap-4">
              <Button
                variant="outline"
                className="gap-2"
                onClick={handleTestConnection}
                disabled={testStatus === "testing"}
              >
                <TestTube className="h-4 w-4" />
                {testStatus === "testing" ? "测试中..." : "测试连接"}
              </Button>
              <Button className="gap-2" onClick={handleSaveAI}>
                {saved ? (
                  <>
                    <Check className="h-4 w-4" />
                    已保存
                  </>
                ) : (
                  "保存配置"
                )}
              </Button>
              {testStatus !== "idle" && (
                <div
                  className={`flex items-center gap-2 text-sm ${
                    testStatus === "success"
                      ? "text-emerald-400"
                      : testStatus === "error"
                      ? "text-red-400"
                      : "text-amber-400"
                  }`}
                >
                  {testStatus === "error" && <AlertCircle className="h-4 w-4" />}
                  {testStatus === "success" && <Check className="h-4 w-4" />}
                  {testMessage}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* General Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-primary" />
              通用设置
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label>工作台名称</Label>
              <Input
                value={appSettings.workbenchName}
                onChange={(e) => setAppSettings((prev) => ({ ...prev, workbenchName: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>默认发布间隔（秒）</Label>
              <Input
                type="number"
                value={appSettings.publishInterval}
                onChange={(e) => setAppSettings((prev) => ({ ...prev, publishInterval: parseInt(e.target.value) || 30 }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>自动保存草稿</Label>
                <p className="text-sm text-muted-foreground">编辑内容时自动保存</p>
              </div>
              <Switch
                checked={appSettings.autoSave}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, autoSave: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>发布前确认</Label>
                <p className="text-sm text-muted-foreground">每次发布前弹出确认对话框</p>
              </div>
              <Switch
                checked={appSettings.confirmBeforePublish}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, confirmBeforePublish: v }))}
              />
            </div>
            <Button onClick={handleSaveAppSettings} className="w-full">
              {saved ? <><Check className="h-4 w-4 mr-2" />已保存</> : "保存通用设置"}
            </Button>
          </CardContent>
        </Card>

        {/* Notification Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              通知设置
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>发布成功通知</Label>
                <p className="text-sm text-muted-foreground">内容发布成功后推送通知</p>
              </div>
              <Switch
                checked={appSettings.notifySuccess}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, notifySuccess: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>发布失败告警</Label>
                <p className="text-sm text-muted-foreground">发布失败时立即通知</p>
              </div>
              <Switch
                checked={appSettings.notifyFailure}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, notifyFailure: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>每日数据摘要</Label>
                <p className="text-sm text-muted-foreground">每天推送数据汇总报告</p>
              </div>
              <Switch
                checked={appSettings.dailySummary}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, dailySummary: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>账号异常提醒</Label>
                <p className="text-sm text-muted-foreground">账号状态异常时通知</p>
              </div>
              <Switch
                checked={appSettings.notifyAccountError}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, notifyAccountError: v }))}
              />
            </div>
            <Button onClick={handleSaveAppSettings} className="w-full">
              {saved ? <><Check className="h-4 w-4 mr-2" />已保存</> : "保存通知设置"}
            </Button>
          </CardContent>
        </Card>

        {/* Security Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-primary" />
              安全设置
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>IP 代理隔离</Label>
                <p className="text-sm text-muted-foreground">每个账号使用独立 IP</p>
              </div>
              <Switch
                checked={appSettings.ipProxy}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, ipProxy: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>模拟人工操作</Label>
                <p className="text-sm text-muted-foreground">随机延迟和鼠标轨迹</p>
              </div>
              <Switch
                checked={appSettings.simulateHuman}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, simulateHuman: v }))}
              />
            </div>
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>操作审计日志</Label>
                <p className="text-sm text-muted-foreground">记录所有账号操作</p>
              </div>
              <Switch
                checked={appSettings.auditLog}
                onCheckedChange={(v) => setAppSettings((prev) => ({ ...prev, auditLog: v }))}
              />
            </div>
            <div className="space-y-2">
              <Label>发布频率限制（次/小时）</Label>
              <Input
                type="number"
                value={appSettings.publishRateLimit}
                onChange={(e) => setAppSettings((prev) => ({ ...prev, publishRateLimit: parseInt(e.target.value) || 10 }))}
              />
            </div>
            <Button onClick={handleSaveAppSettings} className="w-full">
              {saved ? <><Check className="h-4 w-4 mr-2" />已保存</> : "保存安全设置"}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
