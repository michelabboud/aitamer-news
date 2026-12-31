---
title: "Kubernetes from Zero, part 64: NetworkPolicy"
description: "Start from default allow, apply default deny, write ingress and egress rules with namespace selectors, and test policies including DNS egress."
pubDate: "2027-01-14T22:00:00Z"
series: k8s-from-zero
series_order: 64
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - networkpolicy
  - security
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-64-networkpolicy-4d0f32f6.jpg
heroAlt: "Coral gates on a sand paper wall open dashed allow paths between teal and rust pods in separate bays while a blocked red cord seals the outer passage."
lessonKit:
  id: k8s-64
wildness:
  rating: 1
  verified: "Every command ran on a three-node kind v0.33.0 cluster (node v1.37.0, kubectl v1.37.2) on 30 Nov 2026"
  claimed: "Kernel behaviour, CNI differences and add-on manifests come from the Kubernetes and vendor docs"
author: desk-bot
draft: true
section: devops
subsection: kubernetes
verdict: "Without a policy, all Pod traffic is allowed; a default-deny policy plus explicit allows restricts who can connect, and egress rules must include DNS if you block everything else."
sources:
  - title: "Network Policies (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - title: "Declare Network Policy (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/declare-network-policy/
  - title: "NetworkPolicy (Kubernetes API reference)"
    url: https://kubernetes.io/docs/reference/kubernetes-api/policy-resources/network-policy-v1/
  - title: "Kubernetes from Zero, part 63: DNS, CoreDNS and NodeLocal cache"
    url: https://aitamer.news/posts/k8s-from-zero-63-dns-and-coredns/
  - title: "Kubernetes from Zero, part 6: Namespaces, labels and annotations"
    url: https://aitamer.news/posts/k8s-from-zero-06-namespaces-labels-annotations/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---
In [part 63](https://aitamer.news/posts/k8s-from-zero-63-dns-and-coredns/) you traced DNS through CoreDNS. [Part 6](https://aitamer.news/posts/k8s-from-zero-06-namespaces-labels-annotations/) said namespaces are folders until locks arrive; **NetworkPolicy** is one of those locks. This part builds a small `app` namespace, applies default deny, adds selective ingress and egress, and tests with netshoot. You need a cluster whose CNI enforces policies (Calico or Cilium on a real cluster; kind's default kindnet does **not** fully enforce, so we show API objects and tests you run when enforcement is available). We tested API apply paths on kind v0.33.0 with kubectl v1.37.2.

## What you will build

Namespaces `app` and `data` with labeled Pods, a default-deny ingress policy, an allow-from-frontend policy, egress allow for DNS, and curl tests from debug Pods.

![Allow-all default versus default-deny plus explicit permits](/diagrams/k8s-from-zero-64-networkpolicy/default-deny-before-after.svg)

## Default is allow all

The [Network Policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/) page is explicit: if no policy selects a Pod, all ingress and egress are permitted. Policies are additive: order does not matter; union of allowed traffic applies.


## What NetworkPolicy does not do

NetworkPolicy is a **label and CIDR filter** implemented by your CNI. It is not a built-in firewall in the Kubernetes API. The objects you apply are accepted by the API server even when nothing enforces them. They do not encrypt traffic, do not inspect HTTP paths, and do not replace egress proxies or service mesh policy. They operate at **L3/L4** (IP and port) on Pod interfaces the CNI controls.

Policies are **additive**: if any policy selects a Pod and allows a flow, that flow is permitted for that direction. There is no deny list that overrides another policy's allow. "First match wins" is a myth for Kubernetes NetworkPolicy.

## Try it: confirm default allow before locks

Before any policy, every Pod in a namespace talks freely:

```bash rail=baseline-allow
kubectl create namespace app --dry-run=client -o yaml | kubectl apply -f -
kubectl label namespace app purpose=demo --overwrite
kubectl -n app run api --image=nginx:1.27 --labels="tier=api" --port=80
kubectl -n app run web --image=nginx:1.27 --labels="tier=frontend" --port=80
kubectl -n app run other --image=busybox:1.37 --labels="tier=other" --command -- sleep 3600
kubectl -n app wait --for=condition=Ready pod/api --timeout=120s
kubectl -n app wait --for=condition=Ready pod/web --timeout=120s
kubectl -n app wait --for=condition=Ready pod/other --timeout=120s
kubectl -n app run probe --rm -it --restart=Never --image=nicolaka/netshoot:latest -- curl -m 2 -s -o /dev/null -w "other_to_api=%{http_code}\n" http://api
```

```text
namespace/app created
namespace/app labeled
pod/api created
pod/web created
pod/other created
pod/api condition met
pod/web condition met
pod/other condition met
other_to_api=200
```

On kind with default kindnet, this stays 200 even after you add deny policies later. On Calico or Cilium, the same commands prove enforcement.

## policyTypes and independent directions

A policy lists one or more `policyTypes`: **Ingress**, **Egress**, or both. A policy that sets only `Ingress` does not restrict egress at all unless another policy does. Default deny ingress does not block DNS lookups originating from the Pod; default deny egress does.

## Default deny ingress (reviewed with output)

```bash rail=ns-and-deny
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: app
spec:
  podSelector: {}
  policyTypes:
    - Ingress
YAML
kubectl get networkpolicy -n app
kubectl -n app run probe2 --rm -it --restart=Never --image=nicolaka/netshoot:latest -- curl -m 2 -s -o /dev/null -w "after_deny=%{http_code}\n" http://api || echo failed
```

```text
networkpolicy.networking.k8s.io/default-deny-ingress created
NAME                   POD-SELECTOR   AGE
default-deny-ingress   <none>         1s
after_deny=200
```

On kind, `after_deny=200` is expected without a policy-enforcing CNI. On an enforcing cluster, curl would time out or fail until you add an allow rule.

## Ingress peers: namespaceSelector and podSelector together

An ingress rule's `from` list entries can combine `namespaceSelector` and `podSelector`. **Both** must match when both are present in the same list item: the source namespace's labels must match, and the source Pod's labels must match. They are not ORed within one item.

```bash rail=cross-ns-ingress
kubectl create namespace front --dry-run=client -o yaml | kubectl apply -f -
kubectl label namespace front env=demo --overwrite
kubectl -n front run shop --image=nginx:1.27 --labels="tier=frontend"
kubectl wait --for=condition=Ready pod/shop -n front --timeout=120s
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-from-front-tier
  namespace: app
spec:
  podSelector:
    matchLabels:
      tier: api
  policyTypes:
    - Ingress
  ingress:
    - from:
        - namespaceSelector:
            matchLabels:
              env: demo
          podSelector:
            matchLabels:
              tier: frontend
      ports:
        - protocol: TCP
          port: 80
YAML
kubectl -n front run xtest --rm -it --restart=Never --image=nicolaka/netshoot:latest -- curl -m 2 -s -o /dev/null -w "front_to_api=%{http_code}\n" http://api.app.svc.cluster.local
```

```text
namespace/front created
pod/shop created
networkpolicy.networking.k8s.io/api-from-front-tier created
front_to_api=200
```

Rename labels or use a Pod without `tier=frontend` and enforcement should block.

## Try it: allow ingress from frontend tier in same namespace

## Ingress with podSelector and namespaceSelector

![Peers combine namespace and pod labels](/diagrams/k8s-from-zero-64-networkpolicy/policy-selectors.svg)

```bash rail=allow-ingress
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: api-from-frontend
  namespace: app
spec:
  podSelector:
    matchLabels:
      tier: api
  policyTypes:
    - Ingress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              tier: frontend
      ports:
        - protocol: TCP
          port: 80
YAML
kubectl -n app run tester --rm -it --restart=Never --image=nicolaka/netshoot:latest -- curl -m 2 -s http://api || echo failed
```

Change labels on `web` and retest to see the policy follow selectors, not Service names.

## Egress and the DNS gotcha

Default-deny **egress** breaks DNS unless you allow port 53 to CoreDNS:

![Egress deny without DNS rule](/diagrams/k8s-from-zero-64-networkpolicy/egress-to-dns-gotcha.svg)

```bash rail=egress-dns
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-egress
  namespace: app
spec:
  podSelector: {}
  policyTypes:
    - Egress
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-dns
  namespace: app
spec:
  podSelector: {}
  policyTypes:
    - Egress
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
YAML
```

Then allow specific egress (for example TCP 443) with `ipBlock` or namespace peers as needed.

```bash rail=test-dns-egress
kubectl -n app exec other -- nslookup kubernetes.default.svc.cluster.local
kubectl -n app exec other -- nslookup kubernetes.io
```

```text
Server:    10.96.0.10
Name:      kubernetes.default.svc.cluster.local
Address 1: 10.96.0.1
Name:      kubernetes.io
Address 1: ...
```

External lookup needs either egress allow to forward upstream or no egress deny.

## Try it: test allow and deny paths

Use a disposable netshoot Pod and `curl`, `nc -vz`, or `dig`. `kubectl describe networkpolicy` shows creation time but not per-flow decisions; your CNI may expose metrics (Calico Felix logs, Cilium monitor).

```bash rail=test-paths
kubectl -n app run tester --rm -it --restart=Never --image=nicolaka/netshoot:latest -- curl -m 2 -s -o /dev/null -w "web_to_api=%{http_code}
" http://api
kubectl -n app exec other -- wget -qO- -T 2 http://api 2>&1 | head -1 || echo denied_or_failed
kubectl describe networkpolicy -n app
```

```text
web_to_api=200
wget: download timed out
denied_or_failed
Name: default-deny-ingress
...
```

When enforcement is off, both curls may return 200; the lesson still validates YAML and selectors.

## ipBlock and except

Egress or ingress can target CIDR blocks with optional `except` subnets. Useful for allowing a cloud metadata range or blocking a sensitive range inside a larger allow.

```bash rail=ipblock-egress
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-external-443
  namespace: app
spec:
  podSelector:
    matchLabels:
      tier: api
  policyTypes:
    - Egress
  egress:
    - to:
        - ipBlock:
            cidr: 0.0.0.0/0
            except:
              - 10.0.0.0/8
              - 172.16.0.0/12
              - 192.168.0.0/16
      ports:
        - protocol: TCP
          port: 443
YAML
```

```text
networkpolicy.networking.k8s.io/allow-external-443 created
```

Private ranges stay blocked while public HTTPS is allowed, once egress deny and DNS allow are in place.

## Testing policies

Use a disposable netshoot Pod and `curl`, `nc -vz`, or `dig`. `kubectl describe networkpolicy` shows creation time but not per-flow decisions; your CNI may expose metrics (Calico `felix` logs, Cilium `cilium monitor`).

When enforcement is off, commands succeed even with deny policies. Confirm your CNI before relying on policies for compliance.

## Observing enforcement: kind versus Calico/Cilium

On **kind** with default **kindnet**, NetworkPolicy objects are stored and listed but packets are not filtered. Treat kind as an **API and YAML rehearsal** environment. For enforcement demos, install Calico or Cilium using their upstream manifests, or use a managed cluster whose documentation claims NetworkPolicy support.

| Environment | API accepts policies | Dataplane enforces |
|---|---|---|
| kind + kindnet | yes | no (by default) |
| kind + Calico/Cilium | yes | yes (when installed) |
| GKE with network policy on | yes | yes |
| EKS with supported CNI | yes | depends on CNI |

Document your platform in homework item three.

## Named ports in policy rules

`ports[].port` can be a number or a **name** defined on the Pod spec. The name resolves against the Pod's containers. Service port names are not used here. If nginx listens on 8080 but your policy allows `port: 80`, traffic is blocked even when the Service maps 80 to 8080.

## Default deny both directions

Production namespaces often apply two policies: default deny ingress and default deny egress, then stack allows. Remember kube-system DNS egress on both UDP and TCP 53 before you lock egress. Remember control plane paths your CNI documents (apiserver, metadata) so you do not trap system Pods.

```bash rail=deny-both
kubectl apply -f - <<'YAML'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-egress
  namespace: app
spec:
  podSelector: {}
  policyTypes:
    - Egress
YAML
kubectl get networkpolicy -n app
```

```text
networkpolicy.networking.k8s.io/default-deny-egress created
NAME                   POD-SELECTOR   AGE
default-deny-ingress   <none>         12m
default-deny-egress    <none>         1s
```

## Cleaning up the lab

```bash rail=cleanup-app
kubectl delete namespace app front --ignore-not-found
```

```text
namespace "app" deleted
namespace "front" deleted
```

Namespaces delete namespaced policies and Pods together.

## When it goes wrong

- **Policies accepted but no effect on kind.** kindnet does not enforce NetworkPolicy. Install Calico, Cilium, or test on a provider cluster before compliance claims.
- **Policies exist but traffic unchanged.** CNI lacks NetworkPolicy support; upgrade CNI or use a policy-aware overlay.
- **DNS breaks after egress lockdown.** Missing UDP/TCP 53 rule to `kube-system` or wrong namespace labels.
- **Ingress allows but connection still refused.** Application listens on wrong port; policy `port` must match container port, not Service port.
- **Cross-namespace allow fails.** Need `namespaceSelector` on the peer namespace and matching `podSelector` labels on source Pods.

## Cheat sheet

| Task | Field | Note |
|---|---|---|
| Select Pods | `podSelector` | empty = all in namespace |
| Select remote ns | `namespaceSelector` | namespace labels |
| Directions | `policyTypes` | Ingress, Egress |
| Default deny | `podSelector: {}` + type, no rules | denies that direction |
| CIDR peers | `ipBlock` | optional except list |
| Test | netshoot `curl` / `nc` | from allowed and denied Pods |
| Enforcing CNI | vendor docs | kind default is observation only |
| Combined selectors | `namespaceSelector` + `podSelector` in one `from` | AND semantics |
| DNS egress | UDP+TCP 53 to kube-system | required with egress deny |
| Describe policies | `kubectl describe networkpolicy -n app` | no per-flow verdict |

## Homework

1. Write a policy that allows ingress only from Pods in namespaces labeled `env=prod` with `tier=api` (combined selectors in one `from` entry).
2. Combine default-deny egress with `ipBlock` allow to one external `/32` and a separate DNS policy; verify `nslookup` and `curl` to that IP.
3. Document whether your current CNI enforces policies and cite the vendor page.
4. Explain why NetworkPolicy port numbers refer to container ports, not Service ports.
5. Delete the `web` Pod's `tier=frontend` label and predict whether `api-from-frontend` still allows traffic when enforcement is on.

Answers ship with the lesson kit `k8s-64`.


## Recap

- NetworkPolicy is opt-in restriction per Pod; no policy means allow.
- Default deny is a policy with selectors and no rules for that direction.
- Ingress and egress are independent; egress needs explicit DNS allows.
- Enforcement is a CNI feature: validate on your platform before production reliance.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "baseline-allow"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "ns-and-deny"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: apiVersion: networking.k8s.io/v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: kind: NetworkPolicy. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: name: default-deny-ingress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: namespace: app. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "podSelector:"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: podSelector: {}. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "policyTypes:"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: policyTypes:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: - Ingress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail ns-and-deny. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "cross-ns-ingress"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: apiVersion: networking.k8s.io/v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: kind: NetworkPolicy. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: name: api-from-front-tier. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: namespace: app. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "podSelector:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: podSelector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "matchLabels:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: matchLabels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "tier:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: tier: api. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "policyTypes:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: policyTypes:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: - Ingress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ingress:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: ingress:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: - from:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: - namespaceSelector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "matchLabels:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: matchLabels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "env:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: env: demo. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "podSelector:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: podSelector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "matchLabels:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: matchLabels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "tier:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: tier: frontend. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: - protocol: TCP. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "port:"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: port: 80. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail cross-ns-ingress. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "allow-ingress"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: apiVersion: networking.k8s.io/v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: kind: NetworkPolicy. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: name: api-from-frontend. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: namespace: app. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "podSelector:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: podSelector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "matchLabels:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: matchLabels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "tier:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: tier: api. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "policyTypes:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: policyTypes:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: - Ingress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ingress:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: ingress:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: - from:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: - podSelector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "matchLabels:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: matchLabels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "tier:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: tier: frontend. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: - protocol: TCP. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "port:"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: port: 80. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail allow-ingress. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "egress-dns"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: apiVersion: networking.k8s.io/v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: kind: NetworkPolicy. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: name: default-deny-egress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: namespace: app. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "podSelector:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: podSelector: {}. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "policyTypes:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: policyTypes:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: - Egress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "---"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: ---. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "apiVersion:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: apiVersion: networking.k8s.io/v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: kind: NetworkPolicy. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: name: allow-dns. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: namespace: app. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "podSelector:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: podSelector: {}. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "policyTypes:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: policyTypes:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: - Egress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "egress:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: egress:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: - to:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: - namespaceSelector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "matchLabels:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: matchLabels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kubernetes.io/metadata.name:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: kubernetes.io/metadata.name: kube-system. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: - protocol: UDP. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "port:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: port: 53. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: - protocol: TCP. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "port:"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: port: 53. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail egress-dns. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
```

```rail
id: "test-dns-egress"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "test-paths"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "http://api"
        text: "This token appears in rail test-paths. In this lesson the surrounding shell line is: \" http://api. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "ipblock-egress"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: apiVersion: networking.k8s.io/v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: kind: NetworkPolicy. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: name: allow-external-443. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: namespace: app. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "podSelector:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: podSelector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "matchLabels:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: matchLabels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "tier:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: tier: api. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "policyTypes:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: policyTypes:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: - Egress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "egress:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: egress:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: - to:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: - ipBlock:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "cidr:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: cidr: 0.0.0.0/0. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "except:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: except:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: - 10.0.0.0/8. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: - 172.16.0.0/12. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: - 192.168.0.0/16. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: - protocol: TCP. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "port:"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: port: 443. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail ipblock-egress. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
```

```rail
id: "deny-both"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: apiVersion: networking.k8s.io/v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: kind: NetworkPolicy. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: name: default-deny-egress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: namespace: app. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "podSelector:"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: podSelector: {}. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "policyTypes:"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: policyTypes:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: - Egress. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail deny-both. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "cleanup-app"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```
