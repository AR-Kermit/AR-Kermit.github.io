# AR_Kermit

[AR_Kermit](https://ar-kermit.github.io/) 的四季主页。直接用浏览器打开 [docs/index.html](docs/index.html) 即可体验，无需安装依赖或构建。

默认从春天开始。点击或轻触页面，按春、夏、秋、冬的顺序循环。也可以按 Tab 聚焦页面后，用 Enter 或空格切换。系统开启“减少动态效果”时，每季以静态画面呈现。

字标使用内嵌 SVG。[布局](docs/style.css) 将字标放在屏幕下方，[四季动画](docs/seasons.js) 使用 Canvas 绘制草木、落叶和积雪。调整字形时，需要同步更新 `ledges` 中的字母上缘坐标。

推送到 `main` 后，[部署工作流](.github/workflows/deploy.yml) 会将 `docs/` 目录发布到 GitHub Pages。旧页面地址通过 [404.html](docs/404.html) 返回首页。
