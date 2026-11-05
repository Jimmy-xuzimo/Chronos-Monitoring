# Pages 介绍页与虚构演示

- `index.html`、`style.css`、`monitoring.css`、`app.js`：与 [Chronos Widgets](https://jimmy-xuzimo.github.io/Chronos-Widgets/) 统一设计语言的产品页。共用相同的字体、间距、渐变、悬浮玻璃导航、按钮、卡片、动效与响应式基础；Monitoring 模块样式独立在 `monitoring.css`。
- `assets/workspace-*.png`：从新版网页与虚构数据生成的截图，没有真实课程、服务器或用户配置。
- `demo/demo-data.js`：浏览器内示例接口适配器，接管演示里的 `/api/` 请求。状态只在页面内存中；刷新恢复示例，不连接真实后端。
- `scripts/build_demo.py`：把 `frontend/dist` 的同版页面、资源和字体打包到演示目录，生成文件不提交 Git。

```bash
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend build
python scripts/build_demo.py
python scripts/check_site.py
node --check website/app.js
python -m http.server 5081 --bind 127.0.0.1 --directory website
```

打开 `http://127.0.0.1:5081/` 或 `/demo/`。介绍页支持十种配色、深浅模式与偏好记忆。所有“体验”入口会把所选主题与明暗带入完整演示。截图展示彩色主题深 / 浅版本，不将背景换色冒充完整产品截图。

“接下来 / 设备脉搏 / 网站证书”是独立的虚构功能示意，支持点击和方向键、Home / End 操作；完整演示仍使用原有前端。介绍页没有真实 API 请求，不修改后端、客户端或个人生产工作台。初次明暗跟随设备，兼容旧介绍页的外观偏好；用户手动选择后保存本页设置。

背景缓慢漂移、内容入场、交互切换使用统一减速曲线。系统启用减少动态效果时关闭位移与装饰动画。介绍页没有新增第三方运行库、字体、分析或 Cookie 请求。

`.github/workflows/pages.yml` 构建、打包并发布到既有 GitHub Pages。演示适配器只用于此公开静态站点，不能复制到个人生产面板。生产面板继续使用真实 Flask 登录与鉴权。

2026-11-04 改版的视口、配色、键盘交互与演示联调记录见 [网站验证说明](../docs/website-validation.md)。


## 三项目统一更新

系列切换、职责关系、跨仓库链接与共享视觉层见 [Chronos Pages 维护说明](../docs/CHRONOS_WEBSITES.md)。
