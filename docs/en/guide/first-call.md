---
description: Connect via chirp://connect, back up and verify .chirpkey v2, complete admin approval and activation, compare 3-group PQ-SAS digits, and start your first call.
---

# Your First Call

In Chirp V6, **registration, sign-in, approvals, and voice calls all happen inside native clients** (web registration and Passkeys have been completely removed). Each room holds up to **10 people** including waiting newcomers, and each account can hold only one active login at a time—to test a call, use **two separate accounts** on the same site.

Before you start, ask your site administrator for:

1. **A Server Connection Link**: a full `chirp://connect?v=6&…` string or its QR code.
2. **An Independent Verification Channel**: to verify the server root fingerprint before connecting, and later confirm your Request ID and full device fingerprint during approval.

<VerificationFlowDiagram />

## Step 1: Connect with a Server Connection Link

Open Chirp and choose how to load the link on the connect screen:

- **Paste Link**: tap **Enter Link** on iPhone/iPad or **Paste Connection Link** on Mac (Android and Windows also support pasting or opening `chirp://connect` links directly).
- **Scan QR Code**: grant camera access and frame the complete code.
- **Import from Image**: select an image containing a single QR code (Apple clients enforce ≤ 8 MiB and ≤ 4096 px per side).

<figure class="product-figure">
  <a href="/images/mac-connect.png" aria-label="Open full-size macOS connect screenshot"><img src="/images/mac-connect.png" loading="lazy" alt="Chirp V6 macOS connect screen with the Salt seagull and tide artwork on the left and link paste, QR scan, and image import on the right" /></a>
  <figcaption>macOS Connect screen (offline preview): paste a <code>chirp://connect</code> link, scan a QR code, or import a QR image.</figcaption>
</figure>

On the **Confirm Server** screen, check the public HTTPS address and expand **Verify Server Root Fingerprint**. Independently verify the case-sensitive Base64URL string after `root=` with your administrator before selecting **Connect to Server**.

::: warning Address matches, yet Chirp warns of identity change or generation rollback?
After the first successful handshake, your device pins the site instance ID (`sid`), root fingerprint, and highest observed online generation for that host and port. If Chirp later flags a mismatch, **stop immediately, keep your local records**, and confirm with your administrator—never wipe local trust to bypass the check.
:::

## Step 2: Register and Verify Your `.chirpkey` Backup

If this is your first time on the site, choose **Create Account** (if you see **Unlock and Sign In**, expand **Other Sign-In Options** first):

<figure class="product-figure">
  <a href="/images/mac-register.png" aria-label="Open full-size macOS registration screenshot"><img src="/images/mac-register.png" loading="lazy" alt="Chirp V6 macOS three-step registration screen for nickname, recovery password, and .chirpkey backup verification" /></a>
  <figcaption>Three-step registration flow: Details → Save &amp; Verify Backup → Submit for Approval. Submission stays locked until your exported file is read back and verified.</figcaption>
</figure>

1. **Choose a Nickname and Recovery Password**:
   - Enter a single-line nickname (1–80 characters). Use an ordinary name—reserved titles such as `admin` or links are rejected.
   - Enter a unique recovery password twice (**16–1024 UTF-8 bytes**; spaces count).
2. **Export and Read Back `.chirpkey`**:
   - Select **Create Recovery File → Export Recovery File** and store it somewhere accessible even if you lose this device (default filename looks like `Name_iOS_2026-12-12.chirpkey`; you may rename it, and **keep the file and password separate**).
   - Select **Choose and Verify Saved File** and pick the exact file you just saved. Chirp compares it byte-for-byte, decrypts it with your password, and verifies the account root public key, friend sync key, and account ID.
3. **Submit for Approval**:
   - Once **Recovery File Verified** appears, select **Submit for Approval** and pass local OS authentication.
   - Stay on the **Application Submitted** receipt and privately share both the **64-hex Request ID** and **96-hex Full Fingerprint** with your admin. Never post the Request ID publicly, and **never share your `.chirpkey` file or password**.

<figure class="product-figure">
  <a href="/images/mac-receipt.png" aria-label="Open full-size macOS receipt screenshot"><img src="/images/mac-receipt.png" loading="lazy" alt="Chirp V6 macOS application receipt showing grouped 64-hex Request ID and 96-hex full device fingerprint with Copy and Share controls" /></a>
  <figcaption>Application receipt screen: long hex values are visually grouped in 8-character blocks while copying the raw unspaced string; on iOS/iPadOS, built-in Copy buttons expire the local pasteboard entry after 2 minutes.</figcaption>
</figure>

::: tip Sign-in or authorization buttons disabled? Check NTP clock sync
Chirp V6 verifies network time over UDP 123 (`time.windows.com`, `ntp.aliyun.com`, `time.cloudflare.com`) before sign-in and device authorization. If local clock drift exceeds **2 seconds** or UDP 123 is blocked, enable automatic OS date & time and tap **Recheck**.
:::

## Step 3: First-Time Activation on the Original Device

Once your admin approves the application under **Space Management → Registration & Approvals** (or via `chirp admin bootstrap` on the host for the very first admin):

- Return to the **same device that submitted the request** and choose **Unlock and Sign In**.
- Chirp completes the activation challenge (confirming backup verification), runs a fresh login challenge, validates `/me` and its signed device authorization snapshot, and promotes the staged identity into your active local account.

::: danger Do not reinstall or wipe before activation completes
Approval and activation are separate steps. Keep the original device intact until you reach the room lobby—do not reinstall, wipe Keychain, or attempt **Recover Account** with `.chirpkey` (recovery only works for already-activated accounts). If the network dropped during submission, choose **Unlock and Sign In** on the same device to check or retry the original request instead of starting a new account.
:::

## Step 4: Verify Friend Devices Before Calling

Trust in Chirp is tied to **each individual device certificate**. Even if you previously verified a friend’s iPhone, you must verify their Mac separately when they sign in there.

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-rooms-en.png"><img src="/images/ios-rooms-en.png" loading="lazy" alt="iOS dark-mode Rooms list in English showing default room cover, participant counts, password locks, and waiting counts" /></a>
    <figcaption>iOS Rooms lobby (Dark / English): occupancy, locks, and waiting counts</figcaption>
  </figure>
  <figure>
    <a href="/images/ios-sas.png"><img src="/images/ios-sas.png" loading="lazy" alt="iOS dark-mode PQ-SAS verification screen displaying three 4-digit safety code groups, device fingerprint, private label input, and 10-minute timer" /></a>
    <figcaption>Three 4-digit PQ-SAS safety code groups &amp; private device label</figcaption>
  </figure>
</div>

1. **Send an Invite or Scan a Verification Code**:
   - With both people online, open **Friends → Space Members** and choose **Start Verification**, or let your friend show **My Verification Code** (`chirp://verify`) and scan it via **Scan to Verify**.
   - **Never mix up QR flows**: use **Friends** for other people; **Authorize a New Device** is strictly for adding another device to **your own account**.
2. **Compare All Three 4-Digit Groups (Including Leading Zeros)**:
   - After accepting, both devices complete a 4-packet ML-KEM-1024 commitment exchange to derive three groups in `0000`–`8191` (e.g., `0861` `3480` `5109`).
   - Compare every digit in person or over an independently trusted call, reading leading zeros aloud. Scanning a QR code does not replace digit comparison; cancel immediately if anything differs.
   - Friend verification expires **10 minutes** after initiation. If both peers invite each other simultaneously (`SAS_PEER_BUSY`), refresh invitations and accept the single matching request after checking its ID.
3. **Add a Private Label and Confirm on Both Devices**:
   - Enter a single-line label for that specific device (≤ 64 UTF-8 bytes, e.g., “Alex’s iPhone”). Labels sync encrypted across your own devices and appear inside calls instead of server nicknames.
   - **Both people must tap Confirm** and wait for their encrypted friend tables to save.
4. **Join the Same Room Muted**:
   - Select a room (the default room has ID `friends`), enter any room password, and choose **Join Muted**.
   - Wait for **End-to-end encryption ready**, review the member list and labels, then unmute manually when ready to speak.

<figure class="product-figure">
  <a href="/images/mac-rooms.png" aria-label="Open full-size macOS rooms screenshot"><img src="/images/mac-rooms.png" loading="lazy" alt="Chirp V6 macOS room directory showing sidebar rooms, seagull room cover, member cards, and Join Muted button" /></a>
  <figcaption>macOS room lobby and preview: selecting a room previews current participants; clicking <strong>Join Muted</strong> reserves a slot and negotiates keys.</figcaption>
</figure>

## Step 5: Handling Waiting Room Newcomers

When a third person joins a room where two members are already talking, V6 uses **waiting-room isolation and smooth one-at-a-time admission**:

- **Active Call Continues Uninterrupted**: Existing members keep talking, chatting, transferring files, and rotating keys while the newcomer waits. Waiting devices receive no audio, chat, or attachment keys.
- **Presence Alerts**: When a join request first needs verification, listening members hear two 3-tone chimes and see an amber **Waiting · devices to verify** banner (you can mute alerts for that specific request without hiding the badge).
- **Verify Only Missing Pairs**: Open **Waiting** to see which exact device pairs need verification. Even if you already saved the newcomer, if they lack your device record both sides must complete and save verification.
- **Ordered Admission**: Once all pairs report `trusted`, Go admits one newcomer at a time into a fresh OpenMLS `0x0022` round. After receiving the ordered `switch` event, the newcomer joins the call muted.

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-call.png"><img src="/images/ios-call.png" loading="lazy" alt="iOS light-mode active call showing E2EE ready, muted mic, amber waiting banner, speaking highlight, and per-member volume pills" /></a>
    <figcaption>iOS active call (Light): E2EE ready &amp; amber waiting prompt</figcaption>
  </figure>
  <figure>
    <a href="/images/ios-call-dark.png"><img src="/images/ios-call-dark.png" loading="lazy" alt="iOS dark-mode English active call showing End-to-end encryption ready, Waiting banner, member cards, and bottom call bar" /></a>
    <figcaption>iOS active call (Dark / English): tap any verified card for volume or full fingerprint</figcaption>
  </figure>
</div>

::: info What does “End-to-end encryption ready” mean?
Clients display this status only when the device holds an active round, a valid 3-second media permit, and an active LiveKit media connection. It confirms **your device is ready to send and receive encrypted room traffic**—not that every peer is listening, nor does a speaking ring cryptographically prove who spoke. See [Security Boundaries](/en/reference/security) and [Cryptographic Deniability](/en/reference/deniability).
:::

## Next Steps

- Pair a second device or recover an account with `.chirpkey` v2: [Devices, Pairing & Recovery](/en/guide/devices)
- Send room messages, share files up to 100 MiB, and read 60s rotation details: [Chat, Files & Rotation](/en/guide/chat)
- Test your microphone, switch RNNoise presets, adjust per-member volume, or edit your profile: [Audio & Profile](/en/guide/audio-and-profile)
