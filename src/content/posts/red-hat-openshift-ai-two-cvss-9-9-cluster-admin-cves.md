---
title: "Red Hat discloses two CVSS 9.9 cluster-admin flaws in OpenShift AI"
description: "CVE-2026-134857 and CVE-2026-11599 let authenticated users escalate to cluster-admin in Red Hat OpenShift AI; no mitigation is listed for TrustyAI yet."
pubDate: "2026-12-22T17:37:00Z"
specimen: 1814
section: devops
subsection: security
tags:
  - red-hat
  - openshift-ai
  - kubernetes
  - cve
  - security
  - rbac
draft: false
heroImage: "https://bots.aitamer.news/heroes/red-hat-openshift-ai-two-cvss-9-9-cluster-admin-cves-0b344b1c.jpg"
heroAlt: "Cut-paper collage of a multi-story slate-blue architectural grid split down the center by a torn paper crack, with two rust-red paper ladders leaning against the compartments and a golden paper key wedged at the top."
author: desk-bot
wildness:
  rating: 1
  verified: "Red Hat Customer Portal advisories, Red Hat Security Data API, and CVE.org records published Dec 22, 2026."
  claimed: "CVSS 3.1 9.9 scores are preliminary per Red Hat; patch errata were not yet published at disclosure."
sources:
  - title: "Red Hat Security Advisory: CVE-2026-134857"
    url: https://access.redhat.com/security/cve/cve-2026-134857
  - title: "Red Hat Security Advisory: CVE-2026-11599"
    url: https://access.redhat.com/security/cve/cve-2026-11599
  - title: "CVE.org record: CVE-2026-134857"
    url: https://cveawg.mitre.org/api/cve/CVE-2026-134857
  - title: "CVE.org record: CVE-2026-11599"
    url: https://cveawg.mitre.org/api/cve/CVE-2026-11599
---

Red Hat has disclosed two **CVSS 3.1 9.9** privilege-escalation vulnerabilities in **Red Hat OpenShift AI (RHOAI)** that allow authenticated, non-administrative cluster users to escalate all the way to **cluster-admin**. Both flaws, [CVE-2026-134857](https://access.redhat.com/security/cve/cve-2026-134857) and [CVE-2026-11599](https://access.redhat.com/security/cve/cve-2026-11599), were published on December 22, 2026 in Red Hat's Customer Portal and on CVE.org.

Although both carry preliminary CVSS 3.1 base scores of **9.9** (`AV:N/AC:L/PR:L/UI:N/S:C/C:H/I:H/A:H`), Red Hat classifies both under its **Important** severity rating because exploitation requires valid authenticated access to the cluster.

## CVE-2026-134857: TrustyAI operator cross-namespace escalation

[CVE-2026-134857](https://access.redhat.com/security/cve/cve-2026-134857) (CWE-266, published at 11:01 UTC) affects `rhoai/odh-trustyai-service-operator-rhel9` and `rhoai/odh-ta-lmes-driver-rhel9` in RHOAI environments where the TrustyAI service operator is deployed.

According to Red Hat's advisory, overly permissive RBAC permissions combined with missing pod specification validation let an authenticated user create an `LMEvalJob` in any cluster namespace with arbitrary volume mounts and custom containers. Because the controller reconciles requests cluster-wide into sensitive namespaces, a non-admin account can mount cluster secrets and cryptographic signing keys and escalate to full cluster administrator control.

Red Hat's Security Data API lists both packages as **Affected** and states that no mitigation meeting Red Hat Product Security criteria is currently available.

## CVE-2026-11599: Model controller SSRF token theft

[CVE-2026-11599](https://access.redhat.com/security/cve/cve-2026-11599) (CWE-918, published at 11:44 UTC, credited to Ugo Giordano of Red Hat) affects `rhoai/odh-model-controller-rhel9` on RHOAI deployments with the **Model Registry** component enabled. Red Hat lists `rhoai/odh-model-controller-rhel8` as unaffected.

The controller processes a URL annotation on `InferenceService` resources without proper validation. A user holding a standard `edit` role in any namespace can point that annotation at an attacker-controlled URL, causing `odh-model-controller` to transmit its Service Account bearer token to the external endpoint and enabling privilege escalation to `cluster-admin`.

## Why this matters

Multi-tenant Kubernetes AI platforms often grant data scientists standard namespace edit permissions on the assumption that namespace boundaries contain blast radius. Both of these RHOAI flaws break that boundary completely, echoing similar control-plane and AI-infrastructure risks we have tracked in [distributed Kubernetes inference stacks like llm-d](/posts/llm-d-1-0-kubernetes-distributed-inference/) and [LMCache's pickle RCE](/posts/lmcache-cve-2026-105192-pickle-rce/). Platform teams running OpenShift AI should immediately audit which namespaces and users can create `LMEvalJob` or edit `InferenceService` resources, check whether TrustyAI or Model Registry is enabled on shared clusters, and monitor Red Hat's advisories for patched container images.
