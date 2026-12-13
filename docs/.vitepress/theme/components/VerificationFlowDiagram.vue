<script setup lang="ts">
import { computed, ref } from 'vue'
import { useData } from 'vitepress'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const tab = ref<'connect' | 'verify' | 'pair'>('verify')
</script>

<template>
  <figure class="diagram-card" :aria-label="isEn ? 'Chirp V6 Three QR Code Flows & PQ-SAS' : 'Chirp V6 三种二维码与后量子短码核验流程'">
    <div class="diagram-header">
      <div class="diagram-title">{{ isEn ? 'Three V6 QR Flows & 4-Packet ML-KEM-1024 PQ-SAS' : 'V6 三种二维码用途与四包后量子短码（PQ-SAS）流程' }}</div>
      <div class="diagram-tabs" role="tablist">
        <button type="button" role="tab" :aria-selected="tab === 'connect'" :class="['diagram-tab', { active: tab === 'connect' }]" @click="tab = 'connect'">
          {{ isEn ? '1. Site (chirp://connect)' : '1. 站点连接码' }}
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'verify'" :class="['diagram-tab', { active: tab === 'verify' }]" @click="tab = 'verify'">
          {{ isEn ? '2. Friend (chirp://verify)' : '2. 好友核验码' }}
        </button>
        <button type="button" role="tab" :aria-selected="tab === 'pair'" :class="['diagram-tab', { active: tab === 'pair' }]" @click="tab = 'pair'">
          {{ isEn ? '3. Own Device (chirp://pair)' : '3. 本人配对码' }}
        </button>
      </div>
    </div>

    <div class="diagram-body">
      <div v-if="tab === 'connect'" class="verify-grid">
        <div class="verify-step">
          <span class="verify-badge">1</span>
          <h4>{{ isEn ? 'Admin Runs chirp invite' : '管理员获取连接码' }}</h4>
          <p>{{ isEn ? 'Outputs chirp://connect?v=6&origin=…&sid=…&root=… and a terminal QR. Never creates accounts.' : '在部署机运行 chirp invite 得到完整链接与二维码。仅指向站点，不会自动建号。' }}</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">2</span>
          <h4>{{ isEn ? 'Scan, Import, or Paste' : '扫码、导图或粘贴' }}</h4>
          <p>{{ isEn ? 'Clients accept up to 4096 UTF-8 bytes via link, camera, or single-QR image (≤8 MiB, ≤4096 px).' : '客户端支持直连链接、摄像头扫码或导入单码图片（≤8 MiB、≤4096 像素），上限 4096 字节。' }}</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">3</span>
          <h4>{{ isEn ? 'Confirm Origin & Root' : '独立核对地址与根指纹' }}</h4>
          <p>{{ isEn ? 'Verify HTTPS origin and case-sensitive Base64URL root SHA-384 fingerprint with the admin out-of-band.' : '通过可信渠道逐字符核对公开 HTTPS 地址与区分大小写的 Base64URL 根公钥指纹。' }}</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">4</span>
          <h4>{{ isEn ? 'Pin & Open PQ Tunnel' : '锚定代次并建后量子隧道' }}</h4>
          <p>{{ isEn ? 'After verifying discovery & inner TLS 1.3, the device pins origin, sid, root, and min generation.' : '核验发现清单并完成内层后量子握手后，本机按主机和端口持久记录站点身份与最低代次。' }}</p>
        </div>
      </div>

      <div v-else-if="tab === 'verify'" class="verify-grid">
        <div class="verify-step">
          <span class="verify-badge">1</span>
          <h4>{{ isEn ? 'Invite or Scan Code' : '目录邀请或扫核验码' }}</h4>
          <p>{{ isEn ? 'Select peer in Friends/Waiting or scan chirp://verify (pins account, device & 48B cert hash). 10-min limit.' : '从好友/候场发起，或扫描 chirp://verify 锁定账号、设备与证书指纹。交换自发起起限时 10 分钟。' }}</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">2</span>
          <h4>{{ isEn ? '4-Packet ML-KEM Commit' : '四包 ML-KEM-1024 承诺交换' }}</h4>
          <p>{{ isEn ? 'Three ML-KEM-1024 encapsulations with pre-reveal commitments stop the last sender from grinding codes.' : '三路 ML-KEM-1024 封装配合先承诺后揭示顺序，防止后发方反复挑选封装操控短码。' }}</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">3</span>
          <h4>{{ isEn ? 'Compare 3 × 4 Digits' : '逐组比对三组四位数字' }}</h4>
          <p v-if="isEn">Derives 39 bits → three groups in <code>0000</code>–<code>8191</code>. Read leading zeros aloud out-of-band; cancel on any mismatch.</p>
          <p v-else>从 39 位导出三组 <code>0000</code>～<code>8191</code> 数字。经独立渠道逐组核对并读出前导零，任一组不符即取消。</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">4</span>
          <h4>{{ isEn ? 'MAC Tags & Encrypted Sync' : '交换标签并写加密好友表' }}</h4>
          <p>{{ isEn ? 'Both confirm, verify directional HMAC tags, add a private note (≤64B), and save via /sync/put.' : '双方确认并验方向确认标签，写私人设备备注（≤64 字节 UTF-8），加密写入同步好友表。' }}</p>
        </div>
      </div>

      <div v-else class="verify-grid">
        <div class="verify-step">
          <span class="verify-badge">1</span>
          <h4>{{ isEn ? 'New Device Opens Pairing' : '新机展示本人配对码' }}</h4>
          <p>{{ isEn ? 'Generates device ID + 3 key pairs, opens /sas/open, displays chirp://pair (or exports PNG). 5-min limit.' : '新机生成设备编号与三组密钥，展示 chirp://pair（可保存 PNG 仅发给自己），中继限时 5 分钟。' }}</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">2</span>
          <h4>{{ isEn ? 'Old Device Scans & Checks' : '旧机扫码核对候选摘要' }}</h4>
          <p>{{ isEn ? 'Signed-in old device scans ONLY your own hardware, verifies candidate SHA-384, and runs 4-packet PQ-SAS.' : '已登录旧机在「授权新设备」扫码并校验候选材料 SHA-384，绝不可替好友扫描配对码。' }}</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">3</span>
          <h4>{{ isEn ? 'Compare Digits & Issue Cert' : '核对数字并签发子证书' }}</h4>
          <p>{{ isEn ? 'After comparing 3×4 digits & OS unlock, old device signs child cert (≤8 depth) & seals Sync Key (no root!).' : '核对三组数字并解锁后，旧机签发子证书（链深 ≤8）并加密好友同步密钥（不传账号根种子）。' }}</p>
        </div>
        <div class="verify-step">
          <span class="verify-badge">4</span>
          <h4>{{ isEn ? 'Register & 5-Min Pickup' : '登记并凭码领取登录' }}</h4>
          <p>{{ isEn ? 'Old device calls /pair; new device fetches via /pair/pickup within 5 min and logs in, taking over session.' : '旧机调用 /pair 登记，新机在 5 分钟领取期内调用 /pair/pickup 暂存身份并独立登录接管。' }}</p>
        </div>
      </div>
    </div>
  </figure>
</template>
