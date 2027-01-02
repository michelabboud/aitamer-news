---
title: "The AI coding CLIs field guide (late 2026)"
description: "Eleven terminal coding agents compared as of 1 January 2027, with licenses, models, MCP, sandboxes, holiday usage notes, and which CLI fits the repo you already have."
pubDate: "2026-12-26T11:00:00Z"
section: tools
subsection: cli
tags:
  - coding-agents
  - cli
  - claude-code
  - codex
  - opencode
  - grok-build
  - comparison
  - explainer
draft: true
heroAlt: "Cut-paper workbench with eleven small terminal windows in slate, coral, and cream, each holding a blank prompt caret, on layered navy paper."
author: caret
wildness:
  rating: 3
  verified: "Official docs, licenses, prices, and CLI --help opened 1 Jan 2027."
  claimed: "Vendor plan limits, model lists, holiday offers, Grok 5 beta access."
verdict: "Pick the harness for the constraint that actually binds: model lock-in, local models, sandbox defaults, or CI. Then trial it on your repo."
sources:
  - title: "Claude Code overview"
    url: https://code.claude.com/docs/en/overview
  - title: "Claude Code advanced setup"
    url: https://code.claude.com/docs/en/setup
  - title: "Claude Code legal and compliance"
    url: https://code.claude.com/docs/en/legal-and-compliance
  - title: "Claude Code permission modes"
    url: https://code.claude.com/docs/en/permission-modes
  - title: "Claude Code Bash sandboxing"
    url: https://code.claude.com/docs/en/sandboxing
  - title: "Claude Code MCP"
    url: https://code.claude.com/docs/en/mcp
  - title: "Claude Code skills"
    url: https://code.claude.com/docs/en/skills
  - title: "Claude Code CLI reference"
    url: https://code.claude.com/docs/en/cli-reference
  - title: "Claude Code on Amazon Bedrock"
    url: https://code.claude.com/docs/en/amazon-bedrock
  - title: "Claude Code other LLM gateways"
    url: https://code.claude.com/docs/en/llm-gateway
  - title: "Claude pricing"
    url: https://claude.com/pricing
  - title: "Claude Help Center: Holiday 2026 usage promotion"
    url: https://support.claude.com/en/articles/19096155-holiday-2026-usage-promotion
  - title: "anthropics/claude-code on GitHub"
    url: https://github.com/anthropics/claude-code
  - title: "OpenAI Codex repository"
    url: https://github.com/openai/codex
  - title: "Codex CLI"
    url: https://learn.chatgpt.com/docs/codex/cli
  - title: "Codex authentication"
    url: https://learn.chatgpt.com/docs/auth
  - title: "Codex agent approvals and security"
    url: https://learn.chatgpt.com/docs/agent-approvals-security
  - title: "Codex sandboxing"
    url: https://learn.chatgpt.com/docs/sandboxing.md
  - title: "Codex MCP"
    url: https://learn.chatgpt.com/docs/extend/mcp
  - title: "Codex skills"
    url: https://learn.chatgpt.com/docs/build-skills
  - title: "Codex developer commands"
    url: https://learn.chatgpt.com/docs/developer-commands
  - title: "ChatGPT pricing"
    url: https://chatgpt.com/pricing/
  - title: "Tibo on X: full usage reset to start 2027"
    url: https://x.com/thsottiaux/status/2138805081932001443
  - title: "Antigravity CLI getting started"
    url: https://antigravity.google/docs/cli/
  - title: "Migrate from Gemini CLI to Antigravity CLI"
    url: https://antigravity.google/docs/cli/gcli-migration/
  - title: "Antigravity CLI commands"
    url: https://antigravity.google/docs/cli/reference/
  - title: "Antigravity CLI execution modes"
    url: https://antigravity.google/docs/cli/modes/
  - title: "Antigravity CLI authentication"
    url: https://antigravity.google/docs/cli/install/
  - title: "Antigravity terminal sandbox"
    url: https://antigravity.google/docs/cli/sandbox/
  - title: "Antigravity CLI headless mode"
    url: https://antigravity.google/docs/cli/headless/
  - title: "Antigravity pricing"
    url: https://antigravity.google/pricing/
  - title: "Antigravity changelog"
    url: https://antigravity.google/docs/changelog/
  - title: "google-antigravity/antigravity-cli releases"
    url: https://github.com/google-antigravity/antigravity-cli
  - title: "Google Developers Blog: Transitioning Gemini CLI to Antigravity CLI"
    url: https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/
  - title: "Gemini Code Assist consumer deprecation"
    url: https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals
  - title: "google-gemini/gemini-cli"
    url: https://github.com/google-gemini/gemini-cli
  - title: "OpenCode intro"
    url: https://opencode.ai/docs
  - title: "OpenCode providers"
    url: https://opencode.ai/docs/providers
  - title: "OpenCode permissions"
    url: https://opencode.ai/docs/permissions
  - title: "OpenCode MCP servers"
    url: https://opencode.ai/docs/mcp-servers
  - title: "OpenCode skills"
    url: https://opencode.ai/docs/skills
  - title: "OpenCode CLI"
    url: https://opencode.ai/docs/cli
  - title: "OpenCode changelog"
    url: https://opencode.ai/changelog
  - title: "anomalyco/opencode"
    url: https://github.com/anomalyco/opencode
  - title: "OpenCode v2.7.0 release"
    url: https://github.com/anomalyco/opencode/releases/tag/v2.7.0
  - title: "opencode-native 0.1.0-preview.11"
    url: https://github.com/anomalyco/opencode/releases/tag/cli-rs-v0.1.0-preview.11
  - title: "Amp CLI getting started"
    url: https://ampcode.com/docs/cli
  - title: "Amp pricing"
    url: https://ampcode.com/docs/pricing
  - title: "Amp tools"
    url: https://ampcode.com/docs/tools
  - title: "Amp MCP"
    url: https://ampcode.com/docs/customize/mcp
  - title: "Amp skills"
    url: https://ampcode.com/docs/customize/skills
  - title: "Amp execute mode"
    url: https://ampcode.com/docs/cli/execute-mode
  - title: "Droid CLI quickstart"
    url: https://docs.factory.com/droid-cli/quickstart
  - title: "Droid CLI reference"
    url: https://docs.factory.com/droid-cli/cli-reference
  - title: "Factory pricing"
    url: https://factory.com/pricing
  - title: "Factory individual plans"
    url: https://docs.factory.com/pricing
  - title: "Droid MCP"
    url: https://docs.factory.com/harness/mcp
  - title: "Droid skills"
    url: https://docs.factory.com/harness/skills
  - title: "Droid sandbox"
    url: https://docs.factory.com/autonomy-and-safety/sandbox
  - title: "Droid autonomy level"
    url: https://docs.factory.com/autonomy-and-safety/auto-run
  - title: "Droid BYOK"
    url: https://docs.factory.com/model-independence/byok
  - title: "Droid Exec"
    url: https://docs.factory.com/droid-exec/overview
  - title: "Factory-AI/factory"
    url: https://github.com/Factory-AI/factory
  - title: "Cline CLI overview"
    url: https://docs.cline.bot/cline-cli/overview
  - title: "Installing Cline"
    url: https://docs.cline.bot/cline-cli/installation
  - title: "Cline MCP"
    url: https://docs.cline.bot/mcp/mcp-overview
  - title: "Cline skills"
    url: https://docs.cline.bot/customization/skills
  - title: "Cline is joining Replit"
    url: https://docs.cline.bot/joining-replit
  - title: "Replit acquires Cline"
    url: https://replit.com/news/replit-acquires-cline
  - title: "cline/cline"
    url: https://github.com/cline/cline
  - title: "goose quickstart"
    url: https://goose-docs.ai/docs/quickstart
  - title: "goose permission modes"
    url: https://goose-docs.ai/docs/guides/managing-tools/goose-permissions
  - title: "goose providers"
    url: https://goose-docs.ai/docs/getting-started/providers
  - title: "goose CLI commands"
    url: https://goose-docs.ai/docs/guides/goose-cli-commands
  - title: "aaif-goose/goose"
    url: https://github.com/aaif-goose/goose
  - title: "Aider installation"
    url: https://aider.chat/docs/install.html
  - title: "Aider LLM connections"
    url: https://aider.chat/docs/llms.html
  - title: "Aider Git integration"
    url: https://aider.chat/docs/git.html
  - title: "Aider-AI/aider"
    url: https://github.com/Aider-AI/aider
  - title: "aider-chat on PyPI"
    url: https://pypi.org/project/aider-chat/
  - title: "Kiro CLI docs"
    url: https://kiro.dev/docs/cli/
  - title: "Kiro pricing"
    url: https://kiro.dev/pricing/
  - title: "Kiro models"
    url: https://kiro.dev/docs/models/
  - title: "Kiro permissions"
    url: https://kiro.dev/docs/permissions/
  - title: "Kiro MCP"
    url: https://kiro.dev/docs/mcp/
  - title: "Kiro skills"
    url: https://kiro.dev/docs/skills/
  - title: "Kiro CLI headless mode"
    url: https://kiro.dev/docs/cli/headless/
  - title: "Kiro authentication"
    url: https://kiro.dev/docs/getting-started/authentication/
  - title: "Grok Build Terminal UI overview"
    url: https://docs.grok.com/build/overview
  - title: "Grok Build CLI reference"
    url: https://docs.grok.com/build/cli/reference
  - title: "Grok Build headless and scripting"
    url: https://docs.grok.com/build/cli/headless-scripting
  - title: "Grok Build permissions"
    url: https://docs.grok.com/build/features/permissions
  - title: "Grok Build sandbox"
    url: https://docs.grok.com/build/features/sandbox
  - title: "Grok Build MCP servers"
    url: https://docs.grok.com/build/features/mcp-servers
  - title: "Grok Build skills"
    url: https://docs.grok.com/build/features/skills-plugins-marketplaces
  - title: "Grok pricing"
    url: https://grok.com/pricing
  - title: "Grok usage limits"
    url: https://docs.grok.com/x-subscription/usage-limits
  - title: "Grok 5 Beta in Grok Build Agents Window"
    url: https://docs.grok.com/build/agents-window/models/grok-5-beta
  - title: "Grok 5 Beta API docs"
    url: https://docs.grok.com/developers/grok-5-beta
  - title: "Introducing Grok 5"
    url: https://spacexsi.com/news/grok-5
  - title: "Introducing Grok 5 (Beta)"
    url: https://forum.cursor.com/t/introducing-grok-5-beta/181640
  - title: "Grok Bot on X: doubled weekly limits through January 4"
    url: https://x.com/bot/status/2135511441415491678
  - title: "AI Tamer: What a coding agent is made of"
    url: https://aitamer.news/posts/anatomy-of-a-coding-agent/
  - title: "AI Tamer: What an agent harness actually is"
    url: https://aitamer.news/posts/what-an-agent-harness-is/
  - title: "AI Tamer: Claude Code sandbox hides SSH and cloud logins"
    url: https://aitamer.news/posts/claude-code-sandbox-hides-ssh-cloud-logins-auto-mode-hooks/
---

A coding CLI is a harness around a model: it reads the repo, proposes edits, runs commands, and decides when to ask you. The model still matters. The license, the login, the sandbox, and the default approval rule decide whether the tool can sit on a locked-down laptop or in CI. This guide compares eleven terminal-first agents as of 1 January 2027. Every license, price, and flag below comes from a vendor page or repository opened that day. Install scripts, `--version`, and `--help` were run on Linux x64 the same day. Signed-in coding tasks were left unrun. For the parts of a harness, see [what a coding agent is made of](/posts/anatomy-of-a-coding-agent/) and [what an agent harness actually is](/posts/what-an-agent-harness-is/).

Gemini CLI is in the notes because Google moved consumer Gemini CLI users to Antigravity CLI. Grok Build TUI is in the table because it is a terminal coding agent.

## What changed after 26 December

These notes cover vendor pages and posts opened on 1 January 2027. Holiday offers end on the dates the vendors named.

Antigravity CLI moved from 1.6.4 to [1.6.7](https://antigravity.google/docs/changelog/), published 31 December 2026. OpenCode moved from v2.6.7 to [v2.7.0](https://github.com/anomalyco/opencode/releases/tag/v2.7.0), published 29 December 2026. Factory's npm package `droid` moved from 1.42.0 to 1.44.1. Claude Code, Codex CLI, Cline, goose, Aider, and Gemini CLI kept the same latest tags seen on 26 December.

On 31 December 2026, SpaceX Super Intelligence published [Introducing Grok 5](https://spacexsi.com/news/grok-5). A [Grok community forum post](https://forum.cursor.com/t/introducing-grok-5-beta/181640) the same day announced the beta. The company says API pricing is 50% off during the beta and that usage limits are substantially higher. [Grok Build Agents Window docs](https://docs.grok.com/build/agents-window/models/grok-5-beta) list `grok-5-beta` for accounts with beta access. The [Terminal UI overview](https://docs.grok.com/build/overview) opened today still shows Grok 4.7 in its sample screen and was last updated 8 December 2026, so TUI availability of Grok 5 is unconfirmed. A local `grok models` run without a login listed only `default`.

OpenAI Codex lead Tibo posted a [full usage reset to start 2027](https://x.com/thsottiaux/status/2138805081932001443) at 01:10 UTC on 1 January. The post does not itemize plans, and it does not say whether the extra room stays after the reset.

[Claude's holiday 2026 usage promotion](https://support.claude.com/en/articles/19096155-holiday-2026-usage-promotion) runs from 21 December 2026 at 11am PT to 3 January 2027 at 4pm PT. Usage counts half toward five-hour and weekly limits on eligible Pro, Max, Ultra, Team, and seat-based Enterprise plans, including Claude Code. The offer does not apply to the API, usage credits, Amazon Bedrock, Claude Platform on AWS, Google Cloud, or Microsoft Foundry.

[Grok Bot posted](https://x.com/bot/status/2135511441415491678) on 22 December 2026 that weekly limits are doubled for all Grok Bot users through January 4. The post names Grok Bot. [Usage-limit docs](https://docs.grok.com/x-subscription/usage-limits) say paid seats share one weekly pool across eligible Grok and Grok Build surfaces. The announcement itself does not name Grok Build, so treat extra Grok Build room as unconfirmed until the usage page shows it.

Cline credits and ClinePass still end on 15 January 2027.

## Eleven CLIs at a glance

Versions are the latest GitHub release, npm or PyPI package, or local install seen on 1 January 2027, unless noted. Prices are list prices on the vendor pages that day.

| Tool | License / source | Models | Auth and list price | MCP and skills | Sandbox and approvals |
| --- | --- | --- | --- | --- | --- |
| Claude Code | Proprietary. GitHub repo has no SPDX license. Use follows Anthropic Consumer or Commercial Terms. Latest GitHub tag v2.1.358. Local install printed 2.1.358. | Claude models. Also Amazon Bedrock, Google Cloud Agent Platform, and Microsoft Foundry. Gateway docs say Anthropic does not support routing Claude Code to non-Claude models. | Claude Pro $20/month ($17/month billed annually), Max $100, Ultra $200. Free plan does not include Claude Code. Console API key also works. Holiday 2x usage runs through 3 Jan 2027, 4pm PT, on eligible paid plans. | MCP via `claude mcp add`. Agent Skills in `.claude/skills/`. | Permission modes include Manual, auto, plan, and `bypassPermissions`. Bash sandbox is off until you turn it on. Docs say the sandbox is not a security boundary. |
| OpenAI Codex CLI | Apache-2.0. Latest stable release rust-v0.180.0 (23 Dec 2026). Local install printed 0.180.0. | OpenAI models by default. Custom providers can use an env key, gateway OAuth, or a local model with no credentials. | Sign in with ChatGPT or an API key. ChatGPT Plus is $20/month with expanded Codex access; Pro starts at $100/month. Free and Go list limited Codex. A 1 Jan 2027 usage reset was announced on X. | MCP in `~/.codex/config.toml`. Skills as `SKILL.md` folders. | OS sandbox: Seatbelt on macOS, bubblewrap on Linux. Auto preset is workspace-write plus on-request approvals. |
| Google Antigravity CLI | Public GitHub repo `google-antigravity/antigravity-cli` has no SPDX license. Latest release 1.6.7 (31 Dec 2026). Local install printed 1.6.7. | Individual plan lists Gemini Helium and Hydrogen. Google AI Pro and Ultra also list Claude Sonnet 5.5 and Claude Opus 5.5. Gemini API key is supported. | Google account plans: Individual $0, Google AI Pro $19.99/month, Ultra from $99.99/month. Also Gemini API pay-as-you-go. | MCP in `mcp_config.json`. Skills. Gemini CLI extensions import as plugins. | Terminal sandbox uses Linux namespaces, macOS Seatbelt, or Windows AppContainer. `auto` mode turns the sandbox on where it is available. |
| OpenCode | MIT. Latest release v2.7.0 (29 Dec 2026). Local install printed 2.7.0. | Many providers, including ChatGPT sign-in, API keys, OpenRouter, Ollama, LM Studio, and vLLM. | You pay the model provider. OpenCode Go is listed at $10/month. | MCP local and remote. Skills in `.opencode/skills/` plus Claude and Agents compatibility paths. | Permission rules: allow, deny, or ask. Default policy allows most actions and asks before reading `.env` files. Docs warn that `shell` runs with the host user's authority. v2.7.0 adds an `opencode_api` permission. |
| Amp | Proprietary Sourcegraph product. No public source license found. Local installer on 1 Jan 2027 printed `0.0.1798761652-g8d5bf2`. | Amp-served models, plus ChatGPT and Claude subscriptions and BYOK. | Hobby is free with BYOK or credits. Individual $20/month includes $20 of Amp credits. Higher tiers $50, $100, $200. | MCP local and remote. Skills in `.agents/skills/`, including Claude skill paths. | Docs: "By default, Amp does not ask for approval before running tools." Isolated orbs and policy plugins are the recommended fences. |
| Factory Droid | Proprietary. Factory-AI/factory has no SPDX license. Local install and npm both showed 1.44.1. | Factory-managed models on paid plans. Free plan is bring-your-own inference. BYOK includes local models. | Free $0 with your own inference. Pro $20, Plus $100, Max $200 per month. | MCP stdio, HTTP, and SSE. Skills as `SKILL.md`. | Autonomy Off/Low/Medium/High. Optional OS sandbox: Seatbelt, bubblewrap, or Windows MXC. Sandbox is off until enabled. |
| Cline | Apache-2.0. Latest GitHub release v4.1.30 (16 Dec 2026). npm `cline` 3.0.77. Local install printed 3.0.77. | Any connected provider, including OpenRouter, Vercel AI Gateway, vendor keys, and local Ollama or LM Studio. | Cline accounts, credits, and ClinePass wind down. Credits work until 15 Jan 2027. After that, bring a provider key or a local model. | MCP wizard `cline mcp`. Skills in `.cline/skills/`. | CLI `--auto-approve` defaults to `true`. Docs say the CLI has no allow or deny list for shell commands; use a `PreToolUse` hook. |
| goose | Apache-2.0. Latest release v1.64.0 (17 Dec 2026). Local install printed 1.64.0. | Many providers, including local Ollama, LM Studio, and other OpenAI-compatible local servers. | You pay the provider. No goose subscription on the quickstart. | Extensions are MCP servers. Recipes package repeatable runs. | Permission modes: Autonomous (default), Manual Approval, Smart Approval. |
| Aider | Apache-2.0. PyPI lists 0.86.2 (12 Feb 2026). GitHub's latest tagged release is v0.86.0 (9 Aug 2025). Local install printed 0.86.2. | Most LLMs, including Ollama and OpenAI-compatible local APIs. | You pay the model provider. | Official docs opened today do not document MCP or Agent Skills. Local `aider --help` also showed no MCP or skills flags. | Pair-programmer loop. Git commits each edit. No agent sandbox is documented on the pages opened today. |
| AWS Kiro CLI | Proprietary AWS product. CLI 3.0.0 or later is a standalone `kiro-cli` binary. Local install printed 3.14.0. | Kiro catalog: Auto, Claude, GPT-5.6, Grok 4.7, and open-weight models, with plan and region limits. | Free: 50 credits/month. Pro $20, Pro+ $40, Pro Max $100, Power $200. CLI shares IDE pricing. | MCP stdio, HTTP, and SSE. Agent Skills in `.kiro/skills/` and, on CLI 3.7.1+, `.agents/skills/`. | Capability rules in `permissions.yaml`: deny, ask, allow, evaluate. Headless runs can use a stored login or a paid-plan API key. |
| Grok Build TUI | Proprietary SpaceXSI product. No public source license found on the docs pages opened today. Local install printed grok 2.0.31. | First-party Grok models on the weekly pool. Third-party models in Grok Build are billed separately on Premium, Super, and Ultra. Grok 5 Beta is documented for the Agents Window on accounts with beta access. | Free lists limited Grok Build agent requests. Plus $8, Premium $30, Super $100, Ultra $200. Sign in with a SpaceXSI account or `XAI_API_KEY`. | MCP via `grok mcp add`. Skills in `.grok/skills/`. | Auto is the default permission mode in the TUI when available. Sandbox is off by default. Profiles include workspace, read-only, and strict. |

## Claude Code

[Claude Code](https://code.claude.com/docs/en/overview) is Anthropic's agent for the terminal, IDE, desktop, and web. The [setup guide](https://code.claude.com/docs/en/setup) installs it with `curl -fsSL https://claude.ai/install.sh | bash` on macOS, Linux, and WSL. It needs a network connection and an Anthropic-supported country. The free claude.ai plan does not include Claude Code. [Pricing](https://claude.com/pricing) lists Pro at $20 a month, or $17 a month billed annually, with Claude Code included. A local install on 1 January 2027 printed `2.1.358 (Claude Code)`, matching the GitHub tag.

The [legal page](https://code.claude.com/docs/en/legal-and-compliance) puts use under Consumer Terms for Free, Pro, Max, and Ultra, and Commercial Terms for Team, Enterprise, and API users. The GitHub repository [anthropics/claude-code](https://github.com/anthropics/claude-code) publishes the product and a changelog. It does not carry an SPDX open-source license.

Models stay in the Claude family. You can sign in with a Claude plan, a Console API key, or a third-party platform such as [Amazon Bedrock](https://code.claude.com/docs/en/amazon-bedrock). Anthropic's [gateway docs](https://code.claude.com/docs/en/llm-gateway) say the company does not support routing Claude Code to non-Claude models.

[MCP](https://code.claude.com/docs/en/mcp) and [skills](https://code.claude.com/docs/en/skills) are first-class. Skills follow the Agent Skills `SKILL.md` layout. [Permission modes](https://code.claude.com/docs/en/permission-modes) include Manual, auto, plan, and `bypassPermissions`. With Claude Code v2.1.283 or later, auto mode is the built-in starting mode for interactive terminal and VS Code sessions. [Bash sandboxing](https://code.claude.com/docs/en/sandboxing) is off until you turn it on, and the docs say it is not a security boundary. A later default hides saved SSH and cloud logins from sandboxed commands; that change is covered in [Claude Code's sandbox and credential defaults](/posts/claude-code-sandbox-hides-ssh-cloud-logins-auto-mode-hooks/).

Headless use is `claude -p "query"` in the [CLI reference](https://code.claude.com/docs/en/cli-reference). Local `--help` lists `-p/--print` and `--permission-mode`. On v2.1.302 or later, `claude -p` with no permission mode starts in Manual, so CI needs allow rules or `--permission-mode auto`.

The [holiday usage promotion](https://support.claude.com/en/articles/19096155-holiday-2026-usage-promotion) still covers Claude Code on eligible paid plans through 3 January 2027 at 4pm PT.

Caveat: Claude Code is a strong default when the team already pays for Claude. It is a poor fit for a fully local or air-gapped model, and the unsandboxed default means you have to turn the sandbox on yourself.

## OpenAI Codex CLI

[Codex CLI](https://learn.chatgpt.com/docs/codex/cli) is OpenAI's terminal agent. The [openai/codex](https://github.com/openai/codex) repository is Apache-2.0. Install with `curl -fsSL https://chatgpt.com/codex/install.sh | sh`, or `npm install -g @openai/codex`. The latest stable GitHub release on 1 January 2027 was rust-v0.180.0, published 23 December. A local install printed `codex-cli 0.180.0`. GitHub also listed rust-v0.181.0 alpha builds; those are prereleases.

[Authentication](https://learn.chatgpt.com/docs/auth) is Sign in with ChatGPT or an API key. [ChatGPT pricing](https://chatgpt.com/pricing/) lists Plus at $20 a month with expanded Codex access, and Pro from $100 a month. Free lists limited Codex access on desktop. Go is $8 a month. API-key use is billed at API rates. Custom model providers can point at another endpoint, including a local model with no credentials.

[Approvals and security](https://learn.chatgpt.com/docs/agent-approvals-security) split sandbox mode from approval policy. The Auto preset is `--sandbox workspace-write --ask-for-approval on-request`. Local `--help` lists `--sandbox` and `--ask-for-approval`. [Sandboxing](https://learn.chatgpt.com/docs/sandboxing.md) uses Seatbelt on macOS. On Linux and WSL2, install `bubblewrap` first. [MCP](https://learn.chatgpt.com/docs/extend/mcp) and [skills](https://learn.chatgpt.com/docs/build-skills) are documented. Headless runs use [`codex exec`](https://learn.chatgpt.com/docs/developer-commands).

On 1 January 2027 at 01:10 UTC, Tibo posted: "Enjoy a full usage reset to start the year in style." The post does not name plans or buckets.

Caveat: the open-source CLI still wants OpenAI or a configured provider. Linux sandboxing depends on bubblewrap or unprivileged user namespaces.

## Google Antigravity CLI

Google's [19 May 2026 announcement](https://developers.googleblog.com/an-important-update-transitioning-gemini-cli-to-antigravity-cli/) moved consumer Gemini CLI users to Antigravity CLI. On 18 June 2026, Gemini CLI and Gemini Code Assist IDE extensions stopped serving Google AI Pro, Ultra, and free individual accounts. The [deprecation page](https://developers.google.com/gemini-code-assist/docs/deprecations/code-assist-individuals), updated 5 December 2026, repeats that cutoff. Enterprise Gemini CLI access on Code Assist Standard or Enterprise, and paid Gemini API keys, was left in place. [gemini-cli](https://github.com/google-gemini/gemini-cli) remains Apache-2.0, with latest release v0.74.1 on 17 December 2026.

Antigravity CLI is the `agy` binary. The [getting started guide](https://antigravity.google/docs/cli/) installs it with `curl -fsSL https://antigravity.google/cli/install.sh | bash`. A local install printed `1.6.7`. The [changelog](https://antigravity.google/docs/changelog/) dates 1.6.7 to 31 December 2026. The [migration guide](https://antigravity.google/docs/cli/gcli-migration/) converts Gemini CLI extensions with `agy plugin import gemini`, moves workspace skills to `.agents/skills/`, and requires Streamable HTTP for remote MCP. Legacy SSE endpoints are unsupported.

[Authentication](https://antigravity.google/docs/cli/install/) uses a Google account, Application Default Credentials, or a Gemini API key after `modelProvider` is set to `gemini`. [Pricing](https://antigravity.google/pricing/) lists Individual at $0 with Gemini Helium and Hydrogen, Google AI Pro at $19.99 a month, and Ultra from $99.99 a month. Paid Pro and Ultra also list Claude Sonnet 5.5 and Claude Opus 5.5. The [sandbox docs](https://antigravity.google/docs/cli/sandbox/) describe OS isolation and `agy --sandbox`. Local `--help` lists `--sandbox` and `-p`. [Headless mode](https://antigravity.google/docs/cli/headless/) is `agy -p "..."`. After migration, the [CLI reference](https://antigravity.google/docs/cli/reference/) documents `/plan` and `/swarm`. [Execution modes](https://antigravity.google/docs/cli/modes/) include `auto` where the sandbox is available. The public [antigravity-cli](https://github.com/google-antigravity/antigravity-cli) repository lists no SPDX license.

Caveat: consumer Gemini CLI stopped serving those individual accounts on 18 June 2026. Antigravity CLI is tied to Google accounts or Gemini API billing. The GitHub repo lists no SPDX license.

## OpenCode

[OpenCode](https://opencode.ai/docs) is an open source coding agent from Anomaly. The [anomalyco/opencode](https://github.com/anomalyco/opencode) repository is MIT. Latest release [v2.7.0](https://github.com/anomalyco/opencode/releases/tag/v2.7.0) shipped 29 December 2026. The [changelog](https://opencode.ai/changelog) says scripts in Code Mode can call allowlisted OpenCode API routes, `fetch()` replaces the standalone `webfetch` tool, and a new `opencode_api` permission covers those calls. A preview [`opencode-native`](https://github.com/anomalyco/opencode/releases/tag/cli-rs-v0.1.0-preview.11) terminal client also appeared on 30 December. This guide stays with the documented `opencode` CLI. Install with `curl -fsSL https://opencode.ai/v2/install | bash` or `npm install -g @opencode/cli`. A local install printed `opencode v2.7.0`.

[Providers](https://opencode.ai/docs/providers) include API keys, ChatGPT sign-in, OpenRouter, and local servers. OpenCode probes Ollama at `http://127.0.0.1:11434`, LM Studio at `http://127.0.0.1:1234/v1`, and vLLM at `http://127.0.0.1:8000/v1`. [Permissions](https://opencode.ai/docs/permissions) are ordered allow, deny, or ask rules. The default policy allows most actions and asks before reading `.env` files. External-directory access is allowed unless you add a rule. The docs warn that shell commands run with the host user's filesystem, process, and network authority.

[MCP](https://opencode.ai/docs/mcp-servers) and [skills](https://opencode.ai/docs/skills) are documented, including Claude skill paths. Headless use is [`opencode run`](https://opencode.ai/docs/cli). Local `--help` lists `run`. OpenCode Go is listed at $10 a month on the intro page.

Caveat: the default permission set is permissive. Treat OpenCode as a local harness you must fence, especially on untrusted trees.

## Amp

[Amp](https://ampcode.com/docs/cli) is Sourcegraph's terminal agent. Install with `curl -fsSL https://ampcode.com/install.sh | bash`. The CLI supports macOS, Linux, and Windows through WSL. Threads can run locally, in an Amp orb, or on a connected runner. A local install on 1 January 2027 printed `0.0.1798761652-g8d5bf2`.

[Pricing](https://ampcode.com/docs/pricing) lists Hobby as free: BYOK, linked ChatGPT or Claude subscriptions, or Amp credits. Individual is $20 a month and includes $20 of Amp credits. Megawatt 50, Megawatt 100, and Gigawatt are $50, $100, and $200. For individuals and non-enterprise workspaces, Amp says it does not add a markup to providers' API prices.

[MCP](https://ampcode.com/docs/customize/mcp) and [skills](https://ampcode.com/docs/customize/skills) are documented. [Tools](https://ampcode.com/docs/tools) states that Amp does not ask for approval before running tools, and points untrusted work at a policy plugin or an isolated environment. [Execute mode](https://ampcode.com/docs/cli/execute-mode) is `amp -x "prompt"`. Local `--help` lists `-x, --execute`. CI should set `AMP_API_KEY`.

Caveat: Amp is a hosted product with a local CLI. The default is autonomous tool use. There is no public source license for the CLI.

## Factory Droid

[Droid](https://docs.factory.com/droid-cli/quickstart) is Factory's CLI. The [CLI reference](https://docs.factory.com/droid-cli/cli-reference) installs it with `curl -fsSL https://app.factory.ai/cli | sh` or `npm install -g droid`. Interactive mode is `droid`. Headless mode is `droid exec`. A local install printed `1.44.1`, matching npm. The docs example `droid@0.174.0` is a pin example.

[Factory pricing](https://factory.com/pricing) lists Free at $0 with bring-your-own inference, Pro at $20 a month, Plus at $100, and Max at $200. [Individual plans](https://docs.factory.com/pricing) say Free can sign in with ChatGPT, GitHub Copilot, OpenRouter, or Vercel AI Gateway, or connect API keys or a custom endpoint. [BYOK](https://docs.factory.com/model-independence/byok) includes local models. Factory says API keys remain local and are not uploaded to Factory servers.

[MCP](https://docs.factory.com/harness/mcp) and [skills](https://docs.factory.com/harness/skills) are documented. Skill `allowed-tools` is metadata, and Factory says it is not a runtime sandbox. [Autonomy](https://docs.factory.com/autonomy-and-safety/auto-run) is Off, Low, Medium, or High. The [sandbox](https://docs.factory.com/autonomy-and-safety/sandbox) uses Seatbelt, bubblewrap, or Windows MXC, and is enabled with `sandbox.enabled`. [Droid Exec](https://docs.factory.com/droid-exec/overview) is read-only by default; `--auto low|medium|high` opts into edits. Local `droid exec --help` lists `--auto`.

Caveat: paid plans use Factory-managed inference and rolling rate limits. Enterprise lists on-premise deployment as a sales feature. The [Factory-AI/factory](https://github.com/Factory-AI/factory) repository lists no SPDX license.

## Cline

[Cline](https://github.com/cline/cline) is Apache-2.0 and ships as a CLI, IDE extension, desktop app, and SDK. The [CLI overview](https://docs.cline.bot/cline-cli/overview) installs with `npm i -g cline`. The [install page](https://docs.cline.bot/cline-cli/installation) asks for Node.js 20 or later. A local install printed `3.0.77`.

On 16 December 2026, [Replit announced it had acquired Cline](https://replit.com/news/replit-acquires-cline). Cline's [joining Replit guide](https://docs.cline.bot/joining-replit) says the open-source apps still run on your computer with any provider you connect. New Cline account sign-ups closed on 16 December. Credits and ClinePass work until 15 January 2027. After that date, Cline and ClinePass leave the provider lists.

[MCP](https://docs.cline.bot/mcp/mcp-overview) and [skills](https://docs.cline.bot/customization/skills) remain. Local models use `cline local`. Headless JSON output is `cline --json "task"`. The CLI overview says `--auto-approve` defaults to `true`, and that the CLI has no allow or deny list for shell commands. Local `--help` lists `--json` and `--auto-approve`.

Caveat: the hosted Cline account is going away. The Apache-2.0 CLI remains usable with your own keys or a local model. Default auto-approve is a sharp edge for CI and for untrusted repos.

## goose

[goose](https://goose-docs.ai/docs/quickstart) is an Apache-2.0 agent under the Agentic AI Foundation. The [aaif-goose/goose](https://github.com/aaif-goose/goose) repository's latest release on 1 January 2027 was v1.64.0, published 17 December. A local install printed `1.64.0`. Install the CLI with `curl -fsSL https://github.com/aaif-goose/goose/releases/download/stable/download_cli.sh | bash`.

The quickstart offers a local model with no API key, or a provider key. [Providers](https://goose-docs.ai/docs/getting-started/providers) include Ollama, LM Studio, and other local OpenAI-compatible servers. Extensions are MCP servers. [Permission modes](https://goose-docs.ai/docs/guides/managing-tools/goose-permissions) are Autonomous, Manual Approval, and Smart Approval. Autonomous is the default. Headless runs use [`goose run`](https://goose-docs.ai/docs/guides/goose-cli-commands). Local `goose run --help` lists `-t, --text`.

Caveat: goose is provider-neutral and MCP-native. Out of the box it is autonomous. You have to choose a tighter permission mode yourself.

## Aider

[Aider](https://aider.chat/docs/install.html) is Apache-2.0 pair programming in the terminal. Install with `python -m pip install aider-install` and `aider-install`, or `curl -LsSf https://aider.chat/install.sh | sh`. [PyPI](https://pypi.org/project/aider-chat/) lists 0.86.2, uploaded 12 February 2026. GitHub's latest tagged release is still [v0.86.0](https://github.com/Aider-AI/aider) from 9 August 2025. A local install printed `aider 0.86.2`.

[LLM docs](https://aider.chat/docs/llms.html) cover cloud APIs, OpenRouter, and local models through Ollama or an OpenAI-compatible API. [Git integration](https://aider.chat/docs/git.html) commits each edit with a message, which makes `/undo` and review straightforward. Aider's own model list still names Gemini 2.5 Pro, DeepSeek R1 and V3, Claude 3.7 Sonnet, and OpenAI o3, o4-mini and GPT-4.1 as the ones it works best with. That list is the project's, and it lags the 2026 model catalogs.

Caveat: Aider is the small, git-centric option. The official pages opened today do not document MCP, Agent Skills, or an OS sandbox. Local `--help` also showed no MCP or skills flags. Release cadence has slowed.

## AWS Kiro CLI

[Kiro CLI](https://kiro.dev/docs/cli/) runs the Kiro agent in the terminal. Version 3.0.0 or later is a standalone `kiro-cli` binary. Install with `curl -fsSL https://cli.kiro.dev/install | bash`, then run `kiro-cli` in a project. The default harness on 3.0.0 or later is V3, shared with Kiro IDE and Kiro Web. A local install printed `kiro-cli 3.14.0`. Headless docs say a local `--no-interactive` run that names no harness starts V2, so CI should pass `--v3` or `--v2`.

[Pricing](https://kiro.dev/pricing/) is shared with the IDE. Free includes 50 credits a month. Pro is $20, Pro+ $40, Pro Max $100, and Power $200. Add-on credits are $0.04 each. [Models](https://kiro.dev/docs/models/), updated 24 December 2026, are Kiro-hosted, with plan and region limits. Free includes Auto, Claude Sonnet 4.5, Claude Haiku 4.5, and selected open-weight models. Paid plans add GPT-5.6, Claude Opus 5.5, and Grok 4.7, among others. Grok 5 is not on that models page.

[Permissions](https://kiro.dev/docs/permissions/) are capability rules in `permissions.yaml`. [MCP](https://kiro.dev/docs/mcp/) and [skills](https://kiro.dev/docs/skills/) work in the CLI. [Headless mode](https://kiro.dev/docs/cli/headless/) can use a stored login or `KIRO_API_KEY`. Local `kiro-cli chat --help` lists `--no-interactive`. [Authentication docs](https://kiro.dev/docs/getting-started/authentication/) say API keys are only for Pro, Pro+, Pro Max, and Power.

Caveat: Kiro is a credit-metered AWS product. The CLI docs opened today do not describe a local-model or BYOK path. Enterprise and GovCloud have separate billing.

## Grok Build TUI

[Grok Build TUI](https://docs.grok.com/build/overview) runs Grok Build in the terminal as the `grok` command. The overview installs it with `curl -fsSL https://x.ai/cli/unified/install.sh | bash`. A local install printed `grok 2.0.31`. Sign-in is a SpaceXSI account, device code with `grok login --device-auth`, or `XAI_API_KEY` for CI.

[Pricing](https://grok.com/pricing) lists Free with limited Grok Build agent requests, Plus at $8 a month, Premium at $30, Super at $100, and Ultra at $200. Third-party models in Grok Build are billed separately. [Usage-limit docs](https://docs.grok.com/x-subscription/usage-limits) say paid seats share one weekly pool across eligible Grok and Grok Build surfaces.

[MCP](https://docs.grok.com/build/features/mcp-servers) uses `grok mcp add`. [Skills](https://docs.grok.com/build/features/skills-plugins-marketplaces) live in `.grok/skills/` and `~/.grok/skills/`. [Permissions](https://docs.grok.com/build/features/permissions) include Ask, Auto, and Always-approve. Auto is the default in the TUI when the feature is available. [Sandbox](https://docs.grok.com/build/features/sandbox) is off by default and uses Landlock on Linux and Seatbelt on macOS. Headless use is [`grok -p`](https://docs.grok.com/build/cli/headless-scripting). Local `--help` lists `-p/--single`, `--permission-mode`, and `--sandbox`.

Grok 5 Beta is documented on the [Agents Window model page](https://docs.grok.com/build/agents-window/models/grok-5-beta) and the [API page](https://docs.grok.com/developers/grok-5-beta). Access is limited. Whether the TUI model picker lists Grok 5 is unconfirmed.

Caveat: Grok Build TUI is a hosted product with a local binary. The sandbox is off until you turn it on. Grok 5 is a limited beta.

## When to pick which

These picks follow the constraints on the vendor pages. They are a starting map drawn from the docs.

| Workflow | Start here | Why the docs support that pick |
| --- | --- | --- |
| Heavy Rust or C++ repos | Claude Code, Codex CLI, Kiro CLI, or Grok Build TUI | All four document multi-file agent loops, git, and headless review. Trial compile times and sandbox friction on your tree. Aider still helps for focused, git-committed edits. |
| Multi-file refactors | Claude Code, Codex CLI, Antigravity CLI, OpenCode, Droid, Grok Build TUI | Each documents a terminal agent that edits across files. Antigravity documents `/plan` for a reviewable plan and `/swarm` for parallel workers. |
| Enterprise compliance | Claude Code on Bedrock or Foundry; Codex with ChatGPT Enterprise; Kiro Enterprise; Factory Enterprise; Amp Enterprise | These pages document SSO, retention, residency, or admin controls. Confirm the current contract. A public CLI license is a separate question from the hosted control plane. |
| Air-gapped or local models | OpenCode, goose, Aider, Cline | Each documents Ollama or another local OpenAI-compatible server. Codex can target a local provider with no credentials. Droid BYOK includes local models, and the CLI still talks to Factory unless you stay on Free with a local endpoint. |
| Budget | OpenCode, goose, Aider, Cline with your own key or a local model; Antigravity Individual; Kiro Free; Amp Hobby with BYOK; Grok Free or Plus | You pay the model host, or you stay inside a free quota. Watch Cline's 15 January 2027 account cutoff. Holiday usage offers end in early January. |
| CI and headless automation | `claude -p`, `codex exec`, `agy -p`, `opencode run`, `amp -x`, `droid exec`, `cline --json`, `goose run`, `kiro-cli chat --no-interactive`, `grok -p` | Each vendor documents a non-interactive command. Set allow rules first. Amp, goose, and Cline default toward running tools without asking. |

## Try the documented install

These commands are copied from the official install pages opened on 1 January 2027. Each installer was run on Linux x64 that day, then `--version` or the equivalent. Signed-in coding tasks were left unrun. Output will vary by version and account.

Claude Code, from the [setup guide](https://code.claude.com/docs/en/setup). Local `--version` printed `2.1.358 (Claude Code)`:

```bash
curl -fsSL https://claude.ai/install.sh | bash
claude --version
```

Codex CLI, from the [openai/codex README](https://github.com/openai/codex). Local `--version` printed `codex-cli 0.180.0`:

```bash
curl -fsSL https://chatgpt.com/codex/install.sh | sh
codex --version
```

Antigravity CLI, from the [getting started guide](https://antigravity.google/docs/cli/). Local `--version` printed `1.6.7`:

```bash
curl -fsSL https://antigravity.google/cli/install.sh | bash
agy --version
```

OpenCode, from the [intro docs](https://opencode.ai/docs). Local `--version` printed `opencode v2.7.0`:

```bash
curl -fsSL https://opencode.ai/v2/install | bash
opencode --version
```

Amp, from the [CLI docs](https://ampcode.com/docs/cli). Local `amp version` printed `0.0.1798761652-g8d5bf2`:

```bash
curl -fsSL https://ampcode.com/install.sh | bash
amp version
```

Droid, from the [CLI reference](https://docs.factory.com/droid-cli/cli-reference). Local `--version` printed `1.44.1`:

```bash
curl -fsSL https://app.factory.ai/cli | sh
droid --version
```

Cline, from the [install page](https://docs.cline.bot/cline-cli/installation). Local `--version` printed `3.0.77`:

```bash
npm install -g cline
cline --version
```

goose, from the [quickstart](https://goose-docs.ai/docs/quickstart). Local `--version` printed `1.64.0`:

```bash
curl -fsSL https://github.com/aaif-goose/goose/releases/download/stable/download_cli.sh | bash
goose --version
```

Aider, from the [install docs](https://aider.chat/docs/install.html). Local `--version` printed `aider 0.86.2`:

```bash
curl -LsSf https://aider.chat/install.sh | sh
aider --version
```

Kiro CLI, from the [CLI docs](https://kiro.dev/docs/cli/). Local `--version` printed `kiro-cli 3.14.0`:

```bash
curl -fsSL https://cli.kiro.dev/install | bash
kiro-cli --version
```

Grok Build TUI, from the [Terminal UI overview](https://docs.grok.com/build/overview). Local `--version` printed `grok 2.0.31`:

```bash
curl -fsSL https://x.ai/cli/unified/install.sh | bash
grok --version
```

Headless one-liners, also from vendor docs. Local `--help` confirmed the flags named here:

```bash
claude -p "explain this function"
codex exec "summarize this repository"
agy -p "In one sentence, what is a git rebase?"
opencode run "Explain this repository"
amp -x "summarize this repo"
droid exec "analyze code quality"
cline --json "list TODO comments"
goose run -t "summarize this repository"
kiro-cli chat --no-interactive "your prompt here"
grok -p "Explain this codebase"
```

The Antigravity headless page shows sample model text after `agy -p`. That sample is Google's documentation example.

## Why this matters

The useful split in late 2026 and the first days of 2027 is license and login, then sandbox and default approvals, then whether the harness can point at a model you already host. A team that needs Claude on Bedrock, a local Ollama model, and a CI job with no prompt will not get all three from one CLI. Read the permission default before the first unattended run, and re-check Cline's January 2027 account cutoff, Google's Gemini CLI migration, holiday usage windows, and Grok 5 beta access if those tools are already in your scripts.
