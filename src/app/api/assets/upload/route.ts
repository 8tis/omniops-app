import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/assets/upload
 * Upload a file to the server's temporary storage
 * In production, this would upload to S3/OSS/COS
 */
export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const tagInput = formData.get("tags") as string | null;

    if (!file) {
      return NextResponse.json({ error: "请选择要上传的文件" }, { status: 400 });
    }

    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: "文件大小不能超过 50MB" },
        { status: 400 }
      );
    }

    // Validate file type
    const allowedTypes = ["image/jpeg", "image/png", "image/gif", "image/webp",
      "video/mp4", "video/quicktime",
      "audio/mpeg", "audio/wav",
      "text/markdown", "text/plain",
      "application/pdf",
    ];

    const fileType = file.type || "application/octet-stream";
    const isAllowed = allowedTypes.some(t => fileType.includes(t)) ||
      file.name.endsWith(".md") || file.name.endsWith(".psd") ||
      file.name.endsWith(".ai") || file.name.endsWith(".sketch");

    if (!isAllowed) {
      return NextResponse.json(
        { error: `不支持的文件类型: ${fileType}` },
        { status: 400 }
      );
    }

    // Convert file to base64 for in-memory storage (in production, upload to cloud storage)
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString("base64");
    const dataUri = `data:${fileType};base64,${base64}`;

    const tags = tagInput
      ? tagInput.split(",").map((t: string) => t.trim()).filter(Boolean)
      : [];

    const asset = {
      id: `asset_${Date.now()}`,
      name: file.name,
      type: getAssetType(fileType, file.name),
      size: formatFileSize(file.size),
      rawSize: file.size,
      tags,
      date: new Date().toISOString().split("T")[0],
      dataUri, // In production, this would be a URL to cloud storage
      mimeType: fileType,
    };

    return NextResponse.json({ success: true, asset });
  } catch (error) {
    console.error("Asset Upload API Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "上传失败" },
      { status: 500 }
    );
  }
}

function getAssetType(mimeType: string, fileName: string): string {
  if (mimeType.startsWith("image/")) return "image";
  if (mimeType.startsWith("video/")) return "video";
  if (mimeType.startsWith("audio/")) return "audio";
  if (mimeType.startsWith("text/")) return "text";
  if (fileName.endsWith(".psd") || fileName.endsWith(".ai") || fileName.endsWith(".sketch")) return "image";
  if (fileName.endsWith(".md")) return "text";
  return "other";
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}