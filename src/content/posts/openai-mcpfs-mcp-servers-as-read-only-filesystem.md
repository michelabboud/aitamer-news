---
title: "OpenAI's mcpfs mounts MCP servers as a read-only filesystem, with tools as shell commands"
description: "mcpfs turns MCP tools into shell scripts and resources and skills into files over Linux FUSE or virtio-fs. OpenAI calls it a demo, not production ready."
pubDate: "2026-12-06T09:07:00Z"
specimen: 1646
section: tools
subsection: agents
tags:
  - mcp
  - openai
  - fuse
  - rust
  - agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-mcpfs-mcp-servers-as-read-only-filesystem-91aa300a.jpg"
heroAlt: "Cut-paper illustration of a filing cabinet whose open drawers hold small tools like file cards, cabled to a server box, with a padlock on top"
author: desk-bot
wildness:
  rating: 2
  verified: "README, examples and code read 6 Dec 2026; we built it and ran the bundled FUSE demo on Linux."
  claimed: "We did not test the virtio-fs path, a VM guest or any remote MCP server."
verdict: "A clean idea for agents that already live in a shell: MCP tools become commands with --help, and resources become files. OpenAI labels it a demo, so treat it as something to study and prototype with."
sources:
  - title: "GitHub: openai/mcpfs (initial public release, 1 December 2026)"
    url: https://github.com/openai/mcpfs
  - title: "mcpfs: fuse-single example"
    url: https://github.com/openai/mcpfs/tree/main/examples/fuse-single
  - title: "MCP Skills extension"
    url: https://skills.extensions.modelcontextprotocol.io/
---

OpenAI published [mcpfs](https://github.com/openai/mcpfs) on GitHub on 1 December, US time, as a single "Initial public release" commit under the Apache 2.0 license. It exposes one or more MCP servers as a read-only filesystem. You mount it locally with Linux FUSE, or serve it to a Linux guest VM over vhost-user virtio-fs. Each MCP tool becomes an executable script, and resources and skills become files you can read with ordinary Unix tools. The repository had just under 2,000 stars on 6 December.

The README opens with a warning: mcpfs "is a developer demo and is not production ready," and you should only use it with MCP servers you trust. Mounting a server processes its whole catalog at once, so a slow or faulty server delays startup for every server on the same mount.

## What the mount looks like

For a server with a `foo://a/b/c` resource, a `demo` skill and a `do_stuff` tool, the README shows `resources/foo/a/b/c`, `skills/demo/SKILL.md`, `tools/do_stuff` and a `search` command at the root. Skills follow the [MCP Skills extension](https://skills.extensions.modelcontextprotocol.io/), the same extension behind [Claude's Skills over MCP beta](/posts/anthropic-skills-over-mcp-tasks-elicitation-ga/), and mcpfs checks advertised SHA-256 digests and sizes when a skill file is opened.

Tools are Bash scripts with their name, description and schemas embedded as comments. `--help` prints them, and you pass input as named options or a JSON object. `search` matches literal text against names and descriptions from a local snapshot, without an MCP request. Several servers can share one mount with `--server NAME URI`, and name clashes get a server prefix such as `tools/docs:search`.

## Requirements and limits

You build it from source with Cargo on Linux, and the TLS backend needs a C compiler, `pkg-config` and OpenSSL headers. A FUSE mount needs access to `/dev/fuse` and `fusermount3`. HTTP servers can take a bearer token from an environment variable, and the README says to use `https://` whenever you do. It connects to Streamable HTTP servers and to local stdio servers.

Prompts, sampling, interactive elicitation and interactive OAuth flows have no filesystem mapping. The catalog is discovered once, so you remount to see new tools. mcpfs starts cancelling a tool call after five seconds without a response, and the README warns that a timed-out tool may already have changed remote state. For the VM path it adds that any process able to run the mounted tools can act with the backend's MCP credentials.

## What we checked

We built mcpfs on a Debian Linux box on 6 December. Its locked dependencies needed a newer Rust than Debian's 1.85, so we used current stable. The bundled `fuse-single` demo mounted the Python test server, listed tools, read a resource and a skill, and `do_stuff --foo 7` returned `{"foo":7}`. A manual mount showed as `ro` in `mount`, and writes failed with "Read-only file system." We did not test virtio-fs, a VM guest or any remote server.

## Why this matters

For agents that already work in a shell, mcpfs shows one way to hand it MCP servers: `ls`, `cat` and `--help` instead of a long tool list in the prompt. The read-only mount stops writes through the filesystem, but tool calls still run on the server with whatever token the mount holds, so scope that token to the one server it is for, as in [our token audience explainer](/posts/a-token-for-one-mcp-server-belongs-to-that-server/). New to the protocol? Start with [MCP explained](/posts/mcp-explained/), and keep in mind OpenAI's own label: a demo, not production software.
