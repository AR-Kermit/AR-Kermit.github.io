# [AR-Kermit](https://ar-kermit.github.io/)

直接打开 `docs/index.html` 即可预览字母小岛。

## 添加作品

在 [docs/collection.js](docs/collection.js) 顶部的 `works` 中，向 `tools`（开源项目）、`games`（小游戏）、`experiments`（实验作品）或 `other`（其他）数组添加一项。

```js
{ name: '游戏名称', url: './games/my-game/', description: '一句话介绍', image: './games/my-game/cover.png', imageAlt: '游戏封面' }
```

名称和链接必填。悬停或键盘聚焦时，`description` 显示在标题下方，`image` 显示在旁边，`imageAlt` 为图片替代文字。三个字段均可省略。链接和图片可使用完整网址或相对于 `docs/index.html` 的路径。

每项对应一只萤火虫。点击工具箱或游戏手柄按类型聚集，在列表上方切换到全部作品。列表支持滚轮、触控板、触屏滑动和上下方向键连续滚动，当前分类达到 6 项时显示搜索框。再次点击入口、点击空白处或按 Esc 可让萤火虫散开。

## 四季与萤火虫

作品较多时，场景会轮流展示部分作品，列表仍可查找所有作品。桌面端春、夏、秋、冬分别以 40、60、29、8 只为目标，小屏幕会进一步减少。夏季的 60 只分成 8 只近景、16 只中景和 36 只远景。切换季节时数量、亮度和飞行速度逐渐变化。

## 赞助方式

小花会召集四只粉色萤火虫。爱发电和 Liberapay 直接打开链接，支付宝和微信支付在原处展示二维码。点击二维码或按 Esc 可收起。
