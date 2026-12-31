---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Pair a new device from an existing one, pick up an interrupted pairing, recover or revoke a lost device, and compare signing out, clearing data, and deleting an account."
---

# Switch devices, recover or delete an account

**If your old device can still sign in, use it to authorize your new one**—you won’t need an admin or your original recovery password. If a device goes missing, let your admin know promptly so you can check the list and [revoke its access](#revoke).

| Your situation | Start here |
| --- | --- |
| Haven’t finished registering | [Activate on the original device](/en/guide/first-call#activate) |
| Old device still works | [Pair your new device](#pair) |
| Pairing stopped or the network dropped | [Check the last attempt](#interrupted) |
| No working device, but you have both backup items | [Request recovery](#recover) with admin approval |
| Missing the password or file | [Check your options](#missing) |
| Selling a phone or leaving a site | [Revoke](#revoke) · [Sign out](#sign-out) · [Delete your account](#delete-account) |

## Pair your own devices {#pair}

Remember the rule of thumb: **show the code on the new device, scan it with the old one**—and only ever scan a device you physically control. If someone asks you to scan a `chirp://pair` code to “add a friend,” stop right there: that hands over access to your account. [Verify friends inside a room instead](/en/guide/rooms-and-friends#verify).

### 1. Show the pairing code on the new device {#show-code}

Open the [invite for your existing site](/en/guide/first-call#connect) and head to the account picker. If you only see existing accounts, expand **Other sign-in options** (Apple), **Other ways to sign in** (Android), or **Add another account** (Windows). If Chirp mentions a pairing still in progress, [check that first](#interrupted).

| New device | What to choose |
| --- | --- |
| Mac, iPhone or iPad | Authorize with an Existing Device |
| Android | Pair this device → Generate pairing code |
| Windows | Pair this PC |

### 2. Scan or import the code on the signed-in device {#scan-code}

On your signed-in device, open **Account Settings** at the bottom of the sidebar on Mac, **Me** on iPhone, iPad, and Android, or **My account** on Windows. Select **Authorize a new device** (Apple) or **Authorize new device** (Android and Windows), then scan the code displayed on the new device.

**No camera on your old computer?** Save the pairing code as an image on the new device, move it only to your own signed-in device, and import it with **From Image** (Apple), **Import image** (Android), or **Open image** (Windows)—then delete the image once pairing wraps up. Either way, on Windows click **Verify** after the code is read.

Check the site and account, then compare all three groups of digits on both screens, leading zeros included. **Confirm on both devices only when every single digit matches**; if anything differs or is hard to read, cancel immediately and never let someone else compare on your behalf.

- **Apple devices.** On the old device, flip on **All three groups match on both devices**, then select **Authorize Sign-In on the New Device**. On the new device, choose **Codes Match, Receive Identity**.
- **Android.** Turn on **All three groups match**, then tap **Authorize** on your old device or **Unlock to receive** on the new one.
- **Windows.** Click **Numbers match, allow sign-in** on the old PC and **Numbers match, continue pairing** on the new one.

**Already have an identity waiting to sign in on the new device?** Double-check which one you’re about to replace, and cancel if you’re not certain. To go ahead on Apple devices, enable the match toggle and choose **Replace Pending Identity**; on Android, turn on both **All three groups match** and **Replace this staged identity**, then tap **Unlock and replace**; on Windows, select **Numbers match, replace staged identity**. Overwriting a local record leaves its site registration intact.

<ClientShot screen="mac-pair" alt="The new Mac shows the site, account and three four-digit groups with controls to report a mismatch or accept the identity" caption="The new Mac is waiting to receive the identity. Compare your own two screens. Each pairing has different numbers." />

### 3. Wait for the new device to save the identity {#finish-pairing}

**Give your friends a quick heads-up and save any files you want to keep first.** Only one device can be signed in to an account at a time: as soon as the new device signs in, your old session and call end and that call’s chat clears (though the old device stays authorized if you want to switch back later).

Keep both devices online and unlock them when asked. Once the new device saves the identity, tap **Sign in with this account** on Android, return to the account list on Windows, or follow the pairing-check and sign-in prompts on Apple devices. If Chirp asks to overwrite an existing local identity, verify its full fingerprint first and cancel if anything looks unfamiliar.

Your new device automatically fetches your encrypted friend records, though friends verified your *previous* device and will still need to verify this new one in a room. Keep your original recovery file and password safe too—pairing doesn’t copy the account root key across. [What transfers during pairing and recovery](/en/reference/chirpkey#compare)

## Why didn’t pairing finish? {#interrupted}

Both devices need to stay online through the handoff: the new device has five minutes from the start of pairing to receive the pickup code, and at most five minutes from site registration to collect its certificate. **Those two windows overlap, and a server restart invalidates the pickup code early.**

A timeout doesn’t necessarily mean registration failed—check whether the new device already saved the identity before revoking anything. If you’re about to discard a pending pickup, jot down the new device ID first, since discarding clears that pending record locally:

- **Mac, iPhone and iPad** — Check **Device ID from the latest pairing attempt** on the sign-in screen (or on your account page if you’ve already signed in and a pairing reminder is still showing).
- **Android** — Expand **Check account and device IDs** for a pending pickup, or **Details** for a saved pairing; on **Check the previous authorization**, read **Last paired device ID** directly.
- **Windows** — Expand **Pairing details**; on **Pairing incomplete**, the **New device ID** appears right above the details.

1. **Check the new device first.** Select **Finish pairing** (Android or Windows), or **Collect Certificate** / **Check This Pairing and Sign In** on Apple devices. If **Check this device for a paired identity** appears, select it and unlock to verify what was saved. Once signed in, compare the local device ID in your device list—**if it matches this pairing, you’re all set** and don’t need to sign back in on the old device. If the IDs don’t match, sign out on the new device, reconnect, and check this pairing from the sign-in screen.
2. **Only if the new device didn’t save it, check the old device.** Refresh the device list and compare the new device ID plus the full fingerprint from the authorization result (note that the candidate digest Windows shows earlier is a different value). If pickup can’t be resumed, [revoke that extra registration](#revoke).
3. **Confirm before pairing again.** Once you’re sure the new device can’t finish pickup—and you’ve verified the registration is missing or already revoked—discard the expired pickup record on the new device, dismiss any leftover local reminder, and pair again. Dismissing a reminder by itself never revokes a device, so keep it visible while the outcome is unclear.

One technical limit to know: chaining pairings—always using the newest device to authorize the next—builds a deeper certificate chain, capped at eight levels along any single path. If you hit that ceiling, authorize from an earlier device with a shorter chain or use recovery instead (the cap counts chain depth, not total devices).

## Recover without the old device {#recover}

Locate the original `.chirpkey` file and its matching `.txt` password file, which you probably stored separately. **Use them only inside your own new Chirp client**—your admin approves the new device without ever touching either item.

1. Connect to **the original site** and select **Recover account** (if it’s tucked away, expand [other sign-in options](#show-code) first). Because a fresh site can share the same domain name, verify the [server ID and full root fingerprint](/en/hosting/verification#invite) with a trusted admin before entering your password.
2. On Mac, iPhone, iPad, and Windows, enter the original password first and then pick the file; on Android, open **Restore from a backup**, choose the file, type the password, and tap **Open recovery file**. Keep the password verbatim without a trailing line break.
3. Confirm the account before submitting. If Chirp asks to replace an identity, expand **Previous identity and new device ID** on Windows or choose **Review replacement** on Android, verify the old fingerprint, and cancel if unsure. **Submitting overwrites the staged identity you agreed to replace**, while any currently usable sign-in identity stays intact until the new one actually signs in.
4. If the connection drops while submitting, check the original request on this same device and resubmit only if the site confirms it has no record. Then use an independent trusted channel to [compare the request ID and full device fingerprint](/en/guide/first-call#fields) with your admin. Even if a site has closed new registrations, activated accounts in good standing can still request recovery.
5. After approval, return to this device, check status, and sign in. Review your nickname, friends, notes, and device list—and remember that **recovery doesn’t automatically revoke a lost device**. [How admins review a request](/en/hosting/admin-console#approval)

### If the backup is incomplete or both items leaked {#missing}

- Hold on to any device that can still sign in and pair a spare right away, since Chirp cannot reissue your original recovery file or password.
- If no device can sign in and either backup item is missing, an admin can’t reset that password for you—coordinate to disable the old account, register fresh, and re-verify your friends.
- If both items may have leaked together, ask your admin to pause recovery approvals and review every device on your account with you. Note that revoking one device doesn’t rotate the account root key or friend sync keys. [What’s affected](/en/reference/security)

::: warning If you’re the only admin
Pair a spare while your current device still works, sign in on it, and confirm you can actually open the admin tools. The initial bootstrap command can’t run a second time or approve recovery, and the site root backup is strictly for site signing—it can’t restore your personal account.
:::

## Revoke a lost device or one you’ve handed down {#revoke}

From another signed-in device, open **Your devices** or **My devices** in your account settings (on Android, expand **Registered devices**). If you have no working device left, ask the admin to [ban just the missing device](/en/hosting/admin-console#lost-device).

1. Refresh the list and check the IDs of the devices still in your hands. Expand the one you want to revoke and match both its ID and full fingerprint against your records—if you’re unsure, check with the admin rather than guessing from nicknames.
2. Select **Permanently Revoke Device** (Apple), **Revoke device permanently** (Android), or **Revoke access → Revoke permanently** (Windows). Confirm and refresh until the device shows as revoked.

Once revoked, that device can never sign in with its old identity again. Be sure to review the entire list, though: **any other devices it previously authorized keep their access**, and revocation can’t remotely wipe files already saved on the lost device.

<ClientShot screen="ios-devices" alt="The iPhone device list shows a revoked device, its ID and full fingerprint, and a control for dismissing the local reminder" caption="The red label confirms revocation. The blue action dismisses only the reminder on this phone." />

## Sign out, clear local accounts or delete the account? {#sign-out}

**Just want to sign out?** Save any attachments you need first, then open **Account Settings** (Mac), **Me** (iPhone, iPad, or Android), or **System settings** (Windows), choose **Sign out**, and confirm.

| Action | Effect |
| --- | --- |
| Sign out | Leaves the room and clears this call’s chat while keeping your identity on this device so you can sign back in anytime. |
| Continue on another device | Automatic sign-in skips an account that’s already online elsewhere. If Apple or Android flags another session, pick your account again and confirm; on Windows, clicking **Continue** can immediately take over and end the call on the other device. |
| Clear all local accounts | Found under settings on the sign-in screen. First make sure every account is activated, you have another way in, and you can obtain each site’s invite again. Clearing wipes saved connections for all sites, local identities, pending work, verification history, and cached attachments, while leaving site registrations, diagnostic logs, and separately saved files intact. |
| Delete account | Permanently removes this account from this site and signs out all of its devices; accounts on other sites are untouched. |

## Permanently delete your account on this site {#delete-account}

**Once deleted, not even your original recovery file can bring this account back.** If you only mean to switch devices or step away for a while, stick to the options above.

1. Save any attachments you care about and wrap up any active call, pairing, or verification.
2. Open **Delete account** in **Account Settings** (Mac), **Me** (phones and tablets), or **My account** / **System settings** (Windows).
3. Double-check the site and account ID, confirm you understand the permanence, choose the permanent deletion button (**Delete permanently** on Windows), and complete the system identity check.

<ClientShot screen="ios-delete" alt="The iPhone account deletion sheet shows the site, account ID, affected data and a confirmation switch" caption="The switch starts off. Check that this is the site you intend to leave." />

| Result | What to do |
| --- | --- |
| Deleted | Clean up any remaining devices, plus your recovery file, plain-text password, and cloud copies |
| Deleted, but local cleanup failed | The server has already deleted the account, so don’t try signing in with the leftover identity. Before [clearing all local Chirp accounts](#sign-out), confirm you still have access to any other accounts—and if you’re the sole admin of another site, verify admin access on a spare device first |
| No deletion confirmation | Keep your local identity and backup intact, and check the outcome with your admin before retrying |
| `LAST_ADMIN` | Another usable admin **account** must remain on the site—pairing a second device to your own account doesn’t count, and there’s currently no way to promote a regular member to admin |

Deletion removes your profile, avatar, device registrations, requests, sync data, and uploaded attachments from the site, keeping only digests of account IDs, device IDs, and public keys to prevent old identities from being reused. Files, verification records, and private notes saved on other people’s devices may still remain. [Data handling](/en/privacy) · [Deletion code](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go)
