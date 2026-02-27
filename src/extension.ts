import * as vscode from "vscode";
import * as path from "path";
import * as cp from "child_process";

let enabled = true;

// ── Pre-warmed audio player ──────────────────────────────────────────────────
// On Windows, spawning PowerShell + loading .NET assemblies on every play causes
// a 1-2 second delay. Instead, we keep a single PowerShell process alive with
// PresentationCore pre-loaded so playback is near-instant.

let playerProcess: cp.ChildProcess | null = null;
let audioFilePath = "";

/**
 * Spawn a long-lived PowerShell process that pre-loads PresentationCore
 * and opens the audio file so subsequent play commands are instant.
 */
function initWindowsPlayer(audioFile: string): void {
  const filePath = audioFile.replace(/\\/g, "/");
  audioFilePath = filePath;

  playerProcess = cp.spawn(
    "powershell",
    ["-NoProfile", "-NoLogo", "-Command", "-"],
    { stdio: ["pipe", "ignore", "ignore"] }
  );

  playerProcess.on("exit", () => {
    playerProcess = null;
  });

  // Pre-load assembly and open the audio file once
  const init = [
    `Add-Type -AssemblyName PresentationCore`,
    `$p = New-Object System.Windows.Media.MediaPlayer`,
    `$p.Open([uri]"${filePath}")`,
  ].join("\n");
  playerProcess.stdin?.write(init + "\n");
}

/**
 * Play the error sound. On Windows this reuses the pre-warmed process
 * so there is zero startup overhead.
 */
function playErrorSound(extensionPath: string): void {
  const audioFile = path.join(extensionPath, "audio.mp3");

  if (process.platform === "win32") {
    // Re-init if the process died or was never started
    if (!playerProcess || !playerProcess.stdin?.writable) {
      initWindowsPlayer(audioFile);
      // Give it a moment to load, then play
      setTimeout(() => {
        playerProcess?.stdin?.write(
          `$p.Stop(); $p.Position = [TimeSpan]::Zero; $p.Play()\n`
        );
      }, 600);
      return;
    }
    // Instant replay — just reset position and play
    playerProcess.stdin.write(
      `$p.Stop(); $p.Position = [TimeSpan]::Zero; $p.Play()\n`
    );
  } else if (process.platform === "darwin") {
    cp.spawn("afplay", [audioFile], { stdio: "ignore" });
  } else {
    // Linux — try mpv first, fall back to ffplay
    const child = cp.spawn("mpv", ["--no-video", audioFile], {
      stdio: "ignore",
    });
    child.on("error", () => {
      cp.spawn("ffplay", ["-nodisp", "-autoexit", audioFile], {
        stdio: "ignore",
      });
    });
  }
}

// Debounce so we don't blast the sound for every failed command
let lastPlayedAt = 0;
const DEBOUNCE_MS = 800; // 800ms cooldown — just enough to deduplicate, not skip real errors

export function activate(context: vscode.ExtensionContext): void {
  console.log("[Terminal Error Sound] Extension activated");

  // Pre-warm the player on Windows so the first play is also fast
  if (process.platform === "win32") {
    const audioFile = path.join(context.extensionPath, "audio.mp3");
    initWindowsPlayer(audioFile);
  }

  // Read initial setting
  enabled = vscode.workspace
    .getConfiguration("terminalErrorSound")
    .get<boolean>("enabled", true);

  // Toggle command
  const toggleCmd = vscode.commands.registerCommand(
    "terminalErrorSound.toggle",
    () => {
      enabled = !enabled;
      vscode.window.showInformationMessage(
        `Terminal Error Sound: ${enabled ? "Enabled" : "Disabled"}`
      );
    }
  );
  context.subscriptions.push(toggleCmd);

  // Listen for config changes
  context.subscriptions.push(
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration("terminalErrorSound.enabled")) {
        enabled = vscode.workspace
          .getConfiguration("terminalErrorSound")
          .get<boolean>("enabled", true);
      }
    })
  );

  // ── Shell Integration: play sound when a command exits with non-zero code ──
  context.subscriptions.push(
    vscode.window.onDidEndTerminalShellExecution((e) => {
      if (!enabled) {
        return;
      }

      // exitCode === undefined means the shell couldn't determine it
      if (e.exitCode !== undefined && e.exitCode !== 0) {
        const now = Date.now();
        if (now - lastPlayedAt > DEBOUNCE_MS) {
          lastPlayedAt = now;
          playErrorSound(context.extensionPath);
        }
      }
    })
  );
}

export function deactivate(): void {
  // Kill the pre-warmed PowerShell player process
  if (playerProcess) {
    playerProcess.stdin?.end();
    playerProcess.kill();
    playerProcess = null;
  }
}
