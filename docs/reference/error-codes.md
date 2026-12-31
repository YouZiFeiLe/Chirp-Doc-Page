---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "按设备快速检索 Chirp 的中英文提示与错误码，冷静判断站点身份变更、版本不匹配、管理操作结果未明及最后一位管理员无法删除等常见异常。"
---

<script setup>
import ErrorCodeFilter from '../.vitepress/theme/components/ErrorCodeFilter.vue'
</script>

# 查询错误码

哪怕只记得弹窗里的零星几个字，也能在这里很快找到线索。先按设备筛选，再输入「麦克风」「备份」或 `LAST_ADMIN` 等关键词，中英文都支持。检索完全在当前页面本地完成，但为了稳妥起见，请不要把完整的邀请链接、密码或整段日志粘进搜索框。

<ErrorCodeFilter />

列表中的「Windows 共用」表示 Windows 客户端没有为该键单独编写文案，而是回退到共享提示表中读取。部分条目对应的是 Apple 平台专属功能，因此在这里搜到某条提示，并不意味着每台设备都会实际弹出它。

## 哪些情况先别急着重试？ {#stop}

遇到大多数网络波动时重试一下无伤大雅，但下面这几类提示涉及安全边界或不可逆状态，先停下来核对现状往往比反复点击更稳妥：

- **站点身份变了**　先保留应用里原有的站点记录，请站点负责人对照站外独立留存的记录，逐一核实站点编号、根指纹与在线代次。若确实需要核查数据库，务必先[安排停机](/hosting/maintenance#stop)，再执行[只读检查](/hosting/maintenance#readonly-db-check)。一旦提前清空本地记录，你就失去了用来比对的基准。
- **核验数字不一致**　请立即中止这次核验，改用一条双方都信任的站外渠道与对方确认情况。`CLIENT_V6_VERIFICATION` 的覆盖范围更宽，它只表示某项安全校验未能通过；记下它出现在登录、入房还是发送阶段，再按流程[报告问题](/guide/help#report)。
- **管理员操作结果不确定**　先[刷新目标列表](/hosting/admin-console#confirm)看看变更是否已经落盘。例如新建房间时若其实已经创建成功，盲目重点一次反而可能多建出一间重复房间。
- **`CLIENT_PICKUP_EXPIRED`**　除了超时之外，找不到本次领取材料时也可能弹出这条提示，而服务端其实可能已经登记好了新设备。先记下新设备编号，按[配对中断的处理步骤](/guide/devices#interrupted)核对本机身份与站点登记状态；在结果彻底水落石出之前，请先保留界面提醒与待领取记录。
- **`LAST_ADMIN`**　Android 端的提示文案可能会建议你先指定另一位管理员，但当前各端客户端尚未提供把普通成员直接提升为管理员的入口。另外，给同一个管理员账号再配对一台新设备，依然属于同一个账号，无法满足[删除账号的条件](/guide/devices#delete-account)。

## 能连接，为何还说版本不匹配？ {#profile}

隧道连通后，客户端发出的第一条业务请求是 `POST /session/profile`，用来向服务端明确声明双方遵循 `chirp-room-security-v1` 协议。如果服务端在这步声明生效前就收到了其他请求，会返回 `PROFILE_REQUIRED`；如果收到的声明内容或编码格式不符合预期，则可能返回 `PROFILE_MISMATCH`。

遇到这类提示时，先核对邀请链接指向的是否确实是你要访问的站点，再重新连接试一次。如果问题反复出现，请把客户端版本号和触发报错的具体步骤反馈给管理员，协助核对[服务端正在运行的版本](/hosting/operations#commands)。开发者可以直接从[协议声明与校验顺序](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go)入手排查。

## 这些提示来自哪里？ {#sources}

本页按错误码去重合并了三端的中英文提示资源，相同的错误码只计作一项。实际弹窗有时还会拼入房间名等现场信息，如果完整粘贴搜不到，去掉那部分动态内容再搜通常就能命中。

- [Apple 错误枚举](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift)与[中英文提示资源](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Resources/zh-Hans.lproj/Errors.strings)共收录 102 项。
- [Android 的 `client_error_messages`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/res/values-zh-rCN/strings.xml) 共收录 158 项。
- [Windows 专用提示](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/WindowsErrors.cs)包含 70 个键；未命中时，[共享查找逻辑](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/SharedCopy.cs)会先检索原始错误码，再自动补上 `CLIENT_` 前缀二次查找。

这份索引并未涵盖操作系统的原生权限弹窗、所有中间状态提示，也未穷举服务端的每一种原始回复。如果遇到未收录的异常，可以继续查阅[常见问题](/guide/help)、[管理员排障](/hosting/troubleshooting)或[接口说明](/reference/api)。
