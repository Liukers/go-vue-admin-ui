<div align="center">
  <img src="docs/logo.svg" width="120" alt="Go-Vue-Admin Logo" />
  <h1>Go-Vue-Admin UI</h1>
  <p>基于 Vue 3 + Element Plus 的轻量级 RBAC 后台管理前端</p>
  <p>
    <a href="./LICENSE"><img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT" /></a>
    <img src="https://img.shields.io/badge/release-v2.3.0-blue" alt="Release" />
    <img src="https://img.shields.io/badge/Vue-3.5-4FC08D?logo=vuedotjs&logoColor=white" alt="Vue" />
    <img src="https://img.shields.io/badge/Element%20Plus-2.11-409EFF" alt="Element Plus" />
  </p>
</div>

## 📋 项目介绍

这是一个纯前端项目，基于 [vue-pure-admin](https://github.com/pure-admin/vue-pure-admin) 精简版构建，内置双 Token 无感刷新、按钮级权限（fail-close）、后端动态路由，配套用户/角色/菜单/字典/监控/日志等完整管理页面，需配合 [go-vue-admin-api](https://github.com/Liukers/go-vue-admin-api) 后端使用。

### 系统截图

| 首页                                      | 登录页                                             |
| ----------------------------------------- | -------------------------------------------------- |
| ![首页](docs/screenshots/welcome.png)     | ![登录页](docs/screenshots/login.png)              |
| **用户管理**                              | **角色权限分配**                                   |
| ![用户管理](docs/screenshots/user.png)    | ![角色权限](docs/screenshots/role-perm-dialog.png) |
| **数据字典**                              | **服务监控**                                       |
| ![数据字典](docs/screenshots/dict.png)    | ![服务监控](docs/screenshots/monitor.png)          |
| **系统设置**                              | **在线用户**                                       |
| ![系统设置](docs/screenshots/setting.png) | ![在线用户](docs/screenshots/online.png)           |
| **示例模块（文章管理）**                  |                                                    |
| ![文章管理](docs/screenshots/article.png) |                                                    |

### 架构

```mermaid
flowchart LR
    UI["go-vue-admin-ui<br/>Vue 3 + Element Plus"] -->|"/api · JWT 双 Token 无感刷新"| API["go-vue-admin-api<br/>Gin + JWT + Casbin RBAC"]
    UI -->|"/uploads 头像等静态文件"| API
    API -->|"GORM"| DB[("MySQL 8")]
    API --> FS["./uploads<br/>文件存储"]
```

### 功能特性

- ✅ Vue 3.5 + TypeScript（`<script setup>`）
- ✅ Element Plus 组件库
- ✅ 动态路由与菜单
- ✅ RBAC 权限控制（按钮级 `v-perms`，fail-close）
- ✅ JWT 双 Token 无感刷新（accessToken + refreshToken，过期自动续期）
- ✅ 记住我（7 天免登录）
- ✅ 响应式布局
- ✅ 主题切换
- ✅ 多标签页
- ✅ 系统设置（日志开关 + 登录安全/验证码/上传/限流等参数可视化配置，高级配置 Tab 维护键值对）
- ✅ 数据字典（类型/数据项管理 + `useDict` 运行时字典 hook + `DictTag` 组件）
- ✅ 服务监控（CPU/内存/多磁盘/Go 运行时/数据库连接池/负载/网络/进程）
- ✅ 在线用户（登录会话查看与踢下线）
- ✅ 用户管理增强（账户解锁、批量删除/启停用）
- ✅ 头像上传与裁剪（vue-cropper，256×256 导出）
- ✅ 示例模块（demo 文章管理，二开模板页）
- ✅ 定时任务管理（任务挂载/CRON 配置/启停/手动执行/执行日志抽屉）
- ✅ 备份恢复（手动备份/下载/恢复前自动安全备份/操作记录/删除）
- ✅ 通知公告消息中心（公告管理 + 顶栏未读铃铛 + 单条/全部已读 + 45 秒轮询）
- ✅ 日志 Excel 导出（操作/登录日志按筛选条件导出 XLSX）
- ✅ 登录验证码（支持刷新）
- ✅ 登录 IP 黑白名单（支持 IPv4/IPv6 地址与 CIDR，黑名单优先）
- ✅ 登录日志客户端审计（原始 User-Agent、Chromium/Postman/curl/WebView 等识别）
- ✅ 统一错误码与错误边界处理
- ✅ 共享表单校验规则

## 🏗️ 技术栈

- **框架**: Vue 3.5 + TypeScript
- **UI库**: Element Plus
- **路由**: Vue Router 4（hash 模式）
- **状态管理**: Pinia
- **构建工具**: Vite 7
- **HTTP**: Axios（PureHttp 封装）
- **图标**: Remix Icon + Iconify
- **样式**: Tailwind CSS 4
- **测试**: vitest + happy-dom

## 📁 项目结构

```
.
├── build/               # 构建配置
├── public/              # 静态资源
│   └── platform-config.json  # 平台配置文件
├── src/
│   ├── api/             # API 请求封装
│   │   ├── system.ts    # 系统管理 API（登录/用户/角色/菜单/字典/日志/设置/监控）
│   │   ├── demo.ts      # 示例模块 API（文章管理，新业务模块独立建文件的示范）
│   │   └── routes.ts    # 动态路由 API
│   ├── assets/          # 静态资源
│   ├── components/      # 全局组件（含 DictTag 字典标签组件）
│   ├── directives/      # 自定义指令
│   ├── hooks/           # 组合式函数（useCrudPage 列表页通用逻辑、useDict 数据字典）
│   ├── layout/          # 布局组件
│   │   ├── components/  # 布局子组件
│   │   ├── hooks/       # 布局 hooks
│   │   └── index.vue    # 主布局
│   ├── router/          # 路由配置
│   │   ├── modules/     # 路由模块
│   │   ├── index.ts     # 路由入口
│   │   └── utils.ts     # 路由工具
│   ├── store/           # 状态管理 (Pinia)
│   │   └── modules/     # 状态模块（user/permission/multiTags 等）
│   ├── style/           # 全局样式
│   ├── utils/           # 工具函数
│   │   ├── http/        # HTTP 请求封装（双 Token 无感刷新、白名单、统一错误码）
│   │   ├── auth.ts      # token 存取（双 Token 写 cookie、用户信息写 localStorage）
│   │   ├── formRules.ts # 共享表单校验规则
│   │   └── errorCode.ts # 前后端统一错误码枚举
│   ├── views/           # 页面视图
│   │   ├── system/      # 系统管理（user/role/menu/dict/log/setting/monitor/online）
│   │   ├── demo/        # 示例模块（article 文章管理，二开模板页）
│   │   ├── login/       # 登录页
│   │   ├── profile/     # 个人中心（含头像上传裁剪）
│   │   ├── welcome/     # 首页
│   │   └── error/       # 错误页（403/404/500）
│   ├── App.vue          # 根组件
│   └── main.ts          # 入口文件
├── tests/               # vitest 单元测试（auth / dict / http / errorCode）
├── types/               # 类型定义
├── .env.development     # 开发环境配置
├── .env.production      # 生产环境配置（已启用 gzip 压缩）
├── AGENTS.md            # AI 编码代理入门手册
├── index.html           # HTML 模板
├── package.json         # 依赖配置
├── tsconfig.json        # TS 配置
├── vitest.config.ts     # vitest 配置
└── vite.config.ts       # Vite 配置
```

## 🚀 快速开始

### 环境要求

- Node.js `^20.19.0 || >=22.13.0`（`.nvmrc` 锁定 v22.20.0）
- pnpm 9+（`preinstall` 强制仅允许 pnpm，npm/yarn 会被拒绝）

### 1. 克隆项目

```bash
git clone https://github.com/Liukers/go-vue-admin-ui
cd go-vue-admin-ui
```

### 2. 安装依赖

```bash
pnpm install
```

### 3. 配置 API 地址

项目使用环境变量管理不同环境的 API 地址：

**开发环境** - 编辑 `.env.development`：

```env
# 开发环境运行端口
VITE_PORT = 8848

# 开发环境读取配置文件路径
VITE_PUBLIC_PATH = /

# 开发环境接口地址（前端请求的基础路径）
VITE_API_BASE_URL = /api

# 开发环境代理目标（后端服务地址）
VITE_PROXY_TARGET = http://localhost:8080

# 路由历史模式（hash / h5）
VITE_ROUTER_HISTORY = "hash"
```

开发环境使用 Vite 的代理功能，会将 `/api` 与 `/uploads`（上传文件）开头的请求转发到 `VITE_PROXY_TARGET` 配置的后端地址。

**注意**：

- 修改 `.env.development` 后需要**重启 Vite 开发服务器**才能生效
- HTTP 请求超时时间为 10 秒，可根据实际情况在 `src/utils/http/index.ts` 中调整

**生产环境** - 按需编辑 `.env.production`：

```env
# 线上环境接口地址（配合 nginx/compose 反代时保持 /api 即可）
VITE_API_BASE_URL = /api
```

仅前后端不同源直联（无反代）时才需改为绝对地址，如 `https://your-backend-domain.com/api`。
生产构建默认启用 gzip 压缩，可通过 `VITE_COMPRESSION` 配置调整。

### 4. 启动开发服务器

```bash
pnpm dev
```

服务默认运行在 `http://localhost:8848`

### 5. 访问系统

打开浏览器访问：`http://localhost:8848`

默认账号：

- 用户名：`admin`
- 密码：`admin123`

## 🔌 后端配套

**⚠️ 本项目是纯前端项目，需要配合后端 API 使用！**

### 配套后端仓库

| 仓库                 | GitHub                                                | Gitee                                               |
| -------------------- | ----------------------------------------------------- | --------------------------------------------------- |
| **go-vue-admin-api** | [GitHub](https://github.com/Liukers/go-vue-admin-api) | [Gitee](https://gitee.com/liukers/go-vue-admin-api) |

### 快速启动完整项目

```bash
# 1. 克隆并启动后端
git clone https://github.com/Liukers/go-vue-admin-api.git
# 或 git clone https://gitee.com/liukers/go-vue-admin-api.git
cd go-vue-admin-api
go run main.go -db  # 初始化数据库
go run main.go      # 启动后端 (端口 8080)

# 2. 克隆并启动前端（新终端）
git clone https://github.com/Liukers/go-vue-admin-ui.git
# 或 git clone https://gitee.com/liukers/go-vue-admin-ui.git
cd go-vue-admin-ui
pnpm install
pnpm dev  # 启动前端 (端口 8848)
```

访问 http://localhost:8848

### 后端要求

- 支持 JWT 双 Token 认证（accessToken 访问 + refreshToken 续期）
- 提供动态路由接口 (`GET /api/v1/system/routes`)
- 支持 RBAC + Casbin 权限控制
- 提供系统设置接口 (`/api/v1/system/settings`)
- API 响应格式：

  ```json
  {
    "code": 200,
    "message": "success",
    "data": {
      "accessToken": "{accessToken}",
      "expiresAt": 1893456000,
      "refreshToken": "{refreshToken}",
      "refreshExpiresAt": 1894056000
    }
  }
  ```

### 联调说明

```
前端 (localhost:8848)  →  Vite 代理  →  后端 (localhost:8080)
```

开发时确保：

1. 后端服务已启动（`go run main.go`）
2. `.env.development` 中的 `VITE_PROXY_TARGET` 指向正确后端地址
3. 后端 `setting.yaml` 中的 CORS 配置允许前端域名（开发地址 `http://localhost:8848`）

### 双 Token 时序约定

- **无感续期**：accessToken 临期时后端经 `X-Refresh-Token` 响应头直接下发新 accessToken；过期后前端用 refreshToken 调 `/v1/system/refresh-token` 换新（`Authorization: Bearer <refreshToken>`，传 refreshToken 本身）
- **登出**：前端把 refreshToken 放在 `X-Refresh-Token` 头调 `/v1/system/logout`，后端同时拉黑双 Token
- **错误码对齐**：`src/utils/errorCode.ts` ↔ 后端 `models/res/err_code.go`，新增错误码必须两端同步

## 🎨 功能模块

### 系统管理

| 模块     | 功能                               | 说明                                    |
| -------- | ---------------------------------- | --------------------------------------- |
| 用户管理 | 增删改查、重置密码、解锁、批量操作 | 系统用户管理                            |
| 角色管理 | 增删改查、权限分配                 | RBAC 角色管理                           |
| 菜单管理 | 目录/菜单/按钮管理                 | 动态路由配置                            |
| 字典管理 | 类型与数据项维护                   | 内置保护、标签颜色预览                  |
| 在线用户 | 会话列表、强制下线                 | 登录会话管理                            |
| 服务监控 | 资源与运行时监控                   | 系统资源/Go 运行时/DB 连接池/磁盘挂载点 |
| 操作日志 | 查询、删除、清空                   | 记录用户操作行为（可开关）              |
| 登录日志 | 查询、删除、清空                   | 记录登录行为（可开关）                  |
| 系统设置 | 参数可视化配置 + 高级键值对        | 日志开关、登录安全、验证码、上传等      |

### 系统功能

- **双 Token 无感刷新**: accessToken 过期自动续期，并发请求不重复刷新
- **动态路由**: 根据权限动态生成路由和菜单
- **权限控制**: 按钮级别权限控制（`v-perms` 和 `v-auth` 指令）
- **主题切换**: 支持亮色/暗色主题
- **多标签页**: 类似浏览器的多标签页操作
- **全屏/搜索**: 全屏展示、菜单搜索

## 🛠️ 开发指南

### 如何新增页面

参考项目中已有的**用户管理**实现：

**1. 创建 API 文件**

参考 `src/api/system.ts` 创建 API 接口：

- 定义数据类型（TypeScript interface）
- 使用 `http.request` 封装请求

**2. 创建页面组件**

参考 `src/views/system/user/` 创建页面：

- 使用 `defineOptions` 设置页面名称（用于 keep-alive）
- 使用 Element Plus 组件构建表单和表格
- 使用 `v-perms` 指令控制按钮权限
- 列表页可复用 `src/hooks/useCrudPage.ts` 通用逻辑

**3. 后端配置菜单**

登录后端管理系统 → 菜单管理 → 新增：

| 字段     | 示例值               | 说明                         |
| -------- | -------------------- | ---------------------------- |
| 菜单名称 | 用户管理             | 显示在导航栏的名称           |
| 菜单类型 | 目录/菜单/按钮       | 目录包含子菜单，菜单对应页面 |
| 路由路径 | /system/user         | 前端路由地址（仅目录/菜单）  |
| 组件路径 | system/user/index    | 对应 Vue 文件路径（仅菜单）  |
| 接口路径 | /api/v1/system/users | 按钮绑定的后端接口（仅按钮） |
| 请求方式 | GET/POST/...         | 按钮接口的请求方式（仅按钮） |
| 权限标识 | system:user:add      | 用于按钮级权限控制           |

**4. 分配权限**

角色管理 → 选择角色 → 勾选对应菜单权限（每个菜单下的 `查看` 按钮控制列表访问，只勾 `查看` 即为只读角色，增删改按钮按需勾选）

### 菜单类型说明

| 类型     | 说明                                    | 示例             |
| -------- | --------------------------------------- | ---------------- |
| **目录** | 左侧导航栏分组，包含子菜单              | 系统管理         |
| **菜单** | 实际页面，点击后跳转                    | 用户管理         |
| **按钮** | 页面内操作权限，配合 `v-perms` 指令使用 | 新增、编辑、删除 |

**按钮权限使用示例：**

系统提供两种权限指令：

| 指令      | 作用                | 示例                          |
| --------- | ------------------- | ----------------------------- |
| `v-perms` | 基于 store 权限标识 | `v-perms="'system:user:add'"` |
| `v-auth`  | 基于路由 meta.auths | `v-auth="'system:user:add'"`  |

```vue
<el-button v-perms="'system:user:add'">新增用户</el-button>
<el-button v-perms="'system:user:edit'">编辑</el-button>
<el-button v-perms="'system:user:delete'">删除</el-button>
```

> **说明**：`v-perms` 与 `v-auth` 功能类似，本项目页面统一使用 `v-perms`。

### 常用组件

**图标使用**

```vue
<script setup>
import { useRenderIcon } from "@/components/ReIcon/src/hooks";
import UserIcon from "~icons/ri/user-line";
</script>

<template>
  <el-icon><component :is="useRenderIcon(UserIcon)" /></el-icon>
</template>
```

## 📝 常用命令

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产环境
pnpm build

# 预览生产构建
pnpm preview

# 类型检查
pnpm typecheck

# 单元测试（vitest）
pnpm test

# 构建并输出包体积分析
pnpm report

# 代码格式化
pnpm lint:prettier

# 代码检查（ESLint）
pnpm lint:eslint

# 样式检查（Stylelint）
pnpm lint:stylelint

# 一键格式化所有
pnpm lint
```

> push 前会自动执行 typecheck + 单元测试（husky pre-push 钩子）。

## 📦 部署

### 生产环境配置

按需修改 `.env.production`：

```env
# 接口地址：配合 nginx/compose 反代时保持 /api 即可，仅前后端不同源直联时才改为绝对地址
VITE_API_BASE_URL = /api

# gzip 压缩已默认启用
VITE_COMPRESSION = gzip
```

### 构建

```bash
# 构建生产环境
pnpm build

# 输出目录: dist/
# 构建产物包含 gzip 压缩文件
```

### 部署说明

构建完成后，将 `dist/` 目录下的文件部署到任意静态文件服务器即可。

### Nginx 反向代理（推荐）

生产环境用 nginx 托管时，需要把接口和上传文件都反代到后端。注意 `/uploads` 是头像等上传文件的访问路径，由后端直接提供，漏配会导致头像等图片 404：

```nginx
server {
    listen 80;
    server_name your-domain.com;

    root /usr/share/nginx/html;  # dist/ 产物目录
    index index.html;

    # 后端 API（后端默认 8080，保留 /api 前缀不 rewrite）
    location /api/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }

    # 上传文件（头像等），反代给后端；
    # 也可改用 alias 直连后端上传目录：alias /data/go-vue-admin/uploads/;
    location /uploads/ {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
    }

    # history 兜底（本项目路由为 hash 模式，此行非必需，保留可平滑切换）
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

开发环境等价配置在 `vite.config.ts` 的 `server.proxy`（`/api` 与 `/uploads` 均代理到 `VITE_PROXY_TARGET`）。

### Docker 部署

**推荐：docker-compose 一键编排（前后端 + 数据库）**。compose 文件在 API 仓
[go-vue-admin-api](https://github.com/Liukers/go-vue-admin-api) 根目录（mysql / api / ui 三服务，
ui 构建上下文即本仓），按其 README「Docker 一键部署（推荐）」一节执行即可：

```bash
# 在 go-vue-admin-api 仓根目录
# 先按 API 仓 README 准备 .env（JWT_SIGNING_KEY 必须修改）
docker compose up -d --build
```

本仓的 `nginx.conf` 已内置反代：`/api` 与 `/uploads`（头像等上传文件）转发到 compose 服务
`api:8080`，静态资源开启 gzip，随镜像构建自动生效，无需额外配置。

**备选：仅前端静态托管（单容器）**：

```bash
docker build -t go-vue-admin-ui .
docker run -d -p 80:80 go-vue-admin-ui
```

注意：镜像内 `nginx.conf` 的上游写死为 `api:8080`，脱离 compose 单跑时 `api`
无法解析会导致反代 502。此时需自行处理反代——挂载自定义 nginx 配置指向真实后端地址，
或保证容器网络内 `api` 可解析（如 `docker run --network <compose网络>`）。

## 🎨 主题配置

编辑 `public/platform-config.json`：

```json
{
  "Title": "Go-Vue-Admin",
  "Theme": "light",
  "DarkMode": false,
  "SidebarStatus": true,
  "ShowLogo": true
}
```

## 🙏 致谢

### 基于的开源项目

| 项目               | 说明                   | 地址                                         |
| ------------------ | ---------------------- | -------------------------------------------- |
| **vue-pure-admin** | 开源后台管理系统模板   | https://github.com/pure-admin/vue-pure-admin |
| **Vue 3**          | 渐进式 JavaScript 框架 | https://github.com/vuejs/core                |
| **Element Plus**   | Vue 3 组件库           | https://github.com/element-plus/element-plus |
| **Vite**           | 下一代前端构建工具     | https://github.com/vitejs/vite               |
| **Remix Icon**     | 开源图标库             | https://github.com/Remix-Design/RemixIcon    |

### 特别感谢

- **[vue-pure-admin](https://github.com/pure-admin/vue-pure-admin)** - 本项目基于此优秀的开源后台管理系统模板构建，感谢作者的出色工作！

## 📄 许可证

MIT License

## 🔗 相关仓库

| 平台       | 地址                                       |
| ---------- | ------------------------------------------ |
| **GitHub** | https://github.com/Liukers/go-vue-admin-ui |
| **Gitee**  | https://gitee.com/liukers/go-vue-admin-ui  |

**配套后端**：

- GitHub: https://github.com/Liukers/go-vue-admin-api
- Gitee: https://gitee.com/liukers/go-vue-admin-api

## 💬 问题反馈

- GitHub Issues: https://github.com/Liukers/go-vue-admin-ui/issues
- Gitee Issues: https://gitee.com/liukers/go-vue-admin-ui/issues

---

**如果觉得项目有帮助，请给个 Star ⭐️ 支持一下！**
