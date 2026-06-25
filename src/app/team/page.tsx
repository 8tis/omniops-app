"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useOmniOpsStore } from "@/lib/store";
import { Users, Plus, Trash2, Shield, User, UserCog, Eye } from "lucide-react";

const ROLE_CONFIG = {
  admin: { label: "管理员", icon: Shield, color: "bg-red-500/20 text-red-400" },
  operator: { label: "运营", icon: UserCog, color: "bg-blue-500/20 text-blue-400" },
  editor: { label: "编辑", icon: User, color: "bg-emerald-500/20 text-emerald-400" },
  viewer: { label: "查看者", icon: Eye, color: "bg-slate-500/20 text-slate-400" },
};

const ROLE_PERMISSIONS: Record<string, string[]> = {
  admin: ["全部权限", "成员管理", "系统设置", "内容发布", "账号管理", "数据查看"],
  operator: ["内容发布", "账号管理", "数据查看", "排期管理"],
  editor: ["内容创作", "草稿编辑", "模板管理"],
  viewer: ["数据查看", "内容浏览"],
};

export default function TeamPage() {
  const { user, team, setTeam, logout } = useOmniOpsStore();
  const [newMemberEmail, setNewMemberEmail] = useState("");
  const [newMemberName, setNewMemberName] = useState("");
  const [newMemberRole, setNewMemberRole] = useState<"operator" | "editor" | "viewer">("editor");
  const [showAddForm, setShowAddForm] = useState(false);

  const isAdmin = user?.role === "admin";

  const handleAddMember = () => {
    if (!newMemberEmail || !newMemberName || !team) return;

    const newMember = {
      id: Date.now().toString(),
      email: newMemberEmail,
      name: newMemberName,
      role: newMemberRole,
      teamId: team.id,
    };

    setTeam({
      ...team,
      members: [...team.members, newMember],
    });

    setNewMemberEmail("");
    setNewMemberName("");
    setShowAddForm(false);
  };

  const handleRemoveMember = (memberId: string) => {
    if (!team) return;
    setTeam({
      ...team,
      members: team.members.filter((m) => m.id !== memberId),
    });
  };

  const getRoleBadge = (role: string) => {
    const config = ROLE_CONFIG[role as keyof typeof ROLE_CONFIG];
    if (!config) return null;
    const Icon = config.icon;
    return (
      <Badge variant="outline" className={`gap-1 ${config.color}`}>
        <Icon className="h-3 w-3" />
        {config.label}
      </Badge>
    );
  };

  // Initialize demo team if none exists — must be in useEffect, not during render
  useEffect(() => {
    if (!team && user) {
      setTeam({
        id: "team-1",
        name: "我的团队",
        members: [user],
      });
    }
  }, [team, user, setTeam]);

  if (!team) {
    return (
      <div className="p-8 space-y-6">
        <div className="text-center py-12 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
          <p>正在初始化团队...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">团队协作</h1>
          <p className="text-muted-foreground mt-1">管理团队成员和权限</p>
        </div>
        {isAdmin && (
          <Button className="gap-2" onClick={() => setShowAddForm(!showAddForm)}>
            <Plus className="h-4 w-4" />
            添加成员
          </Button>
        )}
      </div>

      {/* Team Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" />
            团队信息
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <Label className="text-muted-foreground">团队名称</Label>
              <p className="text-lg font-medium">{team?.name || "未命名团队"}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">成员数量</Label>
              <p className="text-lg font-medium">{team?.members.length || 1} 人</p>
            </div>
            <div>
              <Label className="text-muted-foreground">团队 ID</Label>
              <p className="text-lg font-medium font-mono text-sm">{team?.id || "-"}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Add Member Form */}
      {showAddForm && isAdmin && (
        <Card>
          <CardHeader>
            <CardTitle>添加新成员</CardTitle>
            <CardDescription>邀请新成员加入团队</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>姓名</Label>
                <Input
                  value={newMemberName}
                  onChange={(e) => setNewMemberName(e.target.value)}
                  placeholder="成员姓名"
                />
              </div>
              <div className="space-y-2">
                <Label>邮箱</Label>
                <Input
                  type="email"
                  value={newMemberEmail}
                  onChange={(e) => setNewMemberEmail(e.target.value)}
                  placeholder="member@example.com"
                />
              </div>
              <div className="space-y-2">
                <Label>角色</Label>
                <Select
                  value={newMemberRole}
                  onValueChange={(v) => setNewMemberRole(v as "operator" | "editor" | "viewer")}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="operator">运营</SelectItem>
                    <SelectItem value="editor">编辑</SelectItem>
                    <SelectItem value="viewer">查看者</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex gap-2">
              <Button onClick={handleAddMember}>确认添加</Button>
              <Button variant="outline" onClick={() => setShowAddForm(false)}>
                取消
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Members List */}
      <Card>
        <CardHeader>
          <CardTitle>成员列表</CardTitle>
          <CardDescription>团队成员及其权限</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {team?.members.map((member) => (
              <div
                key={member.id}
                className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/30 transition-colors"
              >
                <div className="flex items-center gap-4">
                  <Avatar className="h-10 w-10">
                    <AvatarFallback className="bg-primary/10 text-primary text-sm">
                      {member.name?.[0]?.toUpperCase() || "U"}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="font-medium">{member.name}</p>
                      {getRoleBadge(member.role)}
                      {member.id === user?.id && (
                        <Badge variant="secondary" className="text-xs">我</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">{member.email}</p>
                    <div className="flex gap-1 mt-1">
                      {ROLE_PERMISSIONS[member.role]?.map((perm) => (
                        <span
                          key={perm}
                          className="text-xs px-2 py-0.5 rounded-full bg-muted text-muted-foreground"
                        >
                          {perm}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
                {isAdmin && member.id !== user?.id && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                    onClick={() => handleRemoveMember(member.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Role Permissions Reference */}
      <Card>
        <CardHeader>
          <CardTitle>权限说明</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Object.entries(ROLE_CONFIG).map(([role, config]) => {
              const Icon = config.icon;
              return (
                <div key={role} className="p-4 rounded-lg border border-border space-y-3">
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 text-primary" />
                    <span className="font-medium">{config.label}</span>
                  </div>
                  <div className="space-y-1">
                    {ROLE_PERMISSIONS[role]?.map((perm) => (
                      <p key={perm} className="text-sm text-muted-foreground">
                        · {perm}
                      </p>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
