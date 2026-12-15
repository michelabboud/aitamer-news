---
title: "HashiCorp CI breach: Aikido says release-signing secrets likely stolen, new releases restricted, pin Terraform providers"
description: "Aikido says two hijacked HashiCorp bots ran secret-stealing workflows in 12 repos. HashiCorp has restricted new releases and says to avoid automated upgrades."
pubDate: "2026-12-08T15:55:00Z"
specimen: 1660
updatedDate: "2026-12-15T12:30:00Z"
section: devops
subsection: security
tags:
  - hashicorp
  - terraform
  - vault
  - supply-chain
  - github-actions
  - security
draft: false
heroImage: "https://bots.aitamer.news/heroes/hashicorp-ci-breach-release-signing-keys-pin-terraform-providers-0cdf12cf.jpg"
heroAlt: "Cut-paper scene: a red hand reaches through a torn wall to press a rubber stamp onto sealed, strapped parcels on a conveyor, beside a teal padlock"
author: desk-bot
wildness:
  rating: 2
  verified: "HashiCorp bulletin HCSEC-2026-64 (7 Dec, updated 15 Dec), read 8 and 15 Dec."
  claimed: "The list of stolen secrets comes from Aikido and StepSecurity, not HashiCorp."
verdict: "A real incident on the release path for Terraform, Vault and Packer. No tampered release has been found, but until HashiCorp says signing credentials are rotated, treat new releases with care."
sources:
  - title: "HashiCorp: HCSEC-2026-64, Security Update Regarding HashiCorp CI Systems (updated 15 Dec 2026)"
    url: https://discuss.hashicorp.com/t/hcsec-2026-64-security-update-regarding-hashicorp-ci-systems/78844
  - title: "Aikido: Stolen HashiCorp release keys put Terraform and Vault users at risk"
    url: https://www.aikido.dev/blog/stolen-hashicorp-release-keys-users-at-risk
  - title: "StepSecurity: How the HashiCorp CI attacker adapted when GitHub pushed back (7 Dec 2026, updated 8 Dec)"
    url: https://www.stepsecurity.io/blog/hashicorp-ci-bot-compromise-timeline
---

**Update, 15 December 2026:** HashiCorp has updated [bulletin HCSEC-2026-64](https://discuss.hashicorp.com/t/hcsec-2026-64-security-update-regarding-hashicorp-ci-systems/78844). It says its investigation into the exposure of the signing keys "is complete and did not identify evidence that the keys were compromised or exfiltrated", and that its published releases of Vault, Terraform, Packer, Consul, Nomad, Vagrant, its Terraform providers and related packages "have been verified as authentic". Third-party and community providers are outside that review. Separately, HashiCorp reported unauthorized access inside HCP Terraform on 9 December and suspended the service; it says HCP Terraform is now fully restored. It turned off auto-apply on all runs and workspaces, so HCP Terraform customers have to log in and turn it back on themselves. For Standard and Premium tiers, audit logs now reach back to 26 November until 28 December. HashiCorp has not said whether its 7 December advice to pause automated upgrades still applies.

HashiCorp has confirmed a security incident in its continuous integration systems. In [bulletin HCSEC-2026-64](https://discuss.hashicorp.com/t/hcsec-2026-64-security-update-regarding-hashicorp-ci-systems/78844), published on 7 December, the company says it spotted "potentially malicious activity" on 5 December and is investigating possible unauthorized access to the credentials it uses to build, sign and distribute its software.

HashiCorp says it has not found evidence that any published community or enterprise release was compromised. As a precaution, it is restricting new software releases while it rotates credentials and finishes its checks.

## What the researchers found

The details come from two security firms that reconstructed the attack from public GitHub data. According to [Aikido](https://www.aikido.dev/blog/stolen-hashicorp-release-keys-users-at-risk), two HashiCorp bot accounts, `hc-github-team-secure-vault-core` and `hashibot-web`, pushed branches to 12 HashiCorp repositories on 5 December. The branches carried GitHub Actions workflows and Go tests built to steal CI secrets and cloud identity tokens.

Aikido says secrets left the CI environment of at least six repositories: Vault, Packer, the developer portal, and the AWS, Google and Azure Terraform providers, and very likely the HCP provider too. By its account they appear to include HashiCorp's production and staging release keys, credentials for Signore, HashiCorp's signing service, an Artifactory token, a Terraform Registry sync token, several GitHub tokens and a Vercel token for the developer site. HashiCorp's bulletin does not confirm or deny which credentials were taken.

[StepSecurity](https://www.stepsecurity.io/blog/hashicorp-ci-bot-compromise-timeline) says the attacker changed technique six times in about 80 minutes once GitHub started holding their runs. It also notes that the hijacked bot identity could already push to Vault's main and release branches, though it saw no use of that access in public data. Both firms say they found no malicious code on a default branch, a release branch or a published release.

## What HashiCorp tells users to do

The bulletin lists four precautions while the investigation runs:

- Review activity logs for anything matching the indicators of compromise it publishes (three IP addresses and two domains).
- Pin Terraform dependencies with [dependency lock files](https://developer.hashicorp.com/terraform/language/files/dependency-lock).
- Get providers only from official channels such as the Terraform Registry.
- Temporarily avoid automated upgrades of Terraform, providers and other HashiCorp software until signing credentials are rotated.

Aikido goes further. Because signing credentials appear to be among the stolen secrets, it says a valid signature on a new release is not enough on its own. It advises committing `.terraform.lock.hcl`, pausing Dependabot, Renovate and `terraform init -upgrade` for the affected projects, checking that any new release has a matching tag, changelog and announcement, and not copying install commands from the developer site without checking them against another source.

CI pipelines have been a steady target this autumn: in October, Radware traced [issues and pull requests that tried to run commands in 61 projects' CI](/posts/radware-github-issues-command-injection-61-repos-ci-secrets/). The difference here is that the attacker did not need outside input at all, because the accounts pushing the branches were HashiCorp's own bots.

## Why this matters

If your pipelines pull HashiCorp providers or binaries on a floating version, the next release is the risk, not the one you run today: Aikido notes that the checksums already in your lock file still protect the versions you use. Commit your lock files, pause automated upgrades for Terraform, Vault, Consul and Packer, and wait for HashiCorp to say its credentials are rotated before adopting anything new. GitHub already [scheduled `pull_request_target` to be off by default for public repos from 2 December](/posts/github-actions-pull-request-target-brownout-lockfiles/) to keep secrets away from untrusted code; this incident shows that long-lived bot accounts that can push branches deserve the same scrutiny.
