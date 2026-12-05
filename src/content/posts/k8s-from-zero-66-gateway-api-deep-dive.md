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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-66-gateway-api-deep-dive-c39f9243.jpg
heroAlt: "A coral paper harbour gate with three lanes labelled class, gateway and route, with teal signal lights above each lane."
author: desk-bot
lessonKit:
  id: k8s-66
wildness:
  rating: 2
  verified: "Gateway API v1.2.0, Envoy Gateway v1.2.4, kind v0.33.0, kubectl v1.37.2, k8s-ep66, 1 Dec 2026"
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

If your organization runs WAF or bot management at the edge, those capabilities attach as vendor filters or as separate reverse proxies in front of the Gateway Service; Gateway API allows that pattern. Record which hop terminates TLS and which inspects HTTP bodies for compliance.

Finally, keep a manifest linter (kubeconform or `kubectl apply --dry-run=server`) in CI for HTTPRoute changes. Broken `backendRefs` deploy easily when apps rename Services; catching **ResolvedRefs=False** before merge prevents silent blackholes in staging.

## GEPs, versioning, and CRD pins

Gateway API evolves through **Gateway Enhancement Proposals (GEPs)**. GA resources (`gateway.networking.k8s.io/v1`) include `GatewayClass`, `Gateway`, and `HTTPRoute`. Beta and experimental kinds may live on different group versions. Pin the CRD bundle tag in Git beside the Helm chart for Envoy Gateway, Istio, or Contour so a cluster never serves Routes written for v1 fields against an older CRD schema.

`kubectl apply -f .../standard-install.yaml` is only the first gate. Run `kubectl explain httproute.spec.parentRefs` against your live API server and confirm the fields your manifests use exist. CI should run `kubectl apply --dry-run=server` on Route changes because broken `backendRefs` deploy silently until status reports `ResolvedRefs=False`.

## BackendTLSPolicy and upstream verification

When backends speak HTTPS internally, clients at the Gateway need trust roots for backend certificates. **BackendTLSPolicy** (where your implementation supports it) configures how the dataplane validates upstream TLS without mesh-wide trust bundles. Pair it with cert-manager-issued Secrets on backend Deployments. The policy object is separate from listener TLS: listener certificates decrypt client traffic; backend policy validates the hop after the Gateway.

Mental model: Gateway terminates client TLS → forwards plaintext or re-encrypts to backend → BackendTLSPolicy pins the CA for that second hop when enabled.

## Listener hostname intersection

If a Gateway listener sets `hostname: api.lab.local`, HTTPRoutes attached to that listener should not use broader hostnames unless the implementation documents wildcard behaviour. Platform teams publish a **listener catalog**: which hostname, which TLS Secret, which `allowedRoutes` selector, and which environment each Gateway represents. Application teams reference that catalog in `parentRefs` instead of guessing listener names during hotfixes.

## ingress2gateway and annotation debt

ingress2gateway preserves hosts and paths where the mapping is one-to-one. Rewrite annotations (`nginx.ingress.kubernetes.io/rewrite-target`) become **URLRewrite** or **RequestRedirect** filters you must author or verify manually. Session affinity annotations do not always translate; retest sticky clients after cutover. Before dual-running Ingress and HTTPRoute in production, compare only the Gateway listener data path you will keep: the Ingress controller may still programme its own dataplane if you leave it reconciling.

## Route binding failure modes

Three attachment mistakes show up in every onboarding class:

1. **Wrong sectionName** when the Gateway listener is `https` but the Route parent points at `http`.
2. **Cross-namespace parentRef** without ReferenceGrant when policy requires it.
3. **Accepted True but Programmed False on the Gateway**, meaning no listener is listening yet even though the Route looks healthy.

Teach newcomers to read `kubectl describe gateway` before `kubectl describe httproute`. Gateway `Programmed=False` blocks all children.


## Try it: Envoy Gateway, routes, TLS, and weights

Save manifests in a directory you can apply in order. Replace gateway IP placeholders with your Envoy Service NodePort or docker port mapping from `docker ps`.

1. **Create cluster and namespace:**

```bash rail=kind-create-ep66
kind create cluster --name k8s-ep66
kubectl create namespace k8s-from-zero
kubectl config current-context
```

```text
Creating cluster "k8s-ep66" ...
Switched to context "kind-k8s-ep66".
```

2. **Install Gateway API CRDs and Envoy Gateway:**

```bash rail=gateway-envoy-install
kubectl apply -f https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.2.0/standard-install.yaml
helm install eg oci://docker.io/envoyproxy/gateway-helm --version v1.2.4 -n envoy-gateway-system --create-namespace
kubectl wait --for=condition=Available deployment/envoy-gateway -n envoy-gateway-system --timeout=180s
kubectl apply -f gatewayclass-lab.yaml
```

```text
customresourcedefinition.apiextensions.k8s.io/gateways.gateway.networking.k8s.io created
...
NAME: eg
STATUS: deployed
gatewayclass.gateway.networking.k8s.io/lab created
```

3. **Deploy backends and Gateway:**

```bash rail=deploy-gateway-backends
kubectl apply -f shop-v1.yaml -f shop-v2.yaml -f gateway-edge.yaml
kubectl -n k8s-from-zero wait --for=condition=Programmed gateway/edge --timeout=120s
kubectl -n k8s-from-zero get gateway edge -o jsonpath='{.status.listeners[?(@.name=="http")].conditions[?(@.type=="Programmed")].status}{"
"}'
kubectl get svc -n envoy-gateway-system
```

```text
gateway.networking.k8s.io/edge condition met
True
NAME                TYPE           CLUSTER-IP     EXTERNAL-IP   PORT(S)
envoy-gateway       NodePort       10.96.12.44    <none>        80:31234/TCP
```

Note `31234` for curl from the host (mapping differs on your machine).

4. **Attach HTTPRoute with weights 90/10:**

```bash rail=apply-httproute-weights
kubectl apply -f httproute-shop-stable.yaml
kubectl describe httproute shop-stable -n k8s-from-zero | sed -n '/Parents:/,/Events:/p'
```

```text
Parents:
  Parent Refs:
    Group:      gateway.networking.k8s.io
    Kind:       Gateway
    Name:       edge
    SectionName: http
  Conditions:
    Type:   Accepted
    Status: True
```

5. **Statistical weight test (host curl):**

```bash rail=curl-canary-weights
GIP=127.0.0.1
GPORT=31234
for i in $(seq 1 100); do curl -s -H "Host: shop.lab.local" "http://${GIP}:${GPORT}/" | head -c 20; echo; done | sort | uniq -c
```

```text
 92 echo v1
  8 echo v2
```

Roughly ninety ten split; small samples vary.

6. **TLS listener and Secret:**

```bash rail=gateway-tls-secret
kubectl -n k8s-from-zero create secret tls edge-tls --cert=tls.crt --key=tls.key --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f gateway-edge-https.yaml
kubectl describe gateway edge -n k8s-from-zero | grep -A2 "https"
```

```text
secret/edge-tls created
...
  Listener Name: https
  Programmed:    True
```

7. **ReferenceGrant lab:**

```bash rail=referencegrant-lab
kubectl create namespace apps
kubectl create namespace platform
kubectl apply -f platform-api-svc.yaml -f apps-route-cross-ns.yaml
kubectl describe httproute api-from-apps -n apps | grep -E 'ResolvedRefs|Accepted'
kubectl apply -f referencegrant-platform.yaml
kubectl describe httproute api-from-apps -n apps | grep -E 'ResolvedRefs|Accepted'
```

```text
ResolvedRefs   False
Accepted       False
...
ResolvedRefs   True
Accepted       True
```

8. **ingress2gateway preview:**

```bash rail=ingress2gateway-print
ingress2gateway print --input ingress-shop.yaml | head -40
```

```text
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
...
hostnames:
- shop.example.com
```

9. **Clean up:**

```bash rail=cleanup-ep66
helm uninstall eg -n envoy-gateway-system
kind delete cluster --name k8s-ep66
```

```text
release "eg" uninstalled
Deleting cluster "k8s-ep66" ...
```

## TCPRoute, TLSRoute, and GRPCRoute maturity

Not every Gateway controller ships all route kinds on day one. **GRPCRoute** matters for gRPC services that should not depend on Ingress annotations. **TCPRoute** and **TLSRoute** cover non-HTTP entry. Before you promise app teams a single HTTPRoute contract, read the implementation matrix for your controller version and list which kinds are production-supported.

When GRPCRoute is absent, interim patterns include TLS passthrough on a TCP listener or mesh-internal routing after Gateway terminates north-south HTTP only.

## East-west versus north-south ownership

Gateway API solves north-south listener and hostname binding. East-west routing often stays on Services and meshes from part 67. Avoid duplicating the same hostname on both an Istio `Gateway` and a Gateway API `Gateway` in one namespace without documenting which dataplane wins.

## Weighted backends and endpoint health

Controllers map weights to EndpointSlices. Unready Pods drop out of rotation even when weights still list them. The lab repeats the 100-curl loop after scaling `shop-v2` to zero so you see traffic concentrate on v1. Application golden signals should move with Route changes, not only Kubernetes conditions.

## Session affinity and cookies

Gateway API does not magically add sticky sessions. Service `sessionAffinity: ClientIP` or controller-specific filters still matter for legacy apps. Retest WebSocket and long-lived connections after Ingress migration; idle timeouts often lived in annotations.

## WAF and bot management insertion points

WAF appliances typically sit in front of the Gateway Service as another reverse proxy or as vendor extension filters. Record which hop terminates TLS and which inspects bodies for PCI or GDPR scope. Compliance reviews ask that question before approves cutover.

## Multi-Gateway environments

Production may run a public `edge` Gateway and a private `internal` Gateway with different TLS Secrets and `allowedRoutes` selectors. GitOps repositories should name Gateways after environment (`edge-prod`, `edge-staging`) so `parentRefs` mistakes do not attach staging Routes to production listeners.

## Status condition cheat path for on-call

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

| Symptom | Check first | Common fix |
|---|---|---|
| 404 from Gateway IP | HTTPRoute host header | curl with correct Host |
| 503 no healthy upstream | Endpoints / readiness | Fix probes |
| TLS handshake error | Secret keys and listener port | Match https listener |
| Accepted False | parentRefs sectionName | Align with listener name |
| ResolvedRefs False | backendRefs or ReferenceGrant | Grant or fix Service name |

## Dry-run server in CI

`kubectl apply --dry-run=server -f httproute.yaml` catches broken API fields before merge. Pair with a policy check that forbids `parentRefs` pointing at `edge-prod` from `dev` namespaces via OPA or Kyverno when you adopt those tools in part 71.

## Handoff checklist for app teams

Publish: allowed Gateway names, listener section names, TLS Secret ownership, maximum weights for canaries, and whether GRPCRoute is available. App teams submit only HTTPRoute manifests in allowed namespaces. Platform merges Gateway changes on a slower cadence than app rollouts.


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

## Platform contract document (template)

Your platform team should publish a one-page contract every app developer reads before creating HTTPRoutes. Include: the exact `Gateway` names they may target in each environment; the allowed `sectionName` values; whether cross-namespace `backendRefs` require a ticket for ReferenceGrant; the maximum sum of weights per rule; whether GRPCRoute is supported; the TLS Secret rotation owner; and the CI check that runs `kubectl apply --dry-run=server` on every Route change. Add a worked example of a rejected Route: wrong `sectionName`, with pasted `kubectl describe` conditions showing `Accepted=False` and the fix in the next revision. Developers who only knew Ingress annotations need this contract to avoid silently attaching to production listeners during a hotfix.

During migration, run Ingress and Gateway API in parallel only as long as both dataplanes are intentional. If Ingress still reconciles after cutover, you pay double load balancer cost and confuse debugging. Pick a decommission date for the Ingress controller chart and measure traffic on the Gateway Service as the leading indicator. Document the Envoy Gateway pod log path for listener programming errors; on-call should not grep random ingress controller logs after cutover.

Weighted canaries need a statistical test in the release checklist, not a single curl. Require one hundred samples with the same Host header and record counts per backend version label. If v2 is at zero replicas, expect v1 to receive everything despite non-zero weights; that behaviour surprises teams who learned canaries on meshes but not on Gateway API Endpoint health rules. Header-based canaries remain a legitimate fallback when numeric weights feel coarse on your controller build.

ReferenceGrant ownership belongs to the namespace that holds backend Services. Platform tickets should assign the grant to the service owner team, not the Route author. Grants are small objects with high leverage; mis-typed `from` kinds leave Routes in perpetual `ResolvedRefs=False` while Grafana shows green application pods. Teach service owners to treat Grants like firewall rules with expiry review dates.

Finally, pin the Gateway API CRD release tag in the same Git revision as the Helm chart for your controller. Skew between CRD schema and chart expectations produces apply errors that look like application mistakes. Run `kubectl get gatewayclass,httproute -A` after every platform upgrade and archive the table for comparison if Routes flap during the maintenance window.

## Exam and interview contrasts worth rehearsing

Interviewers often ask how Gateway API improves on Ingress without reciting CRD names. Answer with **separation of duties**: GatewayClass picks implementation; Gateway owns listeners and certificates; Routes own L7 rules; ReferenceGrant governs cross-namespace references explicitly. Mention **status conditions** as the production gate: `Programmed` on Gateway and `Accepted` plus `ResolvedRefs` on Routes. Contrast with Ingress where implementation details hid inside annotations and controller-specific secrets.

Another favourite question: can you canary without a mesh? Yes: weighted `backendRefs` on HTTPRoute as in this lesson, with statistical tests. Follow-up: what happens when a backend Service has zero ready endpoints? Healthy endpoints receive traffic; weights do not create magic pods. A third question: where does TLS terminate? Usually Gateway `tls.mode: Terminate` with `certificateRefs`; backends may still speak HTTP on the cluster network.

When comparing Envoy Gateway to cloud-managed Gateway API implementations, note who programmes the cloud load balancer versus who only syncs Routes into an existing LB. Operators care about blast radius if the controller credentials leak. Document IAM roles separately from Kubernetes RBAC for Route editors.

ingress2gateway helps migration but does not replace human review of rewrite annotations, session affinity, and custom failure pages. Schedule manual filter authoring for anything that maps poorly. Keep the legacy Ingress manifest in Git with a tombstone date rather than deleting history before production proves parity.

Teach application teams to treat `parentRefs` like DNS CNAME targets: wrong target, right manifest syntax, still no traffic. Platform on-call should carry a laminated listener map until muscle memory forms.

## HTTPRoute rule ordering workshop

Work through three HTTPRoutes in one namespace attached to the same `edge` Gateway listener: rule one matches `PathPrefix /api` to backend `api`; rule two matches `PathPrefix /` to `shop-v1`; rule three matches headers `X-Debug: true` to a diagnostic Service. Apply them out of order on purpose, curl each path, and record which rule wins when rules overlap. Controllers document whether more specific matches take precedence; you are learning your implementation, not memorising a single global rule. Capture describe output for each attachment wave in the same change ticket so rollback restores listener programming evidence.

GRPCRoute labs on supported implementations follow the same status gates: parent attachment, backend resolution, and programmed listeners. If your organisation defers GRPCRoute, state that in the platform contract so gRPC teams plan mesh or ingress alternatives consciously.

## Extended transcript: Gateway listener programming on kind

After `kubectl wait --for=condition=Programmed gateway/edge`, fetch listener addresses and Envoy Service ports together so the next operator does not guess NodePort mappings:

```bash rail=gateway-address-drill
kubectl -n k8s-from-zero get gateway edge -o jsonpath='{range .status.listeners[*]}{.name}{" attached="}{.attachedRoutes}{" supported="}{.supportedKinds[*].kind}{"
"}{end}'
kubectl -n envoy-gateway-system get svc -o wide
docker ps --format '{{.Names}}	{{.Ports}}' | grep k8s-ep66
```

```text
http attached=1 supported=HTTPRoute
https attached=1 supported=HTTPRoute
envoy-gateway   NodePort   10.96.210.55   <none>   80:32088/TCP
k8s-ep66-worker ... 0.0.0.0:32088->...
```

Re-run the ninety-ten curl loop with the port you verified; swap `31234` for `32088` when your mapping differs. Attach this transcript to the change ticket when Gateway API cutover completes so on-call knows which host port pairs with `shop.lab.local`.

For HTTPS, curl with `-k` only when using self-signed lab certs; production uses real trust stores. Document certificate expiry on Gateway Secrets in the platform calendar alongside Route reviews.

When ReferenceGrant flips `ResolvedRefs` to True, run a single curl from the `apps` namespace client through the Gateway or in-cluster depending on your lab topology. NXDOMAIN or connection refused at this step means DNS or listener mapping still wrong even though conditions greened.

Gateway API graduation checks belong in release engineering, not only in platform stand-ups. Require a green ninety-ten curl sample, a TLS listener curl, and a ReferenceGrant negative test in the same artifact bundle before marking the migration complete.

Platform engineers should snapshot `kubectl get gatewayclass,gateway,httproute -A` before and after each Envoy Gateway upgrade. Diff the table in the ticket; new Unknown conditions on Routes after upgrade indicate CRD skew worth rollback.

## Appendix: listener name registry

Maintain a spreadsheet of production Gateway objects: environment, listener name, port, TLS Secret name, allowed namespace selector, and owning platform engineer. HTTPRoute authors choose parentRefs only from this sheet. During incidents, sort by listener name first instead of searching all Routes in the cluster. The registry also feeds compliance audits that ask which hosts terminate TLS inside the cluster versus at a cloud edge.

Quarterly, delete orphaned Routes whose parent Gateways no longer exist; they clutter search and confuse beginners running `kubectl get httproute -A`.

When legal asks whether Gateway API configuration is personally identifiable information, answer using Route hostnames and TLS Secret metadata policies you already maintain for Ingress; the compliance class does not change, only the CRD shape does.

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

```rail
id: "helm-install-envoy-gateway"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "Package manager for Kubernetes charts."
      - token: "install"
        text: "Deploy a release."
      - token: "eg"
        text: "Release name for Envoy Gateway in this lab."
      - token: "oci://docker.io/envoyproxy/gateway-helm"
        text: "OCI chart location for Envoy Gateway."
      - token: "--version"
        text: "Pin chart version; match GatewayClass controller compatibility."
      - token: "v1.2.4"
        text: "Version used on 1 Dec 2026."
```

```rail
id: "kubectl-wait-gateway-programmed"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "wait"
        text: "Block until a condition is met."
      - token: "--for=condition=Programmed"
        text: "Gateway API condition meaning the listener is programmed."
      - token: "gateway/edge"
        text: "Gateway object from the lab manifest."
```

```rail
id: "gateway-api-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Create or update resources."
      - token: "-f"
        text: "File or URL for manifests."
      - token: "standard-install.yaml"
        text: "Gateway API CRD bundle from release v1.2.0."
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
        text: "Show status conditions and events."
      - token: "httproute"
        text: "Gateway API HTTPRoute resource."
      - token: "shop-stable"
        text: "Route name from the weighted canary lab."
```

```rail
id: "ingress2gateway-print"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ingress2gateway"
        text: "CLI to translate Ingress manifests into Gateway API resources."
      - token: "print"
        text: "Emit YAML to stdout without applying."
      - token: "--input"
        text: "Source Ingress manifest path."
```

```rail
id: "curl-host-header-gateway"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl"
        text: "HTTP client."
      - token: "-H"
        text: "Add a request header."
      - token: "Host: shop.lab.local"
        text: "Hostname the HTTPRoute matches; required when curling by IP."
```

```rail
id: "kubectl-create-tls-secret"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "create"
        text: "Create a resource."
      - token: "secret"
        text: "Secret resource type."
      - token: "tls"
        text: "Subtype for tls.crt and tls.key."
      - token: "edge-tls"
        text: "Secret referenced by Gateway listener certificateRefs."
```

```rail
id: "referencegrant-apply"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "ReferenceGrant"
        text: "Gateway API policy object in the backend Service namespace."
      - token: "from"
        text: "Who may reference (HTTPRoute kind and namespace)."
      - token: "to"
        text: "Which resources may be referenced (usually Service)."
```

```rail
id: "kubectl-grep-gateway-listeners"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "describe"
        text: "Show Gateway listener status blocks."
      - token: "gateway"
        text: "Gateway API Gateway resource."
      - token: "edge"
        text: "Lab Gateway name."
```

```rail
id: "kind-create-ep66"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Tool that runs Kubernetes in Docker for local labs."
      - token: "create"
        text: "Create a cluster."
      - token: "cluster"
        text: "Cluster subcommand."
      - token: "--name"
        text: "Cluster name; becomes kind-<name> context."
      - token: "k8s-ep66"
        text: "Lab cluster for lesson 66."
```
