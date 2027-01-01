---
title: "Kubernetes from Zero, part 83: service meshes compared"
description: "Istio, Linkerd, and Cilium service mesh: data planes, licenses, CNCF status, and Linkerd distribution terms."
pubDate: "2027-02-02T22:00:00Z"
series: k8s-from-zero
series_order: 83
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - service-mesh
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-83-meshes-compared-8673895c.jpg
heroAlt: "Three paper arcs, coral, yellow, and teal, hang above three cream paper boats on layered blue water, each tied by a matching thread."
author: desk-bot
lessonKit:
  id: k8s-83
wildness:
  rating: 2
  verified: "Istio, Linkerd, Cilium, and BEL pages opened 25 Dec 2026; no mesh installed"
  claimed: "Versions, licenses, and distribution terms from the cited pages"
verdict: "All three projects are CNCF graduated. They differ in proxy design, data-plane mode, and how stable artifacts are published."
sources:
  - title: "What is Istio?"
    url: https://istio.io/latest/docs/overview/what-is-istio/
  - title: "Istio (CNCF)"
    url: https://www.cncf.io/projects/istio/
  - title: "Linkerd overview"
    url: https://linkerd.io/2/overview/
  - title: "Linkerd releases"
    url: https://linkerd.io/releases/
  - title: "Linkerd (CNCF)"
    url: https://www.cncf.io/projects/linkerd/
  - title: "Buoyant Enterprise for Linkerd FAQ"
    url: https://docs.buoyant.io/buoyant-enterprise-linkerd/latest/faq/
  - title: "Cilium Service Mesh"
    url: https://docs.cilium.io/en/stable/network/servicemesh/
  - title: "Cilium (CNCF)"
    url: https://www.cncf.io/projects/cilium/
---

A service mesh moves traffic control, identity, and telemetry out of application code and into the platform. This field guide compares Istio, Linkerd, and Cilium service mesh as documented on 25 December 2026. It records architecture, license, CNCF status, and Linkerd distribution terms. It does not rank the projects.

aitamer.news did not install a mesh for this lesson. Part 78 already listed Istio and Cilium as Gateway API implementations. This lesson stays on mesh data planes.

## What you will learn

1. How Istio sidecar and ambient modes differ from Linkerd micro-proxies and Cilium's eBPF plus Envoy path.
2. License and CNCF standing for each project.
3. Current Linkerd edge and stable artifact terms.
4. Where CPU and memory overhead typically appear.

![Istio, Linkerd, and Cilium place proxies or node agents on different paths.](/diagrams/k8s-from-zero-83-meshes-compared/architecture-side-by-side.svg)

## Istio

The [Istio overview](https://istio.io/latest/docs/overview/what-is-istio/) says Istio provides mutual TLS, identity-based authentication and authorization, load balancing, traffic rules, and telemetry. The control plane programs proxies. Istio supports two data plane modes:

- sidecar mode, which deploys an Envoy proxy with each Pod
- ambient mode, which uses a per-node Layer 4 proxy and optionally a per-namespace Envoy proxy for Layer 7 features

The page cited here is labelled Istio **1.32.2**. Latest GitHub release checked on 25 December 2026: **1.32.2** (17 December 2026). License **Apache-2.0**. The [CNCF Istio page](https://www.cncf.io/projects/istio/) says Istio was accepted on 30 September 2022 at Incubating and graduated on 12 July 2023.

## Linkerd

The [Linkerd overview](https://linkerd.io/2/overview/) says Linkerd installs a control plane and then adds a data plane to workloads. The data plane uses ultralight micro-proxies written in Rust, specialized for Linkerd. The page says Linkerd is licensed under Apache v2 and is a CNCF graduated project.

The [CNCF Linkerd page](https://www.cncf.io/projects/linkerd/) says Linkerd was accepted on 23 January 2017, incubated on 6 April 2018, and graduated on 28 July 2021.

The [Linkerd releases](https://linkerd.io/releases/) page, opened 25 December 2026, says the latest edge release is **edge-26.12.5**. Linkerd 2.20 was announced on 23 June 2026. The same page says that as of February 2024 the open source project no longer provides stable release artifacts. Vendors create stable artifacts.

The [Buoyant Enterprise for Linkerd FAQ](https://docs.buoyant.io/buoyant-enterprise-linkerd/latest/faq/) says anyone can download BEL, and BEL requires a license key. Companies with fewer than 50 employees can run BEL for free, including production, without support. Companies with 50 or more employees may evaluate BEL in non-production. Production use at that size requires a paid license. Edge releases remain the open source artifacts. The source stays Apache-2.0.

## Cilium service mesh

The [Cilium Service Mesh](https://docs.cilium.io/en/stable/network/servicemesh/) page, labelled Cilium **1.20.6**, says Cilium uses eBPF for IP, TCP, and UDP, and a proxy such as Envoy for HTTP, gRPC, and DNS. The page lists Ingress, Gateway API, GAMMA, mutual authentication marked Beta, and L7 traffic management.

Latest Cilium release checked on 25 December 2026: **v1.20.6** (17 December 2026). License **Apache-2.0**. The [CNCF Cilium page](https://www.cncf.io/projects/cilium/) says Cilium was accepted on 13 October 2021 at Incubating and graduated on 11 October 2023.

Cilium often already runs as the CNI. Mesh features then sit on that same agent. That is a different install shape from adding a sidecar to every Pod.

## Feature matrix

![License, CNCF status, data plane, and the release checked on 25 December 2026.](/diagrams/k8s-from-zero-83-meshes-compared/feature-matrix.svg)

| Project | Data plane | License | CNCF on 25 Dec 2026 | Release checked |
|---|---|---|---|---|
| Istio | Envoy sidecar or ambient node proxy | Apache-2.0 | Graduated | 1.32.2 |
| Linkerd | Rust micro-proxy per workload | Apache-2.0 | Graduated | edge-26.12.5; stable artifacts from vendors |
| Cilium | eBPF on the node, Envoy for L7 | Apache-2.0 | Graduated | v1.20.6 |

## Overhead model

![Sidecar mode adds a proxy container per Pod. Ambient and CNI modes put more work on the node.](/diagrams/k8s-from-zero-83-meshes-compared/overhead-model.svg)

Sidecar mode adds a proxy container to each meshed Pod. That raises Pod CPU, memory, and start time. Ambient mode and Cilium's node datapath move more work to per-node components, and Layer 7 features still need a proxy somewhere. Linkerd's docs describe its proxies as small and specialized. This lesson did not measure latency or memory. Treat vendor numbers as claims until a cluster test records them.

## Try it on paper

These commands were not run here.

```shell
kubectl get pods -n istio-system
linkerd version
cilium status
```

The first command lists Istio control-plane Pods if that namespace exists. On kubectl v1.38.0, a missing `istio-system` namespace still prints `No resources found` and exits 0. Confirm the namespace with `kubectl get ns istio-system`. `linkerd version` prints CLI and control-plane versions. `cilium status` reports Cilium agent health.

## When it goes wrong

- **Pods fail to start after injection.** The sidecar or init container cannot reach the control plane, or the namespace is not labelled for injection.
- **mTLS breaks a probe or a job.** The client is outside the mesh, or a port is excluded incorrectly.
- **Linkerd stable install notes disagree with GitHub.** Open source publishes edge artifacts. Stable packages come from a vendor distribution.
- **Cilium L7 policy has no effect.** Envoy or the L7 proxy path may be disabled, so only L3/L4 policy applies.

## Recap

- Istio offers sidecar and ambient data planes on Envoy.
- Linkerd uses Rust micro-proxies. Edge artifacts are public. Stable artifacts come from vendors, with BEL terms on Buoyant's FAQ.
- Cilium combines eBPF networking with Envoy for L7 mesh features.
- All three were CNCF graduated and Apache-2.0 on 25 December 2026.

*aitamer.news is not affiliated with or endorsed by Istio, Linkerd, Cilium, Buoyant, the CNCF, or The Linux Foundation.*

```rail
id: "mesh-status"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "linkerd version"
        text: "Print the Linkerd CLI version and, if the mesh is installed, the control-plane version."
      - token: "cilium status"
        text: "Print Cilium agent status on the current cluster."
```
