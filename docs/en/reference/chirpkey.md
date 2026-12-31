---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:21:07+08:00'
description: "Choose between device pairing, account recovery and site renewal. Find the right backup, inspect its fields and check the Go and Rust file formats against each other."
---

# Account and site backups

If you can still sign in on a device, use it to pair the new one. If you’ve lost access to every device, **a regular account must already be activated and enabled** to use `.chirpkey` and its password for recovery. Use `.chirproot` to renew the server’s online certificate. Each file has its own password. Keep personal and site backups separate.

[Switch devices](#compare) · [Find a backup](#find) · [Can’t open it?](#trouble) · [File format](#format)

## Still have a working device? Pair it first {#compare}

Suppose you can sign in on your Mac and you’ve just bought a phone. Authorize the phone from the Mac. You can do that even if you can’t find your backup right now.

| Situation | Next step | What you get |
| --- | --- | --- |
| You can still sign in on one device | [Start pairing on the new device](/en/guide/devices#pair) and compare the digits | A separate device identity and the friend sync key. Pairing doesn’t copy the account root seed or issue another recovery file |
| Activated, enabled account but no usable device | [Request recovery at the original site](/en/guide/devices#recover) with your `.chirpkey` and password | The app issues a certificate for the new device locally. An admin must approve it before sign-in. The sync key lets you retrieve friend records held by the site |
| Registration was approved but never activated | [Sign in on the original device](/en/guide/first-call#activate) | An ordinary account must be activated before recovery. If you’ve lost the device, ask the admin to check the original request and discuss registering again. The files alone can’t activate the account |
| The online certificate is due for renewal | The operator uses `.chirproot` and its passphrase to [renew it](/en/hosting/renewal) | A new online delegation. The site root can’t sign in for a member or approve a recovery |

Friends need to verify **this new device**. Previous messages, calls and temporary files don’t follow you. Signing in ends the old session. [Revoke a lost device separately](/en/guide/devices#revoke).

::: warning If you’re the only administrator
Pair a spare device while you still have access. Sign in on it once and keep it safe. Someone has to approve recovery requests. Having the site root backup doesn’t let you approve your own request.
:::

## Where did the files go? {#find}

**Personal account.** Registration creates an encrypted `.chirpkey` and a random 20-character password. The `.txt` file contains that password in plain text. Check sharing and cloud sync settings before saving. Keep the two items apart after the app checks them.

| Platform | Where to look |
| --- | --- |
| Mac, iPhone and iPad | The folder you chose. Chirp writes both files and reads them back automatically. If a name is taken, both get the same numbered suffix |
| Windows | Documents. If either name is taken, both new files get the same numbered suffix. The app reads both files back and verifies them before submission |
| Android | The two locations you selected. The app tries to read the files back. Select them again if prompted |

Search for `.chirpkey` first. Match the save date, nickname at registration and any numbered suffix to the corresponding `.txt` password file. If you’ve changed your nickname, try the old name too. Android lets you change the suggested filenames, so check what you actually saved.

The [registration guide](/en/guide/first-call#backup) shows the buttons for each platform. After verification, let the five-second countdown finish and submit your request. File names can reveal your nickname. The identity used for everyday sign-in has no account root seed, so you can’t export the original backup again later.

**Site root.** The default quick deployment temporarily puts `server-root.chirproot` and `root-password.txt` in `/data/chirp/root-backup/`. The first file is encrypted. The second contains the passphrase in plain text. [Retrieve and check both files](/en/hosting/#backup), store them separately and remove the temporary copies from the server. If you ran `chirp init` manually, check the `--root` path. Without that option, the file is `server-root.chirproot` in the directory where the command ran. You supply the passphrase yourself. Manual initialization does not write `root-password.txt`.

## Why won’t the file open? {#trouble}

- **The domain hasn’t changed.** Ask the admin to check the site ID. Initializing from scratch on a new machine can put a different site at the same address. A routine online certificate renewal leaves your account backup usable.
- **You registered more than once on the same day.** If the app asks you to change your nickname, editing the original request preserves the backup. Starting a new registration creates a different identity. Find the file and password for the approved request.
- **You can select the file but the app can’t read it.** Finish downloading it from cloud storage and check permissions. Enter the password exactly, without a trailing line break. Keep both the file and the password private.
- **One of the two items is missing.** [Protect any device that can still sign in](/en/guide/devices#missing). Without pairing or a complete backup, an admin can’t recreate your identity. Restoring a whole site also requires the [database and issuance records](/en/hosting/maintenance#three-histories).

## File format and interoperability {#format}

<ChirpKeyLayoutDiagram />

Switch between the two files to compare the last field on the same scale. The header takes additional space and varies with the site address. After decryption, each block represents 32 bytes. Read the blocks from left to right or top to bottom.

```text
header = [2, kind, sid, origin, salt, nonce]
file   = CBOR([2, kind, sid, origin, salt, nonce, ciphertext_with_tag])
```

The file is a seven-item [deterministically encoded CBOR array](https://www.rfc-editor.org/rfc/rfc8949.html#section-4.2). The header is an array of the first six items. The version is an integer, `kind` and `origin` are text, and the remaining fields are byte strings.

| Field | Format version 2 |
| --- | --- |
| Purpose and site | `kind` is `chirpkey` or `chirproot`. The 32-byte site ID (`sid`) and the original HTTPS address (`origin`) must both match. The header has no independently trusted root fingerprint |
| Password and derivation | The codec accepts 16 to 1024 bytes. Each file has a random 16-byte salt. [Argon2id](https://www.rfc-editor.org/rfc/rfc9106.html#section-4) uses 64 MiB, three passes and four lanes for a 32-byte output |
| Encryption | AES-256-GCM uses a random 12-byte `nonce`. Associated data is the separately encoded `CBOR(header)`. The ciphertext and 16-byte tag total 112 bytes for an account or 48 bytes for a site root |
| App file limits | Personal recovery files must be nonempty and at most 4096 bytes. [Apple](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/RecoveryFile.swift) checks for a regular file. [Windows](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Enrollment.cs) and [Android](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/LocalDocuments.kt) also limit reads |

To check that [Go](https://github.com/YouZiFeiLe/Chirp/blob/main/internal/identity/recovery.go) and [Rust](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/src/recovery.rs) can read each other’s files, prepare the [build tools](/en/development/building#tests) and run this [test](https://github.com/YouZiFeiLe/Chirp/blob/main/scripts/identity-vectors/interop_test.go) at the project root. It checks both formats in both directions using only test data.

```sh
sh scripts/go.sh test -v -count=1 \
  -run '^TestNativeInterop$/^RecoveryBothDirections$' \
  ./scripts/identity-vectors
```

Look for `--- PASS: TestNativeInterop/RecoveryBothDirections` in the output.
