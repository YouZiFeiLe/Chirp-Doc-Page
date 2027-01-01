---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-02T05:05:00+08:00'
description: "从公开源码编译 chirp 服务端，在干净的临时目录跑起本地网关、校验接口响应，并按改动范围挑选对应的 Go、Rust 与 SQLite 测试。"
---

# 构建服务端

如果只是想先搭一间能和朋友开黑聊天的语音房，直接走[预构建镜像部署](/hosting/)会省事得多。本页适合准备修改服务端代码、跑回归测试，或者想弄明白本地编译产物对应哪个版本的开发者。

[编译](#build) · [启动临时站](#local) · [检查响应](#check) · [选测试](#tests) · [查样本](#fixtures)

## 从公开仓库编译 {#build}

在 macOS 或 Linux 上准备好 Git 与 [Go 1.27.5](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod)，找一个尚未存在 `chirp-dev` 子目录的位置开始。下面的命令会检出本页对照的固定提交，首次编译需要联网拉取依赖。任何一步报错都请先停下排查，避免误跑之前残留的旧二进制；后面的命令默认都在这个仓库根目录下执行。

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-dev &&
cd chirp-dev &&
git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
go version &&
sh scripts/go.sh build -o .build/chirp ./cmd/chirp &&
.build/chirp help &&
.build/chirp version
```

[`scripts/go.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/go.sh)直接封装了 Go 调用；如果你没有手动指定缓存目录，它会自动把模块缓存和构建缓存收敛到仓库内的 `.build` 目录里。

### 为什么版本号显示为 0.14.0-dev？ {#version}

这是[命令行入口](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go)给未注入版本标签的本地构建留下的默认值。核对 `version` 打印出的四个关键 JSON 字段，应分别为 `"protocol":6`、`"profile":"chirp-room-security-v1"`、`"schema":102` 和 `"sqlite_target_version":"3.54.1"`。要注意，这些值只说明二进制自身对运行环境的预期，不能代表现有站点的数据可以直接原地升级。

如果想让本地编译的二进制带上仓库 [VERSION](https://github.com/YouZiFeiLe/Chirp/blob/main/VERSION) 文件里的版本号，可以再编一份换个名字方便对照：

```sh
(
  set -eu
  tag=$(cat VERSION)
  test -n "$tag"
  sh scripts/go.sh build -trimpath -ldflags "-X main.version=$tag" \
    -o .build/chirp-tagged ./cmd/chirp
  .build/chirp-tagged version
)
```

此时看到的 `2027.1.1.B1-beta` 来自刚才传入的本地构建参数。要核实官方正式发布了哪些版本，请以 [GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases) 为准。自己构建容器镜像时，同样记得[把版本号传进去](/hosting/manual#build)。

## 在空目录里启动临时站 {#local}

动手前先确认本机 `18115` 端口没有被占用，而且**绝对不要把测试指向正在服役的站点数据库**——启动 `serve` 会清理上一进程遗留的会话与进行中的文件传输。下面这段命令会在子 shell 里开辟一个权限隔离的临时目录，并且只绑定本机回环地址；终端会提示你输入两遍临时根口令（长度在 16 到 1024 字节之间）。

```sh
(
  set -eu
  umask 077
  bin="$PWD/.build/chirp"
  work=$(mktemp -d /tmp/chirp-dev.XXXXXXXX)
  printf 'Chirp → %s\n' "$work"
  cd "$work"
  export CHIRP_DATABASE_PATH="$PWD/data/chirp.db"
  export CHIRP_LISTEN_ADDR=127.0.0.1:18115 CHIRP_LOG_LEVEL=info
  unset CHIRP_ROOM_WAIT_IDLE CHIRP_ROOM_WAIT_BUILD
  "$bin" init --origin https://localhost --root "$PWD/test.chirproot"
  "$bin" invite
  exec "$bin" serve
)
```

`invite` 会先输出连接码和二维码，随后 `serve` 才真正尝试绑定端口。**保持这个终端在前台运行，确认进程没有报错退出。** 接着打开刚打印的临时目录里当天的 `log/chirp-YYYY-MM-DD.log`，确认日志里出现了 `http.listening` 且 `listen` 字段为 `127.0.0.1:18115`。一旦遇到端口占用报错，请立刻停下排查，免得下一步误测到本机别的服务。

虽然这里把站点地址声明成了 `https://localhost`，但实际上只拉起了裸 HTTP 网关，前面没有 HTTPS 反向代理，后面也没有 LiveKit 媒体服务，所以请把这份测试邀请留在自己手里。要测真实通话，请搭建[独立测试站](/development/testing)。

## 在第二个终端检查响应 {#check}

另开一个终端回到同一个仓库根目录，逐个探测网关端点。`healthcheck` 正常通过时不会输出任何文字，但它写死了访问 `127.0.0.1:18115/healthz`——如果你改了监听端口，直接用 `curl` 探对应端口即可。

```sh
.build/chirp healthcheck
for endpoint in livez healthz .well-known/chirp/v6 rtc; do
  curl --noproxy '*' -sS -o /dev/null \
    -w "$endpoint %{http_code} %{content_type} %{size_download}\n" \
    "http://127.0.0.1:18115/$endpoint"
done
```

| 请求路径 | 预期结果 | 说明什么 |
| --- | --- | --- |
| `/livez` | 200 | 网关进程存活且能够响应请求 |
| `/healthz` | 200 | 网关当前的健康检查全部通过 |
| `/.well-known/chirp/v6` | 200，`application/cbor`，长度大于零 | 二进制站点发现文档输出正常 |
| `/rtc` | 404 | 绕过反代直连网关时，返回 404 属于正常表现 |

客户端实际会在加密隧道里通过 `POST /room/signal` 交换房间信令，上面这几条 GET 只能验证网关本体是否健康，并不能代表通话链路畅通。
测完后回到第一个终端按 `Ctrl+C` 停掉服务，核对开头打印的路径，只删除本次新建的那个临时目录——里面存着测试数据库、日志、测试根备份以及 `data/keys/` 下的在线私钥。如果你打算保留目录用于复现问题，记得按含密钥目录的规格妥善保管。

## 按改动选择测试 {#tests}

**日常小改**可以先跑一轮短测试加静态检查，反馈最快（短模式会跳过部分需要现场编译原生库的互通测试）：

```sh
sh scripts/go.sh test -short -count=1 ./...
sh scripts/go.sh vet ./...
```

**只要改动碰到了身份、文件传输、数据库或房间状态机**，就必须把原生库单元测试和完整的 Go 默认测试集都补齐。提前装好 [Rust 1.101.0 与 Cargo](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml)、Git 以及可调用的 C 编译器 `cc`；同时注意 Go 竞态检测要求开启 cgo 并运行在[受支持的平台](https://go.dev/doc/articles/race_detector)上。Go 侧通过[测试桥接程序](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/bridge.go)驱动原生库跑互通断言，而正式部署出去的 Go 网关本身并不需要打包这份客户端库。

```sh
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml
sh scripts/test-sqlite.sh local
```

[`test-sqlite.sh local`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-sqlite.sh)会在隔离的临时文件上对全部 Go 包开启竞态检测，随后执行 `go vet`，单包超时设为 30 分钟。默认测试集不包含 `integration` 和 `voice_soak` 两个构建标签；另外部分用例会等待真实的定时换钥窗口，终端偶尔安静一阵子属于正常现象。

你也可以用 `sh scripts/test-sqlite.sh docker` 直接跑 [Dockerfile 的 test 阶段](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)（要求本机能构建并运行 `linux/amd64` 镜像）。这个阶段涵盖 Go 测试与 `vet`，独立的 Rust 单元测试仍需单独执行。

**如果改动触及 Rust 共享核心里的核验报告、一次性票据、授权与许可时限、语音棘轮、换轮或帧交付逻辑**，在包含已签收第一批次验证代码的分支上（公开仓库见[提交 `4c52973`](https://github.com/YouZiFeiLe/Chirp/commit/4c529730b1f5a548eb06b9aafcb9d4cf818163be)），还应补跑 `python3 verification/mls/verify.py`（复核 V1 变异边界时加 `--mutations`）与 `python3 -B verification/mls/test-verify.py`，完成 Kani 证明、TLC 模型检测与共享回放。普通的 Cargo 发布构建与上述常规回归均不会编入 `#[cfg(kani)]` 证明代码，完整环境准备与指纹核对见[核心形式化验证](/reference/formal-verification#reproduce)。

### 只想定向复现某一个问题？ {#focus}

下面第一组用例聚焦首位管理员的本地指纹确认，以及拒绝过期凭据、拒绝误删最后一位可用管理员的防护边界；第二组覆盖成员变更过程中的消息收发、十人房模拟以及审核演示环境。其中 `TestDemoReview` 依赖 `integration` 标签，跑完后务必确认三项均打印了 `PASS`。如果只想跑其中一项，直接删减正则表达式里的测试名即可。

```sh
sh scripts/go.sh test -race -count=1 \
  ./cmd/chirp ./internal/store \
  -run '^(TestBootstrapRequiresLocalFingerprint|TestDeletionRequiresFreshProofAndSurvivingAdmin)$'

sh scripts/go.sh test -race -count=1 -v \
  -tags=integration -timeout=30m ./internal/testv6 \
  -run '^(TestContentAcrossAdmission|TestTenMemberRoomSimulation|TestDemoReview)$'
```

## 这些测试拿什么作对照？ {#fixtures}

| 要核对的行为 | 对照样本与测试代码 |
| --- | --- |
| 跨语言读取同一份身份数据 | [身份样本](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/identity/testdata)与 [Go 和原生库的互通测试](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) |
| 候场、增员和切换轮次时的报文格式 | [请求、状态与事件样本](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata)，由[格式测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting_test.go)逐项校验，也可延伸阅读[房间模拟](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_simulation_test.go) |
| 信任记录、核验报告与换钥时钟 | [房间协议样本](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6/testdata/room-security-v1) |
| 同一份附件描述能否跨端无损读回 | [附件样本](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor)与 `TestAppleAttachmentVector` |
| 语音帧棘轮与状态包 | [Rust 测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tests.rs)校验[逐帧样本](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-ratchet-vectors.json)和[状态样本](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-state-vectors.json)；[Go 的语音样本检查](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/voice_sample_test.go)则基于测试生成的十人房数据做核验 |
| 共享核心形式化验证（阶段 1–4 · 已签收） | [TLA+ 模型、集合规格与共享 JSON 轨迹](https://github.com/YouZiFeiLe/Chirp/tree/4c529730b1f5a548eb06b9aafcb9d4cf818163be/verification/mls)同步驱动 TLC 与 Rust 控制/帧接口回放，详见[核心形式化验证](/reference/formal-verification) |

接下来可以继续阅读[如何构建三端客户端](/development/clients)，或查看[跨端互通与人工听测清单](/development/testing)。
