---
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
  <h2 class="salt-hero-title">Catch up with friends<span class="accent-dot">.</span></h2>
  <p class="salt-hero-desc">Self-hosted voice rooms rebuilt from the ground up for post-quantum security: an inner ML-KEM-1024 / ML-DSA-87 TLS 1.3 tunnel, fresh OpenMLS 0x0022 groups every ~60 seconds, a 16-level per-frame voice ratchet, and cryptographic message-source deniability.</p>
  <div class="salt-hero-pills">
    <span>ML-KEM-1024 · ML-DSA-87</span>
    <span>OpenMLS 0x0022</span>
    <span>Per-Frame Voice Tree</span>
    <span>Deniable Chat MACs</span>
    <span>Up to 10 / Room</span>
  </div>
</div>

<div class="compliance-banner" role="region" aria-label="Compliance and Legal Notice">
  <div class="compliance-banner-body">
    <Scale class="compliance-banner-icon" :size="20" aria-hidden="true" />
    <div>
      <p class="compliance-banner-title">Compliance &amp; Legal Notice (COMPLIANCE.md)</p>
      <p class="compliance-banner-desc">Chirp is an open-source project released for technical sharing. The author operates no public servers, provides no ongoing support, and receives no revenue. Read the full compliance notice before using, distributing, or deploying this project.</p>
    </div>
  </div>
  <a class="compliance-banner-cta" href="/en/compliance">
    <span>Read Full Notice</span>
    <ArrowRight :size="16" aria-hidden="true" />
  </a>
</div>

<div class="reader-note" role="note">
<Info class="note-icon" :size="17" aria-hidden="true" />

**Have a server connection link (`chirp://connect`)?** Head straight to [Your First Call](/en/guide/first-call) to verify the root fingerprint, back up your `.chirpkey` v2 file, and run 3-group PQ-SAS verification. **Hosting your own V6 site?** Start at [Getting Started (V6)](/en/hosting/) to initialize a fresh instance with `sh deploy/start.sh` and bootstrap your first administrator.

</div>

Chirp V6 is a breaking, ground-up post-quantum redesign (`protocol: 6`, single SQLite `schema: 101`, with no in-place upgrade path from V5 or schema 100). Each room holds up to **10 people** including waiting newcomers. New joiners never see prior chat history, leaving clears the local chat and attachment cache, and recipients explicitly save files they wish to keep.

Across the entire architecture, **the server handles only approvals, admission control, signaling, and ciphertext relay—decryption keys for voice, chat, images, and files stay strictly on member devices**:

- **End-to-End Post-Quantum Primitives**: The inner self-built TLS 1.3 tunnel, offline site root and device certificate chains, 4-packet commitment PQ-SAS, pairwise `pqKK` handshakes, and fresh per-round OpenMLS `0x0022` groups all run on NIST-standardized ML-KEM-1024 and ML-DSA-87.
- **Two-Scale Ratcheting**: Fresh OpenMLS `0x0022` group creation every ~60 seconds isolates compromise across rounds, while a 16-level HKDF-SHA384 binary voice tree consumes and wipes one leaf key per Opus frame.
- **Cryptographic Message-Source Deniability**: Long-term ML-DSA-87 signatures are confined to site delegations, device certificates, and self-revocations; daily messages and file descriptors carry per-recipient symmetric HMAC-SHA384 tags—authentic to peers in the room, yet non-provable to absent third parties from the protocol transcript alone.

To explore how every packet flows and where the security boundaries sit, start with [System Architecture & PQ Tunnel](/en/reference/architecture), [V6 Post-Quantum E2EE](/en/reference/e2ee-v6), and [Cryptographic Deniability](/en/reference/deniability).

## Documentation Directory

<DocumentDirectory />
