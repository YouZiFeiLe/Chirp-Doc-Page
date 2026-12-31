[![Chirp V6 知识库。海鸥飞过浪花，从第一次语音通话，到搭建自己的站点。](docs/public/social-preview.png)](https://chirp.youzifeile.com/)

简体中文 · [English](README.en.md)　｜　[打开知识库](https://chirp.youzifeile.com/) · [Chirp 产品源码](https://github.com/YouZiFeiLe/Chirp)

# Chirp 知识库

想和朋友聊一会儿？先[看看 Mac 和 iPhone 上的房间](https://chirp.youzifeile.com/guide/gallery)。如果已经收到邀请，可以直接从[第一通电话](https://chirp.youzifeile.com/guide/first-call)开始。

| 我想…… | 从这里开始 |
| --- | --- |
| 自己开一个站点 | [用 Docker 建站](https://chirp.youzifeile.com/hosting/) · [开通首位管理员](https://chirp.youzifeile.com/hosting/verification#bootstrap) |
| 邀请朋友 | [取邀请链接和二维码](https://chirp.youzifeile.com/hosting/verification#invite) · [批准注册](https://chirp.youzifeile.com/hosting/admin-console#approval) |
| 维护已有站点 | [每年换证](https://chirp.youzifeile.com/hosting/renewal) · [升级与备份](https://chirp.youzifeile.com/hosting/maintenance) · [排错](https://chirp.youzifeile.com/hosting/troubleshooting) |
| 看懂一个设计 | [语音、文字和文件走哪条路](https://chirp.youzifeile.com/#inside) · [设计选择与取舍](https://chirp.youzifeile.com/reference/decisions) |
| 让自己的 AI 帮忙查 | [复制首页提示词](https://chirp.youzifeile.com/#ask-ai) · [纯文本目录](https://chirp.youzifeile.com/llms.txt) |

## 在本机预览知识库

这里存放中英文文档、截图和交互图解。要运行 Chirp 服务器，请用上方的建站指南。

在仓库根目录使用 [Node.js 22](.nvmrc) 和 npm。第一次先装依赖，再启动 VitePress，打开终端显示的地址。

```sh
npm ci
npm run dev
```

提交前构建一次。构建会检查站内链接、锚点、时间、搜索结果和部署示例。通过后可以预览生成的静态站。

```sh
npm run build
npm run preview
```

[Cloudflare Pages 配置](wrangler.jsonc)使用仓库根目录，构建命令为 `npm run build`，输出目录为 `docs/.vitepress/dist`。

## 修改一页文档

1. 一起改 [中文](docs/) 和 [英文](docs/en/) 的对应页面。两边的小节用同一个标识，例如 `{#invite}`，这样切换语言后还能读到同一段。保留 `createdAt`，把 `updatedAt` 更新为带时区的实际修改时间。
2. 新增页面时更新[双语导航](docs/.vitepress/navigation.ts)。首页、搜索和[纯文本目录](docs/.vitepress/knowledge.ts)共用[常用操作链接](docs/.vitepress/shortcuts.mjs)。
3. 两种语言共用的命令放在 [snippets](docs/.vitepress/snippets/)。[交互组件](docs/.vitepress/theme/components/)也共用一份。请同时查看宽屏和手机上的浅色、深色效果。

## 核对产品版本

[upstream.json](upstream.json) 把文档依据的源码提交 `revision`、该提交的 `snapshot` 版本和最近核实的 GitHub Release `release` 分开记录。准备新版说明时先更新源码、核对日期、镜像摘要和[更新日志](docs/changelog/)。等 [GitHub 确实发布](https://github.com/YouZiFeiLe/Chirp/releases)后再改 `release`。

```sh
npm run check:source
npm run check:registry
```

- `check:source` 从 GitHub 读取指定提交，核对各端错误提示、接口路径与大小限制、部署文件和示例。已有这份源码时，可用 `CHIRP_SOURCE_DIR=/path/to/Chirp npm run check:source` 离线检查。请使用原始文件，换行符转换也会改变校验值。
- `check:registry` 单独访问 Docker Hub，比较镜像标签、平台和摘要。如果不一致，先查明镜像来源及变更原因。
- 更新错误提示时，运行 `npm run sync:errors`，检查[错误提示表](docs/.vitepress/data/errors.json)的差异。再跑一次 `npm run check:source`，以免首次检查在错误表处提前中止，漏掉后面的接口和部署文件。接口字段、操作顺序和截图仍需对照代码与实际客户端逐项复核。最后重新构建。

首页使用的 [OpenAI 标志](https://openai.com/brand/)归 OpenAI 所有。

[仓库动态](https://github.com/YouZiFeiLe/Chirp-Doc-Page/commits/main) · [Star 历史](https://star-history.com/#YouZiFeiLe/Chirp-Doc-Page&Date) · [AGPL-3.0-only](LICENSE) · [合规与法律声明](COMPLIANCE.md)
