---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
title: Chirp V6 Documentation
titleTemplate: false
description: "Chirp V6 post-quantum end-to-end encrypted voice and chat documentation: your first call, Docker self-hosting, annual certificate renewal, AI assistant prompt, architecture diagrams, and formal compliance notice."
aside: false
prev: false
next: false
pageClass: docs-overview
---

<script setup>
import EditorialCredit from '../.vitepress/theme/components/EditorialCredit.vue'
import AskChirp from '../.vitepress/theme/components/AskChirp.vue'
import HomeWelcome from '../.vitepress/theme/components/HomeWelcome.vue'
import SourceEdition from '../.vitepress/theme/components/SourceEdition.vue'
import DocumentDirectory from '../.vitepress/theme/components/DocumentDirectory.vue'
</script>

<HomeWelcome />

<SourceEdition overview />

<ComplianceBanner />

<AskChirp />

<HomeArchitectureShowcase />

<div class="overview-links">

[From app to server](/en/reference/architecture)
[Room encryption deep dive](/en/reference/e2ee-v6)
[Design decisions](/en/reference/decisions)
[Browse the app gallery](/en/guide/gallery)

</div>

## Find a guide {#directory}

<DocumentDirectory />

**Ready to host a private site of your own?** Launch with the [prebuilt Docker image](/en/hosting/) on a server you trust, move the site root backup offline right away, and [bootstrap the first administrator](/en/hosting/verification#bootstrap). Upgrading an existing site? Read [upgrades, backups, and migration](/en/hosting/maintenance) first.

Chirp is open-source software: the project publishes source code and documentation, and every site is operated independently by its deployer. Before using, hosting, modifying, or distributing Chirp, read the [Compliance & Legal Notice](/en/compliance), [Privacy and distribution](/en/privacy), [software repository notice](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md), and [AGPL-3.0-only license](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE).

<EditorialCredit />

<DocUpdatedMeta />
