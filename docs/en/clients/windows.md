---
description: "Chirp V6 Windows x64 client architecture: .NET 11 WinUI 3 (Chirp.exe) + Go IPC protocol process (Chirp.Protocol.exe) + shared Rust DLL + Sonora AEC3/AGC2 + DPAPI / Windows Hello + Inno Setup 7."
---

# Windows Client

Chirp for Windows V6 is a native **`x64`** desktop client built on `net11.0-windows10.0.26100.0` with a runtime minimum of **Windows 10 1809 (Build `17763`)** — including Enterprise LTSC 2019 and Windows 11 (older 2015/2016 LTSC releases are unsupported).

::: info Current Verification Scope
Self-contained EXE and installer builds pass automated checks (`Check-Static.py`, `CoreChecks`, native DLL + C#/Go IPC tests, `DesktopBehavior`) on Windows 11. Physical LTSC 2019 hardware checks, cross-client Apple calls, and audio hardware verification remain ongoing targets (see test harnesses under [`Client/windows/tests`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/windows/tests)).
:::

## Dual-Process & Native DLL Architecture

Windows cleanly isolates UI from protocol execution: `Chirp.exe` launches the companion Go engine `Chirp.Protocol.exe` and communicates strictly over inherited stdin/stdout pipes (credentials and media frames never appear on command lines):

```mermaid
flowchart LR
    UI["Chirp.exe<br/>.NET 11 · WinUI 3<br/>UI · Hello · WASAPI · Tray"] <-->|"Inherited stdio pipes<br/>Bounded JSON control + fast audio path"| GO["Chirp.Protocol.exe<br/>Go Protocol Engine<br/>Tunnel · Vault · Rooms · Files · Signal"]
    UI --> AUD["chirp_windows_audio.dll<br/>Sonora AEC3 + AGC2 (0–50 dB)"]
    UI --> RNN["Chirp.RNNoise.dll + opus.dll"]
    GO --> MLS["chirp_mls_native.dll<br/>Shared Rust PQC Core"]
    GO --> LK["Private LiveKit Go Overlay<br/>Single PeerConnection · UDP 7882"]
```

| Component | Responsibilities |
| --- | --- |
| **`Chirp.exe`** | Single-instance WinUI 3 desktop shell: views, Windows Hello, camera QR scan, file pickers, WASAPI audio capture/playback, system tray, and shortcuts |
| **`Chirp.Protocol.exe`** | Go protocol engine holding site, login, room, waiting, and attachment state; lifecycle commands preempt slow work while realtime audio uses a dedicated fast path |
| **`chirp_mls_native.dll`** | Shared Rust core compiled from `Client/apple/MLS/native` handling inner PQ TLS, COSE chains, `.chirpkey`, PQ-SAS, OpenMLS `0x0022`, chat MACs, and per-frame voice ratchet |
| **Private LiveKit Go Overlay** | Prepared in `.build/winui-native` by `Client/windows/scripts/Prepare-LiveKit.py`; binds one PeerConnection to admitted `/room/signal` with external discovery/validation/reconnect disabled |
| **`chirp_windows_audio.dll` + `Chirp.RNNoise.dll`** | Software DSP chain: **Sonora AEC3** acoustic echo cancellation + **AGC2** adaptive voice gain (`0–50 dB` in `1 dB` steps, default `50 dB`; `0 dB` disables auto gain while keeping AEC3, limiter, and RNNoise) + **RNNoise**, followed by manual input gain multiplier (default `100%`) |

## Vault Protection, NTP Clock Gate & Idle Startup Login

- **DPAPI + Optional Windows Hello (`vault.go`)**: Local private keys, site pins, and anti-rollback floors are protected per Windows user via **DPAPI** under `%LOCALAPPDATA%\cn.youzifeile.Chirp\Windows\V6`, with general preferences in `HKCU\Software\cn.youzifeile.Chirp\Windows\V6`. The protocol process holds an exclusive vault lock file across Windows sessions.
- **Three-Source Concurrent NTP (`network_time.go`)**: Queries `time.windows.com`, `ntp.aliyun.com`, and `time.cloudflare.com` (`UDP 123`) in parallel (4s timeout, 10m refresh on success, 1m retry on failure, 15m sample validity, ≥16s between manual retries). Skew over **2 seconds** or missing samples blocks login and device authorization.
- **Opt-In Idle Startup Login (`startup.go`)**: Disabled by default. When enabled, it attempts a single **`only_if_idle`** sign-in only if clock sync is valid, the app unlocks in the foreground, and no external `chirp:` link or manual input intervened — stopping immediately if another device holds an active session, and **never auto-rejoining rooms or unmuting**. Manual sign-out turns startup login off.
- **Lock-Screen & Sleep Guard (`LocalProtection.cs`)**: Masks content and terminates active logins and calls on screen lock, session switch, or sleep; resuming never auto-unmutes or rejoins.

## Fluent UI, High Contrast & Keyboard Shortcuts

- **Artwork & Accessibility**: Reuses Apple's light/dark Tide panoramas on the connect view and ships deterministic offline room covers (lighthouse, sailboat, moonlit sea, seagull) keyed by room ID. Supports Light, Dark, and Windows **High-Contrast themes**, and honors disabled OS animations.
- **Window & System Tray**: Opens centered at `1184 × 780 DIP`; splits room directory/details at `≥ 720 DIP` and call members/chat at `≥ 760 DIP`. Closing the window defaults to **muting and minimizing to tray** (configurable); minimizing preserves mic state.

| Shortcut | Action |
| --- | --- |
| `Ctrl+1` / `2` / `3` / `4` | Switch Rooms / Active Call / Friends / My Account |
| `Ctrl+,` | Open Settings (login options before sign-in) |
| `Ctrl+F` | Focus Friends/Admin search, or Lobby room search |
| `Ctrl+Alt+I` / `Ctrl+Enter` | Open selected room details / Join muted or switch |
| `Ctrl+Shift+M` / `Ctrl+Shift+D` | Toggle microphone / Toggle listening |
| `Ctrl+Shift+B` / `Ctrl+Shift+C` | Toggle chat pane / Focus chat composer |
| `Ctrl+Shift+L` | Leave room or cancel waiting (confirms when admitted) |
| `Enter` / `Shift+Enter` | Send message / Insert newline (IME-safe) |

## Self-Contained Installer (Inno Setup 7) & Safe Uninstall

- [`Build-Installer.ps1`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/scripts/Build-Installer.ps1) bundles self-contained Windows App SDK artifacts, MSVC x64 CRT (`Stage-Runtime.ps1`), and verified PE exports (`Check-Payload.py`) into `.build/releases/Chirp-Windows-<ver>-x64-Setup.exe`, installing per-user to `%LOCALAPPDATA%\Programs\Chirp` without elevation.
- Registers the per-user `chirp:` URI handler and `.chirpkey` / `.chirplog` document icons without hijacking default file associations.
- Uninstall waits for app exit, acquires the exclusive vault lock to remove Windows Hello keys and `%LOCALAPPDATA%` vault data while **explicitly skipping symlink targets**, and preserves externally exported recovery files, attachments, and logs.

---

**Source references**: [`Client/windows`](https://github.com/YouZiFeiLe/Chirp/tree/main/Client/windows) · [`Client/windows/Chirp/Chirp.csproj`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/Chirp/Chirp.csproj) · [`Client/windows/engine/main_windows.go`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/engine/main_windows.go) · [`Client/windows/audio/src/lib.rs`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/audio/src/lib.rs) · [`Client/windows/installer/Chirp.iss`](https://github.com/YouZiFeiLe/Chirp/blob/main/Client/windows/installer/Chirp.iss)
