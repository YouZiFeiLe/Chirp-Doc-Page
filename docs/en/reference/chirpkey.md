---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Distinguish device pairing, account recovery, and site renewal, locate and troubleshoot .chirpkey and .chirproot backups, and inspect the Format v2 layout and Go/Rust interop test."
---

# Account and site backups

Whenever you still have a device that can sign in, pairing is the fastest way to move onto a new one. Only when every existing device is gone do you need a recovery file—and for **a regular account, it must already be activated and enabled** before you can request recovery with `.chirpkey` and its password. Site operators use `.chirproot` separately to renew the server’s online certificate. Because each backup has its own password and blast radius, even administrators should store personal account backups and site root backups apart.

[Switch devices](#compare) · [Find a backup](#find) · [Can’t open it?](#trouble) · [File format](#format)

## Still have a working device? Pair it first {#compare}

Suppose your Mac can still sign in to Chirp and you want to bring your account over to a new phone. Simply authorize the phone from the Mac—even if you cannot lay hands on your `.chirpkey` backup right now, pairing gets the new device online cleanly.

| Situation | Next step | What you get |
| --- | --- | --- |
| You can still sign in on at least one device | [Start pairing on the new device](/en/guide/devices#pair) and compare the verification digits | A fresh device identity plus your friend sync key. Pairing never copies the account root seed or issues a new recovery file |
| Activated, enabled account with no usable devices left | [Request recovery at the original site](/en/guide/devices#recover) with your `.chirpkey` and password | The app signs a new device certificate locally; once an admin approves it, you can sign in and use the sync key to retrieve friend records stored on the site |
| Registration was approved, but never activated | [Return to the registering device for first sign-in](/en/guide/first-call#activate) | Regular accounts must be activated before they are eligible for recovery. If the original device is lost, ask an admin to review the original request and plan a fresh registration; backup files alone cannot complete activation |
| The server’s online certificate is due for renewal | The operator uses `.chirproot` and its passphrase to [renew the delegation](/en/hosting/renewal) | A freshly signed online delegation. The site root cannot sign in as a member or approve recovery requests |

After switching devices, friends will need to verify **this new device**, while older messages, calls, and temporary attachments stay behind on the old hardware. Signing in on the new device ends any active session on the old one; if the previous device is missing, remember to [revoke it separately](/en/guide/devices#revoke).

::: warning If you’re the only administrator
While your primary device still works, pair a spare device, sign in on it once, and store it safely. Every account recovery request requires approval from an active administrator session—holding the `.chirproot` site backup does not allow you to approve your own recovery.
:::

## Where did the files go? {#find}

**Personal account backups** are created during registration as a matched pair: an encrypted `.chirpkey` file and a random 20-character recovery password stored in plain text inside a `.txt` file. Before saving them, verify that the destination folder is neither shared with others nor silently synced to a public cloud drive. Once the app finishes reading them back, separate the file and the password into different safe locations.

| Platform | Where they were first saved |
| --- | --- |
| Mac, iPhone, and iPad | The folder you picked. Chirp writes both files and verifies them automatically; if a filename already exists, both files receive the same numbered suffix |
| Windows | Your system Documents folder. On a name collision, both new files receive the same numbered suffix, and the app verifies both files by reading them back before enabling submission |
| Android | The two destinations you selected during setup. The app tries to read both back and prompts you to reselect them if system permissions block access |

When hunting for an older backup, search for `.chirpkey` first, then match the save timestamp, your nickname at registration, and any trailing numeric suffix to find its companion `.txt` password file. If you have renamed your account since registering, check the earlier nickname as well. On Android, the save picker lets you rename the suggested files, so look for the exact names you chose.

The [registration guide](/en/guide/first-call#backup) lists the exact prompts for each platform. Once verification succeeds, let the five-second countdown complete before submitting. Keep in mind that filenames can include your nickname—and because an everyday signed-in device never holds the account root seed, you cannot re-export your original backup later.

**Site root backups** created by the default quick deployment land temporarily in `/data/chirp/root-backup/` as the encrypted `server-root.chirproot` and the plain-text `root-password.txt`. After you [retrieve, verify, and store both files separately](/en/hosting/#backup), delete those temporary copies from the server. If you initialized the site manually with `chirp init`, look at the path passed to `--root` (or `server-root.chirproot` in the working directory where the command ran if `--root` was omitted). Manual initialization takes your passphrase directly and never writes `root-password.txt`.

## Why won’t the file open? {#trouble}

- **The domain looks identical to last week.** Ask the operator to verify the site ID (`sid`). Re-initializing a server from scratch during a migration creates a brand-new site even behind the same domain name. By contrast, routine online certificate renewal on the original site leaves personal backups completely unaffected.
- **You registered more than once on the same day.** When the app asks you to change a taken nickname, editing the original request keeps the same backup valid. Starting over with a brand-new registration generates a separate identity, so make sure you pair the exact file and password belonging to the approved request.
- **You can pick the file, yet the app cannot read it.** Ensure your cloud drive has downloaded the full file locally rather than leaving a placeholder, then check file permissions. Enter the recovery password verbatim with no trailing newline, and never send your `.chirpkey` file or password to an administrator for inspection.
- **Either the file or the password is missing.** Start by [protecting any device that can still sign in](/en/guide/devices#missing). Without an active device to pair from or a complete backup pair, an administrator cannot reconstruct your identity. Restoring an entire site likewise requires the [database and issuance records](/en/hosting/maintenance#three-histories) alongside the site root backup.

## File format and interoperability {#format}

<ChirpKeyLayoutDiagram />

Toggle between the two backup types to compare the final encrypted field at the same scale. The unencrypted header adds extra bytes whose total size varies with the site’s HTTPS origin. After decryption, each visual block represents 32 bytes concatenated left to right or top to bottom.

```text
header = [2, kind, sid, origin, salt, nonce]
file   = CBOR([2, kind, sid, origin, salt, nonce, ciphertext_with_tag])
```

A Format v2 backup is a seven-element [deterministically encoded CBOR array](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2) whose first six elements form the `header` array. The format version is the integer `2`, `kind` and `origin` are text strings, and the remaining elements are byte strings. Binding the serialized header directly as authenticated data ensures that any tampering with site metadata or KDF parameters fails decryption outright.

| Component | Format version 2 specification |
| --- | --- |
| Purpose and site binding | `kind` is `chirpkey` or `chirproot`; the 32-byte site ID (`sid`) and original HTTPS `origin` must both match the target site. The header carries no independently trusted root fingerprint |
| Passphrase and key derivation | The codec accepts passphrases from 16 to 1,024 bytes. Each file generates a fresh random 16-byte salt and derives a 32-byte key via [Argon2id](https://www.rfc-editor.org/rfc/rfc9106.html#section-4) using 64 MiB memory, three passes, and four lanes |
| Authenticated encryption | AES-256-GCM with a random 12-byte `nonce` and separately encoded `CBOR(header)` as associated data (AAD). The final element combines ciphertext and a 16-byte authentication tag, totaling 112 bytes for an account backup or 48 bytes for a site root |
| Client read bounds | Personal recovery files must be nonempty and at most 4,096 bytes. [Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RecoveryFile.swift) verifies a regular file, and [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Enrollment.cs) and [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/LocalDocuments.kt) enforce the read limit as well |

To confirm that the [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) and [Rust](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/recovery.rs) implementations read and write each other’s backups identically, prepare the [build tools](/en/development/building#tests) and run the [interoperability test](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) from the repository root. It exercises both backup kinds in both directions using built-in test vectors only:

```sh
sh scripts/go.sh test -v -count=1 \
  -run '^TestNativeInterop$/^RecoveryBothDirections$' \
  ./scripts/identity-vectors
```

Verify that the output includes `--- PASS: TestNativeInterop/RecoveryBothDirections`.
