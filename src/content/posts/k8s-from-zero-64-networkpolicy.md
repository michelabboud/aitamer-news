---
title: "Kubernetes from Zero, part 64: NetworkPolicy"
description: "Start from default allow, apply default deny, write ingress and egress rules, and test DNS egress with NetworkPolicy."
pubDate: "2027-01-14T22:00:00Z"
series: k8s-from-zero
series_order: 64
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - networkpolicy
  - networking
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-64-networkpolicy-4d0f32f6.jpg
heroAlt: "Three blue paper cubes send coral arrows toward a grey slatted gate marked with a red cross, while three green cubes receive green arrows on the far side."
author: desk-bot
lessonKit:
  id: k8s-64
wildness:
  rating: 2
  verified: "kindnet stored default-deny and still allowed Pod IP curl on 1 Jan 2027"
  claimed: "Default allow, isolation, selectors and CNI enforcement from kubernetes.io and Cilium docs"
verdict: "NetworkPolicy is default allow until a policy selects a Pod. Rules are additive. A CNI that does not enforce policy will ignore the object."
sources:
  - title: "Network Policies"
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - title: "Services, Load Balancing, and Networking"
    url: https://kubernetes.io/docs/concepts/services-networking/
  - title: "Cilium overview of Network Policy"
    url: https://docs.cilium.io/en/stable/security/policy/
  - title: "Cilium and Kubernetes constructs in policy"
    url: https://docs.cilium.io/en/stable/security/policy/kubernetes/
  - title: "Cilium 1.20.6 Kubernetes compatibility"
    url: https://docs.cilium.io/en/stable/network/kubernetes/compatibility/
  - title: "Declare Network Policy"
    url: https://kubernetes.io/docs/tasks/administer-cluster/declare-network-policy/
  - title: "Kubernetes from Zero, part 61: the Pod network model and CNI"
    url: https://aitamer.news/posts/k8s-from-zero-61-pod-network-model-and-cni/
  - title: "Kubernetes from Zero, part 63: DNS, CoreDNS and NodeLocal cache"
    url: https://aitamer.news/posts/k8s-from-zero-63-dns-and-coredns/
---

[Part 61](https://aitamer.news/posts/k8s-from-zero-61-pod-network-model-and-cni/) said Pods can talk to each other unless you add intentional segmentation. [Part 63](https://aitamer.news/posts/k8s-from-zero-63-dns-and-coredns/) showed that almost every Pod also needs DNS. This lesson writes that segmentation with NetworkPolicy: default allow, default deny, ingress and egress peers, and the DNS egress rule that default-deny clusters forget.

The [Network Policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/) page and the [networking overview](https://kubernetes.io/docs/concepts/services-networking/) were opened on 1 January 2027. Cilium `v1.20.6` [policy overview](https://docs.cilium.io/en/stable/security/policy/) and [Kubernetes constructs](https://docs.cilium.io/en/stable/security/policy/kubernetes/) pages were opened the same day. On a default kind cluster that day, `default-deny` was stored and a curl to the database Pod IP still returned HTTP 200. kind's default kindnet plugin does not enforce NetworkPolicy, so a kind apply without a policy-capable CNI stores the object and changes nothing.

Reading time is about 20 minutes. An optional policy lab is about 20 minutes and needs a CNI that enforces NetworkPolicy, such as Cilium or Calico. The series kind pin does not include that CNI by default.

## What you will build

1. The default-allow rule, and what isolation means in each direction.
2. A default-deny policy for a namespace.
3. Ingress and egress rules with Pod, namespace, and CIDR peers.
4. A DNS egress allow, plus a note on CiliumNetworkPolicy.

![With no NetworkPolicy, Pods accept all ingress and egress. A policy that selects a Pod isolates that direction.](/diagrams/k8s-from-zero-64-networkpolicy/default-allow-deny.svg)

## Default allow

The NetworkPolicy page says that by default a Pod is non-isolated for ingress and for egress. All inbound and outbound connections are allowed. Creating a NetworkPolicy resource on a cluster whose plugin does not implement policy has no effect. The API still accepts the object.

Isolation is per direction. A Pod is isolated for ingress when at least one NetworkPolicy selects it and includes `Ingress` in `policyTypes`. The same rule applies to egress. If `policyTypes` is omitted, Ingress is always set, and Egress is set when the policy has egress rules.

Once a Pod is isolated for a direction, the only allowed connections are those allowed by some policy that applies to it. Policies do not conflict. They add. Order does not matter. Reply traffic for an allowed connection is implicitly allowed.

For a connection from Pod A to Pod B, A's egress policy and B's ingress policy must both allow it. If either side denies, the connection fails.

Traffic to and from the node where a Pod runs is always allowed, regardless of Pod or node IP. A Pod cannot block access to itself.

## Default deny

An empty `podSelector` selects every Pod in the namespace. A policy with that selector and `policyTypes: [Ingress]` and no ingress rules isolates every Pod in the namespace for ingress and allows nothing. Add Egress to isolate outbound traffic too:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny
  namespace: shop
spec:
  podSelector: {}
  policyTypes:
    - Ingress
    - Egress
```

After this policy is enforced, Pods in `shop` cannot open new connections, and nothing can connect to them, except node traffic that the API always allows. DNS breaks until you add an egress rule for CoreDNS. That is expected.

## Peers and ports

An ingress rule has `from` peers and `ports`. An egress rule has `to` peers and `ports`. Peers are:

- `podSelector`: Pods in the same namespace as the policy.
- `namespaceSelector`: every Pod in matching namespaces.
- both selectors in one list item: Pods with those labels in matching namespaces.
- `ipBlock`: a CIDR, optionally with `except`.

![ingress.from and egress.to can name podSelector, namespaceSelector, or ipBlock.](/diagrams/k8s-from-zero-64-networkpolicy/ingress-egress-peers.svg)

YAML shape matters. A single list item with both `namespaceSelector` and `podSelector` means "these Pods in those namespaces". Two list items mean "these Pods in this namespace, or any Pod in those namespaces".

A database policy that allows frontend Pods on TCP 5432:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: db-allow-frontend
  namespace: shop
spec:
  podSelector:
    matchLabels:
      role: db
  policyTypes:
    - Ingress
  ingress:
    - from:
        - podSelector:
            matchLabels:
              role: frontend
      ports:
        - protocol: TCP
          port: 5432
```

If `default-deny` already isolates the namespace, this policy adds an allow. The frontend still needs egress to the database if the frontend is also isolated for egress.

## DNS egress

Default-deny egress blocks lookups to CoreDNS. Allow UDP and TCP 53 to the DNS Pods. CoreDNS Pods live in `kube-system` and carry `k8s-app: kube-dns`:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-dns
  namespace: shop
spec:
  podSelector: {}
  policyTypes:
    - Egress
  egress:
    - to:
        - namespaceSelector:
            matchLabels:
              kubernetes.io/metadata.name: kube-system
          podSelector:
            matchLabels:
              k8s-app: kube-dns
      ports:
        - protocol: UDP
          port: 53
        - protocol: TCP
          port: 53
```

`kubernetes.io/metadata.name` is the standard namespace name label. Confirm it exists on your cluster before you rely on it. Without this rule, a default-deny namespace looks like a DNS outage.

## The CNI must enforce policy

![The API accepts the object either way. kindnet does not enforce NetworkPolicy. Cilium and Calico do.](/diagrams/k8s-from-zero-64-networkpolicy/cni-must-enforce.svg)

The networking overview says NetworkPolicy is generally implemented by the pod network implementation. Some plugins skip it. kindnet is one of those. Calico and Cilium enforce Kubernetes NetworkPolicy.

Cilium 1.20.6 documents Kubernetes NetworkPolicy, CiliumNetworkPolicy, and CiliumClusterwideNetworkPolicy. CiliumNetworkPolicy can add L7 HTTP rules, DNS or FQDN egress, and cluster-wide scope. Kubernetes NetworkPolicy stays at L3 and L4. Prefer the Kubernetes API when the rule fits, so the policy stays portable. Use Cilium CRDs when you need FQDN or HTTP matches.

Cilium's compatibility page for 1.20.6 listed Kubernetes 1.33 through 1.36 on 1 January 2027. The series pin is 1.37.0. Check the current Cilium table before you install Cilium on that pin.

Part 42 already noted that AKS steers new NetworkPolicy designs toward Azure CNI Powered by Cilium, with Calico as another option, and that Azure NPM is retiring.

## A full namespace recipe

A small shop namespace can start with four policies:

1. `default-deny` for all Pods, ingress and egress.
2. `allow-dns` so every Pod can reach CoreDNS on port 53.
3. `frontend-allow` so ingress to frontend Pods is allowed from the ingress controller namespace, and egress from frontend to the database on the database port is allowed.
4. `db-allow-frontend` so the database accepts TCP from frontend Pods.

Add a metrics scrape allow if Prometheus runs in another namespace. Add an egress CIDR allow if the frontend must call an external HTTPS API. Write each allow as its own object so a review can see why the hole exists.

Label namespaces before you write `namespaceSelector` rules. A selector that matches nothing silently allows nothing. `kubectl get ns --show-labels` is the check.

Test with two debug Pods: one that should succeed, one that should fail. A policy that you never tested is a guess.

## Policy is not a substitute for the rest of networking

NetworkPolicy does not create Services, DNS, or Pod IPs. It only filters connections on a working network. If DNS is broken, an allow rule will not help. If the CNI is down, every test fails. Confirm Pod IPs, Service ClusterIPs, and DNS first, then apply policy. That order matches the arc: CNI, Services, DNS, then NetworkPolicy.

## Optional policy lab

This lab needs a cluster whose CNI enforces NetworkPolicy. A default kind cluster is not enough.

Safety: default-deny cuts traffic in the lab namespace. Create a dedicated namespace. Delete the namespace when you finish.

```bash
kubectl create namespace shop
kubectl -n shop create deployment frontend --image=nginx:1.27
kubectl -n shop create deployment db --image=nginx:1.27
kubectl -n shop patch deployment frontend --type=strategic -p '{"spec":{"template":{"metadata":{"labels":{"role":"frontend"}}}}}'
kubectl -n shop patch deployment db --type=strategic -p '{"spec":{"template":{"metadata":{"labels":{"role":"db"}}}}}'
kubectl -n shop rollout status deployment/frontend
kubectl -n shop rollout status deployment/db
```

`kubectl create deployment` labels Pods `app=frontend` and `app=db`. The policies in this lesson select `role`, so the patch writes that label onto the Pod template. A label applied only to live Pods disappears when the Deployment replaces them. The nginx image has no `wget`, so test from a curl Pod:

```bash
kubectl -n shop run curlpol --image=curlimages/curl:8.11.1 --restart=Never --command -- sleep 300
kubectl -n shop wait --for=condition=Ready pod/curlpol --timeout=60s
```

Apply `default-deny`, then curl the database Pod IP from `curlpol`. On a policy-capable CNI the connection should fail. Apply `allow-dns` and the database ingress rule, then test again. On default kindnet the curl can still succeed after `default-deny`, because kindnet stores the object and does not enforce it.

If traffic still flows after default-deny, the CNI is not enforcing policy. The objects can still be correct. Switch to a policy-capable CNI before you trust the result.

```bash
kubectl delete namespace shop
```

## Ingress deny and egress deny are separate

You can isolate ingress and leave egress open. That is useful when a database should accept connections only from frontend Pods, while the database Pod itself may still call out. You can also isolate egress and leave ingress open. Default deny usually sets both, then adds back DNS, the allows the app needs, and any metrics scrape path.

A namespace-wide default deny plus specific allow policies is easier to audit than a pile of overlapping denies. Remember that Kubernetes NetworkPolicy has no deny rule object. Isolation plus allows is the model. Cilium adds explicit deny rules in its own CRDs. Do not mix the two models without reading how Cilium combines them.

## Egress to a CIDR

Some apps must reach an external API. After default-deny egress, allow that CIDR and port:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: allow-api-egress
  namespace: shop
spec:
  podSelector:
    matchLabels:
      role: frontend
  policyTypes:
    - Egress
  egress:
    - to:
        - ipBlock:
            cidr: 203.0.113.0/24
      ports:
        - protocol: TCP
          port: 443
```

`203.0.113.0/24` is a documentation range, not a real vendor network. Replace it with the addresses you actually need. Prefer FQDN policy only when the CNI supports it. Kubernetes NetworkPolicy itself matches CIDRs, not DNS names.

## Troubleshooting policy

Traffic still flows after default deny: the CNI is not enforcing, or the policy is in the wrong namespace, or the `podSelector` does not match.

Traffic fails after you added an allow: check both directions, labels on both Pods, namespace labels, and ports. A missing DNS allow looks like a general outage.

A policy that selects no Pods does nothing useful. `kubectl describe networkpolicy` shows the selector. Compare it with `kubectl get pods --show-labels`.

`kubectl get networkpolicy` lists objects. It does not prove enforcement. The proof is a connection test from a Pod that should fail and a Pod that should succeed.

If you installed Cilium on kind for this lab, confirm Cilium Pods are Ready before you trust a timeout. A half-installed CNI can break all traffic, which is not the same as a correct deny.

## Document the allows

A namespace with default deny needs a short table of allows: who may connect, on which port, and why. Without that table, the next incident becomes a hunt through YAML. Keep the table next to the policies in git. When you add a scrape, a webhook, or a metrics port, add the allow in the same change. A deny-by-default namespace that nobody documented will be opened with a blanket allow the first time something breaks.

NetworkPolicy is namespaced. A policy in `shop` never selects Pods in `other`. Cross-namespace allows need `namespaceSelector`, and the peer namespace needs the labels you match. Cluster-wide rules need a CNI CRD such as CiliumClusterwideNetworkPolicy, which is outside the portable Kubernetes API. After every policy change, rerun the succeed test and the fail test. A green apply with no connection test is not evidence that the namespace is locked down.

## What to remember

- No policy means allow. A selecting policy isolates that direction.
- Policies add. Both ends of a Pod-to-Pod flow must allow the connection.
- Default-deny egress needs an explicit DNS allow.
- The CNI enforces policy. kindnet does not. Cilium and Calico do.
