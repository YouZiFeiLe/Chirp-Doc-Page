<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import upstream from '../../../../upstream.json'

const { lang } = useData()
const isEn = computed(() => lang.value.startsWith('en'))
const releaseUrl = `https://github.com/${upstream.repository}/releases/tag/${upstream.release}`
const snapshot = `https://github.com/${upstream.repository}/commit/${upstream.revision}`
</script>

<template>
  <p class="source-edition">
    <template v-if="isEn">
      Release <a :href="releaseUrl">{{ upstream.release }} (Source Preview)</a>
      <span aria-hidden="true">·</span>
      <a :href="snapshot">source snapshot</a>
    </template>
    <template v-else>
      已同步 Release <a :href="releaseUrl">{{ upstream.release }}（Source Preview）</a>
      <span aria-hidden="true">·</span>
      <a :href="snapshot">源码快照</a>
    </template>
    <span aria-hidden="true">·</span>
    <time :datetime="upstream.date">{{ upstream.date }}</time>
  </p>
</template>
