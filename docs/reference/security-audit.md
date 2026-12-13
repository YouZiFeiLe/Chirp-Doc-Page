---
description: Chirp V6（提交 438c015）源码级安全扫描与后量子加密链路审查报告：六层防线核查、零 vodozemac 依赖审计、容器最小权限加固与客观残留局限。
---

# 安全扫描与加密链路评估

本页基于公开仓库 [`YouZiFeiLe/Chirp`](https://github.com/YouZiFeiLe/Chirp/commit/438c015fc62e54e17883a751611064f12335fc51) 在提交 `438c015`（2026-12-13，V6 破坏性重构基线）上的实际源码、锁定的依赖清单与自动化测试套件，对 **服务端、共享 Rust 后量子核心与容器运行边界** 进行静态审计与密码学链路核查。

<E2eeAuditChainDiagram />

## 审计基线与工具链版本

| 审查对象 | 源码锁定版本 / 提交 | 关键密码学与核心依赖 |
| --- | --- | --- |
| **Go 服务端** (`go.mod`) | Go `1.27.5` | `modernc.org/sqlite v1.64.0`、`fxamacker/cbor/v2 v2.10.0`、`livekit/server-sdk-go/v2 v2.20.1`、`pion/webrtc/v4 v4.2.29`、`golang.org/x/crypto v0.61.0` |
| **共享 Rust 核心** (`Client/apple/MLS/native/Cargo.toml`) | Rust `1.100.1`（`CHIRP_FRAME_ABI = 2`） | `openmls` (`rev = 10d7942e`, `draft-ietf-mls-pq-ciphersuites`)、`ml-kem 0.3`、`ml-dsa 0.1`、`aes-gcm 0.11.1`、`argon2 0.6.0`、`sha2 0.11`、`hkdf 0.13`、`hmac 0.13`、`ciborium 0.2`、`coset 0.4`、`rustls 0.23`、`rustls-webpki 0.103`、`zeroize 1.9`、`subtle 2`、`getrandom 0.4.4` |
| **运行容器镜像** | `scratch`（`chirp-server:0.14.0`）、LiveKit `v1.13.11`、SWAG `5.10.0-ls503` | 非特权 UID `65532:65532`、只读根文件系统、`cap_drop: [ALL]`、`logging: { driver: none }` |

::: info 关于已移除依赖与传递性依赖的透明披露
1. **彻底移除 `vodozemac` 与 V5 经典套件**：源码树与 `Cargo.lock` 中已完全清理 V5 时代的 `vodozemac`、X25519 / Ed25519 业务身份、Passkeys / WebAuthn 及 AES-128-GCM 媒体加密路径。
2. **诚实披露传递性 `ed25519-dalek`**：[`Client/apple/MLS/native/Cargo.lock`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.lock) 中仍存在由上游 `openmls_rust_crypto` 传递引入的 `ed25519-dalek`。源码审查证实，[`room.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/room.rs) 强制锁定房间套件为 `0x0022`（ML-KEM-1024 / AES-256-GCM / SHA-384 / ML-DSA-87），**未开放任何回退到经典曲线或 Ed25519 的套件分支**。可使用 `cargo tree --manifest-path Client/apple/MLS/native/Cargo.toml -i ed25519-dalek` 随时复核。
:::

## 六层后量子防线源码审查结论

| 防线层级 | 核心源码位置 | 审查结论 |
| --- | --- | --- |
| **1. 站点根与内层后量子隧道** | `internal/httpserver/tunnel.go`、`Client/apple/MLS/native/src/tunnel.rs`、`internal/authorization/keys.go` | **通过**。内层 TLS 1.3 硬锁定 `TLS_AES_256_GCM_SHA384` + `ML-KEM-1024` + `ML-DSA-87` + `h2`，禁用会话恢复与 0-RTT；发现响应与实际握手证书双校验；导出 48B `EXPORTER-Chirp-v6-binding` 绑定激活与登录挑战；客户端拒绝发现重定向并持久化站点根指纹与最低代次。 |
| **2. COSE_Sign1 身份链与防回退** | `internal/identity/protocol.go`、`internal/store/devices.go`、`Client/apple/MLS/native/src/identity.rs` | **通过**。严格限定 COSE Tag 18 受保护头 `{1: -50}`（ML-DSA-87），设备链深度 ≤ 8，三用途公钥隔离且服务端全局查重；`/status` 带 32B 随机挑战与 60s 有效期；最后 60s 拒绝签发完整快照；三段本地单调历史各自防回退。 |
| **3. 四包承诺 PQ-SAS 与 `pqKK`** | `Client/apple/MLS/native/src/security.rs`、`internal/group/round.go` | **通过**。好友核验与配对均使用四包承诺协议导出 39 位（三组 `0000`～`8191`）短码；房间内两两 `pqKK` 绑定 `session`、双方 `entry_id` 与完整证书指纹，建组 `intent` 与 `confirmation` 通过每对方向 `consent` / `ready` MAC 闭环核验。 |
| **4. 房间 OpenMLS `0x0022` 与逐帧语音棘轮** | `Client/apple/MLS/native/src/room.rs`、`src/voice/{tree,frame,session,progress,secret}.rs` | **通过**。单轮独立 OpenMLS 组、60s 自动重建、120s 硬截止、减员 0ms 宽限；每帧语音单向消耗 16 层二叉树叶钥并立即清零父节点（`zeroize` + `Secret`）；原生 WebRTC 桥强制 `sframeRequireFrameEncryption` 与 40ms 采集回看，杜绝首帧明文泄露。 |
| **5. 密码学可否认性分离** | `internal/testv6/deniability_test.go`、`internal/testv6/deniability.rs` | **通过（符合声明范围）**。长期 ML-DSA-87 私钥从不签名聊天、语音、登录挑战或管理确认；OpenMLS 叶密钥每轮临时生成且无长期绑定证书；群聊使用逐接收人对称 HMAC；3 人边界测试与 10 人离线可否认性模拟全部通过。 |
| **6. 附件双层分块与运行时加固** | `internal/httpapi/attachments.go`、`internal/store/attachments.go`、`deploy/Dockerfile`、`compose.yaml` | **通过**。256 KiB AES-256-GCM 记录（固定名单 SHA-384 AAD）与 1 MiB 单次 HMAC 票据外层分块分离；`scratch` 无 shell、UID `65532`、只读根挂载、`data/keys:ro`、`cap_drop: [ALL]`、`logging: { driver: none }` 与独占数据目录锁全部到位。 |

## 跨语言互操作测试向量覆盖

为防止 Go 服务端、Rust 共享核心与 Swift/Kotlin/C# 宿主对序列化或密码派生理解漂移，仓库内固定了多组跨语言二进制向量并纳入持续回归：
- **身份与恢复备份向量**：[`scripts/identity-vectors/interop_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) 与 `RecoveryVectorTests.swift`，校验 Go 与 Rust 对 COSE_Sign1 证书链、撤销、状态快照与 `.chirpkey` / `.chirproot` Format v2 逐字节一致。
- **逐帧语音与状态向量**：`voice-frame-ratchet-vectors.json`、`voice-frame-state-vectors.json` 与 [`internal/testv6/voice_sample_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/voice_sample_test.go)，由 Go 独立复算 Rust 语音树派生与 115B AAD AES-256-GCM 密文。
- **房间增员与切换样例**：[`internal/group/testdata/{waiting,adding,switch}.json`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata)，由 Go 协调器产出并与 Apple 客户端共同回放。
- **附件加密向量**：[`internal/testv6/testdata/attachment.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor)，交叉验证名单摘要、记录 AAD、缩略图子密钥与密文摘要。

## 客观残留风险与已知边界

保持科学、诚实的审计视角，以下边界并非漏洞，而是当前 V6 架构的固有取舍或尚待持续验证的事项：

1. **外层通道仍依赖传统网络传输**：外层公网 HTTPS（Nginx 证书与 TLS 协商）与 WebRTC DTLS-SRTP/ICE 遵循各自标准栈；后量子机密性与认证保护由**内层自建 PQ TLS 1.3 隧道**与**端到端 OpenMLS `0x0022` / 语音帧加密**提供，而非假设外层基础设施已支持 PQC。
2. **元数据与作恶站点限制**：端到端加密不隐藏站点可见的账号登录、房间成员关系、入房时间、消息/文件密文长度与网络流量节律；若站点恶意分裂房间名单或隐藏撤销，依赖用户侧人工复核与独立信道交叉确认。
3. **跨端真机硬件回归持续推进**：Apple 端已完成全量宿主与真机集成测试；Android（API 35/37 模拟器）与 Windows（Windows 11 自动化测试）已完成核心协议与桌面/模拟器回归，真机实体麦克风/蓝牙路由与 LTSC 2019 实机覆盖仍在持续补充。
4. **原生 WebRTC 底层 ABI 耦合**：Apple `ChirpVoiceReceiver.mm` 与 Android `voice_receiver.cpp` 依赖锁定版本的 WebRTC 内部 C++ ABI / 虚表布局，每次升级上游 LiveKit 或 WebRTC 时必须同步核对源码修订并重跑真机语音测试。
5. **非同步恢复文件的密码强度与离线尝试风险**：`.chirpkey` 与 `.chirproot` 采用 Argon2id（64 MiB / 3 轮 / 4 并行）保护，但如果文件落入攻击者手中，弱口令仍可能遭遇离线暴力破解，因此强烈要求使用独立高熵长密码（≥ 16 字节）并将文件与口令分开保管。

---

**参考源码**：[`go.mod`](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod) · [`Client/apple/MLS/native/Cargo.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/Cargo.toml) · [`internal/testv6`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6) · [`.github/SECURITY.md`](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)
