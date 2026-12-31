---
createdAt: '2026-12-31T23:07:34+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Candid engineering trade-offs behind Chirp V6: single active login per account, O(N²) pairwise SAS scaling, SFU upload savings vs. UDP reachability, file audience snapshots and ephemeral rooms."
---

<script setup>
import PairCount from '../../.vitepress/theme/components/PairCount.vue'
</script>

# Why does Chirp work this way?

You just spun up your own site and grab both your phone and laptop to run an echo test. The moment you sign in on the laptop, your phone gets signed out.

That is the first deliberate trade-off most operators hit: **an account can register multiple devices, yet only one device holds an active session at a time.** Enforcing a single active login eliminates multi-endpoint voice state sync, duplicate room-slot consumption and split ratchet forks. For a live two-way test, invite a second person to register their own account; to test your mic solo, [local loopback playback](/en/guide/audio-and-profile#test) is much faster.

[Switching devices](#identity) · [How many pairs?](#pairs) · [Joining mid-call](#call) · [Photos](#files) · [Running a site](#admin) · [Follow the changes](#history)

## What should come with you to another device? {#identity}

Suppose your phone is mid-call when you wake your laptop just to answer an email—having background auto-login hijack the session and drop your call would be infuriating. Chirp therefore splits silent background sign-in from explicit takeover: automatic sign-in yields to an active call on another device, whereas explicitly choosing **Continue** (as on [Windows](/en/clients/windows#hello)) intentionally pulls the session over and ends the phone’s call.

Device migration enforces an equally crisp trust boundary. Moving to a new phone should carry over the private notes *you* wrote about friends, but you should **never get to force your friends’ devices to trust your new hardware automatically**. The 32-byte sync key therefore migrates your encrypted trust store cleanly, while every peer still verifies your new phone on its own terms.

[Pair your own device](/en/guide/devices#pair) · [Login conditions](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/store/login.go) · [Friend verification and sync](/en/reference/identity-and-pki#sync)

### Do I need an invitation, approval and verification? {#checks}

| Who decides | Question | When |
| --- | --- | --- |
| The person receiving the invitation | Is this the site my friend meant? | At first connection, check the address and root fingerprint |
| The administrator | Did the person I spoke to submit this request? | At registration or recovery, compare the request ID and full device fingerprint |
| Two people in a call | Do I recognize this device? | Once both have joined, [compare three groups of digits](/en/guide/rooms-and-friends#verify) in person or over another trusted channel |

Each gate guards a different trust boundary and none can substitute for another—yet routine workflows avoid unnecessary friction: keeping an authorized old device lets [self-pairing](/en/guide/devices#pair) bypass administrator re-approval, previously verified devices never need repeat comparisons across calls, and newcomers can say hello immediately while private topics wait for verification.

## Ten people meet for the first time. How many checks? {#pairs}

Watch how pairwise verification scales in practice. Assuming one device per person, drag the slider from two up to ten; then leave it at ten and toggle **One newcomer**, where nine regulars already trust one another and only device 1 is new.

<PairCount />

Dashed lines mark pairs still awaiting confirmation; solid lines appear once both devices save their check and the room receives valid reports from both sides. Ten complete strangers create `C(10, 2) = 45` total pairs, yet **your personal workload is only the other nine peers**—and welcoming one newcomer into nine already-verified friends adds just nine pairs total. One rule never bends: you cannot vouch for whether two other friends recognize each other’s devices.

Blocking audio until every pair in the room finishes verifying would let one slow pair freeze nine people outside the door. Chirp instead decouples **site-authorized eligibility** from **human short-code verification**: authorized devices connect and talk right away while the UI exposes exactly which pairs remain unverified—letting calls start promptly while keeping new arrivals impossible to miss.

[What 2/3 and 3/3 mean](/en/guide/rooms-and-friends#pairs) · [Who sees verification relationships?](/en/reference/security#visibility)

## How can people keep talking while I join? {#call}

Two friends are already deep in conversation when you tap **Join room** and enter the queue. Once your turn comes and devices confirm mutual eligibility, all three endpoints assemble the next OpenMLS round in the background. You cannot hear the ongoing call yet, and the two existing members keep talking uninterrupted while their permits and authorization remain valid—until every device validates the new roster and keys, confirms back to Go, and switches in lockstep on `switch`.

**A departure flips priorities immediately.** Now the overriding requirement is ensuring the very next spoken syllable never reaches the departing device. The old round halts at once, remaining members rebuild from scratch, and removal carries zero grace period (0 ms)—making a brief audio pause more likely in exchange for clean exclusion.

Even with an unchanged roster, rooms rotate keys every 60 seconds. Waiting for an old permit to expire before negotiating its successor would let ordinary network jitter swallow half a word; Chirp stages the next round roughly 12 seconds ahead and piggybacks the first permit onto `switch` whenever timing permits, while receivers still verify each frame’s exact round ownership. [Follow the 60-second timeline](/en/reference/e2ee-v6#rotation)

### Does my phone upload nine copies in a ten-person room? {#media}

**Just one.** LiveKit acts as an SFU, fanning out a single end-to-end encrypted Opus stream to all nine subscribers—slashing your phone’s upload bandwidth by nearly 90% and moving fan-out load to the server. The trade-off is equally clear: the web page can load and login can succeed, yet a blocked UDP media port leaves the call completely silent. [Estimate extra bandwidth](/en/reference/e2ee-v6#bandwidth) · [Check the ports](/en/hosting/operations#ports)

## The birthday guest arrives halfway through an upload {#files}

You are sending a friend a photo of the birthday cake when the guest of honor suddenly walks into the room—did you just spoil the surprise?

That hinges strictly on **who was formally admitted at the instant the server reserved space for the transfer**. Unverified admitted members count; anyone still waiting in queue does not. If only you and your accomplice were admitted at reservation time, the birthday guest joining a moment later receives neither the encrypted descriptor nor the file key.

**Selecting an attachment starts sending right away, so inspect the roster before opening the picker.** If the guest slips in while you are browsing photos and the app halts the send with a roster-change warning, treat that interruption as a deliberate safety brake—decide whether they should see it before reselecting.

When a photo includes a thumbnail, the preview and random file key travel ahead inside encrypted chat while the original ships in 1 MiB ciphertext chunks over HTTPS, enabling resumable transfers without head-of-line blocking chat. Conversely, seeing a thumbnail never guarantees the original is cached yet, and an original recipient who leaves and rejoins gets a fresh entry ID that cannot claim the prior transfer—so always check the new roster before resending.

[Save a photo](/en/guide/chat#save) · [Recipient selection](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/group/hub.go#L909) · [Resuming and receipts](/en/reference/attachments#resume)

### What about chat history? {#history-in-room}

Chirp rooms are built for people present together right now: latecomers never receive backscroll, and the server holds no cloud transcript after you leave. Whenever a group wants to keep notes or files from a session, agree explicitly and save them locally before exiting—while keeping in mind that other participants can retain copies too. [What a message tag establishes](/en/reference/deniability)

## What does running a site involve over time? {#admin}

Prebuilt container images shrink first-day setup to a handful of steps, but operating a site responsibly over months means safeguarding the offline site root, vetting applications carefully, renewing online keys every year and testing restores before you need them.

**Day one**

1. On the server, [set up and start the site](/en/hosting/). Move the site root backup offline and [generate an invite](/en/hosting/verification#invite).
2. In your app, open the invite, save the account recovery file and password, then [submit your registration](/en/hosting/verification#apply). Copy the request ID and full device fingerprint.
3. Check both on the server and [approve the first administrator](/en/hosting/verification#bootstrap).
4. [Activate and sign in](/en/hosting/verification#activate) on the original device. Pair a spare device and try signing in on it.

**After setup**

- **Day to day.** Verify applicants over a trusted out-of-band channel before approving. The offline site root signs online site credentials; it can never replace a member’s lost account backup.
- **Renewing or moving.** [Track annual expiry dates](/en/hosting/renewal#dates) ahead of time, and cross-check [all three anti-rollback histories](/en/hosting/maintenance#three-histories) before restoring any backup—an older database can boot cleanly while silently erasing yesterday’s device revocation.

## Follow the changes in the code {#history}

Below are key **public repository commits** from December 2026 (dated by public push). Follow any commit link to trace how these design trade-offs landed in production code:

| Public commit | What it means today |
| --- | --- |
| [Dec 18 · Room admission](https://github.com/YouZiFeiLe/Chirp/commit/e4afbe233ea35c73a95434ee4bb414de9852b227) | The app separates eligibility from personal verification. You can talk and then see which pairs still need to check each other |
| [Dec 21 · Same-roster rotation](https://github.com/YouZiFeiLe/Chirp/commit/a8513abee96b481d300111a73d11213a1dd12b88) and [Dec 23 · Apple integration](https://github.com/YouZiFeiLe/Chirp/commit/89bad52f0b47b71bafb6229565014e6b63ea41ac) | During a routine rotation, devices try to carry verification status and the first permit into the new round. When membership or authorization changes, devices recheck access automatically. Previously verified devices need no repeat comparison just because someone joined. Check new devices separately |
| [Dec 30 · Windows login and tray](https://github.com/YouZiFeiLe/Chirp/commit/04be6128c9637a5ea59582409cc5a06c0572a22c) | Automatic login and deliberate switching are separate choices. Closing to the tray leaves your microphone as it was. Mute it first if you want to go quiet |
| [Dec 31 · Apple registration and authorization](https://github.com/YouZiFeiLe/Chirp/commit/bd942d81dc963e23e39f836d36c13e93f9d3fca5) | Pick one folder for both backup files and let the app read them back. When a former contact deletes an account, a new device cross-checks the authorization directory and member list |

Beta focuses on reducing breaking changes, yet before every upgrade you should still review [which clients and services need updating together](/en/changelog/2027-01-01-b1-beta).
