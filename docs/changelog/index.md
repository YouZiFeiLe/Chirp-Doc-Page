# 更新日志与版本说明

本栏目记录 Chirp 每次功能演进、协议调整与跨端优化的**设计方案、实现原理、安全性分析与实施验收结果**，并与对应的 GitHub Releases 版本号一一对应，方便成员、自托管运维人员与开发者追溯每次变更的完整背景与影响范围。

::: info 版本号约定
Chirp 客户端与跨端迭代采用 **`YYYY.MM.DD-N`**（或预览归档标签如 **`2026.12.2.N5-alpha`**）标记发布批次。状态为「已发布」的版本已正式发布对应 [GitHub Releases](https://github.com/YouZiFeiLe/Chirp/releases) 归档；若存在标有「待发布」的条目，则表示代码与文档已完成对齐、正等待正式打标发布。
:::

## 版本列表

| Release 版本号 | 状态 | 发布日期 | 核心变更摘要 | 覆盖范围 |
| --- | --- | --- | --- | --- |
| [`2026.12.6.B1-alpha`](/changelog/2026-12-06-b1-alpha) | [已发布](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.6.B1-alpha)（**破坏性更新**） | 2026-12-06 | **服务可观测性、维护窗口、入房排队与全端体验革新**：业务库推进至 Schema `26`、授权库推进至 Schema `2`（仅空库建表且不迁移旧库）；新增零隐私遥测与 LiveKit Prometheus 监控、管理台「状态」四子页（运行监控 / 通话质量 / 维护与清理 / 服务配置）与 `2026.12.6` 构建 `1` 基线；实现平滑入房 64 人 FIFO 排队、普通入房二次确认、附件按对象细粒度并发锁与发送者投递回执；四端新增个人诊断面板与分级到期提醒，macOS/Windows 迁入单窗口（Windows 新增原生系统托盘），Android 换装新自适应盾牌图标、Material You 与 Navigation3。 | Go 服务端 · macOS · iOS · Android · Windows |
| [`2026.12.2.N5-alpha`](/changelog/2026-12-02-n5-alpha) | [已发布](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.12.2.N5-alpha)（**破坏性更新**） | 2026-12-02 | **架构大清洗、平滑入房与开麦意图保留**：业务库推进至 Schema `24`（仅空库建表并严格校验结构，授权库保持 Schema `1`）、移除废弃 API 与迁移路径、新增已互信成员平滑入房（`smooth_join`）与跨端开麦意图保留、音频抢占离房与 MLS 时钟加固，同步更新全端 SDK 与工具链；Android 预编译 APK 更换为 `ChirpApp Github Version` 签名证书。 | Go 服务端 · macOS · iOS · Android · Windows |
| [`2026.11.29-2`](/changelog/2026-11-29-2) | [已发布](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.11.29-2) | 2026-11-29 | **服务端性能与维护升级、V5 增量授权及跨端附件流控优化**：事件驱动在场同步与 LiveKit Webhook、附件分段限速下载、V5 授权库分行存储与四端增量验证、头像 4 MP 上限与 SQLite 定期维护，以及四端 `2026.11.29`（构建 `2`）交互与主题修复。 | Go 服务端 · macOS · iOS · Android · Windows |
| [`2026.11.27-1`](/changelog/2026-11-27-1) | [已发布](https://github.com/YouZiFeiLe/Chirp/releases/tag/2026.11.27-1) | 2026-11-27 | **原生客户端登录恢复与本机解锁**：四端共用基于设备私钥签名与系统生物识别 / Windows Hello 绑定的冷启动登录恢复协议；同步补充各端与管理台 GitHub 仓库入口。 | Go 服务端 · macOS · iOS · Android · Windows |

## 阅读建议

- **普通成员与管理员**：查看对应版本页的「为什么变更，用户能获得什么」或「核心变更总览」以及「升级与迁移操作指南」，即可快速了解平滑入房、音频路由变化以及更新前需提前保管 `.chirpkey` 的注意事项。
- **自托管部署者**：每次涉及服务端接口或表结构调整时，版本页会明确标出数据库兼容方式（例如 `2026.11.27-1` 与 `2026.11.29-2` 保持业务库 schema `23`；`2026.12.2.N5-alpha` 推进至业务库 schema `24` 与授权库 schema `1`；`2026.12.6.B1-alpha` 推进至业务库 schema `26` 与授权库 schema `2`，且**均不支持从旧库原地升级**）。
- **开发者与审计人员**：可直接阅读协议字节编码、测试向量、平台原生安全容器实现细节以及各端自动化/真机验收结论，并顺着文中源码链接直达 `YouZiFeiLe/Chirp` 仓库对应提交。
