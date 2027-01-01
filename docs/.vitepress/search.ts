import errors from './data/errors.json'
import routes from './data/routes.json'
import { enNav, enSidebar, zhNav, zhSidebar } from './navigation'
import { fields, storeFields, tokenize } from './search-runtime.mjs'
import { menuLinks } from './shortcuts.mjs'

// Match the words people use before they know the names in the app. These
// terms go into the build-time index only, never into the rendered article.
const terms: Record<string, [zh: string, en: string]> = {
  'hosting/': [
    '部署服务器 启动服务器 开服 Docker Compose 一键部署 一键安装 快速部署 服务器部署 如何部署 搭建服务器 自建站点 初始化 服务器初始化 预构建镜像',
    'Docker Compose quick start server setup deploy installation self hosting prebuilt image',
  ],
  'hosting/#backup': ['Root Key 站点根密钥 备份离线根', 'root key offline root backup'],
  'hosting/verification#invite': [
    '生成邀请链接 邀请码 二维码 创建邀请 分享链接 连接码',
    'create an invite link generate invitation link QR code share',
  ],
  'hosting/verification#bootstrap': ['首个管理员 第一个管理员 开通管理员', 'first administrator bootstrap site admin'],
  'hosting/renewal': [
    '每年换证 续期 续证 年审 站点证书 提示服务器在线证书将于到期 服务器续期 站点续期 续签 服务器证书 年度更新证书 证书过期 证书续期',
    'server renewal renew site certificate expired certificate annual renewal',
  ],
  'hosting/admin-console': ['管理后台 管理面板 管理员操作', 'site admin console dashboard administrator settings'],
  'hosting/#prepare': ['域名 HTTPS', 'domain HTTPS'],
  'hosting/#start': ['启动镜像 拉镜像', 'pull start image'],
  'hosting/maintenance#backup-and-check': ['备份服务器 数据库备份', 'site backup database backup'],
  'hosting/maintenance#restore': ['恢复备份 服务器迁移 换服务器', 'restore from backup migrate move server'],
  'guide/clients': [
    '下载安装 下载 安装 下载客户端 下载地址 安装包 系统要求',
    'download client install app installers system requirements',
  ],
  'guide/clients#mac': ['Mac 安装 macOS 下载', 'Mac macOS download install'],
  'guide/clients#ios': ['iOS 安装 iPhone 下载 iPad 安装', 'iOS iPhone iPad download install'],
  'guide/clients#android': ['Android 安装 安卓下载', 'Android phone download install'],
  'guide/clients#windows': ['Windows 安装 电脑版下载', 'Windows desktop download install'],
  'guide/gallery': ['客户端界面 截图 演示', 'screenshots preview demo'],
  'guide/first-call': ['首次通话 打第一通电话', 'make your first call'],
  'guide/first-call#backup': ['账号备份 恢复密码', 'backup my account account backup save recovery password'],
  'guide/first-call#connect': ['导入连接码 站点地址 扫码登录 收到邀请', 'site address enter connection code receive an invite'],
  'guide/first-call#receipt': ['申请注册 注册账号 注册', 'registration sign up create an account'],
  'guide/first-call#call': ['第一次语音通话 打电话', 'first voice call'],
  'guide/rooms-and-friends#join': ['房间人数 人数上限 加入房间 排队 房间已满', 'join a room room size member limit full room'],
  'guide/rooms-and-friends#verify': ['好友核验 添加好友 验证朋友', 'add friend verification verify a friend'],
  'guide/chat#open': ['消息发不出 收不到消息 查看收件人', 'missing messages chat text recipients'],
  'guide/chat#transfer': ['上传失败 下载不了 下载失败 文件过期 继续下载', 'upload failed download interrupted expired transfer'],
  'guide/audio-and-profile#test': ['麦克风 测试声音 试麦 耳机', 'microphone test headset playback'],
  'guide/help#sound': [
    '没有声音 听不到声音 听不见 对方听不见我说话 听不到我说话 麦克风没声音 语音卡顿 断断续续',
    'no sound choppy audio cannot hear microphone not working no audio',
  ],
  'guide/help#room': ['进不去房间 无法加入房间 房间密码', 'cannot join room enter password'],
  'guide/help#connect': ['网络错误 无法连接 连接失败', 'network error connection failed'],
  'guide/help#login': ['登录失败 不能登录 收不到审批', 'cannot sign in login failed'],
  'guide/help#report': ['联系管理员 报告问题 反馈', 'contact admin get help report a problem'],
  'guide/devices#pair': ['换手机 换设备 设备配对 换新手机 换了手机 旧手机', 'new phone change phones pair device transfer account'],
  'guide/devices#recover': ['账号恢复 找回账号 恢复账号 账号丢了', 'recover account restore account account recovery'],
  'guide/devices#missing': ['密码丢了 忘记密码 丢失密码 密码忘了', 'forgot password lost password'],
  'guide/devices#revoke': ['丢失手机 丢了手机 手机丢了 手机被盗', 'phone lost or stolen revoke device'],
  'guide/devices#delete-account': ['注销账号 删除账号 注销账户', 'delete account close account'],
  'reference/chirpkey': ['chirpkey 站点根文件', 'chirpkey recovery kit'],
  'reference/attachments#resume': ['断点续传', 'resume file transfer'],
  'reference/formal-verification': [
    '形式化验证 Kani TLA+ TLC 模型检测 证明 回执 棘轮 复验 ProVerif Miri 阶段五 共享核心 签收 复核 缩短历史 反向检查 变异 CBMC ReceiptHistory',
    'formal verification Kani TLA+ TLC model checking proofs receipt ratchet replay ProVerif Miri phase 5 shared core sign-off review shorten history negative control mutations CBMC ReceiptHistory',
  ],
  'reference/security-audit': ['安全审计 测试记录', 'security audit test results'],
  'reference/api': ['API 接口文档 路由表 ABI', 'API reference documentation route list ABI'],
  'reference/api#public': ['公网接口 公开路径 公网路径 公开接口', 'public paths public routes public endpoints'],
  'hosting/admin-console#maintenance': ['进入维护 开启维护 结束维护', 'maintenance mode'],
  'reference/error-codes': ['客户端错误码 查错误码 错误代码 错误提示 报错查询', 'error codes error lookup client error messages'],
  'changelog/': ['版本 更新日志 发版记录', 'release notes version history'],
}


const lookups: Record<string, string[]> = {
  'reference/error-codes': errors.map(row => row.code),
  'reference/api#routes': routes.flatMap(group => group.items.map(row => row.path)),
}

const labels = new Map<string, Set<string>>()
for (const item of [...menuLinks(zhSidebar, zhNav, false), ...menuLinks(enSidebar, enNav, true)]) {
  const names = labels.get(item.link) ?? new Set<string>()
  names.add(item.text)
  labels.set(item.link, names)
}

type Section = { id: string, titles: string[], text: string, [key: string]: unknown }

export const indexOptions = {
  fields, storeFields, tokenize,
  // MiniSearch calls extractField while building the index in Node.
  extractField: (row: Section, field: string) => {
    if (field === 'summary') {
      const text = row.text.match(/\x1e([^\x1f]+)\x1f/)?.[1].replace(/\s+/g, ' ').trim()
      if (!text) return
      const sentence = text.split(/(?<=[。？！])|(?<=[.!?])\s/)[0]
      if (sentence.length < 6 || /(?:sha256:|\$\(|[A-Za-z0-9]{40}|[{}]|&#?\w+;)/.test(sentence)) return
      const limit = row.id.startsWith('/en/') ? 180 : 88
      return sentence.length <= limit ? sentence : sentence.slice(0, limit).trimEnd() + '…'
    }
    if (field !== 'keywords' && field !== 'lookups') return row[field]
    const path = row.titles.length ? row.id : row.id.split('#')[0]
    const key = path.replace(/^\/(?:en\/)?/, '')
    if (field === 'lookups') {
      if (key === 'reference/api#public') {
        const methods = new Map<string, Set<string>>()
        for (const match of row.text.matchAll(/(GET|HEAD|PUT) (\/[\w./{}-]*)|\/assets\/[\w.-]+/g)) {
          const path = (match[2] ?? match[0]).replace(/\.$/, '')
          const allowed = methods.get(path) ?? new Set<string>()
          if (match[1]) allowed.add(match[1])
          else allowed.add('GET').add('HEAD')
          methods.set(path, allowed)
        }
        return [...methods].map(([path, allowed]) => ({ path, method: [...allowed].join(' / ') }))
      }
      return lookups[key]
    }
    return [terms[key]?.[path.startsWith('/en/') ? 1 : 0], ...(labels.get(path) ?? [])]
      .filter(Boolean).join(' ')
  },
}
