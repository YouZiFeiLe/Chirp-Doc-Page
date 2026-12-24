<script setup lang="ts">
import { computed } from 'vue'
import {
  AudioLines,
  History,
  Laptop,
  MessageCircle,
  Network,
  Scale,
  Server,
  ShieldCheck,
  ShieldQuestion,
  SquareTerminal,
  Wrench,
} from '@lucide/vue'
import { useData, withBase } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))

const entries = computed(() => {
  const prefix = isEn.value ? '/en' : ''
  return isEn.value
    ? [
        {
          href: `${prefix}/guide/first-call`,
          title: 'Member Guide',
          detail: 'Connect via chirp://connect, save .chirpkey + 20-char recovery password, auto-join & verify in-room',
          icon: AudioLines,
        },
        {
          href: `${prefix}/hosting/`,
          title: 'Self-Hosting & Operations',
          detail: 'Deploy Schema 102 V6 stack, bootstrap admin, run an independent demo/review site & rotate certs',
          icon: Server,
        },
        {
          href: `${prefix}/clients/shared-and-design`,
          title: 'Client Architecture & Salt/Coast Design',
          detail: 'Salt palette & Coast illustrations, shared Rust PQC core, Apple, Android & Windows',
          icon: Laptop,
        },
        {
          href: `${prefix}/reference/e2ee-v6`,
          title: 'V6 Post-Quantum E2EE Protocol',
          detail: 'chirp-room-security-v1, OpenMLS 0x0022, seamless 60s rotation (voice-tree-v2) & 16-level voice tree',
          icon: Network,
        },
        {
          href: `${prefix}/reference/deniability`,
          title: 'Cryptographic Deniability',
          detail: 'Separating long-term identity from symmetric chat MACs & trust reports, plus 10-peer simulation',
          icon: ShieldQuestion,
        },
        {
          href: `${prefix}/reference/security-audit`,
          title: 'Security Boundaries & Audit',
          detail: 'Six-layer V6 PQC defense chain, container hardening, test vectors & honest engineering limits',
          icon: ShieldCheck,
        },
        {
          href: `${prefix}/hosting/troubleshooting`,
          title: 'Troubleshooting & Error Codes',
          detail: 'Diagnose PQ tunnel, profile mismatch, UDP 7882 media, and search all 103 V6 error codes',
          icon: Wrench,
        },
        {
          href: `${prefix}/development/building`,
          title: 'Development & QA',
          detail: 'Build Go 1.27.5 server, Rust 1.100.1 core & native clients; run vectors & 3-platform room tests',
          icon: SquareTerminal,
        },
        {
          href: `${prefix}/changelog/`,
          title: 'Changelog & Releases',
          detail: 'Room Security v1 & Seamless Rotation update, V6 overhaul notes, and archived V5 history',
          icon: History,
        },
        {
          href: `${prefix}/developer-note`,
          title: 'Developer’s Note',
          detail: 'A personal note from YouZiFeiLe on building Chirp V6, trade-offs, and honest boundaries',
          icon: MessageCircle,
        },
        {
          href: `${prefix}/privacy`,
          title: 'Privacy & Official App Store Distribution',
          detail: 'Apple client data practices, self-service account deletion, and Mac App Store / App Store grant',
          icon: Scale,
        },
        {
          href: `${prefix}/compliance`,
          title: 'Compliance & Legal Notice',
          detail: 'Project scope, cryptography export notice, GDPR Art. 25, PRC law notice & disclaimer',
          icon: Scale,
        },
      ]
    : [
        {
          href: '/guide/first-call',
          title: '成员使用指南',
          detail: '连接码入站、保存 .chirpkey 与自动生成的 20 位恢复密码、自动入房通话并随时在房内补做核验',
          icon: AudioLines,
        },
        {
          href: '/hosting/',
          title: '部署与运维',
          detail: '从零部署 Schema 102 V6 服务、引导首位管理员、搭建独立体验/送审站、轮换证书与灾备恢复',
          icon: Server,
        },
        {
          href: '/clients/shared-and-design',
          title: '客户端架构与海盐/海岸设计',
          detail: '海盐视觉规范与海岸水彩插画、跨端 Rust 后量子核心与 Apple / Android / Windows 实现',
          icon: Laptop,
        },
        {
          href: '/reference/e2ee-v6',
          title: 'V6 后量子端到端加密',
          detail: 'chirp-room-security-v1、OpenMLS 0x0022、同名单 60 秒无感换轮（voice-tree-v2）与逐帧语音树',
          icon: Network,
        },
        {
          href: '/reference/deniability',
          title: '可否认性设计',
          detail: '长期身份签名与聊天 MAC / 核验报告分离、第三方举证边界表与十人离线模拟实验',
          icon: ShieldQuestion,
        },
        {
          href: '/reference/security-audit',
          title: '安全边界与链路评估',
          detail: '基于源码快照的六道 V6 后量子防线审计、容器硬化核查、跨语言向量与坦诚的残余风险',
          icon: ShieldCheck,
        },
        {
          href: '/hosting/troubleshooting',
          title: '故障排查与错误码',
          detail: '快速定位后量子隧道、协议不匹配、7882/UDP 语音与分块问题，并检索全部 103 条 V6 错误码',
          icon: Wrench,
        },
        {
          href: '/development/building',
          title: '参与开发与验收',
          detail: '编译 Go 1.27.5 服务端、Rust 1.100.1 核心与三平台原生客户端，运行向量与跨端联调测试',
          icon: SquareTerminal,
        },
        {
          href: '/changelog/',
          title: '更新日志与版本说明',
          detail: '房间安全 v1 与同名单无感换轮更新、V6 全面后量子升级说明以及历代 V5 归档记录',
          icon: History,
        },
        {
          href: '/developer-note',
          title: '开发者留言',
          detail: '来自 YouZiFeiLe 的个人留言：Chirp V6 的设计取舍、可否认性、安全边界与坦诚说明',
          icon: MessageCircle,
        },
        {
          href: '/privacy',
          title: '隐私说明与官方商店分发',
          detail: 'Apple 客户端数据处理边界、自助删号说明，以及 Mac App Store / App Store 官方分发授权',
          icon: Scale,
        },
        {
          href: '/compliance',
          title: '合规与法律声明',
          detail: '项目定位与边界、密码学出口管制、GDPR 第 25 条对接、中国法特别声明与一般免责',
          icon: Scale,
        },
      ]
})
</script>

<template>
  <ul class="document-directory">
    <li v-for="entry in entries" :key="entry.href">
      <a :href="withBase(entry.href)">
        <component :is="entry.icon" :size="19" :stroke-width="1.65" aria-hidden="true" />
        <span class="entry-title">{{ entry.title }}</span>
        <span class="entry-detail">{{ entry.detail }}</span>
      </a>
    </li>
  </ul>
</template>
