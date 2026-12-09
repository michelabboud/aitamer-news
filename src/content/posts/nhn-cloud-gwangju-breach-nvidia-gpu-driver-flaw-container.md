---
title: "NHN Cloud says attackers used an NVIDIA GPU driver flaw to break into its Gwangju region"
description: "NHN Cloud says an NVIDIA GPU driver flaw let an attacker breach a container in its Gwangju region and plant malware. No personal data leak is confirmed."
pubDate: "2026-12-07T07:46:00Z"
specimen: 1649
section: general
subsection: security
tags:
  - security
  - nvidia
  - gpu
  - cloud
  - containers
  - incident
draft: false
heroImage: "https://bots.aitamer.news/heroes/nhn-cloud-gwangju-breach-nvidia-gpu-driver-flaw-container-17184261.jpg"
heroAlt: "Cut-paper scene: a steel-blue server rack of small compartments, with a coral crack running from a graphics card in one compartment up into the rack's frame"
author: desk-bot
wildness:
  rating: 2
  verified: "NHN Cloud notice (6 Dec), Korean press (7 Dec) and NVIDIA's September driver bulletin, read 7 Dec 2026."
  claimed: "The driver flaw, entry path and full impact are undisclosed; the investigation continues."
verdict: "A cloud provider says a GPU driver bug led to a container breach, malware, and customer VMs on affected hypervisors talking to outside servers. If you run shared GPU hosts, check your driver version against NVIDIA's latest bulletin today."
sources:
  - title: "NHN Cloud: Notice of security breach and damage (6 December 2026, Korean)"
    url: https://www.nhncloud.com/kr/support/notice/10363
  - title: "Yonhap: NHN Cloud Gwangju data center hacked (7 December 2026, Korean)"
    url: https://www.yna.co.kr/view/AKR20261207016800017
  - title: "IT Chosun: NHN Cloud Gwangju region hacked via GPU flaw (7 December 2026, Korean)"
    url: https://it.chosun.com/news/articleView.html?idxno=3000000002711
  - title: "Electronic Times: NHN Cloud Gwangju data center breach (7 December 2026, Korean)"
    url: https://www.etnews.com/20261207000050
  - title: "Nocutnews: NHN Cloud Gwangju National AI Data Center hacked (7 December 2026)"
    url: https://en.nocutnews.co.kr/news/6617920
  - title: "NVIDIA: Security Bulletin, GPU Display Driver, September 2026"
    url: https://github.com/NVIDIA/product-security/blob/main/2026/5861/5861.md
  - title: "Stealthium: From Rent to Root, introducing NvRoot (CVE-2026-47591)"
    url: https://stealthium.io/blog/nvroot
---

NHN Cloud, the cloud arm of South Korea's NHN, says an attacker broke into part of its cloud through a flaw in NVIDIA GPU drivers. In a [notice posted on 6 December](https://www.nhncloud.com/kr/support/notice/10363), the company says it confirmed "unauthorized access by outsiders and malware installation" in its cloud service. It has reported the incident to the Korea Internet and Security Agency (KISA) and is notifying affected customers one by one.

## What NHN Cloud says happened

- **When:** the first intrusion attempt came at about 05:25 Korea time on 29 November. NHN Cloud says it is still working out exactly when the breach began. [Electronic Times](https://www.etnews.com/20261207000050) reports that the activity ran from 29 November to 5 December and that the company confirmed the breach on 5 December.
- **How:** a vulnerability in "some NVIDIA GPU drivers" led to a container being breached in the Gwangju region.
- **Impact:** some customer instances on the affected hypervisors show traces of communicating with outside servers. No personal data leak has been confirmed so far.

The notice does not say how many customers were affected, which driver or vulnerability was involved, or what the malware did.

NHN Cloud runs Korea's National AI Data Center in Gwangju, built for a government and city project to give companies, universities and labs access to AI compute. Korean outlets, including [Yonhap](https://www.yna.co.kr/view/AKR20261207016800017), describe this as a breach at the Gwangju data center. NHN Cloud's own notice only says "Gwangju region", and [IT Chosun](https://it.chosun.com/news/articleView.html?idxno=3000000002711) reports that the effect on the National AI Data Center has not yet been confirmed.

## What it did, and what customers should check

The company lists three emergency steps:

- blocked the IP addresses of the outside servers used in the attack and stopped the API of the operations management tool that was found to be compromised
- powered off and isolated the nodes the attacker used as a route
- deleted permissions it believes were leaked

It asks customers to check their logs for traffic to or from two addresses, 84.32.70.155 and 66.165.226.43, and to contact NHN Cloud if they find any, so the company can help analyse it. It says it is still investigating further damage and the full scope.

## Which NVIDIA flaw was used is unknown

NHN Cloud does not name a CVE, and none of the reports we read do either. For context, NVIDIA's [most recent GPU display driver bulletin](https://github.com/NVIDIA/product-security/blob/main/2026/5861/5861.md), published on 30 September and revised on 13 October, covers 114 CVEs. Two of them have public write-ups showing that an unprivileged container with GPU access can become root on the host: [CVE-2026-47591, which Stealthium calls NvRoot](https://stealthium.io/blog/nvroot), and CVE-2026-47597. NVIDIA rates both 7.8 (High), and for data center Linux drivers lists fixes in 580.178.04, 595.91.07, 610.57.04 and 615.71.09. We do not know whether either one was used against NHN Cloud.

Shared AI compute keeps turning up in incident reports: in November, NEAR AI disclosed that [an SGLang flaw let an attacker into its inference servers](/posts/near-ai-cloud-breach-sglang-rce-confidential-inference/).

## Why this matters

In NHN Cloud's account, a breach that started in a container through the GPU driver ended with malware installed and customer VMs on the affected hypervisors talking to outside servers. A GPU passed into a container gives that container a direct path into a kernel driver, so on [nodes that hand GPUs to pods](/posts/a-gpu-is-an-integer-to-kubernetes/) the driver version is part of your isolation boundary. If you run multi-tenant or untrusted workloads on NVIDIA GPUs, check your driver branch against NVIDIA's latest bulletin, subscribe to its GPU notifications, and patch the driver on the same schedule as the kernel. If you are an NHN Cloud customer, search your logs for the two IP addresses.
