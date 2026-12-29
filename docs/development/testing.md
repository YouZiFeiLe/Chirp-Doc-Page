---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp V6 隔离自动化联调与发布前人工验收清单：身份登录联调、Docker 十人房联调、三台设备全链路验收、大规模测试覆盖边界与发布前检查。
---

# 跨端联调与人工验收

所有重置、停机、撤权、异常输入与压测都必须在**可丢弃的独立测试站点**上进行，切勿混入真实生产身份或真实 `.chirpkey` / `.chirproot` 备份。

## 一、隔离自动化联调（macOS 开发机）

在已准备好全部 Apple 依赖、iOS 27+ 模拟器、Docker 与 OpenSSL（支持 `req -addext`）的开发 Mac 上，两组脚本共用构建目录，须**依次执行**：

1. **身份、激活与断线恢复联调**（覆盖冷启动找回原设备与 iOS 后台断线静默恢复）：
   ```sh
   python3 scripts/test-apple-api.py authorization
   ```
   核查 Mac Swift 测试结果及 `.build/stage4-identity/` 下的 iOS 日志。

2. **Docker 房间通话、换钥与附件端到端联调**（脚本名沿用旧名，实际运行完整 **V6** 协议；运行前先退出本地 Mac Chirp 且确保 `~/Library/Caches/ChirpRoomChecks` 不存在）：
   ```sh
   python3 scripts/test-v5-docker.py
   ```
   在 `.build/room-checks/` 中核查 `macOS.log` 与 `iOS.log` 均包含 `PASS Stage 5`、`Test roomThroughDocker() passed` 与 `** TEST EXECUTE SUCCEEDED **`。

3. **三平台协议同房互通联调**（同时拉起 Apple Swift、Windows Go 引擎与 Android Kotlin/JNI 参与同一间房的建组、加密核验报告与无感换轮）：
   ```sh
   python3 scripts/test-apple-peers.py
   ```

4. **Go ↔ Apple 平滑入房、独立送审站与静态路由检查**：
   ```sh
   sh scripts/go.sh test -count=1 -v -run 'TestReportWireSample|TestAdditionWireSample|TestSwitchWireSample' ./internal/group
   sh scripts/go.sh test -race -count=1 -v -run 'TestDemoReview' ./internal/testv6
   swift test --package-path Client/apple \
     --filter 'waitingMatchesGoSnapshotsAndReportBytes|additionMatchesGoTargetAndPairBytes|switchAndPermitsMatchGoBytes'
   ```
   仓库静态路由核查现覆盖 **82** 条内层隧道路径（已纳入 `/account/delete/challenge` 与 `/account/delete`）。

5. **WebRTC DTLS 1.3 混合后量子（`X25519MLKEM768`）专项验证**：
   - 在配套 **`livekit/livekit-server:v1.14.1`** 与最新 Go 网关下，三端 `/room/signal` 分别携带 `Chirp-Media-SDK: swift | android | windows`，均应协商 **`DTLS 1.3 (0xFEFC)` + `X25519MLKEM768 (0x11ec)`**（`ServerHello` 含 `1120` 字节服务端公钥份额）。
   - Windows 端验证脚本支持开启 `-RequireHybridDTLS` 断言混合后量子协商，并单独覆盖经典 `X25519` 对端回退互通测试；Android 与 Apple 端在 WebRTC `150.7871.10` + FFI `0.20.0` 下同步验证真实抓包或日志。

## 二、从建站到三台设备人工验收清单

准备空测试站与三台测试设备（分别登录管理员小林、普通成员阿青与小周——**切勿用同一账号同时登两台设备扮演两人**）：

### 阶段 1：建站、首位管理员、头像与换机
- [ ] 完成初始化并核对 `chirp.db`、`data/keys/1/`、`livekit.keys` 与离线 `.chirproot`，验证 `chirp invite` 根指纹。
- [ ] 注册首位管理员：分别保存自动生成的 `.chirpkey` 与 20 位恢复密码文本，故意先选错一份文件验证回读拦截，再选正确文件并等 5 秒倒计时结束提交，主机 `chirp admin bootstrap` 核对 96 位指纹批准后回原设备点「检查状态 → 激活并登录」进入空间管理。
- [ ] 验证首位引导不可重复执行；测试关闭新注册、密码房以及在可丢弃账号上验证 **macOS / iOS / Windows / Android 全四端自助删除账号**（确认 `200 /account/delete` 返回精确 CBOR `null` 回执、普通账号删除后昵称释放、原 `.chirpkey` 失效，且最后一位管理员受 `409 LAST_ADMIN` 保护）。
- [ ] 重启应用并取消一次本机生物识别，确认不会绕过解锁；测试横图/竖图/超限头像上传与移除，确认不改变账号私人备注与核验指纹。
- [ ] 为管理员配对一台备用设备并实测登录管理页；用普通账号演练 `.chirpkey` 恢复，确认恢复后旧设备未被自动撤销。

### 阶段 2：三台设备直接入房、房内核验、无感换轮与附件
- [ ] 小林与阿青无需房外加好友直接点击「加入房间」（默认开麦），确认顶部显示琥珀色「安全等级受限」并互发「加入前」；在房内完成三组四位数字 PQ-SAS 与账号备注后，确认横幅转绿并播放恢复提示音。
- [ ] 小周直接加入该绿标房间：确认小林与阿青听见当前语言的安全降级警告（替换普通加入音，上行暂挡 ≤ `300 ms`），横幅降为受限，且小周看不到「加入前」；补完房内 PQ-SAS 后全房恢复绿标；进一步测试对某设备点本地「移除信任」，确认仅本机降级并隐藏备注而**不中断通话**。
- [ ] **语音与无感换轮**：跨过两轮（> 2 分钟）60 秒自动换轮，确认音频连续不断裂且绿标/开麦图标不闪烁；测试单人音量（调至 65% / > 100% 提示音仍守 100% / 0% 静音）及各端音频保护边界（桌面端关主窗静音、Android 锁屏/切外设静音且听筒↔扬声器保留开麦、**iOS 锁屏/切后台保持开麦、来电或被抢麦自动离房，且支持与其他媒体 App 混音**）。
- [ ] **文字与附件**：发正好 `4096 B` 非空白文字，再多贴 1 字节确认超限保留原草稿；分别发空文件、图片与 `> 1 MiB` 文件（确认全四端选定即发且选文件期间名单变动会安全中止重选），测试暂停/续传、弱网语音优先降速、另存逐字节校验及「已确认 / 等待 / 跳过」汇总。
- [ ] **移出、顶号与永久撤权**：移出小周后发「离开后」，确认旧入房收不到新内容；用可丢弃测试设备验证顶号接管与永久撤销（撤销/封禁设备出现在只读「黑名单」中且不可再重登）。

## 三、分清各测试手段的覆盖边界

| 验证问题 | 对应手段 | 结果边界（切勿外推） |
| --- | --- | --- |
| 第 11 人是否被拒、满员换钥与传文件 | Go + Rust `TestTenMemberRoomSimulation` | 校验协议与加密状态机，**不涉及真实麦克风与扬声器** |
| Apple 双端合成音频十人房 | `scripts/test-v5-docker.py` | 观察指定收听路径与合成音，无法替代真机蓝牙与声学听感 |
| 五人反复进出解码抖动 | 五人往返专项测试（断言最大解码间隔 `< 100 ms`） | 该阈值仅针对对应自动化脚本断言，公网弱网仍须实测 |
| 真实听感、蓝牙切换、锁屏与弱网 | 公网多台实体真机（iOS/Mac/Android/Windows） | 须在实际公网环境与真实外设下分别记录提交号、系统版本与异常 |

## 四、测试报告与提交前检查

- 确认测试确实运行（留意 `no tests to run`、`0 tests` 或 `-short` 导致的 `SKIP`）。
- 每次测试记录附带提交号、镜像/构建号、系统版本、人数、音频预设、通过/失败/跳过明细；分享 `.chirplog` 前务必脱敏。
- 提交变更前运行仓库基础检查：

```sh
git diff --check
```

---

**参考源码**：[`scripts/test-apple-api.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-api.py) · [`scripts/test-apple-peers.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-apple-peers.py) · [`scripts/test-v5-docker.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/test-v5-docker.py) · [`internal/testv6/room_simulation_test.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/testv6/room_simulation_test.go) · [`Client/apple/Scripts/Stage5Integration.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Scripts/Stage5Integration.swift)
