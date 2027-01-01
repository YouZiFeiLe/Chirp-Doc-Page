---
createdAt: '2026-11-27T17:38:01+08:00'
updatedAt: '2027-01-01T15:00:00+08:00'
description: "Follow Chirp’s release history from the first V6 beta onward, with upgrade steps, compatibility notes, and archived previews."
---

<script setup>
import SourceEdition from '../../.vitepress/theme/components/SourceEdition.vue'
</script>

# Changelog

## 2027.1.1.B1-beta {#current}

<SourceEdition />

[What changed in the first beta](/en/changelog/2027-01-01-b1-beta) · [Upgrade your site](/en/hosting/maintenance) · [Check available installers by platform](https://getchirp.youzifeile.com/)

With Chirp entering beta, we’re working to minimize breaking changes that force everyone to upgrade clients together, migrate databases, or rework server configs—though it’s still worth scanning each release’s upgrade notes before rolling it out.

Day-to-day flows are smoother too: registering on Mac, iPhone, or iPad now lets you pick a single private folder for both the recovery file and plain-text password file (store them separately afterward), and clicking **Continue** on the Windows sign-in screen hands the active session back to your PC while cleanly signing out the other device.

**Keep an eye on your mic during calls.** Locking a phone or closing Chirp to the Windows system tray keeps an active microphone live—mute first before speaking privately nearby.

## Earlier V6 source previews {#earlier}

Neither of these GitHub releases shipped prebuilt client installers.

- <span class="release-date">2026-12-24</span> · [Verify devices inside a room](/en/changelog/2026-12-24-v6-room-security) (`2026.12.24.B1-alpha`) <span class="release-tag archived">Archived</span> — Voice calls continue seamlessly across scheduled key rotations whenever room membership stays unchanged.
- <span class="release-date">2026-12-13</span> · [V6 source snapshot](/en/changelog/2026-12-13-v6) (`438c015`) <span class="release-tag archived">Archived</span> — A ground-up redesign of site trust, device identity, and end-to-end encryption for voice and chat.

## Older releases in the archive {#archive}

These entries preserve how Chirp worked at the time. For a fresh deployment, always follow the [current hosting guide](/en/hosting/).

- <span class="release-date">2026-12-06</span> · [Maintenance, queues and call diagnostics](/en/changelog/2026-12-06-b1-alpha) (`2026.12.6.B1-alpha`) <span class="release-tag archived">Archived</span>
- <span class="release-date">2026-12-02</span> · [Joining and microphone state](/en/changelog/2026-12-02-n5-alpha) (`2026.12.2.N5-alpha`) <span class="release-tag archived">Archived</span>
- <span class="release-date">2026-11-29</span> · [Transferring files during calls](/en/changelog/2026-11-29-2) (`2026.11.29-2`) <span class="release-tag archived">Archived</span>
- <span class="release-date">2026-11-27</span> · [Signing in and unlocking after a restart](/en/changelog/2026-11-27-1) (`2026.11.27-1`) <span class="release-tag archived">Archived</span>
- <span class="release-date">2026-11-24</span> · [Four apps, one voice room](/en/changelog/2026-11-24-1) (`2026.11.24-1`) <span class="release-tag archived">Archived</span>
