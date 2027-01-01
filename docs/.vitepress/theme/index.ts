import DefaultTheme from 'vitepress/theme'
import { useData, withBase, type Theme } from 'vitepress'
import { h, onMounted, watch } from 'vue'
import MissingPage from './components/MissingPage.vue'
import './style.css'

import NetworkTopologyDiagram from './components/NetworkTopologyDiagram.vue'
import PqTunnelDiagram from './components/PqTunnelDiagram.vue'
import KeyHierarchyAndRotation from './components/KeyHierarchyAndRotation.vue'
import DeniabilityDiagram from './components/DeniabilityDiagram.vue'
import AttachmentLifecycleDiagram from './components/AttachmentLifecycleDiagram.vue'
import ChirpKeyLayoutDiagram from './components/ChirpKeyLayoutDiagram.vue'
import AudioPipelineDiagram from './components/AudioPipelineDiagram.vue'
import VerificationFlowDiagram from './components/VerificationFlowDiagram.vue'
import ChirpLogDiagram from './components/ChirpLogDiagram.vue'
import E2eeAuditChainDiagram from './components/E2eeAuditChainDiagram.vue'
import FormalVerificationTriadDiagram from './components/FormalVerificationTriadDiagram.vue'
import VerificationBugsDiagram from './components/VerificationBugsDiagram.vue'
import DeviceTrustTreeDiagram from './components/DeviceTrustTreeDiagram.vue'
import AdminSessionCascadeDiagram from './components/AdminSessionCascadeDiagram.vue'
import HomeArchitectureShowcase from './components/HomeArchitectureShowcase.vue'
import RoomRelayDiagram from './components/RoomRelayDiagram.vue'
import ComplianceBanner from './components/ComplianceBanner.vue'
import RoomSecurityAndRotationDiagram from './components/RoomSecurityAndRotationDiagram.vue'
import CodeCopy from './components/CodeCopy.vue'
import ClientShot from './components/ClientShot.vue'
import DocUpdatedMeta from './components/DocUpdatedMeta.vue'

export default {
  extends: DefaultTheme,
  setup() {
    const { hash, page, lang } = useData()
    // A few former subsections now have guides of their own. Follow only
    // redirects emitted by the Markdown renderer, within the selected edition.
    function followBookmark() {
      if (!location.hash || page.value.isNotFound) return
      let id: string
      try { id = decodeURIComponent(location.hash.slice(1)) } catch { return }
      const target = document.getElementById(id)
      const moved = target?.dataset.moved
      if (!target?.classList.contains('old-bookmark') || !moved?.match(/^\/[a-z0-9/-]+#[a-z0-9-]+$/)) return
      const [path, section] = moved.split('#')
      const prefix = lang.value.startsWith('en') ? '/en' : ''
      location.replace(withBase(prefix + path) + location.search + '#' + section)
    }
    onMounted(followBookmark)
    watch([hash, page], followBookmark, { flush: 'post' })
  },
  Layout() {
    return h(DefaultTheme.Layout, null, { 'not-found': () => h(MissingPage) })
  },
  enhanceApp({ app }) {
    app.component('DocUpdatedMeta', DocUpdatedMeta)
    app.component('CodeCopy', CodeCopy)
    app.component('ClientShot', ClientShot)
    app.component('HomeArchitectureShowcase', HomeArchitectureShowcase)
    app.component('RoomRelayDiagram', RoomRelayDiagram)
    app.component('ComplianceBanner', ComplianceBanner)
    app.component('RoomSecurityAndRotationDiagram', RoomSecurityAndRotationDiagram)
    app.component('NetworkTopologyDiagram', NetworkTopologyDiagram)
    app.component('PqTunnelDiagram', PqTunnelDiagram)
    app.component('KeyHierarchyAndRotation', KeyHierarchyAndRotation)
    app.component('DeniabilityDiagram', DeniabilityDiagram)
    app.component('AttachmentLifecycleDiagram', AttachmentLifecycleDiagram)
    app.component('ChirpKeyLayoutDiagram', ChirpKeyLayoutDiagram)
    app.component('AudioPipelineDiagram', AudioPipelineDiagram)
    app.component('VerificationFlowDiagram', VerificationFlowDiagram)
    app.component('ChirpLogDiagram', ChirpLogDiagram)
    app.component('E2eeAuditChainDiagram', E2eeAuditChainDiagram)
    app.component('FormalVerificationTriadDiagram', FormalVerificationTriadDiagram)
    app.component('VerificationBugsDiagram', VerificationBugsDiagram)
    app.component('DeviceTrustTreeDiagram', DeviceTrustTreeDiagram)
    app.component('AdminSessionCascadeDiagram', AdminSessionCascadeDiagram)

    if (typeof window !== 'undefined') {
      window.addEventListener(
        'click',
        (event) => {
          const target = (event.target as HTMLElement | null)?.closest('a')
          if (!target) return
          const inLangSwitcher = Boolean(
            target.closest('.VPNavBarTranslations, .VPNavScreenTranslations, .VPNavBarExtra .translations'),
          )
          if (!inLangSwitcher) return
          const href = target.getAttribute('href') ?? ''
          try {
            const nextLang = href.startsWith('/en') ? 'en' : 'zh-Hans'
            window.localStorage.setItem('chirp-doc-lang', nextLang)
          } catch {
            // Ignore storage failures in restricted contexts.
          }
        },
        true,
      )
    }
  },
} satisfies Theme
