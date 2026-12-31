---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "三人试通话核对清单与跨端联调命令：分清静态校验、真实协议进程、模拟器与真机各自覆盖的边界，并一键复制可复查的测试记录。"
---

<script setup>
import CallTestChecklist from '../.vitepress/theme/components/CallTestChecklist.vue'
</script>

# 跨端测试清单

Mac 发出的一帧测试语音能被 Windows 协议引擎顺利解开，证明两端的帧格式与加密状态完全对齐；至于对面朋友的蓝牙耳机到底有没有响、开头半个字有没有被吞，还得请他戴上耳机亲耳听一听。

[三人试通话](#call) · [快速检查](#quick) · [三个协议进程](#peers) · [Apple 与 Docker](#apple) · [审核站](#review) · [怎样报告问题](#report)

## 约两位朋友试一次通话 {#call}

请准备一个[独立部署的测试站点](/hosting/)和三个测试账号，并至少涵盖两种不同平台。如果手边暂时只有一台开发机，可以先跑后面的[无真机快速检查](#quick)。切记不要在日常服役的站点上测试删号、撤销设备、清空数据或停机维护。

下面每一项都请亲眼确认现象符合预期后再勾选。勾选状态仅保留在当前页面会话中，**离开页面前记得点按钮复制记录**——它只把清单条目和勾选结果写入剪贴板，具体的设备型号与构建号留给你自行补齐。

<CallTestChecklist />

实测结果请逐项对照[锁屏与关窗规则](/guide/audio-and-profile#background)、[核验进度计算](/guide/rooms-and-friends#pairs)和[附件保存方式](/guide/chat#save)。别忘了同一个账号在同一时刻只能保持一处活跃登录——想对比两台设备各自的收听效果，请使用两个独立账号。

### 注册时，三端各要看哪一步？ {#backup}

| 申请设备 | 重点核对保存与回读 |
| --- | --- |
| Mac、iPhone 或 iPad | 选择一次私密文件夹，两份文件应自动写入并回读校验；顺手用测试文件验证遇到同名不会静默覆盖，以及保存失败后能否重新选目录 |
| Windows | 自动保存至「文档」并完成校验；点「打开文件夹」确认恢复文件和密码文件均完整落盘 |
| Android | 分两次保存文件后先看是否出现「备份已就绪」；如果界面仍显示「核对备份文件」就点一下。提示重选时，可以先拿一份无关测试文件验一遍错误提示，再选回原文件 |

校验通过后把两份文件分开保管，并在提交申请的原设备上完成首次激活后再换机。全新空站先[开通首位管理员](/hosting/verification#bootstrap)，后续成员再由[管理员审批放行](/hosting/admin-console#approval)。演练丢失设备后的账号恢复时，请用普通成员测试账号，同时留出一位能正常审批的管理员。

## 先做几项快速检查 {#quick}

以下命令都在[公开仓库根目录](/development/building#build)执行（以 macOS 或 Linux 终端为例），需备齐 Go 1.27.5 和 Python 3.11 或更高版本；首次运行 Go 测试会自动下载模块。

```sh
sh scripts/go.sh test -count=1 -v ./internal/group \
  -run '^(TestReportWireSample|TestAdditionWireSample|TestSwitchWireSample)$'
python3 scripts/check-android.py
python3 -X utf8 Client/windows/scripts/Check-Static.py
```

- **Go 测试**　逐项核对候场、增员与切换轮次时的[标准报文样本](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting_test.go)。
- **Android 检查脚本**　分别把 Go 网关与 Android、Go 网关与 Apple 的隧道路径拉齐比对（本版各涵盖 82 条路径），顺带检查资源、权限与接口声明。需要注意，路径名一致只能确保路由对齐，不能代替请求载荷和返回值的实际运行验证。
- **Windows 检查脚本**　核对 XAML、控件命令、协议事件与原生接口，在 Mac 上同样能跑。但涉及 Windows Hello、系统托盘与本机声卡的行为，仍需回到 [Windows 真机运行](/development/clients#windows)。

如果改动波及数据库或网关核心，记得补跑[竞态测试与原生库测试](/development/building#tests)。

## 在一台 Mac 上把三端连起来 {#peers}

[三端联调脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-peers.py)会在本机拉起一个临时网关和三个真实协议进程，分别驱动 Swift 客户端逻辑、Windows 的 Go 协议引擎以及 Android 的 Kotlin/JNI 代码。脚本会自动比对文字聊天内容、在六个方向上双向互发测试语音帧、核验三对设备的信任状态，并跨过定时换钥验证收发不断流。

运行前需要一台[能构建和运行 Apple 客户端的 Mac](/development/clients#apple)（Apple 芯片、macOS 27 或更高版本、支持 Swift 6.4 的完整 Xcode），并装好 Go、Rust、Git、Python 3.12 或更高版本，以及带 JNI 头文件的桌面 JDK（推荐与项目一致的 JDK 27）。先把 `JAVA_HOME` 指到 JDK 主目录——如果命令没打印出 Java 版本，先排查环境变量和 JNI 头文件位置。

```sh
export JAVA_HOME &&
  test -f "$JAVA_HOME/include/jni.h" &&
  "$JAVA_HOME/bin/java" -version &&
  python3 scripts/test-apple-peers.py --rotations 2
```

`--rotations` 支持 0 到 100（默认 2）：设为 0 可以快速检查初次建房、通信与核验，但测不到定时换钥；每增加一轮都会按真实定时器等待约一分钟（首次编译耗时尚未计入）。

等脚本正常退出，并原样看到下面这一整行，才算这轮两回合跨端联调过关：

```text
PASS Swift, Windows engine and Android JVM, 3 verified pairs, 6 directions, 2 rotations
```

万一中途报错，按提示到 `.build/apple-peers/` 下查阅 `apple.log`、`windows.log` 或 `android.log`。由于下次运行会覆盖旧日志，请先记下出问题的平台、轮次和时间戳。此外这里的语音帧只在本地进程之间流转，并未经过真实麦克风、耳机或公网媒体传输。

## Apple 应用、模拟器和 Docker {#apple}

先按[客户端构建页](/development/clients#mac-app)备齐三份完整的 Apple 依赖，并确认 Xcode 里已装好可用的 iOS 27 或更新版本的模拟器运行时，终端能够直接调用 `openssl`、`xcrun` 与 `xcodebuild`。下面几组测试共享构建输出目录，请逐一顺序执行，不要并行混跑。

**只想测授权、注册与登录流程**，直接跑这个入口。它会拉起本地 Go 网关与临时 HTTPS 服务，先跑 Mac 端的 Swift 测试，再新建一台 iOS 模拟器自动走完注册界面与登录流程——测试进行期间请不要手动点击那台模拟器。

```sh
python3 scripts/test-apple-api.py authorization
```

授权测试的压轴环节是后台登录恢复。确认脚本正常退出，并且输出中包含 `iOS restored the background login after tunnel loss and authorization expiry without Face ID`。如果只有 Mac 测试通过、iOS 端掉链子，去 `.build/stage4-identity/` 按阶段查日志：注册界面看 `ios-identity-ui.log`，编译看 `ios-build.log`，登录逻辑看 `ios-identity.log`。

**要测入房或附件收发**，还需要本机 Docker 引擎能够挂载工作目录并运行 `linux/amd64` 架构的 LiveKit 容器，同时确保客户端能够顺利访问容器映射到宿主机的 TCP 与 UDP 端口。脚本会自动创建一台 iPhone 17 Pro 模拟器，并搭建带 Nginx 和 LiveKit 的临时测试站。

[下面两个入口](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-api.py)各自挑选不同的 Swift 测试集，随后驶入同一套 Docker 房间联调流程。**两者共用 `.build/room-checks/` 目录**——如果两项都要跑，务必等第一项顺利退出、对照下方清单核对并另存日志后，再启动第二项。

**检查入房**

```sh
python3 scripts/test-apple-api.py admission
```

**检查附件**

```sh
python3 scripts/test-apple-api.py attachments
```

**每次跑完，打开日志逐项确认**

- `macOS.log` 和 `iOS.log` 中都必须出现 `PASS Stage 5`、`Test roomThroughDocker() passed` 和 `** TEST EXECUTE SUCCEEDED **`。
- `macOS.log` 中还必须出现 `PASS waiting across two scheduled rotations`，确认等候成员平稳跨过了两次定时换钥。

如果要专项验证五人房离开后反复重进，请新开一个干净的终端，只给命令传入重进次数（支持 1 到 30，不要同时混用换钥轮数或弱网模拟参数）。重进模式的日志位于终端 `Five-member test logs` 提示指向的 `.build/room-five-…` 目录。

```sh
CHIRP_ROOM_REJOINS=1 python3 scripts/test-apple-api.py admission
```

### 在 Mac 和 iPhone 上轮流试听 {#listening}

[真机试听测试](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-room-devices.py)同样依赖 Docker。动手前确认 Xcode 能够为测试包 `cn.youzifeile.chirp.join3acheck` 签名，并清掉当前终端里残留的任何 `CHIRP_ROOM_*` 环境变量。把下面四个变量分别替换成已配对且保持解锁的测试 iPhone UDID、你的开发团队 ID、已启动的专用模拟器 UDID，以及手机能直接访问到的 Mac 局域网 IPv4 地址：

```sh
python3 scripts/test-room-devices.py \
  --device "$IPHONE_UDID" --team "$TEAM_ID" \
  --helper "$SIMULATOR_UDID" --address "$MAC_LAN_IPV4" \
  --visitor iOS --scenario listening
```

1. 放行测试应用的麦克风权限，整个测试期间不要插拔或切换音频设备。Mac 会自动开麦，iPhone 担任只听的访客，其余三位成员由模拟器扮演。iPhone 屏幕上出现「加入五人试听房」后立即点击。
2. 访客进房后，脚本会静候约 12 秒再发起核验。等两台设备都弹出安全码后放在一起逐组核对：三组数字完全一致，才在两台设备上接连点「三组一致」；只要有一处对不上，立刻点「不一致，结束测试」。
3. 核验确认后马上对着 Mac 说一句完整的话。模拟器也在同步发送测试音，请留心分辨并记下 iPhone 里听到的测试音和人声表现。脚本会自动收尾，通过时打印 `PASS five-member device room iOS listening`。接着把参数换成 `--visitor macOS` 反转角色再试听一轮。

如果 iPhone 端构建失败，前往终端 `Device room results` 打印的目录下查阅 `iOS-build.log`。

## 审核站的恢复流程 {#review}

先准备好完整的 [Go 竞态测试环境](/development/building#tests)（含 Cargo、C 编译器以及启用 cgo 的 Go 工具链）。下面这条[审核站测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go)需要开启 `integration` 标签——跑完务必确认终端出现了 `--- PASS: TestDemoReview`，如果只看到包名和 `ok`，很可能是正则没匹配到任何用例。

```sh
sh scripts/go.sh test -race -tags=integration -count=1 -v -timeout=30m \
  -run '^TestDemoReview$' ./internal/testv6
```

正式送审之前，仍要用实际准备提交上架的客户端包完整走一遍[独立审核站流程](/hosting/app-review)。切勿在普通自建站点上混用演示账号或演示数据。

## 让下一个人能复现 {#report}

提交问题单时，尽量把提交哈希、构建号、操作系统、设备型号、音频输出通路和网络环境写全，再按时间线说明你做了什么操作、预期发生什么、实际在哪个节点出现了异常——例如：「两人都戴有线耳机。第三人进房后，Mac 端能听见完整句子，iPhone 端漏听了开头两个字；第二次重测没有复现」。

附上[诊断记录](/reference/chirplog)之前请自己先审一遍内容，切记不要把真实邀请码、备份文件、恢复密码、设备私钥、核验数字，或者露出真实账号资料的整屏截图贴进公开议题里。
