<div align="center">

<a href="https://chirp.youzifeile.com/en/">
  <img src="docs/public/chirp.png" alt="Chirp V6 Sea-Salt Seagull Logo" width="80" height="80">
</a>

# Chirp-Doc-Page

**Official Documentation Portal for Chirp V6 · Bilingual (ZH/EN) · Post-Quantum E2EE, Deniability & Self-Hosting**

<p>
  <a href="README.md"><strong>简体中文</strong></a>
  &nbsp;|&nbsp;
  <strong>English</strong>
</p>

<p>
  <a href="https://chirp.youzifeile.com/en/"><img src="https://img.shields.io/badge/Docs-chirp.youzifeile.com-095EB5?style=for-the-badge&logo=vitepress&logoColor=white" alt="Live Site"></a>
  <a href="upstream.json"><img src="https://img.shields.io/badge/Protocol-V6%20Post--Quantum-1559AC?style=for-the-badge" alt="Protocol V6 Post-Quantum"></a>
  <a href="https://github.com/YouZiFeiLe/Chirp-Doc-Page/commits/main"><img src="https://img.shields.io/github/last-commit/YouZiFeiLe/Chirp-Doc-Page?style=for-the-badge&color=086787&label=Last%20Commit" alt="Last Commit"></a>
  <a href="https://github.com/YouZiFeiLe/Chirp-Doc-Page/stargazers"><img src="https://img.shields.io/github/stars/YouZiFeiLe/Chirp-Doc-Page?style=for-the-badge&color=10634D&label=Stars" alt="GitHub Stars"></a>
  <a href="wrangler.jsonc"><img src="https://img.shields.io/badge/Deploy-Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflarepages&logoColor=white" alt="Cloudflare Pages"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL--3.0--only-B0233F?style=for-the-badge" alt="AGPL-3.0-only"></a>
</p>

<p>
  <a href="https://chirp.youzifeile.com/en/"><strong>🌐 Read English Edition</strong></a>
  &nbsp;·&nbsp;
  <a href="https://chirp.youzifeile.com"><strong>📖 中文文档站</strong></a>
  &nbsp;·&nbsp;
  <a href="https://github.com/YouZiFeiLe/Chirp"><strong>📦 Chirp Source Repository</strong></a>
</p>

</div>

---

## ✨ V6 Documentation Highlights

Official bilingual documentation portal for **[Chirp V6](https://github.com/YouZiFeiLe/Chirp)** covering the **Salt (`v1.0.1`) design system, full-stack post-quantum E2EE (ML-KEM-1024 / ML-DSA-87 / OpenMLS `0x0022` / 65,536-slot binary-tree per-frame voice ratchet), message-source cryptographic deniability, single-host Docker Compose self-hosting & offline certificate rotation, Apple / Android / Windows native architectures**, and code-verified protocol/ABI specs:

- **🌐 Complete Bilingual Parity + Browser Auto-Detection**: **45 Simplified Chinese + 45 English** mirrored articles (**90** pages total), automatically routing non-Chinese browsers to `/en/` on first visit while persisting manual language choices.
- **🎨 Salt / Coast Visual Theme & Integrated Architecture SVG**: Styled with the official Chirp Salt light/dark ocean-blue palette (`#095EB5` / `#91CAFF`), integrating the 3-tab interactive architecture SVG (Voice / Key tree / PQ tunnel) on the homepages, a standalone [Developer’s Note](docs/en/developer-note.md) page, and **23** latest macOS/iOS V6 screenshots.
- **📊 24 Bilingual Interactive Diagrams & Widgets**: Reactive Vue + SVG diagrams (including the new **WebRTC DTLS 1.3 `X25519MLKEM768`** three-platform hybrid PQ diagram, Room Security & Seamless Rotation diagram, two-path topology, inner PQ TLS 1.3 tunnel, three-layer deniability, site/account PKI trees, in-room PQ-SAS, 60s rotation × per-frame voice ratchet, room state machine, 428 Space Management & four-platform account deletion cascade, dual-layer attachments, Format v2 backups, 12-table `.chirplog`, and 6-layer security audit chain), plus an interactive deployment picker and live **102-code** V6 error filter.
- **🕒 Persisted Dual Timestamps & Pinned Source Snapshot**: Every `.md` file explicitly stores `createdAt` (first added) and `updatedAt` (last updated) in YAML frontmatter—completely immune to shallow CI git clones and checkout `mtime` drift. Both timestamps render beneath every `<h1>` and in JSON-LD (`datePublished` / `dateModified`), while GitHub links pin to commit `4dfd4ab` (`2026.12.29.B1-alpha`) via [upstream.json](upstream.json).
- **🔗 Strict Build-Time Link & Timestamp Checks**: Every `npm run build` executes [check-links.mjs](scripts/check-links.mjs) to verify every generated HTML page, heading anchor, static asset, and all 90 `.md` files’ `createdAt` / `updatedAt` frontmatter (simply bump `updatedAt` whenever you revise a page).

---

## 🛠️ Build & Deployment Pipeline

```mermaid
flowchart LR
    Src["✍️ Markdown (docs/ + docs/en/, 90 pages)<br/>+ 24 Vue Interactive Diagrams & Widgets"] --> VP["⚡ VitePress 1.6.4 + Vue 3.5<br/>Pins upstream.json V6 Source Snapshot"]
    VP --> Check["🔎 scripts/check-links.mjs<br/>Verifies HTML, Anchors & Assets"]
    Check --> Dist["📦 docs/.vitepress/dist<br/>Pre-rendered Site · Local Search · 404"]
    Dist --> CF["☁️ Cloudflare Pages<br/>chirp.youzifeile.com"]
```

---

## 💻 Local Development

Requires **Node.js 22** (see [.nvmrc](.nvmrc)) and `npm`:

```sh
npm ci
npm run dev
```

Run production build and full link/anchor verification:

```sh
npm run build
npm run preview
```

---

## 📁 Repository Map & Upstream Sync

<details>
<summary>Expand directory layout & upstream error-code sync instructions</summary>

| Section | Chinese Source | English Source |
| :--- | :--- | :--- |
| Overview, Note, Privacy & Compliance (4 pages) | [`docs/index.md`](docs/index.md) · [`developer-note.md`](docs/developer-note.md) · [`privacy.md`](docs/privacy.md) · [`compliance.md`](docs/compliance.md) | [`docs/en/index.md`](docs/en/index.md) · [`developer-note.md`](docs/en/developer-note.md) · [`privacy.md`](docs/en/privacy.md) · [`compliance.md`](docs/en/compliance.md) |
| Member Guide (5 pages) | [`docs/guide/`](docs/guide/) | [`docs/en/guide/`](docs/en/guide/) |
| Self-Hosting, Ops & Review Site (10 pages) | [`docs/hosting/`](docs/hosting/) | [`docs/en/hosting/`](docs/en/hosting/) |
| Client Architecture & Salt Design (4 pages) | [`docs/clients/`](docs/clients/) | [`docs/en/clients/`](docs/en/clients/) |
| Architecture, PQ E2EE, Deniability & Specs (11 pages) | [`docs/reference/`](docs/reference/) | [`docs/en/reference/`](docs/en/reference/) |
| Server/Client Builds & QA (3 pages) | [`docs/development/`](docs/development/) | [`docs/en/development/`](docs/en/development/) |
| Changelog & V5 Archives (8 pages) | [`docs/changelog/`](docs/changelog/) | [`docs/en/changelog/`](docs/en/changelog/) |
| VitePress Config & Sidebars | [`docs/.vitepress/config.ts`](docs/.vitepress/config.ts) · [`navigation.ts`](docs/.vitepress/navigation.ts) | Shared |
| Env Snippets & 102 V6 Error Codes | [`docs/.vitepress/snippets/`](docs/.vitepress/snippets/) · [`apple-errors.inc.md`](docs/.vitepress/data/apple-errors.inc.md) | Shared |
| Salt Theme & 24 Vue Components | [`docs/.vitepress/theme/`](docs/.vitepress/theme/) | Reactive via `lang` |
| Validation & Error Sync Scripts | [`scripts/check-links.mjs`](scripts/check-links.mjs) · [`scripts/sync-errors.mjs`](scripts/sync-errors.mjs) | — |

After bumping [upstream.json](upstream.json), refresh error codes and verify the build:

```sh
npm run sync:errors
npm run build
```

</details>

---

## ☁️ Cloudflare Pages Configuration

[wrangler.jsonc](wrangler.jsonc) configures Cloudflare Pages in the repository root:

| Setting | Value |
| :--- | :--- |
| **Production branch** | `main` |
| **Root directory** | `/` (repository root) |
| **Build command** | `npm run build` |
| **Build output directory** | `docs/.vitepress/dist` |
| **Node.js** | `22` (via `.nvmrc`) |

> [!IMPORTANT]
> Keep [wrangler.jsonc](wrangler.jsonc) scoped strictly to Cloudflare Pages fields—do **not** add Workers-only blocks such as `"observability"`.

---

## 📈 Repository Activity & License

<div align="center">

<a href="https://star-history.com/#YouZiFeiLe/Chirp-Doc-Page&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=YouZiFeiLe/Chirp-Doc-Page&type=Date&theme=dark" />
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=YouZiFeiLe/Chirp-Doc-Page&type=Date" />
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=YouZiFeiLe/Chirp-Doc-Page&type=Date" width="660" />
  </picture>
</a>

</div>

<p align="center">
  Text, Salt icons, and client screenshots derived from <a href="https://github.com/YouZiFeiLe/Chirp">Chirp</a> are licensed under <a href="LICENSE"><strong>GNU Affero General Public License v3.0 (AGPL-3.0-only)</strong></a>. Please read <a href="COMPLIANCE.md"><strong>COMPLIANCE.md</strong></a> before using or deploying this project.
</p>
