[![Chirp V6 documentation. A gull glides over a wave. Make your first call or host your own site.](docs/public/social-preview-en.png)](https://chirp.youzifeile.com/en/)

[简体中文](README.md) · English　|　[Read the docs](https://chirp.youzifeile.com/en/) · [Chirp source](https://github.com/YouZiFeiLe/Chirp)

# Chirp documentation

Want to see what Chirp looks like first? Browse the [Mac and iPhone app gallery](https://chirp.youzifeile.com/en/guide/gallery). If a friend already sent you an invite link, follow [your first call](https://chirp.youzifeile.com/en/guide/first-call) to get talking in minutes.

| I want to… | Start here |
| --- | --- |
| Host my own site | [Quick setup with Docker](https://chirp.youzifeile.com/en/hosting/) · [Bootstrap the first admin](https://chirp.youzifeile.com/en/hosting/verification#bootstrap) |
| Invite friends | [Get the invite link and QR code](https://chirp.youzifeile.com/en/hosting/verification#invite) · [Approve registrations](https://chirp.youzifeile.com/en/hosting/admin-console#approval) |
| Maintain an existing site | [Renew the site certificate](https://chirp.youzifeile.com/en/hosting/renewal) · [Upgrades, backups, and migration](https://chirp.youzifeile.com/en/hosting/maintenance) · [Troubleshooting](https://chirp.youzifeile.com/en/hosting/troubleshooting) |
| Understand the cryptography & design | [Architecture at a glance](https://chirp.youzifeile.com/en/#inside) · [Design decisions](https://chirp.youzifeile.com/en/reference/decisions) |
| Ask my AI assistant | [Copy the homepage AI prompt](https://chirp.youzifeile.com/en/#ask-ai) · [Plain-text index (llms.txt)](https://chirp.youzifeile.com/en/llms.txt) |
| Read legal & compliance terms | [Compliance & Legal Notice](https://chirp.youzifeile.com/en/compliance) · [Privacy and distribution](https://chirp.youzifeile.com/en/privacy) |

## Preview the documentation locally

This repository houses the bilingual guides, screenshots, and interactive diagrams for Chirp. To run a Chirp server itself, follow the hosting guide above.

We recommend [Node.js 26 LTS](.nvmrc) and npm 12 for local development. Run these commands from the repository root to install dependencies and start the VitePress dev server.

```sh
npm ci
npm run dev
```

Always run a full build before committing. It verifies every internal link, bilingual heading anchor, timestamp, local search index query, and pinned deployment snippet:

```sh
npm run build
npm run preview
```

The [npm overrides](package.json) keep VitePress 1.6.4 on Vite 7 and `@vitejs/plugin-vue` 6. With Vite 8, the build omits the `.lean.js` files that pages need.

The [Cloudflare Pages config](wrangler.jsonc) runs `npm run build` from the repository root and publishes `docs/.vitepress/dist`.

## Editing pages

1. Keep the [Chinese](docs/) and [English](docs/en/) editions in sync. Give corresponding headings identical explicit anchors (such as `{#invite}`) so switching languages keeps the reader on the same section. Preserve `createdAt` and update `updatedAt` with a timezone-aware timestamp.
2. Register new pages in [bilingual navigation](docs/.vitepress/navigation.ts). The homepage, search suggestions, and [plain-text index](docs/.vitepress/knowledge.ts) share [common task shortcuts](docs/.vitepress/shortcuts.mjs).
3. Put language-agnostic commands in [snippets](docs/.vitepress/snippets/) and shared interactive diagrams in [components](docs/.vitepress/theme/components/). Check both light and dark modes across desktop and mobile viewports.

## Checking against upstream source & images

[upstream.json](upstream.json) tracks the reviewed source commit (`revision`), its version snapshot (`snapshot`), and the latest published GitHub Release (`release`) independently. When updating docs for a new build, refresh the source reference, review date, image digest, and [changelog](docs/en/changelog/), and bump `release` only after the [GitHub Release](https://github.com/YouZiFeiLe/Chirp/releases) is live.

```sh
npm run check:source
npm run check:registry
```

- `check:source` reads the pinned commit on GitHub and verifies client error messages, tunnel routes, payload limits, and deployment snippets. To run offline against a local checkout, pass `CHIRP_SOURCE_DIR=/path/to/Chirp npm run check:source` (preserve original line endings so checksums match).
- `check:registry` queries Docker Hub directly to verify the image tag, platform, and digest—investigate any unexpected mismatch before updating pins.
- When client error copy changes, run `npm run sync:errors`, review the diff in [errors.json](docs/.vitepress/data/errors.json), and rerun `npm run check:source` so API and deployment checks are not skipped after an error-catalog stop. Verify UI paths, request fields, and screenshots against the actual apps, then rebuild.

The [OpenAI](https://openai.com/brand/) and Google Gemini marks shown on the homepage belong to OpenAI and Google, respectively.

[Recent commits](https://github.com/YouZiFeiLe/Chirp-Doc-Page/commits/main) · [Star history](https://star-history.com/#YouZiFeiLe/Chirp-Doc-Page&Date) · [AGPL-3.0-only](LICENSE) · [Compliance & Legal Notice](COMPLIANCE.md)
