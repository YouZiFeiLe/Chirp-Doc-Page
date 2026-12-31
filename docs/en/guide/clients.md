---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T01:22:45+08:00'
description: "Choose a Chirp download, check OS requirements and avoid losing access when you update, switch packages or reinstall."
---

# Download and install Chirp

[Get Chirp](https://getchirp.youzifeile.com/#all) · [See the apps](/en/guide/gallery) · [Connect to a site](/en/guide/first-call)

Open your friend’s `chirp://connect` invite in the app. There’s no browser calling client. You won’t need to enter the code or a recovery password on a website.

## Which build do I need? {#platforms}

| Device | Requirements | Download |
| --- | --- | --- |
| [Mac](#mac) | macOS 27 or later on Apple silicon | DMG |
| [iPhone or iPad](#ios) | iOS or iPadOS 27 or later | Check your distribution channel first. An IPA needs signing |
| [Android](#android) | Android 15 or later on 64-bit ARM | APK |
| [Windows](#windows) | Windows 10 1809 (17763) or later, including Windows 11, x64 | EXE |

For `2027.1.1.B1-beta` the app version is `2027.1.1`, build `1`. The [download page](https://getchirp.youzifeile.com/) lists them together as `2027.1.1.1`. Check which build is available for your platform there. Some [GitHub releases](https://github.com/YouZiFeiLe/Chirp/releases) contain source code only.

## Keep access to your account {#before-uninstall}

::: warning Before you uninstall Chirp
- **Haven’t finished activation yet?** Finish activation on the device where you registered. Recovery won’t work until then, even with a backup.
- **Already activated?** [Pair a spare device](/en/guide/devices#pair) first if you can. If you’re relying on a recovery file, check that you have its password and an admin who can [approve your recovery](/en/guide/devices#recover).
- **The only admin?** Sign in on another device and open the admin tools there. Look for **Admin** on iPhone or iPad. Otherwise you could end up with nobody to approve your request.
:::

## Mac {#mac}

Open the DMG, drag Chirp into Applications and launch it from there. Paste the whole invite into the connection screen. [Verify the site before connecting](/en/guide/first-call#connect)

<ClientShot screen="mac-login" alt="Connect to a server on Mac, with controls for pasting a code, scanning and importing an image" caption="Have a saved QR code? Select From Image." />

## iPhone and iPad {#ios}

If you have a store link or a testing invitation, follow the instructions there. **Opening an IPA from the download page won’t install the app.** The `2027.1.1.1` IPA we checked was unsigned. Ask the distributor how to install it on your device.

For [Apple ad hoc distribution](https://developer.apple.com/help/account/provisioning-profiles/create-an-ad-hoc-provisioning-profile/), the distributor registers your device in advance and signs the app. If you’re installing through Xcode, use the same team to sign the app and its thumbnail extension. [Build the Apple clients](/en/development/clients#apple)

## Android {#android}

Download the `arm64-v8a` APK. Check its source and version. You can also verify its signature as shown below. Once you’re satisfied, open the file and follow the prompts. Set a screen lock with a PIN, pattern or password before registering. You’ll need it to submit the request.

**Downgrade or signature error?** Android uses [`versionCode`](https://developer.android.com/studio/publish/versioning) to order builds. This build uses `7`. If the installed build has a higher value, Android can reject the update despite the newer date. A local build signed with your own key may also prevent an in-place update. Look for an update from your original source. If you need to uninstall, [make sure you can get back into your account](#before-uninstall) first.

::: details Verify the APK signature
If you have Android SDK Build Tools, open a terminal in the APK’s folder. Run [apksigner](https://developer.android.com/tools/apksigner) on the downloaded file.

```sh
apksigner verify --verbose --print-certs Chirp-Android-2027.1.1.1-release.apk
```

Look for `Verifies` and `Number of signers: 1`. Find the line containing `certificate SHA-256 digest`. Skip the public key digest. Depending on the tool version, the line may start with `Signer #1` or `V3.0 Signer`. The Chirp OSF signing certificate for this download has the following fingerprint.

```text
4a95315bcc32340741fa1e229002f484aac14c3dae1e799831d99f9de3cd0700
```

**If verification fails or the fingerprint differs for this build, stop and check with the distributor.** This fingerprint identifies the APK certificate. When joining a site, separately check the site’s root fingerprint with the admin.
:::

## Windows {#windows}

Get the x64 installer from the project’s download page. It includes .NET and the Windows App SDK. The default folder is `%LOCALAPPDATA%\Programs\Chirp` under your account. You can choose another location.

The `2027.1.1.1` installer we checked had no embedded digital signature. If Windows reports an unknown publisher, pause and check the download source and file. Ask the distributor if you’re unsure.

::: details Check the SHA-256 digest of this Windows installer
Open PowerShell in the folder containing the download and run [Get-FileHash](https://learn.microsoft.com/en-us/powershell/module/microsoft.powershell.utility/get-filehash). This digest applies to the file we retrieved from the project’s download page on December 31, 2026.

```powershell
(Get-FileHash -Algorithm SHA256 -LiteralPath '.\Chirp-Windows-2027.1.1.1-x64-Setup.exe').Hash
```

```text
43E45E4DEB7D0FB14D2C96D9122D1EE9E6190F1E1EA7DC04850B4C8B8F9AED7B
```

A match tells you that you have the same file. It can’t establish the publisher’s identity. If it differs, don’t run it. Ask the distributor whether the file has changed.
:::

**Uninstalling removes this PC’s device identities, Chirp Windows Hello key, settings and cache.** Before reinstalling, [make sure you’ll still have access](#before-uninstall). To quit the app, use the system tray. [Closing the window, muting and quitting](/en/clients/windows#tray)

## How do I update? {#updates}

Windows, Android and direct-download Mac builds check for updates on launch. The prompt only opens your browser if you choose **Open download page**. [What the update check sends](/en/privacy#updates)

**Save the files you need from chat and leave the room before updating. You can usually keep the existing app installed.**

| Platform | Check manually | Install the update |
| --- | --- | --- |
| Windows | System settings → About Chirp → Check for updates | Exit Chirp from the system tray. Run the new installer over the existing copy. |
| Android | Me → About Chirp → Check for updates | Download the new APK from the same source, open it and select **Update**. If it fails, check the [version and signature](#android). |
| Mac, direct download | Check for updates in the Chirp menu | Quit with `⌘Q`. Replace Chirp in Applications with the copy in the new DMG. |

The iPhone, iPad and Mac App Store apps skip this check. Update store builds through the store. For a self-signed app, use the original distribution method.

If you run a site, read [when to upgrade the server](/en/hosting/maintenance#upgrade) first. If you’re joining a friend, you’re ready for [your first call](/en/guide/first-call).
