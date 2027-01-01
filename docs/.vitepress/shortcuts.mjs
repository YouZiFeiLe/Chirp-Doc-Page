// Shared by the front page, search suggestions and the build-time index.
export const quickLinks = [
  { title: ['第一次通话', 'First call'], href: '/guide/first-call' },
  { title: ['用 Docker 建站', 'Host with Docker'], href: '/hosting/' },
  { title: ['安装客户端', 'Install Chirp'], href: '/guide/clients' },
  { title: ['站长发邀请', 'Invite as host'], href: '/hosting/verification#invite' },
  { title: ['每年换证', 'Renew site certificate'], href: '/hosting/renewal' },
  { title: ['找回账号', 'Recover an account'], href: '/guide/devices#recover' },
]

// Exact common questions should lead to the starter guide, even when
// technical chapters mention the same words more often.
const aliases = new Map([
  ['/', [['Chirp 是什么', '什么是 Chirp', 'Chirp', '快速入门', '新手入门'], ['What is Chirp', 'Chirp', 'Getting started']]],
  ['/#ask-ai', [
    ['AI', '提示词', 'AI 提示词', 'AI提示词', '复制提示词', '复制 AI 提示词', '复制AI提示词', '问 AI', '让AI帮我查', '纯文本目录', 'llms.txt'],
    ['AI', 'AI prompt', 'copy prompt', 'copy AI prompt', 'copy the AI prompt', 'copy the prompt', 'prompt', 'ask AI', 'plain-text index', 'plain text index', 'llms.txt'],
  ]],
  ['/hosting/verification#invite', [['生成邀请', '生成邀请链接', '获取邀请链接'], ['create an invite', 'get an invite link']]],
  ['/hosting/', [
    ['部署', '部署指南', '部署教程', '服务端部署', '初始化服务器', '服务器部署', '部署服务器', '服务器初始化', '初始化', '服务端初始化', '开服', '一键部署', '一键安装'],
    ['setup', 'deployment guide', 'set up a site', 'server setup', 'set up a server', 'deployment', 'deploy a server', 'initialize a site'],
  ]],
  ['/guide/first-call', [
    ['首次通话', '首次打电话', '发起语音通话', '首次语音通话', '进行首次通话', '开始首次通话', '第一通电话', '第一次打电话'],
    ['first phone call', 'first voice call', 'how do I make my first voice call', 'make your first call', 'how to make your first call', 'make a call'],
  ]],
  ['/guide/clients', [['下载', '下载客户端'], ['download', 'download client']]],
])

export function menuLinks(sidebar, nav, english) {
  const prefix = english ? '/en' : ''
  return [
    ...sidebar.flatMap(group => group.items || [group]),
    ...nav,
    { link: prefix + '/#ask-ai', text: english ? 'Ask your AI about Chirp' : '让 AI 帮我查' },
    ...quickLinks.map(item => ({ link: prefix + item.href, text: item.title[english ? 1 : 0] })),
  ].filter(item => item.link && item.text).map(item => ({
    ...item,
    aliases: [
      ...(item.aliases ?? []),
      ...(aliases.get(item.link.slice(prefix.length))?.[english ? 1 : 0] ?? []),
    ],
  }))
}
