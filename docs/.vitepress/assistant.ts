import upstream from '../../upstream.json'

export const siteUrl = 'https://chirp.youzifeile.com'
const repo = 'https://github.com/' + upstream.repository

export function promptFor(en: boolean) {
  return en ? `Help me with Chirp. Answer in the language of my question.

1. Start with the Chirp knowledge base at ${siteUrl}/en/
Use its plain-text index to find the relevant guides and read those pages.
${siteUrl}/en/llms.txt

2. The guides are generally reliable, but updates can lag behind the code. For commands, settings, UI steps or version differences, find the tag or commit for my version and read the relevant source files.
${repo}
Changes on main may be unreleased. If my platform or version affects the answer and is missing, ask me first.

3. Give the short answer first. For a task, show the simplest applicable steps, how to tell they worked and what to check if they fail. Flag downtime, data loss or permanent changes before the relevant step. Don’t make changes on my behalf without confirmation.

4. Link to the relevant guide and the code you actually checked. If they disagree, use the implementation for my version and explain the difference. If you can’t open a source, say so and ask for a redacted excerpt. Never request or repeat passwords, private keys, recovery files, full invitation links or unredacted logs.

My question
` : `请帮我解决下面的 Chirp 问题，用我提问的语言回答。

1. 优先查阅 Chirp 知识库 ${siteUrl}/
可以先从纯文本目录找到相关指南，再打开正文阅读。
${siteUrl}/llms.txt

2. 知识库通常可靠，但更新可能晚于代码。涉及命令、配置、界面操作或版本差异时，请找到我所用版本的发布标签或提交，打开对应源码核对实际行为。
${repo}
main 分支上的改动可能还没发布。如果平台或版本会影响答案，而我没说清楚，请先问我。

3. 先给简短结论。需要操作时，按最简单的适用流程分步说明，告诉我怎样确认成功、失败后先查哪里。遇到停机、数据丢失风险或不可撤销的操作，请在相关步骤前提醒我。未经确认，不要替我执行变更。

4. 附上实际查阅的文档和源码链接。若两者不一致，以我所用版本的代码为准，说明差异。打不开某个来源就直说，请我提供脱敏片段。不要索取或复述密码、私钥、恢复文件、完整邀请链接或未脱敏的日志。

我的问题
`
}
