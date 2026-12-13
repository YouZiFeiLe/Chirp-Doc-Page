<script setup lang="ts">
import { computed } from 'vue'
import {
  AudioLines,
  History,
  Laptop,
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
          detail: 'Connect via chirp://connect, back up .chirpkey v2, verify 3-group PQ-SAS & start calling',
          icon: AudioLines,
        },
        {
          href: `${prefix}/hosting/`,
          title: 'Self-Hosting & Operations',
          detail: 'Deploy V6 with Docker Compose, bootstrap first admin, rotate online certs & recover sites',
          icon: Server,
        },
        {
          href: `${prefix}/clients/shared-and-design`,
          title: 'Client Architecture & Salt Design',
          detail: 'Salt v1.0.1 palette & seagull brand, shared Rust PQC core, Apple, Android & Windows',
          icon: Laptop,
        },
        {
          href: `${prefix}/reference/e2ee-v6`,
          title: 'V6 Post-Quantum E2EE Protocol',
          detail: 'ML-KEM-1024, ML-DSA-87, OpenMLS 0x0022, 60s rekey & 16-level per-frame voice ratchet',
          icon: Network,
        },
        {
          href: `${prefix}/reference/deniability`,
          title: 'Cryptographic Deniability',
          detail: 'Separating long-term identity from symmetric chat MACs, verification matrix & 10-peer test',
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
          detail: 'Diagnose PQ tunnel, UDP 7882 media, and chunk errors, or search all 83 V6 error codes',
          icon: Wrench,
        },
        {
          href: `${prefix}/development/building`,
          title: 'Development & QA',
          detail: 'Build Go 1.27.5 server, Rust 1.100.1 core & native clients; run vectors & room simulations',
          icon: SquareTerminal,
        },
        {
          href: `${prefix}/changelog/`,
          title: 'Changelog & Releases',
          detail: 'V6 breaking post-quantum overhaul details and archived V5 release history',
          icon: History,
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
          detail: '通过连接码入站、保存并校验 .chirpkey v2、完成三组后量子短码互认并开启通话',
          icon: AudioLines,
        },
        {
          href: '/hosting/',
          title: '部署与运维',
          detail: '从零部署 V6 单机服务、引导首位管理员、应用内空间管理、在线证书轮换与灾备恢复',
          icon: Server,
        },
        {
          href: '/clients/shared-and-design',
          title: '客户端架构与海盐设计',
          detail: '海盐（Salt v1.0.1）海鸥视觉规范、跨端 Rust 后量子核心与 Apple / Android / Windows 实现',
          icon: Laptop,
        },
        {
          href: '/reference/e2ee-v6',
          title: 'V6 后量子端到端加密',
          detail: '自建后量子 TLS 1.3 隧道、OpenMLS 0x0022、60 秒换轮与 16 层语音逐帧密钥树全解析',
          icon: Network,
        },
        {
          href: '/reference/deniability',
          title: '可否认性设计',
          detail: '长期身份签名与日常对称认证分离、第三方举证边界表与十人离线可否认性模拟实验',
          icon: ShieldQuestion,
        },
        {
          href: '/reference/security-audit',
          title: '安全边界与链路评估',
          detail: '基于源码快照的六道 V6 后量子防线审计、容器硬化核查、跨语言向量与工程残余风险',
          icon: ShieldCheck,
        },
        {
          href: '/hosting/troubleshooting',
          title: '故障排查与错误码',
          detail: '快速定位后量子隧道、7882/UDP 语音、分块上传问题，并实时检索全部 83 条 V6 错误码',
          icon: Wrench,
        },
        {
          href: '/development/building',
          title: '参与开发与验收',
          detail: '编译 Go 1.27.5 服务端、Rust 1.100.1 核心与三平台原生客户端，运行向量与联调测试',
          icon: SquareTerminal,
        },
        {
          href: '/changelog/',
          title: '更新日志与版本说明',
          detail: 'V6 全面后量子与可否认性破坏性升级说明，以及历代 V5 归档版本记录',
          icon: History,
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
