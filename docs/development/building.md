---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: 从源码构建 Chirp V6 Go 服务端与共享 Rust 核心，启动临时本机测试站，并运行竞态测试、SQLite 校验、跨语言向量与 10 人可否认性模拟。
---

# 服务端构建与协议回归

本文命令均在 [`YouZiFeiLe/Chirp`](https://github.com/YouZiFeiLe/Chirp) **源码仓库根目录**执行。以下临时站点仅适用于本机开发验证，**切勿将生产站点目录带入测试**（`chirp serve` 启动时会自动重置旧会话与在途传输）。

## 一、工具链与依赖要求

| 工具 | 仓库锁定版本 / 说明 |
| --- | --- |
| **Go** | **`1.27.5`**（[`go.mod`](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod)）；[`scripts/go.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/go.sh) 默认缓存于 `.build/go-mod` 与 `.build/go-cache` |
| **Rust** | **`1.101.0`**（[`rust-toolchain.toml`](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml)），附 Cargo 与 `cc`；Go 跨语言互通测试通过 C 桥编译 [`Client/apple/MLS/native`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native) |
| **Python 3** | `3.12+` 推荐（准备依赖、运行跨端测试脚本与项目自检脚本） |
| **Docker** | 运行 Linux `amd64` 镜像测试与 [`deploy/Dockerfile`](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile) 构建（Apple Silicon 需开启 amd64 模拟支持） |

::: tip SQLite 驱动与 `modernc.org/libc` 版本配对
Go 服务端使用纯 Go 的 `modernc.org/sqlite v1.64.0`（SQLite `3.54.1`），其配套的 `modernc.org/libc v1.80.1` 须严格遵循上游驱动 `go.mod` 中声明的配对版本，**不要**单独超前升级 `modernc.org/libc`，以免在运行期触发 ABI 偏移或测试回归。
:::

## 二、编译并在空目录启动本机临时站

### 1. 编译并核对协议与 Schema 版本

```sh
mkdir -p .build
sh scripts/go.sh build -o .build/chirp ./cmd/chirp
.build/chirp help
.build/chirp version
```

确认输出 JSON 中包含 **`"protocol":6`**、**`"profile":"chirp-room-security-v1"`** 与 **`"schema":102`**。

### 2. 初始化并运行临时网关

确认本机 `18115` 端口空闲，在第一个终端运行（交互提示输入两次 16～1024 字节测试口令）：

```sh
(
  set -eu
  umask 077
  bin="$PWD/.build/chirp"
  dir=$(mktemp -d)
  printf '测试目录 %s\n' "$dir"
  cd "$dir"
  export CHIRP_DATABASE_PATH="$PWD/data/chirp.db"
  export CHIRP_LISTEN_ADDR=127.0.0.1:18115 CHIRP_LOG_LEVEL=info
  unset CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD
  "$bin" init --origin https://localhost --root "$PWD/test.chirproot"
  "$bin" invite
  exec "$bin" serve
)
```

### 3. 在第二个终端检查端点（仅用 `GET`，勿用 `curl -I`）

```sh
.build/chirp healthcheck
for endpoint in livez healthz .well-known/chirp/v6 rtc; do
  curl --noproxy '*' -sS -o /dev/null \
    -w "$endpoint %{http_code} %{content_type} %{size_download}\n" \
    "http://127.0.0.1:18115/$endpoint"
done
```

预期结果：`/livez` `200`、`/healthz` `200`、`/.well-known/chirp/v6` `200 application/cbor`（长度 > 0）、`/rtc` **`404`**。结束后 `Ctrl+C` 停止并删除临时目录。

## 三、全量核心、SQLite 与跨语言回归

日常修改可先跑短测试（会跳过需编译 Rust 库的互通测试）：

```sh
sh scripts/go.sh test -short -count=1 ./...
```

涉及协议、加密、房间调度或 SQLite 改动时，依次运行完整回归套件：

```sh
export CARGO_HOME="$PWD/.build/cargo-home" CARGO_TARGET_DIR="$PWD/.build/mls-native"
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml
sh scripts/test-sqlite.sh local
```

- `cargo test`：运行 Rust 核心全部身份、恢复、OpenMLS 建组、26B/42B/35B 加密核验报告、同名单无感换轮、逐接收者 MAC 聊天与语音树乱序测试。
- `sh scripts/test-sqlite.sh local`：执行 `go test -race -count=1 -timeout=30m ./...` 与 `go vet ./...`（覆盖 10 人并发房模拟、60 秒无感换轮、`TestDemoReview`、自助删号与 100 MiB 附件传输）；另有 `sh scripts/test-sqlite.sh docker` 在 Linux `amd64` 容器中复验。

## 四、按问题精准选用高价值测试用例

```sh
# 1. CLI、SQLite 事务与 HTTP 代理边界
sh scripts/go.sh test -race -count=1 ./cmd/chirp ./internal/store ./internal/httpapi

# 2. Go ↔ Rust 身份、COSE_Sign1、恢复格式与内层 PQ TLS 握手互通
sh scripts/go.sh test -race -count=1 -v ./internal/identity ./scripts/identity-vectors

# 3. 满员 10 人模拟、平滑增员、跨轮内容、三人离房与附件向量
sh scripts/go.sh test -race -count=1 -timeout=30m -v \
  -run '^(TestRoomAdmissionAtCutover|TestAdditionPreservesNativeRound|TestContentAcrossAdmission|TestTenConcurrentReservations|TestTenMemberRoomSimulation|TestThreeMemberDeparture|TestAppleAttachmentVector)$' \
  ./internal/testv6

# 4. 房间安全报告、同名单无感换轮时钟与独立送审站测试
sh scripts/go.sh test -race -count=1 -v \
  -run '^(TestRotation|TestDemoReview)' ./internal/testv6

# 5. 十人单轮离线可否认性模拟（含 26B/42B 加密核验报告，请勿加 -short）
sh scripts/go.sh test -race -count=1 -timeout=30m -v -run '^TestRoomDeniabilitySimulation$' ./internal/testv6

# 6. 复核 OpenMLS 传递性依赖树
cargo tree --locked --manifest-path Client/apple/MLS/native/Cargo.toml -e normal -i ed25519-dalek
```

## 五、跨语言二进制与 JSON 测试向量

仓库锁定了五组跨语言测试向量（严禁为跑通测试而随意篡改预期向量）：

| 领域 | 向量文件 | 核验入口 |
| --- | --- | --- |
| **身份与恢复 v2** | [`internal/identity/testdata/v6.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/testdata/v6.cbor) 与 [`nist.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/testdata/nist.cbor) | `scripts/identity-vectors/interop_test.go`、Rust `tests.rs`、Swift `IdentityTests.swift` / `RecoveryVectorTests.swift` |
| **房间安全 v1 与无感换轮（7 组）** | [`internal/testv6/testdata/room-security-v1/`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6/testdata/room-security-v1)（`directory` / `relay` / `reports` / `rotation` / `rotation-clock` / `three` / `trust-store` `.json`） | Go `internal/testv6/{reports,rotation,rotation_clock,rotation_echo}_test.go`、Rust `reports/` 与各客户端测试 |
| **附件记录与缩略图** | [`internal/testv6/testdata/attachment.cbor`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor) | `TestAppleAttachmentVector` 与 Apple `AttachmentTests.swift` |
| **逐帧语音与状态** | [`docs/voice-frame-ratchet-vectors.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-ratchet-vectors.json) / [`docs/voice-frame-state-vectors.json`](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-state-vectors.json) | Rust `include_str!` 与 Go `internal/testv6/voice_sample_test.go` |
| **增员与切换事件流** | [`internal/group/testdata/{waiting,adding,switch}.json`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata) | Go `TestReportWireSample` / `TestAdditionWireSample` / `TestSwitchWireSample` 与 Apple `GroupSessionTests.swift` |

---

**参考源码**：[`cmd/chirp/main.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go) · [`scripts/test-sqlite.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-sqlite.sh) · [`scripts/identity-vectors`](https://github.com/YouZiFeiLe/Chirp/tree/main/scripts/identity-vectors) · [`internal/testv6`](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6)
