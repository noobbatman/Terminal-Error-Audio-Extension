# Terminal Error Sound

> Plays a sound whenever a terminal command fails — never miss an error again!

![Visual Studio Marketplace Version](https://img.shields.io/visual-studio-marketplace/v/IstiakMahmud.terminal-error-sound)
![Visual Studio Marketplace Installs](https://img.shields.io/visual-studio-marketplace/i/IstiakMahmud.terminal-error-sound)

## Features

- **Automatic error detection** — Listens to all VS Code integrated terminals and plays a sound when any command exits with a non-zero exit code.
- **Cross-platform** — Works on Windows, macOS, and Linux.
- **Debounced** — A 5-second cooldown prevents the sound from spamming during rapid failures.
- **Toggle on/off** — Quickly enable or disable via the Command Palette or settings.

## How It Works

The extension uses VS Code's **Shell Integration API** to detect when a terminal command finishes with a non-zero exit code. When that happens, it plays the bundled `audio.mp3` file using your system's audio player.

### Examples that trigger the sound:

| Command | Why |
|---|---|
| `exit 1` | Non-zero exit code |
| `nonexistent-command` | Command not found (exit code 127) |
| `npm test` (failing tests) | Test runner returns non-zero |
| `gcc broken.c` (compile error) | Compiler returns non-zero |

## Requirements

- **VS Code 1.93+** (for Shell Integration API support)
- **Terminal Shell Integration** must be enabled (it is by default):
  ```json
  "terminal.integrated.shellIntegration.enabled": true
  ```
- On **Linux**, one of: `mpv`, `ffplay` must be installed to play MP3 audio.

## Extension Settings

| Setting | Type | Default | Description |
|---|---|---|---|
| `terminalErrorSound.enabled` | `boolean` | `true` | Enable or disable the error sound |

## Commands

| Command | Description |
|---|---|
| `Terminal Error Sound: Toggle On/Off` | Toggle the error sound on or off |

## Using Your Own Sound

Replace the `audio.mp3` file in the extension's install directory with any MP3 file of your choice. Restart VS Code after replacing.

To find the install directory:
1. Open Command Palette → `Extensions: Open Extensions Folder`
2. Navigate to `IstiakMahmud.terminal-error-sound-<version>/`
3. Replace `audio.mp3`

## Known Issues

- Shell Integration must be supported by your shell. Most modern shells (bash, zsh, PowerShell, fish) are supported.
- The sound won't play if your shell doesn't report exit codes to VS Code.

## Release Notes

### 0.0.1

- Initial release
- Terminal error detection via Shell Integration API
- Cross-platform audio playback (Windows, macOS, Linux)
- Toggle command and settings support

## About this project

**Sole developer** — I designed, built, and published this extension to the
VS Code Marketplace independently.

**What I implemented:**
- Hooked into VS Code's Shell Integration API to listen for terminal
  process exit codes without patching the shell
- Detects any non-zero exit code (errors, failed tests, compile failures)
  across all integrated terminal instances simultaneously
- Cross-platform audio playback: PowerShell on Windows, `afplay` on macOS,
  `mpv`/`ffplay` on Linux — with a clean factory pattern per OS
- 5-second debounce to prevent sound spam during rapid sequential failures
- Toggle command registered in the Command Palette for quick on/off
- Published to the VS Code Marketplace with version badges and install
  count tracking

**What I learnt:**
- VS Code Extension API — how the extension host, activation events,
  and contribution points work
- Shell Integration API — how VS Code tracks terminal exit codes without
  spawning or modifying shell processes
- TypeScript module structure for a VS Code extension (package.json
  contributes schema, tsconfig, .vscodeignore)
- Cross-platform process spawning in Node.js (`child_process.spawn`)
- Publishing to the VS Code Marketplace using `vsce` and a publisher account

## License

[MIT](LICENSE)
