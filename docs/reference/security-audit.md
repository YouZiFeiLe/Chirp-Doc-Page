---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6（提交 4dfd4ab）源码级安全扫描与后量子加密链路审查报告：六层防线核查、DTLS 1.3 X25519MLKEM768 媒体传输、零 vodozemac 依赖审计、测试向量、容器最小权限加固与客观局限。
---

# 安全扫描与加密链路评估

本页基于公开仓库 [`YouZiFeiLe/Chirp`](https://github.com/YouZiFeiLe/Chirp/commit/4dfd4ab76a6be2fd06e649a63d1c93adda2232f4) 在提交 `4dfd4ab`（2026-12-29，`2026.12.29.B1-alpha` 源码快照，`schema 102` + `chirp-room-security-v1` + `chirp-voice-tree-v2` + WebRTC DTLS 1.3 `X25519MLKEM768`）上的实际源码、锁定依赖与跨语言自动化测试集，对**服务端、共享 Rust 后量子核心、三端媒体栈与容器运行边界**进行静态审查与加密链路核查。

::: warning 坦诚声明：尚未进行独立第三方安全测评
正如开发者在[开发者留言](/developer-note)中明确说明的：**Chirp 目前尚未经过独立第三方安全机构审计**（本页内容属于基于公开源码的工程链路自查，不能替代正式第三方测评）。正因如此，Chirp 直接调用未修改的上游 OpenMLS 密码核心并尽量保持胶水协议层精简，同时将所有跨语言向量、测试与源码完整公开供社区审阅。
:::

<E2eeAuditChainDiagram />

## 审计基线与工具链版本

| 审查对象 | 源码锁定版本 / 提交 | 关键密码学与核心依赖 |
| --- | --- | --- |
| **Go 服务端** (`go.mod`) | Go `1.27.5`（SQLite `schema 102`） | `modernc.org/sqlite v1.64.0`（SQLite `3.54.1`，配对 `modernc.org/libc v1.80.1`）、`fxamacker/cbor/v2 v2.10.0`、`livekit/server-sdk-go/v2 v2.20.1`、`pion/webrtc/v4 v4.2.30`、`pion/ice/v4 v4.4.11`、`golang.org/x/crypto v0.62.0` |
| **共享 Rust 核心** (`Client/apple/MLS/native/Cargo.toml`) | Rust `1.101.0`（`CHIRP_FRAME_ABI = 2`，Ops `1–76`） | 上游未修改 `openmls`（`rev = a5570bdc`，`draft-ietf-mls-pq-ciphersuites`）、`ml-kem 0.3`、`ml-dsa 0.1`、`aes-gcm 0.11.1`、`argon2 0.6.0`、`sha2 0.11`、`hkdf 0.13`、`hmac 0.13`、`ciborium 0.2`、`coset 0.4`、`rustls 0.23`、`rustls-webpki 0.103`、`zeroize 1.9`、`subtle 2`、`getrandom 0.4.4` |
| **三端媒体与运行时** | WebRTC `150.7871.10` · FFI `0.20.0` · Pion DTLS `v4.0.4` | Apple（LiveKit Swift `2.21.0` / FFI `0.20.0`）、Android（LiveKit `2.32.0` / FFI `0.20.0`）、Windows 私有构建（Pion DTLS `v4.0.4` 优先 `X25519MLKEM768`） |
| **运行容器镜像** | `scratch`（`chirp-server:0.14.0`）、LiveKit `v1.14.1`、SWAG `5.10.0-ls503` | 非特权 UID `65532:65532`、只读根文件系统、`cap_drop: [ALL]`、`logging: { driver: none }` |

::: info 关于已移除依赖与传递性依赖的透明披露
1. **彻底移除 `vodozemac` 与 V5 经典套件**：源码树与 `Cargo.lock` 中已完全清除 V5 时代的 `vodozemac`、X25519 / Ed25519 业务身份、Passkeys / WebAuthn 以及 AES-128-GCM 媒体加密路径。
2. **诚实披露传递性 `ed25519-dalek`**：[`Client/apple/MLS/native/Cargo.lock`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.lock) 中仍存在由上游 `openmls_rust_crypto` 传递引入的 `ed25519-dalek`。源码审查证实，[`room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) 强制锁定房间套件为 `0x0022`（ML-KEM-1024 / AES-256-GCM / SHA-384 / ML-DSA-87），**未开放任何回退到经典曲线或 Ed25519 的套件分支**。可使用 `cargo tree --manifest-path Client/apple/MLS/native/Cargo.toml -i ed25519-dalek` 随时复核。
:::

## 六层后量子防线源码审查结论

| 防线层级 | 核心源码位置 | 审查结论 |
| --- | --- | --- |
| **1. 站点根、后量子隧道与协议首包** | `internal/httpserver/tunnel.go`、`internal/httpapi/server.go`、`Client/apple/MLS/native/src/tunnel.rs` | **通过**。内层 TLS 1.3 硬锁定 `TLS_AES_256_GCM_SHA384` + `ML-KEM-1024` + `ML-DSA-87` + `h2`，禁会话恢复与 0-RTT；强制首包 `POST /session/profile` 精确匹配 32B `chirp-room-security-v1`；48B Exporter 绑定激活、登录与删号挑战；拒绝发现重定向并持久化根指纹与最低代次。 |
| **2. COSE_Sign1 身份链、有界目录与防回退** | `internal/identity/protocol.go`、`internal/httpapi/directory.go`、`internal/store/{devices,account_deletion}.go` | **通过**。严格限定 COSE Tag 18 受保护头 `{1: -50}`，设备链深度 ≤ 8，三用途公钥全局去重（含 `retired_identifiers` 防复用）；`/status/targets` 有界流式校验防截断；`/status` 60s 挑战快照；三段本地单调历史各自防回退；自助删号受 `LAST_ADMIN` 保护。 |
| **3. 首次固定（TOFU）、房内 PQ-SAS 与加密报告** | `Client/apple/MLS/native/src/{security,reports}.rs`、`Client/apple/Shared/{TrustBook,RoomSecurity,RoomReports}.swift` | **通过**。仅在本地 `BUILD` 通过后才首次固定身份；房内好友 PQ-SAS 强制绑定 6 字段 `room_context`；`26B / 42B / 35B` 核验报告全部经两两对称密钥加密后由 Go 盲转；降级警告暂挡上行音频至多 `300 ms`；本地「移除信任」不触碰服务端同步。 |
| **4. OpenMLS `0x0022`、无感换轮与逐帧语音树** | `Client/apple/MLS/native/src/room.rs`、`src/reports/rotation.rs`、`src/voice/{tree,frame,session,ffi}.rs`、`internal/group/rotation.go` | **通过**。单轮独立 OpenMLS 组、60s 同名单无感换轮（恢复轮强制 `grant: null`）、120s 硬截止、减员 0 ms 截断；每帧消耗 16 层二叉树叶钥并原地 `zeroize`；新增 `chirp_voice_valid_source` 逐帧校验源轮余量，防止新许可延长旧音频缓冲。 |
| **5. 密码学可否认性分离** | `internal/testv6/deniability_test.go`、`internal/testv6/deniability.rs` | **通过（符合声明范围）**。长期 ML-DSA-87 从不签聊天、语音、核验报告、登录/删号挑战或管理确认；OpenMLS 叶密钥每轮临时生成；3 人边界测试与覆盖 26B/42B 报告的 10 人离线模拟全部通过。 |
| **6. 附件双层分块、演示隔离与容器硬化** | `internal/httpapi/attachments.go`、`internal/authorization/demo.go`、`deploy/Dockerfile`、`compose.yaml` | **通过**。256 KiB AES-256-GCM 记录（固定名单 SHA-384 AAD）与 1 MiB 单次票据外层分块分离；`--demo` 自动恢复仅对根签清单内的 3 把演示根生效；`scratch` 无 shell、UID `65532`、只读根挂载、`data/keys:ro`、`cap_drop: [ALL]`、`logging: { driver: none }` 与独占目录锁全部到位。 |

## 跨语言互操作测试向量覆盖

为防止 Go 服务端、Rust 共享核心与 Swift / Kotlin / C# 宿主对序列化或密码派生理解漂移，仓库内沉淀了覆盖全协议面的跨语言向量并纳入持续回归：

- **身份与恢复备份向量**：[`internal/identity/testdata/{v6,nist}.cbor`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/identity/testdata) 与 [`scripts/identity-vectors/interop_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go)，逐字节核对 Go 与 Rust 的 COSE_Sign1 证书链、撤销、状态快照与 `.chirpkey` / `.chirproot` Format v2。
- **房间安全与无感换轮向量（新增 7 组）**：[`internal/testv6/testdata/room-security-v1/`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6/testdata/room-security-v1) 下的 `directory.json`、`relay.json`、`reports.json`、`rotation.json`、`rotation-clock.json`、`three.json`、`trust-store.json`，全面检验有界目录、中继边界、26B/42B/35B 核验报告、换轮时钟与信任库 v1。
- **逐帧语音与状态向量**：[`docs/voice-frame-ratchet-vectors.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-ratchet-vectors.json)、[`docs/voice-frame-state-vectors.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-state-vectors.json) 与 [`internal/testv6/voice_sample_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/voice_sample_test.go)。
- **房间增员与切换样例**：[`internal/group/testdata/{waiting,adding,switch}.json`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata)。
- **附件加密向量**：[`internal/testv6/testdata/attachment.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor)。

## 客观残留风险与已知边界

1. **尚未进行第三方安全审计**：虽已尽量依赖未修改的上游 OpenMLS 与标准库并配备自动化向量，但仍不具备独立安全公司出具的正式审计报告。
2. **外层公网 HTTPS 与媒体传输回退边界**：外层公网 HTTPS（Nginx 证书与 TLS 协商）仍遵循通用互联网证书与 TLS 栈；WebRTC DTLS-SRTP 媒体跳在 Apple / Android / Windows + LiveKit `1.14.1` 组合下已优先协商 **DTLS 1.3 混合后量子 `X25519MLKEM768`**（`0x11ec`），但为保持互操作性仍允许回退到经典 `X25519`。核心控制面与通信内容的纯后量子机密性与认证，依然由**内层自建 PQ TLS 1.3 隧道**（`ML-KEM-1024 + ML-DSA-87`）与**端到端 OpenMLS `0x0022` / 语音帧加密**独立担保。
3. **元数据与作恶站点限制**：端到端加密不隐藏站点可见的账号登录、房间成员关系、入房时间、消息/文件密文长度与流量节律；面对作恶站点分裂名单或隐瞒撤销，仍依赖成员在「安全等级受限」时主动核对名单与完成房内 PQ-SAS。
4. **原生 WebRTC 底层 ABI 耦合**：Apple `ChirpVoiceReceiver.mm` 与 Android `voice_receiver.cpp` 依赖锁定版本的 WebRTC 内部 C++ ABI / 虚表布局，每次升级 LiveKit 或 WebRTC 时必须同步复核源码并重跑真机语音测试。
5. **离线恢复文件与密码保管**：`.chirpkey`（含自动生成的 20 位恢复密码文本）与 `.chirproot` 采用 Argon2id（64 MiB / 3 轮 / 4 并行）保护；若备份文件与恢复密码存放在同一位置同时失窃，则等同明文失陷，务必分开保管。

---

**参考源码**：[`go.mod`](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod) · [`Client/apple/MLS/native/Cargo.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.toml) · [`internal/testv6`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6) · [`PRIVACY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md)
