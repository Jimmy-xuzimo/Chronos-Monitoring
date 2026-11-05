# NAS / Linux 采样

> 旧接口兼容客户端。跨平台统一采集请参阅独立 [Chronos Agents](https://github.com/Jimmy-xuzimo/Chronos-Agents)（[产品网页](https://jimmy-xuzimo.github.io/Chronos-Agents/)）。新旧协议不同，迁移前请阅读 [三项目接入与迁移](../../docs/CHRONOS_ECOSYSTEM.md)，确认后再停止旧采集器。

`backend/nas_agent.py` 用 Python 标准库读取宿主机指标，每 10 秒通过 HTTPS 主动上报。此目录提供可选 Docker Compose 示例。NAS 是独立设备，不会被显示成云服务器；网站探测仍由云服务器负责。

## 注册

在已部署工作台的可信电脑或 NAS 上，从仓库根目录运行：

```bash
python scripts/register_node.py --kind nas --format env --output clients/nas-agent/.env
```

交互输入自己的 HTTPS 面板域名、用户名、密码和设备名称。脚本使用 Cookie / CSRF 注册节点，将独立 Token 写入新文件，不打印密码或 Token；已有文件不会覆盖。类 Unix 文件权限为 0600，Windows 用户还需自行设置目录 ACL。

`.env` 是私人运行配置，已经被 Git 忽略。服务器仅保存节点 Token 的哈希；可在设置中撤销该节点。注册账号密码不写入此文件。

## 运行

编辑 `.env` 中 `NAS_VOLUME` 为需要查看的存储卷。确认宿主机存在 `/proc`、`/etc/hostname` 和该卷，再运行：

```bash
cd clients/nas-agent
docker compose up -d
docker compose logs --tail 20
```

示例将所选宿主卷映射到 `/host/vol1`，界面中的挂载名为 `/vol1`。多卷可手动增加只读映射，并调整 `PANEL_NAS_VOLUMES` 为以逗号分隔的目标挂载名。

所有宿主挂载均为只读；没有 Docker Socket、远程命令或 NAS 管理权限接口。不过，只读挂载仍允许程序读取其中可访问的内容，请仅映射自己允许采集器访问的卷。不同 NAS 的权限、容器设置和磁盘层可能使部分进程、连接数或磁盘 I/O 无法读取；先检查权限和日志，不要直接开启特权容器。

CPU、内存、Swap、负载、网卡计数、指定卷容量、部分进程和连接数来自 Linux `/proc`。未实现 SMART、硬盘温度、阵列健康、文件管理或 NAS 控制。发行仓库没有包含任何真实 NAS 地址或配置。

## 更新与撤销

先备份 `.env`，更新源码，再执行 `docker compose up -d --force-recreate`。停止上报用 `docker compose down`；需要彻底撤销访问时，在面板设置中删除对应节点。不要把环境文件放进问题反馈或截图。
