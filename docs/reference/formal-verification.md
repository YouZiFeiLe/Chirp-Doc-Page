---
createdAt: '2027-01-01T14:20:00+08:00'
updatedAt: '2027-01-01T14:20:00+08:00'
description: "Chirp Rust 共享加密核心形式化验证全览：Kani 符号证明、TLA+/TLC 有限模型与共享轨迹回放，覆盖第一批次阶段 1–4 成果、真实拦下的两处边界缺陷、本机复验与第二批次路线图。"
---

# 核心形式化验证

常规单元测试像拿着手电筒照亮房间里挑好的几十个角落，能迅速揪出常见回归；但在实时端到端加密核心里，真正危险的缺陷往往躲在「第 5 次读钟恰好撞上解绑」「续租回包刚好晚到 1 毫秒」或者「64 位计数器抵达最大值」这类人手很难凑齐的极端交错里。

为了给 Apple、Android 与 Windows 四端共用的 [Rust 共享加密核心（`chirp-mls-native`）](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/Cargo.toml)补上数学与机械层面的防线，Chirp 已启动分批次的[形式化验证](https://zh.wikipedia.org/wiki/%E5%BD%A2%E5%BC%8F%E5%8C%96%E9%AA%8C%E8%AF%81)工作：

- **第一批次（阶段 1–4）已完成本机复验并全部通过。** 覆盖核验报告序号与修订、一次性票据与许可时限、16 层语音密钥树防重放、原子换轮与最终交付回执。共通过 **40 个 Kani 证明入口**、**203 个可达见证**、**11 组 TLC 有限模型配置**、**81 项共享 Rust 回放**与 **12 项验收脚本自测**，并在过程中真实拦下并修复了 **2 处边界时序缺陷**。对应生产修复、证明代码、模型与轨迹已同步至公开仓库[提交 `dbbf315`](https://github.com/YouZiFeiLe/Chirp/commit/dbbf315264f16504692c45c0d33b8eb3cd21fe16)。**需要坦诚说明的是，本批协议规则仍待协议维护者独立复核。**
- **第二批次（阶段 5）已完成任务拆解，待实施。** 计划沿 6 条主线推进 15 项子任务（5.01–5.15），将验证范围扩展至全量密钥用途隔离、群聊消息链、`pqKK` 与短码 `SAS` 的 [ProVerif](https://bblanche.gitlabpages.inria.fr/proverif/) 协议证明、身份状态与后量子隧道、恢复文件以及 [Miri](https://github.com/rust-lang/miri) 内存安全检查。

[三层方法](#method) · [阶段 1–4 成果](#batch-1) · [拦下的两处缺陷](#findings) · [证明边界](#boundaries) · [本机复验与指纹](#reproduce) · [第二批次计划](#batch-2)

<FormalVerificationTriadDiagram />

## 为什么用三种手段配合验证？ {#method}

单一工具无法同时回答「代码里的 64 位整数运算会不会溢出」和「三个并发回调交错时旧回执会不会多活 1 毫秒」。Chirp 在第一批次里刻意把三种工具扣成一条闭环，各司其职、互为对照：

1. **代码层：[Kani Rust 验证器](https://model-checking.github.io/kani/)（基于 [CBMC](https://www.cprover.org/cbmc/) 的有界模型检测）。** 直接编译真正的生产 Rust 函数，把输入设为符号变量，交给 SAT 求解器 [CaDiCaL](https://github.com/arminbiere/cadical) 与 [SMT](https://zh.wikipedia.org/wiki/%E5%8F%AF%E6%BB%A1%E8%B6%B3%E6%80%A7%E6%A8%A1%E7%90%86%E8%AE%BA) 求解器 [Z3](https://github.com/Z3Prover/z3/releases/tag/z3-4.15.4) 检查断言、算术溢出、内存安全与循环展开界。所有证明模块仅由 `#[cfg(kani)]` 编入，**严禁把业务代码复制一份去证副本**，也绝不进入各端正式发布构建。每个入口都配套编写了 `kani::cover!` 可达见证，专门防止「前提写得太严导致断言根本没机会执行」的虚假通过。全批 40 个入口中，只有 P1 的整毫秒向下取整（`p1_visible_milliseconds`）因双位宽减法与除法在默认 SAT 求解器下超时，拆分后单独改用 Z3 求解器，其余 39 个入口均由 CaDiCaL 完成。
2. **时序层：[TLA+](https://en.wikipedia.org/wiki/TLA%2B) 与 [TLC 模型检测器](https://docs.tlapl.us/using:tlc:start)。** 单步函数证明看不见跨调用的异步乱序。TLA+ 将一次性票据、成员变更、原子换轮、读锁/写锁切换与帧交付检查点写成状态机；TLC 以广度优先穷举有限配置下的所有可达状态（共 11 个配置、独立累计 **970,533 个去重状态**，全部队列清空，且额外切换 `-fp 1` 复查指纹一致），并收集 **103 个路径见证**，确认正常激活、到期、撤权、宽限与双回调交错等关键情景确实发生。
3. **对齐层：共享轨迹回放与反向对照。** 模型写得再漂亮，如果和真实代码脱节就毫无意义。Chirp 把关键时序写成统一的 JSON 轨迹（如 `permit-traces.json`、`delivery-traces.json`、`switch-traces.json`、`handoff-traces.json`），让 TLC 回放配置与真实 Rust / C-FFI 测试读取同一份数据，逐一步比对返回值、活动轮号、截止时间与输出缓冲区。除此之外，整套验收还引入了**故意放宽 1 纳秒或 1 毫秒边界的反向对照实验**与 **12 项验收脚本自测**（[`test-verify.py`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/test-verify.py)），确保漏跑入口、超时、缺少见证或 1 毫秒偏差都无法蒙混过关。

为了避免把不同强度的证据混为一谈，每项验证结论都严格区分六个等级：**实现已证**（在明确前提下直接证明生产 Rust 函数）、**模型已证（仅限有限配置）**、**界内检查通过**、**回归通过**、**未决**与**失败**。凡出现超时、漏跑、意外不可达或工具不支持操作，均不得记为通过。

## 第一批次（阶段 1–4）：已经验证了哪些不变量？ {#batch-1}

| 阶段与编号 | 核心守护的协议不变量 | Kani 入口 / 见证 | 模型与回放证据 | 核心源码锚点 |
| --- | --- | ---: | --- | --- |
| 阶段 1 · `K1`、`R1` | 报告序号永不回绕、Nonce 严格单射、核验位图合法且修订冲突不倒退 | 7 / 34 | 直接验证生产 Rust，无函数替代 | [`reports/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/proofs.rs) · [`ledger/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/ledger/proofs.rs) |
| 阶段 2 · `P1` | 票据一次性使用、连续时钟留足余量、许可与授权截止不可续活 | 6 / 37 | 3 个 TLC 配置；8 条共享轨迹（65 步） | [`session/permit.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session/permit.rs) · [`Permit.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Permit.tla) |
| 阶段 3 · `V1`、`V2` | 语音帧号至多消费一次、16 层树区间无重叠、提交前复查不提前耗叶 | 21 / 83 | 集合归纳 + 16 层树分项检查；86 个共用交付用例 | [`ratchet.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/ratchet.rs) · [`tree/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/tree/proofs.rs) · [`Delivery.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Delivery.tla) |
| 阶段 4 · `A1`、`A2` 与 `K1`/`R1` 扩展 | 候选隔离、原子换轮、首份许可门槛、五检查点交付与跨轮修订冲突 | 6 / 49 | 7 个 TLC 配置；1,560 种名单、29 条切换轨迹（241 步）、120 个交付用例 | [`Switch.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Switch.tla) · [`Handoff.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Handoff.tla) · [`rotation/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/rotation/proofs.rs) |

### 阶段 1 · 报告序号、Nonce 与核验修订（K1 / R1） {#phase-1}

房间内的核验报告在每对设备之间使用 AES-256-GCM 加密发送。按照 [RFC 5116 §3.1](https://www.rfc-editor.org/rfc/rfc5116.html#section-3.1) 的基本安全要求，同一把方向密钥绝不能重复搭配相同的 Nonce；同时，任何一端都不能用旧版本或非法位图悄悄抹去核验冲突。

第一阶段直接在生产模块 [`reports.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports.rs) 与 [`ledger.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/ledger.rs) 上用 Kani 证明了 7 条单步性质（34 个可达见证，全程不替换任何生产函数，期望值用 `u128` 独立计算）：

- **序号单调与 Nonce 单射（K1）。** `Window::reserve` 从 0 起步，每次成功分配恰好加 1；一旦触及 `u64::MAX`，立刻返回状态错误且计数器保持不变。对任意两个不同的 `u64` 序号（覆盖 `0`、`1` 与最大值），`Direction::nonce` 编出的 12 字节 Nonce 必然互不相等，且反向解码严格满足「前 4 字节全零、后 8 字节为原序号大端编码」。
- **名单位图与本地修订（R1）。** 对任意 `1 ≤ n ≤ 10` 名成员与完整 `u16` 位图，独立按集合成员资格校验合法置位——只有小于 `n` 且不等于发送者自身的下标允许置 1，同时严格区分「尚未初始化的行」与「合法的全零位图」。本地首次写入修订号为 1，写相同值保持幂等，改值恰好加 1，遇到非法位或修订耗尽时原样拒收。
- **最高修订与冲突锁死（R1）。** `Floor::accept` 对已认证的对端报告保持最高修订单调不减；一旦在同一修订号上收到不同位图即刻转入冲突态，之后无论是旧修订还是同号原值都无法解除冲突，只有严格更高的合法修订才能覆盖并恢复正常。写回检查（`r1_ledger_commits_only_successful_writes`）进一步核对 `Ledger::set` 拒绝时不污染已发修订、可见行或候选行。

### 阶段 2 · 一次性票据、连续时钟与许可时限（P1） {#phase-2}

语音通话每 1 秒申请续期一次媒体许可，每次许可最长有效 3 秒。如果网络延迟把一张旧票据的回包拖到新票据发出之后，或者系统休眠把本机时钟推过了截止线，客户端必须干脆利落地拒收，绝不能让已过期的轮次「起死回生」。

第二阶段把纯时间与票据判断整理进私有生产模块 [`voice/session/permit.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session/permit.rs)（整毫秒取整则由第四阶段收敛至 [`clock.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/clock.rs)），完成 6 个 Kani 入口（37 个见证）、3 个 TLC 配置与 8 条共 65 步的共享回放：

- **连续时钟与时间上限。** `Session::sample` 要求本机连续时钟（计入设备休眠）绝不倒退，并在 `u64::MAX` 上端预留至少 121 秒余量以杜绝后续纳秒加法溢出；一旦读钟失败、倒退或越界，会话立即关闭。许可计算严格限定 `1 ≤ ttl_ms ≤ 3000` 且 `refresh_ms = 1000`，新截止为 `min(请求时刻 + ttl_ms × 10⁶, 授权截止, 硬截止)`；已过期的授权不可靠续授权复活，且已有许可只能随授权缩短、不能反向拉长。
- **一次性票据语义。** 新的操作 64 请求立即覆盖旧票据，迟到的旧回包不能消费新票据，每张票据至多成功一次；当操作 65 在解码阶段就出错，但已能辨认出 32 字节票据且与当前待处理票据相符时，依然会将其核销，防止半成品状态滞留。
- **代表性跨层边界轨迹（`renew-at-expiry` vs `renew-before-expiry`）。** 在 [`permit-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/permit-traces.json) 中，0 ms 与 500 ms 两次请求产生票据甲、乙；600 ms 迟到的甲回包被拒且不伤及乙；1000 ms 乙领到截止于 2000 ms 的许可；1900 ms 再次请求票据丙。当丙的 3000 ms 续期回包在 1999 ms 进入处理时：**只要提交前最后一次读钟落在 2000 ms 整，操作 65 必须拒绝并清空活动轮；若最后一次读钟仍为 1999 ms，则应顺利续期至 4900 ms**。一拒一过两条轨迹同时在 TLC（`PermitReplay`）与真实 Rust 控制接口（[`permit_replay.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session/tests/permit_replay.rs)）上逐步对齐。

### 阶段 3 · 语音密钥树防重放与提交前复查（V1 / V2） {#phase-3}

Chirp 的语音加密采用 [16 层二叉密钥树](/reference/e2ee-v6#binary-key-tree)，单轮覆盖 0 到 65,535 共 65,536 个帧号，并保留最多 32 个迟到帧槽位与 500 毫秒宽限窗口。第三阶段是第一批次工作量最密集的环节，覆盖 21 个 Kani 入口（83 个见证）与 86 个跨层交付用例：

- **抽象集合模型的任意步数归纳（V1）。** 独立的集合规格 [`verification/mls/ratchet.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/ratchet.rs) 只记录下一帧号 `next`、迟到帧到原始截止的映射 `late` 和仅供证明的已消费集合 `spent`。5 个 Kani 入口从初态和任意合法前态归纳证明：发送分配永不回退（即便取消或重新绑定）、到 65,536 停止；跳号新缺口按首次跳过计 500 ms 且不被后续跳号续期；任意两个幸存迟到号相距小于 32，因此在模 32 环形槽中严格单射、永不相撞；已消费过的帧号在任意步数后都绝无可能再次获得资格。
- **保留全部 16 层的生产树分项检查（V1）。** [`voice/tree/proofs.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/tree/proofs.rs) 没有把树高缩水，而是保留全部 16 层，通过 13 个入口分别核对：17 个未来子树槽恰好无重叠、无缺口地拼成 `[next, 65536)`；单层下降、前向试算、递归缺口缓存 `Cache::visit`、取消清理、32 槽到期扫描与单槽清零。为控制求解规模，部分递归与派生调用使用了明确登记的替代契约（`derive_root`、`derive_children`、`one_level`、`observe_cache`、`stage_leaf`、`stage_gaps`、`discard`），而[完整具体实现到抽象规格的无界精化](https://en.wikipedia.org/wiki/Refinement_(computing))仍留作后续 [Verus](https://github.com/verus-lang/verus) 试点。此外，团队在 `v1_cache_induction` 中坦诚记录了一处 Kani/CBMC 符号数组下标读取差异，正式证明通过枚举槽位完成同一断言，并在原生测试中对全部 65,536 个叶号 × 4 种截止（共 **262,144 次**）做了实跑读回校验，全部一致。
- **双轮认证隔离与提交前复查（V2）。** 换轮宽限期内，[`Binding::process_frame`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session.rs) 可能同时尝试当前轮与上一轮。[`Delivery.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Delivery.tla) 与帧接口回放 [`delivery_replay.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session/tests/delivery_replay.rs) 共用 [`delivery-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/delivery-traces.json) 中的 86 个用例，核对「零匹配不耗叶」「双匹配两边都不消费且不计失败」「提交前失败不耗叶」「提交后失格丢弃输出且不回滚」。同时单独证明：即便音频回声过期、界面不再刷新证据，已认证的进度报告仍可推进接收树；界面状态绝不赋予媒体权限；音频回声允许等于上次已用序号，而核验报告回声要求严格递增。**正是这组验证，直接拦下了后文详述的「最终采样提前消费语音帧」缺陷。**

### 阶段 4 · 原子换轮、最终交付回执与跨轮报告规则（A1 / A2） {#phase-4}

第四阶段把视角拉高到整个房间的生命周期：建组候选如何与正在通话的活动轮彻底隔离？同名单例行换轮怎样把首份许可无缝接上？已经通过解密的语音帧，在交到播放器前的最后一微秒如果遇到解绑、续租或连续两次换轮，回执该如何裁决？

本阶段新增 6 个 Kani 入口（49 个见证，无新增函数替代）、7 个 TLC 有限配置（独立累计 **504,304 个去重状态**与 **77 个路径见证**），并配合大量共享回放与真实多线程 / 实钟回归：

- **名单演变与候选切换（A1）。** [`Targets.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Targets.tla) 与 Rust 共同穷举了 1,560 种旧/新名单、活动轮状态、目标类型、修订号与身份替换组合，确认恰好只有 34 种合法（区分无历史的新成员与持有历史的原成员）。[`Switch.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Switch.tla) 与 29 条共 241 步的切换轨迹（[`switch-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/switch-traces.json)）核对：候选轮不可收发业务；120 秒硬截止自首次操作 63 起算且绝不后移；首次操作 74、75、68 的取时不被重试覆盖；同名单切换在媒体写锁内重读基准、授权与修订下限，附带首份许可要求**提交时剩余整毫秒严格超过 1,000（即 999 ms、1000 ms 仅激活不首装，1001 ms 方可首装许可与初始证明，且后续续租绝不能恢复缺失的初始证明）**；操作 69 暂停、移除成员或本人离房/撤权后，哪怕宿主仍握有强引用也无法复活该次入房。
- **五检查点交付回执与并发回调（A2）。** [`Handoff.tla`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/Handoff.tla) 以微秒精度拆解 `process → commit → post → ffi → host` 五个检查点，在最多三轮、双方向并发回调（`HandoffMC`、`HandoffPair`）及 120 个共用用例（[`handoff-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/handoff-traces.json)）中，核对等待写锁、解绑重绑、连续两次切换、撤权、失败时输出长度与来源字段清零，以及**签发时冻结活动轮上限**——直接捕获并修复了第二处真实缺陷。
- **K1 发送重试与 R1 跨轮修订合并。** 证明 `Active::send` 在封装前已消费序号，第二个对端加密失败绝不回滚第一个对端已用的序号（实测四次调用记录 `(1,1)` → `(2,未尝试)` → `(3,2)` → `(4,3)`）；候选报告与轮换补充报告重试逐字节复用缓存，部分失败后清理候选且不重封；音频状态序号耗尽后仅允许重发最后一份缓存密文。在跨轮合并（[`rollover.rs`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/reports/ledger/rollover.rs)）中，必需就绪行一旦同号异值必拒候选（哪怕补充行修订更高），同名单退役保留原有修订下限与冲突，真正更换成员才开启新范围；`Floor::display` 仅在无冲突且证据余量至少 1 整毫秒时才展示对端位图。
- **真实多线程与实钟对照回归。** 除符号验证外，本阶段还在发布优化版上连续 32 次复跑 3 项真实多线程交付测试、10 次复跑旧许可回包与切换写锁竞争，并在隔离环境下运行三人六路定时换轮实钟测试（`TestWaitingVoiceControl`，各经两次定时换轮共 8 次换轮，最大帧间隔 23.69～24.47 ms，0 次达到 100 ms 门槛，发送与接收丢弃均为 0）。Go 竞态检测（`-race`）覆盖 11 组入房/候场/十人房模拟、3 组定时换轮异常与 15 场景 `TestScheduledRotationEcho`（644 个方向中 598 个零空档；46 个在 300 ms 模拟往返叠加 200 ms 延迟激活时，普通回声晚于初始证明 105～116 ms，此时按 R1 规则对端位图保持待确认且不被续租延长）。

::: details 查看第一批次全部 40 个 Kani 证明入口与 11 个 TLC 有限配置

下表数据与独立复验摘要 `evidence/summary.json` 逐项一致。40 个 Kani 入口合计 12,708 项底层检查（12,608 项成功，100 项为已审查的库内不可达分支，0 项项目断言不可达），203 个可达见证全部满足。

**Kani 证明入口（共 40 项）**

| 阶段 | 入口函数名 | 求解器 | 展开界 | 见证 | 替代函数 |
| --- | --- | --- | ---: | ---: | --- |
| 01 · K1 | `reports::ledger::proofs::k1_reserve_advances_or_stops` | CaDiCaL | 33 | 3 | 无 |
| 01 · K1 | `reports::proofs::k1_nonce_encoding_and_injectivity` | CaDiCaL | 33 | 3 | 无 |
| 01 · R1 | `reports::proofs::r1_peers_in_roster_order` | CaDiCaL | 11 | 2 | 无 |
| 01 · R1 | `reports::proofs::r1_allowed_and_validate` | CaDiCaL | 33 | 5 | 无 |
| 01 · R1 | `reports::proofs::r1_set_local_revision` | CaDiCaL | 33 | 7 | 无 |
| 01 · R1 | `reports::ledger::proofs::r1_floor_preserves_highest_revision_and_conflicts` | CaDiCaL | 33 | 8 | 无 |
| 01 · R1 | `reports::ledger::proofs::r1_ledger_commits_only_successful_writes` | CaDiCaL | 49 | 6 | 无 |
| 02 · P1 | `voice::session::proofs::p1_clock_sample` | CaDiCaL | 33 | 5 | 无 |
| 02 · P1 | `voice::session::proofs::p1_claim_and_cancel` | CaDiCaL | 33 | 5 | 无 |
| 02 · P1 | `voice::session::proofs::p1_permit_deadline` | CaDiCaL | 33 | 7 | 无 |
| 02 · P1 | `voice::session::proofs::p1_commit_boundaries` | CaDiCaL | 33 | 8 | 无 |
| 02 · P1 | `voice::session::proofs::p1_authorization` | CaDiCaL | 33 | 7 | 无 |
| 02 · P1 | `voice::session::proofs::p1_visible_milliseconds` | **Z3** | 33 | 5 | 无 |
| 03 · V1 | `voice::ratchet::proofs::v1_initial_and_allocate` | CaDiCaL | 33 | 3 | 无 |
| 03 · V1 | `voice::ratchet::proofs::v1_media` | CaDiCaL | 33 | 5 | 无 |
| 03 · V1 | `voice::ratchet::proofs::v1_progress` | CaDiCaL | 33 | 4 | 无 |
| 03 · V1 | `voice::ratchet::proofs::v1_expiry_and_cancellation` | CaDiCaL | 33 | 2 | 无 |
| 03 · V1 | `voice::ratchet::proofs::v1_late_set_fits_ring` | CaDiCaL | 33 | 2 | 无 |
| 03 · V1 | `voice::tree::proofs::v1_tree_origin` | CaDiCaL | 49 | 1 | `derive_root` |
| 03 · V1 | `voice::tree::proofs::v1_slot_clear` | CaDiCaL | 33 | 1 | 无 |
| 03 · V1 | `voice::tree::proofs::v1_future_partition` | CaDiCaL | 33 | 2 | 无 |
| 03 · V1 | `voice::tree::proofs::v1_descend_level` | CaDiCaL | 65 | 2 | `derive_children` |
| 03 · V1 | `voice::tree::proofs::v1_forward_trial` | CaDiCaL | 33 | 3 | `one_level` |
| 03 · V1 | `voice::tree::proofs::v1_skipped_partition` | CaDiCaL | 33 | 3 | 无 |
| 03 · V1 | `voice::tree::proofs::v1_advance_level` | CaDiCaL | 33 | 4 | 无 |
| 03 · V1 | `voice::tree::proofs::v1_cache_induction` | CaDiCaL | 65 | 4 | `derive_children` |
| 03 · V1 | `voice::tree::proofs::v1_advance_future` | CaDiCaL | 18 | 4 | `discard`、`observe_cache` |
| 03 · V1 | `voice::tree::proofs::v1_cancel` | CaDiCaL | 33 | 3 | `discard` |
| 03 · V1 | `voice::tree::proofs::v1_expire_slot` | CaDiCaL | 33 | 3 | 无 |
| 03 · V1 | `voice::tree::proofs::v1_expire` | CaDiCaL | 33 | 3 | `discard` |
| 03 · V1 | `voice::tree::proofs::v1_tree_operations` | CaDiCaL | 33 | 14 | `discard`、`stage_leaf`、`stage_gaps` |
| 03 · V2 | `voice::session::proofs::v2_receive_commit` | CaDiCaL | 33 | 8 | 无 |
| 03 · V2 | `voice::progress::proofs::v2_progress_and_display` | CaDiCaL | 33 | 7 | 无 |
| 03 · V2 | `reports::ledger::proofs::v2_strict_report_echo` | CaDiCaL | 33 | 5 | 无 |
| 04 · K1 | `reports::ledger::proofs::k1_send_spends_each_attempt` | CaDiCaL | 33 | 6 | 无 |
| 04 · R1 | `reports::ledger::proofs::r1_merge_rechecks_the_live_floor` | CaDiCaL | 49 | 5 | 无 |
| 04 · R1 | `reports::ledger::proofs::r1_peer_display_requires_evidence` | CaDiCaL | 33 | 6 | 无 |
| 04 · A1 | `reports::rotation::proofs::a1_rotation_limits` | CaDiCaL | 33 | 15 | 无 |
| 04 · A1 | `voice::session::proofs::a1_first_grant_at_commit` | CaDiCaL | 33 | 9 | 无 |
| 04 · A2 | `voice::session::proofs::a2_receipt_limits_and_generation` | CaDiCaL | 33 | 8 | 无 |

**TLC 有限模型配置（共 11 项，全部队列清空且 `-fp 1` 复查一致）**

| 配置 | 阶段 | 初态数 | 生成状态 | 去重状态 | 深度 | 路径见证 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| `PermitMC.cfg` | 02 · P1 | 1 | 2,744,228 | 106,702 | 13 | 7 |
| `PermitAuth.cfg` | 02 · P1 | 1 | 8,506,038 | 358,977 | 18 | 8 |
| `PermitReplay.cfg` | 02 · P1 | 8 | 81 | 73 | 13 | 0 |
| `Delivery.cfg` | 03 · V2 | 86 | 563 | 477 | 8 | 11 |
| `Targets.cfg` | 04 · A1 | 1,560 | 3,120 | 1,560 | 1 | 0 |
| `SwitchReplay.cfg` | 04 · A1 | 29 | 299 | 270 | 15 | 0 |
| `SwitchMC.cfg` | 04 · A1 | 10 | 46,416 | 3,299 | 11 | 20 |
| `SwitchRotate.cfg` | 04 · A1 | 6 | 660,904 | 43,149 | 12 | 22 |
| `HandoffReplay.cfg` | 04 · A2 | 120 | 748 | 628 | 6 | 0 |
| `HandoffMC.cfg` | 04 · A2 | 9 | 271,404 | 131,374 | 10 | 17 |
| `HandoffPair.cfg` | 04 · A2 | 2 | 701,268 | 324,024 | 15 | 18 |
:::

## 形式化验证真实拦下了什么？ {#findings}

形式化验证的价值，最直观地体现在它真刀真枪找出了传统测试没有撞上的两处边界时序缺陷。两处问题都已经修复并纳入回归矩阵，可以在下方交互示意图中切换查看修复前后的精确行为差异：

<VerificationBugsDiagram />

1. **阶段 3 拦下：最终采样失格时，语音接收树提前消费了有效帧。** 在原基线实现（`5b5503b1` / `8dcbd9f`）里，`Binding::process_frame` 在第 4 次读钟复查通过后，会进行第 5 次最终读钟。如果恰好在这两次读钟之间发生解绑（共享用例 `rx, 1, sample`），或者当前新轮的短许可先于上一轮宽限期到期（`rx, 2, activeEnd`），旧代码虽然在最后拒绝交付并清空输出，却已经抢先调用了 `Tree::commit`——把 `next` 从 0 推到 1，或者把一张尚在有效期内的迟到帧密钥提前删除。修复后，[`Receipt::check_receive_commit`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session.rs#L275-L289) 在提交接收树前同步复查帧资格、来源与授权、当前轮截止及绑定代次。在同一份基线源码的隔离 A/B 对照中，86 个用例从修复前的 **74 通过 / 12 失败**，在仅加入这一处复查后直接变为 **86 通过 / 0 失败**。
2. **阶段 4 拦下：普通续租意外延长了已在途的上一轮语音回执。** 设想上一轮接收宽限持续到 1,000 ms，而新活动轮刚起步，只拿到一份到 250 ms 的短许可。第 0 ms 认证通过的一帧旧语音，其回执理应受到 250 ms 的双重封顶；但第 100 ms 操作 65 给新轮续租时，原实现（`c3b46fce`）在复查时读取了续租后的最新活动轮截止，导致那张已在途的旧回执竟然报告还剩 **900 ms**。修复后，[`Receipt::for_delivery`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/src/voice/session.rs#L251-L256) 在释放读锁前就将回执上限冻结为 `min(原上限, 签发时活动轮截止)`，后续复查再与当时授权和来源截止取较小值——上限只能缩短、绝不延长：第 100 ms 续租后仅剩 **150 ms**；第 249.999 ms 因不足 1 整毫秒，`chirp_voice_valid_source` 返回状态 2 并清零输出；第 250 ms 彻底过期。当然，如果此时旧轮宽限本身仍未到期，第 250 ms 新抵达的另一帧仍可重新认证并获得属于自己的 750 ms 回执。反向对照实验把 [`handoff-traces.json`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/handoff-traces.json#L13) 中的期望值从 150 改成 151 后，TLC 与 Rust 回放双双立即报错，证明该用例对 1 毫秒偏差具备敏锐分辨力。

## 哪些东西已经证明，哪些不在结论内？ {#boundaries}

形式化验证最忌讳把「在有限模型和给定假设下通过」夸大成「整个软件绝对无懈可击」。下表清晰划出当前四层的验证内容与明确保留的信任假设：

| 层次 | 已纳入验证的内容 | 明确保留的假设与未覆盖边界 |
| --- | --- | --- |
| Rust 共享核心 | 输入约束、状态转移、期限算术、序号/位图规则、上下文绑定与输出清零 | 信任编译器（rustc）与验证器（Kani / CBMC）对所用 Rust 特性的语义；16 层语音树的分层替代契约与完整无界精化仍需人工复核或后续 Verus 证明 |
| 密码库与随机源 | 传给原语的用途、方向、序号与使用次数；认证成功与失败分支分别检查 | 信任 `Cargo.lock` 锁定的 OpenMLS、rustls、底层密码原语与系统随机源满足接口约定；未证明 ML-KEM-1024 / ML-DSA-87 / AES-256-GCM 自身的数学安全性 |
| 房间协调（Go） | 允许丢包、延迟、重复请求、错轮回包以及各端不同步激活；按本机有序流处理决定 | Go 服务端负责全员确认、资格和事务提交，Rust 核心只看见发给本端的材料；有限模型（1～3 人、最多 3 轮、2 条并发回调）不直接外推至十人房或任意线程调度 |
| 宿主与时钟 | 连续时钟计入休眠，显式覆盖跳时、读钟失败、倒退与上界；证书 Unix 秒另行建模 | 信任宿主遵守 C-FFI 指针、借用、引用计数与回执复查契约；范围止于 Rust 检查点，不延伸至真实扬声器播放、网络送达、寄存器物理残留、恒定时间或侧信道 |

此外，本批次全部 Kani 证明与 TLC 搜索均在配备 Apple 芯片的 Mac（`aarch64-apple-darwin`）上完成复验；iOS 真机与模拟器、Android（arm64 / x86_64）与 Windows（x64）目前执行了锁定依赖的编译检查（`cargo check --locked --lib`）并核验构建依赖文件不含任何证明或测试向量，但未在那些目标设备上直接运行求解器。完整的产品运行边界请一并参阅[安全边界与风险](/reference/security)和[实测证据](/reference/security-audit)。

## 在自己的电脑上独立复验与核对指纹 {#reproduce}

整套第一批次验证无需账号、服务器、签名私钥或客户端安装包，任何人都可以在公开源码上从零复跑。

### 准备工作与一键复跑 {#setup}

在 macOS 或 Linux 上准备 Python 3.8+、Git、`curl`、[rustup](https://rustup.rs/)（安装仓库锁定的 Rust `1.101.0`）、本机 C 工具链以及可运行 TLC 的 Java 环境（参考复验使用 OpenJDK 25；macOS 上脚本也会自动探测 Android Studio 等 IDE 自带的 JDK，或通过 `JAVA_HOME` 指定）。

先检出包含第一批次完整验证代码的公开提交，再在仓库根目录执行安装与全套验收：

```sh
git clone https://github.com/YouZiFeiLe/Chirp.git chirp-verify &&
cd chirp-verify &&
git switch --detach dbbf315264f16504692c45c0d33b8eb3cd21fe16 &&
python3 verification/mls/verify.py --setup &&
python3 -B verification/mls/test-verify.py
```

首次带 `--setup` 会联网下载并校验 SHA-256 后的 [Kani 0.69.0](https://github.com/model-checking/kani/releases/tag/kani-0.69.0)、[TLC v1.8.0](https://github.com/tlaplus/tlaplus/releases/tag/v1.8.0) 与 [Z3 4.15.4](https://github.com/Z3Prover/z3/releases/tag/z3-4.15.4)（为 macOS arm64/x64 和 Linux arm64/x64 固定了发行包，Linux 分别要求 glibc 2.34 / 2.39+），并另装 `beta-2026-12-22` 工具链供 Kani 使用（不改动你的默认 Rust 工具链），所有产物均收纳在 `.build/verification-mls/` 内。从空的项目缓存起步，在 Apple 芯片 Mac 上完成安装、40 个 Kani 入口、11 个 TLC 配置、81 项 Rust 回放与 12 项自测约需 **18 分 28 秒**（复用已下载缓存约 18 分 02 秒）。

两条命令都应以退出码 `0` 结束：第一条末尾打印 `PASS kani + tlc + replay`，第二条末尾打印 `Ran 12 tests` 与 `OK`。已有本地环境时可省略 `--setup`；定向调试也可传入 `--only replay`、`--only tlc` 或 `--only kani`（但单项运行不能替代完整验收）。

### 核对两组 SHA-256 输入指纹 {#fingerprints}

[`verify.py`](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/verification/mls/verify.py) 在运行前后会自动比对全部 **84 个输入文件**是否被改动，并在终端打印两组 SHA-256 摘要。复验 `dbbf315` 时，应与下表逐字一致：

| 输入范围（共 84 个文件） | 参考 SHA-256 摘要 |
| --- | --- |
| 原生 Rust 源码、Kani 证明模块、C 头文件、`rust-toolchain.toml`、`Cargo.toml` 与 `Cargo.lock` | `6e9fb57115d79f345b5edd2d10d3fc2e75668e7bfee274900a8c6debbb7d093c` |
| 验证脚本、TLA+ 模型与配置、`ratchet.rs` 集合规格、共享轨迹 JSON 与原生测试向量 | `c4415cf0ffa6099aca6d81fa3d98f69c768de2066c92e8d47a25d6152b6c3af3` |

若你获取的是独立分发的离线复验快照包（例如 `Chirp-Verification-1-4-6e9fb571-c4415cf0`，内含这 84 个原始输入文件、逐文件指纹清单 `evidence/SHA256SUMS`、脱敏结果数据 `evidence/summary.json` 及可离线浏览的 `REPORT.html`），可以在完整项目根目录用 `shasum -a 256 -c ../Chirp-Verification-1-4-6e9fb571-c4415cf0/evidence/SHA256SUMS`（Linux 下使用 `sha256sum -c`）核对全部 84 行均为 `OK`，再从该目录独立复跑验证。

### 可选：运行全部 125 项 Rust 单元测试与发布隔离检查 {#unit-tests}

验收脚本默认精确运行约定的 81 项回放测试；如果你想跑完整个共享核心库的全部 **125 项**单元测试，或核实发布构建确实没有编入任何证明与测试文件，可执行：

```sh
CARGO_HOME="$PWD/.build/cargo-home" \
  cargo test --locked --manifest-path Client/apple/MLS/native/Cargo.toml --lib -- --format pretty
```

核对发布依赖隔离时，在运行 `cargo build --locked --release --lib --manifest-path Client/apple/MLS/native/Cargo.toml` 后检查生成的 `.d` 依赖文件，确认包含生产模块（`ledger.rs`、`permit.rs`、`tree.rs`、`rotation.rs`、`voice/ffi.rs`），且完全不包含 `proofs.rs`、`_replay.rs`、`rollover.rs`、`ratchet.rs` 或 `*-traces.json`。

## 第二批次（阶段 5）：接下来要验证什么？ {#batch-2}

第一批次守住了报告计数、许可时限、语音棘轮与原子换轮这四道最容易在并发边界出错的关口；紧随其后的 **第二批次（第五阶段）**（基线 `b9c79a5f` / `dbbf3152`，初估 31～55 人日）将把形式化验证覆盖到共享 Rust 核心的其余全部关键路径，按 6 条主线分为 15 项任务逐步签收：

1. **基线固定与全量密钥用途核对（5.01–5.02）。** 从 `Room::build_once` 的 [MLS 导出（RFC 9420 §8.5）](https://www.rfc-editor.org/rfc/rfc9420.html#section-8.5)正向追踪，再从 `crypto::seal`、语音帧加密与 TLS 记录层反向清查，列出聊天、报告、轮换补充、语音、`pqKK`、恢复文件与隧道的每一处导出标签、上下文、方向与 Nonce 来源，逐条确认同一逻辑密钥不会重复分配相同 Nonce（对照 [RFC 5116 §3.1](https://www.rfc-editor.org/rfc/rfc5116.html#section-3.1)）。
2. **群聊发送链、16 KiB 封包边界与接收交付（5.03–5.04）。** 用 Kani 验证 `Sender::step/advance`、`Round::seal/open`、`Chat::message` 与 `Session::check_chat`，覆盖 1～10 人、0/1/4096/4097 字节 UTF-8、CBOR 长度进位、16 KiB 整包上限与 `u64::MAX - 1` 边界；并用首条聊天共享轨迹驱动 TLC 与控制接口 57～59。
3. **跨轮与跨用途的报告及语音实际用钥（5.05–5.06）。** 把第一批次的 K1 与 V1 结论一直延伸到真实导出输入、随机 IV、AAD 与换轮归零。
4. **两两 `pqKK` 握手、短码 `SAS` 与 ProVerif 协议证明（5.07–5.09）。** 验证类 [Noise 协议](https://noiseprotocol.org/noise.html)三步握手 `pqKK`（操作 41～43）及普通/候选配对 `SAS`（操作 30～38，确保候选模式在人工比对与双向确认后至多导出一次 32 字节配对密钥），并引入 **[ProVerif](https://bblanche.gitlabpages.inria.fr/proverif/)** 在理想原语与人工比对假设下独立证明会话一致性、收发方向对应与方向/配对密钥的保密性。
5. **身份授权判定、后量子隧道与恢复文件（5.10–5.12）。** 清晰区分「签名验真成功」与「允许访问」（覆盖封禁、撤销、修订下限与双时钟），验证后量子 [TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446.html) 隧道就绪与登录绑定（操作 20～28），以及 v2 `.chirpkey`（96 字节）与 `.chirproot`（32 字节）文件的 Rust/Go 双向恢复互通。
6. **确定性 CBOR、60 个控制操作、C-FFI 与 Miri 内存安全（5.13–5.15）。** 按 [C 头文件](https://github.com/YouZiFeiLe/Chirp/blob/dbbf315264f16504692c45c0d33b8eb3cd21fe16/Client/apple/MLS/native/include/ChirpMLSNative.h)为全部 60 个控制操作与每一处生产 `unsafe` 建立调用方义务清单，核对[确定性 CBOR（RFC 8949）](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2.1) 256 KiB 上限、0/−1/−2 返回语义与缓冲释放；引入 **[Miri](https://github.com/rust-lang/miri)** 定向检查可执行 Rust 路径并配合真实 C 桥核验 18 个导出符号，必要时评估 **[Loom](https://docs.rs/loom/latest/loom/)** 检查原子代次与锁交错，最终在同一提交上完成全量复跑与签收。

::: details 查看第五阶段全部 15 项任务清单与首条聊天共享轨迹

**第五阶段任务拆解（待实施，初估 31～55 人日）**

| 任务编号 | 覆盖模块与核心交付物 | 预计人日 |
| --- | --- | ---: |
| 5.01 | 冻结前四阶段基线、输入摘要与每条性质的前置条件分工 | 1～2 |
| 5.02–5.04 | 全量密钥导出与加密调用表、群聊发送链与 16 KiB 长度证明、接收提交与首条共享轨迹 | 6～10 |
| 5.05–5.06 | 报告/音频状态跨轮跨用途密钥区分、语音帧号到 `frame::seal` 实际用钥对应 | 4～7 |
| 5.07–5.09 | `pqKK` 状态机与重试、普通/候选 `SAS` 输出边界、ProVerif 独立协议证明 | 8～14 |
| 5.10–5.12 | 身份状态验真与访问许可、隧道就绪与登录绑定、v2 `.chirpkey` / `.chirproot` 双向恢复 | 6～11 |
| 5.13–5.14 | 确定性 CBOR 与 60 个控制 ABI 对照表、`unsafe` 义务清单、Miri 内存检查与真实 C 桥 | 4～8 |
| 5.15 | 同提交独立完整复跑、核对协议/ABI/构建隔离不变、整理未决项交协议维护者签收 | 2～3 |

**第五阶段首条聊天共享轨迹（控制接口 57～59，同轮双人）**

1. **超限前置拦截：** 甲在序号 0 提交使整包超过 16 KiB 的文件描述 → 在加密前拒绝，甲下一序号仍为 0。
2. **首份语音许可前收聊：** 甲发送合法文字 0，乙在尚未领到首份语音许可时接收 → 乙仅交付一次，两端下一序号均为 1。
3. **重放拒绝：** 乙再次收到序号 0 → 拒绝且不交付，仍等待 1。
4. **认证失败不推进：** 甲发描述 1，乙先收到被篡改的密文再收到原包 → 第一次不推进，第二次推进至 2（甲全程仅封装一次）。
5. **乱序严格拒绝：** 从乙等待 1 分支，先向乙投递文字 2 → 乙拒收 2 并继续等待 1；按序补投 1、2 后下一序号为 3。
6. **提交后失格不回滚：** 乙在接收链提交 1 后、返回前失去资格 → 本次不交付，已提交的 1 不回滚。
7. **发送后投递失败不复钥：** 甲封包 1 后发生投递失败 → 同轮绝不再复用序号 1 的消息密钥，遵循宿主停止自动重发规则。
:::

想了解实际多端联调、100 次定时换钥与 100 MiB 断点续传的实机测试证据，请继续阅读[安全检查与测试证据](/reference/security-audit)；若准备动手修改共享核心并运行本地测试，请查看[构建服务端与核心回归](/development/building#tests)。
