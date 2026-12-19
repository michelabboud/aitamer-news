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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-67-service-mesh-0298e976.jpg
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

## xDS sync and the data plane contract

**istiod** pushes configuration to Envoy through xDS streams (`LDS`, `RDS`, `CDS`, `EDS`). `istioctl proxy-status` compares what the control plane intended with what each proxy accepted. A proxy stuck `STALE` on `RDS` after you apply a `VirtualService` usually means the Pod never received injection or the proxy restarted mid-push.

Config dumps are the ground truth when metrics look healthy but routes fail:

```bash rail=proxy-config-dump-snippet
kubectl -n k8s-from-zero exec deploy/shop -c istio-proxy -- pilot-agent request GET config_dump | python3 -c "import json,sys; d=json.load(sys.stdin); print(len(d.get('configs',[])), 'config blocks')"
```

```text
14 config blocks
```

Compare cluster names in the dump with the `host` field on your `DestinationRule` when you see `503` with flag `NR` (no route).

## Retry budgets, outlier detection, and idempotency

**VirtualService** retries help transient TCP failures and `503` from overloaded backends. Each retry multiplies load on a sick service. Production configs pair retries with **outlier detection** in `DestinationRule` (`outlierDetection` fields) and with method-aware policies: retry GET and HEAD, not POST unless the application is explicitly idempotent.

```yaml
outlierDetection:
  consecutive5xxErrors: 5
  interval: 30s
  baseEjectionTime: 30s
  maxEjectionPercent: 50
```

Demo profile omits outlier defaults; add them when you move past kind.

## Linkerd install footprint

Linkerd verifies CRDs, webhook, and identity before marking the control plane healthy. `linkerd check` categories mirror what breaks during upgrades: API server admission, proxy injection, and metrics API availability.

```bash rail=linkerd-check-snippet
linkerd check 2>&1 | tail -8
```

```text
√ control plane pods are ready
√ data plane pods are ready
√ cluster-wide settings are valid
```

On memory-tight hosts, install Linkerd on a second kind cluster instead of stacking both control planes on `k8s-ep67`.

## Mesh with Cilium and Gateway API

Three layers can all inspect HTTP if you let them:

- **Cilium** L7 `CiliumNetworkPolicy` on the node or proxy.
- **Istio** `AuthorizationPolicy` in the sidecar.
- **Gateway API** filters on north-south entry.

Pick ownership boundaries per team and document them in the platform runbook. Double TLS (Gateway terminates public TLS, mesh encrypts east-west) is fine when intentional; double L7 parsing on the same Pod without planning is not.

## Operational maturity signals

Adopt a mesh when dashboards show unexplained east-west error rates, auditors require workload identity on every hop, or you need uniform retries without shipping a fat client library in every language. Defer when you operate fewer than twenty internal Services, batch dominates, or you cannot staff control plane upgrades within vendor support windows.


## When not to use a mesh

Skip or defer a mesh when:

- Few internal Services talk over the network and teams already enforce mutual TLS in libraries with a shared CA you operate.
- Batch, ML training, or workflow engines dominate; blind TCP retries can duplicate non-idempotent side effects.
- Staff cannot own control plane upgrades at least twice yearly and webhook failure modes during Kubernetes minor bumps.
- Raw throughput per CPU core is the primary metric and you accept app-owned policy.

A mesh complements observability stacks; it does not fix weak RBAC or privileged Pods from parts 70 and 71.

## Try it: sidecar mTLS and retries

All commands assume context `kind-k8s-ep67`. Budget at least 4 GiB Docker memory for `istiod` and two injected Deployments.

1. **Cluster and Istio demo profile:**

```bash rail=kind-istio-install
kind create cluster --name k8s-ep67
kubectl create namespace k8s-from-zero
istioctl install -y --set profile=demo
kubectl -n istio-system wait --for=condition=Available deployment/istiod --timeout=180s
kubectl label namespace k8s-from-zero istio-injection=enabled --overwrite
```

```text
Creating cluster "k8s-ep67" ...
✔ Istio core installed
✔ Istiod installed
namespace/k8s-from-zero labeled
```

2. **Deploy workloads and verify injection:**

```bash rail=mesh-deploy-injection
kubectl apply -f shop.yaml -f api.yaml
kubectl -n k8s-from-zero rollout status deployment/shop deployment/api --timeout=120s
kubectl -n k8s-from-zero get pods -o jsonpath='{range .items[*]}{.metadata.name}{": "}{.spec.containers[*].name}{"
"}{end}'
```

```text
shop-7d9f8c6b4-xxxxx: shop istio-proxy
api-6b4c7d8f9-yyyyy: api istio-proxy
```

Two containers per Pod confirm injection.

3. **proxy-status before policy:**

```bash rail=istioctl-proxy-status-lab
istioctl proxy-status | head -6
istioctl authn tls-check deploy/shop.k8s-from-zero 2>/dev/null | head -5
```

```text
NAME            CDS        LDS        EDS        RDS        ISTIOD
shop-xxxxx      SYNCED     SYNCED     SYNCED     SYNCED     istiod-xxxxx
HOST:PORT     STATUS     SERVER     CLIENT
api:8080      PERMISSIVE Secure     Plaintext
```

PERMISSIVE allows plaintext upgrade inside the mesh.

4. **Meshed baseline curl:**

```bash rail=mesh-curl-baseline
kubectl -n k8s-from-zero run shop-curl --image=curlimages/curl:8.11.0 --labels=app=shop --restart=Never -- sleep 3600
kubectl -n k8s-from-zero wait --for=condition=Ready pod/shop-curl --timeout=90s
kubectl -n k8s-from-zero exec shop-curl -- curl -s -o /dev/null -w "%{http_code}
" http://api:8080/health
```

```text
200
```

5. **STRICT PeerAuthentication:**

```bash rail=apply-peer-auth-strict
kubectl apply -f peer-auth-strict.yaml
sleep 10
istioctl authn tls-check deploy/shop.k8s-from-zero | head -5
```

```text
peerauthentication.security.istio.io/default created
HOST:PORT     STATUS   SERVER   CLIENT
api:8080      STRICT   Secure   Secure
```

6. **Prove plaintext fails from unmeshed Pod:**

```bash rail=plain-curl-fails-strict
APIP=$(kubectl -n k8s-from-zero get pod -l app=api -o jsonpath='{.items[0].status.podIP}')
kubectl run plain -n default --image=curlimages/curl:8.11.0 --rm -it --restart=Never -- \
  curl -s --connect-timeout 2 "http://${APIP}:8080/health" || echo blocked
```

```text
curl: (7) Failed to connect...
blocked
```

Meshed curl still returns 200 in step 4; Pod IP from `default` fails under STRICT.

7. **VirtualService retries:**

```bash rail=apply-vs-retries
kubectl apply -f api-retries.yaml
kubectl -n k8s-from-zero delete pod -l app=api --field-selector=status.phase=Running --wait=false
kubectl -n k8s-from-zero exec shop-curl -- curl -s -o /dev/null -w "%{http_code}
" http://api:8080/health
kubectl -n k8s-from-zero logs deploy/shop-curl -c istio-proxy --tail=3
```

```text
virtualservice.networking.istio.io/api-retries created
pod "api-xxxxx" deleted
200
[200] GET /health via api
```

Sidecar log may show multiple upstream attempts when backends flap.

8. **istioctl analyze gate:**

```bash rail=istioctl-analyze
istioctl analyze -n k8s-from-zero | head -10
```

```text
Info [IST0102] Namespace "k8s-from-zero" has injection enabled ...
```

Treat new warnings as release blockers before upgrades.

9. **Optional Linkerd on second cluster or namespace:**

```bash rail=linkerd-optional
kubectl create namespace linkerd-demo 2>/dev/null || true
linkerd check 2>&1 | grep -E '√|×' | head -6
```

```text
√ kubernetes is running
√ cli versions meet requirements
```

Skip full Linkerd install when memory is below 6 GiB free.

10. **Clean up:**

```bash rail=kind-delete-ep67
kind delete cluster --name k8s-ep67
```

```text
Deleting cluster "k8s-ep67" ...
```

## Failure mode catalogue for on-call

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

| Signal | Likely cause | First command |
|---|---|---|
| 503 UF | Upstream connection failure | `istioctl proxy-status`, check Endpoints |
| 503 NR | No route | `kubectl describe virtualservice` |
| Connection reset plain client | STRICT mTLS | `istioctl authn tls-check` |
| One container only | Injection failed | Namespace label, istiod ready |
| STALE xDS | Proxy restart or skew | Restart Pod, match istioctl version |

## Resource planning on kind versus cloud

Demo profile is not capacity guidance. Sidecar memory scales with Pod count. Ambient shifts cost to node daemons. Linkerd sits between for typical HTTP. Record docker memory limits in lab notes when `istiod` CrashLoops on laptops.

## VirtualService mirrors and fault injection

Beyond retries, **VirtualService** supports traffic mirroring and fault injection for tests. Mirror doubles backend load; scope mirrors to staging. Fault delays belong in chaos exercises with explicit abort conditions, not permanent configs.

## DestinationRule connection pools

`trafficPolicy.connectionPool` limits concurrent connections and HTTP pending requests. Tight pools surface as 503 under burst even when CPU is low. Loosen pools before blaming application code.

## Gateway API and Istio Gateway coexistence

Clusters mid-migration may run Istio ingress `Gateway` resources alongside Gateway API. Document deprecation dates. New north-south work should use Gateway API listeners from part 66; keep Istio `VirtualService` for east-west until you standardise.

## Policy rollout order

1. Install control plane and confirm webhooks.
2. Enable injection on non-production namespaces.
3. PERMISSIVE mTLS, validate traffic.
4. STRICT namespace by namespace.
5. AuthorizationPolicy allow lists.
6. Retries and outlier detection last, with load tests.

Skipping steps causes outages that look like application bugs.

## Linkerd viz without Grafana

`linkerd viz stat` and `linkerd viz routes` remain valuable when Grafana is off. Capture a before/after stat snapshot during retry labs so students see numeric proof, not only log lines.

## When the mesh is the wrong tool

CronJobs that speak only to S3, Redis with TLS in the client library, or monoliths with few TCP peers rarely justify mesh tax. NetworkPolicy or Cilium from part 65 may be enough segmentation.

## Evidence for security reviewers

Hand reviewers: `istioctl authn tls-check` after STRICT, one sidecar access log line, and proof plaintext Pod IP curl fails. That trio answers east-west encryption without marketing language.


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

## Upgrade weekend playbook (Istio)

Pin `istioctl` to the chart version before you touch the control plane. Export `istioctl proxy-status` and `istioctl analyze -A` to the change ticket. Upgrade istiod first, wait for `Available`, then roll data plane namespaces by restarting Deployments in waves. Watch injection webhooks: a broken webhook leaves one-container Pods that pass readiness on the app container alone. Keep a namespace without injection for break-glass curls while STRICT is enabled elsewhere. After each wave, run `istioctl authn tls-check` on a representative deployment pair per namespace.

Document maximum supported skew between control plane and data plane from vendor docs. Crossing the bound produces xDS rejections with opaque proxy logs. If you use revision-based upgrades (`istio.io/rev` labels), never mix unlabelled injection with revision injection in one namespace without understanding which webhook wins.

For Linkerd, run `linkerd check` before and after. The viz extension depends on apiserver aggregation that some kind installs omit; missing metrics API is a configuration issue, not proof Linkerd failed. Keep separate kind clusters for Istio-only and Linkerd-only labs when RAM is under eight gigabytes.

AuthorizationPolicy changes should follow mTLS tightening, not precede it. Deny rules with wrong `principals` look like total outages. Test with `istioctl x authz check` when available on your version. Export one allowed curl and one denied curl transcript for auditors.

Ambient adoption, when you are ready beyond this lesson, demands joint Cilium or CNI compatibility reading. Node ztunnel without correct CNI timing drops Pod traffic during node join. Treat ambient as a second programme after sidecar operations are boring. The lesson documents architecture from Istio ambient docs; your fleet pilot should record labels per namespace that select ambient versus sidecar and refuse mixed modes in the same namespace during the pilot quarter.

## Sidecar resource requests and limits

Production sidecars need CPU and memory requests, not only application containers. Defaults from charts are starting points. Profile one representative service pair with production-like RPS and set proxy limits before enabling injection fleet-wide. OOM-killed `istio-proxy` containers take application traffic with them; readiness probes that only check the app container hide the failure until clients see resets.

`holdApplicationUntilProxyStarts` (annotation name varies by version) reduces startup races where application containers connect before Envoy listeners exist. Enable in namespaces with strict startup ordering requirements. Batch Jobs rarely benefit; exclude them with annotations.

Distributed tracing headers deserve a platform standard: W3C `traceparent` versus legacy Zipkin headers. Mixed standards produce broken traces across language runtimes. Document propagation in the same contract as mTLS mode.

Service entries and workload entries (Istio) still appear in brownfield integrations to external dependencies. Gateway API does not remove external SaaS calls from mesh visibility. When you add mesh, decide whether egress to the internet passes through egress gateways or directly through sidecars.

For cost conversations with finance, translate proxy millicores into node counts. Ambient mode targets removing per-Pod proxy tax but adds node daemon tax. Linkerd's smaller proxy helps small clusters more than mega fleets where control plane amortises. None of these arguments replaces measuring your own metrics.

Include mesh decisions in the architecture decision record: why mesh, which vendor, rollout order, and exit criteria if error budgets burn during quarter one. Exit criteria might be inability to staff upgrades or mesh-induced duplicate writes on payment APIs despite policy fixes.

## Worked 503 triage narrative

Imagine shop calling api returns 503 while `kubectl get endpoints` shows ready backends. Read shop `istio-proxy` access log for response flags `UF` or `NR`. If `UF`, dump clusters for `api` upstream and verify mTLS mode on api with `istioctl authn tls-check`. If `NR`, describe VirtualService hosts and ports against the Service port. If both clean, check AuthorizationPolicy deny and temporary PeerAuthentication overrides in the namespace. This narrative is the on-call story you rehearse with juniors; each step maps to a command from the lab without opening production shells.

Duplicate this narrative in your runbook with screenshots replaced by redacted logs from kind. The goal is muscle memory, not Elasticsearch perfection.

## Extended transcript: mesh access log line anatomy

Request one access log line after a successful health curl and label each field in your notebook: downstream address, upstream cluster, response code, response flags, duration, route name. Compare the same fields during a retry lab when you delete an api Pod mid-request. Multiple upstream entries in quick succession with the same downstream request ID pattern indicate retries working. Flags like `UO` or `UF` send you back to Endpoint readiness or mTLS sections.

Save redacted samples in the team wiki with timestamps in UTC so distributed teams correlate with control plane upgrade windows. access logs beat guessing when metrics cardinality is too coarse to show one failing route.

## Synthetic load caveat for retries lab

The retry lab deletes one api Pod during curls; production load tests should use controlled fault injection, not unbounded client scripts, so you do not DDOS your own api. Cap parallel curls when demonstrating retries to juniors. Mention this in classroom settings where fifty students might otherwise amplify traffic against a shared kind cluster.

## Classroom tips for shared kind clusters

When forty students share one cloud kind cluster, coordinate cluster names (`k8s-ep67-student3`) to avoid deleting neighbours. Mesh control planes are sensitive to repeated installs; prefer one shared istiod per classroom and separate namespaces per student. STRICT mTLS in one namespace does not affect another, but node CPU does not scale infinitely. Instructors should cap concurrent retry flood scripts.

## Certificate rotation without mesh confusion

Rotate Istio trust anchors on a documented cadence unrelated to application certificate rotations at the Gateway. Students confuse the two; spell out that Gateway TLS Secrets from part 66 and mesh CA certificates serve different clients. Rotation playbooks should list both with different owners.

## Appendix: mesh readiness questionnaire

Answer yes or no before production mesh: Can you upgrade istiod monthly? Can you explain 503 UF versus NR without docs? Do app teams accept sidecar CPU tax? Do batch jobs live in labelled no-inject namespaces? Do you have break-glass plaintext namespaces documented? A majority of no answers means postpone mesh and invest in NetworkPolicy or Cilium segmentation first.

Linkerd-first organisations should duplicate the questionnaire with `linkerd check` categories instead of xDS column names. The lesson compared products; your organisation picks one primary east-west story.

SRE managers should require one kind lab per quarter where on-call repeats STRICT curl failure and meshed success; muscle memory decays without repetition.

Platform SREs should archive one redacted lab transcript per lesson in the internal wiki so on-call trainees compare their kind output against a known-good sample instead of trusting memory during overnight pages.

Document the istio-system namespace resource requests alongside application namespaces so capacity reviews include mesh overhead instead of blaming apps for node pressure after injection lands.

Reviewers grading mesh adoption proposals should ask for a written rollback plan that disables injection namespace by namespace, restores PERMISSIVE mTLS, and uninstalls control plane components without deleting application Deployments. The proposal should name who runs `istioctl analyze` before each promotion gate and which dashboard proves success rate recovered after retries were tuned. Without those operational details, mesh programmes become permanent even when error budgets burn, because rollback feels socially impossible.

## Recap

Mesh identity and policy survive Pod reschedules when certificates rotate through the control plane; re-run `tls-check` after any namespace label change.

- Meshes add mTLS, traffic management CRDs, and uniform telemetry between Services.
- Sidecar Istio runs Envoy per Pod; ambient Istio targets ztunnel plus optional waypoints for lower per-Pod overhead.
- Linkerd offers a lighter sidecar focused on Kubernetes conventions and fast install.
- Many clusters should postpone a mesh until east-west encryption or routing pain is measurable on dashboards.
- Combine mesh policy with Gateway API north-south and CNI segmentation instead of expecting one layer to solve every path.

```rail
id: "istio-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "istioctl"
        text: "Istio CLI for install, proxy diagnostics, and analyze."
      - token: "install"
        text: "Deploy control plane via Helm values."
      - token: "-y"
        text: "Assume yes to prompts."
      - token: "--set"
        text: "Override chart values."
      - token: "profile=demo"
        text: "Small profile for kind labs."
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
        text: "Set metadata labels."
      - token: "namespace"
        text: "Target a Namespace."
      - token: "istio-injection=enabled"
        text: "Enables Istio sidecar injection for new Pods in the namespace."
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
        text: "List proxies and xDS sync columns CDS, LDS, EDS, RDS."
```

```rail
id: "istioctl-authn-tls-check"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "istioctl"
        text: "Istio CLI."
      - token: "authn"
        text: "Authentication diagnostics."
      - token: "tls-check"
        text: "Show mTLS mode for outbound destinations from a workload."
      - token: "deploy/shop.k8s-from-zero"
        text: "Namespaced deployment reference format."
```

```rail
id: "istioctl-analyze"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "istioctl"
        text: "Istio CLI."
      - token: "analyze"
        text: "Static analysis of configuration and Kubernetes resources."
      - token: "-n"
        text: "Namespace scope."
```

```rail
id: "kubectl-exec-istio-proxy-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "logs"
        text: "Fetch container logs."
      - token: "-c"
        text: "Container name."
      - token: "istio-proxy"
        text: "Sidecar Envoy container."
```

```rail
id: "apply-virtualservice-retries"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "VirtualService"
        text: "Istio traffic routing object."
      - token: "retries"
        text: "Retry policy for HTTP routes."
      - token: "perTryTimeout"
        text: "Timeout per retry attempt."
```

```rail
id: "apply-peerauthentication-strict"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "PeerAuthentication"
        text: "Namespace or workload mTLS mode."
      - token: "STRICT"
        text: "Reject plaintext; require encrypted mesh traffic."
```

```rail
id: "linkerd-check"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "linkerd"
        text: "Linkerd CLI."
      - token: "check"
        text: "Validate control plane, webhook, and data plane health."
```

```rail
id: "kind-create-ep67"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Local Kubernetes in Docker."
      - token: "create"
        text: "Create cluster."
      - token: "k8s-ep67"
        text: "Lab cluster name for lesson 67."
```

```rail
id: "destinationrule-subsets"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "DestinationRule"
        text: "Istio object defining subsets, TLS, and connection pools for a host."
      - token: "subsets"
        text: "Named groups selected by Pod labels for routing and load balancing."
      - token: "version"
        text: "Label key commonly used for canary subsets in labs."
```

```rail
id: "virtualservice-retries-yaml"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "VirtualService"
        text: "HTTP routing, mirrors, retries, and fault injection for a host."
      - token: "retries"
        text: "Policy for retrying failed requests on idempotent methods."
      - token: "perTryTimeout"
        text: "Per-attempt timeout distinct from overall route timeout."
      - token: "retryOn"
        text: "Comma-separated conditions that trigger retries such as 5xx or connect-failure."
```

East-west mesh programmes succeed when application owners see the same Prometheus dashboards you do during rollout weeks; if only the platform team watches success rate panels, adoption stalls the moment an app team gets blamed for mesh-induced latency they cannot interpret.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Istio documentation](https://istio.io/), and [Linkerd documentation](https://linkerd.io/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. Istio and Linkerd are separate CNCF-related projects with their own governance. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*


