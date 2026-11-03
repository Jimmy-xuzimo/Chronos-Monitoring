# v4 验证记录

更新日期：2026-11-03。此文档记录验证范围，不把本地构建当作线上 / 实机验收。

## 本地完成

| 检查 | 结果与范围 |
| --- | --- |
| 公开后端 | 29 项 pytest 通过，使用临时数据库与虚构订阅 / 节点 |
| 公开前端 | 锁文件安装、TypeScript 检查、Vite 生产构建通过；只生成主入口 |
| Pages / 演示 | Chrome 与 WebKit，320 / 390 / 768 / 1024 / 1366 / 1920px 共十二组通过；介绍页、深浅切换、六个页面、月历和空数据源保存 |
| 演示网络边界 | 演示数据适配器在页面内处理 `/api/`，检查期间未向真实数据源发送请求 |
| Android 公开包 | 从脱敏源代码本地构建签名 Release，发布静态检查和 APK 签名验证通过；默认示例域名 |
| 同源 Android 私人版 | 此前 API 36 模拟器四项专项测试通过；手机、小屏、手机横屏、平板竖屏 / 横屏、200% 字号六组通过；旧版覆盖安装与冷启动通过 |
| Windows 1.0.0 | 本次沿用已发布安装器，源码未变；重新进行私人值检查与 SHA256 核对，不声称本次重新安装实测 |
| 脱敏 | 源码、APK ZIP 内文件与 Windows 安装器检查真实域名 / IP / 姓名、已知私人凭据、Token 模式和私钥；再运行公开文件检查器 |

本次公开 APK 没有在实体手机验证；同源私人版的模拟器结果不等于公开包跨系统实测。WebKit 自动化不代替 iPhone Safari 真机。NAS Compose 示例依赖部署环境权限，本次没有对其他 NAS 型号做安装验证。

## CI 与发布

云端状态以当前提交的 Actions 为准：

- `Verify public workspace`：后端测试、前端构建、公开文件检查。
- `Build native clients`：Android Debug 编译 / 静态检查、Windows 编译；开发产物不是签名 Release。
- `Deploy project website`：同一前端构建虚构演示，发布 GitHub Pages。

文档不预先宣称尚未完成的工作流成功。签名安装包来自本地脱敏构建，校验文件在 v4.0.0 Release 的 `SHA256SUMS.txt`。

## 重现

```bash
python -m pip install -r backend/requirements.lock pytest
python -m pytest backend/tests -q
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend build
python scripts/check_public.py
python scripts/build_demo.py
python -m http.server 5081 --bind 127.0.0.1 --directory website
```

不要把生产配置、真实截图、数据库、密钥或日志作为复现附件上传。
