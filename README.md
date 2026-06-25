# OmniOps - 全域 AI 矩阵自动化运营工作台

<p align="center">
  <strong>一站式 AI 驱动的多平台内容创作、分发与数据分析平台</strong>
</p>

<p align="center">
  <a href="#功能特性">功能特性</a> |
  <a href="#技术栈">技术栈</a> |
  <a href="#快速开始">快速开始</a> |
  <a href="#项目结构">项目结构</a> |
  <a href="#API 路由">API 路由</a> |
  <a href="#部署">部署</a>
</p>

---

## 简介

OmniOps 是一款面向个人创作者、小团队和 MCN 机构的全域 AI 矩阵自动化运营工作台。通过集成 AI 内容生成、多平台账号管理、智能排期分发、数据分析和素材管理，帮助用户实现"一次创作，全域分发"的高效内容运营工作流。

## 功能特性

### 核心模块

| 模块 | 功能描述 |
|------|----------|
| **AI 创作台** | 接入真实 AI API（OpenAI/Anthropic/自定义中转），支持流式生成、多模型切换、内容改写、平台适配提示词 |
| **模板库** | Markdown 编辑器 + 实时预览，内置常用内容模板，支持自定义模板保存和复用 |
| **一键分发** | 选择内容和目标账号，一键分发到多平台；支持 API 直接发布和 RPA 浏览器自动化两种模式 |
| **任务排期** | 可视化日历（月/周视图），自动执行开关，每分钟轮询到期任务并自动发布 |
| **账号管理** | 统一管理公众号、小红书、抖音、B站、视频号账号；支持 API 凭证和 Cookie 两种认证方式 |
| **数据驾驶舱** | 跨平台数据聚合分析，可视化柱状图，支持 CSV/JSON/报告导出 |
| **素材中台** | 拖拽上传、标签管理、搜索过滤、图片预览，支持图片/视频/音频/文档等多种格式 |
| **团队协作** | 用户认证、角色权限管理（管理员/运营/编辑/访客）、团队空间 |
| **系统设置** | AI 配置（自定义 API Key、模型、温度、Token 限制）、工作台偏好、安全设置 |

### 平台支持

| 平台 | API 发布 | Cookie/RPA 发布 | 凭证验证 |
|------|----------|-----------------|----------|
| 微信公众号 | 支持 | 支持 | 支持 |
| 抖音 | 支持 | 支持 | 支持 |
| B站 | 支持 | 支持 | 支持 |
| 小红书 | - | 支持 | 支持 |
| 视频号 | - | 支持 | 支持 |

## 技术栈

- **框架**: [Next.js](https://nextjs.org) 16 + [React](https://react.dev) 19 + [TypeScript](https://www.typescriptlang.org)
- **样式**: [Tailwind CSS](https://tailwindcss.com) 4 + [shadcn/ui](https://ui.shadcn.com)
- **状态管理**: [Zustand](https://github.com/pmndrs/zustand)（持久化存储）
- **AI 集成**: OpenAI-compatible API（支持自定义 base URL 和第三方中转）
- **RPA 自动化**: [Playwright](https://playwright.dev)（可选安装）
- **构建工具**: Turbopack

## 快速开始

### 环境要求

- Node.js >= 20
- npm / yarn / pnpm

### 安装依赖

```bash
cd omniops-app
npm install
```

### 开发模式

```bash
npm run dev
```

打开 [http://localhost:3000](http://localhost:3000) 即可访问。

### 生产构建

```bash
npm run build
npm start
```

### 可选：安装 Playwright（RPA 功能需要）

```bash
npm install playwright
npx playwright install chromium
```

## 项目结构

```
omniops-app/
├── src/
│   ├── app/                    # Next.js App Router 页面
│   │   ├── page.tsx            # 工作台仪表盘
│   │   ├── create/             # AI 创作台
│   │   ├── layout/             # 模板库
│   │   ├── dispatch/           # 一键分发
│   │   ├── schedule/           # 任务排期
│   │   ├── accounts/           # 账号管理
│   │   ├── analytics/          # 数据驾驶舱
│   │   ├── assets/             # 素材中台
│   │   ├── settings/           # 系统设置
│   │   ├── login/              # 登录页
│   │   ├── team/               # 团队协作
│   │   └── api/                # 后端 API 路由
│   │       ├── ai/generate/    # AI 流式生成
│   │       ├── platform/publish/   # 平台发布
│   │       ├── platform/verify/    # 凭证验证
│   │       ├── rpa/publish/    # RPA 自动化发布
│   │       ├── cookies/extract/    # Cookie 自动提取
│   │       ├── schedule/run/   # 批量调度执行
│   │       └── assets/upload/  # 素材上传
│   ├── components/
│   │   ├── ui/                 # shadcn/ui 组件
│   │   ├── layout/sidebar.tsx  # 侧边导航
│   │   └── auth-guard.tsx      # 路由守卫
│   ├── lib/
│   │   ├── store.ts            # Zustand 全局状态
│   │   ├── api-client.ts       # 前端 API 客户端
│   │   ├── cookie-service.ts   # 前端 Cookie 提取服务
│   │   └── cookie-backend.ts   # 后端 Cookie 会话管理
│   └── app/layout.tsx          # 根布局
├── public/                     # 静态资源
├── next.config.ts              # Next.js 配置
├── tailwind.config.ts          # Tailwind 配置
└── package.json
```

## API 路由

| 路由 | 方法 | 说明 |
|------|------|------|
| `/api/ai/generate` | POST / PUT | AI 内容生成（SSE 流式）/ 内容改写 |
| `/api/platform/publish` | POST | 多平台发布（微信/抖音/B站/小红书/视频号） |
| `/api/platform/verify` | POST | 验证平台凭证或 Cookie 有效性 |
| `/api/rpa/publish` | POST / GET | Playwright RPA 发布 / 获取平台配置 |
| `/api/cookies/extract` | POST / GET / DELETE | 启动 Cookie 提取 / 轮询状态 / 取消会话 |
| `/api/schedule/run` | POST | 批量执行到期排期任务 |
| `/api/assets/upload` | POST | 素材文件上传 |

## 部署

### Vercel（推荐）

```bash
npm i -g vercel
vercel
```

### 自托管

```bash
npm run build
npm start
```

默认监听端口 `3000`，可通过 `PORT` 环境变量修改。

## 配置说明

### AI 配置

在「系统设置 > AI 配置」中设置：

- **Provider**: OpenAI / Anthropic / Custom
- **Base URL**: API 地址（支持第三方中转，如 `https://api.openai.com/v1`）
- **API Key**: 你的 API 密钥
- **Model**: 模型名称（如 `gpt-4`, `claude-3-sonnet`）
- **Temperature**: 生成温度（0-2）
- **Max Tokens**: 最大输出长度

### 平台账号配置

在「账号管理」中添加：

- **API 模式**: 输入 AppID/AppSecret 或 Access Token
- **Cookie 模式**: 通过浏览器弹窗自动获取，或手动粘贴 Cookie
- **后端浏览器**: 使用 Playwright 无头浏览器自动扫码登录并提取 Cookie

## 注意事项

1. **Playwright 为可选依赖**：不安装时，RPA 功能和后端 Cookie 提取会自动降级为前端弹窗模式
2. **Cookie 安全**：Cookie 数据存储在浏览器本地（Zustand persist），不会上传到任何第三方服务器
3. **API Key 安全**：AI API Key 仅在前端设置界面输入，实际调用通过后端路由转发，不会暴露给浏览器

## License

MIT
