import { onMounted, shallowRef, watch } from 'vue'

export type Lookup = { page: 'api' | 'error-codes', value: string }

// Only a catalog entry chosen in search reaches the filter, never the raw
// search text. Consume it once, without writing to the URL or browser storage.
export const selectedLookup = shallowRef<Lookup>()

export function useLookup(page: Lookup['page'], apply: (value: string) => void) {
  onMounted(() => {
    watch(selectedLookup, selected => {
      if (selected?.page !== page) return
      selectedLookup.value = undefined
      apply(selected.value)
    }, { immediate: true })
  })
}
