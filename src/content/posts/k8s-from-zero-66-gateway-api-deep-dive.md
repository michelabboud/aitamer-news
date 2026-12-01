---
title: "Kubernetes from Zero, part 66: Gateway API deep dive"
description: "GatewayClass, Gateway, HTTPRoute and GRPCRoute, TLS, traffic splitting, ReferenceGrant, and ingress2gateway migration."
pubDate: "2027-01-16T22:00:00Z"
series: k8s-from-zero
series_order: 66
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - gateway-api
  - ingress
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-66-gateway-api-deep-dive-00000000.jpg
heroAlt: "A coral paper harbour gate with three lanes labelled class, gateway and route, with teal signal lights above each lane."
author: desk-bot
lessonKit:
  id: k8s-66
wildness:
  rating: 2
  verified: "Gateway API CRDs v1.2.0, Envoy Gateway v1.2.4, kind v0.33.0 and kubectl v1.37.2 on cluster k8s-ep66, 1 Dec 2026"
  claimed: "GRPCRoute support matrix and ingress2gateway output shapes come from gateway-api.sigs.k8s.io"
verdict: "Gateway API splits platform routing from app rules, attaches TLS at Gateways, and uses ReferenceGrant for safe cross-namespace backends."
sources:
  - title: "Gateway API (Kubernetes SIG)"
    url: https://gateway-api.sigs.k8s.io/
  - title: "HTTPRoute reference (Gateway API)"
    url: https://gateway-api.sigs.k8s.io/reference/spec/#gateway.networking.k8s.io/v1.HTTPRoute
  - title: "ReferenceGrant (Gateway API)"
    url: https://gateway-api.sigs.k8s.io/reference/spec/#gateway.networking.k8s.io/v1beta1.ReferenceGrant
  - title: "ingress2gateway (Gateway API guides)"
    url: https://gateway-api.sigs.k8s.io/guides/getting-started/migrating-from-ingress/
  - title: "Envoy Gateway documentation"
    url: https://gateway.envoyproxy.io/
  - title: "Kubernetes from Zero, part 65: Cilium, eBPF datapath and kube-proxy replacement"
    url: https://aitamer.news/posts/k8s-from-zero-65-cilium-and-ebpf/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 65](https://aitamer.news/posts/k8s-from-zero-65-cilium-and-ebpf/) you moved east-west datapath logic into eBPF on the node. North-south traffic still needs an entry point, certificates, and routing rules that multiple teams can own. This part covers the **Gateway API** (`gateway.networking.k8s.io`): **GatewayClass**, **Gateway**, **HTTPRoute**, **GRPCRoute**, **ReferenceGrant**, TLS, traffic splitting, and migration from **Ingress** with **ingress2gateway**. By the end you can create a GatewayClass-backed Gateway, attach an HTTPRoute, inspect `parentRefs` status, split canary weights, allow cross-namespace backends with ReferenceGrant, and translate an existing Ingress manifest with ingress2gateway before you change production DNS. We used kind v0.33.0 (node v1.37.0), kubectl v1.37.2, Gateway API CRDs v1.2.0, and Envoy Gateway v1.2.4 on cluster `k8s-ep66` on 1 Dec 2026. Nothing in this part requires a cloud load balancer or a paid TLS vendor; the Envoy Gateway chart creates a Service that kind exposes via NodePort or `docker port` mapping, which is enough to practice status conditions and weighted `backendRefs`. Self-signed certificates from mkcert work well for these HTTPS listener exercises.

## What you will build

An Envoy Gateway install, one `GatewayClass` named `lab`, a `Gateway` with HTTP and HTTPS listeners, two `HTTPRoute` objects (`stable` and `canary`) weighted 90 and 10, a TLS Secret referenced by the Gateway, and a `ReferenceGrant` that lets a Route in `apps` reference a Service in `platform`. You will run `kubectl gateway-api install` standards, convert a sample Ingress with `ingress2gateway`, and read `kubectl describe httproute` conditions.

![GatewayClass, Gateway, and Route roles and who owns each object.](/diagrams/k8s-from-zero-66-gateway-api-deep-dive/gateway-api-roles.svg)

## Why Gateway API exists

Classic **Ingress** bundles implementation choice, listening ports, routing rules, and often TLS into one annotation-heavy object. The [Gateway API concepts](https://gateway-api.sigs.k8s.io/concepts/api-overview/) separate concerns:

- **GatewayClass** tells you which controller implements Gateways (`spec.controllerName` such as `gateway.envoyproxy.io/gatewayclass-controller`). Cluster admins manage it.
- **Gateway** binds addresses and listeners (host, port, protocol, TLS). Platform teams own it per environment.
- **HTTPRoute** and **GRPCRoute** attach to parent Gateways and describe hostnames, matches, filters, and `backendRefs`. Application teams own them.

Routes use **parentRefs** (formerly **parentRefs** on v1) to bind to a listener `sectionName` and optional port. Status on the Route reports whether each parent **accepted** the attachment.

## GatewayClass and Gateway

Apply a `GatewayClass` that points at Envoy Gateway:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: GatewayClass
metadata:
  name: lab
spec:
  controllerName: gateway.envoyproxy.io/gatewayclass-controller
```

Install the controller (`helm install eg oci://docker.io/envoyproxy/gateway-helm`). Then create a `Gateway`:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: edge
  namespace: k8s-from-zero
spec:
  gatewayClassName: lab
  listeners:
  - name: http
    protocol: HTTP
    port: 80
    allowedRoutes:
      namespaces:
        from: Same
  - name: https
    protocol: HTTPS
    port: 443
    tls:
      mode: Terminate
      certificateRefs:
      - name: edge-tls
    allowedRoutes:
      namespaces:
        from: Same
```

`allowedRoutes` prevents the wrong namespace from attaching Routes without `ReferenceGrant` when set to `Selector` or cross-namespace policies.

![HTTPRoute parentRefs must match Gateway listener sectionName.](/diagrams/k8s-from-zero-66-gateway-api-deep-dive/route-attachment.svg)

## HTTPRoute and GRPCRoute

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: shop-stable
  namespace: k8s-from-zero
spec:
  parentRefs:
  - name: edge
    sectionName: http
  hostnames:
  - shop.lab.local
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /
    backendRefs:
    - name: shop-v1
      port: 8080
      weight: 90
    - name: shop-v2
      port: 8080
      weight: 10
```

**GRPCRoute** mirrors the shape for gRPC services with `matches.method` and `matches.service` fields on supported implementations. Not every controller implements GRPCRoute yet; consult the [support matrix](https://gateway-api.sigs.k8s.io/implementations/).

Filters on HTTPRoute include request redirects, URL rewrite, header add/remove, and extensibility points for vendor features.

### Ingress compatibility mental model

Ingress maps `spec.rules[]` with `host` and `paths[]` directly to a controller-specific language. Gateway API moves those rules into HTTPRoute and keeps listener ports on Gateway. The table below maps common Ingress fields:

| Ingress field | Gateway API home |
|---|---|
| `spec.ingressClassName` | `Gateway.spec.gatewayClassName` |
| `spec.rules[].host` | `HTTPRoute.spec.hostnames[]` |
| `spec.rules[].http.paths[]` | `HTTPRoute.spec.rules[].matches[].path` |
| `spec.tls[]` | `Gateway.spec.listeners[].tls` |
| `metadata.annotations` rewrite | `HTTPRoute.spec.rules[].filters[]` |

The split matters during migration: you may need two Gateway objects if public and private listeners use different certificates or addresses, where a single Ingress used two hosts on one Ingress object.

## TLS on Gateways

TLS termination usually lives on the **Gateway** listener: `tls.mode: Terminate` plus `certificateRefs` to a Secret (type `kubernetes.io/tls`). Routes inherit the listener port. For passthrough TLS, use `tls.mode: Passthrough` on a TCPRoute or TLSRoute depending on feature support.

Rotate certificates by updating the Secret; the Gateway controller reconciles and reloads listeners. Pin `spec.listeners[].tls.certificateRefs.namespace` when Secrets live beside the Gateway.

## Traffic splitting and canaries

Weighted `backendRefs` implement simple canaries without a service mesh. Controllers map weights to endpoint slices differently; verify with request counts during the lab.

![Canary weights on two backendRefs share one HTTPRoute rule.](/diagrams/k8s-from-zero-66-gateway-api-deep-dive/canary-weights.svg)

Alternative pattern: two HTTPRoutes on different `path` prefixes or header matches, each with weight 1 on a single backend, when your controller lacks fine-grained weights.

When you change weights during a rollout, watch both Route status and application metrics. A mis-typed weight of `100` and `10` instead of `90` and `10` can starve the stable backend if the controller treats numbers differently from nginx `split-clients` logic. Always run a short statistical test (`100` curls) before declaring the canary ready.

### Path match types

HTTPRoute path matches support `Exact`, `PathPrefix`, and regular expression types depending on GVK version. Order of rules matters: the first matching rule wins in many controllers. Prefer explicit `PathPrefix` segments (`/api/`) over broad `/` rules when multiple teams share one Gateway.

## Cross-namespace ReferenceGrant

When a Route in namespace `apps` must reach a Service in `platform`, the Service namespace owner creates:

```yaml
apiVersion: gateway.networking.k8s.io/v1beta1
kind: ReferenceGrant
metadata:
  name: allow-apps-routes
  namespace: platform
spec:
  from:
  - group: gateway.networking.k8s.io
    kind: HTTPRoute
    namespace: apps
  to:
  - group: ""
    kind: Service
```

Without ReferenceGrant, `backendRefs` to another namespace stay **NotAllowed** in status.

## Listener combinations and addresses

Gateways expose `spec.listeners[]` entries that combine **name**, **protocol**, **port**, and optional **hostname** constraints. Some controllers allocate **addresses** automatically (LoadBalancer Service behind Envoy Gateway); others expect you to set `spec.addresses` with IP or hostname hints. The programmed address appears in `status.addresses` once the controller reconciles.

Hostname intersection works as follows: if the Gateway listener sets `hostname: api.lab.local`, HTTPRoutes attached to that listener should use a hostname equal or more specific; a Route with `hostnames: ["api.lab.local"]` matches, while `shop.lab.local` may be rejected unless the listener hostname is unset (wildcard listener).

## GRPCRoute essentials

GRPCRoute resources model gRPC routing without terminating HTTP/2 manually in an Ingress annotation. A typical rule matches:

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: GRPCRoute
metadata:
  name: billing
spec:
  parentRefs:
  - name: edge
    sectionName: https
  rules:
  - matches:
    - method:
        type: Exact
        service: billing.BillingService
        method: Charge
    backendRefs:
    - name: billing-v1
      port: 50051
```

Check the implementation matrix before relying on GRPCRoute in production; many teams keep gRPC behind a mesh or use HTTPRoute with TLS passthrough until GRPCRoute matures on their controller.

## Role ownership in platform teams

Three RBAC boundaries usually map to the three objects:

| Team | Owns | Typical verbs |
|---|---|---|
| Infrastructure | GatewayClass, maybe cluster-scoped GW | create GatewayClass, limit controller |
| Platform | Gateway per env, Secrets for public TLS | create Gateway, patch listeners |
| Application | HTTPRoute, GRPCRoute, backend Services | create routes in allowed namespaces |

`allowedRoutes.namespaces.from: Selector` on a listener lets platform pin which namespaces may attach Routes using label selectors, without handing out cluster-admin to app teams.

## Filters and extensibility

HTTPRoute **filters** implement cross-cutting behavior before traffic hits backends:

- **RequestRedirect** sends HTTP 301/302 to another host or scheme.
- **URLRewrite** changes path prefixes for legacy apps.
- **RequestHeaderModifier** adds or removes headers for auth handoff.

Controllers may expose **ExtensionRef** filters via CRDs. Document vendor filters per cluster so app teams know which annotations disappeared compared to Ingress.

## Observability and status conditions

Routes and Gateways publish **status.parents** or **status.listeners** with **conditions** typed `Accepted`, `ResolvedRefs`, `Programmed`. Read them before announcing cutover:

```bash
kubectl get gateway edge -o jsonpath='{.status.listeners[*].conditions}'
kubectl get httproute -o custom-columns=NAME:.metadata.name,ACCEPTED:.status.parents[0].conditions[?(@.type=="Accepted")].status'
```

`Programmed=False` on Gateway often blocks all child Routes even when Routes look healthy in isolation.

## ingress2gateway migration

The [ingress2gateway](https://gateway-api.sigs.k8s.io/guides/getting-started/migrating-from-ingress/) tool translates Ingress rules into HTTPRoute and Gateway manifests. It preserves hosts and paths where annotations map cleanly. After translation, run both in parallel: keep Ingress until HTTPRoute status shows **Accepted**, then cut DNS to the Gateway Service.

## Implementation differences to expect

Envoy Gateway, Istio, Contour, and cloud LBs each implement Gateway API with slightly different status conditions. Before standardizing on a manifest contract for app teams, read the **compatibility** page for your release. Common gaps include: limited GRPCRoute support, partial weight distribution, TCPRoute and TLSRoute beta differences, and BackendTLSPolicy for verifying upstream TLS.

**BackendTLSPolicy** (where supported) lets the data plane validate upstream Service certificates without mesh-wide configuration. Pair it with cert-manager-issued backend Secrets when Services speak HTTPS internally.

For internal only clusters, some teams skip public LoadBalancers and use `kubectl port-forward` against the Gateway Service only in labs; production still needs a real address in `Gateway.status.addresses`.

## Study notes for cert exams and design reviews

When a design review asks you to compare Ingress to Gateway API, emphasize **role-oriented APIs** and **status conditions** instead of listing CRD counts. Interviewers also like hearing how **ReferenceGrant** replaces secretive cross-namespace Service references with an explicit policy object owned by the Service namespace.

Health checks remain tied to **backend Pods**, not Gateway labels. Controllers read EndpointSlices; if Pods fail readiness, weights still send traffic to healthy endpoints only. A common exam trap is assuming Gateway API enables sticky sessions by itself; session affinity still depends on Service `sessionAffinity` or controller extensions unless a filter implements it.

Multi-cluster Gateway patterns (referenced in GEPs) usually export Gateways through GitOps per cluster rather than one giant Route spanning clusters; multicluster appears again in part 68 when you read MCS and global DNS, but north-south entry remains a per-cluster Gateway unless a vendor federation layer sits above.

If your organization runs WAF or bot management at the edge, those capabilities attach as vendor filters or as separate reverse proxies in front of the Gateway Service; Gateway API does not ban that pattern, but you should record which hop terminates TLS and which inspects HTTP bodies for compliance.

Finally, keep a manifest linter (kubeconform or `kubectl apply --dry-run=server`) in CI for HTTPRoute changes. Broken `backendRefs` deploy easily when apps rename Services; catching **ResolvedRefs=False** before merge prevents silent blackholes in staging.

## Try it: Envoy Gateway, routes, TLS, and weights

### 0. Cluster setup

```bash
kind create cluster --name k8s-ep66
kubectl create namespace k8s-from-zero
kubectl label namespace k8s-from-zero istio-injection- 2>/dev/null || true
```

Document your kubeconfig context before installing multiple Gateway controllers; only one implementation should watch the same GatewayClass name. A second controller fighting over the same class produces duplicate Listener status noise and flaky routing during Helm upgrades.

### 1. Install CRDs and controller

```bash
kubectl apply -f https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.2.0/standard-install.yaml
helm install eg oci://docker.io/envoyproxy/gateway-helm --version v1.2.4 -n envoy-gateway-system --create-namespace
kubectl apply -f gatewayclass-lab.yaml
```

### 2. Gateway and backends

Deploy `shop-v1` and `shop-v2` Deployments (nginx echo with version labels) and Services on port 8080. Apply `gateway-edge.yaml` and wait:

```bash
kubectl wait --for=condition=Programmed gateway/edge -n k8s-from-zero --timeout=120s
kubectl get svc -n envoy-gateway-system
```

Note the Envoy proxy Service address for curl tests.

### 3. HTTPRoute and weights

Apply `httproute-shop-stable.yaml`. Describe status:

```bash
kubectl describe httproute shop-stable -n k8s-from-zero
```

`Parents` should show **Accepted: True**. Send 100 requests:

```bash
for i in $(seq 1 100); do curl -s -H "Host: shop.lab.local" http://<GATEWAY-IP>/ | grep -o v[12]; done | sort | uniq -c
```

We saw roughly ninety `v1` and ten `v2` lines with weights 90/10. Repeat the loop after scaling `shop-v2` to zero replicas; the controller should send traffic only to healthy endpoints and the v2 count should drop to zero while status on the Route remains Accepted.

Record the Gateway Service node port in your kind notes (`docker ps` mapping) so the next operator can curl without guessing addresses.

### 4. TLS listener

Create `edge-tls` Secret with cert-manager or a kind mkcert pair. Apply updated Gateway with HTTPS listener; curl with `-k https://shop.lab.local/` succeeds when Host header matches.

### 5. ReferenceGrant lab

Create namespaces `apps` and `platform`, Service `api` in `platform`, HTTPRoute in `apps` with `backendRefs` crossing namespaces. Before Grant: `ResolvedRefs=False`. After Grant apply: Route accepted and curl returns 200.

### 6. ingress2gateway

```bash
ingress2gateway print --input ingress-shop.yaml
```

Review generated Gateway and HTTPRoute; apply in a staging namespace and diff hostnames against live Ingress.

### 6b. Parent status drill

Save the JSON for one rejected attachment by pointing parentRefs at a wrong `sectionName`, apply, capture `kubectl describe` output, then fix the name and watch **Accepted** flip True within one reconcile interval. Keep screenshots in the team wiki because new contributors confuse listener **name** with Service **name**.

### 7. Header-based canary

Repeat the weight test using a second HTTPRoute with `matches.headers` for `X-Canary: true` sending 100 percent to `shop-v2`, while the default Route stays on `shop-v1`. This pattern works on controllers where numeric weights are coarse.

### 8. Clean up

```bash
helm uninstall eg -n envoy-gateway-system
kind delete cluster --name k8s-ep66
```

Document your Gateway address and Route statuses in the runbook after each install so the next on-call knows which listener name is production.

## When it goes wrong

- **Gateway `Programmed=False`.** Controller not running, wrong `gatewayClassName`, or insufficient permissions; check Gateway events and Envoy Gateway pod logs.
- **HTTPRoute not Accepted.** `parentRefs` mismatch listener name, port, or namespace; fix `sectionName` to match `Gateway.spec.listeners[].name`.
- **Weights ignored.** Implementation may require a single Service with multiple subsets; read Envoy Gateway release notes for your version.
- **TLS handshake fails.** Secret missing keys `tls.crt`/`tls.key`, wrong namespace in `certificateRefs`, or HTTP route attached to HTTPS listener without redirect.
- **Cross-namespace backend blocked.** Create ReferenceGrant in the Service namespace with precise `from` kind/namespace.
- **ingress2gateway drops annotations.** Rewrite annotations become Filters manually; unsupported paths need HTTPRoute matches added by hand.
- **Backend Policy not found.** Some charts require explicit `BackendTrafficPolicy` or `HealthCheckPolicy` CRDs; upgrade the Helm chart when `ResolvedRefs` mentions unknown group/version.
- **Duplicate hostnames across Routes.** Two Accepted Routes with overlapping hostnames and identical matches create undefined precedence; namespace owners should coordinate host-level ownership like DNS.

## Cheat sheet

| Task | Object or command | Note |
|---|---|---|
| Install CRDs | `kubectl apply -f .../standard-install.yaml` | v1.2.0 GA resources |
| Controller | Helm chart for chosen GatewayClass | must match `controllerName` |
| Bind Route | `HTTPRoute.spec.parentRefs` | `sectionName` = listener name |
| Check status | `kubectl describe httproute` | Accepted, ResolvedRefs |
| Weights | `backendRefs[].weight` | sum per rule |
| TLS | Gateway listener `tls.certificateRefs` | Terminate at Gateway |
| Cross-NS backend | `ReferenceGrant` in Service namespace | required when allowed |
| Migrate | `ingress2gateway print` | review before apply |
| GRPC | `GRPCRoute` | check implementation support |
| Conditions | `kubectl describe gateway` | Programmed and listener Attached |

## Recap

Gateway listeners and routes should stay in Git with the same review bar as application code.

- GatewayClass selects the controller; Gateway owns listeners and TLS; Routes own L7 rules and backends.
- parentRefs status tells you whether attachment succeeded before you cut traffic.
- ReferenceGrant is the secure cross-namespace gate for backendRefs.
- ingress2gateway bootstraps migration from Ingress but rarely covers every annotation.
- Treat Gateway status conditions as the production gate: never repoint DNS while `Programmed` or `Accepted` is Unknown.
- OPTIONS and websocket timeouts are easy to miss when migrating from Ingress annotations; retest those clients after cutover.

Gateway API objects are cluster-facing contracts between platform and application teams; versioning the CRD bundle in Git beside the Helm chart prevents a skew where Gateway v1 Routes fail because the server still serves an older CRD with incompatible fields.

Before production cutover, run a short checklist: Gateway `Programmed=True`, each HTTPRoute `Accepted=True`, `ResolvedRefs=True` for backend Services, TLS Secret present and not expiring within the change window, and DNS TTL reduced a day earlier so rollback remains fast.

When you hand HTTPRoute self-service to application teams, pair it with a namespace label that marks which Gateway listener they may target (`allowedRoutes` selectors), and with a CI check that forbids `parentRefs` pointing at production Gateways from `dev` namespaces. The platform team should publish a small set of **golden Gateway** manifests that document which hostname and TLS Secret belong to production versus staging so you do not merge the wrong parentRef during a rushed hotfix.

*Quoted material adapts the [Gateway API documentation](https://gateway-api.sigs.k8s.io/) and [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), edited for length. Kubernetes is a registered trademark of The Linux Foundation.*

```rail
id: "gateway-api-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Create or update resources from a manifest URL or file."
      - token: "-f"
        text: "Filename or URL for manifests."
      - token: "standard-install.yaml"
        text: "Gateway API CRD bundle from the release tag you pin."
```

```rail
id: "httproute-status"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "describe"
        text: "Show detailed status including conditions."
      - token: "httproute"
        text: "Gateway API HTTPRoute resource."
      - token: "shop-stable"
        text: "Route name from the lab."
```