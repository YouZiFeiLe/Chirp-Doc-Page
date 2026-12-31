---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:21:07+08:00'
description: "怎样在 Mac、iPhone、iPad、Android 和 Windows 上录一小段诊断日志，读懂 .chirplog，区分连接、登录、话筒和传输问题。"
---

# 导出和阅读诊断日志

朋友说「听不见」，先看[麦克风和输出设备](/guide/help#sound)。如果每次换耳机都会重现，可以让 Chirp 记下换耳机前后发生了什么。**不用录下通话内容。**

[开启和导出](#export) · [读两段示例](#examples) · [在本机查询](#sql) · [按现象找事件](#events) · [保留和清理](#retention) · [查服务器](#server)

## 只记录一次复现过程 {#export}

1. 记下时间、时区、设备和应用版本。客户端默认不开启诊断记录。登录前就能从「设置」进入，登录后按下表找入口。
2. 打开记录，复现一次，**等操作完成或看到错误提示再关闭**。查 Windows 语音时，留出一个统计周期（约 5 秒）。关掉记录不会清空已有事件，关得太早却可能漏掉结果。
3. 导出到自己控制的文件夹。`.chirplog` 是**未加密的 SQLite 数据库**，可能包含这台设备上不同账号的操作。先检查内容，求助时只摘录需要的几行。

| 客户端 | 登录后的入口 | 记录开关与导出按钮 |
| --- | --- | --- |
| Mac | 账号设置 → 日志管理 | 记录客户端日志 → 导出日志 |
| iPhone、iPad | 我的 → 日志管理 | 记录客户端日志 → 导出日志 |
| Android | 我的 → 诊断日志 | 记录诊断日志 → 导出日志 |
| Windows | 系统设置 → 日志管理 | 记录客户端日志 → 导出到文件夹 |

<ClientShot screen="mac-settings" alt="Mac 登录前的设置窗口，外观下方有日志管理和许可声明" caption="还没连上站点也能查。Mac 登录窗口右上角点「设置」，在「外观」下方找「日志管理」。" />

Android 上如果保存位置不能保留 `.chirplog` 后缀，可以换一个位置，或点「保存到本机“下载”文件夹」。用完记得检查下载目录和云端副本。

## 排查故障，先看哪一行？ {#examples}

下面是两份**隔离测试**的导出片段。按同一记录段内的 `seq` 从小到大排列，省略了时间和随机段号。切换到 Windows 可以看到只有事件名、没有错误码的故障。

<ChirpLogDiagram />

第一份来自 [Apple 登录前测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ClientLogTests.swift)。第二份用 [Windows 引擎的日志接口](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/log_actions.go)在 Mac 上写入模拟的采集、播放和另存事件。统计值是测试输入，不能用来判断设备性能。

## 在自己的电脑上查看 {#sql}

准备 [SQLite 命令行工具](https://www.sqlite.org/cli.html)。在终端或 PowerShell 里进入存放自己导出副本的文件夹，替换文件名后执行。保留文件名两边的引号。手机上可横滑看完命令，点「复制」可取整段。

```sh
sqlite3 -readonly -header -column "./sample.chirplog"
```

出现 `sqlite>` 后，在同一个窗口依次粘贴下面的 SQL。先检查格式。两项值应为 `1128813136` 和 `1`。如果不同，就停在这里。它们只能识别格式，不能证明文件来源。

<<< @/.vitepress/snippets/log-format.sql

### 核对版本，分清连接和登录 {#session}

<<< @/.vitepress/snippets/log-session.sql

第一组结果列出最近五条环境记录。手动打开记录时看 `settings.recordingEnabled`。Windows 和 Android 保持记录开启、重启应用后，新记录段看 `application.launch`。按复现时间和 `segment` 匹配。Apple 能记录平台、系统和可取得的应用版本。Android 和 Windows 还可看到 `protocol`、`profile`。

起始行可能已经过期。开着记录清空日志，也会另起一段。找不到同一段的环境信息时，可先关掉记录再开启，重新操作一次。

第二组按时间倒序显示最近 20 条连接与登录记录。`connect` 成功后，`login` 仍可能因为[等待审批或本机身份问题](/guide/help#login)失败。Windows 命令通常只记返回结果，不必先找一行 `started`。

### 查最近的失败和遗漏 {#failures}

查询覆盖 12 张事件表，列出最近 50 条匹配的失败、错误码、采集与播放故障或队列溢出。按 `segment` 和 `seq` 与其他表对照。队列溢出时，`omitted` 列的 JSON 里有 `count`，表示省略了多少条。找到 `error_code` 可以[查询客户端提示](/reference/error-codes)。列为空，只表示这次没有记录相应的值。

<<< @/.vitepress/snippets/log-errors.sql

### 换耳机时发生了什么？ {#output}

换了设备也可能没有错误码。按复现时间看下面的记录。Apple 手动选输入或输出时看 `selectInput`、`selectOutput`、`preferOutput`。Windows 的 `deviceChanged` 也会记录重置异常，还要对照之后的采集和播放记录才能判断是否切换成功。Android 通话中看 `call` 表的 `lifecycle` 事件，核对 `details` 中的 `event` 是否为 `audioRouteChanged`。

<<< @/.vitepress/snippets/log-output.sql

### 看语音收发统计 {#voice}

[Windows 的语音统计](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/voice_diagnostics.go)约每 5 秒汇总一次，通话结束时也会汇总。只有取到样本或计数为正的项目才有记录。如果想看最后一段，保持记录直到通话结束、汇总写入，再关闭并导出。

<<< @/.vitepress/snippets/log-voice.sql

**发送**　`voicePayloadTooLarge` 的 `count` 是本机因帧太大而跳过发送的次数。

**接收**　`voiceDecrypt` 的 `frames` 是计时的解密尝试次数，包含失败的尝试，`total_ns` 和 `max_ns` 以纳秒计。`voiceDropsWhileStaged` 是准备下一轮密钥时记录的一部分接收失败。提前到达或重复的帧都可能计入，没到达这层的帧不会计入。**不能用这个数计算网络丢包率。**

### Android 为什么没能开麦？ {#mic}

应用拒绝开麦时，原因可能只写在 `microphone` 的 `details` 里。只查失败标记会错过它。下面取最近 50 条相关记录。如果没看到点按的那一刻，把 `WHERE` 那一行换成 `WHERE event = 'microphone'` 再查。

<<< @/.vitepress/snippets/log-mic.sql

### Windows 另存的聊天附件成功了吗？ {#save}

`prepareExport` 在选择目录之前就会出现。中途取消选择，可能没有后面的 `exportAttachment`。按时间和序号找同一次操作，后者的 `outcome` 为 `succeeded` 时再到所选目录找原件。`settings.exportLogs` 指导出日志，和另存附件无关。只有开着记录，Windows 才会在导出结束后写入结果，所以刚导出的文件里找不到这次的结果。

<<< @/.vitepress/snippets/log-save.sql

看完输入 `.quit` 回车。请勿把文件交给在线 SQLite 查看器。

## 按现象找事件 {#events}

| 现象 | 去哪里看 |
| --- | --- |
| 换耳机后听不到 | [查输入与输出变化](#output)。对照复现时间和记录段，别只找失败行 |
| Android 点开麦没有反应 | [查开麦记录](#mic)。`details` 里 `action=rejected` 时查 `reason`。`open` 表示应用接受了请求，`captured` 才确认本机采集。`microphoneSender` 可继续跟踪发送状态 |
| Windows 上找不到另存的聊天附件 | [查保存结果](#save)，看有没有 `exportAttachment`，再去所选目录核对 |
| 文件传到一半停了 | 对照 `attachment` 表的传输和 `network` 表的 `uploadChunk`、`downloadChunk`。一个分块失败后可能重试成功 |
| 启动时没看到更新提醒 | 自动检查失败可记为 `network.automaticUpdateCheck`。官网下载的 macOS 版最多尝试四次，Windows 和 Android 最多三次。全部失败且记录已开启时，只记一次失败。没有这条记录不能证明版本最新 |
| 日志少了一段 | `application.storageOverflow` 的 `details.count` 表示待写队列中省略的条数。也要考虑记录开关、清理和应用中断 |

表中 `network.connect` 这样的写法表示 `network` 表里名为 `connect` 的事件。`time_ms` 是 Unix 毫秒时间，查询结果标成 UTC。`duration_us` 以微秒计。同一个 `segment` 内可跨表比较 `seq`。不同段的序号可能相同。

## 记录会留多久？ {#retention}

客户端按 UTC 小时存放，导出时取本机当前时间往回 **24 小时**内仍在的记录。挂起、时钟变化、清理或写入失败都会影响实际留存。队列超过 2048 条时，最早的 512 条会合并成一条遗漏提示。

这套日志不保存消息正文、录音、账号标识或密钥。即使离开房间后聊天已清空，某时发过消息、何时换过设备等线索仍可能留在记录里。日志没有用户签名，也不能证明某个人说过什么。

点「清除日志」会影响这台设备上**所有账号**的应用内日志。导出的文件、发出去的副本和备份要另行处理。

## 管理员查哪里？ {#server}

官方镜像把应用日志按香港日期写入 `log/chirp-YYYY-MM-DD.log`，正常清理保留当天和前六天。与客户端 UTC 时间对照时，先换算到同一时区。仓库的 Compose 配置关闭了应用与 LiveKit 的 Docker 日志记录。[查看服务器日志命令](/hosting/troubleshooting#logs)

客户端的记录开关不会关闭反向代理或其他监控。分享前检查完整 URL、地址和临时凭据，别直接贴原始信令。另见[隐私说明](/privacy)。

[Apple 记录器](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientLog.swift) · [Android 事件表](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/LogEvent.kt) · [Windows 队列](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/journal.go) · [站点日志](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go)
