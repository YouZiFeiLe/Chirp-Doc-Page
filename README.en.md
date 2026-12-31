[![Chirp V6 documentation. A gull glides over a wave. Make your first call or host your own site.](docs/public/social-preview-en.png)](https://chirp.youzifeile.com/en/)

[简体中文](README.md) · English　|　[Read the docs](https://chirp.youzifeile.com/en/) · [Chirp source](https://github.com/YouZiFeiLe/Chirp)

# Chirp documentation

Curious about Chirp? [Take a look inside a room on Mac and iPhone](https://chirp.youzifeile.com/en/guide/gallery). If a friend has already sent you an invite, [make your first call](https://chirp.youzifeile.com/en/guide/first-call).

| I want to… | Start here |
| --- | --- |
| Host a site | [Set up Docker hosting](https://chirp.youzifeile.com/en/hosting/) · [Activate the first admin](https://chirp.youzifeile.com/en/hosting/verification#bootstrap) |
| Invite friends | [Get the link and QR code](https://chirp.youzifeile.com/en/hosting/verification#invite) · [Approve registrations](https://chirp.youzifeile.com/en/hosting/admin-console#approval) |
| Maintain a site | [Renew the site certificate](https://chirp.youzifeile.com/en/hosting/renewal) · [Upgrade and back up](https://chirp.youzifeile.com/en/hosting/maintenance) · [Troubleshoot](https://chirp.youzifeile.com/en/hosting/troubleshooting) |
| Understand the design | [Follow a voice frame, a message or a file](https://chirp.youzifeile.com/en/#inside) · [Design decisions](https://chirp.youzifeile.com/en/reference/decisions) |
| Ask my AI for help | [Copy the prompt](https://chirp.youzifeile.com/en/#ask-ai) · [Plain-text index](https://chirp.youzifeile.com/en/llms.txt) |

## Preview the documentation locally

This repository contains the Chinese and English guides, screenshots and interactive diagrams. To run a Chirp server, follow the hosting guide above.

Use [Node.js 22](.nvmrc) and npm at the repository root. Install the dependencies, start VitePress and open the address printed in your terminal.

```sh
npm ci
npm run dev
```

Before submitting changes, build the site. The build checks internal links, anchors, timestamps, search results and deployment examples. Once it passes, preview the static site.

```sh
npm run build
npm run preview
```

The [Cloudflare Pages configuration](wrangler.jsonc) uses the repository root. The build command is `npm run build` and the output directory is `docs/.vitepress/dist`.

## Edit a page

1. Update both the [Chinese](docs/) and [English](docs/en/) pages. Give matching sections the same ID, such as `{#invite}`, so readers keep their place when switching languages. Preserve `createdAt` and set `updatedAt` to the time of the edit, including the time zone.
2. Add new pages to the [bilingual navigation](docs/.vitepress/navigation.ts). The home page, search and [plain-text index](docs/.vitepress/knowledge.ts) share the same [shortcuts](docs/.vitepress/shortcuts.mjs).
3. Keep shared commands in [snippets](docs/.vitepress/snippets/). Both editions use the same [interactive components](docs/.vitepress/theme/components/). Check light and dark mode on wide and narrow screens.

## Check against the product

[upstream.json](upstream.json) records the source commit (`revision`), its version (`snapshot`) and the latest confirmed GitHub Release (`release`) separately. When preparing a new edition, update the source reference, review date, image digest and [changelog](docs/en/changelog/). Update `release` only after [publication on GitHub](https://github.com/YouZiFeiLe/Chirp/releases).

```sh
npm run check:source
npm run check:registry
```

- `check:source` reads the pinned commit on GitHub and checks client error messages, routes, size limits, deployment files and examples. To check a local copy offline, run `CHIRP_SOURCE_DIR=/path/to/Chirp npm run check:source`. Use the original files. Converting line endings changes checksums.
- `check:registry` contacts Docker Hub separately to compare the image tag, platform and digest. Investigate unexpected changes before updating the recorded digest.
- When client messages change, run `npm run sync:errors` and review the changes to the [catalog](docs/.vitepress/data/errors.json). Run `npm run check:source` again. A catalog mismatch stops the first check before it reaches the API and deployment files. Check request fields, steps and screenshots against the code and running apps, then rebuild.

The [OpenAI logo](https://openai.com/brand/) on the home page belongs to OpenAI.

[Recent commits](https://github.com/YouZiFeiLe/Chirp-Doc-Page/commits/main) · [Star history](https://star-history.com/#YouZiFeiLe/Chirp-Doc-Page&Date) · [AGPL-3.0-only](LICENSE) · [Compliance and legal notices](COMPLIANCE.md)
