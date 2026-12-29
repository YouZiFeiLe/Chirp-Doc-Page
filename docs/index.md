---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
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
  <p class="salt-hero-desc">为熟人小圈子打造的端到端加密语音房间。</p>
  <div class="salt-hero-pills">
    <span>ML-KEM-1024 · ML-DSA-87</span>
    <span>DTLS 1.3 X25519MLKEM768</span>
    <span>OpenMLS 0x0022</span>
    <span>60s 同名单无感换钥</span>
    <span>16 层逐帧语音棘轮</span>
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
<div class="reader-note-item">
<Info class="note-icon" :size="17" aria-hidden="true" />

**拿到服务器连接码准备加入？** 直接阅读[第一次通话](/guide/first-call)：核对站点根指纹、保存系统生成的 `.chirpkey` 恢复文件与 20 位随机恢复密码，获批后无需房外提前加好友即可直接入房通话，并随时在房内补做三组数字核验。

</div>
<div class="reader-note-item">
<Info class="note-icon" :size="17" aria-hidden="true" />

**打算自己部署一台 V6 站点？** 从[从零部署 V6](/hosting/)开始，通过 `sh deploy/start.sh` 一键完成离线根初始化并引导首位管理员；若需搭建独立送审或体验站，可继续查看[独立体验与送审站点](/hosting/app-review)。

</div>
</div>

<HomeArchitectureShowcase />

## 文档目录

<DocumentDirectory />
