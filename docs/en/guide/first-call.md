---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Walk through your first Chirp connection: open an invite, store both recovery files safely, activate on your original device, and jump into a room."
---

# Your first call

Grab the [app](/en/guide/clients) and the invite from your site admin. Joining a site for the first time is a quick three-step loop on one device: register, wait for admin approval, then come back to activate and sign in. If you already have an account, head straight to [Switch devices or recover an account](/en/guide/devices).

[Open the invite](#connect) · [Save a backup](#backup) · [Find your request ID](#fields) · [Activate](#activate) · [Join the call](#call)

## 1. Open the invite {#connect}

Before connecting to a site for the first time, check the **address and full root fingerprint** with your admin in person or over a channel you already trust. In a text invite, the fingerprint is the string right after `root=`—match the capitalization too.

**With a text invite**, copy the entire line beginning with `chirp://connect?`. Each platform handles the handoff from review to connection slightly differently:

| Device | How to check and connect |
| --- | --- |
| Mac | Click the app’s **Paste** button to jump straight to the confirmation screen (if you type the code or press `⌘V`, click **Next**). Expand **Check the server root fingerprint**, compare it, then choose **Confirm and Connect** |
| iPhone or iPad | Tap **Enter Link**, paste, and tap **Next**. Expand **Check the server root fingerprint**, compare it, then tap **Confirm and Connect** |
| Android | Choose **Enter code** and paste. **Expand Check the server root fingerprint inside that dialog first**, since tapping **Review server** or hitting confirm on the keyboard can start connecting right away |
| Windows | Check the address and full fingerprint in the invite before pasting; clicking **Connect** goes straight to the site, though you can double-check afterward under **Server details** |

**With a QR code**, scan it directly or import the image (**From Image** on iPhone, **Import image** on Android, or **Scan from image** on Windows). On Apple devices and Android, scanning a code or opening an external link brings up a confirmation screen first. On Windows, Chirp drops the decoded link into the input box—check the address beneath it and the full fingerprint after `root=` before clicking **Connect**. If the QR image is blurry or stubborn, ask the admin for the text version instead.

**Seeing a warning about a changed site identity or an older generation on a site that used to work?** Stop there, leave your local records untouched, and ask the admin to [investigate](/en/hosting/maintenance#three-histories).

## 2. Pick a nickname and save two files {#backup}

Select **Create an account**. If you only see existing accounts, expand **Other sign-in options** on Apple devices, **Other ways to sign in** on Android, or **Add another account** on Windows. On Android, make sure you’ve already set a screen lock (PIN, pattern, or password).

Choose a single-line name your friends will recognize, up to 80 characters, and steer clear of reserved titles like “admin”. If someone claims that name before the admin approves your request, the site will assign a temporary one that you can [change once you’re signed in](/en/guide/audio-and-profile#profile).

Registration generates two items: an encrypted `.chirpkey` recovery file and a **random 20-character password** stored in a plain-text `.txt` file. Hold on to both—if you ever lose your device, they’re what let you [recover your account](/en/guide/devices#recover).

**Check where the files are going before you generate them.** Pick a folder only you can read and make sure it isn’t syncing to a shared cloud drive. Windows writes straight to Documents as soon as you click **Create offline backup**, so check that folder first.

| Device | Save and check the files |
| --- | --- |
| Mac, iPhone or iPad | Select **Choose Folder and Save** and pick a private folder. Chirp writes both files there and reads them back to verify them |
| Android | Tap **Create encrypted backup** → **Save backup file** and choose where to put the `.chirpkey` file. Back in Chirp, tap **Save password file** → **Choose location** and save the `.txt` file in a separate private spot |
| Windows | Select **Create offline backup**. Chirp writes and verifies both files in Documents, and **Open folder** takes you right to them |

**On Android, “Backup ready” means verification passed.** If you’re still on the backup screen, follow whichever prompt is shown:

- If **Verify backup files** appears, tap it so Chirp can read both files back.
- If prompted to pick files, select the `.chirpkey` and `.txt` files you just saved and tap **Verify selected files** (if you moved them, tap **Choose saved files manually** first).
- If you know the full 20-character password but can’t easily select the `.txt` file, pick your `.chirpkey`, tap **Or type the recovery password**, enter it, and tap **Verify file and password**.
- If you see **Temporary password cleared**, tap **Start over** and save a fresh pair of files.

**Once the check passes, store the two items in different places**—say, the password in your password manager and the `.chirpkey` file on a backup drive. Make sure you can locate both before deleting extra copies, because Chirp can’t export this backup again after you sign in.

## 3. Submit the request and send the admin two details {#receipt}

Once the five-second countdown finishes, select **Submit Registration** and unlock your device when asked. Then find the two values in the table below and **share them privately with an admin you trust**.

::: details Registration stopped after I saved the files
- If you’re sure you cancelled before submitting, those files can’t recover an account that was never registered. Start a fresh registration and keep the new pair of files separate from the old ones.
- If your connection dropped or you got no response after selecting **Submit Registration**, keep both the files and your app data—**don’t register again.** [Check the original request](#activate) first, and resubmit it only if the site confirms it never arrived.
:::

<div class="shot-pair">
  <ClientShot screen="ios-register" alt="The iPhone registration screen shows both files saved and verified, with Submit Registration below" caption="Once the files are safe, submit the request." />
  <ClientShot screen="ios-identity" alt="Identity details on iPhone with Request ID and Full fingerprint above Account ID" caption="iPhone example. Copy Request ID and Full fingerprint from your own device." />
</div>

### Where are the request ID and device fingerprint? {#fields}

<!--@include: ../../.vitepress/data/request-fields-en.inc.md-->

- **Request ID** is 64 hexadecimal characters long—check the label carefully so you don’t grab Account ID, which is the exact same length.
- **Device fingerprint** is 96 hexadecimal characters long. This time the admin is verifying your device, rather than you verifying the site like in step 1.

Your admin never needs your recovery file or password, and it’s best to keep full-detail screenshots out of group chats. Setting up a brand-new site of your own? Head to the server to [approve the first admin](/en/hosting/verification#bootstrap).

## 4. Activate on the device you used to register {#activate}

Go back to the same device you used to apply. If it still shows as pending, tap **Check Status**. Once your admin approves you, verify the site and account details, choose **Activate and sign in**, and unlock when prompted. When the room list appears, you’re officially in.

<ClientShot screen="mac-approved" alt="An approved Mac registration with Activate and sign in below the account" caption="This example shows a Mac. Activate on the device where you registered. Neither the file nor its password needs to be uploaded." />

::: warning Keep the original device until you’ve signed in
Your offline backup can’t perform the very first activation for you, so leave the app, its local data, and the pending request intact. If the network dropped while you were submitting, check the status on that same device and resubmit only if the site never received it.
:::

If Chirp flags a clock error, switch on automatic date and time in your OS settings and try again; if your device can’t reach a time server on the current network, try one that allows UDP port 123. [Sign-in help](/en/guide/help#login)

## 5. Meet in a room and say hello {#call}

1. Pick the same room using **two accounts on the same site**. On a fresh site, the default room usually shows up as **公开大厅** or **Public lounge**.
2. **Chirp tries to turn on your mic as soon as you connect.** For an unlocked room, just select **Join room**. For a locked room, ask the admin privately for the room password—never type the recovery password from your `.txt` file here.
   - On Mac, select **Enter room password**, type it in, and click **Join room**. On Windows, choose **Enter password**, then **Verify and join**.
   - On iPhone, iPad, or Android, enter the password right inside the room preview and tap **Join room**. [Can’t get in?](/en/guide/help#room)
3. If you land in the waiting queue, audio starts as soon as you’re admitted. Want to listen only? [Cancel mic activation](/en/guide/audio-and-profile#mute) while it’s starting, or tap **Mute** once the mic is live—if the button says **Unmute** (**Mic** on Android), your mic is already off.
4. Check who’s in the room and do a quick sound check. If either side can’t hear the other, [troubleshoot your mic and playback separately](/en/guide/help#sound).
5. Before getting into anything private with a device you haven’t met before, [compare the three groups of digits](/en/guide/rooms-and-friends#verify)—no need to add each other as friends beforehand just to talk.
6. When you’re ready to wrap up, [save any attachments you want to keep](/en/guide/chat#save), then hit **Leave** (the red phone button) and confirm if asked. Leaving halts active transfers and clears this session’s chat; keep in mind that [closing the window or locking your screen](/en/guide/audio-and-profile#background) can leave the call running in the background.

<ClientShot screen="mac-rooms" alt="The room list on Mac with a preview of Beach House, its members and the join button" caption="Room names vary by site. Open a preview to see if your friends are there." />

[Rooms and friends](/en/guide/rooms-and-friends) · [Set up audio](/en/guide/audio-and-profile) · [Messages and files](/en/guide/chat)
