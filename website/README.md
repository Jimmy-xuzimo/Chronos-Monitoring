# 产品介绍与公开演示

`index.html`、`suite.css`、`style.css`、`suite.js` 使用 Chronos 系列共同样式。介绍页支持跟随系统、浅色、深色、战术外观与中英文；设置存储在浏览器。截图和演示均使用虚构数据。

```bash
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend build
python scripts/build_demo.py
python scripts/check_site.py
python -m http.server 5081 --bind 127.0.0.1 --directory website
```

打开 `http://127.0.0.1:5081/` 或 `/demo/`。演示的 `demo-data.js` 接管页面的本地 API 请求，修改只存于内存。Pages 自动重新构建演示，不提交生成产物。

[验证记录](../docs/website-validation.md) · [系列维护](../docs/CHRONOS_WEBSITES.md)
