---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "查邀请和换证命令、端口用途、环境变量、备份目录。分清根目录编排、源码编排和直接运行服务三种情况。"
---

# 命令、配置与端口

[生成邀请](/hosting/verification#invite) · [开通首位管理员](/hosting/verification#bootstrap) · [每年换证](/hosting/renewal) · [备份原站](/hosting/maintenance#backup-and-check) · [找日志](/hosting/troubleshooting#logs)

快速部署请使用建站时的服务器 root 终端。普通账号可能无权进入 `/data/chirp`，不用改目录权限。先确认 Docker 连接的是自己的那台服务器。**如果从源码部署，请先把下面命令块中的 `cd /data/chirp` 改成实际路径**，例如 `cd /srv/Chirp/deploy`。确认目录里是当初使用的 `deploy/compose.yaml`。两套编排默认项目名都叫 `chirp`，不要在同一台机器上交替启动。

## 常用命令 {#commands}

整段运行会列出容器、程序版本，最后打印邀请。健康检查成功时不输出文字，失败时这段命令会停下。手机上可以横滑查看。**邀请只私下发送**，别把整屏终端截图贴进公开的求助帖。

```sh
(
  set -eu
  cd /data/chirp
  docker compose ps -a
  docker compose exec -T app \
    /usr/local/bin/chirp version
  docker compose exec -T app \
    /usr/local/bin/chirp healthcheck
  docker compose exec app \
    /usr/local/bin/chirp invite
)
```

服务启动后，你看到的 `app` 和容器里的 `chirp` 是两层。`docker compose exec app` 负责进入已经运行的应用容器，后面的命令由 Chirp 执行。

| 程序命令 | 什么时候用 |
| --- | --- |
| `chirp help`、`chirp version` | 查看用法、版本、协议、程序要求的数据库格式和 SQLite 目标版本。查现有数据库须先[停写并只读核对](/hosting/maintenance#readonly-db-check)。能看版本不代表服务已经启动 |
| `chirp healthcheck` | 用 2 秒超时请求本机 `127.0.0.1:18115/healthz`。不会随自定义监听端口改变，也不测试外网语音 |
| `chirp invite` | 重新显示同一条连接码和二维码。需要访问本站数据库 |
| `chirp admin bootstrap --request ID` | 只接受待审的注册申请。按[首次批准](/hosting/verification#bootstrap)从申请设备核对并输入完整指纹。成功后改用客户端审批 |
| `chirp init`、`chirp serve` | [手动建站](/hosting/manual#offline)与启动服务。无参数也执行 `serve`。自动部署已经代办这两步 |
| `chirp rotate-online-key --root FILE` | 先停应用并核对历史。[签发下一代](/hosting/renewal#manual)后保留站点身份，原会话失效 |
| `chirp init-demo`、`chirp serve --demo` | 仅用于[独立审核站](/hosting/app-review)，建站时必须显式传入 `--origin` 和 `--out` |

::: details 根备份口令怎样输入
`init`、`init-demo` 和 `rotate-online-key` 都接受 16 到 1024 字节。中文和表情可能占多个字节。终端输入不回显，前两个命令输入两次，换证只输一次。`init` 和换证省略 `--root` 时，使用当前目录里的 `server-root.chirproot`。

非终端输入只读一行，去掉行尾的换行符和回车，不要求再次确认。仅在能控制标准输入来源时使用。不要把口令放在命令行参数、环境变量、脚本或日志里。
:::

## 哪些端口要对外开放 {#ports}

<NetworkTopologyDiagram />

| 端口 | 谁要连到哪里 |
| --- | --- |
| TCP 443 | 客户端连接 HTTPS 反代。承载发现、隧道和文件块。用非标准端口时，建站地址也要带端口 |
| UDP 7882 | 客户端直连 **LiveKit 所在的服务器**。有公网地址转换时，转发到这台主机的同一 UDP 端口。默认未启用 TCP 媒体回退和 TURN |
| TCP 80 | [HTTP-01](/hosting/http-01) 验证和续期需要公网可达。[DNS-01](/hosting/dns-01) 可以只在本机映射 `127.0.0.1:8080`。已有 Nginx 则看原证书的验证方式 |
| TCP 18115 | Nginx 到应用。默认宿主机只监听回环地址。内置 Nginx 走 `app:18115`。[外置代理如何选上游](/hosting/existing-nginx#upstream) |
| TCP 7880 | 应用到 `livekit:7880` 的管理和信令接口，只走内网。不要把 `/rtc` 或 `/admin` 代理到公网 |

## 改了 .env，为什么没生效 {#config}

Compose 只把编排里写明的值传进容器。普通启动脚本不额外读取 `.image.env`。重启旧容器也不会更新环境。**站点地址已经记在数据库里，改域名变量无法迁站。**

**只改配置，继续用原来的版本**，可以按下面几步做。若还要换版本，请从[升级前的准备](/hosting/maintenance#upgrade)开始。

在原部署目录[核对项目、镜像和挂载](/hosting/verification#mounts)。运行 `docker compose config --services`，记下原服务组合，保留一份原配置。先比对镜像，再安排停机。

### 同一个标签，还是原来的镜像吗？ {#same-images}

`config --images` 只能列出名称。重建前，在有原容器的部署目录用下面的只读命令比较镜像 ID。容器已经停止也能查。它会逐一核对 `app`、`livekit` 和当前配置里启用的 `nginx`。

<<< @/.vitepress/snippets/check-images.sh

确认每个预期服务都有一行，最后显示 `OK`。如果缺了容器、本地没有对应镜像或 ID 不同，先停下，找回原配置和原镜像。准备换版时请看[升级步骤](/hosting/maintenance#upgrade)。

**只来查镜像 ID？** 查完就回到原步骤。正在[切换外置代理](/hosting/existing-nginx#start)的站点，请展开「已有站点从内置 HTTPS 改用自己的 Nginx」，继续第 4 项。只需修复内置代理，请看下一节。更改应用或媒体配置，请看[重建整套服务](#recreate)。

### 只重试内置 HTTPS 代理 {#proxy-only}

先用 `docker compose ps -a` 确认三个原容器都在，`app` 和 `livekit` 健康，目录里没有[初始化或换证中断标记](/hosting/troubleshooting#startup)。新站从未创建过 `nginx`，请看[补建代理](/hosting/troubleshooting#add-proxy)。原有容器缺失或上游也异常，先[排查启动问题](/hosting/troubleshooting#startup)。已有用户的站点，请先通知成员，约好中断时间，等通话和传输结束再操作。

- **只改了 DNS 解析、外部端口放行规则或插件凭据文件**　入口已恢复就不用操作。仍需重试时运行 `cd /data/chirp && docker compose restart nginx`。
- **只改了代理在 `.env` 里的验证选项**　保留原站地址和服务组合。保存后再次[比对镜像 ID](#same-images)。看到 `OK` 后，执行下面的命令，只重建 `nginx`。
- **还改了媒体 IP 或应用配置**　跳过下面这条命令，按[整套服务的步骤](#recreate)操作。

```sh
cd /data/chirp &&
  docker compose up -d --no-deps --no-build --pull never \
    --force-recreate --wait --wait-timeout 600 nginx
```

运行 `docker compose ps -a`，确认三项都健康，再做[外网验收](/hosting/verification#compare-discovery)。未通过时回到 [HTTP-01](/hosting/http-01#renew) 或 [DNS-01](/hosting/dns-01#ready) 查日志。不要重新初始化。

### 使用原镜像重建整套服务 {#recreate}

只适用于原项目、原编排和原服务组合。**只改代理就停在上一节。**

1. 已经有成员使用，先[开启维护](/hosting/admin-console#maintenance)，通知大家另存文件、结束配对再离房。应用重启会中断登录和传输。首次建站还没有管理员时，限制外部访问，跳过客户端维护开关。
2. [停写并备份](/hosting/maintenance#stop)。[源码部署要调整路径和文件列表](/hosting/manual#source-compose)。确认站点可恢复，再编辑并保存 `.env`，不要更改原站地址。
3. 核对 `docker compose config --services` 与原来一致，重新[比对镜像 ID](#same-images)。全部通过并看到 `OK` 后才执行下面的命令。若未通过，先恢复旧配置，核对原容器和挂载，再[按备份后的步骤恢复运行](/hosting/maintenance#readonly-db-check)。

```sh
docker compose up -d --no-build --pull never \
  --force-recreate --wait --wait-timeout 600
```

核对版本和[公网入口](/hosting/verification#compare-discovery)。如果容器里的代理按服务名转发，确认它解析到了新地址。已有站点用原账号登录，手动结束维护，[测试通话和附件后再开放访问](/hosting/maintenance#reopen)。新站请先[开通首位管理员](/hosting/verification#bootstrap)。失败时先看[启动排错](/hosting/troubleshooting#startup)，别重新初始化。

### 应用实际读取的值 {#app-env}

| 变量 | 直接运行时的默认值与含义 |
| --- | --- |
| `CHIRP_DATABASE_PATH` | `data/chirp.db`，相对工作目录的本机文件。不接受 `file:` 或 `:memory:`。两份编排都固定用 `/data/chirp.db` |
| `CHIRP_LISTEN_ADDR` | `127.0.0.1:18115`。镜像内为 `0.0.0.0:18115`，宿主机映射另外设置 |
| `CHIRP_PUBLIC_ORIGIN` | 默认空。普通 `init` 优先用 `--origin`。根编排可从 `CHIRP_DOMAIN` 拼出 HTTPS 地址，源码编排中的示例地址必须替换 |
| `CHIRP_LOG_LEVEL` | `info`。排查时可短暂用 `debug`，也可选 `warn` 或 `error`。无法解析的级别会阻止启动 |
| `CHIRP_ROOM_WAIT_IDLE` | `5m`。候场时等待双方报告进展的时限 |
| `CHIRP_ROOM_WAIT_BUILD` | `3m`。排队或准备加入时的无进展时限。首位候选者还受预留期限约束 |

候场两项用 Go 时长格式，最短 `2s`。**只有源码编排把这两项从环境传入容器**。快速部署只改 `.env` 里的同名值不会生效。详见[候场状态与计时](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting.go)。

### 交给 Compose 的值 {#compose-env}

| 适用范围 | 变量和作用 |
| --- | --- |
| 快速部署 | `CHIRP_IMAGE` 默认指向 `latest`。本指南的[快速部署示例](/hosting/#start)使用指定版本标签，拉取后另行核对摘要。直接填 `@sha256:…` 会让示例的标签检查失败 |
| 源码编排 | `CHIRP_IMAGE` 是[本地构建](/hosting/manual#source-compose)的镜像标签，默认 `chirp-server:0.14.0`。源码提交和构建参数决定实际版本 |
| 两套编排 | `CHIRP_HTTP_PUBLISH_IP` 默认 `127.0.0.1` |
| 根目录 | `CHIRP_RTC_NODE_IP` 填媒体服务器的公网 IPv4。LiveKit 固定 `v1.14.1` |
| 根目录的内置 HTTPS | `COMPOSE_PROFILES=https` 启用 SWAG。`CHIRP_DOMAIN` 填域名，`CHIRP_ACME_EMAIL` 填联系邮箱。`CHIRP_ACME_METHOD` 默认 `http`。选 `dns` 时，`CHIRP_DNS_PLUGIN` 默认 `cloudflare` |
| 根目录的 HTTP 监听 | `CHIRP_NGINX_HTTP_BIND` 默认 `0.0.0.0:80`。即使改用 DNS 验证也要单独改这个映射才能让出 80 |
| 源码编排 | `CHIRP_LIVEKIT_IMAGE` 默认 `livekit/livekit-server:v1.14.1`。在 `livekit.yaml` 的 `rtc.node_ip` 填公网 IPv4 |

## 文件在哪里 {#paths}

路径从所用的 `compose.yaml` 旁边算起。标准部署中应用和媒体进程用 `65532:65532`，持久化目录不要用符号链接。遇到权限错误时先确认属主和挂载，别把整个目录开放给所有人。

| 位置 | 用途与保管 |
| --- | --- |
| `data/` | 映射到 `/data`。目录 `0700`，`chirp.db` 为 `0600`。数据库与同一时刻的 WAL、密钥一起备份 |
| `data/keys/` | 应用只读。各代有 `root.der`、`online.der`、`delegation.cose` 和 `manifest.cose`。正常状态下仅当前代保留 `online.key` |
| `data/keys/livekit.keys` | 应用与 LiveKit 共享的私密凭据。媒体进程只读挂载到 `/etc/livekit.keys` |
| `data/attachments/` | 根编排里的临时密文。源码编排另用 `attachments` 卷，容器里都是 `/data/attachments`。**这里会自动清理，不能存其他文件** |
| `log/` | 应用写入 `/app/log`。官方镜像按香港日期生成 `chirp-YYYY-MM-DD.log`，保留当天和前六天的日志 |
| `secrets/swag/` | 内置 HTTPS 的证书和 DNS 凭据，需另行保护和备份 |
| `root-backup/` | 自动初始化时临时存放根备份与口令。由 root 保管。按[交接步骤](/hosting/#backup)核对后分开保存，移除服务器上的交接副本 |

源码编排示例中注释掉的 `tmpfs` 大小为 2 GiB。若启用它，可能先用光内存盘，早于全站 4 GiB 的活动附件密文上限。

## 直接运行二进制 {#binary}

仅在已有独立服务管理、反代和 LiveKit 配置时选这条路。需要能访问内网的 `livekit:7880`。按下面三步分别运行，使用同一个专用系统账号。先把 `chirp` 放到 `PATH`，准备该账号独占的空目录 `/srv/chirp`，在 `/mnt/chirp-offline` 挂载单独的可写介质。

**1. 只在新站初始化一次。** 输入最终 HTTPS 地址和两遍口令。成功后核对根备份、单独保管口令、卸载介质。

<<< @/.vitepress/snippets/binary-init.sh

命令中断时，保留 `/srv/chirp/data` 和 `/mnt/chirp-offline/site`，先确认进程都已停写。已有数据库时，把[只读检查命令](/hosting/maintenance#readonly-db-check)中的 `cd /data/chirp` 换成 `cd /srv/chirp`。如果已有站点记录，不要再次初始化。检查时发生报错，也不能据此认定站点为空。请保留两处原件，查清中断位置和缺少的材料。

**2. 先启动 LiveKit，再启动应用。** [媒体模板](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/livekit.yaml.example)原本给容器使用，直接运行时要改下面三处。

- `rtc.node_ip` 填媒体主机的真实公网 IPv4，让客户端能直连它的 UDP 7882。
- 模板监听所有 IPv4 地址。**先限制 TCP 7880 只允许 Chirp 应用访问**，不要暴露给公网。让应用所在环境的 `livekit` 主机名[解析到私网地址](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go)。同机部署时也可以使用回环地址。
- `key_file` 填 LiveKit 实际能读到的路径。保留 `data/keys/livekit.keys` 原件的 `0600` 权限。如果两个进程分属不同账号，单独为 LiveKit 准备一份仅其账号可读的相同文件，启动时只读提供。LiveKit 只需要这一个文件。Chirp 需要只读访问整份 `data/keys`，并能写入数据库和日志目录。

确认 LiveKit 已启动，在第一个终端运行 Chirp。

```sh
cd /srv/chirp && CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db chirp serve
```

**3. 另开一个终端。** 用同一账号检查服务并获取邀请。取邀请也要打开数据库，账号必须能写数据库和 WAL。

```sh
chirp healthcheck && CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db chirp invite
```

完成[代理配置](/hosting/existing-nginx#proxy)和[外网检查](/hosting/verification#compare-discovery)。在申请设备上[保存并核对恢复文件和密码](/guide/first-call#backup)，再提交注册申请。拿到回执后在服务器终端输入以下命令。先粘贴 64 位申请编号，核对申请人，再从申请设备复制 96 位完整指纹。批准后回原设备[激活并登录](/hosting/verification#activate)。

<<< @/.vitepress/snippets/binary-bootstrap.sh

[命令实现](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [根目录编排](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [源码编排](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml)
