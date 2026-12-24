---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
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
  <h2 class="salt-hero-title">和朋友，放心聊<span class="accent-dot">。</span></h2>
  <p class="salt-hero-desc">为熟人小圈子打造的端到端加密语音房间。你自管服务器，我们守好端到端加密——每帧语音、每句聊天、每个文件，离开设备前全部加锁；点开即聊，所有后量子密码学细节都藏在幕后。</p>
  <div class="salt-hero-pills">
    <span>ML-KEM-1024 · ML-DSA-87</span>
    <span>OpenMLS 0x0022</span>
    <span>chirp-room-security-v1</span>
    <span>60s 同名单无感换钥</span>
    <span>16 层逐帧语音棘轮</span>
    <span>最多 10 人 / 房</span>
  </div>
</div>

<div class="compliance-banner" role="region" aria-label="合规与法律声明">
  <div class="compliance-banner-body">
    <Scale class="compliance-banner-icon" :size="20" aria-hidden="true" />
    <div>
      <p class="compliance-banner-title">合规与法律声明（COMPLIANCE.md）</p>
      <p class="compliance-banner-desc">Chirp 是以技术分享为目的的开源项目，作者不运营任何公开通信服务、不提供持续技术支持、不获取收入或对价。使用、复制、分发、修改或部署本项目前，请务必阅读完整合规声明与<a href="/privacy">隐私说明</a>。</p>
    </div>
  </div>
  <a class="compliance-banner-cta" href="/compliance">
    <span>阅读完整声明</span>
    <ArrowRight :size="16" aria-hidden="true" />
  </a>
</div>

<div class="reader-note" role="note">
<Info class="note-icon" :size="17" aria-hidden="true" />

**拿到服务器连接码准备加入？** 直接阅读[第一次通话](/guide/first-call)：核对站点根指纹、保存系统生成的 `.chirpkey` 恢复文件与 20 位随机恢复密码，获批后无需房外提前加好友即可直接入房通话，并随时在房内补做三组数字核验。**打算自己部署一台 V6 站点？** 从[从零部署 V6](/hosting/)开始，通过 `sh deploy/start.sh` 一键完成离线根初始化并引导首位管理员；若需搭建独立送审或体验站，可继续查看[独立体验与送审站点](/hosting/app-review)。

</div>

Chirp V6（协议 `protocol: 6`，应用协议锁定 `chirp-room-security-v1`，语音套件 `chirp-voice-tree-v2`，单 SQLite 数据库 `schema: 102`）从底层全面转向[后量子密码学](https://zh.wikipedia.org/wiki/%E5%90%8E%E9%87%8F%E5%AD%90%E5%AF%86%E7%A0%81%E5%AD%A6)（[NIST FIPS 203 ML-KEM-1024](https://csrc.nist.gov/pubs/fips/203/final) 与 [NIST FIPS 204 ML-DSA-87](https://csrc.nist.gov/pubs/fips/204/final)），不支持从 V5 或旧版 `schema 101` 原地升级。每间房最多容纳 **10 人**（含候场者），新人看不到入房前的历史消息，离房后本机立即清空本次聊天与未保存的附件缓存。

在房间体验与安全模型上，最新一代协议实现了两项关键跃升：一方面，**合法成员设备在首次建组通过后自动固定身份（TOFU）即可直接进入端到端加密通话**，无需再被繁琐的房外添加好友或进房前强制核验拦在门外，同时通过服务端盲转的定长加密报告在界面明确呈现「安全等级受限 / 已就绪」与双语降级警告；另一方面，**同名单例行 60 秒换轮支持无感连续交接**，将每轮独立重建 [OpenMLS](https://datatracker.ietf.org/doc/html/rfc9420) 群组与逐帧语音密钥树无缝隐藏在流畅通话之下。

<HomeArchitectureShowcase />

## 文档目录

<DocumentDirectory />

<DeveloperNote />
