# MyPocket 开发约定

这份文件给所有参与开发的 AI 看（Claude Code 和 GPT 都会来改这个项目）。开工前先读完它，再读 `docs/SPEC.md` 和 `docs/DESIGN.md`。

## 项目是什么

MyPocket 是一个自用的 iPhone 记账 App，做成 PWA（网页 App）：部署到 GitHub Pages，在 iPhone Safari 里「添加到主屏幕」后全屏使用。不上架 App Store，没有后端，所有账目只存在手机本地。

## 先读这些

| 文件 | 内容 |
|---|---|
| `docs/SPEC.md` | 功能、交互、数据模型、计算规则、版本范围、开发顺序 |
| `docs/DESIGN.md` | 颜色、字体、尺寸、每个页面的布局、图标路径 |
| `design/screens/*.png` | 设计参考图（浅色 + 深色） |
| `design/canvas/*.dc.html` | 设计稿源码。精确的尺寸、颜色、间距都在里面的 `style` 和 `renderVals()` 里 |
| `design/gpt/` | GPT 做的交互稿和预览图，仅作参考；有冲突时以 `docs/` 和 `design/canvas/` 为准 |
| `css/tokens.css` | 设计变量，写样式时只用这里的变量 |

## 技术栈（已定，不要换）

- 原生 HTML + CSS + JavaScript（ES modules）。不用框架，不用构建工具，不装 npm 依赖。
- 持久化用 IndexedDB，自己写一个很薄的封装（`js/store.js`）。启动时把全部数据读进内存，之后读内存、写 IndexedDB。
- 离线用 Service Worker，缓存 App 外壳，策略是 stale-while-revalidate。不维护文件清单：页面启动后把加载过的同源文件列表发给 Service Worker 补进缓存（`js/offline.js`），新增文件不用改 `sw.js`。
- 部署到 GitHub Pages，站点在 `/仓库名/` 子路径下，所以所有路径一律写相对路径（`css/app.css`，不要写 `/css/app.css`）。

## 性能要求

用户明确要求：内存和 CPU 占用低，同时保持流畅。

- 动画只用 `transform` 和 `opacity`。不写 JS 动画循环，不做持续播放的动画。
- 动画曲线只用 `cubic-bezier()` 或关键字，不用带控制点的 `linear()`：Safari 不把它交给系统合成，120Hz 屏上会掉到 60 帧以下。
- 隐藏的页面只标记待刷新，切过去时再渲染；保存一笔不要同时重建三个页面。
- `backdrop-filter` 只用在两个地方：Tab 栏、右下角加号。其他玻璃按钮只用 `--glass` 底色和阴影，卡片和列表一律用实色背景。
- 明细一次只渲染当前月份。
- 列表用事件委托，不要给每一行单独绑监听。
- 图表用 SVG 或 div 自己画，不引入图表库。
- 不引入任何第三方库或字体，用系统字体。

## 代码风格

用户非常反感「防御式编程」，这一条优先级很高：

- 不为不可能发生的情况写 null 检查、`try/catch` 兜底、层层 fallback。
- 内部数据结构由代码自己保证正确，直接使用。
- 只在边界做校验：导入的备份文件、用户输入的金额。
- 不写「以防万一」的注释和日志。注释只写「为什么」，不写「做了什么」。
- 函数短、命名清楚。一个文件只管一件事。
- 需要轻震的控件写成 `<label for="haptic" class="tap">`，由手指点按触发系统开关。
- App 里的文案也一样：直接、简短，不堆提示和免责声明。

## 金额和时间

- 金额一律存整数「分」，计算也用分，只在显示时格式化成元。
- 日期存 `YYYY-MM-DD`，时间存 `HH:mm`，都按手机本地时区。

## 数据模型

字段定义见 `docs/SPEC.md`。以后可能加服务器同步，所以这几条不能改：每条数据有 `id`（`crypto.randomUUID()`）和 `updatedAt`；删除只把 `deleted` 设为 `true`，不真删。

## 两个 AI 一起开发的规则

- 开工前先 `git pull`，再看 `git log`，了解对方最近改了什么。
- 一次只做 `docs/SPEC.md`「开发顺序」里的一项，做完就提交。提交信息用中文，写清楚做了什么。
- 改了产品或设计上的决定，同一个提交里同步更新 `docs/SPEC.md` 或 `docs/DESIGN.md`。
- 不要大面积重写对方的代码。觉得要重构，先在提交说明里写清楚原因，改动范围尽量小。

## 本地预览

```bash
python -m http.server 8000
```

电脑浏览器打开 `http://localhost:8000`。手机连同一个 Wi-Fi，打开 `http://电脑的局域网IP:8000` 也能看。局域网地址没有 HTTPS，不算安全上下文：Service Worker 不生效，`crypto.randomUUID` 和 `navigator.storage` 也不存在，所以 App 打不开，只有 `localhost` 和 GitHub Pages 能用。手机上测试一律用 GitHub Pages。

`localhost` 上 Service Worker 也会生效：先给缓存里的旧文件，后台再取新的。改完代码要刷新两次才看到，或者在开发者工具 Application → Service Workers 勾选 Update on reload。

## 目录结构

```
index.html              入口页面（iOS 全屏、图标、主题色的 meta 都在这里）
manifest.webmanifest    PWA 清单
sw.js                   Service Worker（离线外壳，stale-while-revalidate）
css/tokens.css          设计变量
css/app.css             全局样式
js/app.js               入口
icons/                  App 图标（GPT 版，已定）
docs/                   规格文档
design/                 设计参考（截图、设计稿源码、GPT 的稿子）
```
