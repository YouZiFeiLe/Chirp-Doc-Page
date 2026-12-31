---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "按故障现象逐项排查 Chirp 的启动、HTTPS 入口、登录、语音通话与文件传输问题，明确哪些动作可以安全重试、何时必须立刻停写保现场。"
---

# 服务器排错

[启动失败](#startup) · [找日志](#logs) · [连不上](#https) · [登录受阻](#login) · [没声音](#media) · [文件发不出](#files)

动手敲命令前，先问自己两个问题：究竟是**只有一台设备出问题还是所有人都碰上了**呢？出问题之前**最后一个成功的动作**又是什么？这两句往往能直接省掉一半弯路——一个人听不见声音，先查[那台设备的声音设置](/guide/help#sound)；同一个房间里大家都能发文字、却全都听不见彼此，那就直奔媒体网络去查。

::: warning 这几种情况先停手
一旦发现原站数据目录突然变空、根指纹变了、代次往回倒退，或者同一个代次居然冒出两张不同的证书，立刻隔离公网入口、停止所有写入，完整保住现场和站外记录，再按[恢复检查](/hosting/maintenance#three-histories)逐项核对。千万不要重跑 `init`、清空目录、反复补签，也别急着让成员删掉本机身份。
:::

## 启动脚本报错，或服务没起来 {#startup}

切到服务器的 root 终端排查。如果首次启动超时，先耐心等脚本自己退出——哪怕公网暂时连不上，其实**初始化也可能早就完成了**——下面这段只读检查会先扫一遍部署目录里的状态标记，再去查挂载和容器；就算配置文件本身写错了，也能先把关键标记看个清楚。

源码编排用户把本页检查、日志和交接命令里的 `/data/chirp` 替换成实际的 `deploy/` 路径即可；手机上可以横滑查看完整命令。

<<< @/.vitepress/snippets/inspect.sh

先看输出开头扫出来的标记，再对照下表继续查：

- **`FOUND · .initializing`**　就算旁边同时出现了 `root-backup`，也先按[初始化中断](/hosting/maintenance#interrupted)处理。
- **`FOUND · .renew-incomplete`**　让 `app` 继续保持停止，先查清[换证进度](/hosting/renewal#interrupted)。
- **只有 `root-backup` 存在**　说明建站已经完成交接准备，按步骤[取回根备份和口令](/hosting/#backup)，核对无误后分开保管。
- **出现 `SYMLINK` 或本该存在的目录不见了**　先复核当前工作目录和磁盘挂载。`ABSENT` 只代表没找到对应路径，单独少了 `chirp.db-wal` 并不能说明数据库损坏。

| 看到的现象 | 下一步 |
| --- | --- |
| 提示已有容器、卷、旧文件或 `.initializing` | 这是[脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/site.sh)在拦着你，防止把旧站当新站覆写。先查项目名、磁盘挂载和[中断位置](/hosting/maintenance#interrupted)，千万别删卷碰运气 |
| 看不到任何容器 | 核对实际使用的 `compose.yaml` 和项目名（普通站默认 `chirp`），确认镜像有没有拉下来、启动脚本是否曾经执行成功 |
| `app` 一直在重启 | 对照[目录权限](/hosting/operations#paths)排查——应用需要能写数据库、日志和临时附件，并且能读当代私钥和 `livekit.keys`；再检查主机时钟、配置和日志 |
| `STOP · .deploy.lock` 或「另一个发布仍在执行。」 | 说明当前部署命令没抢到文件锁。等另一项任务结束，核对 `flock` 和目录权限后再试；锁文件本身留在目录里很正常，不要删除它 |
| `lock data directory for serve` | 先看报错末尾的具体原因：打不开目录就查挂载和权限；如果是锁被占用了，找出正在使用这份目录的进程，确认真有重复服务后再正常停掉多余的那一份。[取邀请](/hosting/verification#invite)直接用正在跑的容器即可 |
| `unexpected key directory`、`unexpected private key` 或 `unfinished key issuance` | 保持停机，先判定[换证到底有没有提交](/hosting/renewal#interrupted)，切忌看着目录编号猜 |
| 只有 LiveKit 起不来 | 根目录编排会先等 `app` 健康。确认 `app` 没问题后，再查 UDP 7882 有没有被占用、媒体地址是不是还留着占位符、进程能不能读到同一份 `data/keys/livekit.keys` |
| 内置 Nginx 没启动或一直未就绪 | 如果从未创建过这个容器，[先看是不是漏开了内置代理](#add-proxy)；已经创建过则查 `COMPOSE_PROFILES=https` 以及 `app`、LiveKit 的健康状态，再顺着查证书日志、域名解析、443 端口和 `CHIRP_NGINX_HTTP_BIND` 的实际绑定——[HTTP 验证](/hosting/http-01)用 80，[DNS 示例](/hosting/dns-01)用本机 8080 |

### 刚建好站，只有 nginx 不见了 {#add-proxy}

在 `/data/chirp` 下执行 `docker compose --profile https ps -a`，把已停止的容器也一并列出来，再按结果对号入座：

- **能看到 `nginx`，哪怕已经退出**——先去翻[证书和代理日志](#logs)，改好配置后再按改动范围[重试原代理](/hosting/operations#proxy-only)。
- **以前有、现在没了，或者拿不准**——先对照[原项目和挂载](/hosting/verification#mounts)；确认真是旧容器丢了，就按[缺少容器](/hosting/maintenance#missing)处理。
- **新站从头到尾都没创建过 `nginx`**——如果你本来就打算[接入自己的代理](/hosting/existing-nginx#ready)，只有 `app` 和 `livekit` 两项服务本来就够了；只有打算用内置 HTTPS 却漏开了 profile 的新站，才需要跑下面这段补救命令。

::: details 快速部署时漏了 https，怎样只补上内置代理？
1. 确认这是一座按本指南首次建好的 `chirp` 项目，且只用一份根目录 `compose.yaml`。先按[上方检查](#startup)排除初始化或换证中断，确认[根备份已经取走](/hosting/#backup)，同时核对 `app` 和 `livekit` 均健康、镜像、挂载与原域名全部正确。
2. 在原有 `.env` 里补上一行 `COMPOSE_PROFILES=https`，站点地址和其他服务配置保持原样不动。按所选方式核对 [HTTP 验证](/hosting/http-01#prepare)或 [DNS 验证](/hosting/dns-01#credentials)所需的域名、邮箱、验证方式和凭据，并确认 443 及配置的 HTTP 端口没有被占用。
3. 在服务器的 root 终端运行下面一段——它只会拉取并启动 `nginx`，不会重新初始化站点。

<<< @/.vitepress/snippets/first-nginx.sh

等三项服务全都显示 `healthy`，再去[检查公网入口](/hosting/verification#compare-discovery)。如果命令中途退出，先重新列一遍容器；只要 `nginx` 已经建出来了，就按上面第一种情况查日志。
:::

## 日志在哪里 {#logs}

两套编排都特意关闭了 `app` 和 `livekit` 的 Docker 标准输出日志。官方应用镜像会把按天切分的 JSON 日志写进部署目录的 `log/` 里，按香港日期保留当天和前六天。

<<< @/.vitepress/snippets/app-logs.sh

如果服务器上没装香港时区数据，直接看目录列表里的日期挑文件就行。还要留意一种常见情况：应用可能在打开日志文件之前，就因为参数错误、密钥异常或目录权限问题直接退出了——所以查日志前先看一遍启动脚本输出和容器状态，必要时放到隔离环境里复现，千万别在原站目录上硬起第二份应用。

用了内置 HTTPS 的站点，另跑 `cd /data/chirp && docker compose logs --tail=100 nginx` 查代理与证书日志。原始日志只在本机看，不要外传。

::: details 看懂 event 字段
| 事件 | 先看什么 |
| --- | --- |
| `logging.configured`、`http.listening` | 默认 `info` 级别下，分别代表日志系统就绪、服务已经开始监听 |
| `service.failed` | 看 `operation` 字段：`listen` 查端口冲突，`gateway.initialize` 查网关初始化，`serve` 查运行期间报错 |
| `media.cleanup.failed` | 看 `pending`、`failed_checks` 和 `oldest_failure_ms`，排查到 LiveKit 的连接；恢复后日志里会出现 `media.cleanup.recovered` |
| `database.prune.failed`、`database.maintenance.failed` | 查磁盘余量、写权限和[数据库完整性](/hosting/maintenance#readonly-db-check)，查库前记得先停写 |
| `tunnel.cleanup_failed` | 隧道断开时的清理步骤出错，结合退出时间点和数据库状态一起排查 |
:::

## 浏览器能打开，客户端连不上 {#https}

浏览器打得开首页只能说明某台 Web 服务活着——况且内置 HTTPS 在 `/` 返回 404 本就是正常的。真正靠谱的做法是去[外网检查](/hosting/verification#compare-discovery)展开「复制命令，比较上游和公网的发现清单」，注意要用 GET 请求，别用 `curl -I`。要是连上游直连 `/livez` 都没响应，先回头查[容器状态](#startup)和[实际绑定地址](/hosting/verification#mounts)。

1. **`/livez` 是 200，`/healthz` 或发现清单却是 503**——说明进程本身活着，问题出在时钟或证书代次上。先查系统时间、[在线证书有效期](/hosting/renewal#dates)和数据库当前代次；如果证书明明还在有效期内却一直报 503，先停写再[检查数据库副本](/hosting/maintenance#readonly-db-check)。刚做完换证的话，对照[换证指南](/hosting/renewal#resume)确认启动流程。另外，过期前最后 60 秒里即便健康检查还给 200，服务也可能已经签不出新的设备状态证明。
2. **上游正常，公网却返回跳转、网页或不一样的内容**——核对反代证书、域名、路径转发和缓存策略。`/.well-known/chirp/v6` 必须直接返回 `200 application/cbor`，不要试图用 HTTP 跳转去「修正」站点地址。
3. **发现清单完全一致，但隧道连不上**——重点查 `/v6/tunnel` 的 WebSocket 升级配置：HTTP/1.1、`Upgrade` 和 `Connection` 请求头一个不能少，同时按[代理模板](/hosting/existing-nginx#proxy)关掉缓冲、留足长超时，再顺手核对邀请码和根指纹。
4. **个别设备提示校时失败**——在设备上打开系统自动日期与时间，换一张能正常连到网络时间服务的网络再试。客户端允许的最大时钟偏差是 ±2 秒，排查一下设备所在网络能否正常收发 UDP 123；Chirp 服务器这边不需要为此开放新的入站端口。

## 已连接，登录或账号操作失败 {#login}

- **刚批准却进不去**　先核对当初批的是哪一种[申请类型](/hosting/admin-console#approval)：新注册必须在提交申请的原设备上[查看进度、激活并登录](/hosting/verification#activate)；账号恢复则要在申请恢复的设备上登录，登进去之后顺手[检查原设备是否还能用](/guide/devices#recover)。同时看一眼设备状态，确认这个账号是不是刚刚在别处被顶下线了。
- **`409 PROFILE_REQUIRED` 或 `PROFILE_MISMATCH`**　前者是协议声明还没跑完就发来了业务请求，后者多半是声明的格式或内容对不上。先重连试试；如果反复出现，就核对两端版本是不是都支持[同一套约定](/reference/error-codes#profile) `chirp-room-security-v1`。
- **`413 DIRECTORY_LIMIT`**　[授权目录](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go)的硬上限是 2,048 个账号和 8,192 台设备。为了让大家能离线验证拒绝记录，已激活后被封禁的账号和已撤销的设备都会继续留在目录里——也就是说，封禁并不能腾出新名额。除此之外还有[编码大小限制](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/directory.go)，总计 8 MiB，单条和分段也各有上限。
- **`DIRECTORY_INVALID`**　先重连再试；如果每次都稳定复现，就要查收到的目录数据是不是在链路中被截断或格式受损。
- **删除账号时没收到确认**　先别急着清理本机身份。网络恰好在回执前断开时，服务端可能其实已经把账号删掉了——先请管理员查一下账号状态，再按[注销说明](/guide/devices#delete-account)收尾（开发者可以检查成功回执是否为 CBOR `null`）。

## 能登录，进不了房或没声音 {#media}

1. **进不去房间**　依次检查维护开关是否还开着、房间有没有满员，以及密码是不是刚改过。单个房间最多坐 10 人（候场预留也会占位），房主改过密码后需要重新申请进入；如果界面显示正在等候，双方保持在线并查看[房间状态和核验](/guide/rooms-and-friends)即可，不需要提前在房外互加好友。
2. **只有一个人没有声音**　让说话的一端检查麦克风权限、静音键和输入设备，听的一端检查收听开关、输出设备和给对方拉的独立音量；刚换过耳机、切过后台或接过电话后，尤其值得再确认一次。详见[声音设置](/guide/audio-and-profile)。
3. **全员都能发文字，但就是说不了话**　先换一张网络做交叉对照，然后核实 `CHIRP_RTC_NODE_IP`（或 `livekit.yaml` 里的 `rtc.node_ip`）确实填的是媒体服务器的公网 IPv4，并且云安全组、主机防火墙和 NAT 都能双向放行 UDP 7882——默认配置没有 TCP 或 TURN 兜底通道。[查看两条路线](/hosting/operations#ports)

改过媒体地址却没生效？根目录编排需要[让新配置重新生效](/hosting/operations#config)，单纯重启旧容器不会重新读 `.env`；源码编排则核对 `livekit.yaml` 的实际挂载并让 LiveKit 重载。改完从两张不同的外网各说一句，确认双方都能听见才算收工。

::: details 开发者看到 /room/signal 失败
这是跑在隧道内部的[信令接口](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/signal.go)。遇到 `400`，先核对房间编号、入房编号、首帧格式以及 5 秒读取期限（可选请求头 `Chirp-Media-SDK` 只能传一次，取值限 `swift`、`android` 或 `windows`）；`415` 查 `Content-Type` 是不是严格的 `application/vnd.chirp.signal`；`403` 查本次登录和入房授权——要是多人同时撞上 `403`，先回头做[健康检查](#https)，在线证书过期或查不到当前代次也会触发它；`502` 则查应用能不能连上 `livekit:7880`、两边读的是不是同一份凭据。注意切勿把这个接口暴露到外层，求助时也不要贴出信令正文。
:::

## 文件发不出或下载中断 {#files}

| 在哪一步失败 | 怎么判断 |
| --- | --- |
| 刚选文件就提示太大 | 单文件明文上限为 100 MiB，压缩或拆分后再传 |
| 预留阶段收到 `413 ATTACHMENT_QUOTA` | 活动密文上限为每房 512 MiB、全站 4 GiB，记录数上限为每房 256 条、全站 4,096 条（已结束但尚未清理的记录也算数）。由于首个上传票据也在这一步申请，如果容量和记录数都还宽裕，接着查下面那条票据上限 |
| 申请分块票据时收到 `413 ATTACHMENT_QUOTA` | 全站同时保留的未使用票据上限是 4,096 张，等现有票据用掉或过期后再试 |
| 分块 PUT 返回 `400 ATTACHMENT_INVALID` | 对照当前分块应有的长度，核对实际发出的字节数、`Content-Length` 以及 `Content-Type: application/octet-stream`，尤其留意最后一块 |
| 上传分块的 PUT 返回 413 | 逐层检查反代和网关的请求体上限——每个分块最大 1 MiB，官方模板已放行 `1m`，同时确保原始路径、请求体和 `Content-Length` 原样透传 |
| 分块请求返回 404 | 核对原始路径、`Authorization` 以及下载时的 `Range`；下载侧还要确认本次入房资格依然有效、收件状态没变成 `skipped`。每张票据只能用一次，仍可重试时由客户端重新申领新票据 |
| 能看到文件卡片，但下载卡死 | 查磁盘空间、发送方上传进度和[收件状态](/reference/attachments#receipts)。哪怕人还坐在房间里，只要房间事件流 `/room/events` 断了约 6 秒仍没恢复，待收文件也可能被标记跳过；另外整个传输窗口从预留起算只有 15 分钟，上传完成不会重新计时。遇到已跳过、已过期或重进过房间的情况，请发送方核对当前房内成员后重发 |

[附件如何传输](/reference/attachments) · [查询错误码](/reference/error-codes) · [导出诊断包](/reference/chirplog)

如果**需要公开求助**的话，只贴出发生时间与时区、版本号、错误码以及最短复现步骤就够了——千万别附带原始日志、连接码、申请编号、数据库、私钥、恢复文件、口令、分块票据或通话信令。
