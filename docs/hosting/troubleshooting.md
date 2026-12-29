---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: 按故障现象排查 Chirp V6 服务：容器无法启动、目录锁、日志位置、503 发现失败、60 秒过期窗口、候场卡住、UDP 语音无声与附件分块失败。
---

# 故障排查

排查前先定位故障停在哪一层：外层 HTTPS 发现清单、内层后量子 WebSocket 隧道、身份授权快照、LiveKit 7882/UDP 语音流与 1 MiB 附件分块各走独立链路。

::: danger 排查禁忌
**不要**通过重跑 `chirp init`、删除数据库或清空客户端本地身份来“试着修复”连接故障——这会直接破坏单调代次记录或导致原站点身份永久失联。
:::

## 按现象快速定位

| 观察到的现象 | 优先排查路径 |
| --- | --- |
| 找不到容器或启动即退出 | [服务没有启动](#not-running) |
| `docker logs` 查不到 `app` / `livekit` 输出 | [日志在哪里](#where-are-logs) |
| 升级后报 schema 或密钥代次不匹配 | 立即停服，核对 [V6 无就地升级说明](/hosting/) 与 [只读数据库检查](/hosting/maintenance#readonly-db-check) |
| `/livez` 正常，`/healthz` 或发现清单返回 `503` | [网页正常但客户端连不上](#cannot-connect) |
| 进大厅正常，但卡在候场或语音完全无声 | [进不了房或没有声音](#room-and-audio) |
| 文字正常，附件上传或下载失败 | [文件传不动](#attachment-issues) |
| 初始化或证书轮换中途报错退出 | 先做 [中断状态判定](/hosting/maintenance#interrupted-ops)，切勿清空重试 |

## 一、服务没有启动 {#not-running}

在部署目录执行基础核查：

```sh
docker compose ps -a
docker compose config --quiet
ls -ldn data data/keys log
ls -ln data/chirp.db* data/keys/livekit.keys
```

1. **没有容器**：核对是否在正确的 `compose.yaml` 目录与 Compose 项目名（默认 `chirp`）下执行；使用手工部署模板前须先运行一次性 `chirp init`。若原有数据目录空了，先查磁盘挂载，绝不直接重跑初始化。
2. **`app` 反复重启**：
   - 检查 UID/GID `65532:65532` 是否能读取 `data/keys/` 与 `livekit.keys`、写入 `data/`（含 `-wal` / `-shm`）、`log/` 和附件卷。
   - 检查持久化目录是否存在符号链接、权限过宽、主机时钟漂移过大，或当前代次目录缺少 `online.key` 等文件。
   - 若日志或退出报错提示 `unexpected key directory` 或 `unfinished key issuance`，属于残留未完成签发目录，按 [轮换中断处置](/hosting/maintenance#interrupted-ops) 处理。
3. **报 `lock data directory for serve`**：一个数据目录通过 [`cmd/chirp/lock_unix.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/lock_unix.go) 持有排他文件锁，即使更换监听端口也禁止多实例共用同一份库。请查清并正常退出重复进程；**不要为了执行 `chirp invite` 另起一个 `serve` 实例**。
4. **仅 `livekit` 无法启动**：检查 `CHIRP_RTC_NODE_IP` / `livekit.yaml` 中的 `rtc.node_ip` 是否仍为占位符、宿主机 `7882/UDP` 是否被占用、以及 `data/keys/livekit.keys` 挂载与权限（`0600`、`65532:65532`）是否正确。注意 `app` 的健康检查不会连接 LiveKit。

## 二、日志在哪里 {#where-are-logs}

两套官方 Compose 编排都将 `app` 与 `livekit` 的 Docker 日志驱动显式设为 **`logging: { driver: none }`**（避免容器引擎把敏感信令或 SDP 重复落盘），因此 **`docker logs app` 与 `docker logs livekit` 不会返回任何内容**。

服务端按香港时区每天写入 JSON Lines 文件到部署目录下的 `log/`，自动保留当天及前 6 天（共 7 天）：

```sh
ls -lt log/
tail -n 50 "log/chirp-$(TZ=Asia/Hong_Kong date +%F).log"
```

::: tip 日志初始化前报错与内置 Nginx 日志
- 若 `app` 在打开日志文件前就因参数/权限错误退出，错误可能只打印到标准错误流。可在排障期间临时查看前台启动输出，或使用测试环境复现。
- 根目录 `compose.yaml` 的内置 `nginx`（SWAG）容器保留了 `json-file` 驱动，可直接用 `docker compose logs --tail 100 nginx` 查看 ACME 证书签发情况。
:::

### 常见服务端 JSONL `event` 含义

| `event` | 含义与排查方向 |
| --- | --- |
| `logging.configured`、`http.listening` | 默认 `info` 级别启动正常，依次表示日志文件就绪与监听端口已打开 |
| `service.failed` | 查看 `operation` 字段：`listen` 为端口监听失败，`gateway.initialize` 为站点/密钥/网关初始化失败，`serve` 为运行期故障 |
| `media.cleanup.failed` | 检查 `pending`、`failed_checks`、`oldest_failure_ms`（连接 LiveKit 清理残留媒体会话失败，恢复时输出 `media.cleanup.recovered`） |
| `database.prune.failed` / `database.maintenance.failed` | 检查磁盘剩余空间、数据目录写权限与 SQLite 完整性 |
| `tunnel.cleanup_failed` | 内层隧道收尾异常，结合退出时间与数据库状态分析 |

后台周期清理任务会限频打印失败日志；LiveKit 默认仅记录 `error` 级别（错误中仍可能包含 SDP 或临时 ICE 凭据，若在测试站调至 `info` 更会出现媒体别名、IP 与音轨标识，请勿在生产环境长期开启 `info`）。

## 三、网页正常但客户端连不上 {#cannot-connect}

先运行 [直连与公网发现清单对比脚本](/hosting/verification#compare-discovery)（仅用 `GET`，勿用 `curl -I`），按结果分流：

- **`/livez` 为 `200`，但 `/healthz` 或 `/.well-known/chirp/v6` 为 `503`**：核对主机时钟、在线证书是否已到期、以及是否刚执行过 `rotate-online-key` 但尚未重启 `app`（进程不热加载新代次）。
- **直连 `127.0.0.1:18115` 正常，但公网域名返回 `301`/`302`、`404`、`text/html` 或清单内容不一致**：检查 Nginx `server_name`、TLS 证书、是否误配重定向或缓存。V6 客户端**不会跟随发现请求的重定向**，且严格校验响应为 `200 application/cbor`。
- **发现清单一致，但隧道连接失败**：
  1. 核对 Nginx 对 `/v6/tunnel` 是否启用 `proxy_http_version 1.1`、透传 `Upgrade` / `Connection`、关闭 `proxy_buffering` 并设长超时（`3600s`）。
  2. 核对客户端连接码、服务器根指纹、设备时钟与代次；若报站点根或代次冲突，**立刻隔离并按[三段历史核验](/hosting/maintenance#three-histories)排查**。
- **发现清单一致，但隧道建好后立刻报 `409 PROFILE_MISMATCH` 或 `PROFILE_REQUIRED`**：客户端与服务端处于不同代次协议（`schema 102` 要求首包锁定 `chirp-room-security-v1`）。请将两端升级到匹配的新版本。
- **自助删除账号提示「未收到删除确认」**：客户端要求 `/account/delete` 成功时收到精确的 CBOR `null` 回执；若服务端尚未升级到 `2026.12.26+`（旧网关返回空映射 `{}`）或请求途中网络中断，客户端会保留本机身份并关闭自动登录，请先升级网关或联系管理员核实账号状态再决定是否重试。
- **能连站点，但登录、拉取目录或刷新授权失败**：
  1. 检查申请是否已批准、是否在原申请设备完成首次激活、账号/设备是否已被封禁、撤销或自助删除，或已被同账号另一台设备顶号接管。
  2. 若报 `413 DIRECTORY_LIMIT` 或 `DIRECTORY_INVALID`，检查全站授权目录是否超出流控上限（`> 2048` 账号 / `8192` 设备 / `8 MiB`）或存在代理异常截断。
  3. 检查内层在线证书剩余有效期：进入**过期前最后 60 秒**时，即使 `/healthz` 仍为 `200`，在线签发器也已无法签出完整 60 秒有效期的设备授权快照，须尽快执行[离线证书轮换](/hosting/maintenance#rotate-online-key)。

## 四、进不了房或没有声音 {#room-and-audio}

1. **升级或换证后全员进不了房**：管理员打开「空间管理 → 维护窗口」确认维护是否已手动结束（倒计时归零和重启均不会自动解除维护）。
2. **有人能聊，但某位成员一直卡在候场（`checking` / `queued`）**：
   - 检查房间是否已占满 `10` 个名额（含候场占位）、房间密码是否刚被修改（改密会清空旧候场预留）。
   - 检查双向通信资格状态：`chirp-room-security-v1` 不再要求房外先核验好友，但如果某一方设备授权过期（`unavailable`）、已被封禁/撤销或本地固定身份冲突（`blocked`），服务端仍会阻止合入新群组。
3. **已显示「端到端加密已就绪」，但听不到声音**：
   - 确认发言方处于开麦状态且系统已授予麦克风权限（注意桌面关主窗、Android 锁屏/切外设会静音，而 iOS 锁屏保持开麦、来电或被抢麦会自动离房）；接收方已开启收听并选中正确的输出设备。
   - 若刚从绿标房降级为「安全等级受限」，上行音频会被短暂暂挡至多 `300 ms` 待降级警告起播，随后自动恢复正常发送。
   - 若仅某一路无声，可展开该成员音量面板中的「本机语音接收」查看最近验帧时间，或结合客户端导出的 [`.chirplog` 诊断包](/reference/chirplog) 排查。
4. **全员语音均无法建立（登录和文字都正常）**：
   - 若 `/room/signal` 返回 **`400`**，检查客户端与网关是否同步升级（`2026.12.26+` 客户端会携带 `Chirp-Media-SDK: swift | android | windows`，未升级的旧网关不识别该请求头会直接返回 `400`）。
   - 检查 `app` 能否经 Compose 内网解析并访问 `livekit:7880`。
   - 检查 `app` 与 `livekit` 挂载的 `data/keys/livekit.keys` 是否完全一致。
   - 检查 `CHIRP_RTC_NODE_IP` / `rtc.node_ip` 是否为真实可达公网 IPv4，以及安全组、主机防火墙与 NAT 是否放行 **双向 `7882/UDP`** 且内外端口一致（默认配置关闭 TCP/TURN 回退）。

## 五、文件传不动 {#attachment-issues}

- **返回 `413` 或仅大于 1 MiB 的文件失败**：排查客户端到 `app` 沿途**每一级**反代或 WAF 的请求体上限；单次外层分块最大 `1 MiB`（Nginx 模板为 `client_max_body_size 1m`），并须透传精确 `Content-Length`、原始路径、请求体与下载续传所需的 `Range` 头。
- **返回 `404`、鉴权失败或传输中断**：核对 Nginx 是否严格透传 `Authorization: Bearer` 与 `/v6/transfers/{64-hex}/chunks/{index}`，确认成员仍在房内且处于原始发送名单中。每个分块票据**仅限单次使用**，重试时由客户端重新向隧道申请新票据。
- **能看到文件卡片却无法下完**：确认发送方仍在上传且未取消、接收端未错过加密文件描述、本地磁盘剩余空间充足，以及未超过服务端配额（单文件 `100 MiB`、单发送者 `512 MiB`、单房 `1 GiB`、全站 `4 GiB`）。**每个传输自首次预留起固定 15 分钟到期，上传完成不会重置倒计时。**

---

::: tip 提交问题报告前的脱敏检查
求助或提交 Issue 时，请附上脱敏后的时间戳、客户端与服务端版本、错误码与最短复现步骤。导出客户端 [`.chirplog`](/reference/chirplog) 前请先核查，**切勿附带**真实连接码、申请编号、原始 `chirp.db`、私钥、`.chirpkey` / `.chirproot`、口令、分块票据或完整 WebRTC 信令。
:::

**参考源码**：[`cmd/chirp/lock_unix.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/lock_unix.go) · [`internal/logging/daily.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go) · [`internal/logging/failure.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/failure.go) · [`Client/apple/Shared/ClientError.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift)
