---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: Chirp V6 客户端诊断日志（.chirplog）12 表结构、24 小时 UTC 分片与溢出折叠、只读 sqlite3 排查查询，以及服务端每日 JSONL 日志与 logging driver none 规范。
---

# 诊断日志与 `.chirplog`

Chirp V6 的诊断体系严格区分**客户端默认关闭的 12 表 `.chirplog` 诊断库**与**服务端每日滚动的 JSONL 日志**。两端均以“不记录消息正文、密钥、音频或密码”为基线，但时间线、操作顺序与网络参数仍具隐私敏感性，**切勿将未脱敏日志直接发往公开讨论区**。

<ChirpLogDiagram />

## 客户端 `.chirplog`：开启、导出与生命周期

- **默认关闭、全账号生效**：开启、导出和清除均覆盖该设备上本应用的全部本地账号。未登录前可在登录页右上角「设置」中开启（排查连接故障必须在输入连接码前开启，过去事件无法补录）；登录后在「我的 / 账号与设置 → 日志管理」操作。
- **UTC 小时分片与 24 小时滚动**：应用在本地排除备份目录（Apple：`Application Support/Chirp/ClientLogs`；Windows：`%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1` 对应日志目录；Android：应用私有目录）按 **UTC 小时** 切分 SQLite 分库，启动、每分钟与导出时自动回收超过 24 小时的旧记录，启用 `PRAGMA secure_delete`。
- **导出为未加密 SQLite**：点击「导出日志」会抓取当前时刻回溯 24 小时的记录生成未加密的 `<平台>_YYYY-MM-DD_HHMMSSZ.chirplog`（UTC 时间），**应用绝不自动上传**。注意「清空本机所有账号数据」**不会**清除客户端日志；排查完毕后需单独点「清除日志」并手动删除导出副本。
- **队列防爆与 `storageOverflow`**：当异步批量写入队列攒满 **`2048` 行** 时，再写入新行会把最早的 **`512` 行** 折叠为一条 `application.storageOverflow` 记录（在 `details.count` 中累计省略行数），确保高负载下不阻塞通话；其中 `application.recordingEnabled` 事件会记录本次环境的 `protocol=6` 与 `profile=chirp-room-security-v1` 等非敏感协议元信息。

### 12 张固定白名单类别表与统一列

所有表均采用统一 9 列（`time_ms`、`segment`、`seq`、`event`、`outcome`、`error_code`、`http_status`、`duration_us`、`details`），类别固定为：

`application` · `navigation` · `account` · `identity` · `network` · `room` · `call` · `audio` · `crypto` · `chat` · `attachment` · `settings`

| 常见故障排查目标 | 重点查询的表与事件 | 解读要点 |
| --- | --- | --- |
| 连接 / 登录失败 | `network.connect`、`account.login` | 区分 `connect` 成功但 `login` 返回 `REGISTRATION_PENDING` 等状态 |
| 文字发不出 | `chat.compose`、`chat.sendMessage` | 离房清聊天后日志仍保留操作事件；发送成功不代表对方已读 |
| 文件卡顿或导出 | `attachment.upload/download/exportAttachment`、`network.uploadChunk/downloadChunk` | 单次传输含多次分块重试，单块失败不代表整文件失败 |
| 麦克风异常 | `audio.captureInitialized`、`audio.captureFailed` | 查看 `details` 中的采样率、声道数与降噪预设 |
| 换钥期声音断续 | `crypto.voiceDecrypt`、`crypto.voiceDropsWhileStaged` | `voiceDecrypt` 统计纳秒级 `total_ns` / `max_ns`；`voiceDropsWhileStaged` 统计准备下一轮期间进入原生逐帧层的接收失败尝试（含早到新轮包或重复包，**不可直接等同于网络丢包率**） |
| 日志出现空窗 | `application.storageOverflow` | 检查 `details.count` 中因队列溢出省略的条数 |

## 本机安全只读查询 `.chirplog`

查看导出的 `.chirplog`（特别是分析他人提交的文件）时，务必在受控环境使用 **`-readonly`** 并显式开启 `PRAGMA query_only=ON; PRAGMA trusted_schema=OFF;`，禁止加载扩展或执行外来脚本。

**1. 校验魔数与版本**（必须依次输出 `1128813136` 即 ASCII `CHRP` 和 `1`，不符立即停止）：

```sh
sqlite3 -readonly "./sample.chirplog" <<'SQL'
PRAGMA query_only=ON;
PRAGMA trusted_schema=OFF;
PRAGMA application_id;
PRAGMA user_version;
SQL
```

**2. 跨 12 张表检索最近 50 条失败、错误码或队列溢出记录**：

```sh
sqlite3 -readonly -header -column "./sample.chirplog" <<'SQL'
PRAGMA query_only=ON;
PRAGMA trusted_schema=OFF;
WITH events AS (
  SELECT 'application' AS source, * FROM application
  UNION ALL SELECT 'navigation', * FROM navigation
  UNION ALL SELECT 'account', * FROM account
  UNION ALL SELECT 'identity', * FROM identity
  UNION ALL SELECT 'network', * FROM network
  UNION ALL SELECT 'room', * FROM room
  UNION ALL SELECT 'call', * FROM call
  UNION ALL SELECT 'audio', * FROM audio
  UNION ALL SELECT 'crypto', * FROM crypto
  UNION ALL SELECT 'chat', * FROM chat
  UNION ALL SELECT 'attachment', * FROM attachment
  UNION ALL SELECT 'settings', * FROM settings
)
SELECT strftime('%Y-%m-%dT%H:%M:%fZ', time_ms/1000.0, 'unixepoch') AS utc,
       source, event, outcome, error_code, http_status, duration_us,
       CASE WHEN event='storageOverflow' THEN details END AS overflow
FROM events
WHERE outcome='failed' OR error_code IS NOT NULL OR event='storageOverflow'
ORDER BY time_ms DESC, segment, seq DESC LIMIT 50;
SQL
```

## 服务端与基础设施日志规范

| 组件 | 存放位置与隐私策略 |
| --- | --- |
| **Go 核心服务 (`app`)** | Docker Compose 显式设置 **`logging: { driver: none }`**（`docker logs app` 无内容）；应用按香港时区写入部署目录 `log/chirp-YYYY-MM-DD.log`（JSONL，`CHIRP_LOG_LEVEL` 默认 `info`），自动保留**当天及前 6 天共 7 天** |
| **LiveKit (`livekit`)** | Docker 日志驱动同为 **`none`**；配置默认 `level: error`。注意即便 `error` 级仍可能含 SDP 与临时 ICE 凭据，切勿在生产环境长期开启 `info` |
| **反向代理（Nginx / SWAG）** | 官方配置模板均已关闭访问日志（`access_log off`）；如使用前置 WAF / CDN / 集中日志系统，须确认未采集传输 URL、Authorization Bearer 票据、连接码或请求正文 |

---

**参考源码**：[`Client/apple/Shared/ClientLog.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientLog.swift) · [`Client/apple/Shared/ChirpLogStore.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ChirpLogStore.swift) · [`Client/windows/engine/journal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/journal.go) · [`internal/logging/daily.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go)
