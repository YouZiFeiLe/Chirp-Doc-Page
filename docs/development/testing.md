---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "三人试通话清单和跨端联调命令。分清静态检查、真实协议进程、模拟器和真机各能验证什么，复制一份可复查的测试记录。"
---

<script setup>
import CallTestChecklist from '../.vitepress/theme/components/CallTestChecklist.vue'
</script>

# 跨端测试清单

一条测试语音帧从 Mac 发出，Windows 引擎能打开它，说明两端对这帧声音的处理相互兼容。至于朋友的蓝牙耳机有没有响，得请他戴上听一听。

[三人试通话](#call) · [快速检查](#quick) · [三个协议进程](#peers) · [Apple 与 Docker](#apple) · [审核站](#review) · [怎样报告问题](#report)

## 约两位朋友试一次通话 {#call}

用[单独部署的站点](/hosting/)和三个不同的测试账号。至少准备两种平台。如果手边只有一台开发机，先做[不需要真机的检查](#quick)。不要在日常站点测试删除、撤权、清空或停机。

每项都要实际观察结果，符合预期才勾选。勾选只保留在当前页面，**离开前可以复制记录**。按钮只会把清单和勾选状态写入剪贴板，设备与构建信息留给你填写。

<CallTestChecklist />

做完对照[锁屏与关窗规则](/guide/audio-and-profile#background)、[核验进度](/guide/rooms-and-friends#pairs)和[附件保存方式](/guide/chat#save)。更换设备后，同一个账号仍然只有一处活动登录。想比较两端的收听效果，要用两个账号。

### 注册时，三端各要看哪一步？ {#backup}

| 申请设备 | 检查保存和回读 |
| --- | --- |
| Mac、iPhone 或 iPad | 选一次文件夹。两份文件自动写入并回读。用测试文件检查同名时不会覆盖，保存失败后能否重新选目录 |
| Windows | 在「文档」中自动保存并校验。「打开文件夹」后检查恢复文件和密码文件都在 |
| Android | 保存两份文件后先看是否显示「备份已就绪」。仍有「核对备份文件」按钮就点一下。若提示重选，可先用另一份测试文件检查错误提示，再选回原文件 |

核对成功，把两份文件分开保管。在申请设备上完成激活后再换设备。空站先[开通首位管理员](/hosting/verification#bootstrap)，之后请[管理员审批普通成员](/hosting/admin-console#approval)。测试丢失设备后的恢复时，请用另一个普通账号，留一位能审批的管理员。

## 先做几项快速检查 {#quick}

以下命令在[公开仓库根目录](/development/building#build)执行，示例使用 macOS 或 Linux 终端。准备 Go 1.27.5、Python 3.11 或更高版本。首次运行 Go 测试需要下载模块。

```sh
sh scripts/go.sh test -count=1 -v ./internal/group \
  -run '^(TestReportWireSample|TestAdditionWireSample|TestSwitchWireSample)$'
python3 scripts/check-android.py
python3 -X utf8 Client/windows/scripts/Check-Static.py
```

- **Go** 对照候场、增员和切换的[报文样本](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/waiting_test.go)。
- **Android 检查脚本**分别比对 Go 与 Android、Go 与 Apple 的隧道路径。本次各有 82 条。它还检查资源、权限和接口声明。路径相同不能保证请求内容或返回结果都正确。
- **Windows 检查脚本**比对 XAML、控件命令、协议事件和原生接口。在 Mac 上也能跑。要验证 Windows Hello、托盘和系统音频，仍需[在 Windows 上实际运行](/development/clients#windows)。

需要查数据库或网关改动时，再跑[竞态测试和原生库测试](/development/building#tests)。

## 在一台 Mac 上把三端连起来 {#peers}

[三端联调脚本](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-peers.py)会启动临时网关和三个进程。参与者分别是 Swift 客户端逻辑、Windows 的 Go 协议引擎和 Android 的 Kotlin/JNI 代码。它会比较聊天内容，在六个方向上传递测试语音帧，核对三对设备的状态，并检查定时换钥前后是否仍能通信。

先准备好[能构建和运行 Apple 客户端的 Mac](/development/clients#apple)（Apple 芯片、macOS 27 或更高、支持 Swift 6.4 的完整 Xcode），再装好 Go、Rust、Git、Python 3.12 或更高版本，以及带 JNI 头文件的桌面 JDK。可使用项目采用的 JDK 27。先把 `JAVA_HOME` 设为 JDK 主目录。看不到 Java 版本时，先检查路径和 JNI 头文件。

```sh
export JAVA_HOME &&
  test -f "$JAVA_HOME/include/jni.h" &&
  "$JAVA_HOME/bin/java" -version &&
  python3 scripts/test-apple-peers.py --rotations 2
```

`--rotations` 可设为 0 到 100，默认 2。设为 0 可以先检查初次通信和核验，无法验证定时换钥。每轮按真实定时器等约一分钟，首次构建的时间另计。

等到脚本正常退出，并看到以下整行，才算这次两轮联调完成。

```text
PASS Swift, Windows engine and Android JVM, 3 verified pairs, 6 directions, 2 rotations
```

遇到失败，按提示到 `.build/apple-peers/` 查看 `apple.log`、`windows.log` 或 `android.log`。再跑一次会重写日志。先记下出错的平台、轮次与时间。这里的语音帧在进程间传递，没有经过耳机、真实麦克风和公网媒体链路。

## Apple 应用、模拟器和 Docker {#apple}

先按[客户端构建页](/development/clients#mac-app)准备完整的三个 Apple 依赖，检查 Xcode 已安装可用的 iOS 27 或更新模拟器运行时。终端要能运行 `openssl`、`xcrun` 和 `xcodebuild`。这些测试共用构建目录，请逐个运行。

**只测授权、注册和登录**时，先用这个入口。它启动本地 Go 网关和临时 HTTPS 服务，先跑 Mac 上的 Swift 测试，再新建 iOS 模拟器，运行注册界面和登录流程。测试期间不要操作这个模拟器。

```sh
python3 scripts/test-apple-api.py authorization
```

授权测试的最后一项是后台登录恢复。确认脚本正常结束，并看到 `iOS restored the background login after tunnel loss and authorization expiry without Face ID`。如果只有 Mac 测试通过，到 `.build/stage4-identity/` 按出错的阶段查日志。注册界面看 `ios-identity-ui.log`，编译看 `ios-build.log`，登录看 `ios-identity.log`。

**检查入房或附件**时，还要让本机 Docker 引擎可以挂载工作目录、运行 `linux/amd64` 的 LiveKit，且客户端可以访问容器映射到本机的 TCP 和 UDP 端口。脚本会创建一台 iPhone 17 Pro 模拟器，运行带 Nginx 和 LiveKit 的临时站点。

[两个入口](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-api.py)各自选跑不同的 Swift 测试，再进入同一套房间联调。**每次运行都会复用 `.build/room-checks/`。** 两项都要测时，等第一项正常退出，按下方清单核对并另存日志，再运行另一项。

**检查入房**

```sh
python3 scripts/test-apple-api.py admission
```

**检查附件**

```sh
python3 scripts/test-apple-api.py attachments
```

**每次运行后，打开日志核对结果**

- `macOS.log` 和 `iOS.log` 都要有 `PASS Stage 5`、`Test roomThroughDocker() passed` 和 `** TEST EXECUTE SUCCEEDED **`。
- `macOS.log` 还要有 `PASS waiting across two scheduled rotations`，确认等候者跨过了两次定时换钥。

要专门检查五人房离开后重进，打开干净的终端，只给这条命令传入重进次数。可选 1 到 30，不能同时指定换钥轮数或网络模拟参数。重进模式看终端 `Five-member test logs` 后的 `.build/room-five-…` 目录。

```sh
CHIRP_ROOM_REJOINS=1 python3 scripts/test-apple-api.py admission
```

### 在 Mac 和 iPhone 上轮流试听 {#listening}

[真机试听](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-room-devices.py)也需要 Docker。确认 Xcode 能为测试包 `cn.youzifeile.chirp.join3acheck` 签名，清除当前终端里的 `CHIRP_ROOM_*` 变量。把下面四个变量替换成已配对且解锁的测试 iPhone 的 UDID、开发团队 ID、已启动的专用模拟器 UDID 和手机能访问的 Mac 内网 IPv4 地址。

```sh
python3 scripts/test-room-devices.py \
  --device "$IPHONE_UDID" --team "$TEAM_ID" \
  --helper "$SIMULATOR_UDID" --address "$MAC_LAN_IPV4" \
  --visitor iOS --scenario listening
```

1. 允许测试应用使用麦克风，途中不要切换音频设备。Mac 会自动开麦，iPhone 是只听的访客。其余三位成员在模拟器上。在 iPhone 上看到「加入五人试听房」就点。
2. 入房后，脚本会等约 12 秒再开始核验。等两台设备都显示安全码，放在一起逐组核对。三组都相同，才在两台设备上接连点「三组一致」。只要有一处不同，就点「不一致，结束测试」。
3. 确认后马上对着 Mac 说一句话。模拟器也在发测试音，请分别记下 iPhone 上听到的测试音和人声。脚本会自动结束试听，成功时显示 `PASS five-member device room iOS listening`。换个方向听，改用 `--visitor macOS` 再跑一轮。

如果 iPhone 端构建失败，在终端 `Device room results` 指向的目录里查 `iOS-build.log`。

## 审核站的恢复流程 {#review}

先准备好[Go 竞态测试环境](/development/building#tests)，包括 Cargo、C 编译器和启用 cgo 的 Go 工具链。下面的[审核站测试](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/demo_test.go)需要 `integration` 标签。确认终端出现 `--- PASS: TestDemoReview`。只看到包名和 `ok` 可能没有选中任何测试。

```sh
sh scripts/go.sh test -race -tags=integration -count=1 -v -timeout=30m \
  -run '^TestDemoReview$' ./internal/testv6
```

送审前仍要用实际准备提交的客户端走一次[独立审核站流程](/hosting/app-review)。普通站点不要用演示账号或演示数据做验证。

## 让下一个人能复现 {#report}

写清提交、构建号、平台、设备、音频输出和网络。再写你做了什么、原本期待什么，以及实际发生的时间和现象。例如「两人都戴有线耳机。第三人进房后，Mac 端能听见对方，iPhone 端少听到开头两个字。第二次没有复现」。

附上[诊断记录](/reference/chirplog)前先检查内容。不要提交邀请、备份、恢复密码、设备私钥、核验数字或含真实账号资料的整屏截图。
