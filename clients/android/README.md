# 我的工作台 Android 2.0

Kotlin / Jetpack Compose 原生客户端，连接同一套 Flask API。公开包默认服务器为 `https://panel.example.com`，需要填写自己部署的 HTTPS 地址；没有内置账号、课表或节点凭证。

## 功能

- 十套深浅主题，与新版网页使用相同颜色命名；工业废土有独立的小圆角、石墨和锈橙。
- QmDeve AndroidLiquidGlassView 1.1.0 真实背景采样、玻璃高光，标准 / 增强 / 省电三档。完整折射需 Android 13+；Android 8—12 使用可读的半透明降级。
- 秒级中国时间、可修改地点的天气、今日 / 下一门课、每日 / 周课表 / 月历及课程详情。
- 云服务器、NAS、电脑独立监控与 24h 首页趋势；详情支持 1h / 24h / 7d / 30d、存储、网络、进程。网站与证书仅显示在云服务器下。
- 矢量入口、分类搜索、收藏、链接分享、整理编辑；GitHub 仓库 / PR / 版本；按日和分类浏览资讯。
- 四项悬浮导航：总览、课表、入口、更多。支持滑动选择和弹簧指示器；手机 / 平板按宽度适配，内容自然滚动。

主题以 320ms 非线性颜色过渡切换，保持当前页面，不修改桌面启动组件。系统减少动画设置优先。App 内 Logo 随主题变化；桌面入口图标保持稳定。

## 数据和维护

业务配置、历史、课表、入口、资讯与天气地点保存在服务器。应用没有本地业务数据库；主题与光影偏好保存在设备。

登录凭据和会话以 Android Keystore AES-GCM 加密保存在不备份目录；重新启动先恢复会话，过期后使用已保存凭据登录。退出登录会清除它们。仅申请网络访问，无定位、通讯录或存储读取权限。

设置在「更多 → 设置」。地点通过后端检索中国城市；客户端不请求 GPS，不携带天气密钥。局域网入口要求手机可访问相应局域网 / VPN。数据源和维护节奏由服务器控制，无需每次改配置都重打包。

服务端旧 `android_appearance` 字段保留给 1.0.1 兼容；2.0 的十套外观独立保存在设备，不向这个五枚举字段写入新主题。

## 构建与签名

JDK 21、Android SDK 37、Build Tools 36.0.0，最低 API 26，目标 API 36。Gradle 9.6.0、AGP 9.4.0、Compose BOM 2026.09.00 固定在项目文件。

```bash
sdkmanager 'platforms;android-37.0' 'build-tools;36.0.0'
# 设置 ANDROID_HOME 后，在此目录执行
bash gradlew :app:assembleDebug :app:lintDebug
```

Windows 使用 `gradlew.bat`。公开源代码没有 `local.properties`，请自行配置 SDK 路径。正式包通过 `WORKBENCH_KEYSTORE`、`WORKBENCH_KEY_PASSWORD` 环境变量注入私钥，别名 `workbench`，执行 `:app:assembleRelease :app:lintRelease`。不提供密钥时 Release 不签名。自己的后续升级必须保留包名和签名，并递增 versionCode。

项目包标识保留 `top.xuzimo.workbench` 以维持版本兼容；它是公开软件标识，不是私人服务器地址。仓库不会提供维护者的发布私钥。

## 测试

本次新 UI 使用 `WorkspaceV2Test`。旧 1.0.1 测试移至 `tools/legacy-tests` 仅作参考，不参加新版本测试编译。

```bash
# 从仓库根目录，使用单独、虚构的三节点数据目录
python clients/android/tools/fleet_fixture.py --backend backend --data android-fixture-data
# 安卓模拟器通过 10.0.2.2:5094 访问此本机测试服务
cd clients/android
bash gradlew :app:connectedDebugAndroidTest
```

测试服务器只能用于开发，不要对生产运行目录执行。发布版不接受明文 HTTP 面板地址；仅 Debug 允许指定本机地址。

本次公开 APK 已在本地从脱敏源码构建并完成发布静态检查。此前同源私人版完成 API 36 模拟器功能测试、六组尺寸 / 大字号检查和旧版覆盖安装；这不等于公开 APK 已在所有系统或实体手机实测。云端编译结果以 Actions 为准。

## 第三方

QmDeve LiquidGlass 的 MIT 许可和来源保留在 `liquidglass/`、`third-party/`。内置 Workbench Sans SC 字体源自 Noto Sans SC，遵循 SIL OFL 1.1，许可在 `app/src/main/assets/OFL-NotoSansSC.txt`。第三方库和字体不归为本项目原创。
