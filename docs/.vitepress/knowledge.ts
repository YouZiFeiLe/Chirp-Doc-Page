import { enSidebar, zhSidebar } from './navigation'
import { quickLinks } from './shortcuts.mjs'
import upstream from '../../upstream.json'
import errors from './data/errors.json'
import routes from './data/routes.json'
import { siteUrl } from './assistant'
const repo = 'https://github.com/' + upstream.repository

// Build a small, crawlable directory from the same links as the sidebar.
// Keep the historical material separate from current operating instructions.
export function directory(en: boolean) {
  const text = (zh: string, english: string) => en ? english : zh
  const base = en ? '/en' : ''
  const doc = (path: string) => siteUrl + base + path
  const link = (name: string, url: string) => `- [${name}](${url})`
  const title = (name: string) => '\n## ' + name + '\n'
  const lines = [
    text('# Chirp V6 知识库', '# Chirp V6 documentation'), '',
    text('> 加入朋友的站点或自己开站，用 Chirp 通话、聊天和分享文件。', '> Join a friend’s site or host your own for voice calls, chat and file sharing.'), '',
    text(`文档依据 ${upstream.snapshot} 的源码，核对日期为 ${upstream.date}。`,
      `These guides cover the ${upstream.snapshot} source, checked on ${upstream.date}.`),
    ...(upstream.snapshot === upstream.release ? [] : [
      text('这份源码在核对时尚未发布为 GitHub Release。', 'This build had no GitHub Release at the time of review.'),
    ]),
    text('文档通常可靠，偶尔会晚于代码。操作前请核对实际使用版本对应的提交。', 'The guides are generally reliable but can lag behind the code. Check the revision that matches the installed version.'), '',
    link(text('知识库首页', 'Docs home'), doc('/')),
    link(text('已核对的源码', 'Reviewed source') + ' · ' + upstream.revision.slice(0, 7), repo + '/tree/' + upstream.revision),
    link('GitHub Releases', repo + '/releases'),
    link(text('英文目录', 'Simplified Chinese index'), siteUrl + (en ? '/llms.txt' : '/en/llms.txt')),
    title(text('常用操作', 'Common tasks')),
    ...quickLinks.map(item => link(item.title[en ? 1 : 0], doc(item.href))),
  ]
  const archive: string[] = []
  const more: string[] = []
  for (const group of en ? enSidebar : zhSidebar) {
    if (!group.items) {
      if (group.link && group.link !== base + '/') more.push(link(group.text!, siteUrl + group.link))
      continue
    }
    lines.push(title(group.text!))
    for (const { text: label, link: path, subtitle } of group.items) {
      if (!path || !label) continue
      const old = path.startsWith(base + '/changelog/') && path !== base + '/changelog/' && path !== base + upstream.notes
      const list = old ? archive : lines
      const display = subtitle ? `${label} (${subtitle})` : label
      list.push(link(display, siteUrl + path))
    }
  }
  lines.push(title(text('项目与使用条款', 'Project and terms')), ...more,
    title(text('可直接读取的数据', 'Machine-readable references')),
    link(text('客户端错误码和中英文提示', 'Client error codes and messages in both languages'), siteUrl + '/reference/errors.json'),
    link(text('提示原文仅供检索，处理前请看错误码说明', 'These messages are for lookup. Check the troubleshooting steps before acting'), doc('/reference/error-codes#stop')),
    link(text('隧道内接口、字段、字节限制和源码位置', 'Tunnel routes, fields, byte limits and source locations'), siteUrl + '/reference/routes.json'),
    title(text('历史版本', 'Earlier versions')),
    text('以下记录只描述当时的版本。当前部署请看上面的建站指南。', 'These notes describe earlier builds. Use the hosting guide above for a current installation.'), '',
    ...archive, '')
  return lines.join('\n')
}

export function referenceFiles() {
  const metadata = { version: upstream.snapshot, revision: upstream.revision, source: repo + '/blob/' + upstream.revision + '/' }
  return {
    'llms.txt': directory(false),
    'en/llms.txt': directory(true),
    'reference/errors.json': JSON.stringify({ ...metadata, languages: ['zh-Hans', 'en'], errors }) + '\n',
    'reference/routes.json': JSON.stringify({ ...metadata, method: 'POST', routes }) + '\n',
  }
}
