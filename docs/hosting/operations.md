---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "查阅 Chirp 常用运维命令、端口用途、环境变量与备份目录，理清根目录编排、源码编排与直接运行二进制三种方式的区别。"
---

# 命令、配置与端口

[生成邀请](/hosting/verification#invite) · [开通首位管理员](/hosting/verification#bootstrap) · [每年换证](/hosting/renewal) · [备份原站](/hosting/maintenance#backup-and-check) · [找日志](/hosting/troubleshooting#logs)

快速部署请继续使用建站时的服务器 root 终端。普通账号通常无权进入 `/data/chirp`，不必为此放宽目录权限，直接用 root 操作即可；动手前先确认当前终端连的是目标服务器的 Docker。如果是从源码部署，请先把下面命令块中的 `cd /data/chirp` **改成实际路径**再执行（例如 `cd /srv/Chirp/deploy`），并核对目录里确实是当初使用的 `deploy/compose.yaml`。两套编排的默认项目名都叫 `chirp`，不要在同一台主机上交替启动，以免容器和配置互相覆盖。

## 常用命令 {#commands}

整段执行下面这组命令，会依次列出容器状态、输出程序版本、运行健康检查，并在最后打印站点邀请。健康检查通过时保持静默，失败则会中止整段命令。手机端可以左右滑动查看长命令。**邀请只私下发送给目标成员。** 不要把整屏终端截图贴进公开的求助帖。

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

服务跑起来之后，命令里看到的 `app` 和容器内的 `chirp` 其实是两层：`docker compose exec app` 负责进入正在运行的应用容器，后面的子命令则交由容器里的 Chirp 程序执行。

| 程序命令 | 什么时候用 |
| --- | --- |
| `chirp help`、`chirp version` | 查看命令用法、程序版本、协议版本、所需的数据库格式及目标 SQLite 版本。要核对现有数据库，须先[停写并做只读检查](/hosting/maintenance#readonly-db-check)；能正常打印版本并不代表服务正在运行 |
| `chirp healthcheck` | 以 2 秒超时探测本机 `127.0.0.1:18115/healthz`。即使自定义了监听端口，探测地址也不会改变；它也不负责测试外网语音 |
| `chirp invite` | 重新显示当前站点的同一条连接码和二维码，执行时需要访问本站数据库 |
| `chirp admin bootstrap --request ID` | 仅用于批准待审的注册申请。按[首次批准流程](/hosting/verification#bootstrap)从申请设备核对并输入完整指纹；首位管理员就位后，后续审批改在客户端内完成 |
| `chirp init`、`chirp serve` | 分别用于[手动建站](/hosting/manual#offline)和启动服务；不带参数直接运行同样会执行 `serve`。自动部署脚本已经代办了这两步 |
| `chirp rotate-online-key --root FILE` | 执行前须先停掉应用并核对站点历史；[签发下一代证书](/hosting/renewal#manual)后会保留原有站点身份，但旧会话将全部失效 |
| `chirp init-demo`、`chirp serve --demo` | 仅用于搭建[独立审核站](/hosting/app-review)，初始化时必须显式传入 `--origin` 和 `--out` |

::: details 根备份口令怎样输入
`init`、`init-demo` 和 `rotate-online-key` 接受的口令长度均为 16 到 1024 字节，需注意中文和表情符号往往会占多个字节。在交互式终端输入时屏幕不会回显：前两个初始化命令需要输入两次以确认，换证则只需输入一次。若 `init` 或换证时省略 `--root`，程序默认读写当前目录下的 `server-root.chirproot`。

非终端输入模式只读取第一行，自动去掉行尾的换行符和回车，且不再要求二次确认。这种用法仅适合标准输入来源完全受控的场景；无论何时，都不要把口令写进命令行参数、环境变量、脚本或日志中。
:::

## 哪些端口要对外开放 {#ports}

<NetworkTopologyDiagram />

| 端口 | 谁要连到哪里 |
| --- | --- |
| TCP 443 | 客户端连接 HTTPS 反向代理，承载站点发现、加密隧道与文件分块传输。若改用非标准端口，建站时的站点地址也必须带上该端口号 |
| UDP 7882 | 客户端直接连接 **LiveKit 所在的服务器**。主机位于 NAT 后方时，需将公网同一 UDP 端口转发到这台主机；默认配置未启用 TCP 媒体回退与 TURN |
| TCP 80 | 使用 [HTTP-01](/hosting/http-01) 时必须公网可达，用于首次验证与后续续期。改用 [DNS-01](/hosting/dns-01) 时只需在本机映射 `127.0.0.1:8080`；已有 Nginx 则取决于原证书的验证方式 |
| TCP 18115 | Nginx 转发到 Chirp 应用的内部端口。宿主机默认只监听回环地址，内置 Nginx 通过 `app:18115` 通信；外置代理的选法见[选择上游](/hosting/existing-nginx#upstream) |
| TCP 7880 | Chirp 应用连接 `livekit:7880` 的管理和信令接口，只走内网。切勿将 `/rtc` 或 `/admin` 代理到公网 |

## 改了 .env，为什么没生效 {#config}

Compose 只会把编排文件中明确声明的变量传进容器，普通启动脚本也不会额外读取 `.image.env`，而单纯重启旧容器并不会重新加载环境配置。**站点地址在初始化时就已经写入数据库。** 仅修改域名变量并不能完成迁站。

如果只是调整配置并继续**沿用原版本**运行，按下面几步操作即可；若同时打算升级版本，请改从[升级前的准备](/hosting/maintenance#upgrade)开始。

动手前，先在原部署目录[核对项目名、镜像和挂载](/hosting/verification#mounts)，运行 `docker compose config --services` 记下当前启用的服务组合，并留存一份原配置备份。先把镜像比对清楚，再安排停机。

### 同一个标签，还是原来的镜像吗？ {#same-images}

`config --images` 只会列出镜像名称，看不出实际摘要。重建容器前，请先在保留有原容器的部署目录执行下面这条只读命令来比对镜像 ID（即使容器已经停止也能核对）。它会逐一检查 `app`、`livekit`，以及当前配置中启用的 `nginx`。

<<< @/.vitepress/snippets/check-images.sh

确认每个预期服务都输出了一行记录，且末尾显示 `OK`。只要出现容器缺失、本地找不到对应镜像或 ID 不一致，就先停下来找回原配置与原镜像；如果本来就准备换版本，请转去[升级步骤](/hosting/maintenance#upgrade)。

**只是专门来查镜像 ID 的？** 核对完直接回到原来的步骤即可。正在[切换外置代理](/hosting/existing-nginx#start)的站点，请展开「已有站点从内置 HTTPS 改用自己的 Nginx」继续第 4 项；只需修复内置代理，继续看下一节；如果改动涉及应用或媒体配置，请按[重建整套服务](#recreate)操作。

### 只重试内置 HTTPS 代理 {#proxy-only}

先运行 `docker compose ps -a`，确认原有的三个容器都在、`app` 和 `livekit` 状态健康，且目录里没有残留[初始化或换证中断标记](/hosting/troubleshooting#startup)。如果新站从未创建过 `nginx` 容器，请按[补建代理](/hosting/troubleshooting#add-proxy)处理；若原容器缺失或上游服务本身异常，先[排查启动问题](/hosting/troubleshooting#startup)。站点已经有成员使用时，请提前通知大家并约好维护窗口，等正在进行的通话与文件传输结束后再操作。

- **只改了 DNS 解析、外部端口放行规则或插件凭据文件**　如果外网入口已经恢复，直接收工即可；仍需触发重试时，执行 `cd /data/chirp && docker compose restart nginx`。
- **只改了 `.env` 里与代理验证相关的选项**　保持原站点地址和服务组合不变，保存后重新[比对镜像 ID](#same-images)。确认输出 `OK` 后，执行下面的命令单独重建 `nginx`。
- **同时改了媒体 IP 或应用配置**　跳过下面这条命令，直接按[重建整套服务的步骤](#recreate)处理。

```sh
cd /data/chirp &&
  docker compose up -d --no-deps --no-build --pull never \
    --force-recreate --wait --wait-timeout 600 nginx
```

完成后运行 `docker compose ps -a`，确认三项服务都处于健康状态，再做[外网验收](/hosting/verification#compare-discovery)。若仍未通过，回到 [HTTP-01](/hosting/http-01#renew) 或 [DNS-01](/hosting/dns-01#ready) 排查日志，切勿重新初始化站点。

### 使用原镜像重建整套服务 {#recreate}

本节仅适用于继续沿用原项目、原编排和原服务组合的场景；**只调整了代理配置时，停在上一节即可。**

1. 如果站点已经有成员使用，先[开启维护模式](/hosting/admin-console#maintenance)，提醒大家保存文件、完成设备配对后再离开房间，因为重启应用会中断当前登录会话和传输任务。首次建站尚未开通管理员时，限制外部访问即可，无需操作客户端维护开关。
2. [停写并完成备份](/hosting/maintenance#stop)；[源码部署需相应调整路径和文件列表](/hosting/manual#source-compose)。确认备份可用于恢复后，再编辑保存 `.env`，不要改动原站地址。
3. 核对 `docker compose config --services` 的结果与原先一致，并重新[比对镜像 ID](#same-images)。全部匹配且末尾显示 `OK` 后，再执行下面的重建命令。如果校验未通过，先还原旧配置、核对原容器和挂载，再[按备份后的恢复步骤重新启动](/hosting/maintenance#readonly-db-check)。

```sh
docker compose up -d --no-build --pull never \
  --force-recreate --wait --wait-timeout 600
```

服务就绪后，核对版本号和[公网入口](/hosting/verification#compare-discovery)；若容器化的反向代理按服务名转发，还要确认它已解析到新容器地址。已有站点请用原账号登录、手动结束维护模式，并[实测通话与附件后再重新开放访问](/hosting/maintenance#reopen)；新站则继续[开通首位管理员](/hosting/verification#bootstrap)。遇到异常时先看[启动排错](/hosting/troubleshooting#startup)，不要重新初始化。

### 应用实际读取的值 {#app-env}

| 变量 | 直接运行时的默认值与含义 |
| --- | --- |
| `CHIRP_DATABASE_PATH` | 默认 `data/chirp.db`，为相对工作目录的本机文件路径，不接受 `file:` 或 `:memory:`。两套 Compose 编排均将其固定为 `/data/chirp.db` |
| `CHIRP_LISTEN_ADDR` | 默认 `127.0.0.1:18115`。容器镜像内部监听 `0.0.0.0:18115`，宿主机端口映射另行控制 |
| `CHIRP_PUBLIC_ORIGIN` | 默认为空。常规 `init` 优先采用 `--origin` 参数；根目录编排可从 `CHIRP_DOMAIN` 拼出 HTTPS 地址，源码编排中的示例地址则必须手动替换 |
| `CHIRP_LOG_LEVEL` | 默认 `info`。排错时可临时切到 `debug`，也支持 `warn` 或 `error`；填入无法解析的级别会阻止程序启动 |
| `CHIRP_ROOM_WAIT_IDLE` | 默认 `5m`，表示候场期间等待双方持续上报进展的最长时限 |
| `CHIRP_ROOM_WAIT_BUILD` | 默认 `3m`，表示排队或准备入房时的无进展时限；首位候选者同时受预留期限约束 |

上述两项候场计时均采用 Go 时长格式，下限为 `2s`。**只有源码编排会把这两项从环境变量透传进容器。** 快速部署只在 `.env` 里写入同名变量并不会生效。实现细节可参考[候场状态与计时](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting.go)。

### 交给 Compose 的值 {#compose-env}

| 适用范围 | 变量和作用 |
| --- | --- |
| 快速部署 | `CHIRP_IMAGE` 默认指向 `latest`。本指南的[快速部署示例](/hosting/#start)指定了固定版本标签，拉取后再单独核对摘要；若直接写成 `@sha256:…`，示例里的标签检查会失败 |
| 源码编排 | `CHIRP_IMAGE` 指定[本地构建](/hosting/manual#source-compose)的镜像标签，默认 `chirp-server:0.14.0`；实际程序版本取决于源码提交与构建参数 |
| 两套编排 | `CHIRP_HTTP_PUBLISH_IP` 默认绑定 `127.0.0.1` |
| 根目录 | `CHIRP_RTC_NODE_IP` 填写媒体服务器的公网 IPv4 地址；LiveKit 版本固定为 `v1.14.1` |
| 根目录的内置 HTTPS | `COMPOSE_PROFILES=https` 用于启用 SWAG；`CHIRP_DOMAIN` 填站点域名，`CHIRP_ACME_EMAIL` 填联系邮箱。`CHIRP_ACME_METHOD` 默认 `http`，切为 `dns` 时 `CHIRP_DNS_PLUGIN` 默认 `cloudflare` |
| 根目录的 HTTP 监听 | `CHIRP_NGINX_HTTP_BIND` 默认 `0.0.0.0:80`。即便改用 DNS 验证，也须单独调整这项映射才能释放宿主机 80 端口 |
| 源码编排 | `CHIRP_LIVEKIT_IMAGE` 默认 `livekit/livekit-server:v1.14.1`，媒体公网 IPv4 需填在 `livekit.yaml` 的 `rtc.node_ip` 中 |

## 文件在哪里 {#paths}

以下路径均以当前使用的 `compose.yaml` 所在目录为基准。标准部署中，应用和媒体进程均以 `65532:65532` 运行，持久化目录不要使用符号链接。遇到权限报错时先核对属主与挂载点，不要为了省事把整个目录开放给所有用户。

| 位置 | 用途与保管 |
| --- | --- |
| `data/` | 挂载到容器 `/data`。目录权限 `0700`，`chirp.db` 权限 `0600`；备份时须将数据库、同一时刻的 WAL 文件与密钥目录一并打包 |
| `data/keys/` | 对应用只读。每一代包含 `root.der`、`online.der`、`delegation.cose` 和 `manifest.cose`，正常状态下仅当前代保留 `online.key` |
| `data/keys/livekit.keys` | 应用与 LiveKit 共享的私密凭据，媒体进程以只读方式挂载到 `/etc/livekit.keys` |
| `data/attachments/` | 根目录编排中用于存放临时密文，源码编排则使用独立的 `attachments` 卷，容器内路径均为 `/data/attachments`。**该目录会自动清理，切勿存放其他文件** |
| `log/` | 应用写入容器 `/app/log`。官方镜像按香港日期切分 `chirp-YYYY-MM-DD.log`，保留当天及前六天的日志 |
| `secrets/swag/` | 存放内置 HTTPS 的域名证书与 DNS 插件凭据，需要单独保护并纳入备份 |
| `root-backup/` | 自动初始化阶段临时存放站点根备份与口令，由 root 持有。按[交接步骤](/hosting/#backup)核对并分开保存后，移除服务器上的交接副本 |

源码编排示例里注释掉的 `tmpfs` 容量为 2 GiB。如果启用它，内存盘可能会在触及全站 4 GiB 活动附件密文上限之前就先被写满。

## 直接运行二进制 {#binary}

只有当你已经拥有独立的服务管理、反向代理和 LiveKit 基础设施时，才建议选这条路线；同时要确保应用能通过内网访问 `livekit:7880`。下面三步请使用同一个专用系统账号依次执行：先将 `chirp` 放进 `PATH`，为该账号准备独占的空目录 `/srv/chirp`，再将一块独立的可写离线介质挂载到 `/mnt/chirp-offline`。

**1. 仅在新站初始化一次。** 按提示输入最终 HTTPS 地址以及两遍根备份口令；完成后核对根备份、将口令单独保管，并卸载离线介质。

<<< @/.vitepress/snippets/binary-init.sh

如果初始化中途中断，请保留 `/srv/chirp/data` 和 `/mnt/chirp-offline/site`，先确认所有写入进程均已退出。若已经生成数据库文件，把[只读检查命令](/hosting/maintenance#readonly-db-check)里的 `cd /data/chirp` 换成 `cd /srv/chirp` 核对内容。只要查到已有站点记录，就不要再次初始化；如果检查命令本身报错，也不能就此断定站点为空，务必保留两处原件并查明中断位置和缺失材料。

**2. 先启动 LiveKit，再启动应用。** 仓库提供的[媒体模板](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/livekit.yaml.example)默认面向容器环境，直接运行二进制前需修改以下三处：

- 将 `rtc.node_ip` 设为媒体主机的真实公网 IPv4，确保客户端能够直连其 UDP 7882 端口。
- 模板默认监听所有 IPv4 地址，因此启动前务必**先限制 TCP 7880 仅允许 Chirp 应用访问**并隔绝公网流量。同时让应用所在环境的 `livekit` 主机名[解析到私网地址](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go)（同机部署也可指向回环地址）。
- 将 `key_file` 指向 LiveKit 实际可读的路径，并保持原件 `data/keys/livekit.keys` 的 `0600` 权限不变。如果两个进程使用不同系统账号，为 LiveKit 单独准备一份仅其账号可读的相同副本，并以只读方式提供。LiveKit 只需要这一个文件；Chirp 则需要对整份 `data/keys` 拥有只读权限，同时能写入数据库和日志目录。

确认 LiveKit 正常启动后，在第一个终端运行 Chirp：

```sh
cd /srv/chirp && CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db chirp serve
```

**3. 另开一个终端检查服务并获取邀请。** 同样使用该专用账号执行；由于读取邀请需要打开数据库，该账号必须具备数据库与 WAL 文件的写入权限。

```sh
chirp healthcheck && CHIRP_DATABASE_PATH=/srv/chirp/data/chirp.db chirp invite
```

接着完成[代理配置](/hosting/existing-nginx#proxy)和[外网检查](/hosting/verification#compare-discovery)。在申请设备上[保存并核对恢复文件与密码](/guide/first-call#backup)后，再提交注册申请。拿到回执后，在服务器终端执行下面的命令：先粘贴 64 位申请编号并核对申请人信息，再从申请设备复制 96 位完整指纹。批准后回到原设备[激活并登录](/hosting/verification#activate)。

<<< @/.vitepress/snippets/binary-bootstrap.sh

[命令实现](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [根目录编排](https://github.com/YouZiFeiLe/Chirp/blob/main/compose.yaml) · [源码编排](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.yaml)
