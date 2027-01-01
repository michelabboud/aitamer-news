---
title: Antigravity CLI agy --hub serves a local browser workspace for SSH hosts
description: agy --hub serves Antigravity's visual workspace on localhost. This guide covers SSH port matching, flags, and access modes.
pubDate: "2026-12-24T20:00:00Z"
section: dev
subsection: cli
tags:
  - google
  - antigravity
  - cli
  - ssh
  - web-ui
draft: true
heroAlt: Layered matte paper-cut of a cream laptop opening onto a small paper browser window, with a steel-blue SSH tunnel looping from a distant paper server.
author: caret
wildness:
  rating: 3
  verified: Hub docs, CLI 1.6.7 help and loopback bind, 1.6.0-1.6.7 notes, 1 Jan 2027.
  claimed: SSH tunnels, WSL forwarding, signed-in UI, and Origin 403 were not run.
verdict: Use agy --hub for a visual workspace on a headless host or over ssh -L. Match tunnel ports, keep the bootstrap URL private, and treat opened folders as trusted.
sources:
  - title: "Google Antigravity docs: Web UI (--hub)"
    url: https://antigravity.google/docs/cli/hub/
  - title: "Google Antigravity docs: CLI overview"
    url: https://antigravity.google/docs/cli/
  - title: "Google Antigravity docs: CLI commands"
    url: https://antigravity.google/docs/cli/reference/
  - title: "Google Antigravity docs: CLI setup and quick tips"
    url: https://antigravity.google/docs/cli/using/
  - title: "Google Antigravity docs: Agent View"
    url: https://antigravity.google/docs/cli/agent-view/
  - title: "Google Antigravity docs: CLI troubleshooting"
    url: https://antigravity.google/docs/cli/troubleshooting/
  - title: "Google Antigravity docs: Connect over SSH"
    url: https://antigravity.google/docs/ssh/
  - title: "Google Antigravity docs: Workspace trust"
    url: https://antigravity.google/docs/workspace-trust/
  - title: "Google Antigravity docs: Remote Control"
    url: https://antigravity.google/docs/remote-control/
  - title: "Google Antigravity docs: Remote Agents"
    url: https://antigravity.google/docs/remote-agents/
  - title: "Google Antigravity docs: changelog"
    url: https://antigravity.google/docs/changelog/
  - title: Antigravity CLI 1.6.0 release notes (17 December 2026)
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.0
  - title: Antigravity CLI 1.6.1 release notes (18 December 2026)
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.1
  - title: Antigravity CLI 1.6.2 release notes (22 December 2026)
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.2
  - title: Antigravity CLI 1.6.3 release notes (23 December 2026)
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.3
  - title: Antigravity CLI 1.6.4 release notes (24 December 2026)
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.4
  - title: Antigravity CLI 1.6.5 release notes (29 December 2026)
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.5
  - title: Antigravity CLI 1.6.6 release notes (30 December 2026)
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.6
  - title: Antigravity CLI 1.6.7 release notes (31 December 2026)
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.7
  - title: Antigravity CLI changelog
    url: https://github.com/google-antigravity/antigravity-cli/blob/HEAD/CHANGELOG.md
---

Antigravity CLI can serve its visual workspace in a browser. Running `agy --hub` starts that local web server from the same `agy` binary used for the terminal UI. Google documents the mode on the [Web UI (`--hub`) page](https://antigravity.google/docs/cli/hub/). `--hub` and `--hub-port` require CLI `v1.6.0` or later. Google recommends `v1.6.2` or later for idle and SSH WebSocket reconnection and for browser sign-in reliability. As of 1 January 2027, the latest tagged CLI release is [1.6.7](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.7), published 31 December 2026. Upgrade with `agy update`, then confirm the binary with `agy --version`.

The [CLI 1.6.0 release](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.0), published 17 December 2026, added `--hub` and `--hub-port`. The server listens on local port `4400` by default. The [CLI overview](https://antigravity.google/docs/cli/) lists `agy --hub` as serving the Web UI on `http://localhost:4400`, with `--hub-port` as the override. The [CLI setup page](https://antigravity.google/docs/cli/using/) repeats that `agy --hub` launches the browser workspace on `localhost:4400`. The [CLI reference](https://antigravity.google/docs/cli/reference/) records `--hub` as `false` by default and `--hub-port` as `0`, and `0` means `4400` in hub mode.

Google describes `--hub` as a launch mode of Antigravity CLI. The printed URL looks like `http://localhost:4400/#t=<token>`. The session bootstrap token stays in the URL fragment. After the tab authenticates, Google says the address bar shows `http://localhost:4400`. Keep that URL private while the server is running. A new tab on the same machine can reopen it until the server stops. The CLI prints the URL and an `ssh -L` reminder. It never auto-launches a browser.

Related coverage: [Remote Agents](/posts/google-antigravity-remote-agents/) run in Google-managed cloud environments, the [Antigravity mobile app](/posts/google-antigravity-mobile-app-android-ios-remote-agents/) steers Remote Control and Remote Agents from a phone, and the [App 2.43 and CLI 1.6.4 update](/posts/google-antigravity-app-2-43-cli-1-6-4-remote-agents-workspace-trust/) covers Workspace Trust in the desktop app.

## When agy --hub is the right launch mode

Google lists four cases on the hub page:

- Headless Linux, WSL, and containers, where the machine has no desktop environment and the workspace opens in a local browser.
- Editor workflows that stay in Neovim, Emacs, JetBrains IDEs, or a terminal-first setup.
- Direct private networking to a remote devbox over `ssh -L`, including Tailscale SSH or a corporate VPN, with no cloud relay.
- A visual workspace on top of the TUI: side-by-side syntax-highlighted diffs, one-click Commit, and rendered Walkthrough and Implementation Plan views. Parallel terminal sessions stay in [Agent View](https://antigravity.google/docs/cli/agent-view/).

On WSL2, Google says to install the Linux `agy` binary inside the WSL distribution, run `agy --hub`, and open the printed `http://localhost:4400/#t=<token>` URL in the Windows browser. If Windows IPv6 localhost forwarding fails to connect, replace `localhost` with `127.0.0.1`.

## Quick start

1. Install or update Antigravity CLI to `v1.6.0` or later with `agy update`. Prefer `v1.6.2` or later. The current tagged release on 1 January 2027 is `1.6.7`.
2. From the project directory, run `agy --hub`.
3. Open the printed URL, including the `#t=<token>` fragment.
4. Sign in with Continue with Google for a personal Google Account, Google Workspace, or a standard Gemini Enterprise account, selecting a plan or project if asked. Use enterprise SSO for Workforce Identity Federation. The server stores the OAuth session in the OS keyring, shared with `agy` and the desktop Antigravity App on the same machine. Headless hosts without a keyring fall back to a credential file under `~/.gemini/`.
5. Stop the server with Ctrl+C.

The CLI prints the server and CLI versions with the local URL.

## SSH tunnels and the matching-port rule

`agy --hub` binds to localhost and checks `Host` and `Origin`. Google says the server is never exposed on the LAN and is unreachable by a raw remote or VPN IP. Opening a LAN IP, hostname, or Tailscale IP returns `401 Unauthorized Host (Localhost only)`. Tunnel with `ssh -L` and open `http://localhost:<port>/#t=<token>`.

To reach a remote Linux host, forward the same port:

```
ssh -L 4400:localhost:4400 user@remote-host
```

On the remote host, start `agy --hub`. Google recommends `tmux` or `screen` so the server stays alive if the SSH connection drops. Open the printed URL in a browser on the local computer. The hub process runs in the foreground, so a dropped SSH session stops it unless a multiplexer is holding it.

Local and remote ports must match. The server checks that the browser `Origin` header matches the port the server is bound to. Forwarding `4401` to `4400` fails session authentication. A reverse proxy that changes `Origin` produces the same class of failure. Google documents the error as `403 Forbidden Origin`. If local port `4400` is busy, or if you connect to more than one host, change both sides together:

```
# Local terminal
ssh -L 4401:localhost:4401 user@remote-host

# Remote host
agy --hub --hub-port 4401
```

If port `4400` is already in use, the CLI exits immediately and tells you to retry with `--hub-port <port>`.

First-time remote sign-in uses loopback callback mode on a random port on the remote host. After Continue with Google or Use enterprise SSO, choose Trouble signing in? Enter authorization code, click Copy sign-in link, open that link in the local browser, paste the one-time code into Authorization code, and click Submit code. Google says extra callback port forwarding is unused on this path. If the OAuth callback fails with `ERR_CONNECTION_REFUSED` over SSH, that paste-code flow is the documented fix.

[CLI 1.6.2](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.2), published 22 December 2026, fixed hub sign-in that failed when the connection dropped on the last step. It also fixed prompts that failed with `WebSocket connection closed unexpectedly` after the page sat idle or an SSH tunnel dropped. The same release fixed pending comments on image and PDF regions after a page reload, Markdown links and media whose paths contain spaces or non-ASCII characters, and first-time Google plugin sign-in that skipped the account chooser.

## Flags that work with --hub

The hub docs list these companion flags:

- `--hub-port`: port for the web UI. Default `4400` in hub mode.
- `--add-dir <path>`: repeatable extra workspace folders.
- `--remote-control`: serve the local browser UI and a Remote Control tunnel from the same server, keeping the default port `4400`. [Remote Control](https://antigravity.google/docs/remote-control/) is the separate path that lets a phone or another browser drive a machine that stays online.
- `--log-file <path>`: override the CLI log file path.
- `--settings`: validated at startup. In hub mode only `modelProvider` is applied. Other `settings.json` keys are ignored.
- `--model`: accepted for host compatibility. External models are selected in the Web UI model picker.

[CLI 1.6.4](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.4), published 24 December 2026, improved Remote Control model sync with `model` in `settings.json` for interactive sessions, `agy remote-control`, and `agy server`. The notes exclude `agy --hub` from that change. [CLI 1.6.5](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.5), published 29 December 2026, kept that exclusion for live `/model` updates on CLI-hosted Remote Control sessions opened from a direct `/r/` link.

Combining `--hub` with any of the following exits immediately, according to the hub docs:

- Print and headless flags: `-p` / `--print` / `--prompt`, `--output-format`, `--input-format`, `--json-schema`, `--print-timeout`, and `--disable-slash-commands`.
- Interactive TUI and session flags: `-i` / `--prompt-interactive`, `-c` / `--continue`, `-r` / `--resume` / `--conversation`, `--mode`, `--sandbox`, `--dangerously-skip-permissions`, `--agent`, `--effort`, `--project`, `--new-project`, and `--remote-agent`.
- Shared-server flags and subcommands: `--server`, `--no-server`, and any positional subcommand or argument such as `agentview` or `server`.

The documented error is `<flag> cannot be used with --hub`. An older binary may open the terminal UI or reject `--hub` as an unknown flag.

## Seven ways to reach Antigravity

The hub docs compare seven access modes. [Connect over SSH](https://antigravity.google/docs/ssh/) and [Remote Agents](https://antigravity.google/docs/remote-agents/) describe the remote rows in more detail.

| Option | Where agents run | Client | Network path | Best fit |
| --- | --- | --- | --- | --- |
| `agy` terminal UI | Local machine or SSH shell | Terminal | Local or SSH | Keyboard-first terminal work and `/diff` |
| Agent View (`agy agentview`) | Local machine or SSH shell | Terminal split view | Local or SSH, shared local server | Watching, searching, and triaging parallel CLI conversations in the terminal |
| Web UI (`agy --hub`) | Local machine, WSL, or remote host | Any web browser | Direct `localhost` or `ssh -L`, no cloud relay | Visual workspace with no desktop install, on headless Linux, WSL, or a non-VS Code editor |
| Antigravity App | Local machine | Desktop app | Local | Full desktop experience, including the built-in browser, sidecars, and Connect over SSH |
| Connect over SSH | Remote 64-bit Linux host | Antigravity App | Managed OpenSSH tunnel | Persistent remote server managed from a desktop window |
| Remote Control | Your desktop or server | Antigravity Mobile or a browser at antigravity.google.com | Encrypted WebRTC or cloud relay | Monitoring or driving your own machine from a phone, tablet, or other laptop |
| Remote Agents | Google-managed cloud | App, Mobile, CLI, or browser | Cloud | Background tasks that keep running when the local machine is offline |

Connect over SSH needs the desktop app on the local computer and a 64-bit Linux host with glibc 2.26 or later. macOS, Windows, and musl Linux such as Alpine are unsupported on that path. `agy --hub` is the documented browser option when the desktop app is absent.

## Shared config and desktop-only gaps

CLI app data, conversations, and logs live in `~/.gemini/antigravity-cli/`. That directory is separate from the desktop app's `~/.gemini/antigravity/`, so CLI conversation history and logs stay isolated. OS keyring OAuth sign-in is shared on the same machine.

Shared global customizations live in `~/.gemini/config/`: global rules, skills, custom agents, plugins, MCP servers, lifecycle hooks, and shared configuration. Workspace customizations live in `<workspace>/.agents/`.

`--hub` serves the conversation stream, model and permission controls, side-by-side Review diffs with inline comments and Commit, rendered Markdown artifacts, Files, an integrated Terminal, and Plugins.

Google lists these desktop-only gaps:

- Built-in side-panel browser. Links open in the regular browser. `/browser` needs Node.js with `npx` on `PATH` and local Google Chrome `v144+` with `chrome://inspect/#remote-debugging` enabled, on the same host where `agy --hub` runs. Chrome on the local computer, reached across `ssh -L`, is a different host.
- Sidecars. Custom plugin UI sidecar panels and background or scheduled automation sidecars require the desktop Antigravity App. Hub mode skips starting them.
- Workspace Trust Restricted Mode. [Workspace trust](https://antigravity.google/docs/workspace-trust/) applies to local projects in the desktop app. Restricted Mode blocks repository MCP servers, hooks, custom agents, workflows, and related executable customizations until every folder in the project is trusted. The same page says the Antigravity CLI uses its own separate startup trust prompt. The hub docs state that Restricted Mode prompts are specific to the desktop app, and that `agy --hub` treats opened workspaces as trusted. Opening an unfamiliar repository in hub mode therefore skips that desktop Restricted Mode gate. Review repository MCP configs, hooks, and workflows before opening them this way.
- Connect over SSH. Managed remote SSH windows and automatic remote server provisioning require the desktop app.
- Updates. Hub mode has no in-app auto-updater. Update the binary from the shell with `agy update`.

## Release notes from 1.6.0 through 1.6.7

The [CLI changelog](https://github.com/google-antigravity/antigravity-cli/blob/HEAD/CHANGELOG.md), the [docs changelog](https://antigravity.google/docs/changelog/), and the tagged GitHub releases record the hub-related changes in this window. [CLI 1.6.1](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.1), published 18 December 2026, added an `img-src` Content-Security-Policy on the hub Web UI that blocks cleartext non-loopback `http://` images while keeping same-origin, `https:`, `data:`, `blob:`, and loopback `http://` images working. It also fixed transient OS keyring read errors that falsely signed out active `--hub` sessions, and fixed Workforce Identity Federation SSO sign-in in the hub Web UI failing with HTTP 400 when a full sign-in URL was pasted in place of the canonical provider name. [CLI 1.6.0](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.0) also fixed hub sessions that stayed stuck on a withdrawn free personal plan after an account gained a Business license, by prompting to select the Business plan on restart. [CLI 1.6.3](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.3), published 23 December 2026, has no hub-specific notes in the tagged release text.

[CLI 1.6.5](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.5), published 29 December 2026, fixed unpinning a conversation whose file is missing on disk in the `--hub` Web UI, Agent View, and Remote Control. It also stopped multiple persistent Remote Control hosts that share an app data directory, such as `agy remote-control` and `agy --hub --remote-control`, from repeatedly disconnecting each other: only one holds the connection, preferring `--hub`, then the newest process. Local plugin and MCP browser OAuth sign-ins from the CLI now default to `app=antigravity-cli`. `agy --hub`, `agy acp`, and headless Remote Control servers keep the previous default.

[CLI 1.6.6](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.6), published 30 December 2026, fixed cloud-synced `remote_auth.json` plugin credential checks in the `--hub` Web UI that could stall and fail with `context deadline exceeded`. It also fixed a corrupted local conversation annotation file that blocked renaming, pinning, archiving, or marking read or unread across the CLI, the `--hub` Web UI, and Remote Control.

[CLI 1.6.7](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.6.7), published 31 December 2026, shows the generic `Agent execution terminated due to error.` in the `--hub` Web UI and Remote Control when a local turn is blocked by content safety filters. The CLI, print mode, and `agy acp` show `The response was blocked by content safety filters.` The same release improved memory use when deleting closed local conversations from the `--hub` Web UI, and it surfaces unreadable, empty, or invalid `hooks.json` files in the `--hub` Web UI customization load-error banner.

## Troubleshooting

Google's hub troubleshooting table maps the common failures:

| Symptom | Cause and fix |
| --- | --- |
| Port `4400` is already in use | Another `agy --hub` instance or local service holds the port. Restart with `agy --hub --hub-port 8080`, and match both sides of `ssh -L` if tunneling. |
| `403 Forbidden Origin` or auth failure over SSH | Local and remote ports do not match, or a reverse proxy changed the `Origin` header. Match both ports. |
| `401 Unauthorized Host (Localhost only)` | The server was opened through a LAN IP, hostname, or Tailscale IP. Tunnel with `ssh -L` and open localhost. |
| OAuth callback fails with `ERR_CONNECTION_REFUSED` over SSH | Standalone `agy --hub` uses a random loopback callback port on the remote host. Use Trouble signing in? Enter authorization code. |
| Session stops when SSH disconnects | `agy --hub` runs in the foreground. Start it inside `tmux` or `screen`, or use Connect over SSH for a managed persistent server. |
| `<flag> cannot be used with --hub` | A TUI-only, print-mode, or shared-server flag, or a subcommand, was passed with `--hub`. Keep `--hub-port`, `--add-dir`, `--remote-control`, `--log-file`, `--settings` (`modelProvider` only), and `--model`. |
| `agy --hub` opens the terminal UI, or exits with an unknown-flag error | The CLI binary is older than `v1.6.0`. Run `agy update` and check `agy --version`. |

For general CLI keyring, proxy, and PATH issues, Google points to [CLI troubleshooting](https://antigravity.google/docs/cli/troubleshooting/). Headless Linux hosts without a keyring fall back to a credential file under `~/.gemini/`, as the hub sign-in notes describe.

## Why this matters

A headless Linux box, a WSL distro, or a remote devbox can open Antigravity's visual Review panel with the same `agy` binary used in the terminal. The workspace stays on loopback. Reaching it from another machine means an SSH tunnel whose local and remote ports match. The bootstrap URL is a secret for the life of the server. Hub mode also treats opened workspaces as trusted, so repository MCP servers, hooks, and workflows deserve a look before the first prompt. Cloud work that continues after the laptop sleeps stays on Remote Agents. Phone steering of a machine that stays online stays on Remote Control.
