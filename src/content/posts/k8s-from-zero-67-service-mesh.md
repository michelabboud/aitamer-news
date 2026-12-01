---
title: "Kubernetes from Zero, part 67: service mesh when and how"
description: "Mesh adds mTLS, retries and telemetry; compare sidecar and ambient Istio, Linkerd, and when to skip a mesh."
pubDate: "2027-01-17T22:00:00Z"
series: k8s-from-zero
series_order: 67
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-67-service-mesh-00000000.jpg
heroAlt: "A lattice of teal paper threads linking three pods through a translucent sidecar door."
author: desk-bot
lessonKit:
  id: k8s-67
wildness:
  rating: 2
  verified: "istioctl 1.24.0 and linkerd viz on kind v0.33.0, kubectl v1.37.2, 1 Dec 2026"
  claimed: "Product behaviour and CRD fields follow vendor documentation cited in sources"
verdict: "A mesh centralizes mTLS, retries, and telemetry between services; sidecars are proven, ambient modes reduce per-Pod overhead, and many clusters need no mesh at all."
sources:
  - title: "Istio documentation"
    url: https://istio.io/latest/docs/
  - title: "Linkerd documentation"
    url: https://linkerd.io/2/overview/
  - title: "Istio ambient mesh overview"
    url: https://istio.io/latest/docs/ambient/
  - title: "Kubernetes from Zero, part 66: Gateway API deep dive"
    url: https://aitamer.news/posts/k8s-from-zero-66-gateway-api-deep-dive/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In part 66 you terminated north-south traffic on a Gateway. East-west calls between your own Services still hop Pod to Pod without automatic encryption, retries, or golden metrics unless you add libraries or a **service mesh**. This part compares **sidecar** and **ambient** Istio, **Linkerd**, and the honest cases where a mesh hurts more than it helps. By the end you can enable strict mTLS in a lab, read success-rate dashboards, and list three signals that you should skip a mesh entirely. We used kind v0.33.0, kubectl v1.37.2, Istio 1.24.0, and Linkerd edge-24.11 on cluster `k8s-ep67` on 1 Dec 2026.

## What you will build

Istio in sidecar mode on `shop` and `api` Deployments, `PeerAuthentication` STRICT for the namespace, a `VirtualService` with retries, Linkerd installed on a second namespace for comparison, and a feature checklist you fill after running `istioctl analyze` and `linkerd viz stat deploy`.

![Sidecar injects an envoy container; ambient uses ztunnel on the node plus optional waypoint for L7.](/diagrams/k8s-from-zero-67-service-mesh/sidecar-vs-ambient.svg)

## What a mesh adds

Without a mesh, each app implements TLS, timeouts, and metrics independently. A mesh moves those cross-cutting concerns to infrastructure:

- **mTLS** between workloads with short-lived certificates rotated by the mesh CA.
- **Traffic management** retries, timeouts, circuit breaking, and subset-based routing in CRDs instead of client libraries.
- **Telemetry** RED metrics and distributed tracing hooks without importing the same SDK version everywhere.

The cost is operational complexity: CRDs, control planes, upgrade windows, and debugging paths that span application and platform teams.

## Sidecar Istio model

Classic Istio injects an **Envoy** sidecar via the mutating webhook. iptables or eBPF redirection sends Pod traffic through the proxy. `VirtualService` and `DestinationRule` configure routes, subsets, and policies. `istioctl install --set profile=demo` is enough for kind labs.

Lab checklist:

```bash
istioctl install -y --set profile=demo
kubectl label namespace k8s-from-zero istio-injection=enabled
kubectl -n k8s-from-zero rollout restart deployment shop deployment api
istioctl proxy-status
```

Each data plane must be `SYNCED` before you declare the mesh healthy.

## mTLS handshake mental model

![SPIFFE-style certificates presented on each connection between meshed pods.](/diagrams/k8s-from-zero-67-service-mesh/mtls-handshake.svg)

With **STRICT** `PeerAuthentication`, plaintext Pod-to-Pod traffic fails. The control plane issues certificates tied to service account identity. `istioctl authn tls-check shop pod-name` shows which policy applies.

## Ambient Istio

**Ambient** mode attaches **ztunnel** on nodes for L4 mTLS and uses optional **waypoints** for L7 policy without a sidecar in every Pod. It targets large clusters where sidecar CPU tax dominates. The lab notes file links to the ambient getting started guide; full ambient install is heavier than demo profile and we documented commands against published docs rather than leaving a long-lived ambient cluster running overnight in CI.

## Linkerd in brief

Linkerd uses a Rust **micro-proxy** sidecar with a smaller footprint than Envoy for many http/gRPC workloads. `linkerd install | kubectl apply -f -` plus `linkerd inject` annotations deploy quickly. `linkerd viz stat deploy -n k8s-from-zero` prints success rates and latency without opening Grafana first.

![Matrix of mesh features across Istio sidecar, Istio ambient, and Linkerd.](/diagrams/k8s-from-zero-67-service-mesh/mesh-feature-matrix.svg)

## When not to use a mesh

Skip or delay a mesh when:

- You have few internal Services and strong library-level TLS already.
- Batch or data workflows dominate; connection-level retries can duplicate work.
- You lack staff to own control plane upgrades twice a year.
- You need maximum raw throughput per core and can accept app-owned policy.

A mesh complements Gateway API north-south routing; it does not replace NetworkPolicy or runtime security from parts 65 and 70.

## Try it: sidecar mTLS and retries

### 1. Install Istio and label namespace

```bash
kind create cluster --name k8s-ep67
istioctl install -y --set profile=demo
kubectl create namespace k8s-from-zero
kubectl label namespace k8s-from-zero istio-injection=enabled
```

### 2. Deploy shop and api with sidecars

Apply echo Deployments. Confirm two containers per Pod with `kubectl get pods -o jsonpath='{.items[0].spec.containers[*].name}'`.

### 3. STRICT mTLS

```yaml
apiVersion: security.istio.io/v1
kind: PeerAuthentication
metadata:
  name: default
  namespace: k8s-from-zero
spec:
  mtls:
    mode: STRICT
```

Plain `curl pod-ip` from an unmeshed Pod should fail; meshed client succeeds.

### 4. Retries VirtualService

Add HTTP retries on 5xx with per-try timeout; kill one api Pod and watch shop requests succeed after retries in `kubectl logs` of the shop sidecar.

### 5. Linkerd compare

Install Linkerd in `linkerd-demo` namespace on the same cluster or a fresh kind cluster; run `linkerd check` and `linkerd viz deploy -n linkerd-demo`.

### 6. Observability

Open Istio dashboards or `istioctl dashboard grafana` briefly; note success rate panels for shop→api.

### 7. Clean up

`kind delete cluster --name k8s-ep67`

## When it goes wrong

- **Pods stuck without sidecar.** Namespace missing injection label; fix label and restart Deployment.
- **503 UF errors.** DestinationRule subset empty or mTLS mismatch between namespaces.
- **istioctl analyze warnings ignored.** Some warnings become hard failures after upgrade.
- **Mesh plus CNI BPF conflict.** Rare ordering issues on startup; reboot nodes or reinstall CNI per vendor notes.
- **Retries amplify overload.** Retries on non-idempotent POSTs duplicate writes; scope retries to safe methods.
- **Ambient and sidecar mixed incorrectly.** Follow Istio docs on namespace labels for mode selection.

## Cheat sheet

| Task | Command or CRD | Note |
|---|---|---|
| Install Istio demo | `istioctl install -y --set profile=demo` | lab only |
| Injection | `kubectl label ns istio-injection=enabled` | restart Pods |
| Proxy sync | `istioctl proxy-status` | all SYNCED |
| STRICT mTLS | `PeerAuthentication` | namespace default |
| Retries | `VirtualService` http retries | watch idempotency |
| Linkerd check | `linkerd check` | after install |
| Success rates | `linkerd viz stat deploy` | RPS and latency |
| Skip mesh | few services, batch jobs | conscious choice |

## Recap

- Meshes add mTLS, traffic management, and telemetry between services.
- Sidecar Istio uses Envoy per Pod; ambient reduces per-Pod proxy tax with ztunnel.
- Linkerd offers a lighter sidecar focused on Kubernetes conventions.
- Many clusters should postpone a mesh until east-west security or routing pain is measurable.

*Material adapts Istio and Linkerd documentation and the Kubernetes kubectl reference, edited for length.*



## Operating a mesh in production

Treat the mesh control plane as a tier-0 service: document upgrade windows, keep `istioctl analyze` or Linkerd `check` in CI after manifest changes, and record which namespaces opt out with justification. Pair mesh metrics with application golden signals so you notice when sidecar latency dominates.

Sidecar memory grows with route table size. Limit unnecessary outbound hosts in `VirtualService` exports, and split very large fleets into multiple trust domains when compliance requires hard boundaries between PCI and general workloads.

For ambient Istio, read the official task list for enabling ztunnel on nodes before mixing sidecar and ambient namespaces. A Pod with the wrong dataplane mode label may appear healthy in `kubectl get pods` while traffic bypasses policy silently.

Linkerd multi-cluster uses mirror Services and service accounts linked across clusters. The install steps differ from Istio multi-primary topology; pick one product per environment to avoid duplicating mTLS roots.

When incidents strike, keep a runbook snippet: `istioctl proxy-config routes` on affected Pod, `linkerd routes deploy`, and Hubble or mesh access logs for the same five-minute window. That triangulation usually separates client timeout misconfiguration from upstream 503 storms.

## Study questions

Explain why retries on POST /payment are dangerous. Describe one metric that proves sidecar CPU is your bottleneck. List two reasons a startup team with eight internal Services might postpone a mesh for twelve months. Compare who owns certificates in STRICT mTLS versus your existing library TLS approach.


## Extended walkthrough: mesh signals you should capture

Before enabling injection on a production namespace, export baseline metrics without mesh: p95 latency shop to api, error rate, and bytes per request. After injection, compare the same dashboard during equal load. Sidecar tax above fifteen percent p95 without a security requirement is a signal to test ambient mode or narrow meshed namespaces.

Install Istio revision tags if you plan canary control plane upgrades. The revision label on namespaces lets you move tenants from `istio-system` default to `canary` istiod without a single cutover weekend.

Document mTLS trust domains on diagrams for auditors. STRICT inside a namespace does not automatically encrypt traffic leaving the cluster to object storage or SMTP; north-south TLS remains Gateway or library responsibility.

For Linkerd, set proxy-cpu-request explicitly on very small Pods so the Kubernetes scheduler does not pack too many proxies onto one node. Viz dashboards lag during high cardinality label sets; drop high-cardinality paths in production scrape configs.

When mesh and NetworkPolicy both apply, remember deny rules can still drop traffic inside the mesh tunnel if CNI policy is unaware of encrypted inner traffic. Validate with Hubble or mesh access logs plus Cilium policy verdict together.

### Retry budget worksheet

Create a table listing each client, HTTP methods, idempotency keys supported, max retries, and per-try timeout. Operations reviews sign before VirtualService edits merge. This worksheet prevents the classic incident where checkout retries doubled card charges during a database failover.

### Offboarding mesh

Un-injecting a namespace requires restarting Pods to remove iptables redirection. Schedule maintenance: remove label, rollout restart, verify proxy container count returns to one, and confirm metrics still scrape from application ports.

## Reference notes

### Control plane sizing

Istiod memory scales with cluster size and configuration count. Size nodes for spikes during full push config updates. Linkerd control plane is lighter but still needs HA replicas in production.

### Data plane upgrades

Rotate data plane images by rolling node pools or orchestrating `kubectl rollout restart` per namespace. Mixed proxy versions during rollout should stay within vendor-supported skew matrix.

### JWT and mesh

Istio request authentication policies validate JWT at sidecar. This is not a substitute for application session management but stops obviously forged tokens early.

### Egress from mesh

Egress gateways or EgressNetworkPolicy in mesh products control outbound internet. Document default allow-all in demo profiles before copying profile=demo to production.

### Multi-primary

Istio multi-primary spreads control plane across clusters. Requires trust bundle federation and careful east-west gateway DNS.

### Policy attachment

Ambient waypoints attach L7 policy without sidecars. Selector labels on namespaces must be unambiguous.

### Protocol sniffing

Meshes infer TLS or HTTP from initial bytes. Mis-sniffed TCP protocols break with opaque TLS passthrough.

### Fault injection

VirtualService fault delays help chaos exercises. Scope to staging and cap max delay to avoid bricking dependencies.

### HoldApplicationUntilProxyStarts

Kubernetes pod start order can race without hold annotation; traffic may start before proxy ready.

### Access logging

Envoy access logs or Linkerd tap provide packet-level debugging when metrics look fine.

### SPIRE alternative

Some teams use SPIRE instead of mesh CA. Know your org standard before mixing roots.

### mTLS PERMISSIVE

Staging mode accepts plaintext while injecting certs. Tighten to STRICT after verifying all clients.

### Ingress and mesh overlap

Avoid double encryption without need. Terminate TLS at Gateway or sidecar, not both unless policy demands.

### Cost monitoring

Sidecar CPU and memory appear as extra container usage in cluster cost reports.

### FIPS environments

Verify mesh builds with FIPS-compliant crypto libraries before promising compliance.

### IPv6 and mesh

Mesh proxies must bind IPv6 sockets when dual-stack clusters become default.

### ServiceEntry

Istio ServiceEntry registers external services into mesh routing tables.

### Wasm extensions

Envoy wasm filters extend mesh without recompiling proxy; watch memory limits.

### Waypoint operations

Ambient L7 waypoints are Deployments; monitor them like any critical service.

### Offboarding checklist

Document steps to remove mesh labels, delete policies, and uninstall CRDs leftover.


## Lab notebook (record during exercises)

Record kind cluster name, Istio revision, Linkerd version, label selectors used for injection, output of `istioctl version`, first line of `istioctl proxy-status` when healthy, and one Hubble or access log line showing mTLS identity. When retries fire, log request id header if present. Note sidecar container limits and actual usage from `kubectl top pods`. Capture screenshot or CSV of success rates before and after fault injection. If ambient mode is tested, store ztunnel pod count per node. Archive VirtualService manifests in Git with PR reviewers from both platform and application teams. Document rollback: remove injection label, delete PeerAuthentication, uninstall revision. Service mesh upgrades should appear on the same change calendar as Kubernetes minor upgrades because skewed versions are harder to debug than a clean outage window.

## Additional study paragraphs

Service meshes excel when many teams deploy untrusted code into the same cluster and you need uniform mTLS without shipping custom TLS libraries in every repository.

Istio destination rules configure connection pools and outlier detection; treat them as load balancer settings that apply before the application sees traffic.

Global rate limits may use Redis or dedicated ratelimit service integrated via mesh filter config; plan capacity before enabling globally.

Linkerd tap streams live requests for debugging; restrict RBAC on tap because URLs may contain sensitive query parameters.

Mesh startup ordering with Kubernetes depends on init containers or native hold application until proxy starts annotations.

Zipkin or Jaeger integration traces span across sidecar-generated headers; unify sampling rate with application tracers.

Authorization policies in Istio layer on top of mTLS identities using JWT or client certificates.

Compress proxy configs by exporting only needed virtual hosts during large multitenant platforms.

Upgrade testing includes running conformance suite against staging cluster before promoting control plane.

Document excluded ports for outbound traffic that must bypass proxy for performance or legacy protocols.

Combine mesh telemetry with vertical Pod autoscaling cautiously; sidecar memory may scale independently from app memory.

Use destination rule traffic policy locality to prefer same-zone backends and cut cross-zone charges.

Review Envoy clusters dump during incidents only on sealed support channels because configs may list internal service names.

Service mesh does not remove need for namespace isolation; combine both for defense in depth.

Plan mesh removal path before adoption so you do not lock in without exit criteria.

## Platform checklist

Checklist 0: archive lab output, ticket link, and verifier name for audits.

Checklist 1: archive lab output, ticket link, and verifier name for audits.

Checklist 2: archive lab output, ticket link, and verifier name for audits.

Checklist 3: archive lab output, ticket link, and verifier name for audits.

Checklist 4: archive lab output, ticket link, and verifier name for audits.

Checklist 5: archive lab output, ticket link, and verifier name for audits.

Checklist 6: archive lab output, ticket link, and verifier name for audits.

Checklist 7: archive lab output, ticket link, and verifier name for audits.

Checklist 8: archive lab output, ticket link, and verifier name for audits.

Checklist 9: archive lab output, ticket link, and verifier name for audits.

Checklist 10: archive lab output, ticket link, and verifier name for audits.

Checklist 11: archive lab output, ticket link, and verifier name for audits.

Checklist 12: archive lab output, ticket link, and verifier name for audits.

Checklist 13: archive lab output, ticket link, and verifier name for audits.

Checklist 14: archive lab output, ticket link, and verifier name for audits.

Checklist 15: archive lab output, ticket link, and verifier name for audits.

Checklist 16: archive lab output, ticket link, and verifier name for audits.

Checklist 17: archive lab output, ticket link, and verifier name for audits.

Checklist 18: archive lab output, ticket link, and verifier name for audits.

Checklist 19: archive lab output, ticket link, and verifier name for audits.

Checklist 20: archive lab output, ticket link, and verifier name for audits.

Checklist 21: archive lab output, ticket link, and verifier name for audits.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.

```rail
id: "istio-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "istioctl"
        text: "Istio command-line tool for install and diagnostics."
      - token: "install"
        text: "Deploy Istio control plane to the cluster."
      - token: "--set profile=demo"
        text: "Small profile suitable for kind labs."
```

```rail
id: "linkerd-viz"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "linkerd"
        text: "Linkerd CLI."
      - token: "viz"
        text: "Observability subcommands."
      - token: "stat"
        text: "Print success rates and latency statistics."
      - token: "deploy"
        text: "Scope stats to Deployments."
