---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "按设备查找 Chirp 的中英文提示和错误码。辨认站点变更、版本不匹配、管理操作结果未知，以及最后一个管理员不能删除等情况。"
---

<script setup>
import ErrorCodeFilter from '../.vitepress/theme/components/ErrorCodeFilter.vue'
</script>

# 查询错误码

只记得弹窗里的几个字也能查。先选设备，再搜「麦克风」「备份」或 `LAST_ADMIN`。也可以输入英文。搜索在本页完成，别把整条邀请、密码或日志粘进来。

<ErrorCodeFilter />

「Windows 共用」表示 Windows 没有为这个键单独写提示，会从共享文案中查找。有些功能只在 Apple 设备上出现。表里能查到一句话，不代表每台设备都会显示它。

## 哪些情况先别重试？ {#stop}

- **站点身份变了**　保留已保存的站点。请负责人对照站外记录核实站点编号、根指纹和在线代次。需要查库时，先[安排停机](/hosting/maintenance#stop)，再做[只读检查](/hosting/maintenance#readonly-db-check)。清空记录会丢失对照依据。
- **核验数字不一致**　停止这次核验，换一条你们都信任的渠道联系对方。`CLIENT_V6_VERIFICATION` 的含义更宽，只表示有一项安全检查未通过。记下是登录、入房还是发送时发生的，再[报告问题](/guide/help#report)。
- **管理员操作结果不确定**　先[刷新目标列表](/hosting/admin-console#confirm)。如果新房间已经建好，再点一次可能会多建一间。
- **`CLIENT_PICKUP_EXPIRED`**　找不到这次领取材料时也可能出现这个提示。服务器可能已登记新设备。先记下新设备编号，按[配对中断的处理步骤](/guide/devices#interrupted)核对本机身份和站点登记。结果还不清楚时，保留提醒和待领取记录。
- **`LAST_ADMIN`**　Android 提示可能让你先指定另一位管理员。当前客户端没有把普通成员提升为管理员的入口。新增设备仍属于同一个账号，不能满足[删除条件](/guide/devices#delete-account)。

## 能连接，为何还说版本不匹配？ {#profile}

建立连接后，客户端先用 `POST /session/profile` 声明双方按照 `chirp-room-security-v1` 交流。服务器在这一步还没完成时收到了其他请求，会回 `PROFILE_REQUIRED`。收到的声明内容或格式不符合预期，则可能回 `PROFILE_MISMATCH`。

先确认邀请指向你要去的站点，重新连接一次。重复出现时，把客户端版本和出错步骤告诉管理员，核对[正在运行的服务端版本](/hosting/operations#commands)。开发者可以从[声明与检查顺序](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go)查起。

## 这些提示来自哪里？ {#sources}

本页按错误码合并了三份中英文资源。相同的错误码只算一项。提示可能还会附上房间名等现场信息，搜不着时，去掉这部分再试。

- [Apple 枚举](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift)和[提示资源](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Resources/zh-Hans.lproj/Errors.strings)有 102 项。
- [Android 的 `client_error_messages`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/res/values-zh-rCN/strings.xml) 有 158 项。
- [Windows 专用提示](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/WindowsErrors.cs)列出 70 个键。未命中时，[共享查找](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/SharedCopy.cs)先查原码，再给它加上 `CLIENT_` 前缀。

列表不包含系统权限弹窗、所有操作状态或服务端的每一种回复。碰到未收录的提示，可以查[常见问题](/guide/help)、[管理员排障](/hosting/troubleshooting)或[接口说明](/reference/api)。
