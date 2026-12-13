<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const kind = ref<'chirpkey' | 'chirproot'>('chirpkey')
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Backup Format v2 (Deterministic CBOR)' : 'Chirp V6 恢复文件与站点根备份格式 v2（确定性 CBOR）'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'Backup Format v2: Deterministic CBOR + Argon2id + AES-256-GCM' : 'V6 备份格式 v2：确定性 CBOR 数组 + Argon2id + AES-256-GCM' }}</div>
      <div class="diagram-tabs" role="tablist">
        <button type="button" role="tab" :aria-selected="kind === 'chirpkey'" :class="['diagram-tab', { active: kind === 'chirpkey' }]" @click="kind = 'chirpkey'">
          {{ isEn ? 'Account (.chirpkey)' : '个人账号（.chirpkey）' }}
        </button>
        <button type="button" role="tab" :aria-selected="kind === 'chirproot'" :class="['diagram-tab', { active: kind === 'chirproot' }]" @click="kind = 'chirproot'">
          {{ isEn ? 'Site Root (.chirproot)' : '站点根（.chirproot）' }}
        </button>
      </div>
    </div>

    <div class="diagram-body">
      <div class="binary-bar" role="img" :aria-label="isEn ? 'Deterministic CBOR 7-element array layout' : '确定性 CBOR 7 元素数组结构'">
        <div class="bin-seg bin-header" style="flex: 5">
          <div class="bin-title">{{ isEn ? 'CBOR Header Elements [0..5] (AAD = C(header))' : '明文头元素 [0..5]（C(header) 作为 AES-GCM AAD）' }}</div>
          <div class="bin-sub">{{ isEn ? 'Plaintext metadata visible in file; never trusted for site root pinning' : '头字段明文可见但不含可独立信任的服务器根指纹' }}</div>
          <div class="bin-fields">
            <span><code>[0]</code> int 2</span>
            <span><code>[1]</code> "{{ kind }}"</span>
            <span><code>[2]</code> sid (32B)</span>
            <span><code>[3]</code> origin (text)</span>
            <span><code>[4]</code> salt (16B)</span>
            <span><code>[5]</code> nonce (12B)</span>
          </div>
        </div>
        <div class="bin-seg bin-cipher" style="flex: 3.4">
          <div class="bin-title">
            {{ kind === 'chirpkey' ? (isEn ? 'Element [6]: Ciphertext + Tag (112B)' : '元素 [6]：密文 + 标签（112 字节）') : (isEn ? 'Element [6]: Ciphertext + Tag (48B)' : '元素 [6]：密文 + 标签（48 字节）') }}
          </div>
          <div class="bin-sub" v-if="kind === 'chirpkey'">
            {{ isEn ? 'Plaintext (96B) = Root Seed (32B) || Sync Key (32B) || Account ID (32B)' : '明文 96 字节 = 账号根种子 (32B) || 好友同步密钥 (32B) || 账号编号 (32B)' }}
          </div>
          <div class="bin-sub" v-else>
            {{ isEn ? 'Plaintext (32B) = Offline Site Root ML-DSA-87 Seed (32B)' : '明文 32 字节 = 站点离线根 ML-DSA-87 种子 (32B)' }}
          </div>
        </div>
        <div class="bin-seg bin-tag" style="flex: 1.6">
          <div class="bin-title">{{ isEn ? 'GCM Tag' : '认证标签' }}</div>
          <div class="bin-sub">16 Bytes</div>
          <div class="bin-sub">{{ isEn ? 'Appended to [6]' : '紧附元素 [6] 末尾' }}</div>
        </div>
      </div>

      <div class="binary-flow">
        <span>{{ isEn ? 'Password (16–1024 UTF-8 bytes) + 16B Salt' : '恢复口令（16～1024 UTF-8 字节） + 16B Salt' }}</span>
        <span class="flow-op">→ Argon2id (64 MiB, t=3, p=4) →</span>
        <span>{{ isEn ? '32B Key + C(header) AAD + 12B Nonce' : '32B 密钥 + C(header) AAD + 12B Nonce' }}</span>
        <span class="flow-op">→ AES-256-GCM →</span>
        <span>{{ kind === 'chirpkey' ? '112B' : '48B' }}</span>
      </div>
    </div>

    <figcaption class="diagram-caption">
      <template v-if="isEn">
        <span v-if="kind === 'chirpkey'">
          <strong>.chirpkey v2</strong> restores the ability to issue a new device cert (still requires admin approval!) and decrypt the synced friend table. Incompatible with V5 v1 files.
        </span>
        <span v-else>
          <strong>server-root.chirproot v2</strong> is kept strictly offline and restores only root delegation signing (<code>rotate-online-key</code>); it cannot rebuild SQLite accounts, revocations, or published generation history.
        </span>
      </template>
      <template v-else>
        <span v-if="kind === 'chirpkey'">
          <strong>.chirpkey v2</strong> 用于为已激活且未被封禁的原账号申请登记新设备（仍需管理员审批）并取回好友同步密钥，与 V5 v1 格式完全不兼容。
        </span>
        <span v-else>
          <strong>server-root.chirproot v2</strong> 由站点负责人离线保管，仅用于停机轮换在线证书（<code>rotate-online-key</code>），无法重建数据库中的账号、撤销记录或已发布的最高代次。
        </span>
      </template>
    </figcaption>
  </figure>
</template>
