---
createdAt: '2026-11-26T15:39:00+08:00'
updatedAt: '2026-12-24T21:42:00+08:00'
description: "Chirp V6 Windows x64 client architecture: .NET 11 WinUI 3 (Chirp.exe) + Go IPC child (Chirp.Protocol.exe) + RoomSecurityV1 isolated storage + default software AEC3/AGC2/RNNoise + slimmed installer."
---

# Windows Client

Chirp for Windows V6 (`2026.12.21.2`) is a native **`x64`** desktop client targeting `net11.0-windows10.0.26100.0`, supporting **Windows 10 1809 (`17763`)+** (including Enterprise LTSC 2019) and **Windows 11**.

## Dual-Process & Native Library Architecture

`Chirp.exe` (WinUI 3) communicates with its companion Go protocol engine `Chirp.Protocol.exe` strictly over inherited stdio streams (credentials and media never pass on the command line):

```mermaid
flowchart LR
    UI["Chirp.exe<br/>.NET 11 · WinUI 3<br/>UI · Hello · WASAPI · Tray"] <-->|"Inherited Stdio<br/>Bounded JSON Control + Fast Audio Pipe"| GO["Chirp.Protocol.exe<br/>Go Protocol Engine<br/>Tunnel · RoomSecurityV1 · Rooms · Signal"]
    UI --> AUD["chirp_windows_audio.dll<br/>Default SW Sonora AEC3 + AGC2"]
    UI --> RNN["Chirp.RNNoise.dll + opus.dll"]
    GO --> MLS["chirp_mls_native.dll<br/>Shared Rust Core (ABI 1–76)"]
    GO --> LK["Private LiveKit Go Overlay<br/>Single PeerConnection · UDP 7882"]
```

| Component | Role & Recent Changes |
| --- | --- |
| **`Chirp.exe`** | Single-instance WinUI 3 shell: room security banners, in-room PQ-SAS, Windows Hello, QR scanner, taskbar hover privacy preview, WASAPI capture/playback, tray, *About Chirp*, and third-party notices |
| **`Chirp.Protocol.exe`** | Go protocol child: locks `chirp-room-security-v1` on `/session/profile`, streams `/status/targets`, runs 26B/42B/35B trust boxes and seamless 60s rotation |
| **`chirp_mls_native.dll`** | Shared Rust core from `Client/apple/MLS/native` (Ops `70–76` & `chirp_voice_valid_source`) |
| **Private LiveKit Go Overlay** | Built in `.build/winui-native` by `Client/windows/scripts/Prepare-LiveKit.py`, pinning one PeerConnection to `/room/signal` |
| **`chirp_windows_audio.dll` + `Chirp.RNNoise.dll`** | **Software processing is now the default preset**: **Sonora AEC3** + **AGC2** (`0–50 dB` in 1 dB steps; `0 dB` disables auto gain while keeping AEC3 & limiter) + **RNNoise**, with OS communications mode and manual input gain still selectable |

## Isolated `RoomSecurityV1` Storage & Privacy Protections

- **Dedicated Namespace**: Local private keys, site pins, and anti-rollback stores are encrypted via Windows **DPAPI** (plus optional Windows Hello) under **`%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\RoomSecurityV1`** (`identities.room-security-v1`), with preferences in **`HKCU\Software\cn.youzifeile.Chirp\Windows\RoomSecurityV1`** and an exclusive lock file preventing concurrent writes across sessions.
- **Parallel NTP & Conservative Auto-Login**: Checks `time.windows.com`, `ntp.aliyun.com`, and `time.cloudflare.com` (2s drift gate). Optional startup login defaults off and uses `only_if_idle` (never kicking other active devices or auto-joining rooms).
- **Lock-Screen & Taskbar Hover Privacy**: Locks/ends active sessions on Windows lock, session switch, or sleep; hovering over the taskbar icon renders a privacy placeholder (“Window content hidden”) instead of live chat or security codes.

## Streamlined UI & Keyboard Shortcuts

- **Removed Friend Search & Member Directory**: Aligned with `chirp-room-security-v1`, friend verification happens inside rooms while account settings provide local Remove Trust, Manage Unverified Devices, read-only Blacklist, *About Chirp*, and offline third-party licenses.
- **Window & Tray**: Opens centered at `1184 × 780 DIP`; closing defaults to **protective mute and minimize to tray** (configurable to exit directly).
- **No Global `Ctrl` Shortcuts**: To avoid clashing with system and IME hotkeys, all app-level global `Ctrl+...` shortcuts were removed, leaving clean contextual navigation only:

| Shortcut | Scope & Behavior |
| --- | --- |
| `←` / `→` / `Home` / `End` | Navigate between focused tabs or list items |
| `Enter` / `Shift+Enter` | Send chat message / insert newline (honors IME composition) |
| `Alt+Space` / `Alt+F4` | Standard Windows system menu / close window (follows tray setting) |

## Slimmed Self-Contained Installer (Inno Setup 7)

- [`Build-Installer.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1) builds `.build/releases/Chirp-Windows-<ver>-x64-Setup.exe` verified by [`Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py), installing per-user to `%LOCALAPPDATA%\Programs\Chirp` without admin privileges.
- Upgrades verify `retired-sdk.sha256` to safely remove retired Windows App SDK files from prior installs.
- Uninstalling cleanly removes Windows Hello credentials and the `RoomSecurityV1` vault (explicitly skipping symlinks) while leaving exported `.chirpkey`, password `.txt`, files, and logs untouched.

---

**Source references**: [`Client/windows`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/windows) · [`Client/windows/Chirp/Chirp.csproj`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj) · [`Client/windows/engine/main_windows.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/main_windows.go) · [`Client/windows/audio/src/lib.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/audio/src/lib.rs) · [`Client/windows/scripts/Check-Payload.py`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Check-Payload.py)
