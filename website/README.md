# Pages 介绍页与虚构演示

- `index.html`、`style.css`、`app.js`：新版项目介绍，深浅模式与十种背景配色。
- `assets/workspace-*.png`：从新版网页与虚构数据生成的截图，没有真实课程、服务器或用户配置。
- `demo/demo-data.js`：浏览器内示例接口适配器，接管演示里的 `/api/` 请求。状态只在页面内存中；刷新恢复示例，不连接真实后端。
- `scripts/build_demo.py`：把 `frontend/dist` 的同版页面、资源和字体打包到演示目录，生成文件不提交 Git。

```bash
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend build
python scripts/build_demo.py
python -m http.server 5081 --bind 127.0.0.1 --directory website
```

打开 `http://127.0.0.1:5081/` 或 `/demo/`。介绍页的颜色选择只改变介绍页背景；“用此配色体验”会将所选主题带入完整演示。截图展示彩色主题的深 / 浅版本。

`.github/workflows/pages.yml` 构建、打包并发布到既有 GitHub Pages。演示适配器只用于此公开静态站点，不能复制到个人生产面板。生产面板继续使用真实 Flask 登录与鉴权。
