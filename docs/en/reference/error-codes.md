---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Search all 102 Chirp V6 client and protocol error codes with bilingual copy, troubleshooting guidance, and explanations of easily misread security & protocol codes.
---

<script setup>
import ErrorCodeFilter from '../../.vitepress/theme/components/ErrorCodeFilter.vue'
import upstream from '../../../upstream.json'
const clientErrorSwift = `https://github.com/${upstream.repository}/blob/${upstream.revision}/Client/apple/Shared/ClientError.swift`
const enErrors = `https://github.com/${upstream.repository}/blob/${upstream.revision}/Client/apple/Shared/Resources/en.lproj/Errors.strings`
</script>

# Client Error Codes

When a Chirp V6 client displays an error dialog, enter the English error code (such as `PROFILE_MISMATCH`, `CLIENT_V6_VERIFICATION`, or `LAST_ADMIN`) or any English/Chinese keyword below to filter in real time.

This catalog is synced directly from the upstream V6 source snapshot via `npm run sync:errors` and covers all **102** client and protocol error codes (`CLIENT_ACCOUNT_DELETION_UNAVAILABLE` was removed once all four platforms shipped self-service account deletion, and `CLIENT_AUDIO_TAKEN_OVER` was updated to cover cellular/system calls and microphone preemption).

## Key Security & Protocol Codes That Are Easily Misread

- **`PROFILE_MISMATCH` / `PROFILE_REQUIRED`**: The mandatory first inner-tunnel request `POST /session/profile` failed to match `chirp-room-security-v1`. This almost always indicates a version mismatch between client and server (for example, an older client connecting to a `schema 102` site). Upgrade both sides to matching releases—no fallback exists.
- **`CLIENT_V6_VERIFICATION` ("Security verification failed. The operation has stopped.")**: Covers multiple underlying cryptographic, certificate, or protocol checks. Alone it does not pinpoint a specific algorithm or certificate—record the failing step, timestamp, and build, then inspect [`.chirplog`](/en/reference/chirplog).
- **`IDENTITY_BLACKLISTED` ("This account or device is permanently revoked...")**: In addition to explicit revocation or permanent bans, authorization refresh also raises this code if no valid matching record is found for the local device. Stop using the identity and verify status with your admin; genuine bans cannot be lifted with `.chirpkey`.
- **`CLIENT_AUTHORIZATION_STALE` ("Authorization is missing or expired. Verify again.")**: May indicate an expired 60s auth snapshot, a revision rollback, **or a same-version different-ciphertext conflict in the encrypted Trust Store**. Verify system clock, site history, and local records before clearing local identities.
- **`CLIENT_GROUP_IDENTITY_INVALID` ("Secure group identity or client signature verification failed.")**: Also triggered when the local LiveKit identity diverges from the room-assigned media alias. Leave the room and inspect the connection—**do not infer that chat or voice carries long-term device signatures**.

::: tip Other High-Frequency & New Codes
- **`DIRECTORY_LIMIT` / `DIRECTORY_INVALID`**: The site’s authorization directory exceeded stream bounds (`> 2,048` accounts / `8,192` devices / `8 MiB`) or was truncated/malformed during `/status/targets`.
- **`TRUST_STORE_FULL` / `TRUST_CHANGED` / `TRUST_SYNC_INVALID`**: The encrypted Trust Store reached its `262,080 B` plaintext cap (clean up old entries via “Manage Unverified Devices”), a peer’s pinned identity conflicted, or synced Trust Store verification failed.
- **`LAST_ADMIN` / `CLIENT_ACCOUNT_DELETION_UNCERTAIN`**: The site’s last usable administrator cannot self-delete; the latter means the network dropped before the deletion outcome arrived—try signing in again to confirm whether deletion committed.
- **`NETWORK_TIME_REQUIRED`**: Local system clock skew against NTP (`UDP 123`) exceeds 2 seconds—enable automatic time sync and retry.
- **`CLIENT_SERVER_CONFIGURATION_CHANGED`**: Site root fingerprint changed or online certificate generation went backwards. Stop immediately and verify out-of-band with your admin.
:::

## Full V6 Error Catalog (102 Codes)

<ErrorCodeFilter>

<!--@include: ../../.vitepress/data/apple-errors.inc.md-->

</ErrorCodeFilter>

::: info Protocol Error Parsing & Privacy Rules
- Inner V6 HTTP/2 routes return **deterministic CBOR text error codes** (`428` admin intents and `ROUND_REPLACED` return CBOR maps); outer `/v6/transfers/*/chunks/*` chunk routes may return JSON or proxy gateway responses.
- Clients decode only allowlisted codes—never displaying unvalidated raw server error strings or placing connection codes, passwords, tickets, or keys into errors or logs. Unrecognized server codes map to `CLIENT_UNKNOWN_SERVER_ERROR`.
- Inspect upstream definitions in <a :href="clientErrorSwift"><code>ClientError.swift</code></a> and <a :href="enErrors"><code>en.lproj/Errors.strings</code></a>, or jump to [Troubleshooting](/en/hosting/troubleshooting).
:::
