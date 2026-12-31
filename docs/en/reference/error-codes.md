---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Search Chirp error messages and codes in English or Chinese by platform, and learn when to pause on changed site identity, version mismatches, uncertain admin actions, or last-admin blocks."
---

<script setup>
import ErrorCodeFilter from '../../.vitepress/theme/components/ErrorCodeFilter.vue'
</script>

# Look up an error

Even a handful of words from an alert dialog is enough to find what you need. Filter by platform—or search all three at once—using a phrase like “microphone” or “backup”, or an exact code such as `LAST_ADMIN`. Chinese queries work here too. Filtering runs entirely locally in your browser, though as a good habit you should still keep invitations, passwords, and full logs out of the search box.

<ErrorCodeFilter />

“Windows fallback” means the Windows app has no dedicated copy for that key and falls back to the shared catalog instead. A few entries apply exclusively to Apple features, so seeing a message in this table does not mean every platform will display it.

## When should I stop before retrying? {#stop}

Most transient network hiccups are safe to retry, but the situations below touch security boundaries or state that shouldn’t be duplicated. Pausing to verify what happened first is always safer than clicking again:

- **The site’s identity changed.** Keep the existing saved site intact and ask the operator to compare the site ID, root fingerprint, and online generation against independent records. If the database itself needs inspection, [stop the service](/en/hosting/maintenance#stop) before running the [read-only check](/en/hosting/maintenance#readonly-db-check). Wiping the local site record destroys your point of comparison.
- **The verification digits don’t match.** Stop the verification immediately and reach out to the other person over a separate trusted channel. The broader `CLIENT_V6_VERIFICATION` code simply indicates that a security check failed; note whether it occurred while signing in, joining a room, or sending when you [report the problem](/en/guide/help#report).
- **An admin action has an uncertain outcome.** [Refresh the target list](/en/hosting/admin-console#confirm) before submitting again. If a room creation actually succeeded before the connection dropped, retrying blindly can create a duplicate room.
- **`CLIENT_PICKUP_EXPIRED`.** Beyond a simple timeout, this message can also appear when the pickup material is no longer present—even if the server has already registered the new device. Record the new device ID and follow the [interrupted pairing checks](/en/guide/devices#interrupted) to reconcile local identity with site registration, keeping the reminder and pending pickup intact until the outcome is clear.
- **`LAST_ADMIN`.** Android’s prompt may suggest designating another administrator first, but the current apps do not include a flow to promote an ordinary member. Pairing a second device still belongs to the same administrator account and does not satisfy the [account deletion requirement](/en/guide/devices#delete-account).

## Why do versions matter after connecting? {#profile}

Right after opening a tunnel, the client sends `POST /session/profile` to declare that both sides will speak `chirp-room-security-v1`. If another request arrives before that declaration completes, the server responds with `PROFILE_REQUIRED`; if the declaration’s contents or encoding fail validation, it can respond with `PROFILE_MISMATCH`.

Double-check that your invitation points to the intended site and reconnect once. If the error persists, send your administrator your app version along with the exact step that failed so they can verify [which server version is running](/en/hosting/operations#commands). Developers investigating protocol sequencing can start at the [declaration and ordering checks](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go).

## Where do the messages come from? {#sources}

This index merges the bilingual catalogs across all three platforms, counting each unique error code once. Because live alerts may interpolate context such as a room name, try removing those dynamic details if a verbatim search comes up empty.

- The [Apple enumeration](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift) and [message catalog](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Resources/en.lproj/Errors.strings) contain 102 codes.
- The [Android `client_error_messages` array](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/res/values/strings.xml) contains 158 codes.
- [Windows-specific messages](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/WindowsErrors.cs) define 70 keys; on a miss, the [shared lookup](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/SharedCopy.cs) tries the raw code first and then retries with a `CLIENT_` prefix.

This catalog does not cover native OS permission prompts, every transient status string, or every raw server reply. For anything not listed here, continue with [troubleshooting](/en/guide/help), [server checks](/en/hosting/troubleshooting), or the [API reference](/en/reference/api).
