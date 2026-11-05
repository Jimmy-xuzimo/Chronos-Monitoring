# Chronos Agent · Windows 采集器 1.2.0

> 旧接口兼容客户端。跨平台统一采集请参阅独立 [Chronos Agents](https://github.com/Jimmy-xuzimo/Chronos-Agents)（[产品网页](https://jimmy-xuzimo.github.io/Chronos-Agents/)）。新旧协议不同，迁移前请阅读 [三项目接入与迁移](../../docs/CHRONOS_ECOSYSTEM.md)，确认后再停止旧采集器。

轻量的 Windows 原生托盘程序，将电脑指标主动上传到自己的 Chronos 工作台。C# / Windows Forms、.NET Framework 4.8，不依赖 Python、Electron、WebView 或额外常驻服务。

![固定彩色界面，全部为虚构演示数据](images/agent-compact.png)

## 界面与操作

- 独立的「芯片 + 上行箭头」图标，与 Chronos Widgets 桌面组件区分。
- 固定浅色马卡龙渐变，紧凑窗口一次显示必要内容；无主题切换、滚动条、曲线或装饰动画。
- CPU、内存、网络状态；服务器、节点本地标注、Token；立即上传、暂停 / 恢复、保存并应用、打开工作台。
- 采样间隔 10–300 秒，HTTP 超时 5–60 秒；登录自启动、电池供电暂停、进程上传与网卡地址上传开关。
- 关闭窗口继续托盘运行，双击托盘或再次启动程序打开窗口。托盘菜单可完全退出。

## 轻量运行机制

- 使用按到期时间调度的计时器；后台无每秒界面刷新、倒计时或主题注册表轮询。
- 单实例显示 / 退出指令采用事件等待，避免每秒探测命名事件。
- 隐藏后不更新指标控件；暂停或电池暂停时停止采样和上传，已经发出的请求可以结束。
- HTTP 客户端与连接复用；每次上传独立鉴权和超时，不跟随重定向、不跳过证书检查。
- 基础 CPU / 每核、内存、磁盘、读写、网络、连接与运行时间按设定间隔采样；进程明细最多每 60 秒更新一次，关闭后不枚举进程。
- WMI 查询、结果集与对象及时释放；只保留最近一次采样和少量运行状态，不保存本地历史。
- 请求串行，失败有限退避；连续手动请求至少间隔 6 秒。程序不会为减小工作集数字强制清空系统内存缓存。

资源占用取决于硬件、网络、进程数量与运行状态，不承诺所有电脑的绝对最小值或固定内存用量。本次实测与边界见 [VALIDATION.md](VALIDATION.md)。

## 安装与接入

[下载 Windows 采集器 1.2.0 安装包](https://github.com/Jimmy-xuzimo/Chronos-Monitoring/releases/tag/windows-agent-v1.2.0)，同页提供 SHA256。

1. 运行安装包，当前用户安装，无需管理员权限。旧版本升级保留加密连接配置和原自启动选择。
2. 在工作台的「设置 → 采集节点」新增节点，取得仅显示一次的 Token。
3. 打开采集器，将默认 `https://panel.example.com` 改为自己的 HTTPS 根地址，填写设备 ID 与 Token，点击「保存并应用」。设备 ID 是本地标注，服务端按 Token 识别节点；修改它不会创建或重命名服务器节点。
4. 确认上传成功后，停用旧脚本、任务或其他重复上报进程。采集器不会擅自删除旧任务。

安装目录：`%USERPROFILE%\Applications\ZimoWorkbenchAgent`。
配置目录：`%USERPROFILE%\.zimo-workbench-agent`。
Token 与连接信息使用 Windows DPAPI 当前用户加密。没有作者的私人配置、账号或生产设备数据。

安装时先请求当前安装位置的旧实例退出并等待，未退出则停止覆盖；保留上一个二进制作为 `.previous` 回退副本。卸载会清除本机连接凭据，服务器历史保留。不要对真实配置目录运行卸载测试。

## 数据边界

仅向 `/api/agent/report` 主动上报，不开放入站端口，不接受远程控制。关闭进程上传时列表为空；关闭网卡地址上传时地址列表为空。主机名、系统信息和基础速率仍会上传，隐私开关不是全设备匿名化。

进程明细在两次分钟采样间复用上次结果；基础资源不受该缓存影响。旧配置中的主题字段仅为读取兼容保留，1.2.0 不再使用它们改变外观。

## 构建与演示

```powershell
cd clients/windows-agent
./build.ps1
./test.ps1
./WorkbenchAgent.exe --demo --preview images
```

输出 `WorkbenchAgent.exe` 和单文件安装器 `WorkbenchAgentSetup.exe`。构建不读取生产配置，不自动安装或上报。安装包尚无商业代码签名。

演示模式不读取生产配置、不注册自启动、不使用真实指标或网络，只渲染虚构示例；公开 PNG 是实际 WinForms 渲染，离屏窗口边框可能与桌面合成效果不同。
