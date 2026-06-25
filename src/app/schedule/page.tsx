"use client";

import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { useOmniOpsStore } from "@/lib/store";
import { runScheduledTasks } from "@/lib/api-client";
import { CalendarDays, Clock, ChevronLeft, ChevronRight, Plus, Calendar, Trash2, Play, Loader2, Timer, RefreshCw } from "lucide-react";

const days = ["日", "一", "二", "三", "四", "五", "六"];

export default function SchedulePage() {
  const { schedules, contents, accounts, addSchedule, updateSchedule } = useOmniOpsStore();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState("month");
  const [showDialog, setShowDialog] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [newScheduleContent, setNewScheduleContent] = useState("");
  const [newScheduleAccount, setNewScheduleAccount] = useState("");
  const [newScheduleTime, setNewScheduleTime] = useState("09:00");
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<string>("");
  const [autoRun, setAutoRun] = useState(false);
  const [lastAutoRun, setLastAutoRun] = useState<string>("");
  const [intervalId, setIntervalId] = useState<NodeJS.Timeout | null>(null);

  // ── Auto-execution: poll every minute for due schedules ──
  const checkAndRunDueSchedules = useCallback(async () => {
    if (schedules.length === 0 || accounts.length === 0 || contents.length === 0) return;

    const now = new Date();
    const dueSchedules = schedules.filter(s => {
      if (s.status !== "pending") return false;
      const scheduledTime = new Date(s.scheduledAt);
      return scheduledTime <= now;
    });

    if (dueSchedules.length === 0) return;

    try {
      const result = await runScheduledTasks({ schedules, accounts, contents });
      if (result.executed > 0) {
        setLastAutoRun(`${new Date().toLocaleTimeString()} - 自动执行 ${result.executed} 个任务`);
      }
    } catch {
      // Silent fail for auto-run
    }
  }, [schedules, accounts, contents]);

  useEffect(() => {
    if (autoRun) {
      // Run immediately on enable
      checkAndRunDueSchedules();
      // Then poll every 60 seconds
      const id = setInterval(checkAndRunDueSchedules, 60000);
      setIntervalId(id);
      return () => clearInterval(id);
    } else {
      if (intervalId) {
        clearInterval(intervalId);
        setIntervalId(null);
      }
    }
  }, [autoRun, checkAndRunDueSchedules]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, []);

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDay = firstDay.getDay();
    return { daysInMonth, startingDay };
  };

  const { daysInMonth, startingDay } = getDaysInMonth(currentDate);

  const getSchedulesForDate = (day: number) => {
    const dateStr = `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1
    ).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return schedules.filter((s) => s.scheduledAt.startsWith(dateStr));
  };

  const prevMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const handleOpenDialog = (day?: number) => {
    setSelectedDay(day || new Date().getDate());
    setShowDialog(true);
  };

  const handleCreateSchedule = () => {
    if (!newScheduleContent || !newScheduleAccount || !selectedDay) return;

    const dateStr = `${currentDate.getFullYear()}-${String(
      currentDate.getMonth() + 1
    ).padStart(2, "0")}-${String(selectedDay).padStart(2, "0")}`;

    addSchedule({
      id: Date.now().toString(),
      contentId: newScheduleContent,
      accountId: newScheduleAccount,
      scheduledAt: `${dateStr}T${newScheduleTime}:00`,
      status: "pending",
    });

    setShowDialog(false);
    setNewScheduleContent("");
    setNewScheduleAccount("");
    setSelectedDay(null);
  };

  const handleDeleteSchedule = (scheduleId: string) => {
    updateSchedule(scheduleId, { status: "failed" });
  };

  const handleRunSchedules = async () => {
    setIsRunning(true);
    setRunResult("");
    try {
      const result = await runScheduledTasks({ schedules, accounts, contents });
      setRunResult(`成功执行 ${result.executed} 个任务`);
    } catch (error) {
      setRunResult(error instanceof Error ? error.message : "执行失败");
    } finally {
      setIsRunning(false);
    }
  };

  const draftContents = contents.filter((c) => c.status === "draft");
  const activeAccounts = accounts.filter((a) => a.status === "active");

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">任务排期</h1>
          <p className="text-muted-foreground mt-1">可视化内容日历和智能调度</p>
        </div>
        <div className="flex items-center gap-4">
          <Tabs value={view} onValueChange={setView}>
            <TabsList>
              <TabsTrigger value="month">月视图</TabsTrigger>
              <TabsTrigger value="week">周视图</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button className="gap-2" onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4" />
            新建排期
          </Button>
          <Button variant="outline" className="gap-2" onClick={handleRunSchedules} disabled={isRunning}>
            {isRunning ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {isRunning ? "执行中..." : "立即执行"}
          </Button>
        </div>
      </div>

      {/* Auto-run & Status Bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">自动执行</span>
            <Switch checked={autoRun} onCheckedChange={setAutoRun} />
          </div>
          {autoRun && (
            <Badge variant="secondary" className="gap-1">
              <RefreshCw className="h-3 w-3 animate-spin" />
              每分钟检查
            </Badge>
          )}
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span>待发布: {schedules.filter(s => s.status === "pending").length} 个</span>
          <span className="mx-1">|</span>
          <span>已完成: {schedules.filter(s => s.status === "completed").length} 个</span>
          <span className="mx-1">|</span>
          <span>失败: {schedules.filter(s => s.status === "failed").length} 个</span>
        </div>
      </div>

      {runResult && (
        <div className={`p-3 rounded-lg text-sm ${runResult.includes("成功") ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}>
          {runResult}
        </div>
      )}

      {lastAutoRun && autoRun && (
        <div className="p-2 rounded-lg bg-blue-500/10 text-blue-400 text-xs">
          {lastAutoRun}
        </div>
      )}

      <Tabs value={view} onValueChange={setView} className="space-y-6">
        <TabsContent value="month" className="mt-0">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={prevMonth}>
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <CardTitle>
                  {currentDate.getFullYear()}年 {currentDate.getMonth() + 1}月
                </CardTitle>
                <Button variant="outline" size="icon" onClick={nextMonth}>
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1">
                {days.map((day) => (
                  <div
                    key={day}
                    className="p-3 text-center text-sm font-medium text-muted-foreground"
                  >
                    周{day}
                  </div>
                ))}
                {Array.from({ length: startingDay }).map((_, i) => (
                  <div key={`empty-${i}`} className="p-3 min-h-[100px]" />
                ))}
                {Array.from({ length: daysInMonth }).map((_, i) => {
                  const day = i + 1;
                  const daySchedules = getSchedulesForDate(day);
                  const isToday =
                    new Date().getDate() === day &&
                    new Date().getMonth() === currentDate.getMonth() &&
                    new Date().getFullYear() === currentDate.getFullYear();

                  return (
                    <div
                      key={day}
                      className={`p-2 min-h-[100px] border rounded-lg cursor-pointer transition-colors ${
                        isToday ? "border-primary bg-primary/5" : "border-border hover:bg-muted/30"
                      }`}
                      onClick={() => handleOpenDialog(day)}
                    >
                      <div className="text-sm font-medium mb-1">{day}</div>
                      <div className="space-y-1">
                        {daySchedules.slice(0, 2).map((schedule) => {
                          const content = contents.find((c) => c.id === schedule.contentId);
                          const account = accounts.find((a) => a.id === schedule.accountId);
                          return (
                            <div
                              key={schedule.id}
                              className={`text-xs p-1 rounded truncate ${
                                schedule.status === "completed" ? "bg-emerald-500/20 text-emerald-400" :
                                schedule.status === "failed" ? "bg-red-500/20 text-red-400" :
                                "bg-muted/50"
                              }`}
                            >
                              <span className="font-medium">{account?.platform}</span>{" "}
                              {content?.title}
                            </div>
                          );
                        })}
                        {daySchedules.length > 2 && (
                          <div className="text-xs text-muted-foreground">
                            +{daySchedules.length - 2} 更多
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="week" className="mt-0">
          <Card>
            <CardHeader>
              <CardTitle>本周排期</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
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
                          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                            <Clock className="h-5 w-5 text-primary" />
                          </div>
                          <div>
                            <p className="font-medium">{content?.title || "未知内容"}</p>
                            <p className="text-sm text-muted-foreground">
                              {account?.platform} · {account?.name}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="text-sm text-muted-foreground">
                            {new Date(schedule.scheduledAt).toLocaleString()}
                          </span>
                          <Badge
                            variant={
                              schedule.status === "completed"
                                ? "default"
                                : schedule.status === "processing"
                                ? "secondary"
                                : "outline"
                            }
                            className={
                              schedule.status === "completed" ? "bg-emerald-500/20 text-emerald-400" :
                              schedule.status === "failed" ? "bg-red-500/20 text-red-400" : ""
                            }
                          >
                            {schedule.status === "completed"
                              ? "已完成"
                              : schedule.status === "processing"
                              ? "进行中"
                              : schedule.status === "failed"
                              ? "失败"
                              : "待发布"}
                          </Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                            onClick={() => handleDeleteSchedule(schedule.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <CalendarDays className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>本周暂无排期</p>
                    <p className="text-sm">点击"新建排期"开始规划你的内容发布</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Upcoming Tasks */}
      <Card>
        <CardHeader>
          <CardTitle>即将发布</CardTitle>
          <CardDescription>未来 24 小时内的发布任务</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {schedules
              .filter((s) => s.status === "pending")
              .slice(0, 5)
              .map((schedule) => {
                const content = contents.find((c) => c.id === schedule.contentId);
                const account = accounts.find((a) => a.id === schedule.accountId);
                return (
                  <div
                    key={schedule.id}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-primary" />
                      <span className="text-sm">{content?.title}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="outline">{account?.platform}</Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(schedule.scheduledAt).toLocaleTimeString()}
                      </span>
                    </div>
                  </div>
                );
              })}
            {schedules.filter((s) => s.status === "pending").length === 0 && (
              <p className="text-center text-muted-foreground py-4">暂无待发布任务</p>
            )}
          </div>
        </CardContent>
      </Card>

      {/* New Schedule Dialog */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>新建排期</DialogTitle>
            <DialogDescription>
              {selectedDay
                ? `为 ${currentDate.getFullYear()}年${currentDate.getMonth() + 1}月${selectedDay}日 创建发布任务`
                : "创建新的发布任务"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">选择内容</label>
              <Select value={newScheduleContent} onValueChange={setNewScheduleContent}>
                <SelectTrigger>
                  <SelectValue placeholder="从草稿箱选择内容" />
                </SelectTrigger>
                <SelectContent>
                  {draftContents.length > 0 ? (
                    draftContents.map((content) => (
                      <SelectItem key={content.id} value={content.id}>
                        {content.title}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="" disabled>
                      暂无草稿内容，先去 AI 创作台生成
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">选择账号</label>
              <Select value={newScheduleAccount} onValueChange={setNewScheduleAccount}>
                <SelectTrigger>
                  <SelectValue placeholder="选择发布账号" />
                </SelectTrigger>
                <SelectContent>
                  {activeAccounts.length > 0 ? (
                    activeAccounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        {account.platform} - {account.name}
                      </SelectItem>
                    ))
                  ) : (
                    <SelectItem value="" disabled>
                      暂无可用账号，先去账号管理添加
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">发布时间</label>
              <input
                type="time"
                value={newScheduleTime}
                onChange={(e) => setNewScheduleTime(e.target.value)}
                className="w-full p-2 rounded-md border border-input bg-background text-sm"
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleCreateSchedule} disabled={!newScheduleContent || !newScheduleAccount}>
                创建排期
              </Button>
              <Button variant="outline" onClick={() => setShowDialog(false)}>
                取消
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}