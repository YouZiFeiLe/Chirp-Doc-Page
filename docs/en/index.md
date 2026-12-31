---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:34:05+08:00'
title: Chirp V6 Documentation
titleTemplate: false
description: "Take a tour of Chirp on Mac and iPhone, make your first call, run a site with Docker, create invites and renew a certificate. Follow voice, messages and files through a room."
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
import ClientGallery from '../.vitepress/theme/components/ClientGallery.vue'
import DocumentDirectory from '../.vitepress/theme/components/DocumentDirectory.vue'
</script>

<HomeWelcome />

<EditorialCredit />

<AskChirp />

<SourceEdition overview />

## A look inside Chirp {#gallery}

<ClientGallery />

<div class="overview-caption">

Select a screenshot to enlarge it. These are separate demos on a Mac and an iPhone simulator. Names, messages and verification numbers are examples. Only admins see Manage Space on Mac or Admin on iPhone. [Open the gallery](/en/guide/gallery)

</div>

## How does Chirp deliver voice, text and files? {#inside}

Two friends are in your room. Choose **Voice**, **Chat** or **Files** in the diagram to see how each reaches them.

<HomeArchitectureShowcase />

<div class="overview-links">

[How the site works](/en/reference/architecture)
[Why keys change during a call](/en/reference/e2ee-v6#rotation)
[Design decisions](/en/reference/decisions)

</div>

## Find a guide {#directory}

<DocumentDirectory />

**Running a site?** Use the [prebuilt image](/en/hosting/) on a trusted server, keep the site root backup safe and [approve the first administrator](/en/hosting/verification#bootstrap). Already have a site? Read [the upgrade notes](/en/hosting/maintenance) first.

Chirp is open source. The project shares software and documentation. Each site has its own operator. Before using, hosting or distributing Chirp, read the [privacy guide](/en/privacy), [compliance guide](/en/compliance), [project notice](https://github.com/YouZiFeiLe/Chirp/blob/main/docs/COMPLIANCE.md) and [license](https://github.com/YouZiFeiLe/Chirp/blob/main/LICENSE).

<DocUpdatedMeta />
