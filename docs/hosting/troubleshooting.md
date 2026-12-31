---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:17:33+08:00'
description: "按现象查启动、证书、登录、通话与文件问题。判断哪些操作能重试，什么时候该先保留数据、停止服务。"
---

# 服务器排错

[启动失败](#startup) · [找日志](#logs) · [连不上](#https) · [登录受阻](#login) · [没声音](#media) · [文件发不出](#files)

先问两件事。**只有一台设备出问题，还是所有人都遇到了？出问题之前，最后一个成功的动作是什么？** 一个人听不见，先查[那台设备的声音设置](/guide/help#sound)。同一房间的人都能发消息、却听不到彼此，先查媒体网络。

::: warning 这几种情况先停手
原站数据目录突然变空、根指纹变了、代次倒退或同一代出现不同证书时，隔离公网入口，停止写入，保留现场和站外记录，按[恢复检查](/hosting/maintenance#three-histories)核对。不要重跑 `init`、清空目录、重复签发或让成员删除本机身份。
:::

## 启动脚本报错，或服务没起来 {#startup}

用服务器上的 root 终端检查。首次启动超时，先等脚本退出。**即使公网连不上，初始化也可能已经完成。** 下面先列出部署目录里有哪些标记，再检查挂载和容器。即使配置有误，也能先看到标记。

这是只读检查。使用源码编排时，把检查、日志和交接命令里的 `/data/chirp` 换成实际的 `deploy/` 路径。手机上可横滑查看完整命令。

<<< @/.vitepress/snippets/inspect.sh

- **`FOUND · .initializing`**　即使同时看到了 `root-backup`，也先看[初始化中断](/hosting/maintenance#interrupted)。
- **`FOUND · .renew-incomplete`**　让 `app` 保持停止，先查[换证进度](/hosting/renewal#interrupted)。
- **只有 `root-backup` 存在**　[取回根备份和口令](/hosting/#backup)，核对后分开保管。
- **出现 `SYMLINK` 或本应有的目录不见了**　先核对工作目录和磁盘挂载。`ABSENT` 表示没找到这个路径，单独缺少 `chirp.db-wal` 并不说明数据库受损。

| 看到的现象 | 下一步 |
| --- | --- |
| 提示已有容器、卷、旧文件或 `.initializing` | [脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)在阻止把旧站当新站。先查项目名、磁盘挂载和[中断位置](/hosting/maintenance#interrupted)。别删卷碰运气 |
| 没有容器 | 核对选用的 `compose.yaml` 及项目名。普通站默认 `chirp`。确认是否已经拉取镜像、启动脚本是否曾成功执行 |
| `app` 一直重启 | 对照[目录权限](/hosting/operations#paths)。应用要能写数据库、日志和临时附件，能读当代私钥及 `livekit.keys`。再查主机时间、配置和日志 |
| `STOP · .deploy.lock` 或「另一个发布仍在执行。」 | 部署命令没拿到锁。等其他任务结束，核对 `flock` 和目录权限后再试。锁文件本身存在很正常，别删除它 |
| `lock data directory for serve` | 先看错误末尾。无法打开目录就查挂载和权限。若锁被占用，找出正在使用目录的进程，确认有重复服务再正常停掉多余的一份。[取邀请](/hosting/verification#invite)请用正在运行的容器 |
| `unexpected key directory`、`unexpected private key` 或 `unfinished key issuance` | 保持停机，先判定[换证是否已提交](/hosting/renewal#interrupted)。不要按目录编号猜测 |
| 只有 LiveKit 起不来 | 根目录编排先等 `app` 健康。再查 UDP 7882 是否被占用、媒体地址是否仍是占位符、进程能否读取同一份 `data/keys/livekit.keys` |
| 内置 Nginx 没启动或未就绪 | 从未创建过容器？[先看是否漏开内置代理](#add-proxy)。已创建则查 `COMPOSE_PROFILES=https`、`app` 和 LiveKit 的健康状态。再查证书日志、域名解析、443 及 `CHIRP_NGINX_HTTP_BIND` 的实际端口。[HTTP 验证](/hosting/http-01)用 80，[DNS 示例](/hosting/dns-01)用本机 8080 |

### 刚建好站，只有 nginx 不见了 {#add-proxy}

在 `/data/chirp` 运行 `docker compose --profile https ps -a`，把已停止的容器也列出来。

- **有 `nginx`，哪怕已经退出。** 先查[证书和代理日志](#logs)，然后按改动范围[重试原代理](/hosting/operations#proxy-only)。
- **原来有，现在没了，或不确定。** 先对照[原项目和挂载](/hosting/verification#mounts)。确认旧容器丢失，按[缺少容器](/hosting/maintenance#missing)处理。
- **新站从未创建过 `nginx`。** 如果本来就打算[自己配代理](/hosting/existing-nginx#ready)，两项服务就够了。只有漏开内置 HTTPS 的新站才用下面的命令。

::: details 快速部署时漏了 https，怎样只补上内置代理？
1. 确认这是按本指南首次建好的 `chirp` 项目，只有一份根目录 `compose.yaml`。先按[上方检查](#startup)排除初始化或换证中断，确认[根备份已取走](/hosting/#backup)。核对 `app` 和 `livekit` 都健康，镜像、挂载和原域名正确。
2. 在原来的 `.env` 里补上 `COMPOSE_PROFILES=https`。保持站点地址和其他服务配置不变。按 [HTTP 验证](/hosting/http-01#prepare)或 [DNS 验证](/hosting/dns-01#credentials)核对域名、邮箱、验证方式和所需凭据。确认 443 和配置的 HTTP 端口空闲。
3. 在服务器的 root 终端运行下面这段命令。它只拉取和启动 `nginx`，不会重新初始化。

<<< @/.vitepress/snippets/first-nginx.sh

三项都显示 `healthy` 后，[检查公网入口](/hosting/verification#compare-discovery)。命令中途退出时，先重新列出容器。如果已经创建 `nginx`，就按上面第一种情况查日志。
:::
## 日志在哪里 {#logs}

两套编排都关闭了 `app` 和 `livekit` 的 Docker 日志记录。官方应用镜像把每天的 JSON 日志写到部署目录的 `log/`，按香港日期保留当天和前六天。

<<< @/.vitepress/snippets/app-logs.sh

如果服务器缺少香港时区数据，直接按列表里的日期选文件。应用可能在打开日志之前就因参数、密钥或权限问题退出。先看启动脚本输出和容器状态，必要时在隔离环境重现。不要在原站再起一份应用。

用内置 HTTPS 时，另查 `cd /data/chirp && docker compose logs --tail=100 nginx`。原始日志只在本机查看。

::: details 看懂 event 字段
| 事件 | 先看什么 |
| --- | --- |
| `logging.configured`、`http.listening` | 默认 `info` 下，分别表示日志就绪、服务开始监听 |
| `service.failed` | 看 `operation`。`listen` 查端口，`gateway.initialize` 查网关初始化，`serve` 查运行期间的错误 |
| `media.cleanup.failed` | 看 `pending`、`failed_checks` 和 `oldest_failure_ms`。检查到 LiveKit 的连接，恢复后会有 `media.cleanup.recovered` |
| `database.prune.failed`、`database.maintenance.failed` | 查磁盘空间、写权限和[数据库完整性](/hosting/maintenance#readonly-db-check)。检查前停写 |
| `tunnel.cleanup_failed` | 隧道结束时清理出错。结合退出时间和数据库状态排查 |
:::

## 浏览器能打开，客户端连不上 {#https}

首页只说明某个网页有响应。内置 HTTPS 在 `/` 返回 404 也正常。到[外网检查](/hosting/verification#compare-discovery)展开「复制命令，比较上游和公网的发现清单」，用 GET 请求，不用 `curl -I`。直连 `/livez` 也没响应时，先查[容器状态](#startup)和[实际绑定地址](/hosting/verification#mounts)。

1. **`/livez` 是 200，`/healthz` 或发现清单是 503。** 进程还在。检查系统时间、[在线证书有效期](/hosting/renewal#dates)和数据库当前代次。证书仍有效却一直报错，先停写再[检查数据库副本](/hosting/maintenance#readonly-db-check)。若已完成换证，按[换证指南](/hosting/renewal#resume)启动。即使健康检查仍是 200，过期前最后 60 秒也可能无法签发新的设备状态证明。
2. **上游正常，公网返回跳转、网页或不同内容。** 核对证书、域名、路径与缓存。`/.well-known/chirp/v6` 应直接返回 `200 application/cbor`。不要靠跳转修正站点地址。
3. **清单相同，隧道连不上。** 核对 `/v6/tunnel` 的 WebSocket 升级、HTTP/1.1、`Upgrade` 和 `Connection` 请求头，按[代理模板](/hosting/existing-nginx#proxy)关闭缓冲，保留长超时。再核对邀请和根指纹。
4. **某台设备提示校时失败。** 开启系统自动日期与时间，换一张能访问网络时间服务的网络重试。客户端容许的偏差是 ±2 秒。检查客户端网络能否向 UDP 123 发起请求并收到响应。Chirp 服务器无需为此开放新的入站端口。

## 已连接，登录或账号操作失败 {#login}

- **刚批准却进不去**　先查[申请类型](/hosting/admin-console#approval)。新注册在原设备[查看进度、激活并登录](/hosting/verification#activate)。恢复账号在申请恢复的设备上登录，成功后[检查原设备是否还能使用](/guide/devices#recover)。同时检查设备状态和账号是否刚在别处登录。
- **`409 PROFILE_REQUIRED` 或 `PROFILE_MISMATCH`**　前者表示声明还没完成就收到了业务请求，后者可能是声明的格式或内容有误。重新连接。反复出现时，再核对双方版本是否支持[同一套约定](/reference/error-codes#profile) `chirp-room-security-v1`。
- **`413 DIRECTORY_LIMIT`**　[授权目录](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go)最多容纳 2,048 个账号和 8,192 台设备。已激活后被封禁的账号和已撤销的设备也在内，方便其他人核验拒绝记录。封禁不会腾出名额。另有[编码限制](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go)，总计 8 MiB，单条和分段也有限制。
- **`DIRECTORY_INVALID`**　重连再试。如果每次都失败，要检查收到的目录数据是否完整、格式是否正确。
- **没有收到删除确认**　保留设备上的身份。网络中断时，服务端可能已经完成删除。先由管理员核对账号状态，再看[注销说明](/guide/devices#delete-account)。开发者可检查成功回执是否为 CBOR `null`。

## 能登录，进不了房或没声音 {#media}

1. **无法加入**　查维护开关、人数和密码。房间最多 10 人，预留也会占位。改过密码后重新申请。如果还在等候，请双方保持在线，查看[房间状态和核验](/guide/rooms-and-friends)。无需先在房间外互加好友。
2. **只有一个人无声**　请发送方检查麦克风权限、静音和输入设备，接收方检查收听、输出设备和该成员的音量。换耳机、切到后台或接过电话后再确认一次。详见[声音设置](/guide/audio-and-profile)。
3. **所有人都能发文字，却不能通话**　换一张网络做对照。核实 `CHIRP_RTC_NODE_IP` 或 `livekit.yaml` 的 `rtc.node_ip` 指向媒体服务器的公网 IPv4。云安全组、主机防火墙及 NAT 都要能收发 UDP 7882。默认没有 TCP 或 TURN 备用通道。[查看两条路线](/hosting/operations#ports)

改过媒体地址？根目录编排要[让新配置生效](/hosting/operations#config)，仅重启旧容器不会更新 `.env`。源码编排请核对 `livekit.yaml` 的实际挂载并让 LiveKit 重新读取。最后从两张外网各说一句，确认彼此都听得到。

::: details 开发者看到 /room/signal 失败
这是隧道内的[信令接口](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go)。遇到 `400`，先核对房间和入房编号、首帧格式与 5 秒读取期限。可选的 `Chirp-Media-SDK` 只能传一次，值为 `swift`、`android` 或 `windows`。`415` 先查 `Content-Type`，必须是 `application/vnd.chirp.signal`。`403` 查本次登录和入房授权。若多人同时遇到 `403`，先回到[健康检查](#https)，证书到期或查不到当前代次也会触发。`502` 查应用能否连接 `livekit:7880`，以及双方是否读取同一份凭据。不要把这个接口开放到外层，也不要贴出信令正文。
:::

## 文件发不出或下载中断 {#files}

| 在哪一步失败 | 怎么判断 |
| --- | --- |
| 选文件时就提示太大 | 单文件明文最多 100 MiB。缩小或拆分后再发 |
| 预留时收到 `413 ATTACHMENT_QUOTA` | 活动密文每房最多 512 MiB、全站 4 GiB。记录数每房 256、全站 4,096，已结束但未清理的记录也占位。首个上传票据也在这一步申请。若容量和记录数都有余量，再查下方的票据上限 |
| 申请分块票据时收到 `413 ATTACHMENT_QUOTA` | 全站同时保留的未用票据上限是 4,096。等票据使用或过期后再试 |
| 分块 PUT 返回 `400 ATTACHMENT_INVALID` | 对照当前块应有的长度，核对实际发送字节数、`Content-Length` 和 `Content-Type: application/octet-stream`，尤其是最后一块 |
| 上传分块的 PUT 返回 413 | 逐层检查代理和网关，每个请求体最大 1 MiB。模板允许 `1m`。保留原始路径、请求体和 `Content-Length` |
| 分块请求返回 404 | 检查原始路径、`Authorization` 和下载时的 `Range`。下载还要确认本次入房资格仍有效、收件状态没有变成 `skipped`。票据只能用一次，仍可重试时由客户端申请新票据 |
| 有卡片，下载不完 | 查磁盘、上传进度和[收件状态](/reference/attachments#receipts)。即使人还在房间，房间事件流 `/room/events` 中断约 6 秒仍未恢复，待收文件也可能被跳过。传输从预留算 15 分钟，上传完成不会重新计时。已跳过、已过期或重新进过房，请发送方核对当前成员后重发 |

[附件如何传输](/reference/attachments) · [查询错误码](/reference/error-codes) · [导出诊断包](/reference/chirplog)

**公开求助时**，只给出时间和时区、版本、错误码及最短复现步骤。不要附带原始日志、连接码、申请编号、数据库、私钥、恢复文件、口令、分块票据或通话信令。
