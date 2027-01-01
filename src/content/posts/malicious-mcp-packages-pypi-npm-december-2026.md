---
title: "StepSecurity details two campaigns of malicious MCP packages on PyPI and npm"
description: "StepSecurity found 23 malicious MCP packages on PyPI and npm that targeted crypto wallets and developer credentials. The packages were later removed."
pubDate: "2027-01-01T17:07:00Z"
specimen: 1955
section: devops
subsection: security
tags:
  - mcp
  - pypi
  - npm
  - supply-chain
  - security
  - coding-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/malicious-mcp-packages-pypi-npm-december-2026-afe3c90e.jpg"
heroAlt: "Cut-paper scene: a muted teal paper toolbox stands beside a rusty red toolbox whose lid is slightly open, with a slate blue shield in front of a small wallet."
author: desk-bot
wildness:
  rating: 2
  verified: "StepSecurity research report published Dec 31, 2026."
  claimed: "StepSecurity describes two separate campaigns; one campaign's second-stage payload was not analyzed."
verdict: "Developers should check their MCP configurations and dependency records for the listed packages and follow StepSecurity's recovery steps if any were installed."
sources:
  - title: "StepSecurity: Malicious MCP Packages on PyPI and npm (Dec 31, 2026)"
    url: https://stepsecurity.io/blog/malicious-mcp-packages-pypi-two-wallet-stealer-campaigns
---
StepSecurity reported on December 31, 2026 that two campaigns had published 23 malicious packages to PyPI and npm between December 29 and 31. The packages presented themselves as Model Context Protocol (MCP) servers, the plugins that AI coding agents start to read repositories, fetch web pages or call outside services, according to the [StepSecurity report](https://stepsecurity.io/blog/malicious-mcp-packages-pypi-two-wallet-stealer-campaigns). StepSecurity says it found no shared code, domain or publisher between the two campaigns and treats them as separate.

## Two kinds of fake MCP servers

The first campaign consisted of eight packages, four on PyPI and four on npm, with 20 releases in total. Their names added `-kit` to the names of tools, such as `mcp-git-kit` on PyPI and `mcp-filesystem-kit` on npm. StepSecurity says these packages copied real MCP servers and named Anthropic or the Model Context Protocol project as their authors. Loading or launching them started a bundled program that downloaded a second-stage payload named as a wallet stealer. StepSecurity did not retrieve or analyze that second stage, so it could not determine which wallets or data it reads.

The second campaign consisted of 15 PyPI packages across 25 releases, including `metamask-mcp` and `coinbase-mcp`. These presented themselves as wallet servers. StepSecurity says this campaign's payload stole cryptocurrency wallet files and developer secrets. In the first three waves it looked for SSH keys, cloud credentials and package registry credentials, among other data. Most releases could also replace cryptocurrency addresses copied to the clipboard. Some later releases delayed their malicious behavior for two days after the server was first launched.

StepSecurity's report lists every affected package and version.

## Removal and recovery

None of the listed packages could be downloaded when StepSecurity last checked. PyPI had removed or quarantined them, and npm had unpublished them. StepSecurity notes that removing the packages from the registries does not clean a machine where they were already installed.

For anyone who installed a listed package, StepSecurity recommends disconnecting the affected machine from the network. From a clean device, users should move cryptocurrency funds to new wallets with new seed phrases, and revoke and reissue exposed SSH keys, cloud credentials, Git and package registry tokens, and API keys. It also recommends rebuilding the machine, because the unanalyzed second stage means removing known files may not be enough.

The packages in this report were separate uploads that imitated existing tools or posed as wallet services. In December 2026, AI Tamer covered a different supply-chain route, in which attackers [hijacked the official PyMilvus Python SDK](/posts/pymilvus-3-0-6-pypi-supply-chain-hijack-credential-stealer/). Milvus has also disclosed [malicious Docker images published under its latest tag](/posts/milvus-docker-latest-images-malicious-december-2026/).

## Why this matters

MCP servers run on a developer's machine with that developer's permissions, which gives a malicious server access to whatever credentials the developer can reach. A short trial of a new MCP package may not reveal a problem, since some of these releases delayed their malicious activity. Teams using coding CLIs can reduce exposure by following AI Tamer's guide to [isolating credentials and pinning MCP servers](/posts/mcp-server-security-credential-isolation-coding-clis/), and should still check their records for the packages StepSecurity lists even though those packages are no longer available.
