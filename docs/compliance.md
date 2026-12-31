---
createdAt: '2026-11-27T08:07:40+08:00'
updatedAt: '2027-01-01T02:19:59+08:00'
description: "开站前要和成员说清什么？修改服务端或分发客户端时，到哪里查项目声明、AGPL、个人数据保护和跨境分发的适用规则？"
---

# 合规与使用说明

**准备发出第一条邀请？** 先把站点由谁运营、如何联系、日志和备份保存多久写给成员。站点由部署者运营，这些问题要由你回答。

这里只帮你找到适用的材料。使用、复制、分发、修改或部署前，请完整阅读[软件仓库的合规声明](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md)和[许可](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE)。下文不构成法律意见，也不替任何部署、地区或分发方式作合规判断。

| 你要做的事 | 从这里开始 |
| --- | --- |
| 加入朋友的站点、管理自己的数据 | [加入前的隐私问题](/privacy) · [清空或删除](/privacy#delete) |
| 自己开站、邀请同事或朋友 | [运营前检查](#operator) |
| 改了代码，打算给别人用 | [修改版和安装包](#license) |
| 向其他地区提供下载 | [分发前核对](#distribution) |
| 使用中遇到问题 | [一般反馈](/privacy#contact) |
| 怀疑软件或默认配置有漏洞 | [私下报告](#support) |

## 运营前检查 {#operator}

1. **谁能看到哪些信息？** 站点要处理申请、昵称、设备资料和房间成员关系。代理和媒体服务还可能接触 IP 地址、时间、流量大小和音轨信息。请按实际部署列出服务商和能看日志的人。[对照数据流向](/reference/security#visibility)
2. **哪些记录需要保存？** 把站点数据库、反向代理日志、监控和备份分开列。写下用途、保留时间、删除方式和负责人。成员删掉账号，已有的离线备份和他人另存的文件仍需要单独处理。[附件和本机日志](/privacy#retention) · [删号后的记录](/privacy#account)
3. **成员怎样联系你？** 准备一条能在账号无法登录时使用的私下联系渠道。约定如何核对请求人身份、处理数据查询和账号删除、通知受影响的成员。不要向成员索取恢复密码或私钥。

比如，你可以把下面这段话改好，和邀请分开发给朋友。方括号里填自己确认过的内容。

> 这个站点由 [运营者] 维护。连接日志保留 [时间]，备份保留 [时间]。想查询或删除数据，或者发现设备丢了，请私下联系 [联系人和渠道]。即使登不上 Chirp，也能用这个方式找到我。

成员仍能登录时，可以[自行删除站点账号](/privacy#account)。管理员可以封禁账号，封禁后记录仍会保留。请把这两种结果向成员讲清楚。
### 加密能解决哪些问题？ {#data}

原声明第 3 节谈到服务端接触的密文。这里说的是受端到端加密保护的**房间文字、语音主体、文件内容和描述**。站点仍要处理上面列出的信息，语音帧的首个 Opus 字节也可见。房间里获准接收的人能保存副本。[客户端隐私政策](https://github.com/YouZiFeiLe/Chirp/blob/main/PRIVACY.md)

### 何时考虑数据保护影响评估？ {#dpia}

如果涉及欧盟《通用数据保护条例》（GDPR），先确认适用范围和各方角色。第 25 条讨论如何在设计和默认设置中落实数据保护，包括尽早采取技术与组织措施、只处理必要数据、限制访问。项目没有宣称部署 Chirp 就符合 GDPR。[欧洲数据保护委员会第 25 条指南](https://www.edpb.europa.eu/documents/guidelines/guidelines-42019-on-article-25-data-protection-by-design-and-by-default_en)

项目声明建议在涉及欧盟数据主体个人数据的场景先做数据保护影响评估（DPIA）。判断法定义务时另看第 35 条。处理活动很可能给自然人的权利与自由带来高风险时，原则上由控制者在处理前进行评估。还要核对适用的监管机构清单和例外。[GDPR 原文](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng/) · [欧盟委员会关于评估义务的说明](https://commission.europa.eu/law/law-topic/data-protection/information-business-and-organisations/obligations_en)

## 修改版和安装包 {#license}

公开仓库由权利人以开源方式发布的原创代码采用 [AGPL-3.0-only](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE)。单独标明许可的文件和第三方组件按各自许可处理。

- **改过程序，用户通过网络与修改版互动。** 如果修改版支持这种交互，第 13 条要求向所有这样的用户显著提供机会，让他们能通过网络免费取得**这个修改版的对应源码**。例如在用户能看到的位置放上你实际运行的版本和源码下载入口。只给上游首页链接，读者拿不到你的修改。[第 13 条](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE#L540)
- **分发镜像或安装包。** 对照第 6 条等规定，确认你采用的分发方式如何提供对应源码，保留适用的许可、版权和第三方声明。发布前用一台新设备试试，能否从包内说明找到同一版的源码。[第 6 条](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE#L233) · [构建和检查客户端](/development/clients)
- **准备提交到商店。** 项目开发者的官方 Apple 分发安排有明确范围。外部贡献者保留著作权，提交补丁不会自动授予额外的商店分发权。[官方商店分发说明](/privacy#distribution)

本知识库另有[文档仓库许可](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/LICENSE)、[说明](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/README.md)和 [1.0 版声明](https://github.com/YouZiFeiLe/Chirp-Doc-Page/blob/main/COMPLIANCE.md)。核对软件时请用本页开头的软件仓库文件。

## 发布下载或跨境分发前 {#distribution}

先列清提供的是源代码、预编译客户端、容器镜像还是在线服务，涉及哪些地区、接收者和用途。公开源码和分发二进制包需要分别判断。原声明写明作者未就本项目向出口管制机关提交通知或申请许可，也不代用户办理。

- **如涉及美国出口管理条例（EAR）**，原声明提到 TSU。请同时核对公开加密源代码的专门条文。15 CFR 742.15(b) 对归入 5D002 的公开加密源代码规定了适用条件，其中的通知条款涉及规则所定义的「非标准密码技术」。项目没有在本页判断 Chirp 属于哪一类。[加密项目条款](https://www.ecfr.gov/current/title-15/subtitle-B/chapter-VII/subchapter-C/part-742/section-742.15#p-742.15%28b%29) · [TSU 条款](https://www.ecfr.gov/current/title-15/subtitle-B/chapter-VII/subchapter-C/part-740/section-740.13)
- **在中国境内开展相关活动**，请按实际产品、服务和使用场景核对适用规定。原声明说明作者未取得相关商用密码许可或资质，也没有声称本项目是经许可的产品。[《商用密码管理条例》](https://www.mee.gov.cn/zcwj/gwywj/202305/t20230529_1031579.shtml)

项目声明禁止将 Chirp 用于违反中华人民共和国法律法规的活动，包括电信网络诈骗、传播违法信息、规避监管和未经授权侵入他人系统等。作者说明，知悉某一主体用本项目违法犯罪后，不会继续为其提供协助。具体适用条件不明时，请咨询熟悉相应地区和业务的专业人士。[阅读声明全文](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md)

## 站点事件和漏洞报告 {#support}

**站点事件先私下联系运营者。** 怀疑软件或默认配置有漏洞，请按[安全政策](https://github.com/YouZiFeiLe/Chirp/blob/main/.github/SECURITY.md)提交[私密报告](https://github.com/YouZiFeiLe/Chirp/security/advisories/new)。私密报告也只附脱敏片段。请勿提交真实连接码、配对码、会话令牌、恢复文件、密码、私钥或原始日志。

项目用于技术分享。作者在声明中说明，不运营公共 Chirp 服务，不从项目取得收入或对价。软件按现状提供，不承诺持续支持、修复时限或旧版补丁。维护者优先评估影响最新正式版或 `main` 的问题，也接受旧版报告。具体保证和责任限制请看[原声明第 4、5 节](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md)。
