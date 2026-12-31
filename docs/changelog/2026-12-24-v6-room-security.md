---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2027-01-01T02:13:57+08:00'
search: false
description: "历史记录。这是一次源码预览。朋友们可以先在房间里通话，再逐台核验设备。成员不变时，定时换钥引起的通话停顿也更少了。"
---

# 2026.12.24.B1-alpha · 在房间里核验设备

这是一次源码预览。朋友们可以先在房间里通话，再逐台核验设备。成员不变时，定时换钥引起的通话停顿也更少了。

::: info 历史记录
以下行为和版本号仅对应当时的源码。[查阅当前版本](/changelog/) · [安装客户端](/guide/clients) · [搭建新站](/hosting/)
:::

> **Release 版本号**：[`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha)（已发布 · Source Preview 源码预览版 · 2026-12-24 · **破坏性更新**）
> **上游源码基线**：[`YouZiFeiLe/Chirp @ bc5aacf`](https://github.com/YouZiFeiLe/Chirp/commit/bc5aacfd4771690644fb52c205fda297b09fe496)

这次源码预览启用了 `schema 102` 和 `chirp-room-security-v1`。当时的服务端与客户端需要配套更新。安装包的实际发布情况请查[下载页](https://getchirp.youzifeile.com/)。

## 一、房间安全 v1（`chirp-room-security-v1`） {#security}

- **应用协议首包硬锁定**：每条新内层 TLS 1.3 隧道必须先发 32 字节确定性 CBOR `POST /session/profile` 声明 `chirp-room-security-v1` 并校验原样回显，杜绝新旧客户端静默混连。
- **有界流式授权目录（`POST /status/targets`）**：取代单包上限约 97 个账号的旧目标列表，改用有限 `application/cbor-seq` 分块流（单块 ≤ 32 台设备、≤ 4096 B、总量 ≤ 8 MiB、最多 2,048 账号 / 8,192 设备 / 2,304 块、12s 超时），严格校验 `kind="end"` 与干净 EOF 防截断。
- **信任库 v1（容量提升约 15.7 倍）**：将每个账号的重复 2592B 根公钥收敛为 48 字节 `root_hash`，明文上限扩大至 `262,080 B`（单设备账号容量由约 96 个扩展至约 **1,506 个**），并新增「管理未核验设备」清理界面与 **1～80 字符账号级共享私人备注**。
- **资格自动入房 + 建组通过后首次固定（TOFU）**：合法设备不再被房外添加好友或入房前手工核验拦在门外，互报 `eligible` 即可自动排入后台增员建组；首次接触的身份只在本地 `BUILD` 校验通过后才批量固定为 `seen`。
- **房内专属四包 PQ-SAS 与安全等级**：移除 `chirp://verify` 房外核验码、好友搜索与独立成员目录；好友核验严格绑定 6 字段 `room_context` 在同房内完成。通过服务端盲转的 `26B / 42B / 35B` 加密核验报告显示核验是否齐全（绿色或琥珀色）；绿标房发生安全降级时播放当前语言的安全语音警告并**暂挡上行音频至多 `300 ms`**。
- **本地「移除信任」与只读「黑名单」解耦**：移除信任改为仅本机生效（隐藏备注、更新房内进度但不踢断通话）；封禁账号与撤销设备单独展示在由服务端签名驱动的只读黑名单中。
- **加入房间与开麦**　当时点击「加入房间」会默认请求开麦，建组时可以取消。Android 熄屏、Mac 关闭主窗口、Windows 关闭窗口收到托盘时会静音。iPhone 和 iPad 锁屏时只会取消尚未完成的开麦，已经开着的麦克风可能继续工作。

## 二、成员不变时减少换钥停顿（`chirp-voice-tree-v2`） {#rotation}

- **减少定时换钥造成的停顿**　C ABI 增加操作号 `70–76`（`TRUST_SET/READY/CHECK/VIEW` 和 `ROTATE_CHALLENGE/REPORT/ACTIVATE`）。满 60 秒后，各端交换 32 字节随机挑战 `Q` 并封装 35 字节 `rotate_boxes`。正常换轮时，Go 可以在 `switch.rotate_init` 中带上第一份仍有效的媒体许可。许可已过期或处于恢复轮时，`grant` 可以为空。激活后客户端最多再快速续租三次，间隔为 100、200、300 毫秒。
- **迟到的语音帧仍按原密钥的期限播放**　接收端通过 `chirp_voice_valid_source` 获取这帧语音来自哪一轮（`source_round[32]`），以及还可以播放多少毫秒。新一轮的许可不会给迟到的旧帧续期。
- **上游依赖与向量扩充**：升级上游未修改 `openmls` 至修订 `3f6a4748`、`pion/webrtc/v4` 至 `v4.2.30`、`golang.org/x/crypto` 至 `v0.62.0`；新增 7 组 `internal/testv6/testdata/room-security-v1/*.json` 跨语言向量；更新 10 人可否认性模拟测试 `TestRoomDeniabilitySimulation` 同步覆盖 26B/42B 加密核验报告；客户端错误码总数增至 **103 项**。

## 三、自助删除账号、独立送审站与 Coast 站点首页 {#accounts}

- **在 Mac 上删除账号**　当时的「账号与设置 → 删除账号」先向 `/account/delete/challenge` 发起 POST，取得有效期 60 秒的 ML-KEM 挑战，再 POST 到 `/account/delete`。`409 LAST_ADMIN` 保护最后一位可用管理员。`erase_member` 触发器清理数据库记录并释放昵称，`retired_identifiers` 保留 48 字节摘要以防标识复用。事务提交后服务端再清理磁盘上的附件，失败后自动重试。
- **当时的 Mac 可能无法确认删除结果**　旧网关成功时返回了空映射，Mac 却在等 `null`。即使站点已经删号，也可能提示结果不确定。遇到这种情况，先保留本机身份和备份，请管理员核实。
- **独立体验与送审站点（`chirp init-demo` / `chirp serve --demo`）**：新增 [`deploy/init-demo.sh`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/deploy/init-demo.sh) 与 [`deploy/compose.demo.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/deploy/compose.demo.yaml)，在独立空白主机上预生成 `Robin`（管理员）、`Wren`（成员）与 `Finch`（删号测试专用）三份演示包与离线根签 `demo-recovery` 清单，方便商店审核与隔离试玩。
- **Coast 双语首页**。当时的服务端加入了海岸插画、交互式架构图和开发者寄语。知识库也收录了[开发者留言](/developer-note)。
- **隐私政策与官方商店分发说明**：仓库新增 [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/PRIVACY.md) 与 [`APP_STORE_DISTRIBUTION.md`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/APP_STORE_DISTRIBUTION.md)，明确数据处理边界以及作者通过 Mac App Store / App Store 免费分发官方 Apple 客户端的独立授权安排（见[隐私说明与官方商店分发](/privacy)）。

## 四、四端原生客户端主要进展 {#clients}

- 注册时在本机生成 `.chirpkey` 和配套密码文件，保存后再回读校验。
- **macOS (`2026.12.23`, build `29`) & iOS/iPadOS (`2026.12.24`, build `2`)**：统一登录/申请进度/账号页界面与三组海岸水彩插画；macOS 新增**菜单栏海鸥面板**、自助删除账号、选择器选完即发附件、Mac App Store 打包（`scripts/package-apple.sh macos-store`）与无代码资源包签名；新增「关于 Chirp」、隐私链接与离线可检索的第三方开源许可页。
- **Android (`2026.12.22`, `versionCode 51`)**：Release APK 收敛为 **`arm64-v8a` 专用构建**（Debug 另含 `x86_64`）；启用 Coast 主题、浮动底栏与琥珀色返回通话条、扫码优先登录（含反色二维码）、冷启动单次解锁自动登录、最近任务隐私遮罩修复、独立 `LocalStorage` 存储，以及切换听筒↔扬声器保留开麦状态。
- **Windows (`2026.12.21.2`, `x64`)**：隔离存储至 `Windows\RoomSecurityV1`（`identities.room-security-v1`）；默认音频预设升级为**软件 Sonora AEC3 + AGC2 + RNNoise**；移除所有易冲突的应用级全局 `Ctrl` 快捷键与房外好友搜索；新增任务栏悬停隐私遮罩、精简自包含安装器（含 `retired-sdk.sha256` 退役文件清理）与第三方许可页。
- **跨端三平台联调**：新增 [`scripts/test-apple-peers.py`](https://github.com/YouZiFeiLe/Chirp/blob/bc5aacfd4771690644fb52c205fda297b09fe496/scripts/test-apple-peers.py) 同房联调 Apple Swift、Windows Go 引擎与 Android Kotlin/JNI。
