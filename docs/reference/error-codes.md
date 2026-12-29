---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: 按 Chirp V6 客户端弹窗显示的错误码、简体中文或英文提示快速检索原因与处理建议，完整覆盖 102 项客户端与协议错误码。
---

<script setup>
import ErrorCodeFilter from '../.vitepress/theme/components/ErrorCodeFilter.vue'
import upstream from '../../upstream.json'
const clientErrorSwift = `https://github.com/${upstream.repository}/blob/${upstream.revision}/Client/apple/Shared/ClientError.swift`
const zhErrors = `https://github.com/${upstream.repository}/blob/${upstream.revision}/Client/apple/Shared/Resources/zh-Hans.lproj/Errors.strings`
</script>

# 客户端错误码

客户端弹窗中出现异常提示时，可在下方搜索框输入完整的英文错误码（例如 `PROFILE_MISMATCH`、`CLIENT_V6_VERIFICATION`、`LAST_ADMIN`），或输入中文 / 英文提示语中的任意关键词进行实时过滤。

下表由 `npm run sync:errors` 直接从上游 V6 源码快照同步生成，完整覆盖 **102 项**客户端与协议错误码（随着四端全面支持自助删除账号，已移除旧版 `CLIENT_ACCOUNT_DELETION_UNAVAILABLE`；并同步更新 `CLIENT_AUDIO_TAKEN_OVER` 以覆盖蜂窝/系统通话与麦克风被抢占场景）。

## 容易误判的重点安全与协议错误码

- **`PROFILE_MISMATCH` / `PROFILE_REQUIRED`**：内层后量子隧道建立后的首包 `POST /session/profile` 协议锁定未通过（当前要求 `chirp-room-security-v1`）。通常说明客户端与服务端不是同一代协议版本（例如旧客户端连到了 `schema 102` 新站，或反之），请升级到配套版本，切勿强行降级。
- **`CLIENT_V6_VERIFICATION`（「安全校验未通过，操作已停止。」）**：涵盖多种底层加密、证书或协议校验失败。单凭此码无法直接定位到某张证书或某步算法，请记录触发步骤、时间戳与版本后结合 [`.chirplog`](/reference/chirplog) 排查。
- **`IDENTITY_BLACKLISTED`（「此账号或设备已被永久撤销，恢复文件不能解除封禁。」）**：除明确撤销或永久封禁外，当授权刷新找不到与本机完全匹配的有效记录（如目录缺失本机）时也会触发该码。请先停止使用该身份并联系管理员核实；真正的封禁无法通过 `.chirpkey` 解除。
- **`CLIENT_AUTHORIZATION_STALE`（「授权状态缺失或已过期，请重新验证。」）**：既可能来自 60 秒授权快照超时或版本回退，也可能是**加密信任库在同一版本号下出现了与本地摘要不符的不同密文**。反复出现时请核对系统时钟、站点历史与本地信任记录，切勿盲目清空本机账号。
- **`CLIENT_GROUP_IDENTITY_INVALID`（「安全群组身份或客户端签名验证失败」）**：也会在本机 LiveKit 身份与房间分配的媒体别名不一致时触发；请离房并核查连接，**切勿据此推断聊天或语音带有长期设备签名**。

::: tip 其他高频新增错误码速查
- **`DIRECTORY_LIMIT` / `DIRECTORY_INVALID`**：全站授权目录超出流控上限（`> 2048` 账号 / `8192` 设备 / `8 MiB`）或在流式传输中发生截断/校验失败。
- **`TRUST_STORE_FULL` / `TRUST_CHANGED` / `TRUST_SYNC_INVALID`**：信任库明文达到 `262,080 B` 上限（可在「管理未核验设备」清理未核验条目），或对方固定身份发生冲突、同步密文校验未通过。
- **`LAST_ADMIN` / `CLIENT_ACCOUNT_DELETION_UNCERTAIN`**：站点最后一位可用管理员无法自助删除账号；后者表示删号请求在网络中断时未收到明确回执，请重新尝试登录确认账号是否已成功删除。
- **`NETWORK_TIME_REQUIRED`**：系统时间与网络时间（NTP `UDP 123`）偏差超过 2 秒，请开启系统自动日期与时间后重试。
- **`CLIENT_SERVER_CONFIGURATION_CHANGED`**：站点根指纹变更或在线证书代次回退，请立即停止连接并经独立信道向管理员核实。
:::

## V6 错误码全量检索（102 项）

<ErrorCodeFilter>

<!--@include: ../.vitepress/data/apple-errors.inc.md-->

</ErrorCodeFilter>

::: info 协议错误解析与隐私约束
- V6 内层 HTTP/2 业务接口返回的是**确定性 CBOR 文本错误码**（管理挑战 `428` 与许可替换 `ROUND_REPLACED` 为 CBOR 映射）；外层 `/v6/transfers/*/chunks/*` 分块传输则可能返回 JSON 或反向代理网关响应。
- 客户端仅解码白名单错误码，绝不直接向用户界面回显未经校验的服务端原始错误字符串，也不在错误对象或日志中夹带连接码、口令、票据或密钥；无法识别的服务端错误统一归类为 `CLIENT_UNKNOWN_SERVER_ERROR`。
- 需要核对完整 Swift 枚举与本地化原文，可查阅上游源码 <a :href="clientErrorSwift"><code>ClientError.swift</code></a> 与 <a :href="zhErrors"><code>Errors.strings</code></a>，并结合[故障排查](/hosting/troubleshooting)定位根因。
:::
