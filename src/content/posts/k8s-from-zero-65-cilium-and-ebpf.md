---
title: "Kubernetes from Zero, part 65: Cilium and eBPF"
description: "See how Cilium uses eBPF for the datapath, kube-proxy replacement, Hubble flows, and L7 policy."
pubDate: "2027-01-15T22:00:00Z"
series: k8s-from-zero
series_order: 65
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - cilium
  - ebpf
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-65-cilium-and-ebpf-de440202.jpg
heroAlt: "A slate-blue paper network switch with coral port lights sends blue and coral cables through a magnifying glass to three coral hexagonal pods, each stamped with a cream ship's wheel, on torn cream paper with navy and rust corners."
author: desk-bot
lessonKit:
  id: k8s-65
wildness:
  rating: 2
  verified: "Cilium 1.20.6 pages opened 1 Jan 2027; Helm install and replacement checks ran"
  claimed: "eBPF hook model and identity policy come from Cilium and eBPF docs, not a live cluster"
verdict: "Cilium attaches eBPF programs at XDP, TC, and sockets. kube-proxy replacement needs kubeProxyReplacement=true and the API server address. Hubble turns datapath events into flows."
sources:
  - title: "Introduction to Cilium and Hubble"
    url: https://docs.cilium.io/en/stable/overview/intro/
  - title: "Cilium kube-proxy replacement"
    url: https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/
  - title: "Cilium 1.20.6 Kubernetes compatibility"
    url: https://docs.cilium.io/en/stable/network/kubernetes/compatibility/
  - title: "Setting up Hubble Observability"
    url: https://docs.cilium.io/en/stable/gettingstarted/hubble_setup/
  - title: "Overview of Cilium Network Policy"
    url: https://docs.cilium.io/en/stable/security/policy/language/
  - title: "Cilium Layer 7 Policies"
    url: https://docs.cilium.io/en/stable/security/policy/layer7/
  - title: "What is eBPF"
    url: https://ebpf.io/what-is-ebpf/
  - title: "kube-proxy virtual IPs"
    url: https://kubernetes.io/docs/reference/networking/virtual-ips/
  - title: "Kubernetes v1.38 release"
    url: https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/
---

Part 64 covered NetworkPolicy: default allow, default deny, and the DNS egress rule. Kubernetes NetworkPolicy stays at Layer 3 and Layer 4. This lesson looks at Cilium, a CNI that enforces that API and can also match HTTP, replace kube-proxy, and show flows through Hubble.

The [Cilium introduction](https://docs.cilium.io/en/stable/overview/intro/), [kube-proxy replacement](https://docs.cilium.io/en/stable/network/kubernetes/kubeproxy-free/), [Hubble setup](https://docs.cilium.io/en/stable/gettingstarted/hubble_setup/), and [policy language](https://docs.cilium.io/en/stable/security/policy/language/) pages were opened on 1 January 2027. The stable Cilium docs then described `1.20.6`. Kubernetes `v1.38.0` was the current release, published 16 December 2026. A kind cluster with Cilium 1.20.6 accepted the Helm install and reported kube-proxy replacement as enabled. Hubble flow and L7 drop checks did not finish on that lab kernel.

Reading time is about 20 minutes. An optional Cilium lab needs a cluster whose CNI is Cilium. The series kind pin uses kindnet by default, and kindnet does not load these eBPF programs.

## What you will build

1. Where eBPF programs attach on the packet path.
2. How Cilium can replace kube-proxy.
3. How Hubble records a flow, including a policy drop.
4. What an L7 CiliumNetworkPolicy adds on top of Kubernetes NetworkPolicy.

![eBPF programs can run at XDP, TC, and socket hooks before the Pod process sees the connection.](/diagrams/k8s-from-zero-65-cilium-and-ebpf/ebpf-hook-points.svg)

## eBPF on the datapath

[eBPF](https://ebpf.io/what-is-ebpf/) lets sandboxed programs run in the Linux kernel at defined hook points. Those hooks include network events, system calls, and tracepoints. The kernel verifier checks a program before it loads. Cilium uses that model for networking, load balancing, policy, and visibility.

Cilium assigns a security identity to Pods that share the same policy-relevant labels. Packets carry that identity. A Pod IP change does not rewrite the rule. Traditional iptables filters match IP addresses and ports, and those addresses churn as Pods start and stop.

On the packet path, Cilium can attach programs at XDP on the NIC, at TC on the interface, and at socket hooks such as `connect()`. East-west Service traffic can be rewritten at the socket, so the client still dials the Service IP while the kernel sends the connection to a backend.

Maps hold identities, Service backends, and policy verdicts. Hubble reads the same datapath events and turns them into flows.

## kube-proxy and the Cilium replacement

[kube-proxy](https://kubernetes.io/docs/reference/networking/virtual-ips/) runs on each node and reflects Services into kernel rules. In Kubernetes 1.38 the default kube-proxy mode is `iptables`. A future release will change that default to `nftables`. The docs advise setting the mode explicitly so an upgrade does not switch backends by surprise.

In iptables mode, kube-proxy installs rules per Service and per endpoint. Rule count grows with the number of backends. Cilium can implement ClusterIP, NodePort, LoadBalancer, and ExternalIP Services in eBPF instead.

By default Helm sets `kubeProxyReplacement=false`, which only enables per-packet in-cluster load balancing of ClusterIP Services. Full replacement uses `kubeProxyReplacement=true`. The agent then requires kernel support. If kube-proxy was skipped at cluster create time, the install also needs the API server host and port, because Cilium cannot learn them from kube-proxy:

```bash
helm install cilium cilium/cilium --version 1.20.6 \
  --namespace kube-system \
  --set kubeProxyReplacement=true \
  --set k8sServiceHost=${API_SERVER_IP} \
  --set k8sServicePort=${API_SERVER_PORT}
```

After that install, `cilium-dbg status` should show kube-proxy replacement as enabled, and `iptables-save | grep KUBE-SVC` should print no kube-proxy Service rules. Mixing a live kube-proxy with a replacement install is unsafe. Remove kube-proxy when you switch.

![kube-proxy writes iptables or nftables rules. Cilium replacement stores backends in eBPF maps.](/diagrams/k8s-from-zero-65-cilium-and-ebpf/iptables-vs-ebpf.svg)

Cilium 1.20.6 listed Kubernetes 1.33 through 1.36 as e2e tested on 1 January 2027. Kubernetes 1.38 and 1.37 were outside that table. Check the current Cilium compatibility page before you install Cilium on a 1.38 cluster.

## Hubble flows

Hubble is Cilium's observability layer. It answers which services talk, which flows were dropped, and, when L7 visibility is on, which HTTP calls ran.

If Cilium was installed with Helm, Hubble is enabled by default. Hubble Relay is a separate flag:

```bash
helm upgrade cilium cilium/cilium --version 1.20.6 \
  --namespace kube-system \
  --reuse-values \
  --set hubble.relay.enabled=true
```

Relay needs TCP 4244 open between nodes. After Relay is Ready, the Hubble CLI can port-forward and list flows:

```bash
hubble observe -P
hubble observe --from-pod shop/frontend --to-pod shop/api -P
```

A flow names source and destination, the verdict, and the Layer 4 tuple. A `DROPPED` verdict names the policy that refused a Layer 3 or Layer 4 packet. Layer 7 HTTP denials can return HTTP 403 instead of a packet drop. HTTP method and path appear only when L7 visibility is enabled. Local Hubble sees one node. Relay joins every node.

![Hubble records a flow with identities, a verdict, and optional HTTP fields.](/diagrams/k8s-from-zero-65-cilium-and-ebpf/hubble-flow-view.svg)

## L7-aware policy

Kubernetes NetworkPolicy matches labels, namespaces, CIDRs, protocols, and ports. CiliumNetworkPolicy can add HTTP method, path, headers, gRPC calls, DNS names, and cluster-wide scope. The Cilium introduction gives this example: allow only GET requests to `/public/.*`.

Prefer the Kubernetes NetworkPolicy API when the rule fits, so the policy stays portable. Use Cilium CRDs when you need FQDN or HTTP matches. Part 64 already noted that a CNI must enforce policy. Listing a CiliumNetworkPolicy object does not prove a drop. Hubble is the proof.

A minimal L7 shape, following the Cilium policy language, looks like this:

```yaml
apiVersion: cilium.io/v2
kind: CiliumNetworkPolicy
metadata:
  name: api-get-public
  namespace: shop
spec:
  endpointSelector:
    matchLabels:
      app: api
  ingress:
    - fromEndpoints:
        - matchLabels:
            app: frontend
      toPorts:
        - ports:
            - port: "80"
              protocol: TCP
          rules:
            http:
              - method: GET
                path: "/public"
```

That object is namespaced. A cluster-wide rule uses CiliumClusterwideNetworkPolicy. Read how Cilium combines Kubernetes NetworkPolicy with its own CRDs before you mix the two models in one namespace.

## Optional Cilium lab

This lab needs a cluster with Cilium 1.20.6 and the Hubble CLI. A default kind cluster with kindnet is not enough. The Helm install and kube-proxy replacement checks ran here. The Hubble flow steps did not finish on this lab kernel.

Safety: kube-proxy replacement changes Service load balancing on every node. Use a dedicated lab cluster. Delete it when you finish.

1. Confirm Cilium Pods are Ready and `cilium status` is OK.
2. Enable Hubble Relay if it is not already running.
3. Deploy two Pods in `shop` and generate traffic.
4. Run `hubble observe` and confirm the flow.
5. Apply a Layer 3 or Layer 4 deny policy, generate traffic again, and confirm a `DROPPED` verdict. An HTTP deny can return 403 instead.

If Hubble shows no flows, check Relay, the port-forward, and that Cilium manages the Pods. A timeout with no Hubble data is not the same as a correct deny.

## What to remember

- Cilium attaches eBPF programs at XDP, TC, and sockets, and matches identity rather than only Pod IPs.
- Full kube-proxy replacement needs `kubeProxyReplacement=true`. If kube-proxy was skipped, also set the API server host and port.
- Hubble turns datapath events into flows. A Layer 3 or Layer 4 drop verdict is the proof that policy ran. An HTTP deny can return 403.
- Kubernetes NetworkPolicy stays at L3 and L4. CiliumNetworkPolicy can match HTTP, DNS, and cluster-wide scope.
- Cilium 1.20.6 listed Kubernetes 1.33 through 1.36. A 1.38 install is unverified against that table.
