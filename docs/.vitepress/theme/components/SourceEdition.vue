<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import upstream from '../../../../upstream.json'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const releaseUrl = `https://github.com/${upstream.repository}/releases/tag/${upstream.release}`
const snapshotUrl = `https://github.com/${upstream.repository}/commit/${upstream.revision}`
const shortRev = upstream.revision.slice(0, 7)
</script>

<template>
  <p class="source-edition">
    <template v-if="isEn">
      Synced snapshot <a :href="snapshotUrl">{{ upstream.snapshot }} ({{ shortRev }})</a>
      <span aria-hidden="true">·</span>
      Latest release <a :href="releaseUrl">{{ upstream.release }}</a>
    </template>
    <template v-else>
      已同步源码快照 <a :href="snapshotUrl">{{ upstream.snapshot }}（{{ shortRev }}）</a>
      <span aria-hidden="true">·</span>
      最近 Release <a :href="releaseUrl">{{ upstream.release }}</a>
    </template>
    <span aria-hidden="true">·</span>
    <time :datetime="upstream.date">{{ upstream.date }}</time>
  </p>
</template>
