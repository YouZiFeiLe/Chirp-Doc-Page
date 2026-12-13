---
description: Search all 83 Chirp V6 client and protocol error codes with bilingual copy, troubleshooting guidance, and explanations of four easily misread security codes.
---

<script setup>
import ErrorCodeFilter from '../../.vitepress/theme/components/ErrorCodeFilter.vue'
import upstream from '../../../upstream.json'
const clientErrorSwift = `https://github.com/${upstream.repository}/blob/${upstream.revision}/Client/apple/Shared/ClientError.swift`
const enErrors = `https://github.com/${upstream.repository}/blob/${upstream.revision}/Client/apple/Shared/Resources/en.lproj/Errors.strings`
</script>

# Client Error Codes

When a Chirp V6 client displays an error dialog, enter the English error code (such as `CLIENT_V6_VERIFICATION` or `REGISTRATION_PENDING`) or any English/Chinese keyword below to filter in real time.

This catalog is synced directly from the upstream V6 source snapshot via `npm run sync:errors` and covers all **83** client and protocol error codes.

## Four Easily Misread V6 Security Codes

- **`CLIENT_V6_VERIFICATION` ("Security verification failed. The operation has stopped.")**: Covers multiple underlying cryptographic, certificate, or protocol checks. Alone it does not pinpoint a specific algorithm or certificate — record the failing step, timestamp, and client build and inspect [`.chirplog`](/en/reference/chirplog).
- **`IDENTITY_BLACKLISTED` ("This account or device is permanently revoked...")**: In addition to explicit revocation or permanent bans, authorization refresh also raises this code if no valid matching record is found for the local device (for example, missing from the directory). Stop using the identity and verify status with your admin; genuine bans cannot be lifted with `.chirpkey`.
- **`CLIENT_AUTHORIZATION_STALE` ("Authorization is missing or expired. Verify again.")**: May indicate an expired 60s auth snapshot, a revision rollback, **or a same-version different-ciphertext conflict in the encrypted friend table**. Verify system clock, site history, and local records before touching local identities.
- **`CLIENT_GROUP_IDENTITY_INVALID` ("Secure group identity or client signature verification failed.")**: Also triggered when the local LiveKit identity diverges from the room-assigned media alias. Leave the room and inspect the connection — **do not infer from this phrasing that chat or voice carries long-term device signatures**.

::: tip Other Frequent Codes
- **`NETWORK_TIME_REQUIRED`**: Local system clock skew against NTP (`UDP 123`) exceeds 2 seconds — enable automatic time sync and retry.
- **`CLIENT_SERVER_CONFIGURATION_CHANGED`**: Site root fingerprint changed or online certificate generation went backwards. Stop immediately and verify out-of-band with your admin while preserving local trust records.
- **`CLIENT_ACTIVATION_REQUIRED`**: An unactivated first-registration identity is still staged on this device — exit recovery/pairing and choose **Unlock and Sign In** to check and finish activation.
- **`DENIED`**: Also covers wrong room passwords or invalidated room entries — alone it does not prove an account ban.
:::

## Full V6 Error Catalog (83 Codes)

<ErrorCodeFilter>

<!--@include: ../../.vitepress/data/apple-errors.inc.md-->

</ErrorCodeFilter>

::: info Protocol Error Parsing & Privacy Rules
- Inner V6 HTTP/2 routes return **deterministic CBOR text error codes** (`428` admin intents and `ROUND_REPLACED` return CBOR maps); outer `/v6/transfers/*/chunks/*` chunk routes may return JSON or proxy gateway responses.
- Clients decode only allowlisted codes — never displaying unvalidated raw server error strings or placing connection codes, passwords, tickets, or keys into errors or logs. Unrecognized server codes map to `CLIENT_UNKNOWN_SERVER_ERROR`.
- Inspect upstream definitions in <a :href="clientErrorSwift"><code>ClientError.swift</code></a> and <a :href="enErrors"><code>en.lproj/Errors.strings</code></a>, or jump to [Troubleshooting](/en/hosting/troubleshooting).
:::
