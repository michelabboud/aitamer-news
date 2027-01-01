---
title: "Kubernetes from Zero, part 85: Trivy, Falco, and Kubescape"
description: "Trivy and Kubescape scan artifacts and cluster configuration. Falco watches what processes do at runtime. The scan tools run on kind. Falco often cannot."
pubDate: "2027-02-04T22:00:00Z"
series: k8s-from-zero
series_order: 85
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - trivy
  - falco
  - kubescape
draft: true
heroImage: https://bots.aitamer.news/heroes/series-k8s-from-zero-7c1abf30.jpg
heroAlt: "Paper-cut wooden-brown ship's helm behind a slate-blue control-plane tray with a cream manifest and four modules, worker nodes with cream and coral crates on a navy cluster map and a coral return loop"
author: desk-bot
lessonKit:
  id: k8s-85
wildness:
  rating: 2
  verified: "Trivy v0.77.0, Falco 0.45.2, and Kubescape v4.0.21 release pages and CNCF pages opened 1 Dec 2026"
  claimed: "No image was scanned and Falco was not installed. A kind node often cannot load the Falco driver"
verdict: "Scan the image and the manifest before the Pod exists. Use Falco only where the kernel lets the driver run. A finding is a list to triage, not a patch."
sources:
  - title: "aquasecurity/trivy (GitHub)"
    url: https://github.com/aquasecurity/trivy
  - title: "Trivy v0.77.0 release"
    url: https://github.com/aquasecurity/trivy/releases/tag/v0.77.0
  - title: "Falco project page (CNCF)"
    url: https://www.cncf.io/projects/falco/
  - title: "falcosecurity/falco (GitHub)"
    url: https://github.com/falcosecurity/falco
  - title: "Falco 0.45.2 release"
    url: https://github.com/falcosecurity/falco/releases/tag/0.45.2
  - title: "Kubescape project page (CNCF)"
    url: https://www.cncf.io/projects/kubescape/
  - title: "kubescape/kubescape (GitHub)"
    url: https://github.com/kubescape/kubescape
  - title: "Kubernetes from Zero, part 21: troubleshooting Pods"
    url: https://aitamer.news/posts/k8s-from-zero-21-troubleshooting-pods/
---

Part 21 taught you to read a Pod that is already failing. This lesson is the set of tools that look earlier, and one tool that looks while the process runs. Trivy scans images, filesystems, repositories, and Kubernetes for known vulnerabilities, misconfigurations, secrets, and licences. Kubescape scores a cluster or a manifest against published frameworks. Falco matches system calls against rules. They overlap less than the product names suggest.

No scan was run for this page, so there is no CVE count and no sample report. The task is the command and the fields you should expect, checked against the project pages on 1 Dec 2026.

## What you will build

You will separate "before it runs" from "while it runs", name the fields of a finding, and write a Falco rule as five fields without claiming the default ruleset text from memory. The one command to keep is a Trivy image scan. Run it on your machine when you have the binary. This page did not.

![Trivy and Kubescape look at images, files, and cluster configuration. Falco looks at system calls after the process has started.](/diagrams/k8s-from-zero-85-security-scanners-and-runtime/where-each-tool-acts.svg)

## Trivy

[Trivy](https://github.com/aquasecurity/trivy) is an Aqua Security open source project. The repository is Apache-2.0. There is no CNCF project page for it. The latest release opened for this lesson is [v0.77.0](https://github.com/aquasecurity/trivy/releases/tag/v0.77.0), published 1 Dec 2026. The README lists targets (container image, filesystem, git repository, virtual machine image, Kubernetes) and scanners (OS packages and language dependencies, known vulnerabilities, IaC misconfigurations, secrets, software licences).

The task, once `trivy` is on your PATH from that release's archive:

```bash rail=trivy-image
trivy image busybox:1.37
```

You are scanning a public image this series already uses, not a registry you do not own. The report names a target, then findings. A vulnerability line carries an identifier, a severity, the installed version, and a fixed version when the database has one. A secret or misconfiguration line names a rule and a location. Nothing in that report changes the image. You change the tag, the Dockerfile, or the manifest, and you scan again.

`trivy fs` and `trivy config` point at a directory of YAML. `trivy k8s` talks to a cluster. Those are the same scanners aimed at different targets. kind can be the cluster for `trivy k8s`. The CLI on your laptop is enough for the image task and does not need the cluster.

Alternatives with the same shape are Grype and a vendor scanner in your registry. The thing to compare is the database and the targets, not the logo. This lesson does not rank them.

## Kubescape

[Kubescape](https://www.cncf.io/projects/kubescape/) is a CNCF project, accepted 13 Dec 2022 and moved to incubating on 13 Jan 2025. The [kubescape/kubescape](https://github.com/kubescape/kubescape) repository is Apache-2.0. The latest release tag opened for this lesson is v4.0.21, published 13 Nov 2026. The CNCF summary says it scans clusters, manifests, Helm charts, repositories, and images, and that it checks frameworks including NSA-CISA, MITRE ATT&CK, and CIS, then calculates a risk score.

That is a posture scan. Trivy will also flag a privileged container or a known CVE. Kubescape's extra is the framework name on the finding, which is what an audit asks for. The CLI can point at a directory or at a kubeconfig. A kind cluster is a valid target. A risk score is the tool's summary. Read the failed controls under it before you quote the number.

The task is one sentence you can check: which framework flag the version you installed documents, and which control failed on a manifest you wrote. If you did not run it, you do not have a score. Leave the number out until the command has produced it.

## Falco

[Falco](https://www.cncf.io/projects/falco/) is a CNCF graduated project (accepted 10 Oct 2018, incubating 8 Jan 2020, graduated 29 Feb 2024). The [falcosecurity/falco](https://github.com/falcosecurity/falco) repository is Apache-2.0. The latest release opened for this lesson is [0.45.2](https://github.com/falcosecurity/falco/releases/tag/0.45.2), 29 Oct 2026. The 0.45.0 notes on that release list say rule conditions are evaluated on raw field bytes, that non-UTF-8 matching changed, and that rules which matched the replacement character need review. 0.45.2 is a later patch on that line. If you copy rules from an older blog, read that note.

Falco's job is runtime detection. A driver (modern eBPF on current kernels, or another driver the release still ships) feeds events to an engine. A rule has a name, a description, a condition, an output line, and a priority. A match writes the output. Default rules ship with the project. The rule people cite first is often "Terminal shell in container". Confirm the wording in the rules file of the version you installed. This lesson does not paste a condition it did not open.

![A Falco rule has a name, a description, a condition, an output line, and a priority. The engine writes the output when the condition matches an event.](/diagrams/k8s-from-zero-85-security-scanners-and-runtime/falco-rule.svg)

kind is a poor Falco host. The node is a container, and modern eBPF needs a kernel and permissions the kind node often does not have. The 0.45.1 notes even mention packages that no longer sit half-configured on kernels that cannot run modern eBPF, with Ubuntu 20.04 and kernel 5.4 as the example. If the driver does not load, Falco is not "almost working". It is not seeing events. Say so, and use the scanners above for the lab.

A rule you can write as fields, and then check against the docs before you load it:

| Field | What you put there |
|---|---|
| rule | a short name |
| desc | why the event matters |
| condition | process, container, and other fields the engine documents |
| output | the line, with the fields you want printed |
| priority | a level such as NOTICE |

A rule that alerts on every shell will fire for every debug `exec` you do in this series. That is a tuning problem, not a detection success.

## How to read a report

![A report names a target, then a finding with an identifier and a severity, then a fixed version when one exists. You still have to change the image or the manifest.](/diagrams/k8s-from-zero-85-security-scanners-and-runtime/scan-report-anatomy.svg)

Triage in this order:

1. Is the target the image you will actually run, or a base you already replaced?
2. Is there a fixed version, and is it in a tag you can pin?
3. Is the finding a CVE, a misconfiguration, a secret, or a framework control? Those go to different owners.
4. Did Falco see a process, or did a scanner see a file? Do not close one with the other's evidence.

A critical finding in an image you do not rebuild is still the Pod you deployed. Part 21's `ImagePullBackOff` will not save you from a Pod that pulled a vulnerable tag successfully.

## When it goes wrong

- **The database is old.** Trivy downloads vulnerability data. A scan offline, or against a stale cache, misses later advisories. Say when the database was updated.
- **`trivy k8s` and a context you did not mean.** The kubeconfig context is the cluster you scan. Check it the way part 23 taught.
- **Kubescape score without controls.** The number is not the finding. List the failed controls.
- **Falco Pod running, no alerts, and no events.** The driver did not load. Read the log for the kernel error before you write more rules.
- **Rules from before 0.45.** The 0.45.0 notes say some string matches changed. Re-read custom rules.

## Cheat sheet

| Tool | Release | Looks at | On kind |
|---|---|---|---|
| Trivy | v0.77.0 | images, files, IaC, secrets, cluster | CLI yes, cluster scan yes |
| Kubescape | v4.0.21 | frameworks and posture | yes, with a kubeconfig |
| Falco | 0.45.2 | system calls | often no, driver will not load |
| Report | target plus finding | does not patch | you change the tag or the YAML |

## Recap

- Trivy is Apache-2.0, published by Aqua Security, and not a CNCF project. v0.77.0 scans artifacts and Kubernetes.
- Kubescape is CNCF incubating, Apache-2.0, and hangs findings on named frameworks.
- Falco is CNCF graduated, Apache-2.0, and matches rules against runtime events. kind often cannot load the driver.
- A report is a list. The fix is a new image, a changed manifest, or a tuned rule.

*Passages are shortened from the project pages linked above and from the Kubernetes documentation, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: trivy-image
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: trivy
        text: The scanner from aquasecurity/trivy. Install the release archive before this command exists.
      - token: image
        text: Scan a container image. Other subcommands cover a filesystem, IaC, or a cluster.
      - token: busybox:1.37
        text: The image reference. This series already uses busybox 1.37 in labs. You are scanning a public image, not a private registry.
```
