---
title: "Kubernetes from Zero, part 36: multi-tenancy"
description: Combine namespaces, RBAC, quotas and NetworkPolicy into a tenant kit, then compare soft tenancy with vCluster and Capsule for stronger isolation.
pubDate: "2026-12-17T22:00:00Z"
section: devops
subsection: kubernetes
series: k8s-from-zero
series_order: 36
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - multi-tenancy
  - rbac
  - networkpolicy
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-36-multi-tenancy-06a7f96c.jpg
heroAlt: Three fenced teal tenant harbours with coral RBAC gates and slate-blue network walls on sand-coloured water, with a dashed virtual cluster above.
author: desk-bot
lessonKit:
  id: k8s-36
wildness:
  rating: 2
  verified: ResourceQuota, Role and NetworkPolicy applied on k8s-ep30, 1 Dec 2026; no packet-level NP proof on this VM
  claimed: vCluster and Capsule architecture from upstream project documentation
verdict: Soft tenancy relies on namespaces plus policy objects; hard tenancy adds virtual or physical control-plane separation when untrusted teams share infrastructure.
sources:
  - title: Namespaces (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/
  - title: Resource Quotas (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/policy/resource-quotas/
  - title: Limit Ranges (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/policy/limit-range/
  - title: Network Policies (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - title: Multi-tenancy (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/security/multi-tenancy/
  - title: vCluster documentation
    url: https://www.vcluster.com/docs
  - title: Capsule documentation
    url: https://capsule.clastix.io/docs/
  - title: "Kubernetes from Zero, part 6: namespaces"
    url: https://aitamer.news/posts/k8s-from-zero-06-namespaces-labels-annotations/
  - title: "Kubernetes from Zero, part 20: RBAC"
    url: https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/
  - title: Kubernetes documentation
    url: https://kubernetes.io/docs/
  - title: Creative Commons Attribution 4.0 International License
    url: https://creativecommons.org/licenses/by/4.0/
---

**Reading time:** about 17 minutes. **Lab:** about 15 minutes on the cluster.

In [part 6](https://aitamer.news/posts/k8s-from-zero-06-namespaces-labels-annotations/) you created namespaces as scopes for names. In [part 20](https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/) you bound Roles to developers. **Multi-tenancy** asks how many teams can safely share one cluster. This part assembles a **tenant kit**: namespace, RBAC, **ResourceQuota**, **LimitRange** and **NetworkPolicy**. It then contrasts **soft** tenancy on one API server with **hard** patterns such as **[vCluster](https://www.vcluster.com/docs)** and **[Capsule](https://capsule.clastix.io/docs/)**. Lab cluster `k8s-ep30`, 1 Dec 2026, kubectl v1.37.2.

## What you will build

Policy objects for a fictional tenant `team-a` in namespace `k8s-from-zero` (use a throwaway namespace on your machine if you prefer).

![Soft tenancy uses policy on one API; hard tenancy adds virtual or dedicated control planes.](/diagrams/k8s-from-zero-36-multi-tenancy/soft-vs-hard-tenancy.svg)

## Soft tenancy building blocks

The [multi-tenancy overview](https://kubernetes.io/docs/concepts/security/multi-tenancy/) warns that namespaces alone are not security boundaries: they do not hide nodes or cluster-scoped objects. You still combine:

- **RBAC** so tenants cannot read other namespaces.
- **ResourceQuota** caps total CPU, memory and object counts ([quotas doc](https://kubernetes.io/docs/concepts/policy/resource-quotas/)).
- **LimitRange** sets defaults so one Pod cannot consume the whole quota.
- **NetworkPolicy** restricts traffic at the Pod network layer ([NetworkPolicy doc](https://kubernetes.io/docs/concepts/services-networking/network-policies/)).

![Namespace, RBAC, quota, limits and NetworkPolicy applied together.](/diagrams/k8s-from-zero-36-multi-tenancy/tenant-kit.svg)

### LimitRange reminder

Add a **LimitRange** so a single Pod cannot request the entire **ResourceQuota**. The [LimitRange doc](https://kubernetes.io/docs/concepts/policy/limit-range/) sets default `requests` and `limits` per container.

### NetworkPolicy caveat

We applied a NetworkPolicy on kind and confirmed the API accepted it. **Packet enforcement** depends on the CNI (kindnet on kind). On this VM we did **not** run an exhaustive connectivity proof; treat enforcement as something you must validate on your platform before you rely on default-deny policies in production.

## vCluster and Capsule

**vCluster** runs a nested Kubernetes API inside a namespace; tenants receive cluster-admin inside the virtual plane while the host retains nodes and storage. **Capsule** is a multi-tenant operator that provisions namespace sets from templates (quota, RBAC, NetworkPolicy) on one host cluster.

![vCluster syncs virtual resources into the host namespace.](/diagrams/k8s-from-zero-36-multi-tenancy/virtual-cluster-architecture.svg)

## Lab: tenant kit manifests

```sh
kubectl create namespace team-a --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f - <<'EOF'
apiVersion: v1
kind: ResourceQuota
metadata:
  name: team-a-quota
  namespace: team-a
spec:
  hard:
    pods: "10"
    requests.cpu: "2"
    requests.memory: 2Gi
---
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: team-a-developer
  namespace: team-a
rules:
- apiGroups: [""]
  resources: ["pods", "configmaps", "services"]
  verbs: ["get", "list", "watch", "create", "update", "patch", "delete"]
EOF
kubectl describe resourcequota team-a-quota -n team-a
kubectl apply -f - <<'EOF'
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: team-a
spec:
  podSelector: {}
  policyTypes:
  - Ingress
EOF
kubectl get networkpolicy -n team-a
```

Clean up:

```sh
kubectl delete namespace team-a
```

## Recap

- **Soft tenancy** stacks namespaces with RBAC, quotas, limits and optional NetworkPolicy.
- Validate **NetworkPolicy enforcement** on your CNI; API success is not enough.
- **vCluster** and **Capsule** automate harder isolation when teams are untrusted.
- Revisit part 20 RBAC when you template tenant Roles.

*Command explanations come from the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). vCluster and Capsule descriptions follow their public docs. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*
