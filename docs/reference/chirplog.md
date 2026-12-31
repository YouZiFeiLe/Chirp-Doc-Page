---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "在 Mac、iPhone、iPad、Android 和 Windows 上录制并导出诊断日志，在本地用 SQLite 读懂 .chirplog，排查连接、登录、麦克风、音频切换与传输异常。"
---

# 导出和阅读诊断日志

朋友说「听不见你说话」时，先顺手查一遍[麦克风和输出设备](/guide/help#sound)。如果问题总是在切换耳机或特定操作后稳定复现，可以临时打开诊断记录，让 Chirp 把故障前后的状态变化记下来，而**完全不需要录制任何通话语音或聊天内容**即可协助定位根因。

[开启和导出](#export) · [读两段示例](#examples) · [在本机查询](#sql) · [按现象找事件](#events) · [保留和清理](#retention) · [查服务器](#server)

## 只记录一次复现过程 {#export}

1. 先记下当前的时间、时区、设备型号和应用版本。为了保护隐私，各端客户端默认都关闭了诊断记录；还没登录也能直接从「设置」进入，登录后则按下方入口打开。
2. 打开记录开关，完整复现一次问题，并**务必等操作结束或界面弹出错误提示后再关掉记录**以免漏掉最终结果。如果是在排查 Windows 语音问题，建议多留出一个统计周期（约 5 秒）让汇总落盘。关闭开关并不会清空已写好的事件，但关得太急容易漏掉尚未写完的状态。
3. 把日志导出到只有你自己能访问的文件夹。请留意，`.chirplog` 是一份**未加密的 SQLite 数据库**文件，里面可能混合记录了这台设备上不同账号的操作痕迹。求助前请先在本地浏览一遍，只摘录与问题相关的几行发出去即可。

| 客户端 | 登录后的入口 | 记录开关与导出按钮 |
| --- | --- | --- |
| Mac | 账号设置 → 日志管理 | 记录客户端日志 → 导出日志 |
| iPhone、iPad | 我的 → 日志管理 | 记录客户端日志 → 导出日志 |
| Android | 我的 → 诊断日志 | 记录诊断日志 → 导出日志 |
| Windows | 系统设置 → 日志管理 | 记录客户端日志 → 导出到文件夹 |

<ClientShot screen="mac-settings" alt="Mac 登录前的设置窗口，外观下方有日志管理和许可声明" caption="还没连上站点也能查。Mac 登录窗口右上角点「设置」，在「外观」下方找「日志管理」。" />

在 Android 设备上，如果选中的保存位置无法保留 `.chirplog` 后缀，可以换一个目录，或直接点「保存到本机“下载”文件夹」。排查完毕后，记得清理下载目录以及可能产生的云端同步副本。

## 排查故障，先看哪一行？ {#examples}

下面展示了两份来自**隔离测试**的日志片段，按同一个记录段内的 `seq` 从小到大排序，并隐去了真实时间戳与随机段号。切换到 Windows 标签页，可以看到一种很常见的情况：故障确实留下了事件记录，但并没有附带错误码。

<ChirpLogDiagram />

第一份样本取自 [Apple 登录前测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ClientLogTests.swift)；第二份则是在 Mac 上通过 [Windows 引擎日志接口](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/log_actions.go)写入的模拟采集、播放与另存事件。其中的统计数字均属测试输入，不能用来衡量真实硬件性能。

## 在自己的电脑上查看 {#sql}

先在电脑上准备好 [SQLite 命令行工具](https://www.sqlite.org/cli.html)。打开终端或 PowerShell，进入存放导出副本的目录，把下面的示例文件名替换成你的实际文件名后运行，注意保留路径两端的引号。手机端浏览时可以横向滑动查看完整命令，或直接点「复制」取整段。

```sh
sqlite3 -readonly -header -column "./sample.chirplog"
```

看到 `sqlite>` 提示符后，在同一个窗口里顺次粘贴下方的 SQL 语句即可。第一步先做格式校验：正常应返回 `1128813136` 和 `1`。如果数值对不上，请先停下来核对文件本身。需要说明的是，这两个标记只能识别文件格式，并不能用来验证文件来源。

<<< @/.vitepress/snippets/log-format.sql

### 核对版本，分清连接和登录 {#session}

<<< @/.vitepress/snippets/log-session.sql

第一组查询会列出最近 5 条环境记录。手动开启记录时可以留意 `settings.recordingEnabled`；Windows 和 Android 若在开启记录的状态下重启应用，新开的记录段会记入 `application.launch`。排查时按复现时间与 `segment` 对号入座即可。Apple 端会记录平台、系统及可获取的应用版本，Android 和 Windows 还会一并给出 `protocol` 与 `profile`。

有时起始行可能已经因滚动清理而过期，在开启记录期间点击清空日志也会另起一段。如果找不到当前记录段对应的环境行，最稳妥的做法是先关掉记录再重新打开，完整复现一次。

第二组查询按时间倒序展示最近 20 条连接与登录事件。值得留意的是，`connect` 成功只代表链路打通，随后的 `login` 仍可能因为[等待审批或本机身份异常](/guide/help#login)而失败。另外，Windows 客户端通常只在命令返回时记下结果，看不到单独的 `started` 行属于正常现象。

### 查最近的失败和遗漏 {#failures}

这条查询横跨 12 张事件表，汇总最近 50 条失败记录、错误码、采集与播放故障以及队列溢出提示。排查上下文时，用 `segment` 和 `seq` 到其他表里对齐先后顺序即可。如果发生队列溢出，`omitted` 列的 JSON 中会通过 `count` 告知省略了多少条事件。看到具体的 `error_code`，可以直接去[客户端错误码查询](/reference/error-codes)对照含义；某一列为空，只代表这次事件没有记录对应字段。

<<< @/.vitepress/snippets/log-errors.sql

### 换耳机时发生了什么？ {#output}

音频设备切换引发的问题往往不会抛出错误码，因此最好直接按你记下的复现时间点来检索。Apple 端手动切换输入或输出时，重点看 `selectInput`、`selectOutput` 和 `preferOutput`；Windows 端的 `deviceChanged` 会记下设备重置异常，同时还要结合紧随其后的采集和播放事件，才能确认切换是否真正生效；Android 端在通话中则查看 `call` 表的 `lifecycle` 事件，确认 `details` 里的 `event` 是否为 `audioRouteChanged`。

<<< @/.vitepress/snippets/log-output.sql

### 看语音收发统计 {#voice}

[Windows 语音统计](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/voice_diagnostics.go)大约每 5 秒汇总一次，通话结束时也会触发一次收尾汇总，只有采集到样本或计数大于 0 的指标才会入库。如果想看到通话最后一段的统计，请等通话彻底结束、汇总落盘之后再关闭记录并导出。

<<< @/.vitepress/snippets/log-voice.sql

**发送方向**　`voicePayloadTooLarge` 中的 `count` 表示本机因为单帧体积超限而主动跳过发送的次数。

**接收方向**　`voiceDecrypt` 中的 `frames` 统计了所有纳入计时的解密尝试（包含失败的尝试），`total_ns` 与 `max_ns` 均以纳秒为单位。`voiceDropsWhileStaged` 记录的是准备下一轮密钥期间出现的一部分接收失败，提前抵达的帧或重复帧都可能被算进去，而在网络途中就已丢失、根本没到达这一层的包并不会计入。因此**不要拿这个数字去推算网络丢包率**以免误判。

### Android 为什么没能开麦？ {#mic}

在 Android 上，应用拒绝开启麦克风时，具体原因可能只记录在 `microphone` 事件的 `details` 字段里，单凭失败标记去筛查很容易漏掉。下面这条查询会取出最近 50 条相关记录；如果没找到你点按麦克风的那一刻，把 `WHERE` 那一行改成 `WHERE event = 'microphone'` 再查一遍即可。

<<< @/.vitepress/snippets/log-mic.sql

### Windows 另存的聊天附件成功了吗？ {#save}

另存附件时，`prepareExport` 会在弹出目录选择框之前就先写入；如果你中途取消了选择，后面便不会出现 `exportAttachment`。按时间和序号定位同一次操作，只要看到 `exportAttachment` 的 `outcome` 为 `succeeded`，就能放心地去所选目录里找原件。另外，`settings.exportLogs` 对应的是导出诊断日志本身，与另存附件无关；且 Windows 只有在记录开启时才会在导出完成后写入这条结果，因此你刚刚导出的那份文件里自然看不到本次导出记录。

<<< @/.vitepress/snippets/log-save.sql

查完后输入 `.quit` 并回车即可退出。出于隐私安全考虑，请勿将 `.chirplog` 文件上传到任何在线 SQLite 查看器。

## 按现象找事件 {#events}

| 遇到的现象 | 优先查看的位置 |
| --- | --- |
| 换耳机后突然听不到声音 | [查看输入与输出变化](#output)，按复现时间与记录段排查，不要只盯着报错行 |
| Android 点开麦没有反应 | [查看开麦记录](#mic)。当 `details` 中出现 `action=rejected` 时直接看 `reason`；`open` 表示应用受理了请求，`captured` 才说明本机已实际采集到声音，发送链路则可继续跟踪 `microphoneSender` |
| Windows 找不到另存的聊天附件 | [查看保存结果](#save)，确认是否留有 `exportAttachment` 成功记录，再去所选目录核对 |
| 文件传到一半卡住或中断 | 对照 `attachment` 表的整体传输状态，以及 `network` 表中的 `uploadChunk`、`downloadChunk`；单个分块失败后往往会自动重试成功 |
| 启动时没弹出更新提醒 | 自动检查失败可能记录为 `network.automaticUpdateCheck`。官网直装的 macOS 版最多尝试 4 次，Windows 与 Android 最多尝试 3 次；只有在开启记录且全部重试均失败时才会记下一条失败。没看到这条记录，并不能直接证明当前已是最新版 |
| 日志中间缺了一段 | 查看 `application.storageOverflow` 中的 `details.count`，它标明了待写队列里省略的事件条数；同时也请排查是否中途关闭过开关、清理过日志或发生过应用异常退出 |

表格中形如 `network.connect` 的写法，意指 `network` 表中名为 `connect` 的事件。`time_ms` 为 Unix 毫秒时间戳，上述查询已将其统一格式化为 UTC 时间；`duration_us` 则以微秒计。在同一个 `segment` 内可以放心跨表用 `seq` 排序，不同记录段之间的序号允许重复。

## 记录会留多久？ {#retention}

客户端按 UTC 小时分桶存储诊断事件，导出时会截取本机当前时间往前 **24 小时**内依然留存的记录。设备休眠、系统时钟回调、手动清理或磁盘写入失败，都会影响实际可导出的时间跨度。当内存中的待写队列超过 2048 条时，系统会自动把最早的 512 条折叠成一条遗漏提示，以免拖慢主流程。

这套诊断机制在设计上刻意避开了敏感内容：它**不保存**消息正文、通话录音、账号标识或加密密钥。不过，即使你离开房间后聊天记录已经清空，诸如「何时发过消息」「何时切换过音频设备」这类时间线线索仍可能留在日志里。同时，日志本身不带用户签名，不能作为某人说过某句话的凭证。

在应用内点击「清除日志」，会一并清空这台设备上**所有账号**的本地诊断记录；此前已经导出的 `.chirplog` 文件、发给他人排查的副本以及备份文件，则需要你自己单独清理。

## 管理员查哪里？ {#server}

官方容器镜像会按香港日期把服务端应用日志写入 `log/chirp-YYYY-MM-DD.log`，常规轮转清理会保留当天以及此前 6 天共七份文件。将服务端日志与客户端导出的 UTC 时间线比对时，记得先统一换算到同一时区。仓库自带的 Compose 配置默认关闭了应用与 LiveKit 的 Docker 标准输出日志，具体排查命令见[查看服务器日志](/hosting/troubleshooting#logs)。

最后提醒一句：客户端里的日志开关并不会影响反向代理或其他外围监控的记录。对外分享排查片段前，请先检查并剔除完整 URL、IP 地址和临时凭据，切勿直接粘贴原始信令数据。更多边界说明可参阅[隐私说明](/privacy)。

[Apple 记录器](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientLog.swift) · [Android 事件表](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/data/LogEvent.kt) · [Windows 队列](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/journal.go) · [站点日志](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/logging/daily.go)
