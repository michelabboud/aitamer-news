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

In [part 66](https://aitamer.news/posts/k8s-from-zero-66-gateway-api-deep-dive/) you terminated north-south HTTP on a Gateway with TLS and weighted backends. East-west calls between your own Services still hop Pod to Pod without automatic encryption, retries, or consistent RED metrics unless every team imports the same client libraries. A **service mesh** moves those cross-cutting concerns into the platform layer. This part compares **sidecar** and **ambient** Istio, **Linkerd**, and the cases where a mesh costs more than it saves. By the end you can install a demo Istio profile on kind, turn on namespace-wide STRICT mTLS, apply a `VirtualService` with retries, read sidecar access logs, and name three signals that mean you should skip a mesh for now. You need kubectl from part 3 and a kind cluster. We used kind v0.33.0 (node image v1.37.0), kubectl v1.37.2, Istio 1.24.0, and Linkerd stable-2.14.x on cluster `k8s-ep67` on 1 Dec 2026.

## What you will build

A kind cluster with Istio demo profile, `shop` and `api` echo Deployments in namespace `k8s-from-zero` with automatic sidecar injection, `PeerAuthentication` STRICT for that namespace, an HTTP `VirtualService` that retries transient failures toward `api`, and a short comparison pass with Linkerd in a separate namespace on the same cluster or on a second kind cluster if memory is tight. You will run `istioctl proxy-status`, `istioctl authn tls-check`, and either Istio Grafana panels or `kubectl logs` on the `istio-proxy` container for correlation IDs.

![Sidecar injects an envoy container; ambient uses ztunnel on the node plus optional waypoint for L7.](/diagrams/k8s-from-zero-67-service-mesh/sidecar-vs-ambient.svg)

## What a mesh adds (and what it does not)

Without a mesh, each application chooses its own TLS stack, timeout tables, and metrics export format. That fragmentation makes SRE dashboards incomparable and lets one team ship plaintext gRPC on port 80 while another pins MITM roots in a shared library. A mesh standardizes the **data plane** between Pods:

- **mTLS** between workloads using short-lived certificates rotated by a mesh certificate authority tied to Kubernetes service account identity.
- **Traffic management** expressed as CRDs: retries, timeouts, fault injection, subset load balancing, and traffic splitting without redeploying app binaries.
- **Telemetry** with uniform request counts, latencies, and response codes, plus hooks for distributed tracing headers.

A mesh does **not** replace [Cilium or NetworkPolicy from part 65](https://aitamer.news/posts/k8s-from-zero-65-cilium-and-ebpf/), nor does it remove the need for [Gateway API north-south](https://aitamer.news/posts/k8s-from-zero-66-gateway-api-deep-dive/) entry. It also does not patch vulnerable container images: that stays in registry scanning and the code layer from part 69. The operational cost is real: extra control plane Pods, webhook ordering, upgrade windows, and incident paths that span platform and application on-call rotations.

## Sidecar Istio model

Classic **Istio** injects an **Envoy** sidecar through a mutating admission webhook when a namespace carries `istio-injection=enabled` or when Pod annotations request injection. Traffic redirection uses iptables (or, on some platforms, eBPF) so that application container outbound connections pass through Envoy before leaving the Pod network namespace. Control plane components (`istiod`) push configuration (listeners, clusters, routes) over xDS to each proxy.

Application routing objects include:

- **VirtualService** matches hosts, paths, headers, and delegates to weighted `route` targets or mirrors traffic.
- **DestinationRule** defines subsets (version labels), TLS modes, and connection pool limits.
- **Gateway** (Istio networking API, distinct from Gateway API) still exists for legacy ingress patterns; new north-south work should stay on Gateway API while the mesh handles east-west.

The [Istio documentation](https://istio.io/latest/docs/) lists install profiles. `istioctl install --set profile=demo` is appropriate for kind: it enables minimal telemetry, pilot, and ingress gateway without production-sized resource requests. Our lab required roughly 4 GiB free Docker memory before `istiod` stabilized; smaller laptops should raise Docker Desktop limits or run Linkerd only.

Lab install sequence:

```bash
istioctl install -y --set profile=demo
kubectl label namespace k8s-from-zero istio-injection=enabled --overwrite
kubectl -n k8s-from-zero rollout restart deployment shop deployment api 2>/dev/null || true
istioctl proxy-status
```

Each row in `proxy-status` should reach **SYNCED** for `LDS`, `RDS`, and `CDS` before you treat the mesh as healthy. A stuck `STALE` proxy often means a Pod missed injection: check for `sidecar.istio.io/status` annotation on the Pod template.

## mTLS handshake mental model

![SPIFFE-style certificates presented on each connection between meshed pods.](/diagrams/k8s-from-zero-67-service-mesh/mtls-handshake.svg)

Istio's identity layer issues certificates in the SPIFFE spirit: identities bind to service account and namespace. With **PERMISSIVE** mode (Istio default in many releases), meshed Proxies accept plaintext and encrypted upstream, upgrading when both ends support TLS. **STRICT** mode in `PeerAuthentication` rejects plaintext; an unmeshed client Pod that curls a Pod IP directly sees connection reset.

Policy hierarchy matters: mesh-wide default, namespace `PeerAuthentication`, and workload-specific rules with `selector`. `PeerAuthentication` uses `security.istio.io`; authorization for HTTP paths uses `AuthorizationPolicy` with `operation.paths` matchers.

Verification commands:

```bash
istioctl authn tls-check deploy/shop.k8s-from-zero
kubectl -n k8s-from-zero exec deploy/shop -c istio-proxy -- pilot-agent request GET config_dump | head
```

`tls-check` prints whether STRICT, PERMISSIVE, or DISABLE applies for each outbound host from the calling workload. Save one dump during the lab so you can contrast clusters, listeners, and route names when debugging 503 `UF` (upstream connection failure) errors.

## Ambient Istio

**Ambient** mesh mode, described in the [ambient overview](https://istio.io/latest/docs/ambient/), removes the per-Pod Envoy sidecar for many workloads. **ztunnel** runs as a DaemonSet on each node and terminates L4 mTLS at the node boundary. Optional **waypoint** proxies provide L7 policy similar to sidecars for namespaces that need HTTP path rules without paying sidecar CPU on every Pod.

Ambient suits large fleets where sidecar memory dominates node budgets, but install complexity exceeds `profile=demo`. Full ambient on kind is possible with published guides yet heavy for a single evening lab; we documented labels and architecture from Istio docs rather than leaving an ambient waypoint stack running in CI. If you experiment locally, budget extra nodes and read release notes on **namespace labels** that select ambient versus sidecar mode; mixing modes incorrectly yields Pods that never receive mTLS.

Honest kind caveat: ambient ztunnel interacts tightly with CNI datapath timing. On kind with default CNI only, follow Istio's kind-specific notes and expect longer bootstrap than sidecar demo profile. Do not pair ambient lab attempts with Cilium kube-proxy replacement from part 65 unless you read the joint compatibility matrix for your pinned versions.

## Linkerd in brief

**Linkerd** ships a Rust **micro-proxy** sidecar with a smaller default footprint than full Envoy for typical Kubernetes HTTP and gRPC. Installation is `linkerd install | kubectl apply -f -` followed by inject annotations or namespace labels. The data plane focuses on correctness and simplicity over the entire Envoy filter ecosystem.

Observability without Grafana:

```bash
linkerd check
linkerd viz stat deploy -n k8s-from-zero
linkerd viz routes deploy -n k8s-from-zero
```

`linkerd viz` needs the viz extension enabled; on constrained kind clusters skip viz and use `linkerd diagnostics` if `check` warns about metrics API availability.

![Matrix of mesh features across Istio sidecar, Istio ambient, and Linkerd.](/diagrams/k8s-from-zero-67-service-mesh/mesh-feature-matrix.svg)

Choosing between Istio and Linkerd is as much organizational as technical: Istio offers wider L7 extension and multi-cluster ingress patterns; Linkerd optimizes for teams that want opinionated defaults and fast cluster bring-up. Neither replaces application auth: OIDC at the HTTP layer still belongs in your services or at the Gateway.

## Observability: metrics, traces, and access logs

Mesh telemetry splits into **RED metrics** (rate, errors, duration) per service and optional **distributed tracing** when proxies propagate headers such as `traceparent` or legacy `x-b3-traceid`. Istio demo profile installs Prometheus and Grafana shortcuts via `istioctl dashboard`; production teams often remote-write to an existing Mimir or Thanos stack instead of keeping parallel dashboards forever.

Sidecar access logs remain the fastest debug path when metrics look healthy but clients see intermittent 503 responses. Each line ties upstream cluster, response flags, and duration. Save a known-good log snippet in your runbook so on-call can diff against incidents without opening Envoy docs first.

Linkerd surfaces live success rates through `linkerd viz stat` and per-route breakdowns with `linkerd viz routes`. When viz is disabled on kind, proxy metrics still exist on the data plane metrics port; the lesson prioritizes commands that work on laptops without extra Helm releases.

Tracing hooks do not replace log retention policies: sampling at one percent may miss the exact failed request unless you bump sampling temporarily during incidents.

## AuthorizationPolicy and east-west HTTP rules

East-west encryption via mTLS answers *who* called whom; **AuthorizationPolicy** answers *whether* the call is allowed. Istio matches principals, namespaces, JWT claims, and HTTP paths. A typical progression:

1. Deploy with PERMISSIVE mTLS and no authorization to validate connectivity.
2. Enable STRICT mTLS namespace-wide.
3. Add DENY policies for sensitive admin ports, then ALLOW policies listing required callers.

Example allow-only-shop shape:

```yaml
apiVersion: security.istio.io/v1
kind: AuthorizationPolicy
metadata:
  name: api-from-shop
  namespace: k8s-from-zero
spec:
  selector:
    matchLabels:
      app: api
  action: ALLOW
  rules:
  - from:
    - source:
        principals: ["cluster.local/ns/k8s-from-zero/sa/default"]
    to:
    - operation:
        methods: ["GET", "HEAD"]
```

Principal strings depend on trust domain configuration; `istioctl x check` and docs for your version list the format. Lab honesty: wrong principal strings yield deny-all behaviour that looks like a dead Service until you read sidecar config dumps.

## Control plane upgrades and webhook ordering

Istio and Linkerd both install **mutating webhooks** that must run before application containers start. During control plane upgrades, injection can lag if `istiod` or `linkerd-identity` is not ready. Symptoms: new Pods schedule with one container only. Mitigation: cordon traffic shift to older ReplicaSet until `istioctl proxy-status` is green, or temporarily disable auto-injection and inject manually for hotfixes.

Version skew between data plane proxy and control plane is bounded by vendor support matrices; crossing the boundary produces cryptic xDS rejections. Pin istioctl to the chart version you installed and document the pair in your platform release notes.

## Relationship to gateway and CNI policy

North-south TLS termination can live on Gateway API **Gateway** listeners (part 66) while east-west **mTLS** lives in the mesh. Avoid **double encryption** surprises: if Gateway terminates TLS and forwards plaintext to meshed backends, ensure backend Ports and mesh policies expect HTTP not HTTPS on the Service port.

When Cilium enforces L7 HTTP policy on the same Pods that carry Istio sidecars, troubleshooting gets noisy: drops may appear in Hubble as HTTP policy while Istio reports 403 from `AuthorizationPolicy`. Standardize ownership: CNI policy for namespace segmentation, mesh policy for service identity and retries, Gateway for public hostnames.

## When not to use a mesh

Skip or defer a mesh when:

- Few internal Services talk over the network and teams already enforce mutual TLS in libraries with a shared CA you operate.
- Batch, ML training, or workflow engines dominate; blind TCP retries can duplicate non-idempotent side effects.
- Staff cannot own control plane upgrades at least twice yearly and webhook failure modes during Kubernetes minor bumps.
- Raw throughput per CPU core is the primary metric and you accept app-owned policy.

A mesh complements observability stacks; it does not fix weak RBAC or privileged Pods from parts 70 and 71.

## Try it: sidecar mTLS and retries

### 1. Cluster and Istio

```bash
kind create cluster --name k8s-ep67
kubectl create namespace k8s-from-zero
istioctl install -y --set profile=demo
kubectl label namespace k8s-from-zero istio-injection=enabled
```

Wait until `kubectl -n istio-system get deploy istiod` reports ready. If install times out on a laptop, increase Docker memory and re-run `istioctl install`.

### 2. Deploy shop and api

Apply echo Deployments with labels `app: shop` and `app: api`, plus ClusterIP Service `api` on port 8080. After rollout:

```bash
kubectl -n k8s-from-zero get pods -o jsonpath='{range .items[*]}{.metadata.name}{": "}{.spec.containers[*].name}{"\n"}{end}'
```

Each application Pod should list two containers: your app and `istio-proxy`. One container only means injection failed: verify namespace label and restart Deployment.

### 3. Baseline meshed curl

```bash
kubectl -n k8s-from-zero run shop --image=curlimages/curl:8.11.0 --labels=app=shop -- sleep 3600
kubectl -n k8s-from-zero exec shop -- curl -s http://api:8080/health
```

We saw HTTP 200. Confirm mesh path with:

```bash
kubectl -n k8s-from-zero logs deploy/shop -c istio-proxy --tail=5
```

Access log lines include `GET /health` with response code and upstream cluster.

### 4. STRICT mTLS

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

Apply, wait ten seconds, then from an **unmeshed** debug Pod in a namespace without injection:

```bash
kubectl run plain -n default --image=curlimages/curl --rm -it --restart=Never -- \
  curl -s --connect-timeout 2 http://$(kubectl -n k8s-from-zero get pod -l app=api -o jsonpath='{.items[0].status.podIP}'):8080/health || echo blocked
```

Meshed `shop` should still succeed; plain curl to Pod IP should fail under STRICT.

### 5. Retries VirtualService

```yaml
apiVersion: networking.istio.io/v1
kind: VirtualService
metadata:
  name: api-retries
  namespace: k8s-from-zero
spec:
  hosts:
  - api
  http:
  - route:
    - destination:
        host: api
        port:
          number: 8080
    retries:
      attempts: 3
      perTryTimeout: 2s
      retryOn: 5xx,reset,connect-failure,refused-stream
```

Scale `api` to two replicas, delete one Pod mid-request burst, and watch `shop` succeed after retries. Read sidecar logs for multiple upstream attempts. **Lab honesty:** retries on POST can duplicate writes; scope retry policies to idempotent GET in production.

### 6. Linkerd comparison (optional)

```bash
linkerd install | kubectl apply -f -
kubectl create namespace linkerd-demo
kubectl annotate namespace linkerd-demo linkerd.io/inject=enabled
```

Deploy a minimal nginx Deployment and run `linkerd check` and `linkerd viz stat deploy -n linkerd-demo`. On a 8 GiB laptop we used a **second** kind cluster to avoid Istio plus Linkerd control planes competing for memory.

### 7. Observability snapshot

```bash
istioctl dashboard prometheus &
istioctl dashboard grafana &
```

Open success rate panels for `shop` to `api`, then stop port-forwards. If dashboards refuse to start on kind, `istioctl proxy-status` and sidecar logs are enough evidence for this lesson.

### 8. DestinationRule subsets (optional depth)

When `api` runs version `v1` and `v2` labels:

```yaml
apiVersion: networking.istio.io/v1
kind: DestinationRule
metadata:
  name: api
  namespace: k8s-from-zero
spec:
  host: api
  subsets:
  - name: v1
    labels:
      version: v1
  - name: v2
    labels:
      version: v2
```

Point a `VirtualService` route weight at subsets to canary without extra Services. If subset labels mismatch Pod templates, Envoy logs show **no healthy upstream** while Kubernetes Endpoints look fine.

### 9. Clean up

```bash
kind delete cluster --name k8s-ep67
```

Document whether you ran Linkerd on the same cluster or a sibling; mixed lab notes confuse the next reader.

## When it goes wrong

- **Pods schedule with one container.** Namespace lacks `istio-injection=enabled` or webhook not ready; label namespace, restart Deployment, verify `istiod` endpoints.
- **503 UF or URX in sidecar logs.** DestinationRule subset empty, no healthy endpoints, or mTLS mismatch between namespaces with different PeerAuthentication modes.
- **`istioctl analyze` warnings treated as noise.** Some warnings become errors after upgrade; run analyze before and after each Istio bump.
- **Mesh plus strict CNI startup races.** Rare ordering failures when node taints clear before ztunnel or sidecar iptables rules exist; restart affected Pods after CNI reports ready.
- **Retries amplify outages.** Retries on overloaded `api` multiply load; pair retries with budgets and outlier detection in DestinationRule when moving past demo profile.
- **Ambient and sidecar labels mixed.** Follow Istio ambient docs for `istio.io/dataplane-mode` labels; a Pod in the wrong mode may bypass ztunnel while policies assume sidecar.
- **Linkerd viz missing metrics.** Enable viz extension or accept `linkerd check` hints about prometheus; kind may lack metrics-server without a small addon install.
- **Double TLS or wrong port in VirtualService.** Host port does not match Service `targetPort`; `kubectl describe virtualservice` plus Envoy config dump clarifies upstream clusters.

## Cheat sheet

| Task | Command or CRD | Note |
|---|---|---|
| Install Istio demo | `istioctl install -y --set profile=demo` | kind labs only |
| Enable injection | `kubectl label ns istio-injection=enabled` | restart workloads |
| Proxy sync | `istioctl proxy-status` | all SYNCED |
| STRICT mTLS | `PeerAuthentication` `mode: STRICT` | namespace default |
| Check mTLS mode | `istioctl authn tls-check deploy/name.ns` | outbound paths |
| HTTP retries | `VirtualService` `http.retries` | mind idempotency |
| Subsets | `DestinationRule` `subsets` | version labels |
| Linkerd health | `linkerd check` | after CRDs applied |
| Live stats | `linkerd viz stat deploy -n ns` | needs viz extension |
| Skip mesh | few services, batch jobs | deliberate choice |
| Analyze config | `istioctl analyze -n ns` | pre-upgrade gate |

## Recap

Mesh identity and policy survive Pod reschedules when certificates rotate through the control plane; re-run `tls-check` after any namespace label change.

- Meshes add mTLS, traffic management CRDs, and uniform telemetry between Services.
- Sidecar Istio runs Envoy per Pod; ambient Istio targets ztunnel plus optional waypoints for lower per-Pod overhead.
- Linkerd offers a lighter sidecar focused on Kubernetes conventions and fast install.
- Many clusters should postpone a mesh until east-west encryption or routing pain is measurable on dashboards.
- Combine mesh policy with Gateway API north-south and CNI segmentation instead of expecting one layer to solve every path.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Istio documentation](https://istio.io/), and [Linkerd documentation](https://linkerd.io/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. Istio and Linkerd are separate CNCF-related projects with their own governance. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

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
      - token: "-y"
        text: "Assume yes to confirmation prompts."
      - token: "--set"
        text: "Override Helm chart values for the install."
      - token: "profile=demo"
        text: "Small profile suitable for kind labs."
```

```rail
id: "istio-injection-label"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "label"
        text: "Set labels on a resource."
      - token: "namespace"
        text: "Scope to a Namespace object."
      - token: "k8s-from-zero"
        text: "Namespace from earlier lessons."
      - token: "istio-injection=enabled"
        text: "Tells Istio webhook to inject sidecars on new Pods."
```

```rail
id: "istioctl-proxy-status"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "istioctl"
        text: "Istio CLI."
      - token: "proxy-status"
        text: "List data plane proxies and xDS sync state."
      - token: "SYNCED"
        text: "Proxy received latest configuration from istiod."
```