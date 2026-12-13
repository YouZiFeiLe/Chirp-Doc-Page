<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? '.chirplog Hourly Sharding & Server JSONL Logs' : '.chirplog 客户端日志分片与服务端日志布局'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? '.chirplog UTC Hourly Shards (24h Export) & Server Daily JSONL (7d)' : '.chirplog 按 UTC 小时分片导出（24 小时）与服务端按日 JSONL（7 天）' }}</div>
    </div>

    <div class="diagram-body">
      <svg viewBox="0 0 760 226" class="topology-svg" role="img" :aria-label="isEn ? 'Client log sharding and export' : '客户端诊断日志分片与导出'">
        <defs>
          <marker id="log-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1 L 8 5 L 0 9 z" fill="var(--vp-c-brand-1)" />
          </marker>
        </defs>

        <rect x="20" y="26" width="158" height="92" rx="8" class="diag-node" />
        <text x="99" y="48" text-anchor="middle" class="diag-node-title">{{ isEn ? 'Allowlisted Events' : '12 类白名单事件' }}</text>
        <text x="99" y="66" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Off by default · all accts' : '默认关闭 · 覆盖全账号' }}</text>
        <text x="99" y="82" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'No IDs, chat, audio, keys' : '不含账号、聊天、语音、密钥' }}</text>
        <text x="99" y="98" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Queue 2048 → fold 512' : '满 2048 折叠 512 行溢出' }}</text>
        <text x="99" y="112" text-anchor="middle" class="diag-node-sub">storageOverflow</text>

        <path d="M 178 72 L 206 72" class="diag-line-brand" marker-end="url(#log-arrow)" />

        <rect x="208" y="18" width="234" height="108" rx="8" class="diag-group" />
        <text x="325" y="39" text-anchor="middle" class="diag-group-title">{{ isEn ? 'UTC Hourly Shards (ClientLogs/)' : '按 UTC 小时分库（ClientLogs/）' }}</text>

        <rect x="222" y="52" width="64" height="60" rx="6" class="diag-warn-box" />
        <text x="254" y="74" text-anchor="middle" class="diag-time-warn">H - 25</text>
        <text x="254" y="92" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Deleted' : '整库删除' }}</text>

        <rect x="294" y="52" width="66" height="60" rx="6" class="diag-slot-0" />
        <text x="327" y="74" text-anchor="middle" class="diag-node-title">H - 24</text>
        <text x="327" y="92" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Trimmed' : '边界行裁剪' }}</text>

        <rect x="368" y="52" width="62" height="60" rx="6" class="diag-node diag-node-accent" />
        <text x="399" y="74" text-anchor="middle" class="diag-node-title">… H</text>
        <text x="399" y="92" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Batched' : '异步批写' }}</text>

        <path d="M 442 72 L 472 72" class="diag-line-brand" marker-end="url(#log-arrow)" />

        <rect x="474" y="26" width="266" height="92" rx="8" class="diag-slot-1" />
        <text x="607" y="48" text-anchor="middle" class="diag-badge-title">{{ isEn ? 'Unencrypted SQLite Export' : '单文件未加密快照导出' }}</text>
        <text x="607" y="66" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Snapshot [now - 24h, now]' : '导出过去 24 小时快照（UTC 文件名）' }}</text>
        <text x="607" y="82" text-anchor="middle" class="diag-node-sub">{{ isEn ? 'Never auto-uploaded to server' : '绝不自动上传；请脱敏后私下分享' }}</text>
        <text x="607" y="98" text-anchor="middle" class="diag-node-sub">sqlite3 -readonly + trusted_schema=OFF</text>
        <text x="607" y="112" text-anchor="middle" class="diag-node-sub">application_id = 0x43485250 ("CHRP") · v1</text>

        <rect x="20" y="144" width="720" height="64" rx="6" class="diag-note-box" />
        <text x="380" y="166" text-anchor="middle" class="diag-node-title">
          {{ isEn ? 'Server Side: Compose sets logging driver=none (no docker logs); Go writes daily JSONL under log/' : '服务端日志：Compose 关闭两容器 Docker 日志（driver: none），Go 按日写 JSON Lines 至 log/chirp-YYYY-MM-DD.log' }}
        </text>
        <text x="380" y="185" text-anchor="middle" class="diag-node-sub">
          {{ isEn ? 'Retains today + 6 prior days (Asia/Hong_Kong TZ in image). LiveKit logs errors only; reverse proxies should keep access_log off.' : '镜像默认香港时区，保留当天及前 6 天。LiveKit 仅记 error 级别；反向代理须关闭敏感路径与传输 URL 的访问日志。' }}
        </text>
      </svg>
    </div>
  </figure>
</template>
