---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:21:15+08:00'
description: "Use an invite, save both recovery files, find your request ID and fingerprint, activate your account and join a friend in a room."
---

# Your first call

You’ll need the [app](/en/guide/clients) and an invite from the site admin. On your first visit, register on one device, wait for approval, then sign in there. Already have an account? [Pair another device or recover it](/en/guide/devices).

[Open the invite](#connect) · [Save a backup](#backup) · [Find your request ID](#fields) · [Activate](#activate) · [Join the call](#call)

## 1. Open the invite {#connect}

On your first visit, compare the **address and full root fingerprint** with the admin in person or over a number you already trust. The fingerprint is the value after `root=` in a text invite, including case.

**For a text invite**, copy the entire line starting with `chirp://connect?`. Check the details before the app starts connecting.

| Device | How to check and connect |
| --- | --- |
| Mac | Use the app’s **Paste** button to open the confirmation screen. If you type the code or use `⌘V`, choose **Next**. Expand **Check the server root fingerprint**, compare it, then choose **Confirm and Connect** |
| iPhone or iPad | Tap **Enter Link**, paste and select **Next**. Expand **Check the server root fingerprint**, compare it, then tap **Confirm and Connect** |
| Android | Choose **Enter code** and paste. **Expand Check the server root fingerprint in that dialog first.** Tapping **Review server** or confirming on the keyboard can connect immediately |
| Windows | Check the address and fingerprint in the invite first. Paste and choose **Connect** to go straight to the site. You can check again in **Server details** |

**For a QR code**, scan it or import the image. Look for **From Image** on iPhone, **Import image** on Android or **Scan from image** on Windows. When you scan a code or open an external link on Apple devices and Android, check the confirmation screen before connecting. On Windows, check the address below the imported link. Compare the full fingerprint after `root=` in the link before selecting **Connect**. Ask for the text invite if the link is hard to read.

**Seen a warning about a changed site identity or an older generation?** Stop and keep your local records. Ask the admin to [investigate](/en/hosting/maintenance#three-histories).

## 2. Pick a nickname and save two files {#backup}

Select **Create an account**. If you see existing accounts, expand **Other sign-in options** on Apple devices, **Other ways to sign in** on Android or **Add another account** on Windows. Android needs a screen lock with a PIN, pattern or password.

Pick a name your friends know, on one line and up to 80 characters. Avoid reserved titles like “admin”. If the name is taken when the admin approves the request, the site assigns one for you. You can [change it after signing in](/en/guide/audio-and-profile#profile).

You’ll get an encrypted `.chirpkey` file and a **random 20-character password** in a plain-text `.txt` file. Keep both. If you lose your device, you may need them to [recover your account](/en/guide/devices#recover).

**Check where the files will go before creating them.** Use a folder only you can read. Make sure it won’t sync to a shared drive. Windows writes directly to Documents, so check that folder before selecting **Create offline backup**.

| Device | Save and check the files |
| --- | --- |
| Mac, iPhone or iPad | Select **Choose Folder and Save** and pick a private folder. Chirp writes both files there and reads them back to check them |
| Android | Tap **Create encrypted backup** → **Save backup file** and pick a location for the `.chirpkey` file. Back in Chirp, tap **Save password file** → **Choose location**. Save the `.txt` file in a separate private location |
| Windows | Select **Create offline backup**. Chirp saves and checks both files in Documents. Select **Open folder** to see them |

**On Android, “Backup ready” means the check passed.** If you're still on the backup screen, look for one of these prompts.

- Tap **Verify backup files** if that button appears. Chirp will read both files back.
- If asked to select files, choose the `.chirpkey` and `.txt` you just saved and tap **Verify selected files**. If the files moved, tap **Choose saved files manually** first.
- If you know the full 20-character password but can’t select the `.txt` file, choose your `.chirpkey` and tap **Or type the recovery password**. Enter it and tap **Verify file and password**.
- If you see **Temporary password cleared**, tap **Start over** and save both new files.

**Once the check passes, store the two items separately.** For example, put the password in a password manager and keep the recovery file on a backup drive. Make sure you can find both items before removing extra copies. You can’t export this backup again after signing in.

## 3. Submit the request and send the admin two details {#receipt}

When the five-second countdown ends, select **Submit Registration** and unlock your device if prompted. Use the table below to find the two values. **Share them privately with an admin you know.**

::: details Registration stopped after I saved the files
- If you’re sure you cancelled before submitting, the files can’t recover an account that was never registered. Register again. Keep the new pair of files separate from the old ones.
- If you lost the connection or got no response after selecting **Submit Registration**, keep the files and app data. **Don’t register again.** [Check the original request](#activate) and resubmit it only if the site didn’t receive it.
:::

<div class="shot-pair">
  <ClientShot screen="ios-register" alt="The iPhone registration screen shows both files saved and verified, with Submit Registration below" caption="Once the files are safe, submit the request." />
  <ClientShot screen="ios-identity" alt="Identity details on iPhone with Request ID and Full fingerprint above Account ID" caption="iPhone example. Copy Request ID and Full fingerprint from your own device." />
</div>

### Where are the request ID and device fingerprint? {#fields}

<!--@include: ../../.vitepress/data/request-fields-en.inc.md-->

- **Request ID** has 64 hexadecimal characters. Check the label carefully. Account ID is the same length.
- **Device fingerprint** has 96 hexadecimal characters. This time the admin is checking your device. In step 1 you were checking the site.

The admin won’t need your recovery file or password. Keep screenshots of the full details out of group chats. Running your own new site? [Approve the first admin on the server](/en/hosting/verification#bootstrap).

## 4. Activate on the device you used to register {#activate}

Return to the device you registered on. If the request is still pending, select **Check Status**. Once the admin has approved your request, confirm the site and account, choose **Activate and sign in** and unlock when prompted. You’re in when you see the room list.

<ClientShot screen="mac-approved" alt="An approved Mac registration with Activate and sign in below the account" caption="This example shows a Mac. Activate on the device where you registered. Neither the file nor its password needs to be uploaded." />

::: warning Keep the original device until you’ve signed in
Your backup can’t complete the first activation for you. Keep the app, its data and the request intact. If you lost the connection while submitting, check the status on that device. Resubmit the same request only if the site didn’t receive it.
:::

For a clock error, turn on automatic date and time and try again. If the device can’t reach a time server, try a network that allows UDP port 123. [Sign-in help](/en/guide/help#login)

## 5. Meet in a room and say hello {#call}

1. Use **two accounts on the same site** and choose the same room. On a new site the default room may appear as **公开大厅** or **Public lounge**.
2. **Chirp tries to turn on your microphone when you connect.** For an unlocked room, select **Join room**. For a locked room, ask the admin privately for the room password. Never use the recovery password from your `.txt` file.
   - On Mac, choose **Enter room password**, enter it and choose **Join room**. On Windows, choose **Enter password** and then **Verify and join**.
   - On iPhone, iPad or Android, enter the password in the room preview and select **Join room**. [Can’t get in?](/en/guide/help#room)
3. If you’re waiting to join, audio starts once you’re in the room. To listen only, [cancel mic activation](/en/guide/audio-and-profile#mute) or select **Mute** if the mic is already on. If the button says **Unmute** (**Mic** on Android), leave it alone.
4. Check who’s there and see if you can hear each other. If you can’t, [check the mic and playback separately](/en/guide/help#sound).
5. Before sharing anything private with a new device, [compare the three groups of digits](/en/guide/rooms-and-friends#verify). You can call before adding a friend.
6. [Save any attachments you need](/en/guide/chat#save), then choose **Leave** (the red phone button) and confirm if prompted. Leaving stops transfers and clears this call’s chat. [Closing the window or locking your screen](/en/guide/audio-and-profile#background) can leave the call running.

<ClientShot screen="mac-rooms" alt="The room list on Mac with a preview of Beach House, its members and the join button" caption="Room names vary by site. Open a preview to see if your friends are there." />

[Rooms and friends](/en/guide/rooms-and-friends) · [Set up audio](/en/guide/audio-and-profile) · [Messages and files](/en/guide/chat)
