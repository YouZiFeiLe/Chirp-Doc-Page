import type { DefaultTheme } from 'vitepress'

export const zhSidebar: DefaultTheme.SidebarItem[] = [
  { text: '文档首页', link: '/' },
  { text: '合规与法律声明', link: '/compliance' },
  {
    text: '成员指南',
    collapsed: false,
    items: [
      { text: '第一次通话', link: '/guide/first-call' },
      { text: '客户端安装与平台', link: '/guide/clients' },
      { text: '设备配对与身份恢复', link: '/guide/devices' },
      { text: '聊天、文件与换钥明细', link: '/guide/chat' },
      { text: '音频调校与个人资料', link: '/guide/audio-and-profile' },
    ],
  },
  {
    text: '部署与运维',
    collapsed: false,
    items: [
      { text: '从零部署 V6', link: '/hosting/' },
      { text: '已有 Nginx 和证书', link: '/hosting/existing-nginx' },
      { text: '内置 Nginx · HTTP-01', link: '/hosting/http-01' },
      { text: '内置 Nginx · DNS-01', link: '/hosting/dns-01' },
      { text: '验收与首位管理员', link: '/hosting/verification' },
      { text: '应用内空间管理', link: '/hosting/admin-console' },
      { text: '升级、换证与灾备恢复', link: '/hosting/maintenance' },
      { text: '命令、配置与数据目录', link: '/hosting/operations' },
      { text: '故障排查', link: '/hosting/troubleshooting' },
    ],
  },
  {
    text: '客户端实现与设计',
    collapsed: false,
    items: [
      { text: '海盐设计与共享内核', link: '/clients/shared-and-design' },
      { text: 'Apple（macOS / iOS）', link: '/clients/apple' },
      { text: 'Android 客户端', link: '/clients/android' },
      { text: 'Windows 客户端', link: '/clients/windows' },
    ],
  },
  {
    text: '架构、协议与安全',
    collapsed: false,
    items: [
      { text: '系统架构与后量子隧道', link: '/reference/architecture' },
      { text: 'V6 后量子端到端加密', link: '/reference/e2ee-v6' },
      { text: '可否认性设计', link: '/reference/deniability' },
      { text: '加密边界与泄露影响', link: '/reference/security' },
      { text: '安全扫描与加密链路评估', link: '/reference/security-audit' },
      { text: '站点 PKI、设备信任与同步', link: '/reference/identity-and-pki' },
      { text: 'V6 接口与原生 ABI 参考', link: '/reference/api' },
      { text: '房间附件传输规范', link: '/reference/attachments' },
      { text: '恢复与根备份格式（v2）', link: '/reference/chirpkey' },
      { text: '诊断日志与 .chirplog', link: '/reference/chirplog' },
      { text: '客户端错误码', link: '/reference/error-codes' },
    ],
  },
  {
    text: '参与开发',
    collapsed: true,
    items: [
      { text: '服务端构建与协议回归', link: '/development/building' },
      { text: '各平台客户端构建', link: '/development/clients' },
      { text: '跨端联调与人工验收', link: '/development/testing' },
    ],
  },
  {
    text: '更新日志',
    collapsed: false,
    items: [
      { text: '版本发布概览', link: '/changelog/' },
      { text: 'V6 · 全面后量子加密与可否认性重构', link: '/changelog/2026-12-13-v6' },
      { text: '[V5 归档] 2026.12.6.B1-alpha', link: '/changelog/2026-12-06-b1-alpha' },
      { text: '[V5 归档] 2026.12.2.N5-alpha', link: '/changelog/2026-12-02-n5-alpha' },
      { text: '[V5 归档] 2026.11.29-2', link: '/changelog/2026-11-29-2' },
      { text: '[V5 归档] 2026.11.27-1', link: '/changelog/2026-11-27-1' },
    ],
  },
]

export const enSidebar: DefaultTheme.SidebarItem[] = [
  { text: 'Overview', link: '/en/' },
  { text: 'Compliance & Legal Notice', link: '/en/compliance' },
  {
    text: 'Member Guide',
    collapsed: false,
    items: [
      { text: 'First Call', link: '/en/guide/first-call' },
      { text: 'Clients & Platforms', link: '/en/guide/clients' },
      { text: 'Devices, Pairing & Recovery', link: '/en/guide/devices' },
      { text: 'Chat, Files & Rotation', link: '/en/guide/chat' },
      { text: 'Audio & Profile', link: '/en/guide/audio-and-profile' },
    ],
  },
  {
    text: 'Self-Hosting & Ops',
    collapsed: false,
    items: [
      { text: 'Getting Started (V6)', link: '/en/hosting/' },
      { text: 'Existing Nginx & Certs', link: '/en/hosting/existing-nginx' },
      { text: 'Bundled Nginx · HTTP-01', link: '/en/hosting/http-01' },
      { text: 'Bundled Nginx · DNS-01', link: '/en/hosting/dns-01' },
      { text: 'Verification & First Admin', link: '/en/hosting/verification' },
      { text: 'In-App Space Management', link: '/en/hosting/admin-console' },
      { text: 'Upgrades, Rotation & Recovery', link: '/en/hosting/maintenance' },
      { text: 'CLI, Config & Data Layout', link: '/en/hosting/operations' },
      { text: 'Troubleshooting', link: '/en/hosting/troubleshooting' },
    ],
  },
  {
    text: 'Client Architecture',
    collapsed: false,
    items: [
      { text: 'Salt Design & Shared Core', link: '/en/clients/shared-and-design' },
      { text: 'Apple (macOS / iOS)', link: '/en/clients/apple' },
      { text: 'Android Client', link: '/en/clients/android' },
      { text: 'Windows Client', link: '/en/clients/windows' },
    ],
  },
  {
    text: 'Architecture & Security',
    collapsed: false,
    items: [
      { text: 'Architecture & PQ Tunnel', link: '/en/reference/architecture' },
      { text: 'V6 Post-Quantum E2EE', link: '/en/reference/e2ee-v6' },
      { text: 'Cryptographic Deniability', link: '/en/reference/deniability' },
      { text: 'Security Boundaries & Impact', link: '/en/reference/security' },
      { text: 'Security Audit & E2EE Review', link: '/en/reference/security-audit' },
      { text: 'Site PKI, Devices & Sync', link: '/en/reference/identity-and-pki' },
      { text: 'V6 API & Native ABI Reference', link: '/en/reference/api' },
      { text: 'Attachment Transport Spec', link: '/en/reference/attachments' },
      { text: '.chirpkey & .chirproot (v2)', link: '/en/reference/chirpkey' },
      { text: 'Diagnostics & .chirplog', link: '/en/reference/chirplog' },
      { text: 'Client Error Codes', link: '/en/reference/error-codes' },
    ],
  },
  {
    text: 'Development',
    collapsed: true,
    items: [
      { text: 'Server Build & Protocol Tests', link: '/en/development/building' },
      { text: 'Native Client Builds', link: '/en/development/clients' },
      { text: 'Integration & Manual QA', link: '/en/development/testing' },
    ],
  },
  {
    text: 'Changelog',
    collapsed: false,
    items: [
      { text: 'Release Overview', link: '/en/changelog/' },
      { text: 'V6 · Full Post-Quantum & Deniability Overhaul', link: '/en/changelog/2026-12-13-v6' },
      { text: '[V5 Archive] 2026.12.6.B1-alpha', link: '/en/changelog/2026-12-06-b1-alpha' },
      { text: '[V5 Archive] 2026.12.2.N5-alpha', link: '/en/changelog/2026-12-02-n5-alpha' },
      { text: '[V5 Archive] 2026.11.29-2', link: '/en/changelog/2026-11-29-2' },
      { text: '[V5 Archive] 2026.11.27-1', link: '/en/changelog/2026-11-27-1' },
    ],
  },
]
