---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: Connect with chirp://connect, save your .chirpkey and auto-generated 20-char recovery password, confirm activation after approval, auto-join a room with default mic ON, and complete in-room PQ-SAS verification anytime.
---

# Your First Call

In Chirp V6, **registration, sign-in, approval, voice rooms, and friend verification all happen inside native clients** (no browser sign-in or legacy Passkeys). Each room holds up to **10 people** including waiting newcomers, and each account keeps one active login at a time—to test a call with a friend, use **two separate accounts** on the same site.

Before starting, ask your site administrator for two things:

1. **Server Connection Link**: A full line starting with `chirp://connect?v=6&…`, or its QR code.
2. **Independent Verification Channel**: A separate trusted channel to verify the site root fingerprint and share your registration Request ID and full device fingerprint.

<VerificationFlowDiagram />

## Step 1: Connect Using `chirp://connect`

Open the client’s connection screen and choose whichever input matches what your admin sent:

- **Paste or Type Connection Link**: Tap **Paste** inside the input field or enter the full `chirp://connect?v=6&…` line, then click **Next** (macOS) or press Enter; opening a system link directly also works.
- **Scan QR Code**: Grant camera access and scan the QR code (Android also supports inverted QR codes).
- **Import from Image**: Pick an image containing a single QR code (Apple limits images to ≤ 8 MiB and ≤ 4,096 px per side). The top-right gear opens pre-login settings.

<figure class="product-figure">
  <a href="/images/mac-connect.png" aria-label="Open full macOS connect screenshot"><img src="/images/mac-connect.png" loading="lazy" alt="Chirp V6 macOS Connect to Server screen showing seagull artwork, connection link input with Paste button, Scan QR Code, Import from Image, and top-right Settings" /></a>
  <figcaption>macOS “Connect to Server” screen: paste a <code>chirp://connect</code> link, scan a QR code, or import an image.</figcaption>
</figure>

On the confirmation screen, inspect the public HTTPS origin, expand **Verify Server Root Fingerprint**, and verify the case-sensitive Base64URL `root=` string with your admin out-of-band before tapping **Confirm & Connect**.

::: warning Site Identity Changed or Generation Rolled Back?
Once the inner PQ tunnel locks `chirp-room-security-v1`, your device permanently pins the site ID (`sid`), root fingerprint, and highest seen online generation per host and port. If a future mismatch alert appears, **stop immediately, keep local records intact**, and verify out-of-band with your admin.
:::

## Step 2: Register, Save `.chirpkey` & Auto-Generated 20-Char Password

Choose **Register New Account** (if the screen defaults to an existing saved account, expand “Other Sign-In Options” first):

<figure class="product-figure">
  <a href="/images/mac-register.png" aria-label="Open full macOS registration screenshot"><img src="/images/mac-register.png" loading="lazy" alt="Chirp V6 macOS Register New Account screen showing the 3-step bar (Profile, Save & Verify, Submit) and notice about auto-generated recovery file and 20-char password" /></a>
  <figcaption>Registration follows three steps—profile, recovery backup & read-back verification, and approval submission.</figcaption>
</figure>

1. **Pick a Display Name**: Choose a single-line nickname (1–80 chars; reserved words like `admin` and URLs are rejected).
2. **Save `.chirpkey` and the Auto-Generated 20-Char Password Separately**:
   - The client automatically generates a high-entropy **20-character random recovery password** and seals your `.chirpkey` file—no need to invent a passphrase by hand.
   - **Apple & Android**: Export `.chirpkey` and the plaintext recovery password `.txt` separately via the system file picker. **Windows**: Chirp automatically writes both to your `Documents` folder (`Windows_<nickname>_YYYYMMDD.chirpkey` / `.txt`). Move them to **two separate safe places** (e.g., a password manager and offline storage) and check for cloud-sync copies.
3. **Read-Back Verification + 5-Second Countdown**:
   - Complete the byte-for-byte read-back decryption check confirming your `.chirpkey` matches the newly generated account keys.
   - Wait for the **5-second confirmation countdown**, tap **Submit Application**, and unlock via Face ID / Touch ID / OS credentials.
   - On the “Application Submitted” screen, click the `ⓘ` button next to your account to open **Identity Details**, and privately share the **64-char Request ID** and **96-char Device Fingerprint** with your admin. Never publish your Request ID, and **never send `.chirpkey` or your 20-char password to anyone—including your admin**.

<figure class="product-figure">
  <a href="/images/mac-receipt.png" aria-label="Open full macOS identity details screenshot"><img src="/images/mac-receipt.png" loading="lazy" alt="Chirp V6 macOS Identity Details modal displaying 8-char grouped Request ID, 96-hex Device Fingerprint, Account ID, and Device ID with Copy and Share buttons" /></a>
  <figcaption>Identity Details modal (via <code>ⓘ</code>): long hex IDs are visually grouped in 8-character blocks while copying as unbroken strings.</figcaption>
</figure>

::: tip Buttons Disabled? Check Network Time Sync
V6 enforces [NTP](https://en.wikipedia.org/wiki/Network_Time_Protocol) clock verification (`123/UDP` against `time.windows.com`, `ntp.aliyun.com`, and `time.cloudflare.com`) before sign-in and pairing. If your clock drifts more than **2 seconds** or UDP 123 is blocked, enable automatic OS date & time and retry.
:::

## Step 3: Confirm & Activate on the Original Device After Approval

Once your admin approves the application under **Space Management → Approvals** (or runs `chirp admin bootstrap` for the first admin):

- Return to the **exact same device that submitted the application** and tap **Check Status**.
- Across all four platforms (Apple, Windows, Android), once approved and clock-synced, the app opens the **Login Confirmation** view directly—verify the server origin, nickname, and device fingerprint, then tap **Activate & Sign In** (or **Sign in later** to keep the approval pending; automatic sign-in is enabled by default on new identities and can be toggled off here).
- The client finishes activation, signs in, verifies `/me`, and validates the site’s authorization directory before opening the room lobby.

<figure class="product-figure">
  <a href="/images/mac-approved.png" aria-label="Open full macOS approved login confirmation screenshot"><img src="/images/mac-approved.png" loading="lazy" alt="Chirp V6 macOS Application Approved screen with seagull holding a golden key and the Activate & Sign In button" /></a>
  <figcaption>Approved login confirmation: review your identity and click “Activate & Sign In” to finish first-time activation.</figcaption>
</figure>

::: danger Do Not Reinstall or Wipe Before Activation Completes
Approval and first activation are two separate steps: never reinstall, wipe local credentials, or try `.chirpkey` recovery before your first sign-in succeeds (recovery only works on already-activated accounts). If the network dropped during submission, check status first—resubmit only if the server confirms no request was received.
:::

## Step 4: Join a Room Directly (No Pre-Call Friend Add Needed)

Under `chirp-room-security-v1`, **you no longer need to scan out-of-room friend QR codes or wait for manual admission before talking**. Any authorized, unbanned device can join a room directly:

<figure class="product-figure">
  <a href="/images/mac-rooms.png" aria-label="Open full macOS lobby screenshot"><img src="/images/mac-rooms.png" loading="lazy" alt="Chirp V6 macOS room lobby showing sidebar room list with search icon, lighthouse cover, 10-segment capacity bar, active members, and Join Room button" /></a>
  <figcaption>macOS room lobby and preview: browse all rooms in the sidebar (press <code>⇧⌘F</code> to search by room or member), inspect the 10-slot bar, then join.</figcaption>
</figure>

1. **Select the Room**: The default lobby room ID is `friends`; enter the room password if locked.
2. **Tap “Join Room” (Microphone ON by Default)**:
   - Your device reserves a slot (up to 10 total including waiting), confirms eligibility, and stages into the room without interrupting ongoing calls or chats.
   - **Default Mic ON & Cancel Mic**: Joining requests microphone ON by default; while connecting, tap **Cancel Mic** if you prefer entering muted (denying mic permission still lets you listen).
   - **Trust-on-First-Build ([TOFU](https://en.wikipedia.org/wiki/Trust_on_first_use))**: Once local OpenMLS `0x0022` group build passes, your device pins newly encountered legitimate peers locally (`seen`) and opens the encrypted call.

## Step 5: Room Security Levels & In-Room PQ-SAS Verification

Even before manual short-code comparison, **every voice frame, message, and file is already fully post-quantum end-to-end encrypted**. The top banner clearly shows your **Room Security Level**:

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-rooms.png"><img src="/images/ios-rooms.png" loading="lazy" alt="iPhone room lobby showing the default room lighthouse card, 10-segment capacity bar, other rooms, and four bottom navigation tabs" /></a>
    <figcaption>iPhone Room Lobby: clean headerless layout showing 10-slot occupancy, locks, and members</figcaption>
  </figure>
  <figure>
    <a href="/images/ios-sas.png"><img src="/images/ios-sas.png" loading="lazy" alt="iPhone in-room PQ-SAS verification showing three 4-digit security code groups 0892 7316 2450, Android platform badge, private note field, and 9:59 countdown" /></a>
    <figcaption>In-room PQ-SAS 3×4-digit comparison, platform badge, and account private note</figcaption>
  </figure>
</div>

| Top Banner | Meaning | Recommended Action |
| --- | --- | --- |
| **Security Level Ready (Green)** | All `N(N-1)/2` device pairs in the room are bidirectionally verified with fresh encrypted reports | Talk freely—every endpoint in the room has been human-verified |
| **Security Level Restricted (Amber)** | Fully end-to-end encrypted and usable, but at least one device pair is not yet manually verified | Check the member list before sensitive topics and verify peers inside the room |
| **Checking Verification Status** | Fresh room entry or brief network jitter awaiting encrypted trust boxes | Resolves automatically within moments |

### Running In-Room PQ-SAS Verification

1. Inside the room, tap an unverified member’s card or **View Security Status** to invite that device (out-of-room verify QR codes and member search have been removed; on Windows, incoming invites appear as a yellow envelope next to the rotation ring).
2. Once accepted, both devices run 4-packet ML-KEM-1024 commitment PQ-SAS and display **three 4-digit numbers (`0000`–`8191`)**—read them aloud including leading zeros.
3. Optionally add a **1–80 character account-level private note** (shared across all verified devices of that account and encrypted-synced to your other devices), then both sides tap **Confirm Match**.
4. Once every pair in the room is bidirectionally verified, the banner turns green (**Security Level Ready**) and plays a recovery chime.

### Downgrade Warnings, Local Remove Trust & Blacklist

- **Bilingual Downgrade Warning & `300 ms` Uplink Hold**: If a green Fully Verified room drops to Restricted (an unverified device joins or someone removes trust), clients play a language-matched warning chime (replacing the regular join chime) and **hold microphone uplink up to `300 ms`** until playback begins, fails, or times out.
- **No Call Interruption on Mismatch or Local Untrust**: A digit mismatch only fails that SAS attempt without disrupting the call. **Remove Trust** is strictly local (hides the note and drops the room to Restricted without disconnecting), and you can re-verify anytime.
- **Read-Only Blacklist**: Permanently banned accounts and revoked devices appear in the read-only Blacklist and are permanently blocked from new rounds.

<div class="phone-gallery">
  <figure>
    <a href="/images/ios-call-limited.png"><img src="/images/ios-call-limited.png" loading="lazy" alt="iPhone active call showing amber Security Level Restricted banner, unverified peer card, and equal-width bottom call controls" /></a>
    <figcaption>Security Level Restricted: E2EE is active, with unverified devices clearly flagged</figcaption>
  </figure>
  <figure>
    <a href="/images/ios-call.png"><img src="/images/ios-call.png" loading="lazy" alt="iPhone light mode active call showing green Security Level Ready banner, speaking halo, platform badges, and four equal-width bottom call controls" /></a>
    <figcaption>Security Level Ready: all pairs verified, with Mic, Output, Chat, and Leave in the bottom bar</figcaption>
  </figure>
</div>

## Next Guides

- Pair a second device, recover with `.chirpkey`, or self-delete your account on any platform: [Device Pairing, Recovery & Account Deletion](/en/guide/devices)
- Send encrypted chat, directly share photos/files up to 100 MiB, and read seamless rotation details: [Chat, Files & Key Rotation](/en/guide/chat)
- Test your mic, tune RNNoise presets, check platform lock-screen/call rules, and edit profiles: [Audio & Profile](/en/guide/audio-and-profile)
