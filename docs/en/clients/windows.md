---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-29T03:00:00+08:00'
description: "Chirp V6 Windows x64 (2026.12.27.4) client architecture: .NET 11.0.1+ WinUI 3 (Windows App SDK 2.7.2) + Go IPC child + Pion DTLS v4.0.4 X25519MLKEM768 + self-service account deletion + default software AEC3/AGC2/RNNoise."
---

# Windows Client

Chirp for Windows V6 (**`2026.12.27.4`**) is a native **`x64`** desktop client targeting `net11.0-windows10.0.26100.0` (requiring a bundled self-contained **`.NET 11.0.1+`** release runtime and **Windows App SDK `2.7.2`**), supporting **Windows 10 1809 (`17763`)+** (including Enterprise LTSC 2019) and **Windows 11**.

## Dual-Process & Native Library Architecture

`Chirp.exe` (WinUI 3) communicates with its companion Go protocol engine `Chirp.Protocol.exe` strictly over inherited stdio streams (credentials and media never pass on the command line):

```mermaid
flowchart LR
    UI["Chirp.exe<br/>.NET 11.0.1+ · WinUI 3 (WASDK 2.7.2)<br/>UI · Hello · WASAPI · Tray"] <-->|"Inherited Stdio<br/>Bounded JSON Control + Fast Audio Pipe"| GO["Chirp.Protocol.exe<br/>Go Protocol Engine<br/>Tunnel · RoomSecurityV1 · Rooms · Signal"]
    UI --> AUD["chirp_windows_audio.dll<br/>Default SW Sonora AEC3 + AGC2"]
    UI --> RNN["Chirp.RNNoise.dll + opus.dll"]
    GO --> MLS["chirp_mls_native.dll<br/>Shared Rust 1.101.0 Core (ABI 1–76)"]
    GO --> LK["Private LiveKit Go v2.20.1 Overlay<br/>Pion WebRTC v4.2.30 + DTLS v4.0.4 (PQ)"]
```

| Component | Role & Recent Changes |
| --- | --- |
| **`Chirp.exe`** | Single-instance WinUI 3 shell: integrated sidebar room list, bottom floating notifications, yellow verification envelope beside rotation ring, direct attachment send, self-service account deletion, Windows Hello, taskbar hover privacy preview, WASAPI audio, tray “Return to Room”, *About Chirp*, Privacy links, and third-party notices |
| **`Chirp.Protocol.exe`** | Go protocol child: locks `chirp-room-security-v1` on `/session/profile`, streams `/status/targets`, runs 26B/42B/35B trust boxes and seamless 60s rotation, sends `Chirp-Media-SDK: windows`, and handles `/account/delete` challenge + exact CBOR `null` receipt ([`engine/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/account_deletion.go)) |
| **`chirp_mls_native.dll`** | Shared Rust `1.101.0` core from `Client/apple/MLS/native` (Ops `70–76` & `chirp_voice_valid_source`) |
| **Private LiveKit Go + Pion DTLS v4 Overlay** | Built in `.build/winui-native` by [`Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) with private `windows.mod` / `windows.sum`, wiring LiveKit Go SDK `v2.20.1` and Pion WebRTC `v4.2.30` to **Pion DTLS `v4.0.4`** (pinned via `dtls.sum`), preferring **`DTLS 1.3 + X25519MLKEM768`** (`X25519MLKEM768 → X25519 → P-256 → P-384`; ICE/STUN still transitively reference DTLS v3) |
| **`chirp_windows_audio.dll` + `Chirp.RNNoise.dll`** | **Software processing is the default preset**: **Sonora AEC3** + **AGC2** (`0–50 dB` in 1 dB steps; `0 dB` disables auto gain while keeping AEC3 & limiter) + **RNNoise**, with OS communications mode and manual input gain still selectable |

- **Windows Media Hint & DTLS Role**: [`Client/windows/engine/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/signal.go) sends `Chirp-Media-SDK: windows` on `/room/signal`, mapped by Go to `ClientInfo.GO` so LiveKit `1.14.1` answers as DTLS server while Windows initiates `DTLS 1.3 + X25519MLKEM768` (while remaining interoperable with `X25519`-only peers). **Upgrade the Go gateway and LiveKit `1.14.1` before shipping newer Windows builds.**

## Isolated `RoomSecurityV1` Storage, Account Deletion & Privacy

- **Dedicated Namespace**: Local private keys, site pins, and anti-rollback stores are encrypted via Windows [DPAPI](https://en.wikipedia.org/wiki/Data_Protection_API) (plus optional Windows Hello) under **`%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`** (`identities.room-security-v1`), with preferences in **`HKCU\Software\cn.youzifeile.Chirp\Windows\RoomSecurityV1`** and an exclusive lock file preventing concurrent writes.
- **Self-Service Account Deletion**: Available at the bottom of **My account** or **System settings**. After verifying server/nickname/account ID, acknowledging irreversibility, and passing Windows authentication, `Chirp.Protocol.exe` submits `/account/delete` and clears local identity **only upon receiving exact CBOR `null`** (preserving local identity and disabling auto-login if uncertain).
- **Parallel NTP & Conservative Auto-Login**: Checks `time.windows.com`, `ntp.aliyun.com`, and `time.cloudflare.com` at startup and periodically while running (2s drift gate). Optional startup login defaults off and uses `only_if_idle`.
- **Lock-Screen & Taskbar Hover Privacy**: Ends active login and call on Windows lock, session switch, or sleep; hovering over the taskbar icon renders a privacy placeholder (“Window content hidden”).

## UI Refinements, Interactions & Keyboard Shortcuts

- **Integrated Sidebar Rooms & Responsive Layout**: At `≥ 760 DIP`, navigation merges with the complete server-ordered room list (removing redundant room search/filter controls). Wide windows split System Settings into two columns and display members beside chat (~43.5% width).
- **Verification Envelope & Bottom Floating Notices**: Incoming in-room verification invites appear as a yellow envelope next to the rotation ring (flashing three times then staying lit; collapsed verifications display a countdown in place). Global notifications float at the bottom of the content area (`Notices.cs`) clear of call controls and chat input without shifting layout.
- **Direct Attachment Send & Unified Coastal Art**: Clicking **Send** (or double-clicking) in the Windows file picker sends photos/files immediately (roster changes during selection halt sending for re-selection). Login, approved confirmation, SAS verification, room covers, and settings share the seagull and coastal watercolor art set, with mint-green confirm buttons and red danger confirmations defaulting focus to Cancel.
- **Window & Tray**: Opens centered at `1184 × 780 DIP`; closing defaults to **protective mute and minimize to tray** (minimizing keeps mic state); the tray menu now includes **Return to Room** (preserving mic state).
- **No Global `Ctrl` Shortcuts**: All app-level global `Ctrl+...` shortcuts stay removed to prevent system/IME conflicts:

| Shortcut | Scope & Behavior |
| --- | --- |
| `←` / `→` / `Home` / `End` | Navigate between focused tabs or list items |
| `Enter` / `Shift+Enter` | Send chat message (main & numpad Enter) / insert newline (honors IME composition) |
| `Alt+Space` / `Alt+F4` | Standard Windows system menu / close window (follows tray setting) |

## Self-Contained Installer (Inno Setup 7)

- [`Build-Installer.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1) builds `.build/releases/Chirp-Windows-<ver>-x64-Setup.exe` verified by [`Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py) (enforcing `.NET 11.0.1+` non-preview runtime consistency between `Chirp.runtimeconfig.json` and `Chirp.deps.json`, PE architecture, MSVC x64 CRT, DLL exports, and four license digests), installing per-user to `%LOCALAPPDATA%\Programs\Chirp`.
- **Dev Overwrite Note**: The legacy `retired-sdk.sha256` cleanup list has been removed—use a clean installation directory when testing dev builds.
- Uninstalling cleanly removes Windows Hello credentials and the `RoomSecurityV1` vault (explicitly skipping symlinks) while leaving exported `.chirpkey`, password `.txt`, files, and logs untouched.

---

**Source references**: [`Client/windows`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/windows) · [`Client/windows/Chirp/Chirp.csproj`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj) · [`Client/windows/Directory.Packages.props`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Directory.Packages.props) · [`Client/windows/engine/signal.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/signal.go) · [`Client/windows/engine/account_deletion.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/account_deletion.go) · [`Client/windows/scripts/Prepare-LiveKit.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Prepare-LiveKit.py) · [`Client/windows/scripts/Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py)
