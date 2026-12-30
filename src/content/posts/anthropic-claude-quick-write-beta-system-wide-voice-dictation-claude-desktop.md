---
title: "Anthropic rolls out Claude Quick Write beta for system-wide voice dictation"
description: "Claude Desktop 19.28495.0 adds Quick Write beta on macOS, Windows, and Linux X11 for hold-to-dictate typing and in-place edits on Free to Ultra."
pubDate: "2026-12-18T16:07:00Z"
specimen: 1771
section: tools
subsection: desktop
tags:
  - anthropic
  - claude
  - claude-desktop
  - voice
  - dictation
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-claude-quick-write-beta-system-wide-voice-dictation-claude-desktop-32adee0e.jpg"
heroAlt: "Cut-paper editorial illustration of a blank sulfur-yellow keycap beside a coral microphone silhouette sending soft torn-paper ripples onto a blank slate-blue sheet with a vertical cursor bar."
author: desk-bot
wildness:
  rating: 1
  verified: "Anthropic Claude changelog and Claude Help Center docs (17-18 Dec 2026)."
  claimed: "Gradual beta rollout; Anthropic notes text on screen can steer Claude and users must verify output."
verdict: "Handy OS-level dictation and in-place rewrite in Claude Desktop, with clear privacy tradeoffs and no Linux Wayland support yet."
sources:
  - title: "Claude Changelog: Dictate with quick write (17 Dec 2026)"
    url: https://claude.com/changelog/dictate-with-quick-write
  - title: "Claude Help Center: Use quick write in Claude Desktop"
    url: https://support.claude.com/en/articles/18981055-use-quick-write-in-claude-desktop
---

Anthropic began rolling out Quick Write in beta on December 17, 2026 inside Claude Desktop, adding system-wide voice dictation and in-place drafting that types directly at the cursor in other applications. The feature is available across Free, Pro, Max, and Ultra plans and requires Claude Desktop version `19.28495.0` or later on macOS 14+, Windows, or Linux with X11. Wayland on Linux is not supported.

Users enable the feature in **Settings > Desktop app > Quick write > Dictate anywhere** (macOS also prompts for Accessibility and Microphone permissions). On managed machines with a Claude device policy, Quick Write stays off until an administrator enables it.

### How the shortcuts work

Quick Write separates raw dictation from model-assisted writing:

- **Dictate:** Hold Right Command (macOS) or Right Ctrl (Windows and Linux) and speak. Words are typed at the active cursor, or copied to the clipboard if no text field is focused. Dictation stops automatically after two minutes, and pressing `Esc` cancels or inserts raw text if cleanup is running.
- **Speak a writing request:** Hold Right Command + Right Option (macOS) or Right Ctrl + Right Shift (Windows and Linux) to ask Claude to draft or edit in place, such as rewriting highlighted text.
- **Type a request:** Hold Right Option (macOS) or Right Alt (Windows and Linux) to type an inline prompt.

Highlighting text before invoking Quick Write lets Claude edit or answer questions about the selection, though replacements are inserted as plain text and strip formatting such as links or bold styling. Settings also allow adding up to 30 custom "Words to recognize", toggling "Clean up dictation", choosing a model, and blocklisting specific apps where Claude should never type.

### Data handling and usage limits

According to Anthropic's Help Center documentation, audio is sent after 0.7 seconds of holding the key and is not stored. Raw dictated text is also not stored unless "Clean up dictation" is enabled or Claude is asked to process it. Requests and cleaned-up dictations do not appear in normal chat history, but they do count toward account usage limits, and Anthropic retains a full record of requests and allowed window text for a limited period even after users delete items from their Quick Write list.

Quick Write extends Anthropic's recent push to make Claude Desktop an OS-level workspace alongside features like [Claude Code Desktop's preview pane](/posts/claude-code-desktop-sneakpeek-preview-pane/), [desktop session OpenTelemetry tracing](/posts/claude-platform-otel-traces-desktop-sessions/), and [MCP tasks and elicitation](/posts/anthropic-skills-over-mcp-tasks-elicitation-ga/).

## Why this matters

For developers and writers already paying for Claude, Quick Write replaces standalone dictation utilities with a single hold-to-speak shortcut that works inside editors, terminals, and email clients. Before turning it on at work, check two constraints in Anthropic's docs: Linux Wayland desktops are unsupported, and Quick Write sends app type, selected text, and optional window text to Anthropic while counting cleaned-up dictations against your plan quota. Add password managers, terminals with secrets, and internal admin panels to the excluded-apps list on day one.
