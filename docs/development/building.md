---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:11:46+08:00'
description: "从公开源码编译 chirp，在本机用空目录试运行，检查网关，再按改动选择 Go、Rust 和 SQLite 测试。"
---

# 构建服务端

想先搭一间能和朋友说话的房间？用[预构建镜像部署](/hosting/)更快。这里适合要改服务端、跑测试，或想知道自己编出来的程序究竟是什么版本的人。

[编译](#build) · [启动临时站](#local) · [检查响应](#check) · [选测试](#tests) · [查样本](#fixtures)

## 从公开仓库编译 {#build}

在 macOS 或 Linux 上准备 Git 和 [Go 1.27.5](https://github.com/YouZiFeiLe/Chirp/blob/main/go.mod)。在一个没有 `chirp-dev` 子目录的位置执行。下面固定到本页引用的提交，首次编译要联网下载依赖。如果中途停止，先看报错，避免误用之前编译的程序。后面的命令都从这个仓库的根目录执行。

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-dev &&
cd chirp-dev &&
git switch --detach 8dcbd9fcc4835536c38b27ce84103a1b42ba11c7 &&
go version &&
sh scripts/go.sh build -o .build/chirp ./cmd/chirp &&
.build/chirp help &&
.build/chirp version
```

[`scripts/go.sh`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/go.sh)直接调用 Go。你没有指定缓存路径时，它会把模块和构建缓存放进仓库的 `.build` 目录。

### 为什么版本号会是 0.14.0-dev？ {#version}

[命令行入口](https://github.com/YouZiFeiLe/Chirp/blob/main/cmd/chirp/main.go)给未标注版本的构建留了这个默认值。核对 `version` 输出的四个 JSON 字段，分别是 `"protocol":6`、`"profile":"chirp-room-security-v1"`、`"schema":102` 和 `"sqlite_target_version":"3.54.1"`。它们描述程序的预期，不能证明现有站点的数据可以直接升级。

要让自己的二进制显示仓库 [VERSION](https://github.com/YouZiFeiLe/Chirp/blob/main/VERSION) 里的版本号，再编译一次，换个文件名方便对照。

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

现在显示的 `2027.1.1.B1-beta` 来自本地编译参数。要确认作者有没有发布，请看 [GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases)。自己构建容器时也要[传入版本号](/hosting/manual#build)。

## 在空目录里启动临时站 {#local}

先确认本机 `18115` 端口空闲。**不要指向正在使用的站点库。** 启动 `serve` 会清理上一进程留下的会话和进行中的传输。下面的命令在子 shell 里新建目录，只监听本机。终端会让你输入两遍临时根口令，长度为 16 到 1024 字节。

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

连接码和二维码由 `invite` 生成，接下来 `serve` 才会尝试监听端口。**保持这个终端运行，确认进程没有报错退出。** 在刚打印的临时目录里打开当天的 `log/chirp-YYYY-MM-DD.log`，找到 `http.listening`，核对 `listen` 是 `127.0.0.1:18115`。如果提示端口已被占用，先停在这里，免得下一步测到别的服务。

站点声明的地址是 `https://localhost`。这里只启动了 HTTP 网关，缺少 HTTPS 入口和 LiveKit。请保管好这个测试邀请。要测试真实通话，请用[独立测试站](/development/testing)。

## 在第二个终端检查响应 {#check}

回到同一个仓库根目录，发送 GET 请求。`healthcheck` 成功时没有输出。它固定访问 `127.0.0.1:18115/healthz`，如果自己改了监听端口，请直接用 `curl` 查对应端口。

```sh
.build/chirp healthcheck
for endpoint in livez healthz .well-known/chirp/v6 rtc; do
  curl --noproxy '*' -sS -o /dev/null \
    -w "$endpoint %{http_code} %{content_type} %{size_download}\n" \
    "http://127.0.0.1:18115/$endpoint"
done
```

| 请求路径 | 预期结果 | 能说明什么 |
| --- | --- | --- |
| `/livez` | 200 | 进程能响应请求 |
| `/healthz` | 200 | 网关当前的健康检查通过 |
| `/.well-known/chirp/v6` | 200，`application/cbor`，长度大于零 | 可以取到二进制站点发现信息 |
| `/rtc` | 404 | 直连网关时，这个结果正常 |

客户端会在隧道内发送 `POST /room/signal` 来交换房间信令。上面的 GET 只能检查网关响应，不能测试通话。
测试结束，在第一个终端按 `Ctrl+C`。核对开头打印的路径，只删除本次创建的整个临时目录。它包含数据库、日志、测试根备份和 `data/keys/` 目录里的在线私钥。要保留复现环境就把它当作含密钥的目录保管。

## 按改动选择测试 {#tests}

**日常改动**可以先跑短测试和静态检查。短模式会跳过需要构建原生库的一部分互通测试。

```sh
sh scripts/go.sh test -short -count=1 ./...
sh scripts/go.sh vet ./...
```

**身份、文件、数据库或房间行为有变**，还要跑原生库和 Go 的默认测试集。先准备 [Rust 1.101.0 与 Cargo](https://github.com/YouZiFeiLe/Chirp/blob/main/rust-toolchain.toml)、Git、C 编译器 `cc`。Go 竞态检测要求启用 cgo，并在[支持的平台](https://go.dev/doc/articles/race_detector)运行。Go 通过[测试桥接程序](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/bridge.go)启动原生库测试。发布的 Go 网关本身不需要打包这个客户端库。

```sh
cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml
sh scripts/test-sqlite.sh local
```

[`test-sqlite.sh local`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-sqlite.sh)在独立文件上运行全部 Go 包的竞态测试，再执行 `go vet`。每个测试包的超时是 30 分钟。默认测试集没有开启 `integration` 和 `voice_soak` 这两个构建标签。部分测试会等到真实的换钥时间，看起来会有一阵子没有输出。

也可以用 `sh scripts/test-sqlite.sh docker` 运行 [Dockerfile 的 test 阶段](https://github.com/YouZiFeiLe/Chirp/blob/main/deploy/Dockerfile)。需要能构建和运行 `linux/amd64` 镜像。这个阶段执行 Go 测试和 `vet`，单独的 Rust 单元测试仍要另跑。

### 想只重现一个问题？ {#focus}

第一组检查首位管理员的指纹确认，以及拒绝过期凭据、拒绝删除最后一位可用管理员的行为。第二组覆盖名单变化中的收发、十人房和审核演示环境。`TestDemoReview` 需要 `integration` 标签，运行后确认三项都显示 `PASS`。可以只保留正则表达式里需要的测试名。

```sh
sh scripts/go.sh test -race -count=1 \
  ./cmd/chirp ./internal/store \
  -run '^(TestBootstrapRequiresLocalFingerprint|TestDeletionRequiresFreshProofAndSurvivingAdmin)$'

sh scripts/go.sh test -race -count=1 -v \
  -tags=integration -timeout=30m ./internal/testv6 \
  -run '^(TestContentAcrossAdmission|TestTenMemberRoomSimulation|TestDemoReview)$'
```

## 这些测试拿什么作对照？ {#fixtures}

| 要核对的行为 | 对照文件与代码 |
| --- | --- |
| 不同语言读取同一份身份数据 | [身份样本](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/identity/testdata)和 [Go 与原生库的互通测试](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) |
| 候场、加人和切换时的消息格式 | [请求、状态和事件样本](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/group/testdata)由[格式测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting_test.go)逐项核对。还可查看[房间模拟](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_simulation_test.go) |
| 信任记录、核验报告和换钥时钟 | [房间协议样本](https://github.com/YouZiFeiLe/Chirp/tree/main/internal/testv6/testdata/room-security-v1) |
| 同一份附件描述能否读回 | [附件样本](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/testdata/attachment.cbor)和 `TestAppleAttachmentVector` |
| 语音帧和状态包 | [Rust 测试](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/voice/tests.rs)读取[逐帧样本](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-ratchet-vectors.json)和[状态样本](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/voice-frame-state-vectors.json)。[Go 的语音样本检查](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/voice_sample_test.go)另用测试中生成的十人房数据 |

继续看[怎样构建客户端](/development/clients)或[三端互通和人工听测](/development/testing)。
