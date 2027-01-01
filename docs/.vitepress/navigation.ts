import type { DefaultTheme } from 'vitepress'

export interface ReleaseSidebarItem extends DefaultTheme.SidebarItem {
  subtitle?: string
  badge?: string
  badgeTone?: 'current' | 'archived'
  dividerBefore?: boolean
  aliases?: string[]
  items?: ReleaseSidebarItem[]
}

type EntryMeta = {
  subtitle?: [zh: string, en: string]
  badge?: [zh: string, en: string]
  badgeTone?: 'current' | 'archived'
  dividerBefore?: boolean
  aliases?: [zh: string[], en: string[]]
}
type Entry = [path: string, zh: string, en: string, meta?: EntryMeta]
type Group = { title: [string, string]; open?: boolean; pages: Entry[] }

const groups: Group[] = [
  {
    title: ['使用 Chirp', 'Using Chirp'],
    open: true,
    pages: [
      ['/guide/gallery', '看看客户端', 'App gallery'],
      ['/guide/clients', '安装与更新', 'Install and update'],
      ['/guide/first-call', '第一次通话', 'Your first call'],
      ['/guide/rooms-and-friends', '房间与好友核验', 'Rooms and friends'],
      ['/guide/chat', '聊天与传文件', 'Chat and share files'],
      ['/guide/audio-and-profile', '声音与个人资料', 'Audio and profile'],
      ['/guide/devices', '换设备、恢复与注销', 'Devices and recovery'],
      ['/guide/help', '遇到问题怎么办', 'Get help'],
    ],
  },
  {
    title: ['管理自己的站点', 'Run a site'],
    open: true,
    pages: [
      ['/hosting/', '用 Docker 快速部署', 'Quick setup with Docker'],
      ['/hosting/verification', '生成邀请与开通管理员', 'Invites and first admin'],
      ['/hosting/admin-console', '审批、房间与维护', 'Approvals and rooms'],
      ['/hosting/renewal', '每年更换在线证书', 'Renew site certificate'],
      ['/hosting/maintenance', '升级、备份与迁机', 'Upgrades and backups'],
      ['/hosting/troubleshooting', '服务器排错', 'Server troubleshooting'],
      ['/hosting/operations', '命令、配置与端口', 'Commands and ports'],
    ],
  },
  {
    title: ['更多部署方式', 'Deployment options'],
    pages: [
      ['/hosting/http-01', '自动证书 · HTTP-01', 'HTTPS with HTTP-01'],
      ['/hosting/dns-01', '自动证书 · DNS-01', 'HTTPS with DNS-01'],
      ['/hosting/existing-nginx', '接入已有 Nginx', 'Existing Nginx'],
      ['/hosting/manual', '离线初始化与源码部署', 'Offline and source setup'],
      ['/hosting/app-review', '独立体验与审核站', 'Demo and review sites'],
    ],
  },
  {
    title: ['设计与实现', 'Design and clients'],
    pages: [
      ['/reference/decisions', '设计选择与取舍', 'Design decisions'],
      ['/clients/shared-and-design', '共享核心与界面设计', 'Shared core and design'],
      ['/clients/apple', 'macOS、iPhone 与 iPad', 'Mac, iPhone and iPad'],
      ['/clients/android', 'Android 客户端', 'Android client'],
      ['/clients/windows', 'Windows 客户端', 'Windows client'],
    ],
  },
  {
    title: ['架构与安全', 'Architecture and privacy'],
    pages: [
      ['/reference/architecture', '从客户端到服务器', 'From app to server'],
      ['/reference/identity-and-pki', '站点与设备身份', 'Site and device identity'],
      ['/reference/e2ee-v6', '房间的端到端加密', 'Room encryption'],
      ['/reference/attachments', '附件传输原理', 'File transfers'],
      ['/reference/deniability', '消息来源与可否认性', 'Message deniability'],
      ['/reference/security', '安全边界与风险', 'Security boundaries'],
      ['/reference/formal-verification', '核心形式化验证', 'Formal verification'],
      ['/reference/security-audit', '安全检查与证据', 'Checks and evidence'],
    ],
  },
  {
    title: ['开发与参考', 'Development and reference'],
    pages: [
      ['/development/building', '构建服务端', 'Build the server'],
      ['/development/clients', '构建客户端', 'Build the apps'],
      ['/development/testing', '跨端测试清单', 'Integration tests'],
      ['/reference/api', '接口与原生调用', 'API and native calls'],
      ['/reference/chirpkey', '恢复文件与根备份', 'Recovery file formats'],
      ['/reference/chirplog', '诊断日志与 .chirplog', 'Diagnostic logs'],
      ['/reference/error-codes', '查询错误码', 'Error lookup'],
    ],
  },
  {
    title: ['版本记录', 'Version history'],
    pages: [
      ['/changelog/', '更新日志', 'Changelog'],
      [
        '/changelog/2027-01-01-b1-beta',
        '2027.1.1.B1-beta',
        '2027.1.1.B1-beta',
        {
          subtitle: ['2027-01-01 · 首个 V6 Beta', '2027-01-01 · First V6 beta'],
          badge: ['当前', 'Current'],
          badgeTone: 'current',
          aliases: [['2027-01-01'], ['2027-01-01']],
        },
      ],
      [
        '/changelog/2026-12-24-v6-room-security',
        '2026-12-24 · V6',
        '2026-12-24 · V6',
        {
          subtitle: ['2026.12.24.B1-alpha · 源码预览', '2026.12.24.B1-alpha · Preview'],
          badge: ['归档', 'Archived'],
          badgeTone: 'archived',
          dividerBefore: true,
          aliases: [['2026.12.24.B1-alpha'], ['2026.12.24.B1-alpha']],
        },
      ],
      [
        '/changelog/2026-12-13-v6',
        '2026-12-13 · V6',
        '2026-12-13 · V6',
        {
          subtitle: ['438c015 · 源码快照', '438c015 · Source snapshot'],
          badge: ['归档', 'Archived'],
          badgeTone: 'archived',
          aliases: [['2026.12.13 · V6 快照', '438c015'], ['2026.12.13 · V6 snapshot', '438c015']],
        },
      ],
      [
        '/changelog/2026-12-06-b1-alpha',
        '2026-12-06 · V5',
        '2026-12-06 · V5',
        {
          subtitle: ['2026.12.6.B1-alpha', '2026.12.6.B1-alpha'],
          badge: ['归档', 'Archived'],
          badgeTone: 'archived',
          aliases: [['2026.12.6.B1-alpha'], ['2026.12.6.B1-alpha']],
        },
      ],
      [
        '/changelog/2026-12-02-n5-alpha',
        '2026-12-02 · V5',
        '2026-12-02 · V5',
        {
          subtitle: ['2026.12.2.N5-alpha', '2026.12.2.N5-alpha'],
          badge: ['归档', 'Archived'],
          badgeTone: 'archived',
          aliases: [['2026.12.2.N5-alpha'], ['2026.12.2.N5-alpha']],
        },
      ],
      [
        '/changelog/2026-11-29-2',
        '2026-11-29 · V5',
        '2026-11-29 · V5',
        {
          subtitle: ['2026.11.29-2', '2026.11.29-2'],
          badge: ['归档', 'Archived'],
          badgeTone: 'archived',
          aliases: [['2026.11.29-2'], ['2026.11.29-2']],
        },
      ],
      [
        '/changelog/2026-11-27-1',
        '2026-11-27 · V5',
        '2026-11-27 · V5',
        {
          subtitle: ['2026.11.27-1', '2026.11.27-1'],
          badge: ['归档', 'Archived'],
          badgeTone: 'archived',
          aliases: [['2026.11.27-1'], ['2026.11.27-1']],
        },
      ],
      [
        '/changelog/2026-11-24-1',
        '2026-11-24 · V5',
        '2026-11-24 · V5',
        {
          subtitle: ['2026.11.24-1 · 首个公开版', '2026.11.24-1 · First release'],
          badge: ['归档', 'Archived'],
          badgeTone: 'archived',
          aliases: [['2026.11.24-1'], ['2026.11.24-1']],
        },
      ],
    ],
  },
]

function sidebar(english: boolean): ReleaseSidebarItem[] {
  const i = english ? 1 : 0
  const entry = ([path, zh, en, meta]: Entry): ReleaseSidebarItem => ({
    text: english ? en : zh,
    link: (english ? '/en' : '') + path,
    ...(meta?.subtitle ? { subtitle: meta.subtitle[i] } : {}),
    ...(meta?.badge ? { badge: meta.badge[i] } : {}),
    ...(meta?.badgeTone ? { badgeTone: meta.badgeTone } : {}),
    ...(meta?.dividerBefore ? { dividerBefore: meta.dividerBefore } : {}),
    ...(meta?.aliases ? { aliases: meta.aliases[i] } : {}),
  })
  return [
    entry(['/', '知识库首页', 'Documentation home']),
    ...groups.map(({ title, open, pages }) => ({
      text: title[i],
      collapsed: !open,
      items: pages.map(entry),
    })),
    entry(['/developer-note', '开发者留言', 'Developer’s note']),
    entry(['/privacy', '隐私与分发', 'Privacy and distribution']),
    entry(['/compliance', '合规与法律声明', 'Compliance & legal notice']),
  ]
}

export const zhSidebar = sidebar(false)
export const enSidebar = sidebar(true)

const releaseMetaByPath = new Map<string, ReleaseSidebarItem>()
for (const tree of [zhSidebar, enSidebar]) {
  for (const group of tree) {
    for (const item of group.items ?? []) {
      if (item.link && item.badgeTone) {
        releaseMetaByPath.set(item.link, item)
      }
    }
  }
}

export function getReleaseMeta(path: string): ReleaseSidebarItem | undefined {
  return releaseMetaByPath.get(path)
}

export const zhNav: DefaultTheme.NavItem[] = [
  { text: '第一次通话', link: '/guide/first-call' },
  { text: '搭建站点', link: '/hosting/' },
  { text: '生成邀请', link: '/hosting/verification#invite' },
  { text: '每年换证', link: '/hosting/renewal' },
  { text: '更新日志', link: '/changelog/' },
]
export const enNav: DefaultTheme.NavItem[] = [
  { text: 'First call', link: '/en/guide/first-call' },
  { text: 'Host', link: '/en/hosting/' },
  { text: 'Invite', link: '/en/hosting/verification#invite' },
  { text: 'Renew', link: '/en/hosting/renewal' },
  { text: 'Changelog', link: '/en/changelog/' },
]
