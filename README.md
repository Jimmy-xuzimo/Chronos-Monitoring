# CHRONOS · 我的工作台

一个把课程、云服务器、NAS、电脑、常用入口和项目动态放在一起的自托管个人工作空间。

[项目介绍](https://jimmy-xuzimo.github.io/Chronos-Monitoring/) · [交互演示](https://jimmy-xuzimo.github.io/Chronos-Monitoring/demo/) · [下载安装包](https://github.com/Jimmy-xuzimo/Chronos-Monitoring/releases/tag/v4.0.0) · [部署指南](docs/deployment.md) · [安全与脱敏](docs/security.md)

![CHRONOS 新版工作台，全部为虚构演示数据](website/assets/workspace-light.png)

**v4.0.0：新版网页、三类设备和 Android 2.0。** 完整重建信息布局和视觉系统，沿用 React / TypeScript / Vite、Flask、SQLite 与独立后台采集器。公开源码从空配置开始；演示站不连接真实服务器，截图、课程、读数与资讯全部虚构。

> A self-hosted personal workspace for ICS calendars, cloud/NAS/desktop metrics, service certificates, GitHub activity, daily news, and bookmarks. Configure your own data after signing in.

## Chronos 系列

课程、设备、网站证书、入口与动态，在自己的服务器统一维护。 三个项目可以分别使用，也可按需连接。

| 项目 | 作用 | 链接 |
| --- | --- | --- |
| **Chronos Monitoring** | 工作台 | [产品网页](https://jimmy-xuzimo.github.io/Chronos-Monitoring/) · [源码](https://github.com/Jimmy-xuzimo/Chronos-Monitoring) · [文档](https://github.com/Jimmy-xuzimo/Chronos-Monitoring/blob/main/docs/deployment.md) |
| **Chronos Widgets** | 桌面组件 | [产品网页](https://jimmy-xuzimo.github.io/Chronos-Widgets/) · [源码](https://github.com/Jimmy-xuzimo/Chronos-Widgets) · [文档](https://github.com/Jimmy-xuzimo/Chronos-Widgets/blob/main/docs/GETTING_STARTED.md) |
| **Chronos Agents** | 设备采集 | [产品网页](https://jimmy-xuzimo.github.io/Chronos-Agents/) · [源码](https://github.com/Jimmy-xuzimo/Chronos-Agents) · [文档](https://github.com/Jimmy-xuzimo/Chronos-Agents/blob/main/docs/DEPLOYMENT.md) |

设备 → Agents Hub → Monitoring 后端适配 → Widgets。Agents 可独立运行；Widgets 使用工作台账号，不能直接用 Hub 密码或配对码登录。详情见 [三项目接入与迁移](docs/CHRONOS_ECOSYSTEM.md)。


## 这次更新

- **统一的新界面**：十套深浅主题、马卡龙渐变、悬浮玻璃模块、清晰文字与非线性动效；工业废土使用独立的锈橙、石墨和小圆角。
- **更有效率的首页**：当前或下一门课、三台设备、紧凑入口、证书和动态分出主次。桌面首页十二个入口规整展示；普通页面自然滚动。
- **日、周、月课表**：默认周视图，支持跨周、跨月、月历选日和课程详情；日历同步失败保留旧内容。
- **云服务器 / NAS / 电脑**：独立设备身份、采样与历史。网站探测与证书统一放在云服务器下。
- **Android 2.0**：原生 Kotlin / Compose、QmDeve 液态玻璃、十套主题、矢量入口、三设备、四栏滑动导航与加密登录恢复。
- **可实际操作的 Pages 演示**：由同一份前端构建，接口由页面内的虚构数据适配器接管；变更只保留在该页面内存中。

## 功能与边界

| 模块 | 当前实现 |
| --- | --- |
| 日常总览 | 中国时区秒级时钟、天气、当前 / 下一门课、设备简报、常用入口、网站证书、项目和资讯摘要 |
| 课表 | ICS 只读订阅；每日、周课表、月历；教师、教室、节次、备注；解析重复事件、单次修改、取消和时区 |
| 设备 | 云服务器、Windows / Linux / NAS 节点；CPU、内存、Swap、磁盘、读写、网络、连接、进程、运行时间 |
| 历史 | 最近 1h / 24h / 7d / 30d 的服务端历史；首页使用 24h 简报，关闭浏览器后仍继续采集 |
| 网站与证书 | HTTP 状态、延迟、预期状态码、证书剩余天数与故障历史；来自本服务器探测，每 600 秒一次 |
| GitHub | 公开仓库、参与的公开 PR、合并状态、可读取的检查 / 审阅和最近版本；搜索与置顶 |
| AI 资讯 | 自有 JSON 资讯站，按日期和分类浏览；每天 07:30 读取，可手动请求同步；不是自动生成新闻的模型服务 |
| 入口 | 原创 SVG 图案、分类、搜索、收藏、改名、拖动与按钮排序；局域网入口只跳转，不由后端抓取 |
| 设置与提醒 | 服务端维护数据源、天气地点、入口、学期、账户和保留期限；站内提醒，每周清理到期记录 |

个人单用户使用；没有多用户权限、日历写回、外部通知、多地区监测、NAS SMART 分析或服务器控制命令。详情是否可读取取决于采集权限和数据源；未知与失败会明确区分，不填入虚构成功状态。

### 外观和动效

彩色、薄荷绿、天空蓝、薰衣紫、蜜桃橙、玫瑰粉、冰川青、奶油黄、可可棕、工业废土，共二十种深浅外观。配色入口只显示颜色名称和色块。

玻璃高光集中用于悬浮导航、菜单和卡片边缘；深色文字对比与稳定内容层优先。页面、菜单和控件采用减速过渡，导航指示器平滑移动；主题以 320ms 颜色过渡切换，不再用整屏扩散遮挡内容。尊重系统“减少动态效果”。中文字体自托管，含系统回退。

按实际内容宽度适配手机、平板和桌面，不锁定主体高度。手机使用四项悬浮导航：总览、课表、入口、更多。设置与动态最多深入一层，不再发布旧版 HTML 页面或中间预览入口。

## 客户端

| 客户端 | 版本 | 说明 |
| --- | --- | --- |
| [Android](clients/android/README.md) | 2.0.0 | Android 8+；完整折射需 Android 13+；登录凭据由 Keystore 加密；业务数据保存在服务器 |
| [Chronos Agents](https://github.com/Jimmy-xuzimo/Chronos-Agents) | 独立项目 | 新的多端统一采集与 Hub；Windows / macOS 原生窗口、Linux / NAS 网页管理、Android App；通过后端只读适配接入，见 [迁移说明](docs/CHRONOS_ECOSYSTEM.md) |
| [旧 Windows 采集器](clients/windows-agent/README.md) | [1.2.0](https://github.com/Jimmy-xuzimo/Chronos-Monitoring/releases/tag/windows-agent-v1.2.0) | 保留旧接口兼容；紧凑原生窗口、托盘、暂停、电池控制与 DPAPI 凭据保护 |
| [旧 NAS / Linux 采样](clients/nas-agent/README.md) | 随 v4 提供 | 保留旧接口兼容；Python 只读采样、主动上报，不控制 NAS |

[完整客户端 v4.0.0](https://github.com/Jimmy-xuzimo/Chronos-Monitoring/releases/tag/v4.0.0) · [Windows 采集器 1.2.0](https://github.com/Jimmy-xuzimo/Chronos-Monitoring/releases/tag/windows-agent-v1.2.0)。公开安装包从脱敏源码重新构建，默认地址为 `https://panel.example.com`，首次使用请更换为自己的服务端。没有内置作者账号、日历、设备 Token 或真实监控数据。

Android 的主题与光影偏好保存在设备；订阅、入口、服务、天气地点、保留期限等业务配置保存在服务器。Windows 采集器 1.2.0 独立更新：固定彩色、无滚动和主题切换；复用 HTTP 连接，暂停时停止采样，进程明细每分钟更新。原加密配置兼容。界面、数据边界和实测范围见 [采集器说明](clients/windows-agent/README.md)。

## 快速开始

需要 Python 3.12+、Node.js 22.12+、pnpm 11。生产环境推荐 Linux + Nginx；前端可在开发机或 CI 构建，服务器不需要常驻 Node.js。

```bash
git clone https://github.com/Jimmy-xuzimo/Chronos-Monitoring.git
cd Chronos-Monitoring
python -m venv .venv
# Linux/macOS
.venv/bin/python -m pip install -r backend/requirements.lock
pnpm --dir frontend install --frozen-lockfile
pnpm --dir frontend build
```

Windows 使用 `.venv\Scripts\python.exe` 代替 `.venv/bin/python`。初始化账号为 `admin`，**没有默认密码**，首次启动必须自行设置：

```powershell
# Windows PowerShell 7，终端一
$env:PANEL_INITIAL_PASSWORD = Read-Host '设置首次登录密码' -MaskInput
$env:PANEL_COOKIE_SECURE = '0' # 仅限本机 HTTP；生产使用 HTTPS 和 1
.venv\Scripts\python.exe backend\app.py
# 终端二，同一运行目录
.venv\Scripts\python.exe backend\collector.py
```

```bash
# Linux/macOS：隐式输入，不把密码写入命令历史
read -rs -p 'Initial password: ' PANEL_INITIAL_PASSWORD; echo
export PANEL_INITIAL_PASSWORD
export PANEL_COOKIE_SECURE=0  # 仅本机 HTTP
.venv/bin/python backend/app.py
# 第二个终端
.venv/bin/python backend/collector.py
```

打开 `http://127.0.0.1:5000`。API 与采集器必须使用相同的 `PANEL_DATA`，默认 `backend/data/`；生产建议设为独立的受限运行目录。启动后在设置中添加自己的订阅、入口、网站和资讯源。GitHub 留空时禁用同步；天气默认南京，可更改。

生产部署、Nginx、后台服务、迁移、恢复账户和回退见 [部署指南](docs/deployment.md)。资讯 JSON 格式见 [数据源文档](docs/data-sources.md)。

## 采集、存储与维护

```mermaid
flowchart LR
    Web[网页] --> API[Flask API]
    Android[Android] --> API
    API --> DB[(SQLite / 配置)]
    Collector[独立采集器] --> DB
    Collector --> Sources[ICS / 网站 / GitHub / 资讯 / 天气]
    Windows[Windows Agent] --> API
    NAS[NAS Agent] --> API
```

| 内容 | 默认节奏 / 保留 |
| --- | --- |
| 资源采样 | 每 10 秒；原始 24h，分钟汇总 30 天 |
| 网站探测 | 每 600 秒；证书每日检查 |
| ICS / GitHub | 每 15 分钟 |
| 天气 | 每 10 分钟缓存，来源异常保留旧结果 |
| 资讯 | 中国时间每日 07:30，失败后重试 |
| 清理 | 中国时间每周一 04:00；按配置清理过期数据，最多延后一周 |

故障 / 资讯记录默认 90 天；未恢复提醒与账户凭据不会被历史清理删除。SQLite 与配置备份仍需由部署者安排，应用不提供数据库磁盘加密。

## 验证与贡献

```bash
python -m pip install -r backend/requirements.lock pytest
python -m pytest backend/tests -q
pnpm --dir frontend build
python scripts/check_public.py
python scripts/build_demo.py  # 可选：打包 Pages 虚构演示
```

CI 分别验证公开源码 / 前端 / 后端、Android / Windows 编译与 Pages 部署。具体结果请看对应提交的 [Actions](https://github.com/Jimmy-xuzimo/Chronos-Monitoring/actions)，本地通过不代表云端已完成。详见 [验证记录](docs/VALIDATION.md) 和 [v4 更新说明](docs/CHANGELOG.md)。

提交前排除运行配置、数据库、Token、真实课表、私人地址、密钥、日志和真实设备截图。公开检查器只检测部分明显问题，不能代替人工审查。Android 构建、签名与设备验证边界见其独立 README。

## 使用许可

延续原仓库说明：本项目可用于个人服务器部署与二次修改，尚未附标准开源许可证；公开可见不等于 MIT / Apache 授权。其他使用与再分发需求请先联系维护者。

QmDeve AndroidLiquidGlassView 为第三方 MIT 代码，原许可保留在客户端。Workbench Sans SC 是 Noto Sans SC 的子集衍生字体，遵循 SIL OFL 1.1，许可证与来源随字体发布。SVG 入口图案为本项目绘制，第三方代码与字体不归为本项目原创。
