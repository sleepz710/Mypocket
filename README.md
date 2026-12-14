# MyPocket

自用的 iPhone 记账 App。做成 PWA（网页 App），部署在 GitHub Pages 上，用 Safari「添加到主屏幕」后全屏使用。账目只存在手机本地。

- 开发约定：`AGENTS.md`（Claude Code 通过 `CLAUDE.md` 读取同一份）
- 产品规格：`docs/SPEC.md`
- 设计规范：`docs/DESIGN.md`，参考图在 `design/screens/`

## 在 Claude Code 里的第一步

1. 在这个文件夹打开 Claude Code，让它先 `git init` 并做第一次提交。
2. 在 GitHub 新建一个**公开**仓库（例如 `mypocket`）并推上去。装了 GitHub CLI 的话，一句 `gh repo create mypocket --public --source . --push` 就够了。公开没关系，仓库里只有代码，没有你的账目。
3. 打开仓库的 Settings → Pages，Source 选 `Deploy from a branch`，分支选 `main`、目录选 `/ (root)`，保存。
4. 一两分钟后，网址是 `https://你的用户名.github.io/mypocket/`。

现在部署上去的是一个占位页面，用来先确认部署、图标和「添加到主屏幕」都没问题。之后按 `docs/SPEC.md` 里的「开发顺序」一项一项做。

## 装到 iPhone 上

Safari 打开上面的网址 → 分享 → 添加到主屏幕。之后从主屏图标打开就是全屏 App。代码更新后推到 GitHub，下次打开 App 时会自动用上新版本。

删除主屏图标会连账目一起删掉，所以记得在「设置 → 导出备份」定期备份。

## 本地预览

```bash
python -m http.server 8000
```

电脑浏览器打开 `http://localhost:8000`。手机上测试用 GitHub Pages 的网址：局域网的 `http://IP:8000` 不是 HTTPS，App 需要的几个浏览器接口在那里不可用。
