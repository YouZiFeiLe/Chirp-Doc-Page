---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:22:45+08:00'
description: "Pair a device, resume an interrupted transfer, recover an account or revoke a lost device. See how signing out, clearing local data and deleting an account differ."
---

# Switch devices, recover or delete an account

**If your old device can sign in, use it to authorize the new one.** You won’t need an admin or your recovery password. Lost a device? Tell the admin promptly and [revoke its access](#revoke).

| Your situation | Start here |
| --- | --- |
| Haven’t finished registering | [Activate on the original device](/en/guide/first-call#activate) |
| Old device still works | [Pair your new device](#pair) |
| Pairing stopped or the network dropped | [Check the last attempt](#interrupted) |
| No working device, but you have both backup items | [Request recovery](#recover) with admin approval |
| Missing the password or file | [Check your options](#missing) |
| Selling a phone or leaving a site | [Revoke](#revoke) · [Sign out](#sign-out) · [Delete your account](#delete-account) |

## Pair your own devices {#pair}

**Show the code on the new device. Scan it with the old one.** Only scan a device you control. If someone asks you to scan a `chirp://pair` code to add a friend, stop. It can grant access to your account. [Verify friends in a room](/en/guide/rooms-and-friends#verify).

### 1. Show the pairing code on the new device {#show-code}

Open the [invite for your existing site](/en/guide/first-call#connect) and go to the account picker. If you see only existing accounts, open **Other sign-in options** on Apple devices, **Other ways to sign in** on Android or **Add another account** on Windows. If a pairing is pending, [check it first](#interrupted).

| New device | What to choose |
| --- | --- |
| Mac, iPhone or iPad | Authorize with an Existing Device |
| Android | Pair this device → Generate pairing code |
| Windows | Pair this PC |

### 2. Scan or import the code on the signed-in device {#scan-code}

On Mac, open Account Settings at the bottom of the sidebar. On iPhone, iPad and Android, open **Me**. On Windows, open **My account**. Choose **Authorize a new device** on Apple or **Authorize new device** on Android and Windows. Scan the code on the new device with the old one.

**No camera?** Save the pairing image on the new device and transfer it only to your own signed-in device. Choose **From Image** on Apple, **Import image** on Android or **Open image** on Windows. Delete the image when you finish pairing. On Windows, select **Verify** after scanning or importing.

Check the site and account. Compare the three groups of digits on both screens, including any leading zeros. **Confirm on both devices only when all three match.** Cancel if you can’t read them or they differ. Do the comparison yourself.

- **Apple devices.** On the old device, turn on **All three groups match on both devices**, then select **Authorize Sign-In on the New Device**. On the new one, choose **Codes Match, Receive Identity**.
- **Android.** Turn on **All three groups match**. Choose **Authorize** if this is your old device or **Unlock to receive** if it’s the new one.
- **Windows.** On the old PC, choose **Numbers match, allow sign-in**. On the new one, choose **Numbers match, continue pairing**.

**Already have an identity waiting for sign-in on the new device?** Check which identity you would overwrite. Cancel if unsure. To replace it on Apple devices, turn on the match switch and choose **Replace Pending Identity**. On Android, turn on both **All three groups match** and **Replace this staged identity**, then choose **Unlock and replace**. On Windows, choose **Numbers match, replace staged identity**. Replacing a local record leaves its site registration in place.

<ClientShot screen="mac-pair" alt="The new Mac shows the site, account and three four-digit groups with controls to report a mismatch or accept the identity" caption="The new Mac is waiting to receive the identity. Compare your own two screens. Each pairing has different numbers." />

### 3. Wait for the new device to save the identity {#finish-pairing}

**Let your friends know and save the files you need first.** An account can be active on only one device at a time. Signing in on the new device ends the old session and call and clears that call’s chat. The old device stays authorized and can sign in again.

Keep both devices online and unlock them when prompted. Once the identity is saved, select **Sign in with this account** on Android or return to the account list to sign in on Windows. Follow the pairing check and sign-in prompts on Apple devices. If Chirp asks to replace an existing local identity, check the full fingerprint first. Cancel if you’re unsure.

Your new device can retrieve your encrypted friend records. Your friends verified your previous device, so they’ll need to check the new one. Keep your recovery file and password. Pairing leaves the account root key behind. [What transfers during pairing and recovery](/en/reference/chirpkey#compare)

## Why didn’t pairing finish? {#interrupted}

Keep both devices online. The new device needs to receive the pickup code within five minutes of starting the exchange. It has at most five minutes from registration to collect the certificate. **The two windows overlap. A server restart can invalidate the code early.**

Registration can still succeed even if pairing times out. Check what the new device saved before revoking anything. Note its device ID before discarding a pickup. Discarding removes the pending record from this device.

- **Mac, iPhone and iPad** — Look for **Device ID from the latest pairing attempt** on the sign-in screen. If you’ve signed in and still see a pairing reminder, check your account page for the same ID.
- **Android** — For a pending pickup, expand **Check account and device IDs**. For a saved pairing, open **Details**. On **Check the previous authorization**, read **Last paired device ID** directly.
- **Windows** — Expand **Pairing details**. On **Pairing incomplete**, the **New device ID** is already visible above the details.

1. **Check the new device first.** Use **Finish pairing** on Android or Windows. On Apple devices look for **Collect Certificate** or **Check This Pairing and Sign In**. If you see **Check this device for a paired identity**, select it and unlock to check what was saved. After signing in, check the local device ID in the device list. **If it matches this pairing, you’re done.** Leave the old device signed out. If the IDs differ, sign out on the new device, reconnect and check this pairing on the sign-in screen.
2. **If the new identity wasn’t saved, check the old device.** Refresh the device list. Match the new device ID and the full fingerprint from the authorization result. The candidate digest shown earlier on Windows is a different value. If you can’t finish pickup, [revoke the extra registration](#revoke).
3. **Check before pairing again.** If the new device can’t complete pickup, first confirm the registration is absent or that you’ve revoked the extra device. Then discard any expired pickup record on the new device and dismiss any remaining local reminder. Pair again. Dismissing a reminder alone won’t revoke access. Keep the reminder if the outcome is uncertain.

Using each newly paired device to authorize the next one lengthens the certificate chain. The limit is eight levels along a single path. If you reach it, use an authorized device with a shorter chain or request recovery. The limit counts levels, not the total number of devices.

## Recover without the old device {#recover}

Find the original `.chirpkey` file and its password. Look for the matching `.txt` file. **Use them only in your new app.** The admin approves the new device without receiving either item.

1. Connect to **the original site** and choose **Recover account**. If it’s hidden, expand the [other sign-in options](#show-code) first. A new site can use the same domain. Before entering your password, check the [server ID and full root fingerprint](/en/hosting/verification#invite) with an admin you know.
2. On Mac, iPhone, iPad and Windows, enter the original password first, then choose the file. On Android, under **Restore from a backup**, select the file, enter the password and select **Open recovery file**. Keep the password exactly as saved, without adding a line break.
3. Check the account before submitting. If asked to replace an identity, expand **Previous identity and new device ID** on Windows or select **Review replacement** on Android. Check the old fingerprint and cancel if unsure. **Submitting replaces the staged identity you agreed to remove.** An identity you can still sign in with stays available until the new sign-in succeeds.
4. If you lose the connection while submitting, check the original request on this device. Only resubmit it if the server has no record of it. Use an independent, trusted channel to [compare the request ID and full device fingerprint](/en/guide/first-call#fields) with the admin. Closing new registrations still allows recovery for activated accounts in good standing.
5. Once the admin approves your request, check the status and sign in on this device. Review your nickname, friends, notes and devices. **Recovery won’t revoke a lost device.** [How admins review a request](/en/hosting/admin-console#approval).

### If the backup is incomplete or both items leaked {#missing}

- Keep any device that can still sign in and pair a spare promptly. The app can’t reissue your original recovery file or password.
- If no device can sign in and either item is missing, the admin can’t reset the password. Arrange to disable the old account, register again and verify your friends again.
- If both items may have leaked, ask the admin to hold recovery approvals and review all devices with you. Revoking a single device leaves the account root and friend sync keys unchanged. [What’s affected](/en/reference/security)

::: warning If you’re the only admin
Pair a spare while the old device still works. Sign in and make sure you can manage the site. The first-admin command can’t run a second bootstrap or approve recovery. The site root backup is for site signing and can’t restore your personal account.
:::

## Revoke a lost device or one you’ve handed down {#revoke}

On a different signed-in device, open **Your devices** or **My devices** from your account. On Android, expand **Registered devices**. If you can’t sign in, ask the admin to [ban just the missing device](/en/hosting/admin-console#lost-device).

1. Refresh the list. Check the IDs of the devices you still have. Expand the device you want to revoke and compare its ID and full fingerprint with your records. If you’re unsure, ask the admin to help identify it before continuing.
2. Choose **Permanently Revoke Device** on Apple devices or **Revoke device permanently** on Android. On Windows, select **Revoke access**, then **Revoke permanently**. Confirm and refresh. You’re done when the device shows as revoked.

The device can’t sign in with its old identity again. **Other devices it authorized still have access.** Review the entire list. Revocation can’t remotely erase files saved on the old device.

<ClientShot screen="ios-devices" alt="The iPhone device list shows a revoked device, its ID and full fingerprint, and a control for dismissing the local reminder" caption="The red label confirms revocation. The blue action dismisses only the reminder on this phone." />

## Sign out, clear local accounts or delete the account? {#sign-out}

**Just signing out?** Save any attachments you need. Open **Account Settings** on Mac, **Me** on iPhone, iPad or Android, or **System settings** on Windows. Select **Sign out** and confirm.

| Action | Effect |
| --- | --- |
| Sign out | Leaves the room and clears this call’s chat. Your identity stays on this device so you can sign in again. |
| Continue on another device | Automatic sign-in skips an account that’s online elsewhere. If Apple or Android reports another session, select your account again and confirm sign-in. On Windows, choosing **Continue** can immediately take over and end the call on the other device |
| Clear all local accounts | Open settings on the sign-in screen. First activate each account and check that you have another way in and can get each site’s invite again. Clearing removes saved connections for every site, local identities, pending work, verification history and cached attachments. Site registrations, diagnostic logs and separately saved files remain. |
| Delete account | Permanently removes this account from this site and signs out all its devices. Accounts on other sites are unaffected |

## Permanently delete your account on this site {#delete-account}

**After deletion even the original recovery file can’t bring the account back.** If you just want to switch devices or sign out, use the options above.

1. Save attachments you need and finish any call, pairing or verification in progress.
2. Find **Delete account** in Account Settings on Mac, **Me** on phones and tablets, or **My account** or **System settings** on Windows.
3. Check the site and account ID. Confirm you understand the consequences and choose the permanent deletion action (**Delete permanently** on Windows). Complete the system identity check.

<ClientShot screen="ios-delete" alt="The iPhone account deletion sheet shows the site, account ID, affected data and a confirmation switch" caption="The switch starts off. Check that this is the site you intend to leave." />

| Result | What to do |
| --- | --- |
| Deleted | Clean up other devices, the recovery file, plain-text password and any cloud copies |
| Deleted, but local cleanup failed | The server deleted the account. Don’t sign in with the leftover identity. Before [clearing all local Chirp accounts](#sign-out), check that you can still access your other accounts. If you’re the only admin, verify admin access on a spare device first. |
| No deletion confirmation | Keep your local identity and backup. Ask the admin to check the result before doing anything else |
| `LAST_ADMIN` | A separate, usable admin **account** must remain. Pairing another device with your own account won’t help. There’s currently no option to promote a member to admin |

The site removes the account’s profile, avatar, device registrations, requests, sync data and uploaded attachments. It keeps digests of account IDs, device IDs and public keys to prevent identity reuse. Other people may still have copies of files, verification records and private notes. [Data handling](/en/privacy) · [Deletion code](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/account_deletion.go)
