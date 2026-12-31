---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:39+08:00'
description: "Look up Chirp error messages in English or Chinese and check what to do about changed site identity, incompatible versions or an uncertain admin action."
---

<script setup>
import ErrorCodeFilter from '../../.vitepress/theme/components/ErrorCodeFilter.vue'
</script>

# Look up an error

Select your platform or search all three. Try a few words from the message, such as “microphone” or “backup”, or a code like `LAST_ADMIN`. You can also search in Chinese. Filtering happens on this page. Keep invitations, passwords and full logs out of the search field.

<ErrorCodeFilter />

“Windows fallback” means the Windows app consults the shared catalog for that key. Some entries refer to Apple-only features. A match here doesn’t mean every platform will show the message.

## When should I stop before retrying? {#stop}

- **The site’s identity changed.** Keep the saved site. Ask the operator to compare the site ID, root fingerprint and online generation with independent records. If a database check is needed, [stop the service](/en/hosting/maintenance#stop) before the [read-only check](/en/hosting/maintenance#readonly-db-check). Clearing the record removes your point of comparison.
- **The digits don’t match.** Stop verification. Contact the other person over a separate trusted channel. The broader `CLIENT_V6_VERIFICATION` means a security check failed. Note whether you were signing in, joining or sending when you [report the problem](/en/guide/help#report).
- **An admin action has an uncertain result.** [Refresh the list](/en/hosting/admin-console#confirm) before trying again. If a room was already created, repeating the request could create another one.
- **`CLIENT_PICKUP_EXPIRED`.** This can also mean the pickup data is no longer available. The site may already have registered the new device. Note the new device ID and [check the saved identity and site registration](/en/guide/devices#interrupted) before discarding anything. Keep the reminder and pending pickup while the outcome is unclear.
- **`LAST_ADMIN`.** Android may suggest assigning another administrator. The current apps have no option to promote an ordinary member. A second device still belongs to the same account and won’t satisfy the [deletion requirement](/en/guide/devices#delete-account).

## Why do versions matter after connecting? {#profile}

After connecting, the app declares `chirp-room-security-v1` with `POST /session/profile`. The server returns `PROFILE_REQUIRED` if another request arrives before that declaration takes effect. It can return `PROFILE_MISMATCH` if the declaration has unexpected contents or formatting.

Check the site in the invitation and reconnect once. If it keeps happening, tell the admin your app version and the step that failed. Ask them to check [which server version is running](/en/hosting/operations#commands). Developers can check the [order of these requests](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go).

## Where do the messages come from? {#sources}

Each distinct code counts once across the following bilingual resources. A live message can also include details such as a room name. Leave those out if you don’t find a match.

- The [Apple enumeration](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/ClientError.swift) and [message catalog](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Resources/en.lproj/Errors.strings) contain 102 codes.
- The [Android `client_error_messages` array](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/res/values/strings.xml) contains 158 codes.
- [Windows-specific messages](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/WindowsErrors.cs) cover 70 keys. The [shared lookup](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/SharedCopy.cs) then tries the original code and the same code with a `CLIENT_` prefix.

This list omits system permission dialogs and some status messages and server responses. For other problems, see [troubleshooting](/en/guide/help), [server checks](/en/hosting/troubleshooting) or the [API reference](/en/reference/api).
