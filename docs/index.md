---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:27:34+08:00'
title: Chirp V6 知识库
titleTemplate: false
description: "在 Mac 和 iPhone 上看看 Chirp。收到邀请就试试第一次通话，想自己开站可以从 Docker 部署、邀请和每年换证开始。还有语音、文字和文件的交互示意图。"
aside: false
prev: false
next: false
pageClass: docs-overview
---

<script setup>
import EditorialCredit from './.vitepress/theme/components/EditorialCredit.vue'
import AskChirp from './.vitepress/theme/components/AskChirp.vue'
import HomeWelcome from './.vitepress/theme/components/HomeWelcome.vue'
import SourceEdition from './.vitepress/theme/components/SourceEdition.vue'
import ClientGallery from './.vitepress/theme/components/ClientGallery.vue'
import DocumentDirectory from './.vitepress/theme/components/DocumentDirectory.vue'
</script>

<HomeWelcome />

<EditorialCredit />

<AskChirp />

<SourceEdition overview />

## 先看看客户端 {#gallery}

<ClientGallery />

<div class="overview-caption">

点图可以放大。Mac 和 iPhone 模拟器分别演示了不同的场景，昵称、对话和核验数字都是示例。「空间管理」和「管理」仅管理员可见。[单独打开图集](/guide/gallery)

</div>

## 一句「周六见」怎么传到朋友那里？ {#inside}

假设房间里还有两位朋友。切换下图的「说句话」「发消息」和「传文件」，看看声音、文字和照片各走哪条路。

<HomeArchitectureShowcase />

<div class="overview-links">

[站点怎样工作](/reference/architecture)
[通话为什么要换钥](/reference/e2ee-v6#rotation)
[设计选择与取舍](/reference/decisions)

</div>

## 按主题找文档 {#directory}

<DocumentDirectory />

**准备自己开站？** 在信任的服务器上用[预构建镜像启动](/hosting/)，妥善保管站点根备份，再[开通首位管理员](/hosting/verification#bootstrap)。已有站点先读[升级说明](/hosting/maintenance)。

Chirp 是开源软件。项目提供代码和文档，站点由部署者独立运营。使用、部署或分发前，请阅读[隐私说明](/privacy)、[合规指南](/compliance)、[项目声明](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md)和[许可](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE)。

<DocUpdatedMeta />
