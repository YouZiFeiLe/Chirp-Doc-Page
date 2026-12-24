---
createdAt: '2026-12-24T21:42:00+08:00'
updatedAt: '2026-12-24T22:16:00+08:00'
description: Chirp V6 2026.12.24.B1-alpha（Source Preview，提交 bc5aacf）完整更新说明：chirp-room-security-v1 房间安全等级、chirp-voice-tree-v2 同名单无感换轮、SQLite schema 102、自助删号、独立送审站、Coast 官网与四端全面演进。
---

# 2026.12.24.B1-alpha · 房间安全 v1、同名单无感换轮与全端升级（Source Preview）

> **Release 版本号**：[`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha)（已发布 · Source Preview 源码预览版 · 2026-12-24 · **破坏性更新**）
> **上游源码基线**：[`YouZiFeiLe/Chirp @ bc5aacf`](https://github.com/YouZiFeiLe/Chirp/commit/bc5aacfd4771690644fb52c205fda297b09fe496)

本次发布为 **Source Preview（源码预览版）**，暂时仅用于同步最新源代码、开发进度与后量子架构定型成果，**暂未附带预编译客户端安装包**（后端与四大原生客户端正处于最终联调与打磨阶段，完整版本将在下一个正式 Release 发布并筹备上架各大应用商店）。较 2026-12-13 的 V6 初始基线 `438c015`，本版在不妥协任何后量子端到端安全底线的前提下，重点打通了“**让普通朋友点开即聊**”与“**每分钟自动换轮零感知**”两项核心体验闭环。

::: danger 破坏性协议升级（SQLite `schema 102` + `chirp-room-security-v1`）
本版本将数据库版本升级至 **`schema 102`**，并在每条新后量子隧道首包强制锁定应用协议 **`chirp-room-security-v1`**（语音套件升级为 **`chirp-voice-tree-v2`**）。**不支持从旧版 `schema 101` 或 V5 原地升级**；升级后端后旧客户端将在首包收到 `409 PROFILE_MISMATCH` 拒绝，必须配套全新的 V6 客户端。由于本次预览版暂未发布客户端安装包，**建议现有自托管站点暂勿升级生产环境**，等待下一个附带完整客户端的正式 Release（或从源码自行构建体验）。
:::

## 一、房间安全 v1（`chirp-room-security-v1`）：把复杂留给幕后

- **应用协议首包硬锁定**：每条新内层 TLS 1.3 隧道必须先发 32 字节确定性 CBOR `POST /session/profile` 声明 `chirp-room-security-v1` 并校验原样回显，杜绝新旧客户端静默混连。
- **有界流式授权目录（`POST /status/targets`）**：取代单包上限约 97 个账号的旧目标列表，改用有限 `application/cbor-seq` 分块流（单块 ≤ 32 台设备、≤ 4096 B、总量 ≤ 8 MiB、最多 2,048 账号 / 8,192 设备 / 2,304 块、12s 超时），严格校验 `kind="end"` 与干净 EOF 防截断。
- **信任库 v1（容量提升约 15.7 倍）**：将每个账号的重复 2592B 根公钥收敛为 48 字节 `root_hash`，明文上限扩大至 `262,080 B`（单设备账号容量由约 96 个扩展至约 **1,506 个**），并新增「管理未核验设备」清理界面与 **1～80 字符账号级共享私人备注**。
- **资格自动入房 + 建组通过后首次固定（TOFU）**：合法设备不再被房外添加好友或入房前手工核验拦在门外，互报 `eligible` 即可自动排入后台增员建组；首次接触的身份只在本地 `BUILD` 校验通过后才批量固定为 `seen`。
- **房内专属四包 PQ-SAS 与安全等级**：移除 `chirp://verify` 房外核验码、好友搜索与独立成员目录；好友核验严格绑定 6 字段 `room_context` 在同房内完成。通过服务端盲转的 `26B / 42B / 35B` 加密核验报告实时显示 **「安全等级已就绪」（绿标）** 与 **「安全等级受限」（琥珀标）**；绿标房发生安全降级时播放当前语言的安全语音警告并**暂挡上行音频至多 `300 ms`**。
- **本地「移除信任」与只读「黑名单」解耦**：移除信任改为仅本机生效（隐藏备注、更新房内进度但不踢断通话）；封禁账号与撤销设备单独展示在由服务端签名驱动的只读黑名单中。
- **入房默认开麦与保护性静音**：点击「加入房间」默认请求开麦（建组途中可点「取消开麦」），并在锁屏、系统静音、切换外部音频或关闭桌面主窗时自动保护性静音。

## 二、同名单无感换轮（`chirp-voice-tree-v2`）与共享 Rust 核心

- **四步原子接力消除 60 秒换轮空档**：新增 C ABI 操作号 **`70–76`**（`TRUST_SET/READY/CHECK/VIEW` 与 `ROTATE_CHALLENGE/REPORT/ACTIVATE`）。满 60 秒时各端交换 32B 随机挑战 `Q` 并封装 35B `rotate_boxes`，Go 在有序 `switch.rotate_init` 中同包送达首份媒体许可（恢复轮强制 `grant: null`），客户端一次原子激活后补发至多 3 次快速回声续租（`100 / 200 / 300 ms`），保持音频、绿标与开麦图标全程平稳。
- **逐帧源轮精确守门（`chirp_voice_valid_source`）**：新增接收端 C FFI 接口，返回每帧所属真实源轮 `source_round[32]` 与精确剩余毫秒数，确保新轮刚拿到的许可绝不会延长旧轮迟到帧的播放截止时间。
- **上游依赖与向量扩充**：升级上游未修改 `openmls` 至修订 `3f6a4748`、`pion/webrtc/v4` 至 `v4.2.30`、`golang.org/x/crypto` 至 `v0.62.0`；新增 7 组 `internal/testv6/testdata/room-security-v1/*.json` 跨语言向量；更新 10 人可否认性模拟测试 `TestRoomDeniabilitySimulation` 同步覆盖 26B/42B 加密核验报告；客户端错误码总数增至 **103 项**。

## 三、自助删除账号、独立送审站与 Coast 站点首页

- **本人自助删除账号（`POST /account/delete/*`）**：macOS 端「账号与设置 → 删除账号」上线 60 秒 ML-KEM 删号挑战，内置 `409 LAST_ADMIN` 保护最后一位可用管理员；通过 `erase_member` 触发器清空资料、设备、同步数据与上传附件并立即释放昵称，仅在 `retired_identifiers` 表留下互不关联的 48B 哈希防复用。
- **独立体验与送审站点（`chirp init-demo` / `chirp serve --demo`）**：新增 [`deploy/init-demo.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/init-demo.sh) 与 [`deploy/compose.demo.yaml`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/compose.demo.yaml)，在独立空白主机上预生成 `Robin`（管理员）、`Wren`（成员）与 `Finch`（删号测试专用）三份演示包与离线根签 `demo-recovery` 清单，方便商店审核与隔离试玩。
- **全新 Coast 双语站点首页**：服务端内置静态首页全面焕新为 Coast 视觉（`coast.css`、`horizon*.webp`、`cape*.webp`），内含 3 标签交互式架构 SVG、6 大核心架构支柱与开发者亲笔留言（本知识库首页亦已完整集成）。
- **隐私政策与官方商店分发说明**：仓库新增 [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md) 与 [`APP_STORE_DISTRIBUTION.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/APP_STORE_DISTRIBUTION.md)，明确数据处理边界以及作者通过 Mac App Store / App Store 免费分发官方 Apple 客户端的独立授权安排（见[隐私说明与官方商店分发](/privacy)）。

## 四、四端原生客户端主要进展

- **全端注册备份托管**：注册新账号自动生成 `.chirpkey` 与 **20 位随机恢复密码 `.txt`**，引导分开保存、回读解密校验并增加 **5 秒确认倒计时**。
- **macOS (`2026.12.23`, build `29`) & iOS/iPadOS (`2026.12.24`, build `2`)**：统一登录/申请进度/账号页界面与三组海岸水彩插画；macOS 新增**菜单栏海鸥面板**、自助删除账号、选择器选完即发附件、Mac App Store 打包（`scripts/package-apple.sh macos-store`）与无代码资源包签名；新增「关于 Chirp」、隐私链接与离线可检索的第三方开源许可页。
- **Android (`2026.12.22`, `versionCode 51`)**：Release APK 收敛为 **`arm64-v8a` 专用构建**（Debug 另含 `x86_64`）；启用 Coast 主题、浮动底栏与琥珀色返回通话条、扫码优先登录（含反色二维码）、冷启动单次解锁自动登录、最近任务隐私遮罩修复、独立 `LocalStorage` 存储，以及切换听筒↔扬声器保留开麦状态。
- **Windows (`2026.12.21.2`, `x64`)**：隔离存储至 `Windows\RoomSecurityV1`（`identities.room-security-v1`）；默认音频预设升级为**软件 Sonora AEC3 + AGC2 + RNNoise**；移除所有易冲突的应用级全局 `Ctrl` 快捷键与房外好友搜索；新增任务栏悬停隐私遮罩、精简自包含安装器（含 `retired-sdk.sha256` 退役文件清理）与第三方许可页。
- **跨端三平台联调**：新增 [`scripts/test-apple-peers.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-peers.py) 同房联调 Apple Swift、Windows Go 引擎与 Android Kotlin/JNI。
