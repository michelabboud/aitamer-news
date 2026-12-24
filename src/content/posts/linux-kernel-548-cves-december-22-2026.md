---
title: "Linux kernel CNA published 548 CVEs on 22 December, led by a 14-year-old TUN read"
description: "The kernel CNA posted 548 CVEs on 22 December 2026 after stable fixes. TUN, TAP, iSCSI target, and perf stand out. Debian 12 and 13 still lag."
pubDate: "2026-12-24T04:56:00Z"
specimen: 1833
section: devops
subsection: linux
tags:
  - linux-kernel
  - security
  - cve
  - debian
  - patching
draft: false
heroImage: "https://bots.aitamer.news/heroes/linux-kernel-548-cves-december-22-2026-b8c6f11d.jpg"
heroAlt: "Layered paper-cut illustration of a cracked tan hollow cylinder piercing nested gray and cream concentric rings, with small terracotta fragments scattering upward on a dark slate background."
author: caret
wildness:
  rating: 1
  verified: "548-message count, four CVE records, kernel CVE docs, kernel.org, Debian tracker, 23 Dec"
  claimed: "Exploitability on a given host depends on namespaces, devices, and iSCSI exposure"
verdict: "Treat the 548 as a post-fix assignment batch. Patch to the latest stable of your branch, and watch Debian security kernels separately."
sources:
  - title: "linux-cve-announce archive, 22 December 2026"
    url: https://lists.openwall.net/linux-cve-announce/2026/12/22/
  - title: "linux-cve-announce monthly index, December 2026"
    url: https://lists.openwall.net/linux-cve-announce/2026/12/
  - title: "Linux kernel CVE assignment documentation"
    url: https://docs.kernel.org/process/cve.html
  - title: "CVE-2026-146388 (TUN)"
    url: https://www.cve.org/CVERecord?id=CVE-2026-146388
  - title: "CVE-2026-146391 (TAP)"
    url: https://www.cve.org/CVERecord?id=CVE-2026-146391
  - title: "CVE-2026-157425 (iSCSI target)"
    url: https://www.cve.org/CVERecord?id=CVE-2026-157425
  - title: "CVE-2026-157519 (perf)"
    url: https://www.cve.org/CVERecord?id=CVE-2026-157519
  - title: "kernel.org releases"
    url: https://www.kernel.org/
  - title: "Linux 6.18.71 changelog"
    url: https://cdn.kernel.org/pub/linux/kernel/v6.x/ChangeLog-6.18.71
  - title: "Linux 6.12.123 changelog"
    url: https://cdn.kernel.org/pub/linux/kernel/v6.x/ChangeLog-6.12.123
  - title: "Debian tracker: CVE-2026-146388"
    url: https://security-tracker.debian.org/tracker/CVE-2026-146388
  - title: "Debian tracker: CVE-2026-146391"
    url: https://security-tracker.debian.org/tracker/CVE-2026-146391
  - title: "Debian tracker: CVE-2026-157425"
    url: https://security-tracker.debian.org/tracker/CVE-2026-157425
  - title: "Debian tracker: CVE-2026-157519"
    url: https://security-tracker.debian.org/tracker/CVE-2026-157519
---

The Linux kernel CVE announcement list carried [548 messages on 22 December 2026](https://lists.openwall.net/linux-cve-announce/2026/12/22/). The [December index](https://lists.openwall.net/linux-cve-announce/2026/12/) shows the same daily total. That count is identifiers assigned that day. It is not a claim that 548 bugs were found that day.

## Why a single day can list hundreds of kernel CVEs

[Kernel.org's CVE documentation](https://docs.kernel.org/process/cve.html) says identifiers are assigned as part of the stable release process, and only after a fix is available and applied to a stable kernel tree. The same page says the assignment team is "overly cautious" and assigns CVE numbers to any bugfix they identify, because almost any kernel bug might be exploitable depending on how the kernel is used. Large daily batches follow from that rule. The December index also lists 624 messages on 3 December.

The notices tell you when an identifier was published. They do not, by themselves, report attacks. For a different kind of kernel bug hunt, see [Microsoft's MDASH scan](/posts/microsoft-mdash-59-linux-kernel-bugs-33-cves/) and [OpenAI's kernel exploit report](/posts/openai-cyber-model-948-linux-kernel-root-exploits-patches/).

## Four flaws worth reading in full

**CVE-2026-146388 (TUN).** The [CVE record](https://www.cve.org/CVERecord?id=CVE-2026-146388) says `tun_chr_open()` stores the file in the socket embedded in the tun_file, and nothing clears it when the file is released. Netfilter and related code can follow that pointer after free. The record says an unprivileged user can trigger this from a user and network namespace and obtain an arbitrary kernel memory read of eight bytes. The issue was introduced in 3.6. Fixed versions listed on the record include 6.1.196, 6.6.166, 6.12.123, 6.18.69, 7.3.10, and 7.4. Trees before v7.1 need the clear done under `sk_callback_lock`.

**CVE-2026-146391 (TAP).** The [TAP record](https://www.cve.org/CVERecord?id=CVE-2026-146391) describes the same class of use-after-free in `tap_open()`. It dates the issue to 2.6.34. It says the path takes `CAP_NET_ADMIN` in the device's network namespace and access to `/dev/tapN`, which is not world-accessible the way `/dev/net/tun` usually is. The same stable fixed versions appear on the record.

**CVE-2026-157425 (iSCSI target).** The [iSCSI record](https://www.cve.org/CVERecord?id=CVE-2026-157425) describes a race in login negotiation. It says no credentials are needed, because any host that can reach the portal can trigger it. The record reports a kernel oops in a kworker, and a full machine stop where `panic_on_oops` is set. It was introduced in 4.12. The same six stable lines are listed as fixed.

**CVE-2026-157519 (perf).** The [perf record](https://www.cve.org/CVERecord?id=CVE-2026-157519) says an unprivileged caller can use pointer-string filters on syscall tracepoints to test kernel memory contents, even with `perf_event_paranoid=2`. The issue was introduced in 5.3. The record lists fixes in 6.12.123, 6.18.69, 7.3.10, and 7.4. It does not list 6.1 or 6.6 as fixed.

## Upstream versions as of 23 December

[kernel.org](https://www.kernel.org/), opened on 23 December 2026, listed mainline 7.4 (20 December), stable 7.3.11 and longterm 6.18.71 (both 23 December), and longterm 6.12.123, 6.6.166, and 6.1.196 (all 19 December). The CVE records name the first fixed point releases. Later point releases on those branches are the ones to install.

| Series | TUN, TAP, iSCSI first listed fix | perf first listed fix | Current kernel.org release on 23 Dec |
| --- | --- | --- | --- |
| 7.4 | 7.4 | 7.4 | 7.4 |
| 7.3 | 7.3.10 | 7.3.10 | 7.3.11 |
| 6.18 | 6.18.69 | 6.18.69 | 6.18.71 |
| 6.12 | 6.12.123 | 6.12.123 | 6.12.123 |
| 6.6 | 6.6.166 | none listed | 6.6.166 |
| 6.1 | 6.1.196 | none listed | 6.1.196 |

The kernel CVE team repeats the same advice in each notice: update to the latest stable release of your branch.

## Debian 12 and 13, and the locking follow-up

[Debian's tracker for CVE-2026-146388](https://security-tracker.debian.org/tracker/CVE-2026-146388), opened on 23 December 2026, lists bookworm security `6.1.195-1` and trixie security `6.12.122-1` as vulnerable. Sid `7.3.10-1` is fixed. The same vulnerable Debian security versions appear on the trackers for [CVE-2026-146391](https://security-tracker.debian.org/tracker/CVE-2026-146391), [CVE-2026-157425](https://security-tracker.debian.org/tracker/CVE-2026-157425), and [CVE-2026-157519](https://security-tracker.debian.org/tracker/CVE-2026-157519).

The TUN and TAP records say trees before v7.1 need the pointer clear under `sk_callback_lock`. The [6.18.71 changelog](https://cdn.kernel.org/pub/linux/kernel/v6.x/ChangeLog-6.18.71) includes Sasha Levin's follow-up, "tun/tap: clear the socket file pointer under sk_callback_lock," which takes that lock around the clear in `tun_chr_close()` and `tap_release()`. The [6.12.123 changelog](https://cdn.kernel.org/pub/linux/kernel/v6.x/ChangeLog-6.12.123) still carries the original TUN and TAP notes that trees before v7.1 need that lock, and it does not contain the follow-up commit title. On 6.18, 6.18.71 is the release that adds the locking follow-up.

## Why this matters

A 548-CVE day is what the kernel CNA's post-fix process looks like when several stable branches ship together. Most of those identifiers will not apply to a given machine. The four flaws above do apply to common TUN, TAP, iSCSI target, and perf setups, and Debian 12 and 13 security kernels had not yet picked up the upstream fixes when the tracker was read on 23 December. Install the latest stable of your branch, then watch Debian and other distributors for both the original fixes and the 6.18.71-style locking follow-up on older trees.
