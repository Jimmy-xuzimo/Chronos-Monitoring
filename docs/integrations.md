# 可选集成

## Agents Hub

在 Hub 的「连接」页创建限定设备范围的只读凭据。在工作台的 `PANEL_DATA` 中创建 `hub-connection.json`，访问权限仅授予服务账号。

```json
{
  "origin": "https://hub.example.com",
  "reader_token": "<在 Hub 创建的只读凭据>",
  "bindings": {
    "example-desktop": "example-hub-device-id"
  }
}
```

`origin` 使用可由 Monitoring 服务器访问的 HTTPS 根地址。`bindings` 左侧是工作台节点 ID，右侧是 Hub 设备 ID。左侧沿用既有 ID 可延续 Widgets 绑定，新增 ID 也会加入节点列表。若使用私有 CA，可设置 `ca_file` 指向 PEM 文件。写入配置后重启工作台 Web 进程，检查节点和历史；需要回退时移出该配置并重启。旧数据文件会保留。

## RustDesk 遥测

默认关闭。适配器针对 Linux Docker 上使用兼容 SQLite 结构的 RustDesk 部署。配置工作台的采集进程环境变量：

| 变量 | 用途 |
| --- | --- |
| `PANEL_RUSTDESK_CONTAINER` | 启用采集，指定本机容器名称 |
| `PANEL_RUSTDESK_DIR` | 已部署的本机数据目录，默认 `/opt/rustdesk` |
| `PANEL_RUSTDESK_ID_SERVER`、`PANEL_RUSTDESK_RELAY_SERVER`、`PANEL_RUSTDESK_API_SERVER` | 可选的连接信息 |
| `PANEL_RUSTDESK_ADMIN_URL`、`PANEL_RUSTDESK_WEBCLIENT_URL` | 可选的工作台快捷链接，使用 HTTPS |

启用后重启采集进程。仅向采集进程提供所需的本机读取能力，Docker 访问具有宿主机权限影响，默认部署无需授予此能力。功能缺失或权限不足会体现在遥测状态中。遥测页面受工作台登录保护。会话数据可能包含设备名称、审计记录或部分遮蔽的地址，仅向受信任账户开放。

## 资讯与天气

资讯索引使用 `data/index.json`，每期使用日期命名的 JSON。历史归档缺失会在下次同步重试；最新一期不可用时继续展示上次结果。天气优先使用气象站，失败时尝试严格匹配所选地点的 Open-Meteo 模型数据，并标明模型来源。双源不可用时保留该地点上一次结果。
