<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { GitCommitHorizontal } from '@lucide/vue'
import upstream from '../../../../upstream.json'

defineProps<{ overview?: boolean, note?: string }>()
const { lang } = useData()
const en = computed(() => lang.value.startsWith('en'))
const released = upstream.snapshot === upstream.release
const repository = 'https://github.com/' + upstream.repository
const releaseUrl = repository + '/releases/tag/' + upstream.release
const sourceUrl = repository + '/commit/' + upstream.revision
const shortRev = upstream.revision.slice(0, 7)
const notes = computed(() => withBase((en.value ? '/en' : '') + upstream.notes))
</script>

<template>
  <div v-if="!note || note === upstream.snapshot" class="source-edition">
    <span class="state">
      <a v-if="overview" :href="notes">{{ upstream.snapshot }}</a>
      <a v-if="released" :href="releaseUrl"><strong>{{ en ? 'Published on GitHub' : 'GitHub 已发布' }}</strong></a>
      <strong v-else>{{ en ? 'GitHub release pending' : 'GitHub Release 待发布' }}</strong>
    </span>
    <span v-if="!released">{{ en ? 'Latest release' : '上次发布' }} <a :href="releaseUrl">{{ upstream.release }}</a></span>
    <span class="source">
      <a :href="sourceUrl" :aria-label="(en ? 'Source revision ' : '源码提交 ') + shortRev">
        <GitCommitHorizontal :size="17" aria-hidden="true" />{{ shortRev }}
      </a>
      <time :datetime="upstream.date">{{ en ? 'Checked ' : '核对日期 ' }}{{ upstream.date }}</time>
    </span>
  </div>
</template>

<style scoped>
.vp-doc .source-edition {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 5px 20px;
  margin: 12px 0 24px;
  color: var(--vp-c-text-2);
  font-size: .85rem;
  font-variant-numeric: tabular-nums;
  line-height: 1.6;
}
.vp-doc .source-edition span { display: inline-flex; align-items: baseline; gap: 5px 8px; flex-wrap: wrap; }
.source-edition strong { font-weight: 600; }
.source-edition a { color: var(--vp-c-brand-1); font-weight: 540; white-space: nowrap; }
.source-edition .source a { display: inline-flex; align-items: center; gap: 3px; }
.source-edition .source time { white-space: nowrap; }
.source-edition .state { color: var(--vp-c-text-1); }
</style>
