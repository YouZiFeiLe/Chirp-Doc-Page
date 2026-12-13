---
description: Pair a new device from an existing signed-in device (chirp://pair), recover an account with .chirpkey v2, permanently self-revoke lost hardware, and manage local data.
---

# Devices, Pairing & Identity Recovery

**Whenever an old device can still sign in, pair your new device directly from it**—you won’t need your `.chirpkey` file or administrator approval. Use `.chirpkey` account recovery only when no signed-in device remains available.

::: danger Sole administrators: pair a backup device immediately
First-administrator CLI bootstrapping succeeds **only once per site**, and the CLI cannot approve recovery requests. If you are the only admin, pair a second device early and test signing in to confirm you can open **Space Management**. Otherwise, losing your only device leaves nobody able to approve your recovery request—even if you hold both `.chirpkey` and `server-root.chirproot`.
:::

<DeviceTrustTreeDiagram />

## Choosing the Right Path

| Your Situation | Recommended Path | Admin Approval Needed? | Friends Must Re-Verify New Device? |
| --- | --- | --- | --- |
| Registered, not yet activated | Return to the **original device** and select **Unlock and Sign In** | Already handled | Yes (first call) |
| Have a working signed-in device | New device: **Authorize with Existing Device**; old device: **Authorize a New Device** | **No** | **Yes** (trust binds to each device cert) |
| Lost all devices, have `.chirpkey` & password | Connect to the **same site** and select **Recover Account** | **Yes** | **Yes** |
| Lost all devices AND missing file or password | Ask your admin to ban the old account, then register anew | Yes | Yes |

## 1. Pairing from an Existing Device (`chirp://pair`)

During pairing, your signed-in device uses its ML-DSA-87 signing key to issue a child device certificate and encrypts your **32-byte Friend Sync Key** with a session key derived from the pairing exchange. **Your account root seed is never transferred during pairing**, so keep your original `.chirpkey` backup safe.

::: warning Never scan a friend’s pairing code
**Authorize a New Device** grants full access to **your own account**. To verify another person, always use **Friends → Scan to Verify** (`chirp://verify`), never **Authorize a New Device** (`chirp://pair`).
:::

### Pairing Steps

1. **New Device**: Connect to the same site, select **Authorize with an Existing Device** (under **Other Sign-In Options** if local accounts exist), and wait for the pairing QR code.
   - If using a camera is inconvenient, select **Save Pairing Code as PNG** and send it privately to your own old device only (the code expires once the 5-minute exchange ends).
2. **Signed-In Old Device**: Open **Me → Authorize a New Device** (or **Account & Settings → Authorize a New Device** on Mac) and scan the QR or choose **Import from Image**.
3. **Compare All Three 4-Digit Groups**:
   - Both devices display three groups in `0000`–`8191` (including leading zeros). Verify every digit, then tap **Confirm** on both devices and unlock locally.
   - The old device re-checks its authorization, signs the child cert, calls `/pair` to register the device, and sends the 32-byte pickup claim over the relay.
4. **Pick Up and Sign In**:
   - Within the **5-minute pickup window**, the new device retrieves the certificate chain and encrypted sync key via `/pair/pickup`, verifies them, and stages the identity.
   - Select **Check This Pairing and Sign In** on the new device. Signing in automatically signs out the old device and ends any call there (the old device remains registered for future sign-ins).

### Troubleshooting Interrupted Pairing

Pairing uses two independent **5-minute timers**: the SAS relay timer (bound to the active connection) and the pickup timer (starting when `/pair` commits). **Once registration commits on the server, the device record remains even if pickup times out.**

| Symptom | What to Do |
| --- | --- |
| New device still shows a pairing reminder | Select **Check This Pairing and Sign In** first—if the staged identity saved completely, sign-in proceeds without re-pairing. |
| New device confirms it never saved the identity | On the old device, refresh **My Devices**, match the new device ID and full fingerprint, permanently revoke the incomplete entry, and pair again. |
| Old device shows “Registration result pending verification” | Refresh **My Devices** later and check the full fingerprint. **Remove Local Reminder Only** hides the banner without revoking the device on the server. |
| Cannot authorize after many consecutive device hops | Certificate chains are capped at **8 levels** deep. Authorize from a valid device with a shorter chain, or recover with `.chirpkey`. |

## 2. Recovering with `.chirpkey` v2

1. Connect your new device to the **exact same site** (a rebuilt server on the same domain has a different `sid` and cannot use old backups).
2. Choose **Recover Account**, enter your recovery password, and select your `.chirpkey` file (non-empty regular file ≤ 4096 bytes).
3. After local verification, the new device uses the account root seed locally to sign a fresh device cert and submits `/recover` containing only the Request ID, account ID, account root public key, and new cert—**your `.chirpkey` file, password, and friend sync key are never sent to the server or admin**.
4. Privately verify the **Request ID** and **Full Fingerprint** with your administrator (closing new registrations does not block recovery for active, unbanned accounts).
5. Once approved, select **Unlock and Sign In** on the new device.

::: important Two Critical Checks Right After Recovery
1. **Revoke Lost Devices**: Recovery does **not** automatically revoke old devices or remove existing bans. Open **My Devices**, refresh, check IDs and full fingerprints, and **Permanently Revoke** any lost device.
2. **Audit Synced Friends & Ask Peers to Re-Verify**: A backup restores the sync key but not local anti-rollback history (auth revision or sync ciphertext digest). Review all synced devices and notes before joining rooms, and ask friends to verify your new device.
:::

## 3. Self-Revoking a Lost Device

If you lose one device while holding another signed-in device on the same account:

1. Open **My Devices** and tap **Refresh**.
2. Expand the lost device, carefully check its device ID and 96-hex full fingerprint (you cannot self-revoke the device you are currently signed in on).
3. Select **Permanently Revoke Device → Confirm Revocation** and pass OS authentication. Your device signs a permanent ML-DSA-87 revocation statement and submits it to `/revoke`.

::: warning Revoking a parent device does NOT revoke its child devices
If the lost device previously paired other devices, revoking it does not retroactively disable those child devices. Inspect your entire **My Devices** list and revoke any untrusted device individually. If both `.chirpkey` and its password were compromised, coordinate with your admin to ban the entire account and start fresh.
:::

## 4. Reconnection, Sign-Out & Clearing Local Data

- **Single Active Login**: Only one device per account can be signed in at a time; signing in manually replaces the previous login and ends any active call there.
- **iOS Foreground Recovery vs. macOS Manual Re-Login**:
  - While the iOS process remains alive, returning to the foreground attempts silent recovery with the in-memory `continuity` token (within 8 seconds) or biometric `only_if_idle` sign-in—never silently kicking another active device, and never auto-rejoining rooms or unmuting.
  - On macOS, tunnel drops or expired authorizations cleanly end the session and return to manual sign-in.
- **Sign Out vs. Clear All Local Accounts**:
  - **Sign Out** ends the active session and call while keeping local keys, pinned site trust, and histories in your OS key vault.
  - **Settings → Clear All Local Account Data** (on the connect screen) removes all V6 connection links, Keychain identities, staged keys, site generation floors, auth histories, sync digests, and attachment cache—while **preserving logs, language preference, saved exports, and server-side device registrations**. Never clear local data before finishing first-time activation.

For deep cryptographic details, read [Site PKI, Devices & Sync](/en/reference/identity-and-pki) and [`.chirpkey` & `.chirproot` (v2)](/en/reference/chirpkey).
