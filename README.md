# 🌌 AbyssalRealm

> AR-Kermit's Personal Website - 简洁、高级、炫酷黑的个人网站

![VitePress](https://img.shields.io/badge/VitePress-1.0.0-blue?style=flat-square&logo=vite)
![Vue.js](https://img.shields.io/badge/Vue.js-3.4-green?style=flat-square&logo=vue.js)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-Deployed-yellow?style=flat-square&logo=github)

## ✨ 特性

- 🎨 **现代暗黑风格** - 简洁高级的深色主题设计
- 🚀 **VitePress 驱动** - 极速的静态站点生成器
- 📱 **响应式设计** - 完美适配所有设备
- 🌊 **粒子特效** - 优雅的浮动粒子背景
- 📝 **博客系统** - 轻松管理和分享文章
- 🔍 **SEO 优化** - 更好的搜索引擎收录
- ⚡ **GitHub Actions** - 自动部署到 GitHub Pages

## 📁 项目结构

```
personal-website/
├── docs/
│   ├── .vitepress/
│   │   ├── config.js         # VitePress 配置
│   │   └── theme/
│   │       ├── index.js      # 主题入口
│   │       ├── Layout.vue    # 自定义布局
│   │       └── style.css     # 自定义样式
│   ├── index.md              # 首页
│   ├── about.md             # 关于页面
│   ├── contact.md           # 联系页面
│   └── blog/
│       ├── index.md         # 博客列表
│       └── posts/           # 博客文章
├── package.json
├── vitepress.config.js
└── README.md
```

## 🚀 快速开始

### 1. 安装依赖

```bash
cd personal-website
npm install
```

### 2. 本地开发

```bash
npm run docs:dev
```

访问 `http://localhost:5173` 查看效果。

### 3. 构建生产版本

```bash
npm run docs:build
```

### 4. 预览构建结果

```bash
npm run docs:preview
```

## 📦 部署

### 自动部署 (推荐)

1. 将项目推送到 GitHub 仓库
2. 启用 GitHub Pages (Settings → Pages → Source: GitHub Actions)
3. 每次推送到 main 分支将自动部署

### 手动部署

```bash
npm run deploy
```

## 🛠️ 自定义

### 修改个人信息

在 `docs/index.md` 中修改：
- 社交链接
- 技能标签
- 博客文章

### 修改颜色主题

在 `docs/.vitepress/theme/style.css` 中调整 CSS 变量：

```css
:root {
  --vp-c-brand: #8b5cf6;       /* 主色调 */
  --vp-c-brand-accent: #06b6d4; /* 强调色 */
  --vp-c-bg: #0a0a0f;          /* 背景色 */
}
```

### 添加新文章

在 `docs/blog/posts/` 目录下创建新的 `.md` 文件：

```markdown
---
title: 文章标题
date: 2024-01-01
tags: [标签1, 标签2]
description: 文章描述
---

# 文章内容...
```

## 🎨 预览

![Homepage Preview](./preview.png)

## 📝 License

MIT License - 欢迎Fork和Star！

## 🤝 联系方式

- 🐙 GitHub: [@AR-Kermit](https://github.com/AR-Kermit)
- 🐦 Twitter: [@AR_Kermit](https://twitter.com/AR_Kermit)
- 📧 Email: ar-kermit@example.com

---

> 🌊 *"技术改变世界，分享创造价值"* — AR-Kermit
# personal-website
