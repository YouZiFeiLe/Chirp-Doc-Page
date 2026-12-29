---
createdAt: '2026-11-27T17:38:01+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Chirp 版本发布概览与更新日志归档，涵盖最新 2026.12.29.B1-alpha WebRTC DTLS 1.3 后量子传输与全四端升级、V6 房间安全 v1 与无感换轮，以及历史 V5 版本归档。
---

# 更新日志与版本发布

本栏目记录 Chirp 的主要版本演进。当前主线为 **V6（`chirp-room-security-v1` + `chirp-voice-tree-v2`，SQLite `schema 102`）**；更早期的 V5 Alpha 记录已保留为历史归档供演进参考。

## 当前主线版本（V6）

| 日期 / 版本 | 核心里程碑 | 详情 |
| --- | --- | --- |
| **`2026.12.29.B1-alpha`**（源码快照 · [`4dfd4ab`](https://github.com/YouZiFeiLe/Chirp/commit/4dfd4ab76a6be2fd06e649a63d1c93adda2232f4) · 2026-12-29） | **WebRTC DTLS 1.3 混合后量子传输与全四端完善**：LiveKit `v1.14.1` + `Chirp-Media-SDK` 优先协商 `DTLS 1.3 (0xFEFC)` + `X25519MLKEM768 (0x11ec)`（含 Windows Pion DTLS `v4.0.4`）；全四端自助删除账号与精确 CBOR `null` 回执；5 平台 `PRIVACY.md`；全四端选定即发附件；iOS 锁屏保麦/来电离房/混音；Android Chirp OSF 发布签名与 `versionCode 1` 重置；Rust `1.101.0` / LiveKit Android `2.32.0` / `.NET 11.0.101+` / 102 项错误码 | [阅读本次完整更新说明 →](/changelog/2026-12-29-v6-dtls-pq-and-clients) |
| [`2026.12.24.B1-alpha`](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.24.B1-alpha)（最新已发布 Release · 2026-12-24） | **房间安全 v1、同名单无感换轮与全端升级（`bc5aacf`）**：源码预览版（暂不含预编译客户端）；`POST /session/profile` 协议锁定、`schema 102`、有界 CBOR-seq 目录、信任库 v1（15.7× 容量与账号备注）、TOFU 自动入房与房内 PQ-SAS、26B/42B/35B 加密核验报告与双语降级警告、`chirp-voice-tree-v2` 60 秒无感换轮、macOS 自助删号与菜单栏、独立 `--demo` 送审站、Coast 官网及 103 项错误码 | [阅读本次完整更新说明 →](/changelog/2026-12-24-v6-room-security) |
| **2026-12-13 · V6 初始基线** | **全面后量子密码与可否认性破坏性重构（`438c015`）**：内层 ML-KEM-1024 / ML-DSA-87 TLS 1.3 隧道、站点离线根与 COSE_Sign1 设备链、OpenMLS `0x0022` 60 秒自动重建、65,536 槽二叉树每帧语音棘轮、对称每接收人 MAC 可否认群聊、应用内 428 空间管理与海盐 Salt v1.0.1 视觉系统 | [阅读 V6 初始重构说明 →](/changelog/2026-12-13-v6) |

## 历史版本归档（V5 · 仅供演进参考）

::: info V5 归档说明
以下四个版本均属于 **V5 旧架构**（基于 Passkeys、独立 `authorization.db`、`vodozemac` 与 Web 管理台），已由 V6 全面取代，**无法直接升级至 V6**。
:::

| 版本号 | 发布日期 | 核心主题 | 详情 |
| --- | --- | --- | --- |
| `2026.12.6.B1-alpha` | 2026-12-06 | V5 服务可观测性、维护窗口、入房排队与四端体验升级 | [查看归档 →](/changelog/2026-12-06-b1-alpha) |
| `2026.12.2.N5-alpha` | 2026-12-02 | V5 破坏性架构大清洗、平滑入房与开麦意图保留 | [查看归档 →](/changelog/2026-12-02-n5-alpha) |
| `2026.11.29-2` | 2026-11-29 | V5 服务端性能、增量授权及跨端附件分段流控优化 | [查看归档 →](/changelog/2026-11-29-2) |
| `2026.11.27-1` | 2026-11-27 | V5 原生客户端冷启动登录恢复与本机解锁 | [查看归档 →](/changelog/2026-11-27-1) |
