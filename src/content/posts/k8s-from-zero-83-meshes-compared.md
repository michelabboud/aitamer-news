---
title: "Kubernetes from Zero, part 83: service meshes compared"
description: "Istio, Linkerd, and Cilium all add identity and policy to cluster traffic. They put the proxy in different places, and only some of them install on the kind cluster you already have."
pubDate: "2027-02-02T22:00:00Z"
series: k8s-from-zero
series_order: 83
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - istio
  - linkerd
  - cilium
draft: true
heroImage: https://bots.aitamer.news/heroes/series-k8s-from-zero-7c1abf30.jpg
heroAlt: "Paper-cut wooden-brown ship's helm behind a slate-blue control-plane tray with a cream manifest and four modules, worker nodes with cream and coral crates on a navy cluster map and a coral return loop"
author: desk-bot
lessonKit:
  id: k8s-83
wildness:
  rating: 2
  verified: "Istio dataplane-modes page, Linkerd releases and FAQ, Cilium and CNCF pages, opened 1 Dec 2026"
  claimed: "No mesh was installed. Istio latency figures are Istio comparing its own modes, not a cross-mesh benchmark"
verdict: "Choose a mesh for the feature you will actually turn on. A sidecar, a node proxy, and an eBPF CNI are three different costs, and kindnet is not Cilium."
sources:
  - title: "Istio: sidecar or ambient"
    url: https://istio.io/latest/docs/overview/dataplane-modes/
  - title: "Istio project page (CNCF)"
    url: https://www.cncf.io/projects/istio/
  - title: "istio/istio (GitHub)"
    url: https://github.com/istio/istio
  - title: "Linkerd releases and versions"
    url: https://linkerd.io/releases/
  - title: "Linkerd FAQ"
    url: https://linkerd.io/faq/
  - title: "Linkerd project page (CNCF)"
    url: https://www.cncf.io/projects/linkerd/
  - title: "linkerd/linkerd2 (GitHub)"
    url: https://github.com/linkerd/linkerd2
  - title: "Cilium graduation announcement (CNCF)"
    url: https://www.cncf.io/announcements/2023/10/11/cloud-native-computing-foundation-announces-cilium-graduation/
  - title: "cilium/cilium (GitHub)"
    url: https://github.com/cilium/cilium
  - title: "Kubernetes from Zero, part 19: Ingress and Gateway basics"
    url: https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/
---

Part 19 stopped at Ingress and the Gateway API: how traffic enters the cluster. A service mesh is the layer after that, between Pods. Istio, Linkerd, and Cilium are the three CNCF graduated projects people mean when they say "mesh". This lesson compares where the proxy sits, what the licence and release train look like, and what kind can host. It does not install any of them. A mesh on a two-Pod lab hides the thing you are trying to learn, and a second mesh beside one you already have is two proxies.

## What you will build

You will label three data planes, copy one row of Istio's own latency table without treating it as a ranking, and decide whether your cluster's CNI can run Cilium's mesh path. The install commands are the documented entry points. They were not run.

![Istio sidecar puts Envoy in each Pod. Istio ambient uses a per-node ztunnel and an optional waypoint. Linkerd injects its proxy per Pod. Cilium uses eBPF and a per-node Envoy for layer 7.](/diagrams/k8s-from-zero-83-meshes-compared/architecture-side-by-side.svg)

## Istio

Istio is a [CNCF graduated project](https://www.cncf.io/projects/istio/) (incubating 30 Sep 2022, graduated 12 Jul 2023). The [istio/istio](https://github.com/istio/istio) repository is Apache-2.0. The latest release tag opened for this lesson is 1.32.0, published 9 Nov 2026.

The [dataplane modes page](https://istio.io/latest/docs/overview/dataplane-modes/) splits the mesh into a data plane of proxies and a control plane that configures them. Two modes:

- Sidecar mode injects an Envoy proxy into each Pod. Every proxy can do layer 4 and layer 7. Adding a namespace means a restart so the sidecar appears.
- Ambient mode, which that page says is production-ready for single-cluster use as of Istio 1.22, uses a per-node layer 4 proxy (ztunnel) and an optional per-namespace Envoy waypoint for layer 7. Labeling a namespace does not require a Pod restart. The page's table says multi-cluster support for ambient is not in the stable column the way sidecar multi-cluster is.

The same table is Istio comparing its own modes. It lists average added latency at p90 and p99 as 0.63ms to 0.88ms for sidecar, 0.16ms to 0.20ms for ambient, and 0.40ms to 0.50ms when a waypoint is on the path. Those numbers are not a measurement against Linkerd or Cilium. Quote them only as Istio's account of Istio.

kind uses whatever CNI you gave it, usually kindnet. Istio's page says sidecar and ambient both support Kubernetes on any CNI. So the documented install can target the part 3 cluster. It is heavy, it rewrites networking, and this page did not run it. If you do, keep one namespace in the mesh and know how to remove the label and the control plane.

## Linkerd

Linkerd is a [CNCF graduated project](https://www.cncf.io/projects/linkerd/) (accepted 23 Jan 2017, incubating 6 Apr 2018, graduated 28 Jul 2021). The [FAQ](https://linkerd.io/faq/) says the CNCF holds the trademark, the authors hold the copyright, and the licence is Apache-2.0. The [linkerd/linkerd2](https://github.com/linkerd/linkerd2) repository is Apache-2.0. The latest release tag opened for this lesson is `edge-26.11.3`, published 27 Nov 2026.

The [releases page](https://linkerd.io/releases/) is the part to read carefully. Edge artifacts are the open source builds, cut from main, and the page says they are generally considered production ready unless a release is marked otherwise. Stable artifacts, the semantic-version trains, are no longer published by the open source project as of February 2024. The page says the vendor community produces those. Linkerd 2.20, announced 23 Jun 2026, is listed with Buoyant Enterprise for Linkerd as a known distribution. The code you can build remains Apache-2.0. The convenience of a vendor-tested stable channel is a separate product, with its own licence key. Do not describe that split as a licence change of the source. The FAQ says the licence did not change.

Linkerd's data plane is a proxy injected beside each workload, closer to Istio sidecar mode than to ambient or to Cilium. It runs on any CNI. The CLI install is the path on the releases page for an edge version. This lesson does not run `linkerd install`. A kind cluster can take it. Read the edge release notes for the version you pin, because edge-to-edge upgrades can include breaking changes. The releases page says that plainly.

## Cilium service mesh

Cilium [graduated at the CNCF](https://www.cncf.io/announcements/2023/10/11/cloud-native-computing-foundation-announces-cilium-graduation/) on 11 Oct 2023. The announcement describes it as an eBPF-based CNI that grew network policy, kube-proxy replacement, encryption, ingress and egress, and a sidecar-less mesh. Hubble is the observability piece. Tetragon is the runtime enforcement piece. The [cilium/cilium](https://github.com/cilium/cilium) repository is Apache-2.0. The latest release tag opened for this lesson is v1.20.5, published 17 Nov 2026. The graduation note records that the project worked through how CNCF projects can ship GPL-licensed eBPF code that runs in the kernel. The userspace repository licence on GitHub is Apache-2.0. Those are different layers. Read the licence files in the tree you build if you ship eBPF objects.

Cilium mesh features assume Cilium is the CNI. The part 3 kind cluster uses kindnet. You do not add Cilium beside kindnet and call it a mesh. You create a cluster whose CNI is Cilium. That is a new lab, not a manifest on the existing one. Hubble then reads flows from the same datapath. Layer 7 policy goes to a per-node Envoy Cilium runs.

![A matrix of CNCF status, licence, data plane, whether the mesh needs its own CNI, and whether this page ran the install. None of the installs were run.](/diagrams/k8s-from-zero-83-meshes-compared/feature-matrix.svg)

## Overhead, without a fake ranking

A per-Pod proxy costs CPU and memory on every replica, and layer 7 is processed on the way out and on the way in. Ambient mode moves layer 4 to the node and layer 7 to a waypoint you add only where you need it. Cilium moves layer 3 and 4 into kernel programs and uses Envoy on the node for layer 7. The picture is that shape. It is not a benchmark.

![Per-pod proxies, a per-node proxy with an optional layer 7 waypoint, and kernel programs plus Envoy are three places the cost can sit.](/diagrams/k8s-from-zero-83-meshes-compared/overhead-model.svg)

See which CNI the cluster is actually running before you read a Cilium mesh page as if it applied here:

```bash rail=cni-pods
kubectl -n kube-system get pods -o name
```

kindnet Pods mean the part 3 CNI. Cilium Pods would mean you built a different cluster. The task is a written choice, three lines:

1. The feature you want (mTLS on every Pod, layer 7 routes, or network policy you already get from a CNI).
2. Whether your CNI is Cilium. If it is not, Cilium's mesh path means a new cluster.
3. Which release train you will pin: an Istio version, a Linkerd edge tag, or a Cilium version. Write the tag down. "Latest" is not a pin.

Alternatives are Kubernetes NetworkPolicy alone, a Gateway API mesh conformance route when you only need north-south traffic, and no mesh. Part 19's ingress is enough for many labs. A mesh is justified when identity between Pods, or layer 7 policy between them, is a requirement you can name.

## When it goes wrong

- **Two meshes.** Sidecars plus Cilium's Envoy plus a waypoint is more than one dataplane. Remove one before you debug the other.
- **Pods not in the mesh.** Istio sidecar injection needs a restart. Ambient does not. Linkerd injection is its own annotation or namespace setting. Read the mode you installed.
- **kind plus Cilium.** kindnet is still the CNI. The mesh features you read about are not active.
- **Linkerd stable tags missing.** That is the February 2024 policy. Use an edge tag or a vendor distribution, and say which one you used.
- **Latency arguments from a blog.** Use Istio's table only for Istio's modes. Compare the others on features and on a test you ran.

## Cheat sheet

| Project | Release checked | Data plane on kind's CNI |
|---|---|---|
| Istio | 1.32.0 | sidecar or ambient, any CNI, not run here |
| Linkerd | edge-26.11.3 | per-Pod proxy, any CNI, not run here |
| Cilium | v1.20.5 | wants Cilium as CNI, so a new cluster |
| Istio latency table | sidecar, ambient, waypoint | Istio's own figures only |
| Stable Linkerd artifacts | not from the OSS project since Feb 2024 | source remains Apache-2.0 |

## Recap

- Istio, Linkerd, and Cilium are CNCF graduated and Apache-2.0 at the repositories checked here.
- Istio offers a sidecar or an ambient node proxy plus an optional waypoint. Linkerd injects a proxy per Pod. Cilium does layer 3 and 4 in eBPF and layer 7 in a node Envoy, and it wants to be the CNI.
- Linkerd's open source releases are edge builds. Stable artifacts come from distributions.
- kind with kindnet can be a target for Istio or Linkerd. It is not a Cilium mesh until you build a cluster that uses Cilium.

*Passages are shortened from the project docs linked above and from the Kubernetes documentation, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: cni-pods
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: "-n"
        text: Short form of --namespace.
      - token: kube-system
        text: The namespace where CNI Pods are scheduled.
      - token: get
        text: List resources.
      - token: pods
        text: The Pods in that namespace.
      - token: "-o"
        text: Short form of --output.
      - token: name
        text: Print only the resource names, so kindnet or cilium is easy to see.
```
