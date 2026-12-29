---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Pair a new device from an existing one (chirp://pair), recover with .chirpkey v2 & your 20-char password, revoke lost hardware, self-delete your server account across all four platforms, and manage local trust & storage.
---

# Device Pairing, Recovery & Account Deletion

**Whenever an old device can still sign in, pair your new device from it first**—no `.chirpkey` lookup and no admin approval required. Use `.chirpkey` recovery only when every existing device is lost or wiped.

::: danger Sole Admins: Pair a Backup Device Early
Each site allows only **one** CLI admin bootstrap, and the CLI cannot approve recovery requests. If you are the only admin, pair a second device immediately and verify it can open Space Management—otherwise losing your only device locks out recovery approvals permanently.
:::

<DeviceTrustTreeDiagram />

## Choosing the Right Path

| Your Situation | Recommended Flow | Admin Approval? | Next Room Calls |
| --- | --- | --- | --- |
| Registered, never reached lobby | Tap **Check Status** on the **original device**, then **Activate & Sign In** on the confirmation page | Already approved once | Auto-join directly; verify in-room anytime |
| Adding a phone/computer while old device works | New device: **Authorize From Existing Device / Pair This PC**; old device: **Authorize New Device** | **No** | Syncs Trust Store; peers auto-admit & can re-verify in-room |
| All old devices lost, have `.chirpkey` + 20-char password | Connect to **original site** → **Recover Account** | **Yes** | Syncs Trust Store; peers can re-verify in-room |
| Lost all devices AND missing `.chirpkey` or password | Ask admin to ban old account, then register a new account | Yes | Rejoin & re-verify |

## 1. Own-Device Pairing (`chirp://pair`)

Your signed-in old device uses its ML-DSA-87 signing key to issue a child certificate (depth ≤ 8) and encrypts the **32-byte Trust Store `sync_key`** to the new device. **Your account root seed is never transferred during pairing**, so keep `.chirpkey` and your 20-char recovery password safely stored.

::: warning Never Scan a Friend’s Pairing Code
Only two QR formats exist now: `chirp://connect` (site) and `chirp://pair` (your own hardware). **Authorize New Device** grants full login rights to **your own account**—scan only devices you physically own. Friend verification happens exclusively inside rooms with no QR code.
:::

1. **New Device**: Connect to the same site, pick **Authorize From Existing Device** (**Pair This PC** on Windows), and display `chirp://pair` (or export a temporary PNG valid for 5 minutes and send only to yourself).
2. **Signed-In Old Device**: Open **Me / Account & Settings / My Account → Authorize New Device**, scan or import the PNG, and verify the candidate digest.
3. **Compare 3×4 Digits**: Verify all three `0000`–`8191` groups (with leading zeros), confirm on both devices, and unlock via OS authentication. The old device submits `/pair`.
4. **Collect & Sign In (5-Min Window)**: The new device fetches its bundle via `/pair/pickup` and signs in, automatically ending the old device’s active login and call (the old device remains registered).

If interrupted, tap **Check Pairing and Sign In** (or **Collect Certificate** on Windows) on the new device first. If it did not save a complete identity, inspect **Personal Devices** on the old device, permanently revoke the incomplete entry by full fingerprint, and retry.

## 2. Account Recovery With `.chirpkey`

1. Connect the new device to the **original site** (a rebuilt `schema 102` instance has a new `sid` and cannot unlock an old backup).
2. Choose **Recover Account**, enter your 20-char recovery password, and select `.chirpkey` (≤ 4,096 bytes).
3. Submit the `/recover` application (`.chirpkey`, password, and `sync_key` never leave your device) and verify the Request ID and full fingerprint out-of-band with an admin.
4. After approval, tap **Check Status** on the new device—when network time is valid, the login confirmation page opens directly (showing the previous device’s fingerprint if replacing an existing local identity); confirm to sign in.

::: warning Two Checks Immediately After Recovery
1. **Revoke lost hardware**: Recovery does not revoke old devices or lift bans. Open **Personal Devices** and permanently revoke any lost hardware.
2. **Audit synced Trust Store**: Recovery restores `sync_key` without local anti-rollback history; review synced verified devices and account notes carefully.
:::

## 3. Revoking Lost Devices & Managing Trust Store

- **Self-Revoke (`/revoke`)**: From another valid device, open **Personal Devices**, verify the 96-char full fingerprint of the lost device (you cannot revoke the active device), and tap **Permanently Revoke**. **Revoking a parent device never cascades to child devices it already issued**—check children individually.
- **Manage Unverified Devices**: Trust Store v1 holds up to `262,080 B` plaintext (~1,506 single-device accounts). If `TRUST_STORE_FULL` appears, prune old `seen` entries in **Manage Unverified Devices** (**Free up space** on Android).
- **Local Remove Trust vs. Read-Only Blacklist**: Removing trust acts locally only (hides private note and drops room security to Restricted without ending the call); permanently banned accounts and revoked devices appear in the read-only **Blacklist**.

## 4. Self-Service Account Deletion (All Four Platforms)

To permanently leave a site and erase your account data, **macOS, iOS / iPadOS, Windows, and Android clients all support in-app account deletion**:

| Platform | Where to Find It |
| --- | --- |
| **macOS** | **Account & Settings** (scroll to bottom) → **Delete Account** |
| **iPhone / iPad** | **Me** tab (scroll to bottom) → **Delete Account** |
| **Windows** | **My account** or **System settings** (bottom) → **Delete account** |
| **Android** | **My account** tab → **Delete account** |

<figure class="product-figure">
  <a href="/images/mac-delete-account.png" aria-label="Open full macOS delete account screenshot"><img src="/images/mac-delete-account.png" loading="lazy" alt="Chirp V6 macOS Delete Account dialog showing server origin, account ID, retired-digest explanation, backup cleanup reminder, and irreversible confirmation checkbox" /></a>
  <figcaption>macOS Delete Account confirmation: verify the site and account ID, acknowledge irreversibility, and authenticate locally.</figcaption>
</figure>

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-delete-account.png"><img src="/images/ios-delete-account.png" loading="lazy" alt="iPhone Delete Account screen showing account ID, erasure scope, manual .chirpkey cleanup notice, and irreversible toggle" /></a>
    <figcaption>iPhone Me → Delete Account: shares the exact same verification and receipt guarantees as macOS, Windows, and Android</figcaption>
  </figure>
</div>

### Deletion Flow & Guarantees

1. **Before Deleting**: Finish any active device pairing and save any room files you want to keep—deletion ends the active call and clears session chat and attachment caches.
2. **Verify & Authenticate Locally**: Confirm the server origin, nickname, and full account ID, toggle the irreversible acknowledgement, tap **Permanently Delete Account**, and pass OS authentication (Face ID / Touch ID / Windows credentials / Android biometrics or lock screen). The client executes a 60s TLS-bound ML-KEM-1024 challenge via `/account/delete/challenge` before submitting `/account/delete`.
3. **Last-Admin Protection**: The site’s final usable administrator cannot self-delete (`409 LAST_ADMIN`) until another valid admin device exists.
4. **Scope, Receipt & Cleanup**:
   - In one transaction, the server permanently wipes your profile, avatar, all devices, applications, encrypted Trust Store, uploaded attachments, and recipient rows while **immediately freeing your nickname**. Only unlinked 48B SHA-384 digests remain in `retired_identifiers` to block identifier/key reuse.
   - **Exact CBOR `null` Receipt**: The gateway returns exact **CBOR `null`** (distinct from `{}` empty maps) on `/account/delete` success. Clients clear only that server’s local identity upon receiving a complete receipt. If the network drops (`CLIENT_ACCOUNT_DELETION_UNCERTAIN`), the client **preserves the local identity and disables automatic sign-in**—keep your backups and verify status with your admin before retrying.
   - **Manual Offline Cleanup**: Deletion does not touch other devices, exported files, or recipients’ copies. Manually delete `.chirpkey`, plaintext password `.txt`, and cloud-sync copies afterward.
   - **Impact on Friends**: When friends refresh their list, your deleted devices lose active authorization, while any encrypted verification records and private notes they saved stay in their own encrypted store.

## 5. Auto-Login, Sign Out & Clearing Local Data

- **Single Active Login & Cold Auto-Login**: One active session per account; signing in on another device supersedes the prior login. Clients support single-unlock cold auto-login and `only_if_idle` resumption (iOS also supports an 8s `continuity` silent resume), never kicking another active device or auto-rejoining rooms.
- **Sign Out**: Ends the current session/call and disables next auto-login while preserving your device identity, site pin, and anti-rollback stores in OS secure storage.
- **Clear All Local Account Data**: Removes V6 connection links, keys, staging identities, site/auth/sync histories, and attachment caches across all sites on that device, while **keeping `.chirplog`, language preferences, exported files, and server registrations**. Never run before first activation completes.
