---
title: Chirp V6 知识库
titleTemplate: false
aside: false
prev: false
next: false
pageClass: docs-overview
---

<script setup>
import { ArrowRight, Info, Scale } from '@lucide/vue'
import SourceEdition from './.vitepress/theme/components/SourceEdition.vue'
import DocumentDirectory from './.vitepress/theme/components/DocumentDirectory.vue'
</script>

# Chirp V6 知识库

<SourceEdition />

<div class="salt-hero">
  <p class="salt-hero-eyebrow">Chirp V6 · 全链路后量子端到端加密</p>
  <h2 class="salt-hero-title">和朋友聊一会儿<span class="accent-dot">。</span></h2>
  <p class="salt-hero-desc">面向熟人小组的自托管语音房间：自建 ML-KEM-1024 / ML-DSA-87 后量子隧道、OpenMLS 0x0022 每分钟独立换轮、16 层逐帧语音密钥树，以及分离长期签名与日常对称认证的可否认性设计。</p>
  <div class="salt-hero-pills">
    <span>ML-KEM-1024 · ML-DSA-87</span>
    <span>OpenMLS 0x0022</span>
    <span>16 层逐帧语音棘轮</span>
    <span>消息来源可否认性</span>
    <span>最多 10 人 / 房</span>
  </div>
</div>

<div class="compliance-banner" role="region" aria-label="合规与法律声明">
  <div class="compliance-banner-body">
    <Scale class="compliance-banner-icon" :size="20" aria-hidden="true" />
    <div>
      <p class="compliance-banner-title">合规与法律声明（COMPLIANCE.md）</p>
      <p class="compliance-banner-desc">Chirp 是以技术分享为目的的开源项目，作者不运营任何公开通信服务、不提供持续技术支持、不获取收入或对价。使用、复制、分发、修改或部署本项目前，请务必阅读完整合规声明。</p>
    </div>
  </div>
  <a class="compliance-banner-cta" href="/compliance">
    <span>阅读完整声明</span>
    <ArrowRight :size="16" aria-hidden="true" />
  </a>
</div>

<div class="reader-note" role="note">
<Info class="note-icon" :size="17" aria-hidden="true" />

**拿到服务器连接码准备加入？** 直接阅读[第一次通话](/guide/first-call)，核对站点根指纹、导出 `.chirpkey` 并完成三组后量子短码互认。**打算自己部署一台 V6 站点？** 从[从零部署 V6](/hosting/)开始，通过 `sh deploy/start.sh` 一键完成离线根备份初始化并引导首位管理员。

</div>

Chirp V6 是从 V5 破坏性重构而来的全新后量子版本（协议 `protocol: 6`，单 SQLite `schema: 101`，不支持从 V5 或 schema 100 原地迁移）。每间房最多容纳 **10 人**（含候场者），新人看不到入房前的历史消息，离房后本机清空本次聊天与附件缓存，需要保留的文件可由接收者主动另存。

在安全模型上，**服务器仅处理账号审批、准入控制、信令协调与密文转发，所有语音、文字、图片与附件的解密密钥始终只留在成员设备端**：

- **全链路抗量子**：内层自建 TLS 1.3 隧道、站点离线根与设备证书链、四包承诺后量子短码（PQ-SAS）、两两 `pqKK` 握手以及每轮独立创建的 OpenMLS `0x0022` 群组，全面采用 NIST 标准化后量子原语（ML-KEM-1024 与 ML-DSA-87）。
- **双尺度换钥与逐帧前向保密**：房内每约 60 秒独立新建 OpenMLS 群组阻断跨轮延续，同时为每位发言者维护 16 层 HKDF-SHA384 二叉语音密钥树，每帧 Opus 语音消耗一把叶密钥并随即擦除。
- **工程化的消息来源可否认性**：长期身份签名严格限定于站点、设备证书链与本人撤销声明，日常文字与文件描述仅采用两两对称密钥计算的逐接收者 HMAC-SHA384，当场可核验来源而事后无法单凭记录向第三人举证。

想先直观理解一次通话背后的数据路径与加密边界，可以从[系统架构与后量子隧道](/reference/architecture)、[V6 后量子端到端加密](/reference/e2ee-v6)与[可否认性设计](/reference/deniability)读起。

## 文档目录

<DocumentDirectory />
