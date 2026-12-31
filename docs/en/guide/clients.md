---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Pick the right Chirp build for your device, check OS requirements, and update or reinstall without losing access to your account."
---

# Download and install Chirp

[Get Chirp](https://getchirp.youzifeile.com/#all) · [See the apps](/en/guide/gallery) · [Connect to a site](/en/guide/first-call)

When a friend sends you a `chirp://connect` invite, open it inside the Chirp app. There’s no browser client for calls, and you should never have to paste a connect code or recovery password into a web page.

## Which build do I need? {#platforms}

| Device | Requirements | Download |
| --- | --- | --- |
| [Mac](#mac) | macOS 27 or later on Apple silicon | DMG |
| [iPhone or iPad](#ios) | iOS or iPadOS 27 or later | Check your distribution channel first; an IPA needs signing |
| [Android](#android) | Android 15 or later on 64-bit ARM | APK |
| [Windows](#windows) | Windows 10 1809 (17763) or later, including Windows 11, x64 | EXE |

This guide covers `2027.1.1.B1-beta`: the app shows version `2027.1.1`, build `1`, and the [download page](https://getchirp.youzifeile.com/) combines them as `2027.1.1.1`. Check the download page for what’s currently published for your platform, since some [GitHub releases](https://github.com/YouZiFeiLe/Chirp/releases) include source code only.

## Keep access to your account {#before-uninstall}

::: warning Before you uninstall Chirp
- **Haven’t finished activation yet?** Stay on the device where you registered until first activation completes—even a saved backup can’t recover an account before then.
- **Already activated?** [Pair a spare device](/en/guide/devices#pair) first if you have one handy. If you’re counting on a recovery file instead, double-check that you still have its password and an admin who can [approve your recovery](/en/guide/devices#recover).
- **The only admin?** Sign in on a second device and confirm you can open the admin tools (**Admin** on iPhone or iPad) before touching this install, or you could lock yourself out with nobody left to approve your request.
:::

## Mac {#mac}

Open the DMG, drag Chirp into Applications, and launch it from there. When you connect for the first time, paste the entire invite line into the connection screen and [verify the site before connecting](/en/guide/first-call#connect).

<ClientShot screen="mac-login" alt="Connect to a server on Mac, with controls for pasting a code, scanning and importing an image" caption="Have a saved QR code? Select From Image." />

## iPhone and iPad {#ios}

If you have a store link or testing invite, follow the instructions there. One catch to know upfront: **opening an IPA from the download page won’t install the app**, because the `2027.1.1.1` IPA we checked is unsigned. Ask whoever distributed it how it should be installed on your device.

With [Apple ad hoc distribution](https://developer.apple.com/help/account/provisioning-profiles/create-an-ad-hoc-provisioning-profile/), the distributor registers your device ahead of time and signs the build. If you’re building and installing through Xcode yourself, sign both the main app and its thumbnail extension with the same development team. [Build the Apple clients](/en/development/clients#apple)

## Android {#android}

Grab the `arm64-v8a` APK, confirm its source and version (and optionally check its signature below), then open the file and follow the system install prompts. Before you register, make sure your phone has a screen lock set with a PIN, pattern, or password—you’ll need it when submitting your request.

**Seeing a downgrade or signature conflict error?** Android tracks upgrades using an internal [`versionCode`](https://developer.android.com/studio/publish/versioning), which is `7` for this build. If the copy already on your phone carries a higher value, Android can reject the install even when the new filename looks newer; self-signed local builds also won’t update cleanly to an official package. Check whether your original source has an update first, and if you truly need to uninstall, [make sure you can get back into your account](#before-uninstall) before removing the app.

::: details Verify the APK signature
If you have Android SDK Build Tools installed, open a terminal in the APK’s folder and run [apksigner](https://developer.android.com/tools/apksigner) against the download:

```sh
apksigner verify --verbose --print-certs Chirp-Android-2027.1.1.1-release.apk
```

Confirm the output includes `Verifies` and `Number of signers: 1`, then find the line containing `certificate SHA-256 digest` (skip the `public key` digest). Depending on the tool version, that line may begin with `Signer #1` or `V3.0 Signer`. The Chirp OSF signing certificate for this download has the following fingerprint:

```text
4a95315bcc32340741fa1e229002f484aac14c3dae1e799831d99f9de3cd0700
```

**If verification fails or the fingerprint doesn’t match for this build, stop and check with the distributor.** Keep in mind that this fingerprint identifies the APK signing certificate—when you join a site, you’ll still compare the site’s own root fingerprint with the admin separately.
:::

## Windows {#windows}

Download the x64 installer from the project’s download page. Both .NET and the Windows App SDK are bundled inside, so you don’t need separate runtimes. By default Chirp installs to `%LOCALAPPDATA%\Programs\Chirp` under your user account, though you can choose another folder.

The `2027.1.1.1` installer we checked has no embedded digital signature. If Windows warns about an unknown publisher, pause rather than clicking straight through—verify the download source and file first, and ask the distributor if anything feels off.

::: details Check the SHA-256 digest of this Windows installer
Open PowerShell in the folder with your download and run [Get-FileHash](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash). The digest below matches the file retrieved from the project’s download page on December 31, 2026:

```powershell
(Get-FileHash -Algorithm SHA256 -LiteralPath '.\Chirp-Windows-2027.1.1.1-x64-Setup.exe').Hash
```

```text
43E45E4DEB7D0FB14D2C96D9122D1EE9E6190F1E1EA7DC04850B4C8B8F9AED7B
```

A matching digest confirms you have the exact same file as this sample, though a hash alone can’t prove the publisher’s identity. If it doesn’t match, don’t run the installer—check with the distributor to see whether the file was replaced.
:::

**Uninstalling wipes this PC’s device identities, Chirp Windows Hello key, settings, and cache.** Before reinstalling, [make sure you’ll still have access](#before-uninstall). If you only mean to quit Chirp for now, use the system tray instead. [Closing the window, muting and quitting](/en/clients/windows#tray)

## How do I update? {#updates}

Windows, Android, and direct-download Mac builds check for updates at launch, and the prompt only opens your browser if you click **Open download page**. [What the update check sends](/en/privacy#updates)

**Save any files you want to keep from chat and leave the room before updating. Most updates install cleanly right over the existing app.**

| Platform | Check manually | Install the update |
| --- | --- | --- |
| Windows | System settings → About Chirp → Check for updates | Exit Chirp from the system tray, then run the new installer over the existing copy. |
| Android | Me → About Chirp → Check for updates | Download the new APK from your original source, open it, and select **Update**. If it won’t install, check [version and signature](#android). |
| Mac, direct download | Check for updates in the Chirp menu | Quit with `⌘Q`, then replace Chirp in Applications with the copy from the new DMG. |

iPhone, iPad, and Mac App Store builds skip this endpoint—update store copies through the store, and stick with your original distribution channel for self-signed builds.

If you also run the server, check [when to upgrade the server](/en/hosting/maintenance#upgrade) first. If you’re just here to hang out with friends, you’re ready for [your first call](/en/guide/first-call).
