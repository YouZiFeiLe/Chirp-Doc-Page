---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T02:06:04+08:00'
description: "Compare the Salt palettes and original artwork, trace each client to its shared Rust core and see why a window close can affect your mic differently."
---

<script setup>
import SaltPalette from '../../.vitepress/theme/components/SaltPalette.vue'
</script>

# Shared core and design

A friend on a Mac, another on an Android phone and a third on Windows join a room. How many pairs do these three devices form? All three apps count [three pairs](/en/guide/rooms-and-friends#pairs). Now both desktop users close the main window. The Mac mutes the mic. Windows sends Chirp to the tray by default and **a live mic stays live**.

The shared core supplies verification reports. Each app uses those reports and the same member list to count verified pairs. Each platform also handles its own windows, audio routes and mic. [Compare window and lock screen behavior](/en/guide/audio-and-profile#background).

## One gull, four palettes {#salt}

The Salt design uses a shared [pair of day and night paintings](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset). Switch platforms below. The wave stays put as the text, cards and blues change. To see how the colors look in a real conversation, visit the [app gallery](/en/guide/gallery).

<SaltPalette />

The comparison uses each app’s base colors to calculate the contrast of text on a card. Android can adjust those colors for your wallpaper or system contrast. Windows uses system colors in high contrast mode.

- **Mac and iPhone** use separate palettes in [one theme file](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Views/ChirpTheme.swift). Different backgrounds on Mac help distinguish the member list, chat and room details within one window.
- **Android** loads the canvas and accent from [color resources](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/res/values/colors.xml). The [Compose theme](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/ChirpTheme.kt) resolves text and card colors. The card above uses `surfaceContainerLow`.
- **Windows** defines `ChirpPaperBrush`, `ChirpSurfaceBrush`, `ChirpInkBrush` and `ChirpSeaBrush` brushes for the canvas, cards, body text and blue accents in the [WinUI resource dictionary](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/App.xaml).

### What if the colors look alike? {#status}

On Apple devices, a clock accompanies **Checking verification status**. If the list has changed and verification is still pending, you’ll see a shield with an exclamation mark and **Members changed**. **Pause private conversations in either case.** Wait for the result and check the recipients again. Imagine planning a surprise party just as the guest of honor joins. [Read the room status](/en/guide/rooms-and-friends#status).

The [Apple theme tests](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift) check the Chinese title keys and symbols for these two cases. They also check selected text and background combinations, usually against a minimum contrast of 4.5∶1. The sample above measures one combination. A full check still requires looking at actual screens on a device.

## Where does a voice frame reach the shared code? {#core}

When you unmute, the app handles permissions, audio devices and capture. For frame protection, the apps call the same [Rust core](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native). It lives under `Client/apple` and is also part of the Android and Windows builds.

| Start here | How the app reaches Rust |
| --- | --- |
| [Apple](/en/clients/apple#capture) | Swift uses `ChirpMLSNative.xcframework` through [ChirpMLS](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Package.swift) |
| [Android](/en/clients/android#pipeline) | [CMake](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) links the Rust static library, JNI bridge and C++ voice receiver into `libchirp_mls.so` |
| [Windows](/en/clients/windows#processes) | WinUI handles the interface. A separate [Go protocol process](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/abi_windows.go) loads `chirp_mls_native.dll` |

The [native interface](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) offers two paths. `chirp_mls_call` handles commands such as identity operations and group setup. Voice frames take the frequent, time-sensitive path through `chirp_voice_*`. The current frame ABI is `2`. That number describes the interface alone. [Build the apps from the same revision](/en/development/clients) when upgrading.

Shared code keeps identity checks, room membership and [key rotations](/en/reference/e2ee-v6#rotation) consistent. Each app still needs to handle a disconnected headset, a phone call taking over the mic or the OS suspending a process. That’s why a release needs both [interoperability tests](/en/development/testing) and hands-on checks with calls and headsets.
