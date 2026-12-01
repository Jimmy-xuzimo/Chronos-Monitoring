# Chronos 系列介绍页维护

三个仓库各自部署 GitHub Pages。同步共享文件 `website/suite.css`、`website/style.css`、`website/suite.js`，各页独立维护文字、产品链接和虚构截图。避免从私人工作台复制数据、Cookie、配置和课表。主题默认跟随系统，语言默认按浏览器选择。

| 项目 | Pages | 验证 |
| --- | --- | --- |
| Monitoring | [工作台介绍与交互演示](https://jimmy-xuzimo.github.io/Chronos-Monitoring/) | 构建前端后运行 `scripts/build_demo.py` 与 `scripts/check_site.py` |
| Widgets | [Windows 桌面小组件](https://jimmy-xuzimo.github.io/Chronos-Widgets/) | `scripts/check_site.py` 核对 `docs/images` 的最新预览 |
| Agents | [采集器与 Hub](https://jimmy-xuzimo.github.io/Chronos-Agents/) | `scripts/check_site.py` 核对现场示例图与跨仓库链接 |

本地检查静态资源、所有主题和语言、320px 手机至宽屏布局、横屏及减少动画设置。推送后用对应提交的 Pages 工作流与公开 HTTPS 页面核对版本。
