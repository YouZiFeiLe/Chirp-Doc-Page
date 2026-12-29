---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: 在一台 Linux x86_64 主机上自托管 Chirp V6：双路径网络架构、三种 HTTPS 接入方式对比、自动初始化与手工离线建站流程。
---

# 从零部署 Chirp V6

Chirp V6 运行在一台 **Linux x86_64** 主机上，由 Go 编写的核心服务端 `app`（内含外层网关、内层 ML-KEM-1024 / ML-DSA-87 TLS 1.3 隧道与 SQLite 单库 `chirp.db`）、语音媒体转发器 `livekit`（`v1.14.1`，支持与三端协商 DTLS 1.3 `X25519MLKEM768`）以及前端 HTTPS 反向代理（可选内置 SWAG / Nginx 或接入已有 Nginx）组成。

从空主机到第一通加密语音只需三步：**建站并启动服务 → 客户端提交注册并导出恢复文件 → 主机批准首位管理员**。完成后，成员管理、房间配置与维护窗口全部移交到客户端内的「空间管理」，不再暴露任何公网网页管理后台。

::: danger V5 / 旧版 schema 101 无就地升级路径
Chirp V6 最新版使用 SQLite `schema 102` 单库结构与强制应用协议锁定 `chirp-room-security-v1`（不再兼容 V5、独立 `authorization.db` 或早期 `schema 100 / 101` 数据库）。

- **严禁覆盖旧库、手动修改 `PRAGMA user_version` 或复用旧授权密钥。**
- 若需保留旧站，请先隔离备份旧目录，再在全新的目录、Compose 项目名、数据卷与不会与客户端旧站点记录冲突的新地址上部署。
- 所有成员需升级至配套客户端、使用新连接码重新注册、保存新的 `.chirpkey` 与 20 位恢复密码，并按需在房内完成短码核验。
:::

## 双路径网络与组件拓扑

V6 彻底收紧了公网暴露面：**一切账号、审批、好友、房间、聊天、文件控制、空间管理与 WebRTC 信令全部跑在内层后量子 TLS 1.3 隧道里**，不再向公网暴露 `/rtc` 或 `/admin`。

<NetworkTopologyDiagram />

部署前请先确认两个地址与四个端口：

| 端口 | 方向 | 说明与要求 |
| --- | --- | --- |
| `443/TCP` | 客户端 → Nginx | 站点域名解析到此入口，使用系统受信任的公开 HTTPS 证书。若用非 443 端口，须同步写入 Origin、监听配置与防火墙 |
| `7882/UDP` | 客户端 ↔ LiveKit | 语音加密帧直达通道。安全组、主机防火墙与 NAT 须双向放行，且**内外端口保持一致**；默认模板关闭 TCP 媒体回退、内置 TURN 与外部 STUN 自动探测，仅凭「登录成功」无法证明此路通畅 |
| `18115/TCP` | Nginx → `app` | 明文上游，仅允许反向代理访问。内置 Nginx 通过 Compose 内网直连 `app:18115`；同机原生 Nginx 使用 `127.0.0.1:18115` |
| `7880/TCP` | `app` → LiveKit | 仅在受控 Compose 内部网络中使用。Go 固定连接 `livekit:7880` 代理信令（`protocol 16`）并携带短期内部令牌，严禁向公网暴露 |

::: tip 站点地址（Origin）格式要求
`CHIRP_PUBLIC_ORIGIN` 必须以小写 `https://` 开头，使用 ASCII 主机名或 IP（IPv6 加方括号），可选端口 `1~65535`，**禁止**包含路径、尾斜杠、查询串或用户信息。地址原文直接参与站点绑定与根证书签发（显式写 `:443` 也会改变绑定值），初始化后不可更改。

此外，媒体配置中的 `CHIRP_RTC_NODE_IP` / `rtc.node_ip` 须填写 LiveKit 主机可达的**公网 IPv4** 地址。
:::

## 选择 HTTPS 接入方式

点击下方任一方案可预览对应的 `.env` 模板并跳转到完整步骤：

<DeploymentPicker />

## 发布方式对比：快速预构建镜像 vs 源码手工建站

[GitHub 仓库](https://github.com/YouZiFeiLe/Chirp)提供两套 Compose 编排，按你的运维习惯二选一即可：

| 维度 | 预构建镜像 + `sh deploy/start.sh`（推荐） | 源码构建 + 离线介质手工建站 |
| --- | --- | --- |
| 编排文件 | 仓库根目录 [`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) | [`deploy/compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml) |
| 服务端镜像 | `docker.io/youzifeile/chirp-server:latest` | 本机构建 `chirp-server:0.14.0`（[`deploy/Dockerfile`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)） |
| LiveKit 配置 | 通过 `CHIRP_RTC_NODE_IP` 内联传入，无需手写 `livekit.yaml` | 复制 `deploy/livekit.yaml.example` 并以 `0400` 只读挂载 |
| 首次初始化 | 检测到空站点时自动在 `--network none` 临时容器中初始化，根备份与随机 64 位十六进制口令暂存至 `root-backup/` | 先接入离线介质（如 `/mnt/chirp-offline`），在交互终端手工执行 `chirp init` 并自定义 16～1024 字节口令 |
| 内置 SWAG 选项 | 支持通过 `COMPOSE_PROFILES=https` 一键启用内置 SWAG / Nginx | 专注同机或独立 Nginx 上游，支持独立的 `attachments` 命名卷或 `tmpfs` 内存盘 |
| 默认首页暴露 | 内置 SWAG 配置仅开放 V6 必要路由（`/` 返回 404） | 配合 [`deploy/nginx-upstreams.example.conf`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/nginx-upstreams.example.conf) 可同时提供双语静态落地页 |

### 部署前的主机准备

- **系统与架构**：Linux `x86_64`（`amd64`），已同步 NTP 时钟。
- **工具链**：Docker Engine、支持 `--wait` 与多 `--env-file` 的 Docker Compose v2、`python3`（`deploy/start.sh` 用于解析 `docker compose config --format json`，日常运维也用于只读检查数据库）、`curl`、`flock`。
- **安全约束**：部署路径（`data`、`data/keys`、`log`、`root-backup`、`.initializing`）**不得为符号链接**；`app` 与 `livekit` 均以非特权 UID/GID `65532:65532`、只读根文件系统（`read_only: true`）、全删 capabilities（`cap_drop: [ALL]`）运行。

### 关键动作：自动初始化后立即取回并销毁 `root-backup/`

使用 `sh deploy/start.sh` 首次初始化空站点时，脚本会通过 [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh) 在私有暂存目录 `.initializing/` 中生成 32 字节随机熵（64 位十六进制口令），在 `--network none` 的一次性容器中执行 `chirp init`，并将结果搬移至部署目录下的 `root-backup/`（属主 `0:0`，目录 `0700`，文件 `0600`）：

- `root-backup/server-root.chirproot`：使用 Argon2id + AES-256-GCM 封装的站点离线根密钥备份（Format v2，48 字节密文载荷）。
- `root-backup/root-password.txt`：解锁该备份的 64 位随机口令。

::: warning 务必在首次启动后立即完成根备份交接
同时持有 `server-root.chirproot` 与 `root-password.txt` 即可签发新的在线证书。首次运行结束后请立刻：
1. 在受控信道下把两个文件下载到离线介质并**分开保管**（例如备份文件放加密 U 盘、口令放离线密码管理器或纸质备份），核对本地与服务器的 SHA-256 摘要一致。
2. 确认无误后，**删除部署机上的两份文件及空目录 `root-backup/`**。
3. 即使首次启动时健康检查或证书申请失败，也要先检查 `root-backup/` 或 `.initializing/` 是否已生成有效根备份，切勿直接删除整个目录重试。
:::

## 源码构建与离线介质手工建站（进阶）

若你希望完全离线保存根密钥（不在部署机上落盘任何明文口令文件）并从源码自建镜像，可按以下步骤在仓库根目录执行：

```sh
# 1. 构建 linux/amd64 服务端镜像并核对协议与 schema 版本
docker build --platform linux/amd64 -f deploy/Dockerfile --target app -t chirp-server:0.14.0 .
docker pull --platform linux/amd64 livekit/livekit-server:v1.14.1
docker run --rm --network none chirp-server:0.14.0 version
# 应包含 "protocol":6、"profile":"chirp-room-security-v1" 与 "schema":102

# 2. 在仓库外准备部署目录（以 /data/chirp 为例）
(
  set -eu
  umask 077
  install -d -m 0710 -o root -g 65532 /data/chirp
  install -m 0600 deploy/compose.yaml /data/chirp/compose.yaml
  install -m 0600 deploy/.env.example /data/chirp/.env
  install -m 0600 deploy/livekit.yaml.example /data/chirp/livekit.yaml
)
```

编辑 `/data/chirp/.env`（填入真实的 `CHIRP_PUBLIC_ORIGIN` 与 `CHIRP_HTTP_PUBLISH_IP`）以及 `/data/chirp/livekit.yaml`（把 `REPLACE_WITH_YOUR_PUBLIC_IP` 换成媒体主机公网 IPv4），挂载支持 Unix 权限的离线介质到 `/mnt/chirp-offline` 后执行初始化：

```sh
(
  set -eu
  cd /data/chirp
  umask 077
  media=/mnt/chirp-offline
  image=chirp-server:0.14.0
  origin=$(sed -n 's/^CHIRP_PUBLIC_ORIGIN=//p' .env)
  mountpoint -q "$media"
  install -d -m 0700 -o 65532 -g 65532 data log "$media/site"
  chown 65532:65532 livekit.yaml && chmod 0400 livekit.yaml
  docker run --rm -it --pull never --user 65532:65532 \
    --read-only --network none --log-driver none \
    --cap-drop ALL --security-opt no-new-privileges \
    -e CHIRP_DATABASE_PATH=/data/chirp.db \
    --mount "type=bind,src=$PWD/data,dst=/data" \
    --mount "type=bind,src=$media/site,dst=/offline" \
    "$image" init --origin "$origin" --root /offline/server-root.chirproot
)
# 无论成败，确认进程退出后再卸载离线介质
umount /mnt/chirp-offline
```

交互终端会提示输入并确认 **16～1024 字节** 的离线根口令（不回显）。成功后可见 `Initialized /data/chirp.db.`，接着核对第一代材料并启动容器：

```sh
cd /data/chirp
stat -c '%u:%g %a %n' data log data/chirp.db data/keys data/keys/livekit.keys data/keys/1 data/keys/1/*
sha384sum data/keys/1/delegation.cose
docker compose up -d --no-build --wait --wait-timeout 90
docker compose exec app chirp healthcheck
```

## 下一步

选好入口方式并完成配置：
- [接入已有 Nginx 和证书](/hosting/existing-nginx)
- [使用内置 Nginx · HTTP-01 自动签发证书](/hosting/http-01)
- [使用内置 Nginx · DNS-01 自动签发证书](/hosting/dns-01)
- 若需为商店审核或功能试玩搭建完全隔离的演示站点，请参阅[独立体验与送审站点](/hosting/app-review)

服务跑通后，进入 [上线验收与首位管理员引导](/hosting/verification) 获取连接码并激活你的空间管理权限。

---

**参考源码**：[`compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [`deploy/compose.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml) · [`deploy/start.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/start.sh) · [`deploy/site.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh) · [`deploy/Dockerfile`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)
