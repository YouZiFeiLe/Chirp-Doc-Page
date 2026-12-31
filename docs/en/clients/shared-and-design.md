---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2027-01-01T03:30:00+08:00'
description: "Compare the Salt palettes across four platforms, trace how each client bridges into the shared Rust core, and see where shared logic stops and OS behavior begins."
---

<script setup>
import SaltPalette from '../../.vitepress/theme/components/SaltPalette.vue'
</script>

# Shared core and design

Put a friend on a Mac, another on an Android phone, and a third on Windows in the same room. How many pairs do those three devices form? Every app arrives at the exact same answer: [three pairs](/en/guide/rooms-and-friends#pairs). Yet the moment both desktop users click the window close button, their platforms diverge—the Mac automatically mutes the microphone, while Windows minimizes Chirp to the system tray by default and **a live mic stays live**.

That split—"shared cryptographic core, native OS shell"—is deliberate. The shared core computes identity state, membership transitions, and verification reports so every platform derives the exact same verified-pair count from the same room roster. Window lifecycles, audio routes, headset hot-swaps, and microphone permissions belong to the operating system, so each native client handles them directly. [Compare window and lock screen behavior](/en/guide/audio-and-profile#background)

## One gull, four palettes {#salt}

The gull and surf in the Salt design language come from a single [pair of day and night paintings](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/Shared/Brand.xcassets/ChirpTidePanorama.imageset). Toggle between platforms below: the wave never moves, while the canvas, card surfaces, and sea-blue accents shift subtly to sit natively on each OS. To see how those palettes look in active calls and chats, browse the [app gallery](/en/guide/gallery).

<SaltPalette />

The swatches above compute text-on-card contrast from each platform’s base tokens. On real hardware, Android can shift colors when dynamic wallpaper theming or system contrast overrides are active, and Windows swaps in system colors under High Contrast mode.

- **Mac and iPhone** maintain two separate palettes inside [one theme file](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Shared/Views/ChirpTheme.swift). On Mac, distinct background tiers separate the member list, chat pane, and room details cleanly within a single window.
- **Android** draws its canvas and accent tokens from [color resources](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/res/values/colors.xml), while the [Compose theme](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/kotlin/cn/youzifeile/chirp/ui/ChirpTheme.kt) resolves card and typography roles. The card swatch above maps to `surfaceContainerLow`.
- **Windows** registers `ChirpPaperBrush`, `ChirpSurfaceBrush`, `ChirpInkBrush`, and `ChirpSeaBrush` for the canvas, cards, body copy, and sea-blue accents inside the [WinUI resource dictionary](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/App.xaml).

### What if the colors look alike? {#status}

Verification cues never rely on color alone. On Apple devices, **Checking verification status** pairs with a clock icon; if membership just shifted and confirmations are still in flight, a shield with an exclamation mark appears beside **Members changed**. **Pause private conversations whenever either banner appears.** Wait for verification to settle and scan the member list again—if you’re planning a surprise party, the person who just stepped into the room might be the guest of honor. [Read the room status](/en/guide/rooms-and-friends#status)

The [Apple theme tests](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/Tests/ChirpThemeTests.swift) verify the Chinese title keys and symbols for both states and enforce contrast ratios across key foreground/background pairings, typically against a 4.5∶1 floor. Because automated checks cover specific pairings rather than every viewport, final visual review still happens on physical screens.

## Where does a voice frame reach the shared code? {#core}

Think of the four clients as native front doors opening onto the same cryptographic engine room. When you unmute, the host app handles OS permissions, audio routing, and raw capture. The instant a voice frame reaches the encryption and membership boundary, every platform hands it off to the same [Rust core](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/apple/MLS/native)—it lives under `Client/apple`, and both Android and Windows link against it directly during their builds.

| Start here | How the app bridges to Rust |
| --- | --- |
| [Apple](/en/clients/apple#capture) | Swift consumes `ChirpMLSNative.xcframework` through [ChirpMLS](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/Package.swift) |
| [Android](/en/clients/android#pipeline) | [CMake](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/android/app/src/main/cpp/CMakeLists.txt) links the Rust static library, JNI bridge, and C++ voice receiver into `libchirp_mls.so` |
| [Windows](/en/clients/windows#processes) | WinUI runs the desktop UI while a separate [Go protocol process](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/abi_windows.go) dynamically loads `chirp_mls_native.dll` |

To keep low-frequency control work out of the real-time audio path, the [native C interface](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/apple/MLS/native/include/ChirpMLSNative.h) splits cleanly into a control plane and a data plane: `chirp_mls_call` drives identity lifecycle and group state transitions, while the steady stream of voice frames runs over the `chirp_voice_*` hot path. The current frame ABI version is `2`. That version identifies the C boundary contract alone—when upgrading across releases, always [build every client from the same revision](/en/development/clients).

Funneling identity validation, membership rules, and [scheduled key rotations](/en/reference/e2ee-v6#rotation) through one Rust codebase eliminates state-machine drift across platforms. What shared code cannot handle is hardware chaos at the edges: a Bluetooth headset dropping mid-sentence, an incoming phone call hijacking the capture route, or the OS suspending a background process. That’s why every release has to clear both [automated interoperability tests](/en/development/testing) and hands-on testing with real calls and headsets.
