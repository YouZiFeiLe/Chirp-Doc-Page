---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Chirp V6 服务端 CLI 命令全集、直接运行二进制指南、进程与 Compose 环境变量对照表以及宿主机持久化目录与权限规范。
---

# 命令、配置与数据目录

Chirp V6 服务端镜像基于 `scratch` 构建（[`deploy/Dockerfile`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)），**镜像内不含 shell**，入口点为 `/usr/local/bin/chirp`，运行身份 `65532:65532`，默认时区 `TZ=Asia/Hong_Kong`。

- 使用 `docker run ... <镜像> <子命令>` 时直接写子命令（如 `version`、`init`）。
- 使用 `docker compose exec app chirp <子命令>` 时需显式写出可执行程序名 `chirp`。

## `chirp` CLI 命令速查

| 命令 | 作用 | 使用前提与说明 |
| --- | --- | --- |
| `chirp help` / `-h` / `--help` | 输出顶层帮助 | 不打开数据库 |
| `chirp version` | 输出服务名、构建版本、协议版本（`6`）、应用协议（`chirp-room-security-v1`）、SQLite 版本与目标 schema（`102`）的 JSON | 输出程序内置目标版本，不读取现场库 |
| `chirp healthcheck` | 最多等待 2 秒，向 `http://127.0.0.1:18115/healthz` 发起 `GET`，成功时安静退出 | 需在服务所在网络命名空间执行；修改监听地址不会改变此命令的目标地址 |
| `chirp init --origin URL --root FILE` | 初始化站点身份、SQLite `schema 102`、第一代在线密钥、`livekit.keys` 与加密根备份 | **仅限全新站点**；未传 `--root` 时默认写入当前工作目录的 `server-root.chirproot` |
| `chirp init-demo --origin URL --out DIR` | 在空数据目录初始化**独立体验/送审站点**，生成 `Robin` / `Wren` / `Finch` 演示包与根签 `demo-recovery` 清单 | **仅限独立空白体验主机**；详见[独立体验与送审站点](/hosting/app-review) |
| `chirp serve [--demo]` | 加载站点与当前代在线密钥，获取数据目录独占文件锁并启动网关 | 无参数运行 `chirp` 默认执行 `serve`；`--demo` 仅配合 `init-demo` 站点使用，严禁用于生产站点 |
| `chirp invite` | 输出 `chirp://connect?...` 连接码与终端二维码 | 读取已初始化站点，可在服务运行期间重复调用 |
| `chirp admin bootstrap --request ID` | 交互核对申请设备的 96 位证书 SHA-384 指纹，批准首位管理员 | **全站仅成功一次**，仅接受待审的新注册申请 |
| `chirp rotate-online-key --root FILE` | 解锁离线根备份，签发 `generation + 1` 在线证书与密钥并清空旧登录 | 执行前必须停掉 `app` 并核对历史连续性；未传 `--root` 默认读取当前目录 `server-root.chirproot` |

::: tip 离线根口令输入规则
`init` 与 `rotate-online-key` 均按 **UTF-8 字节长度**校验离线根口令，允许范围 **`16～1024` 字节**：
- 交互终端（Docker 须带 `-it`）下不回显；`init` 要求确认输入两次，`rotate-online-key` 仅输入一次。
- 自动化脚本（Docker 仅用 `-i`）从受控标准输入读取一行直至换行或 EOF，依次剥离尾部 `LF` / `CR`，不要求二次确认。**严禁将口令写入命令行参数、环境变量、仓库或日志**。
:::

## 环境变量对照表

**Go 二进制只读取自身进程环境**；Docker Compose 负责解析 `.env`（及可选 `.image.env`）并把指定键注入容器。注意仓库示例将 `CHIRP_DATABASE_PATH`（和 `deploy/compose.yaml` 的 `CHIRP_LISTEN_ADDR`）写死在 `compose.yaml` 中，仅修改 `.env` 同名键不会覆盖已硬编码的项。

### Go 服务端进程变量

| 变量名 | 直接运行默认值 | Compose 中的值与约束 |
| --- | --- | --- |
| `CHIRP_DATABASE_PATH` | `data/chirp.db`（相对当前工作目录） | `/data/chirp.db`。仅接受本地文件路径，**明确拒绝 `file:` URI 与 `:memory:`** |
| `CHIRP_LISTEN_ADDR` | `127.0.0.1:18115` | 容器内为 `0.0.0.0:18115` |
| `CHIRP_PUBLIC_ORIGIN` | 空（`init` 需传 `--origin`） | 根目录 Compose 默认 `https://${CHIRP_DOMAIN:-}`；显式 `--origin` 优先。初始化后服务与轮换始终以库内记录为准 |
| `CHIRP_LOG_LEVEL` | `info` | 可选 `debug`、`info`、`warn`、`error`；无效值将阻止启动 |
| `CHIRP_ROOM_WAIT_IDLE` | `5m` | 候场等待成员回报通信资格（`eligible`）的无进展超时（Go 时长格式，最短 `2s`） |
| `CHIRP_ROOM_WAIT_BUILD` | `3m` | 满足准入条件后排队等待建组的无进展超时（Go 时长格式，最短 `2s`） |

::: tip 环境变量生效方式
修改 `.env` 后，对已有容器执行 `docker compose restart` **不会**注入新环境变量，必须按 [升级流程](/hosting/maintenance) 重新创建容器。
:::

### Compose 编排专用变量

| 变量名 | 默认值 | 适用编排与用途 |
| --- | --- | --- |
| `CHIRP_IMAGE` | 根：`docker.io/youzifeile/chirp-server:latest`<br/>源码：`chirp-server:0.14.0` | `app` 镜像引用或固定摘要 |
| `CHIRP_LIVEKIT_IMAGE` | `livekit/livekit-server:v1.13.11` | `deploy/compose.yaml` 中的 LiveKit 镜像引用 |
| `CHIRP_HTTP_PUBLISH_IP` | `127.0.0.1` | 宿主机发布 `18115/TCP` 的绑定接口；同机 Nginx 应保留 `127.0.0.1` |
| `CHIRP_RTC_NODE_IP` | 空 | 根目录 `compose.yaml` 内联 `LIVEKIT_CONFIG` 的公网 IPv4（`rtc.node_ip`） |
| `COMPOSE_PROFILES` | 空 | 根目录 `compose.yaml` 设为 `https` 时启用内置 SWAG / Nginx |
| `CHIRP_DOMAIN` | 空 | 根目录 `compose.yaml` 内置 SWAG 域名，同时参与拼装 `CHIRP_PUBLIC_ORIGIN` |
| `CHIRP_ACME_EMAIL` | 空 | 内置 SWAG Let's Encrypt 通知邮箱 |
| `CHIRP_ACME_METHOD` | `http` | 内置 SWAG 验证方式：`http`（HTTP-01）或 `dns`（DNS-01） |
| `CHIRP_DNS_PLUGIN` | `cloudflare` | DNS-01 模式下的 SWAG DNS 插件名 |
| `CHIRP_NGINX_HTTP_BIND` | `0.0.0.0:80` | 宿主机映射到 SWAG 80 端口的地址；DNS-01 下建议设为 `127.0.0.1:8080` |

## 宿主机目录结构与权限规范

所有持久化目录与数据文件**均不得为符号链接**，默认运行 UID/GID 为 `65532:65532`：

| 宿主机路径 | 容器挂载路径 | 权限与保留策略 |
| --- | --- | --- |
| `data/` | `app:/data` | 目录 `0700`，`chirp.db` 为 `0600`；同目录伴生 `-wal` / `-shm`，备份时须保持整套一致 |
| `data/keys/` | `app:/data/keys:ro` | 每代子目录（如 `1/`）含 `root.der`、`online.der`、`delegation.cose`、`manifest.cose`；**仅当前活跃代次应包含 `online.key`（`0600`）** |
| `data/keys/livekit.keys` | `livekit:/etc/livekit.keys:ro` | 初始化时生成（`0600`），`app` 与 `livekit` 只读加载同一份凭据 |
| `livekit.yaml` | `livekit:/etc/livekit.yaml:ro` | 仅 `deploy/compose.yaml` 使用，权限 `0400`，属主 `65532:65532` |
| `attachments` 卷 / `/data/attachments` | `app:/data/attachments` | 仅存放临时密文附件块，应用会主动清扫整个目录——**禁止混放数据库、备份或其他文件** |
| `log/` | `app:/app/log` | 目录 `0700`，按香港时区日期滚动写入 `chirp-YYYY-MM-DD.log`（JSONL，保留当天及前 6 天共 7 天） |
| `secrets/swag/` | `nginx:/config` | 仅启用根目录 `COMPOSE_PROFILES=https` 时使用，保存 SWAG 证书与 `dns-conf/` 凭据 |
| `root-backup/` | 不挂载至任何常驻容器 | 自动初始化首次交接专用（属主 `0:0`，目录 `0700`，文件 `0600`）；**下载并离线分开保管后立即删除** |

::: tip 将附件目录切换至 `tmpfs` 内存盘
在 `deploy/compose.yaml` 中可取消 `attachments` 命名卷，启用注释中的 `tmpfs` 挂载（保留 `uid=65532,gid=65532,mode=0700`）。注意示例中的 `size=2g` 小于服务端默认全站 `4 GiB` 活动密文配额，并发高时内存盘会先耗尽空间；此外，内存盘和文件删除本身无法消除宿主机交换区或传输途中产生的副本。
:::

## 直接运行二进制（无 Docker 场景）

若需在主机直接运行编译好的 `chirp` 二进制（假定已放入 `PATH` 并由同一专用系统账号运行，且该主机已另行配置可达 `livekit:7880` 的 LiveKit 实例与共享的 `livekit.keys`）：

```sh
# 1. 新站初始化（交互输入离线口令两次）
export CHIRP_DATABASE_PATH=/data/chirp/data/chirp.db
chirp init --origin https://voice.example.org --root /mnt/chirp-offline/site/server-root.chirproot

# 2. 启动核心服务（默认监听 127.0.0.1:18115，日志写入工作目录下的 log/）
cd /data/chirp
export CHIRP_DATABASE_PATH=/data/chirp/data/chirp.db
chirp serve

# 3. 另开同一运行账号的终端取连接码与批准首位管理员
export CHIRP_DATABASE_PATH=/data/chirp/data/chirp.db
chirp invite
chirp admin bootstrap --request '替换为64位申请编号'
```

除了 `help`、`version`、`healthcheck` 外，所有子命令走同一套数据库打开与 schema 校验流程，因此即使运行 `chirp invite` 也必须使用对 `chirp.db` 和 WAL 具备读写权限的系统账号。

---

**参考源码**：[`cmd/chirp/main.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [`internal/config/config.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/config/config.go) · [`internal/config/database.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/config/database.go) · [`internal/config/room.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/config/room.go) · [`internal/store/attachments.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/attachments.go) · [`internal/room/service.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/room/service.go)
