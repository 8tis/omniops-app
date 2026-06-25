"use client";

import { useState, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FolderOpen, Image, FileText, Video, Music, Upload, Search, Tag, X, Loader2, Check, AlertCircle, Link2 } from "lucide-react";

interface AssetItem {
  id: string;
  name: string;
  type: string;
  size: string;
  tags: string[];
  date: string;
  dataUri?: string;
  mimeType?: string;
}

const getAssetIcon = (type: string) => {
  switch (type) {
    case "image":
      return <Image className="h-5 w-5" />;
    case "text":
      return <FileText className="h-5 w-5" />;
    case "video":
      return <Video className="h-5 w-5" />;
    case "audio":
      return <Music className="h-5 w-5" />;
    default:
      return <FolderOpen className="h-5 w-5" />;
  }
};

export default function AssetsPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("all");
  const [assets, setAssets] = useState<AssetItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [tagInput, setTagInput] = useState("");
  const [previewAsset, setPreviewAsset] = useState<AssetItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  const filteredAssets = assets.filter((asset) => {
    const matchesSearch = asset.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      asset.tags.some((tag) => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesType = selectedType === "all" || asset.type === selectedType;
    return matchesSearch && matchesType;
  });

  const allTags = [...new Set(assets.flatMap(a => a.tags))];

  const handleFileSelect = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSelectedFiles(Array.from(files));
    setUploadError("");
    setUploadSuccess(false);
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);
    setUploadError("");

    try {
      for (const file of selectedFiles) {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("tags", tagInput);

        const response = await fetch("/api/assets/upload", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "上传失败");
        }

        if (data.success && data.asset) {
          setAssets(prev => [...prev, data.asset]);
        }
      }

      setUploadSuccess(true);
      setSelectedFiles([]);
      setTagInput("");
      setTimeout(() => {
        setShowUploadDialog(false);
        setUploadSuccess(false);
      }, 1500);
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : "上传失败");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAsset = (assetId: string) => {
    setAssets(prev => prev.filter(a => a.id !== assetId));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    handleFileSelect(e.dataTransfer.files);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
  };

  const isImageType = (type: string) => ["image/jpeg", "image/png", "image/gif", "image/webp"].includes(type);

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">素材中台</h1>
          <p className="text-muted-foreground mt-1">统一管理和复用内容素材</p>
        </div>
        <Button className="gap-2" onClick={() => {
          setSelectedFiles([]);
          setUploadError("");
          setUploadSuccess(false);
          setShowUploadDialog(true);
        }}>
          <Upload className="h-4 w-4" />
          上传素材
        </Button>
      </div>

      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="搜索素材..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <Tabs value={selectedType} onValueChange={setSelectedType}>
          <TabsList>
            <TabsTrigger value="all">全部</TabsTrigger>
            <TabsTrigger value="image">图片</TabsTrigger>
            <TabsTrigger value="video">视频</TabsTrigger>
            <TabsTrigger value="text">文档</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>素材库</CardTitle>
          <CardDescription>共 {filteredAssets.length} 个素材</CardDescription>
        </CardHeader>
        <CardContent>
          {assets.length === 0 ? (
            <div
              className={`text-center py-16 rounded-lg border-2 border-dashed transition-colors ${
                dragOver ? "border-primary bg-primary/5" : "border-border"
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => {
                setShowUploadDialog(true);
                setSelectedFiles([]);
              }}
            >
              <Upload className="h-16 w-16 mx-auto mb-4 opacity-30 text-muted-foreground" />
              <p className="text-muted-foreground font-medium">拖拽文件到此处或点击上传</p>
              <p className="text-sm text-muted-foreground mt-1">
                支持图片、视频、音频、文档等格式（单文件最大 50MB）
              </p>
              <Button variant="outline" className="mt-4 gap-2">
                <Upload className="h-4 w-4" />
                选择文件上传
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAssets.map((asset) => (
                <div
                  key={asset.id}
                  className="flex items-center justify-between p-4 rounded-lg border border-border hover:bg-muted/50"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                      {asset.dataUri && isImageType(asset.mimeType || "") ? (
                        <img src={asset.dataUri} alt={asset.name} className="w-10 h-10 rounded-lg object-cover" />
                      ) : (
                        getAssetIcon(asset.type)
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm truncate max-w-[300px]">{asset.name}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-muted-foreground">{asset.size}</span>
                        <span className="text-xs text-muted-foreground">{asset.date}</span>
                        <div className="flex gap-1 flex-wrap">
                          {asset.tags.map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-[10px]">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {asset.dataUri && isImageType(asset.mimeType || "") && (
                      <Button variant="outline" size="sm" onClick={() => setPreviewAsset(asset)}>
                        预览
                      </Button>
                    )}
                    <Button variant="outline" size="sm" onClick={() => {
                      if (asset.dataUri) {
                        const a = document.createElement("a");
                        a.href = asset.dataUri;
                        a.download = asset.name;
                        a.click();
                      }
                    }}>
                      下载
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                      onClick={() => handleRemoveAsset(asset.id)}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Tags Cloud */}
      {allTags.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Tag className="h-5 w-5 text-primary" />
              标签云
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {allTags.map((tag) => (
                <Badge
                  key={tag}
                  variant="secondary"
                  className="cursor-pointer hover:bg-primary/20"
                  onClick={() => setSearchQuery(tag)}
                >
                  {tag} ({assets.filter(a => a.tags.includes(tag)).length})
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Upload Dialog */}
      <Dialog open={showUploadDialog} onOpenChange={(open) => {
        if (!open) {
          setShowUploadDialog(false);
          setSelectedFiles([]);
          setUploadError("");
          setUploadSuccess(false);
        }
      }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5 text-primary" />
              上传素材
            </DialogTitle>
            <DialogDescription>支持图片、视频、音频、文档等格式</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {/* Drop zone */}
            <div
              className={`relative border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer ${
                dragOver ? "border-primary bg-primary/5" : "border-border hover:border-primary/50"
              }`}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                multiple
                className="hidden"
                onChange={(e) => handleFileSelect(e.target.files)}
                accept="image/*,video/*,audio/*,.md,.txt,.pdf"
              />
              {selectedFiles.length > 0 ? (
                <div className="space-y-2">
                  <Check className="h-8 w-8 mx-auto text-emerald-400" />
                  <p className="font-medium">已选择 {selectedFiles.length} 个文件</p>
                  <div className="text-xs text-muted-foreground max-h-20 overflow-y-auto">
                    {selectedFiles.map(f => (
                      <p key={f.name}>{f.name} ({(f.size / 1024).toFixed(1)} KB)</p>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="h-8 w-8 mx-auto text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">
                    拖拽文件到此处，或点击选择文件
                  </p>
                  <p className="text-xs text-muted-foreground">
                    支持 JPG / PNG / GIF / MP4 / MP3 / MD / TXT / PDF，单文件最大 50MB
                  </p>
                </div>
              )}
            </div>

            {/* Tags input */}
            <div className="space-y-2">
              <label className="text-sm font-medium">标签（选填，逗号分隔）</label>
              <Input
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                placeholder="例如: AI,封面,模板"
              />
            </div>

            {uploadError && (
              <div className="flex items-center gap-2 text-sm text-red-400 bg-red-500/10 p-3 rounded-lg">
                <AlertCircle className="h-4 w-4" />
                {uploadError}
              </div>
            )}

            {uploadSuccess && (
              <div className="flex items-center gap-2 text-sm text-emerald-400 bg-emerald-500/10 p-3 rounded-lg">
                <Check className="h-4 w-4" />
                上传成功！
              </div>
            )}

            <div className="flex gap-2">
              <Button onClick={handleUpload} disabled={selectedFiles.length === 0 || uploading}>
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    上传中...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4" />
                    上传 {selectedFiles.length > 0 ? `(${selectedFiles.length} 个文件)` : ""}
                  </>
                )}
              </Button>
              <Button variant="outline" onClick={() => setShowUploadDialog(false)}>
                取消
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Preview Dialog */}
      <Dialog open={!!previewAsset} onOpenChange={() => setPreviewAsset(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{previewAsset?.name}</DialogTitle>
          </DialogHeader>
          {previewAsset?.dataUri && isImageType(previewAsset.mimeType || "") && (
            <img
              src={previewAsset.dataUri}
              alt={previewAsset.name}
              className="w-full rounded-lg"
            />
          )}
          <div className="flex justify-end">
            <Button variant="outline" onClick={() => setPreviewAsset(null)}>
              关闭
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}