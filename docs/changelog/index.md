---
createdAt: '2026-11-27T17:38:01+08:00'
updatedAt: '2027-01-01T15:00:00+08:00'
description: "从首个 V6 Beta 开始，按时间线查阅 Chirp 的功能演进、兼容要求与版本升级要点。"
---

<script setup>
import SourceEdition from '../.vitepress/theme/components/SourceEdition.vue'
</script>

# 更新日志

## 2027.1.1.B1-beta {#current}

<SourceEdition />

[首个 Beta 改了什么](/changelog/2027-01-01-b1-beta) · [管理员升级步骤](/hosting/maintenance) · [查看各平台可用的安装包](https://getchirp.youzifeile.com/)

从这一版起，Chirp 正式迈入 Beta 阶段，我们会尽量克制那些要求大家同步换客户端、迁移数据库或重配服务器的破坏性改动。不过涉及兼容边界的更新前，仍建议先花一分钟扫一眼对应版本的升级说明。

这次在日常体验上顺手了不少：在 Mac、iPhone 和 iPad 上注册新账号时，只需选一次私密文件夹就能一次存好恢复文件和明文密码文件（校验后再分开保管）；在 Windows 登录页点「继续登录」就能把活跃会话切回当前电脑，同时让原设备安全下线。

**通话中仍请多留意麦克风状态。** 手机锁屏或把 Windows 主窗口收到托盘时，先前开着的麦克风会继续收音，要和身边人说私事请记得先关麦。

## 早期 V6 源码预览 {#earlier}

以下两次 GitHub 发布仅提供源码快照，未附带预编译客户端安装包。

- <span class="release-date">2026-12-24</span> · [在房间里核验设备](/changelog/2026-12-24-v6-room-security)（`2026.12.24.B1-alpha`）<span class="release-tag archived">归档</span>　只要房间成员没有变动，通话可以在后台定时换钥期间丝滑延续。
- <span class="release-date">2026-12-13</span> · [V6 源码快照](/changelog/2026-12-13-v6)（`438c015`）<span class="release-tag archived">归档</span>　站点信任、设备身份与语音聊天加密全面换代为 V6 设计。

## 更早版本的归档 {#archive}

下列文章忠实记录了早期版本当时的界面、协议与操作流程。如果准备搭建新站点，请直接参考[当前部署指南](/hosting/)。

- <span class="release-date">2026-12-06</span> · [维护窗口、排队和运行日志](/changelog/2026-12-06-b1-alpha)（`2026.12.6.B1-alpha`）<span class="release-tag archived">归档</span>
- <span class="release-date">2026-12-02</span> · [入房与麦克风状态](/changelog/2026-12-02-n5-alpha)（`2026.12.2.N5-alpha`）<span class="release-tag archived">归档</span>
- <span class="release-date">2026-11-29</span> · [边通话边传文件](/changelog/2026-11-29-2)（`2026.11.29-2`）<span class="release-tag archived">归档</span>
- <span class="release-date">2026-11-27</span> · [重启后的登录和解锁](/changelog/2026-11-27-1)（`2026.11.27-1`）<span class="release-tag archived">归档</span>
- <span class="release-date">2026-11-24</span> · [四种客户端，第一间语音房](/changelog/2026-11-24-1)（`2026.11.24-1`）<span class="release-tag archived">归档</span>
