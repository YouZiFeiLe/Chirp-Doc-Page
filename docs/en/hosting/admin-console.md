---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Operate Chirp V6 In-App Space Management: 428 two-step intent confirmation, approvals, passworded rooms, permanent bans, maintenance windows, and 30-day cert alerts."
---

# In-App Space Management

Chirp V6 **removes the web admin panel completely** (outer `/admin` always returns `404`). All day-to-day governance takes place inside the native client over the inner post-quantum TLS 1.3 tunnel:

- **macOS / Windows**: Sidebar → **Space Management**
- **iOS / iPadOS / Android**: Tab bar → **Admin**
- On Apple platforms, high-risk administrative write actions (bans, kicks, room deletion) also prompt for local biometric or OS passcode unlock before submitting.

<figure class="compact-figure">
  <img src="/images/mac-admin.png" alt="macOS Space Management showing approvals, rooms, members and devices, and maintenance controls" />
  <figcaption>Native Space Management on macOS: all 4 read endpoints and 14 write endpoints run exclusively inside the inner PQ TLS 1.3 tunnel</figcaption>
</figure>

## Two-Step Intent Confirmation (`428 Chirp-Intent`)

Every one of the **14 administrative write operations** (approvals, registration toggle, room edits, passwords, kicks, deletes, nickname resets, bans, maintenance windows) uses a protocol-level two-step confirmation:

1. **First click**: The client sends the full request payload (including a room password when setting one) through the tunnel. After checking permissions and syntax, the server does not commit yet — it responds with HTTP **`428 Precondition Required`** carrying a **60-second** challenge (`challenge`, `operation`, and SHA-384 `digest`).
2. **Review sheet & second click**: The client renders a confirmation sheet showing the site, target IDs, and full fingerprint. Pressing the matching action button resubmits with the `Chirp-Intent` header; the server verifies challenge integrity and expiry before committing.

::: tip Confirmation Boundaries
- Only **one** pending intent challenge is held per tunnel at a time. Waiting longer than 60 seconds, modifying any field, or switching logins requires restarting from step 1.
- Pressing **Cancel** closes the sheet locally without submitting step 2, but does not issue a separate cancel RPC or retract fields already seen in step 1.
- If the network drops during step 2, always refresh and inspect state before retrying — especially for creating rooms, resetting nicknames, or permanent bans.
:::

## Cascade Effects Matrix

<AdminSessionCascadeDiagram />

## Registrations & Recovery Approvals

Under **Registrations & Approvals**:

- **New Registration Toggle**: Enabled by default on a fresh site. Toggle off after inviting someone to block new account registrations while still allowing pending approvals, peer device pairing between valid devices, and recovery requests from active unbanned accounts.
- **Full Receipt Check**: The queue previews only the first 12 characters of each ID. Expand the row to compare request type (registration vs recovery), the **full 64-hex Request ID**, and the **full 96-hex device certificate SHA-384 fingerprint** over a trusted out-of-band channel.

| Decision | Effect |
| --- | --- |
| **Approve Registration** | Creates a standard account and registers its first device. Nickname is finalized at approval (if already taken, a random 8-char alphanumeric name is assigned). First activation still requires the original applicant device |
| **Approve Recovery** | Adds a new device to the existing account. **Does not auto-revoke old devices** — remind the user to open **My Devices** and permanently revoke any lost device |
| **Reject Request** | Closes the request; the user must submit a new one. Processed rows remain in the site database |

::: warning Keep Request IDs Private
Anyone who can connect to the site and holds a complete 64-hex Request ID can query that request's account ID, nickname, fingerprint, and approval status without signing in ([`internal/httpapi/server.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/httpapi/server.go)). Never post real Request IDs publicly.
:::

## Rooms & Directory Governance

- The default lobby room has fixed ID `friends` — it can be renamed and password-protected, **never deleted**.
- **Duplicate room names are allowed**: always check the room ID at the bottom of the detail pane or confirmation sheet before kicking or deleting.
- **Room password vs E2EE**: Room passwords are verified server-side using salted Argon2id solely as an admission gate (never reuse a `.chirpkey` password). Room members still must mutually verify devices and negotiate post-quantum room keys.

### Creating a Password-Protected Room

Newly created rooms appear immediately without a password. If you want to prevent anyone from joining before the password is set, enable a brief maintenance window first:

1. Enter a name → **Create Room** and confirm via 428 challenge.
2. Open the new room → expand **Set Password**, enter an **8–128 Unicode code-point** password twice (no control characters; leading/trailing spaces count; some emojis span multiple code points) → submit and confirm.
3. Verify the room displays **Password Protected**, inspect members if needed, end maintenance, and share the room password privately.

### Room Validation Rules

| Action | Rules & Scope |
| --- | --- |
| **Save Name** | `1–80` Unicode code points after trimming leading/trailing whitespace, no control chars; keeps existing room ID |
| **Save Description** | Up to `280` code points, newlines allowed (CRLF normalized to LF), no other control chars; empty restores default. Broadcast to the lobby — **never store secrets here** |
| **Set / Clear Password** | Clears all pending **waiting-room reservations** immediately; admitted callers remain connected |
| **Remove from Room** | Verify nickname and `entry_id`; ends only the current visit and queues LiveKit cleanup (the member may reapply) |
| **Delete Room** | Ends all calls and waiting reservations, clears password, leaves tombstone; recreating with the same name produces a new room ID |

## Resetting Member Nicknames

In **Members & Devices**, search by nickname, account ID, device ID, or fingerprint (press `⌘F` on macOS to focus search immediately), expand any device of the account, and choose **Reset Nickname** (verify Account ID before confirming):

- Assigns an unused **8-character alphanumeric** random nickname across the whole account (admins cannot pick a custom name).
- Sessions stay alive, users can rename themselves afterward, and friends' device trust and private notes remain untouched.
- Banned accounts still hold their last nickname until reset; resetting releases the name while keeping the ban intact.

## Permanent Revocation & Bans

Distinguish temporary removal from irreversible revocation — **there is no unban endpoint**:

| Goal | Where | Effect |
| --- | --- | --- |
| End one call | Space Management → Rooms → Remove from Room | Ends current visit only; member can rejoin |
| Untrust a peer’s device locally | Room peer card / trust list → Remove Trust | **Local device only** (no server sync); hides private note and lowers room to Restricted **without dropping the call** |
| Member self-deletes account | Account & Settings → Delete Account (macOS / iOS / iPadOS / Windows / Android) | 60s ML-KEM challenge wipes profile/devices/sync/files and frees nickname; server returns exact CBOR `null` (`0xf6`) receipt (`409 LAST_ADMIN` protects final admin) |
| Ban one device | Space Management → Members & Devices → Ban Device | Permanently disables that device & lists it in the read-only Blacklist; sibling devices keep working |
| Ban entire account | Space Management → Members & Devices → Ban Account | Permanently disables every device on the account, lists it in the read-only Blacklist, and blocks `.chirpkey` recovery forever |

::: danger Two Critical Ban Rules
1. **Banning devices individually ≠ banning the account**: An activated, unbanned account whose devices were all disabled one by one can still submit a `.chirpkey` recovery request. Always choose **Ban Account** to ban a person permanently. If an account already has zero active device rows, the Apple UI hides the per-device button; the backend still exposes [`/admin/ban-account`](/en/reference/api) directly.
2. **Last-Admin Guard**: The server refuses any revocation/ban that would leave zero activated, unbanned administrators with at least one unrevoked device. However, the server cannot know whether your backup device still holds intact local keys — always test signing in with a second admin device before retiring your primary one.
:::

Bans terminate active logins and room entries immediately and queue LiveKit cleanup while remaining room members rekey without the removed peer. Admin privileges **never grant access to E2EE room keys**, and previously delivered ciphertexts or recordings cannot be recalled.

## Maintenance Window & 30-Day Certificate Alerts

### Planned Maintenance

1. Notify members in advance to finish transfers, pairing, and calls.
2. Under **Maintenance Window**, enter estimated duration (**`1–1440` minutes**) and start maintenance:
   - Displays a lobby banner, cancels all **waiting-room reservations**, and blocks new room admission checks, joins, and attachment reservations.
   - **Admitted callers can continue speaking, rotating keys, and chatting**, and already-reserved files can finish within their original 15-minute window. Restrict Nginx if full external isolation is required.
3. Stop or upgrade the server once active sessions drain.
4. After recovery, **manually press End Maintenance** — **neither timer expiration nor server restart clears maintenance automatically**.

### 30-Day Online Certificate Alert

Whenever an administrator signs in and the active inner online certificate has `0 < remaining ≤ 30 days`, the client displays a localized warning banner. Track the exact 1-year expiry separately: within the **final 60 seconds**, the online signer stops issuing full-TTL device authorization snapshots even if `/healthz` still reports `200`. Schedule offline rotation via [Upgrades, Rotation & Recovery](/en/hosting/maintenance) well before expiry (remember public Nginx HTTPS certificates renew independently).

---

**Source references**: [`internal/adminhttp/admin.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/adminhttp/admin.go) · [`internal/store/rooms.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/rooms.go) · [`internal/store/devices.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/devices.go) · [`internal/store/maintenance_window.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/maintenance_window.go) · [`Client/apple/Shared/NativeAdministration.swift`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/NativeAdministration.swift)
