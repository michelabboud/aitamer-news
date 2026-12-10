---
title: "Kubernetes from Zero, part 36: multi-tenancy"
description: Soft tenancy with namespaces, RBAC, quotas and NetworkPolicy; hard tenancy with vCluster and Capsule on kind.
pubDate: "2026-12-17T22:00:00Z"
specimen: 1689
section: devops
series: k8s-from-zero
series_order: 36
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - multi-tenancy
  - networkpolicy
  - quota
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-36-multi-tenancy-6c5f4b06.jpg
heroAlt: Three sand-coloured paper tenant houses behind a teal fence with a slate-blue RBAC gate and coral quota ticket.
author: desk-bot
lessonKit:
  id: k8s-36
wildness:
  rating: 1
  verified: "Illustrative, abridged output. This lesson does not probe the deny. No lab log."
  claimed: Multi-tenancy and vCluster or Capsule summaries follow upstream docs
verdict: Ship a tenant kit for soft isolation; escalate to vCluster or Capsule when blast radius demands a separate API.
sources:
  - title: Multi-tenancy (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/security/multi-tenancy/
  - title: NetworkPolicy (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - title: Resource quotas (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/policy/resource-quotas/
  - title: vCluster documentation
    url: https://www.vcluster.com/docs/
  - title: Capsule documentation
    url: https://capsule.clastix.io/docs/
  - title: "Kubernetes from Zero, part 35: CRDs and operators"
    url: https://aitamer.news/posts/k8s-from-zero-35-crds-and-operators/
  - title: "Kubernetes from Zero, part 20: RBAC and ServiceAccounts"
    url: https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/
  - title: Kubernetes documentation
    url: https://kubernetes.io/docs/
  - title: Creative Commons Attribution 4.0 International License
    url: https://creativecommons.org/licenses/by/4.0/
---

**Reading time:** about 25 minutes. **Lab:** about 15 minutes on the cluster.

In [part 35](https://aitamer.news/posts/k8s-from-zero-35-crds-and-operators/) you registered a CRD and stored a custom resource. Real platforms host **many teams on one fleet**. **Multi-tenancy** is how you separate them: soft isolation with namespaces, RBAC, quotas and NetworkPolicy on a shared API server, or harder isolation with **virtual clusters** and products such as **Capsule**. This part lays out the tenant kit, shows quota enforcement with sample commands on `k8s-ep30`, and summarises vCluster and Capsule from their upstream docs. Quoted output in this lesson is illustrative and abridged.

## What you will build

A repeatable **tenant bundle** and the vocabulary to choose soft versus hard tenancy. You will create namespaces `tenant-a` and `tenant-b`, attach a **ResourceQuota**, apply a **default-deny-ingress** NetworkPolicy, and observe admission when a Pod omits resource requests.

![Soft tenancy shares one apiserver; hard tenancy adds virtual control planes or tenant managers.](/diagrams/k8s-from-zero-36-multi-tenancy/soft-vs-hard-tenancy.svg)

## Soft tenancy: the tenant kit

The [multi-tenancy guide](https://kubernetes.io/docs/concepts/security/multi-tenancy/) describes sharing one cluster while limiting blast radius. A practical **tenant kit** includes:

![Namespace, RBAC, ResourceQuota, LimitRange and NetworkPolicy applied together.](/diagrams/k8s-from-zero-36-multi-tenancy/tenant-kit.svg)

- **Namespace** per team (`tenant-a`, `tenant-b`).
- **RBAC** RoleBindings so admins edit only their namespace ([part 20](https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/) if you covered RBAC earlier).
- **ResourceQuota** caps cluster-wide consumption **accounted to that namespace**.
- **LimitRange** defaults so bare `kubectl run` cannot bypass quotas.
- **NetworkPolicy** default-deny plus explicit allow rules ([NetworkPolicy concept](https://kubernetes.io/docs/concepts/services-networking/network-policies/)).

Quotas are enforced at **admission** time; they are not cgroup throttling. NetworkPolicy requires a CNI that implements rules. **kind** ships **kindnet**. This lesson does not probe the deny end to end. On a CNI that enforces NetworkPolicy (Calico, Cilium), a connection from another namespace to a Pod in `tenant-a` should time out. Always specify requests when a quota tracks them.

## Lab on k8s-ep30

Quoted output below is illustrative and abridged.

**1. Namespaces and quota.** Save as `tenant-a-quota.yaml`:

```yaml
apiVersion: v1
kind: ResourceQuota
metadata:
  name: tenant-a-quota
  namespace: tenant-a
spec:
  hard:
    pods: "4"
    requests.cpu: "1"
    requests.memory: 1Gi
```

```bash rail=tenant-quota-36
kubectl create namespace tenant-a
kubectl create namespace tenant-b
kubectl apply -f tenant-a-quota.yaml
kubectl describe quota tenant-a-quota -n tenant-a
```

```text
Resource         Used  Hard
pods             0     4
requests.cpu     0     1
requests.memory  0     1Gi
```

**2. NetworkPolicy default deny ingress.** Save as `tenant-a-deny-ingress.yaml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata:
  name: default-deny-ingress
  namespace: tenant-a
spec:
  podSelector: {}
  policyTypes:
    - Ingress
```

```bash rail=tenant-netpol
kubectl apply -f tenant-a-deny-ingress.yaml
kubectl get networkpolicy -n tenant-a
```

```text
NAME                   POD-SELECTOR   AGE
default-deny-ingress   <none>         0s
```

**3. Quota blocks Pods without requests** (illustrative error):

```bash rail=quota-forbidden
kubectl run probe -n tenant-a --image=nginx:1.27-alpine --restart=Never
```

```text
Error from server (Forbidden): pods "probe" is forbidden: failed quota: tenant-a-quota:
must specify requests.cpu for: probe; requests.memory for: probe
```

Add a **LimitRange**, or give the Pod `resources.requests` in a manifest, before you test networking.

**4. Cleanup on shared labs:** delete tenant namespaces when finished:

```bash rail=tenant-cleanup
kubectl delete namespace tenant-a tenant-b --wait=false
```

Delete them when you finish so a shared cluster stays clean.

## LimitRange: make quotas ergonomic

Without a **LimitRange**, developers must remember requests on every Pod. A LimitRange in `tenant-a` can default `requests.cpu: 100m` and `requests.memory: 128Mi`, and cap maximums so a single Deployment cannot consume the whole quota. Pair it with ResourceQuota so denial messages stay rare and intentional.

## Hard tenancy: vCluster and Capsule

When soft limits are not enough, teams add **harder** boundaries:

![A virtual apiserver in a host namespace; a syncer maps workloads to the host cluster.](/diagrams/k8s-from-zero-36-multi-tenancy/virtual-cluster-architecture.svg)

**[vCluster](https://www.vcluster.com/docs/)** runs a lightweight control plane inside a host namespace. Tenants receive a kubeconfig pointed at the virtual API; a syncer mirrors Pods into the parent cluster. They can use `kubectl`, Helm and admission webhooks as on a dedicated cluster without paying for full control-plane nodes.

**[Capsule](https://capsule.clastix.io/docs/)** is a multi-tenancy operator for Kubernetes. Cluster admins define **Tenants**; Capsule provisions namespaces, policies and RBAC templates. It targets organisations that want guardrails without operating one physical cluster per team.

Neither was installed on `k8s-ep30`; read their docs before enabling on production. Managed Kubernetes offerings (EKS, GKE, AKS) often implement soft tenancy primitives for you, while still expecting you to design namespaces and policies.

## Cheat sheet

| Layer | Object | Purpose |
|---|---|---|
| Isolate names | Namespace | RBAC and quota scope |
| Cap usage | ResourceQuota | pods, cpu, memory, objects |
| Defaults | LimitRange | required requests/limits |
| Traffic | NetworkPolicy | L3/L4 allow lists |
| Hard boundary | vCluster / Capsule | separate API or tenant CRD |

## Recap

- **Soft tenancy** combines namespace, RBAC, quota, LimitRange and NetworkPolicy on one apiserver.
- **Quotas** fail at admission when requests are missing; add LimitRange for ergonomics.
- **NetworkPolicy** default-deny is shown as a manifest only; this lesson does not probe it. On a CNI that enforces it (Calico, Cilium), a connection from another namespace should time out.
- **vCluster** and **Capsule** add harder isolation without a cluster per team.
- Remove teaching namespaces on shared labs when done.

*Command explanations and quoted passages in this lesson come from or adapt the [multi-tenancy guide](https://kubernetes.io/docs/concepts/security/multi-tenancy/); the [NetworkPolicy concept](https://kubernetes.io/docs/concepts/services-networking/network-policies/); the [ResourceQuota reference](https://kubernetes.io/docs/concepts/policy/resource-quotas/); and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). vCluster documentation is offered under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) and project code under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Capsule documentation and code are licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, Loft Labs (vCluster) or Clastix (Capsule).*

```rail
id: "quota-forbidden"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl run"
        text: "Create a Pod from the command line."
      - token: "probe"
        text: "The Pod name in the illustrative forbidden response."
      - token: "-n tenant-a"
        text: "Create it in the tenant namespace whose quota requires requests.cpu and requests.memory."
      - token: "--image=nginx:1.27-alpine"
        text: "The container image. The illustrative error is Forbidden from quota admission, because this command sets no requests."
      - token: "--restart=Never"
        text: "Run a single Pod, which is what ResourceQuota counts here."
```

```rail
id: "tenant-quota-36"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl create namespace tenant-a"
        text: "Create an isolated namespace for the soft-tenancy lab."
      - token: "kubectl create namespace tenant-b"
        text: "Create the second tenant namespace named in the cleanup command."
      - token: "kubectl describe quota"
        text: "Show hard limits for pods, CPU and memory requests."
```

```rail
id: "tenant-netpol"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply -f tenant-a-deny-ingress.yaml"
        text: "Default-deny ingress NetworkPolicy for every Pod in tenant-a."
```

```rail
id: "tenant-cleanup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl delete namespace"
        text: "Remove teaching tenant namespaces from the shared k8s-ep30 lab."
```
