---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
title: Chirp V6 Documentation
titleTemplate: false
aside: false
prev: false
next: false
pageClass: docs-overview
---

<script setup>
import { ArrowRight, Info, Scale } from '@lucide/vue'
import SourceEdition from '../.vitepress/theme/components/SourceEdition.vue'
import DocumentDirectory from '../.vitepress/theme/components/DocumentDirectory.vue'
</script>

# Chirp V6 Documentation

<SourceEdition />

<div class="salt-hero">
  <p class="salt-hero-eyebrow">Chirp V6 · Full Post-Quantum E2EE</p>
  <h2 class="salt-hero-title">Talk freely with friends<span class="accent-dot">.</span></h2>
  <p class="salt-hero-desc">End-to-end encrypted voice rooms built for tight-knit friend groups.</p>
  <div class="salt-hero-pills">
    <span>ML-KEM-1024 · ML-DSA-87</span>
    <span>DTLS 1.3 X25519MLKEM768</span>
    <span>OpenMLS 0x0022</span>
    <span>Seamless 60s Rotation</span>
    <span>Per-Frame Voice Tree</span>
  </div>
</div>

<div class="compliance-banner" role="region" aria-label="Compliance and Legal Notice">
  <div class="compliance-banner-body">
    <Scale class="compliance-banner-icon" :size="20" aria-hidden="true" />
    <div>
      <p class="compliance-banner-title">Compliance &amp; Legal Notice (COMPLIANCE.md)</p>
      <p class="compliance-banner-desc">Chirp is an open-source project released for technical sharing. The author operates no public servers, provides no ongoing support, and receives no revenue. Read the full compliance notice and <a href="/en/privacy">Privacy &amp; Official Distribution</a> before using, distributing, or deploying this project.</p>
    </div>
  </div>
  <a class="compliance-banner-cta" href="/en/compliance">
    <span>Read Full Notice</span>
    <ArrowRight :size="16" aria-hidden="true" />
  </a>
</div>

<div class="reader-note" role="note">
<div class="reader-note-item">
<Info class="note-icon" :size="17" aria-hidden="true" />

**Have a server connection link (`chirp://connect`)?** Head straight to [Your First Call](/en/guide/first-call) to verify the root fingerprint, save your `.chirpkey` file and auto-generated 20-character recovery password, join rooms directly without pre-call friend adds, and verify friends inside the room anytime.

</div>
<div class="reader-note-item">
<Info class="note-icon" :size="17" aria-hidden="true" />

**Hosting your own V6 site?** Start at [Getting Started (V6)](/en/hosting/) to initialize a fresh Schema 102 instance with `sh deploy/start.sh`, or see [Independent Demo & App Review Site](/en/hosting/app-review) for an isolated demo deployment.

</div>
</div>

<HomeArchitectureShowcase />

## Documentation Directory

<DocumentDirectory />
