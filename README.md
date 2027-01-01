[![Chirp V6 知识库。海鸥飞过浪花，从第一次语音通话，到搭建自己的站点。](docs/public/social-preview.png)](https://chirp.youzifeile.com/)

简体中文 · [English](README.en.md)　｜　[打开知识库](https://chirp.youzifeile.com/) · [Chirp 产品源码](https://github.com/YouZiFeiLe/Chirp)

# Chirp 知识库

想先看看 Chirp 长什么样？可以直接逛逛 [Mac 与 iPhone 实机图集](https://chirp.youzifeile.com/guide/gallery)。如果朋友已经发来邀请链接，顺着[第一通电话指南](https://chirp.youzifeile.com/guide/first-call)几步就能进房开聊。

| 我想…… | 从这里开始 |
| --- | --- |
| 自己搭建一座站点 | [用 Docker 快速部署](https://chirp.youzifeile.com/hosting/) · [开通首位管理员](https://chirp.youzifeile.com/hosting/verification#bootstrap) |
| 邀请朋友加入 | [生成邀请链接与二维码](https://chirp.youzifeile.com/hosting/verification#invite) · [审批新成员](https://chirp.youzifeile.com/hosting/admin-console#approval) |
| 维护已有站点 | [每年更换在线证书](https://chirp.youzifeile.com/hosting/renewal) · [升级、备份与迁机](https://chirp.youzifeile.com/hosting/maintenance) · [服务器排错](https://chirp.youzifeile.com/hosting/troubleshooting) |
| 看懂底层加密与架构 | [技术架构一图读懂](https://chirp.youzifeile.com/#inside) · [设计选择与取舍](https://chirp.youzifeile.com/reference/decisions) |
| 让自己的 AI 帮忙检索 | [复制首页 AI 提示词](https://chirp.youzifeile.com/#ask-ai) · [纯文本目录（llms.txt）](https://chirp.youzifeile.com/llms.txt) |
| 查阅合规与使用条款 | [合规与法律声明](https://chirp.youzifeile.com/compliance) · [隐私与分发](https://chirp.youzifeile.com/privacy) |

## 在本机预览知识库

本仓库收录 Chirp 的中英文文档、客户端截图与交互式原理图；如果你想部署 Chirp 服务端本身，请直接使用上方的建站指南。

项目默认使用 [Node.js 26 LTS](.nvmrc)，推荐搭配 npm 12。在仓库根目录运行以下命令，安装依赖并启动 VitePress 开发服务，然后打开终端显示的本地地址。

```sh
npm ci
npm run dev
```

提交改动前务必跑一遍完整构建，它会自动校验全站链接、双语章节锚点、时间戳、本地搜索结果以及部署命令中的版本与摘要：

```sh
npm run build
npm run preview
```

项目通过 [npm overrides](package.json) 为 VitePress 1.6.4 指定了 Vite 7 和 `@vitejs/plugin-vue` 6。使用 Vite 8 构建时，页面会缺少所需的 `.lean.js` 文件。

[Cloudflare Pages 配置](wrangler.jsonc)以仓库根目录为工作目录，构建命令为 `npm run build`，静态产物输出至 `docs/.vitepress/dist`。

## 维护与修订文档

1. 修改文档时请同步更新[中文版](docs/)与[英文版](docs/en/)。对应小节必须使用相同的显式锚点（如 `{#invite}`），确保读者切换语言后仍停留在同一段落；保留 `createdAt`，并将 `updatedAt` 更新为带时区的实际修改时间。
2. 新增页面时同步维护[双语导航](docs/.vitepress/navigation.ts)。首页、搜索推荐与[纯文本目录](docs/.vitepress/knowledge.ts)共用[常用操作入口](docs/.vitepress/shortcuts.mjs)。
3. 双语共用的命令片段放在 [snippets](docs/.vitepress/snippets/)，交互组件统一维护在 [components](docs/.vitepress/theme/components/)。改动后建议兼顾宽屏与移动端、浅色与深色模式的显示效果。

## 核对产品源码与镜像版本

[upstream.json](upstream.json) 将文档依据的源码提交（`revision`）、对应版本快照（`snapshot`）与最近确认发布的 GitHub Release（`release`）分开登记。筹备新版本文档时，先更新源码引用、核对日期、镜像摘要和[更新日志](docs/changelog/)，等 [GitHub Release 正式发布](https://github.com/YouZiFeiLe/Chirp/releases)后再更新 `release`。

```sh
npm run check:source
npm run check:registry
```

- `check:source` 会直接拉取 GitHub 上锁定的提交，自动比对各端错误提示、隧道接口与大小限制、部署模板及命令片段。手头已有本地源码副本时，可以通过 `CHIRP_SOURCE_DIR=/path/to/Chirp npm run check:source` 离线核对（请保持原始换行符，换行转换会改变文件校验值）。
- `check:registry` 会独立查询 Docker Hub，校验镜像标签、架构平台和摘要；一旦发现非预期变化，务必先查明来源再更新记录。
- 客户端错误文案变动后，先执行 `npm run sync:errors` 并检查[错误提示表](docs/.vitepress/data/errors.json)的差异，再重跑 `npm run check:source` 以免校验在错误表处提前中断而漏查后续的接口与部署文件。请求字段、操作路径与截图仍需结合代码和真实客户端逐项复核，最后重新执行 `npm run build`。

首页使用的 [OpenAI 标志](https://openai.com/brand/)与 Google Gemini 标志分别归 OpenAI 与 Google 所有。

[仓库动态](https://github.com/YouZiFeiLe/Chirp-Doc-Page/commits/main) · [Star 历史](https://star-history.com/#YouZiFeiLe/Chirp-Doc-Page&Date) · [AGPL-3.0-only](LICENSE) · [合规与法律声明](COMPLIANCE.md)
