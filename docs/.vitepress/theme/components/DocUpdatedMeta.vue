<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { Archive, CalendarPlus, Clock } from '@lucide/vue'
import { getReleaseMeta } from '../../navigation'

const { frontmatter, page, lang } = useData()

const isEn = computed(() => lang.value.startsWith('en'))
const currentPath = computed(
  () => '/' + page.value.relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, ''),
)
const isArchived = computed(() => getReleaseMeta(currentPath.value)?.badgeTone === 'archived')
const createdLabel = computed(() => (isEn.value ? 'Created' : '收录'))
const updatedLabel = computed(() => (isEn.value ? 'Updated' : '更新'))

function parseTimestamp(value: unknown): number | undefined {
  if (value instanceof Date) {
    const ms = value.getTime()
    return Number.isFinite(ms) ? ms : undefined
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined
  }
  if (typeof value !== 'string') return undefined
  const raw = value.trim()
  if (!raw) return undefined
  let normalized = raw.replace(/^(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}(?::\d{2})?)/, '$1T$2')
  normalized = normalized.replace(/\s+([+-]\d{2}:?\d{2}|Z)$/i, '$1')
  if (/^\d{4}-\d{2}-\d{2}$/.test(normalized)) {
    normalized += 'T00:00:00+08:00'
  } else if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(normalized)) {
    normalized += '+08:00'
  }
  const ms = Date.parse(normalized)
  return Number.isFinite(ms) ? ms : undefined
}

function pad(value: number): string {
  return String(value).padStart(2, '0')
}

function formatDatetime(ms: number | undefined, english: boolean): string {
  if (ms === undefined) return ''
  const offsetMs = english ? 0 : 8 * 60 * 60 * 1000
  const shifted = new Date(ms + offsetMs)
  const y = shifted.getUTCFullYear()
  const m = pad(shifted.getUTCMonth() + 1)
  const d = pad(shifted.getUTCDate())
  const hh = pad(shifted.getUTCHours())
  const mm = pad(shifted.getUTCMinutes())
  const tz = english ? 'UTC' : 'UTC+8'
  return `${y}-${m}-${d} ${hh}:${mm} ${tz}`
}

const createdMs = computed(() => parseTimestamp(frontmatter.value.createdAt))
const updatedMs = computed(
  () => parseTimestamp(frontmatter.value.updatedAt) ?? parseTimestamp(page.value.lastUpdated),
)

const createdIso = computed(() => (createdMs.value ? new Date(createdMs.value).toISOString() : ''))
const updatedIso = computed(() => (updatedMs.value ? new Date(updatedMs.value).toISOString() : ''))

const createdText = computed(() => formatDatetime(createdMs.value, isEn.value))
const updatedText = computed(() => formatDatetime(updatedMs.value, isEn.value))
</script>

<template>
  <p v-if="isArchived || createdText || updatedText" class="doc-updated-meta">
    <span v-if="isArchived" class="doc-status-badge archived">
      <Archive class="status-icon" :size="13" aria-hidden="true" />
      <span>{{ isEn ? 'Archived' : '已归档' }}</span>
    </span>
    <span v-if="isArchived && (createdText || updatedText)" class="meta-sep" aria-hidden="true">·</span>
    <span v-if="createdText" class="meta-item">
      <CalendarPlus class="meta-icon" :size="14" aria-hidden="true" />
      <span>{{ createdLabel }}</span>
      <time :datetime="createdIso" :title="createdText">{{ createdText.slice(0, 10) }}</time>
    </span>
    <span v-if="createdText && updatedText" class="meta-sep" aria-hidden="true">·</span>
    <span v-if="updatedText" class="meta-item">
      <Clock class="meta-icon" :size="14" aria-hidden="true" />
      <span>{{ updatedLabel }}</span>
      <time :datetime="updatedIso" :title="updatedText">{{ updatedText.slice(0, 10) }}</time>
    </span>
  </p>
</template>
