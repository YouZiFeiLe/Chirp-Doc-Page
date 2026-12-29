<div align="center">

<a href="https://chirp.youzifeile.com">
  <img src="docs/public/chirp.png" alt="Chirp V6 Sea-Salt Seagull Logo" width="80" height="80">
</a>

# Chirp-Doc-Page

**Chirp V6 官方知识库文档站 · 全站中英双语 · 后量子 E2EE、可否认性与自托管运维全解**

<p>
  <strong>简体中文</strong>
  &nbsp;|&nbsp;
  <a href="README.en.md"><strong>English</strong></a>
</p>

<p>
  <a href="https://chirp.youzifeile.com"><img src="https://img.shields.io/badge/Docs-chirp.youzifeile.com-095EB5?style=for-the-badge&logo=vitepress&logoColor=white" alt="Live Site"></a>
  <a href="upstream.json"><img src="https://img.shields.io/badge/Protocol-V6%20Post--Quantum-1559AC?style=for-the-badge" alt="Protocol V6 Post-Quantum"></a>
  <a href="https://github.com/YouZiFeiLe/Chirp-Doc-Page/commits/main"><img src="https://img.shields.io/github/last-commit/YouZiFeiLe/Chirp-Doc-Page?style=for-the-badge&color=086787&label=Last%20Commit" alt="Last Commit"></a>
  <a href="https://github.com/YouZiFeiLe/Chirp-Doc-Page/stargazers"><img src="https://img.shields.io/github/stars/YouZiFeiLe/Chirp-Doc-Page?style=for-the-badge&color=10634D&label=Stars" alt="GitHub Stars"></a>
  <a href="wrangler.jsonc"><img src="https://img.shields.io/badge/Deploy-Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflarepages&logoColor=white" alt="Cloudflare Pages"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0--only-B0233F?style=for-the-badge" alt="AGPL-3.0-only"></a>
</p>

<p>
  <a href="https://chirp.youzifeile.com"><strong>📖 在线阅读中文站</strong></a>
  &nbsp;·&nbsp;
  <a href="https://chirp.youzifeile.com/en/"><strong>🌐 Read English Edition</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/YouZiFeiLe/Chirp"><strong>📦 Chirp 产品源码仓库</strong></a>
</p>

</div>

---

## ✨ V6 知识库核心特性

本项目是 **[Chirp V6](https://github.com/YouZiFeiLe/Chirp)** 的独立双语知识库文档站，全面覆盖 **海盐 Salt v1.0.1 视觉系统、全链路后量子端到端加密（ML-KEM-1024 / ML-DSA-87 / OpenMLS `0x0022` / 65,536 槽二叉树每帧语音棘轮）、消息来源可否认性、Docker Compose 一键自托管与离线换证、Apple / Android / Windows 三端原生架构**以及源码核对的协议与 ABI 参考：

- **🌐 完整中英双语 + 浏览器自适应**：收录 **45 篇简体中文 + 45 篇英文** 对等文档（共 **90 篇**正文），首次访问自动按浏览器语言引导至 `/en/` 或中文站，并记忆导航栏手动切换偏好。
- **🎨 海盐 / 海岸（Salt / Coast）视觉与首页架构图集成**：整站视觉对齐 Chirp V6 海盐浅/深海蓝配色（`#095EB5` / `#91CAFF`），首页集成来自产品首页的 3 标签交互式架构原理图（语音加密 / 密钥树 / 后量子隧道），设有独立[开发者留言](docs/developer-note.md)页面，并配有 **23 张**最新 macOS / iOS V6 界面截图。
- **📊 24 个双语交互图解与工具组件**：内置随语言自动切换的 Vue + SVG 原理图（含最新 **WebRTC DTLS 1.3 `X25519MLKEM768`** 三端混合后量子协商原理图、房间安全等级与同名单无感换轮图解、双路径拓扑、后量子 TLS 1.3 隧道、三层可否认性、站点/账号 PKI 信任树、房内 PQ-SAS、60 秒换轮 × 每帧语音棘轮、房间状态机、428 空间管理与四端自助删号级联、双层附件、Format v2 备份、12 表 `.chirplog`、六层安全审查链路等），附部署路线选择器与 **102 项** V6 错误码即时筛选器。
- **🕒 落盘双时间戳与源码快照锚定**：每篇 `.md` 文档头部均在 YAML frontmatter 中持久化记录 `createdAt`（首次添加时间）与 `updatedAt`（最后修改时间），脱离浅克隆 git 历史与构建机文件时间干扰；页面标题下方与 JSON-LD 自动渲染双时间，所有指向 `YouZiFeiLe/Chirp` 的源码链接在构建时自动锚定至 [upstream.json](upstream.json) 指定的精确 V6 提交（`4dfd4ab`，`2026.12.29.B1-alpha`）。
- **🔗 严格构建期断链与时间戳校验**：每次 `npm run build` 自动调用 [check-links.mjs](scripts/check-links.mjs) 全量核验每一张 HTML 页面、标题锚点、静态资源以及全部 90 篇 `.md` 的 `createdAt` / `updatedAt`（修改任意文档时顺手更新该文件的 `updatedAt` 即可）。

---

## 🛠️ 构建与发布流向

```mermaid
flowchart LR
    Src["✍️ Markdown (docs/ + docs/en/, 90 篇)<br/>+ 24 个 Vue 交互图解与工具组件"] --> VP["⚡ VitePress 1.6.4 + Vue 3.5<br/>锚定 upstream.json V6 源码快照"]
    VP --> Check["🔎 scripts/check-links.mjs<br/>全量核验 HTML · 锚点 · 静态资源"]
    Check --> Dist["📦 docs/.vitepress/dist<br/>预渲染静态站 · 本地搜索 · 404"]
    Dist --> CF["☁️ Cloudflare Pages<br/>chirp.youzifeile.com"]
```

---

## 💻 本地开发与预览

在仓库根目录使用 **Node.js 22**（见 [.nvmrc](.nvmrc)）与 `npm`：

```sh
npm ci
npm run dev
```

执行完整生产构建与全站断链/锚点校验：

```sh
npm run build
npm run preview
```

---

## 📁 目录结构与上游同步

<details>
<summary>展开查看完整目录结构与错误码同步命令</summary>

| 内容域 | 中文路径 | 英文路径 |
| :--- | :--- | :--- |
| 首页、留言、隐私与合规（4 篇） | [`docs/index.md`](docs/index.md) · [`developer-note.md`](docs/developer-note.md) · [`privacy.md`](docs/privacy.md) · [`compliance.md`](docs/compliance.md) | [`docs/en/index.md`](docs/en/index.md) · [`developer-note.md`](docs/en/developer-note.md) · [`privacy.md`](docs/en/privacy.md) · [`compliance.md`](docs/en/compliance.md) |
| 成员使用指南（5 篇） | [`docs/guide/`](docs/guide/) | [`docs/en/guide/`](docs/en/guide/) |
| 自托管、运维与送审站（10 篇） | [`docs/hosting/`](docs/hosting/) | [`docs/en/hosting/`](docs/en/hosting/) |
| 客户端实现与海盐设计（4 篇） | [`docs/clients/`](docs/clients/) | [`docs/en/clients/`](docs/en/clients/) |
| 架构、后量子 E2EE、可否认性与参考（11 篇） | [`docs/reference/`](docs/reference/) | [`docs/en/reference/`](docs/en/reference/) |
| 参与开发与跨端验收（3 篇） | [`docs/development/`](docs/development/) | [`docs/en/development/`](docs/en/development/) |
| 更新日志与历史归档（8 篇） | [`docs/changelog/`](docs/changelog/) | [`docs/en/changelog/`](docs/en/changelog/) |
| 站点配置与双语导航 | [`docs/.vitepress/config.ts`](docs/.vitepress/config.ts) · [`navigation.ts`](docs/.vitepress/navigation.ts) | 共用配置 |
| 共享 `.env` 模板与 102 项 V6 错误码 | [`docs/.vitepress/snippets/`](docs/.vitepress/snippets/) · [`apple-errors.inc.md`](docs/.vitepress/data/apple-errors.inc.md) | 共用数据 |
| 海盐主题样式与 24 个 Vue 组件 | [`docs/.vitepress/theme/`](docs/.vitepress/theme/) | 响应 `lang` 自动切换 |
| 校验与上游错误码同步脚本 | [`scripts/check-links.mjs`](scripts/check-links.mjs) · [`scripts/sync-errors.mjs`](scripts/sync-errors.mjs) | — |

更新 [upstream.json](upstream.json) 中的上游提交后，执行以下命令重新拉取 V6 错误码并校验构建：

```sh
npm run sync:errors
npm run build
```

</details>

---

## ☁️ Cloudflare Pages 部署配置

仓库根目录已附带 Pages 配置文件 [wrangler.jsonc](wrangler.jsonc)：

| 配置项 | 推荐值 |
| :--- | :--- |
| **生产分支** | `main` |
| **根目录** | `/`（仓库根目录） |
| **构建命令** | `npm run build` |
| **输出目录** | `docs/.vitepress/dist` |
| **Node.js** | `22`（自动读取 `.nvmrc`） |

> [!IMPORTANT]
> 本项目面向 **Cloudflare Pages** 部署；切勿在 [wrangler.jsonc](wrangler.jsonc) 中添加 Workers 专属字段（例如 `"observability"`），否则 Pages 校验阶段会报错退出。

---

## 📈 仓库动态与授权许可

<div align="center">

<a href="https://star-history.com/#YouZiFeiLe/Chirp-Doc-Page&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=YouZiFeiLe/Chirp-Doc-Page&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=YouZiFeiLe/Chirp-Doc-Page&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=YouZiFeiLe/Chirp-Doc-Page&type=Date" width="660" />
  </picture>
</a>

</div>

<p align="center">
  站内沿用的 Chirp V6 文案、海盐图标与客户端截图来自 <a href="https://github.com/YouZiFeiLe/Chirp">Chirp 产品仓库</a>，遵循 <a href="LICENSE"><strong>GNU Affero General Public License v3.0（AGPL-3.0-only）</strong></a>；使用或部署前请阅读 <a href="COMPLIANCE.md"><strong>COMPLIANCE.md 合规与法律声明</strong></a>。
</p>
