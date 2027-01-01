---
title: "Kubernetes from Zero, part 67: service mesh"
description: "Learn what a service mesh adds with mTLS, retries, and telemetry, and when sidecar or ambient mode fits."
pubDate: "2027-01-17T22:00:00Z"
series: k8s-from-zero
series_order: 67
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - istio
  - linkerd
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-67-service-mesh-0298e976.jpg
heroAlt: "Two cream paper boats stacked one above the other with a coral eight-point star compass between them, on layered teal and navy torn paper."
author: desk-bot
lessonKit:
  id: k8s-67
wildness:
  rating: 2
  verified: "Istio 1.32.2 and Linkerd mTLS pages opened 1 Jan 2027; sidecar lab blocked"
  claimed: "Latency figures on the Istio comparison page are Istio project measurements, not a test here"
verdict: "A mesh adds identity, mTLS, retries, and L7 telemetry. Sidecar mode injects a proxy per Pod. Ambient mode uses a node ztunnel and optional waypoints. Skip a mesh when Services and NetworkPolicy already cover the need."
sources:
  - title: "Istio sidecar or ambient"
    url: https://istio.io/latest/docs/overview/dataplane-modes/
  - title: "Istio ambient overview"
    url: https://istio.io/latest/docs/ambient/overview/
  - title: "Istio mutual TLS migration"
    url: https://istio.io/latest/docs/tasks/security/authentication/mtls-migration/
  - title: "Istio request timeouts"
    url: https://istio.io/latest/docs/tasks/traffic-management/request-timeouts/
  - title: "Istio supported releases"
    url: https://istio.io/latest/docs/releases/supported-releases/
  - title: "Linkerd automatic mTLS"
    url: https://linkerd.io/2-edge/features/automatic-mtls/
  - title: "Linkerd releases and versions"
    url: https://linkerd.io/releases/
  - title: "Cloud Native Security and Kubernetes"
    url: https://kubernetes.io/docs/concepts/security/cloud-native-security/
---

Part 66 routed HTTP and gRPC at the cluster edge with Gateway API. Inside the cluster, Services give a stable name and NetworkPolicy filters connections. A service mesh can add workload identity, mutual TLS, retries, timeouts, and Layer 7 telemetry. This lesson covers what a mesh adds, Istio sidecar versus ambient mode, Linkerd, and when to skip a mesh.

The [Istio dataplane modes](https://istio.io/latest/docs/overview/dataplane-modes/), [ambient overview](https://istio.io/latest/docs/ambient/overview/), [mTLS migration](https://istio.io/latest/docs/tasks/security/authentication/mtls-migration/), and [Linkerd automatic mTLS](https://linkerd.io/2-edge/features/automatic-mtls/) pages were opened on 1 January 2027. Istio docs then described `1.32.2`. Istio 1.32 listed supported Kubernetes versions 1.33 through 1.37. Kubernetes 1.38 was outside that table. Linkerd 2.20 was announced 23 June 2026. The open source project publishes edge artifacts; the latest edge listed that day was `edge-26.12.5`. Stable Linkerd artifacts come from vendors. Istio 1.32.2 installed on a kind 1.37 cluster. Sidecar injection then failed because the API server could not reach the istiod webhook.

Reading time is about 20 minutes.

## What you will build

1. The features a mesh adds on top of Services and NetworkPolicy.
2. Istio sidecar mode and ambient mode.
3. How mTLS identity works, including Istio PERMISSIVE and STRICT.
4. When a mesh is the wrong tool.

![Services give a stable name. NetworkPolicy filters L3 and L4. A mesh can add mTLS, retries, and L7 metrics.](/diagrams/k8s-from-zero-67-service-mesh/mesh-feature-matrix.svg)

## What a mesh adds

[Cloud native security](https://kubernetes.io/docs/concepts/security/cloud-native-security/) lists NetworkPolicy or a service mesh as network controls. They solve different jobs.

A Service gives a stable DNS name and a ClusterIP. kube-proxy or a CNI replacement load-balances to backends. NetworkPolicy can allow or deny connections by label, namespace, CIDR, and port. Neither object encrypts Pod-to-Pod traffic by default, and neither retries a failed HTTP request.

A mesh typically adds:

- Mutual TLS with a short-lived certificate bound to a ServiceAccount.
- Identity-based authorization, separate from IP addresses.
- Retries, timeouts, and circuit breaking at the proxy.
- L7 metrics, access logs, and traces when the proxy parses HTTP or gRPC.

Those features have a cost: extra processes, extra certificates, extra failure modes. Add a mesh when you need identity and L7 control that Services and NetworkPolicy do not provide.

## Sidecar and ambient

Istio splits a mesh into a data plane of proxies and a control plane that configures them. Sidecar mode injects an Envoy proxy into each Pod. Every sidecar can process Layer 4 and Layer 7. Adding a workload means labeling a namespace and restarting Pods so the sidecar is injected.

Ambient mode, production-ready for single-cluster use since Istio 1.22, uses a per-node ztunnel for Layer 4. ztunnel handles mTLS, L4 authorization, and L4 telemetry. It does not parse HTTP. When you need L7 routing or L7 authorization, you add a waypoint proxy, an Envoy deployment that runs outside application Pods.

![Sidecar mode injects Envoy into each Pod. Ambient mode uses a node ztunnel and optional waypoints.](/diagrams/k8s-from-zero-67-service-mesh/sidecar-vs-ambient.svg)

Ambient namespaces are labeled. Pods do not need a restart to join. Sidecar and ambient workloads can share one mesh. The Istio comparison page lists ambient multi-cluster, multi-network, and VM support as not yet implemented. Sidecar mode remains the stable multi-cluster path.

The same page reports average p90/p99 latency of 0.63 ms to 0.88 ms for sidecar, 0.16 ms to 0.20 ms for ambient, and 0.40 ms to 0.50 ms with a waypoint. Those figures are Istio project measurements. They were not reproduced here.

Sidecar mode keeps keys in the application Pod. Ambient mode keeps keys on the node agent for workloads on that node. A compromised application Pod in ambient mode does not hold mesh keys.

## mTLS handshake

Mutual TLS authenticates both sides. Each proxy presents a certificate. Both sides check the peer certificate against the mesh trust anchor.

![Each proxy presents a short-lived certificate bound to a ServiceAccount.](/diagrams/k8s-from-zero-67-service-mesh/mtls-handshake.svg)

Istio issues a short-lived X.509 certificate that encodes the Pod ServiceAccount, using SPIFFE identity. By default destination workloads use `PERMISSIVE` mode, which accepts plaintext and mTLS. `STRICT` refuses plaintext. The migration task locks a namespace with:

```yaml
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
  namespace: foo
spec:
  mtls:
    mode: STRICT
```

A client without a sidecar then fails to call a STRICT Service. Keep PERMISSIVE until every caller is in the mesh, or write authorization policy for the remaining plaintext paths.

Linkerd enables mTLS by default for TCP between meshed Pods. The identity CA issues certificates bound to the Pod ServiceAccount. Data-plane certificates expire after 24 hours and rotate automatically. The default trust anchor from `linkerd install` expires after 365 days and then needs a manual rotation. Multi-cluster Linkerd needs a shared trust anchor. Linkerd still accepts plaintext from non-meshed sources unless authorization policy refuses it.

## Retries, timeouts, and telemetry

Istio request timeouts are disabled by default. A VirtualService or an HTTPRoute can set a timeout. The timeouts task sets `reviews` to half a second after injecting a 2 second delay on `ratings`. Gateway API HTTPRoute uses `timeouts.request`. Fault injection still needed an Istio VirtualService on that page, because Gateway API did not yet support it.

Retries can hide a brief backend blip. They can also multiply load on a failing Service. Set a timeout and a retry budget together. L4 telemetry counts connections and bytes. L7 telemetry adds request rate, error rate, and latency. Ambient mode needs a waypoint for L7 metrics.

## When to skip a mesh

Skip a mesh when the cluster already has what you need:

- Services and DNS for discovery.
- NetworkPolicy for L3 and L4 isolation.
- Gateway API for north-south HTTP and gRPC.
- Application retries and timeouts that you already own.

A mesh is a poor first fix for a broken CNI, a missing Service, or a DNS failure. Confirm Pod IPs, ClusterIPs, and DNS first. A mesh also does not replace RBAC, Pod Security, or image scanning.

Cilium can provide identity-aware policy, optional encryption, and Gateway API without a sidecar mesh. That is a different design. Read the Cilium service mesh notes before you treat Cilium as a drop-in Istio replacement.

## Optional mesh lab

This lab needs a cluster and either Istio 1.32.2 or a Linkerd distribution. Istio 1.32.2 supports Kubernetes 1.33 through 1.37. The control plane installed here. The sidecar traffic steps did not finish.

1. Install the mesh control plane and confirm the control-plane Pods are Ready.
2. Deploy two sample apps. In Istio sidecar mode, inject sidecars. In ambient mode, label the namespace.
3. Call one Service from the other. Confirm the request succeeds.
4. In Istio, apply STRICT PeerAuthentication and confirm a non-mesh client fails.
5. In Linkerd, confirm meshed TCP uses mTLS and that a non-meshed client still depends on your authorization policy.

## What to remember

- A mesh adds identity, mTLS, retries, timeouts, and L7 telemetry. Services and NetworkPolicy do not.
- Istio sidecar mode injects Envoy per Pod. Ambient mode uses ztunnel for L4 and waypoints for L7.
- Istio PERMISSIVE accepts plaintext. STRICT refuses it. Linkerd mTLS is on by default for meshed TCP.
- Ambient multi-cluster was unsupported on the Istio 1.32.2 comparison page.
- Skip a mesh when Services, NetworkPolicy, and Gateway API already cover the need.
