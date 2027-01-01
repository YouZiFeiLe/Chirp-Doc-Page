<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import { CircleCheck, Clock, GitCommitHorizontal } from '@lucide/vue'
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
    <template v-if="overview">
      <a class="meta-item overview-link" :href="notes">{{ upstream.snapshot }}</a>
      <span class="meta-sep" aria-hidden="true">·</span>
    </template>
    <span class="meta-item state">
      <CircleCheck v-if="released" :size="14" class="state-icon is-released" aria-hidden="true" />
      <Clock v-else :size="14" class="state-icon is-pending" aria-hidden="true" />
      <a v-if="released" :href="releaseUrl"><strong>{{ en ? 'Published on GitHub' : 'GitHub 已发布' }}</strong></a>
      <strong v-else>{{ en ? 'GitHub release pending' : 'GitHub Release 待发布' }}</strong>
    </span>
    <template v-if="!released">
      <span class="meta-sep" aria-hidden="true">·</span>
      <span class="meta-item">{{ en ? 'Latest release' : '上次发布' }} <a :href="releaseUrl">{{ upstream.release }}</a></span>
    </template>
    <span class="meta-sep" aria-hidden="true">·</span>
    <a class="meta-item commit-link" :href="sourceUrl" :aria-label="(en ? 'Source revision ' : '源码提交 ') + shortRev">
      <GitCommitHorizontal :size="15" class="commit-icon" aria-hidden="true" />
      <span class="commit-hash">{{ shortRev }}</span>
    </a>
    <span class="meta-sep" aria-hidden="true">·</span>
    <time class="meta-item" :datetime="upstream.date">{{ en ? 'Checked ' : '核对日期 ' }}{{ upstream.date }}</time>
  </div>
</template>

<style scoped>
.source-edition {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 10px;
  margin: 10px 0 24px;
  color: var(--vp-c-text-2);
  font-size: 0.83rem;
  line-height: 1.5;
  font-variant-numeric: tabular-nums;
}
.meta-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  line-height: 1.5;
  white-space: nowrap;
}
.meta-sep {
  color: var(--vp-c-text-3);
  user-select: none;
}
.state {
  color: var(--vp-c-text-1);
}
.state-icon,
.commit-icon {
  flex-shrink: 0;
}
.state-icon.is-released {
  color: var(--doc-success);
}
.state-icon.is-pending {
  color: var(--doc-warning);
}
.source-edition strong {
  font-weight: 600;
}
.source-edition a {
  color: var(--vp-c-brand-1);
  font-weight: 540;
  line-height: 1.5;
  white-space: nowrap;
}
.source-edition .commit-link {
  gap: 4px;
  text-decoration: none;
}
.source-edition .commit-hash {
  text-decoration: underline;
  text-underline-offset: 0.22em;
  text-decoration-thickness: 1px;
}
@media (max-width: 639px) {
  .source-edition {
    gap: 4px 14px;
  }
  .source-edition .meta-sep {
    display: none;
  }
}
</style>
