<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))

const rows = computed(() =>
  isEn.value
    ? [
        { op: 'Set / clear room password', confirm: '428 Intent (60s)', login: 'Kept', entry: 'Waiting cleared; admitted kept', impact: 'Invalidates pending reservations; active speakers stay in call' },
        { op: 'Kick member from room', confirm: '428 Intent (60s)', login: 'Kept', entry: 'Current entry_id removed', impact: 'Ends this visit & queues LiveKit cleanup; peer can apply again' },
        { op: 'Delete room (non-default)', confirm: '428 Intent (60s)', login: 'Kept', entry: 'All entries & waiting cleared', impact: 'Clears password & marks deleted; friends cannot be deleted' },
        { op: 'Reset member nickname', confirm: '428 Intent (60s)', login: 'Kept', entry: 'Kept', impact: 'Assigns random 8-char alphanumeric name; private notes intact' },
        { op: 'Start maintenance window', confirm: '428 Intent (60s)', login: 'Kept', entry: 'Waiting cleared; admitted kept', impact: 'Blocks new joins & new file reserves; manual end required' },
        { op: 'Self-revoke another device', confirm: 'OS unlock + ML-DSA sig', login: 'Target ended', entry: 'Target entries revoked', impact: 'Permanent; signed revocation statement stored; children stay valid' },
        { op: 'Self-delete account (All 4 clients)', confirm: 'ML-KEM challenge (60s) + CBOR null receipt', login: 'All ended', entry: 'All entries erased', impact: 'Blocked if LAST_ADMIN; wipes profile/devices/sync/files, frees nickname, keeps only 48B retired digests' },
        { op: 'Admin ban device', confirm: '428 Intent (60s)', login: 'Target ended', entry: 'Target entries revoked', impact: 'Permanent (irreversible); appears in read-only Blacklist; other account devices keep working' },
        { op: 'Admin ban account', confirm: '428 Intent (60s)', login: 'All ended', entry: 'All entries revoked', impact: 'Permanent; blocks all devices & .chirpkey recovery forever' },
        { op: 'Rotate online cert (CLI)', confirm: 'Offline .chirproot', login: 'All logins cleared', entry: 'All rooms ended', impact: 'Advances generation G→G+1; chirp://connect link stays identical' },
      ]
    : [
        { op: '设置或清除房间密码', confirm: '428 二次确认（60s）', login: '保留', entry: '候场失效；正式成员保留', impact: '原候场预留作废，已在通话中的成员不受打断' },
        { op: '移出房间成员', confirm: '428 二次确认（60s）', login: '保留', entry: '移除本次入房号', impact: '结束本次通话并排队清理媒体连接，对方可再次申请' },
        { op: '删除房间（非默认房）', confirm: '428 二次确认（60s）', login: '保留', entry: '清空全部预留与准入', impact: '清除密码并留删除标记；默认房 friends 不可删除' },
        { op: '重置成员昵称', confirm: '428 二次确认（60s）', login: '保留', entry: '保留', impact: '分配 8 位字母数字随机昵称，不改变好友私人备注与信任' },
        { op: '开启维护窗口（1～1440m）', confirm: '428 二次确认（60s）', login: '保留', entry: '取消候场；通话继续', impact: '暂停新入房与新附件预留，到期或重启均需手动结束维护' },
        { op: '本人永久撤销其他设备', confirm: '本机验证 + ML-DSA 签名', login: '目标登录失效', entry: '目标入房终止', impact: '永久不可恢复，留存本人撤销声明；不连带撤销其子设备' },
        { op: '本人自助删除账号（全四端）', confirm: 'ML-KEM 挑战（60s）+ CBOR null 回执', login: '全部登录失效', entry: '全部入房清空', impact: '最后一位管理员受 409 LAST_ADMIN 保护；清空资料/设备/同步/附件并释放昵称，仅留 48B 无关摘要防复用' },
        { op: '管理员封禁指定设备', confirm: '428 二次确认（60s）', login: '目标登录失效', entry: '目标入房终止', impact: '永久不可逆并显示于只读黑名单；同账号其他有效设备仍可登录（护最后管理设备）' },
        { op: '管理员封禁整个账号', confirm: '428 二次确认（60s）', login: '全部登录失效', entry: '全部入房终止', impact: '永久停用全账号设备，且 .chirpkey 恢复文件无法解封' },
        { op: '离线轮换在线证书（CLI）', confirm: '离线根备份 + 口令', login: '清除全部活动登录', entry: '需重启并重入房', impact: '代次严格加一（G→G+1），原 chirp://connect 连接码不变' },
      ],
)
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Admin & Lifecycle Impact Matrix' : 'Chirp V6 管理操作与生命周期影响对照表'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'V6 Space Management & Lifecycle Operation Impact Matrix' : 'V6 应用内空间管理与站点操作影响对照矩阵' }}</div>
    </div>
    <div class="diagram-body">
      <table class="cascade-table">
        <thead>
          <tr>
            <th>{{ isEn ? 'Operation' : '管理 / 生命周期操作' }}</th>
            <th>{{ isEn ? 'Authorization' : '确认机制' }}</th>
            <th>{{ isEn ? 'Active Login' : '活动登录' }}</th>
            <th>{{ isEn ? 'Room Admission' : '房间准入' }}</th>
            <th>{{ isEn ? 'Effective Scope' : '实际影响与边界' }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.op">
            <td><strong>{{ row.op }}</strong></td>
            <td>{{ row.confirm }}</td>
            <td>{{ row.login }}</td>
            <td>{{ row.entry }}</td>
            <td>{{ row.impact }}</td>
          </tr>
        </tbody>
      </table>
    </div>
  </figure>
</template>
