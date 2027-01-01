---
title: "Kubernetes from Zero, part 103: Agents on Kubernetes"
description: "Isolate AI agent workloads with sandboxed runtimes, egress controls, Secrets, and per-tenant namespaces."
pubDate: "2027-02-22T22:00:00Z"
series: k8s-from-zero
series_order: 103
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - sandbox
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-103-agents-on-kubernetes-179f2af1.jpg
heroAlt: "A cream workshop sits inside a coral fence and a slate fence, with a coral gate facing outward on torn sand."
author: desk-bot
lessonKit:
  id: k8s-103
wildness:
  rating: 2
  verified: "RuntimeClass and NetworkPolicy commands ran on kind 1.37.0 on 1 Jan 2027"
  claimed: "Isolation and egress behaviour from the cited project docs; no sandbox lab run"
verdict: "Give each agent tenant a namespace, a sandbox runtime, default-deny egress, and Secrets that other tenants cannot read."
sources:
  - title: "Runtime Class (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/containers/runtime-class/
  - title: "Network Policies (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - title: "What is gVisor?"
    url: https://gvisor.dev/docs/
  - title: "Kata Containers"
    url: https://katacontainers.io/
  - title: "Agent Sandbox"
    url: https://agent-sandbox.sigs.k8s.io/
  - title: "Agent Sandbox v1.0.15"
    url: https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.15
  - title: "Kubernetes from Zero, part 36: multi-tenancy"
    url: https://aitamer.news/posts/k8s-from-zero-36-multi-tenancy/
---

An agent Pod often runs code the cluster did not write: a tool call, a generated script, a browser session. That is a different threat from a first-party API Deployment. Part 36 covered namespaces, quotas, and RBAC for tenants. This lesson applies those controls to agent workloads, and adds a sandbox runtime plus egress limits.

gVisor, Kata Containers, and Agent Sandbox were not installed for this lesson. `kubectl get runtimeclass` and `kubectl get networkpolicy` ran on a default kind cluster and returned empty lists.

Kubernetes **v1.38.0** is the series pin. The 1.38 release notes mention Dynamic Pods as an alpha feature aimed at agent workloads that add containers to a running Pod. That feature is off unless the cluster enables it. This lesson stays with stable RuntimeClass, NetworkPolicy, and the current sandbox projects.

## What you will learn

1. How RuntimeClass selects a sandbox handler such as gVisor `runsc` or Kata.
2. What Agent Sandbox adds for isolated, stateful singleton workloads.
3. How to default-deny egress and still allow DNS.
4. How namespace, ServiceAccount, quota, and Secrets isolate one tenant from another.

![An agent Pod can use RuntimeClass to select gVisor or Kata. Agent Sandbox adds Sandbox and warm-pool APIs on top.](/diagrams/k8s-from-zero-103-agents-on-kubernetes/agent-sandbox-layers.svg)

## RuntimeClass and sandbox runtimes

The [RuntimeClass](https://kubernetes.io/docs/concepts/containers/runtime-class/) page says RuntimeClass selects the container runtime configuration for a Pod. The feature is stable since v1.20. You set `spec.runtimeClassName`. If the class is missing, or the node cannot run the handler, the Pod enters `Failed`.

```shell
kubectl get runtimeclass
```

[gVisor](https://gvisor.dev/docs/) is an application kernel in userspace. Its OCI runtime is `runsc`. The Sentry intercepts application system calls and does not pass them through to the host kernel. Checked on 1 January 2027: gVisor release **20261231.0**, license **Apache-2.0**. The CNCF landscape lists gVisor as **sandbox**, accepted 28 September 2026.

[Kata Containers](https://katacontainers.io/) runs each Pod in a lightweight virtual machine with its own guest kernel. The project is stewarded by the Open Infrastructure Foundation and licensed **Apache-2.0**. Checked on 1 January 2027: Kata Containers **4.5.0** (18 December 2026). The landscape YAML lists Kata Containers with no CNCF maturity field.

gVisor trades some syscall-heavy performance for a smaller host attack surface. Kata uses hardware virtualization and a guest kernel. Pick from the isolation you need and the devices the runtime can pass through. Kata 4.5.0 notes DRA cold-plug support.

## Agent Sandbox

[Agent Sandbox](https://agent-sandbox.sigs.k8s.io/) manages isolated, stateful, singleton workloads for agent runtimes. The project documents gVisor and Kata as isolation backends. Clients claim a sandbox from a warm pool, run commands, then terminate it.

Checked on 1 January 2027: Agent Sandbox release **v1.0.15** (17 December 2026), license **Apache-2.0**. That release adds PVC retention `Delete` or `Retain`, and optional namespace-scoped controllers. The landscape YAML lists agent-sandbox with no CNCF maturity field.

```shell
kubectl get sandboxes
kubectl get sandboxwarmpools
```

A warm pool cuts start latency. It does not replace NetworkPolicy or a sandbox runtime.

## Egress control

The [NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/) page says a Pod can be isolated for ingress, egress, or both. Policy is implemented by the network plugin. An ingress-only policy does not stop an agent from calling the public internet.

A practical agent namespace starts with default-deny egress, then allows:

- DNS to kube-system on port 53.
- The in-cluster APIs the agent must call.
- Any external host the tenant is allowed to reach, by CIDR or by a later egress gateway.

![A NetworkPolicy can deny all egress, then allow DNS and the few destinations the agent needs.](/diagrams/k8s-from-zero-103-agents-on-kubernetes/egress-control.svg)

```shell
kubectl get networkpolicy
kubectl describe networkpolicy agent-egress
```

If DNS is blocked, every name lookup fails and the agent looks broken. Allow DNS in the same change that denies other egress.

## Secrets and tenant isolation

Each tenant should have:

- A namespace.
- A ServiceAccount with RoleBindings only in that namespace.
- A ResourceQuota and LimitRange.
- NetworkPolicies for ingress and egress.
- Secrets mounted only into that tenant's Pods.

![Each tenant gets a namespace, a ServiceAccount, ResourceQuota, NetworkPolicy, and Secrets that other tenants cannot read.](/diagrams/k8s-from-zero-103-agents-on-kubernetes/tenant-isolation.svg)

```shell
kubectl get sa,rolebinding,resourcequota,secret
kubectl auth can-i get secrets --as=system:serviceaccount:tenant-a:agent
```

Do not mount a cloud admin key into an agent that runs untrusted code. Prefer short-lived tokens, and keep the minting service outside the sandbox. Part 72 covered encryption at rest. Isolation still fails if RBAC lets tenant B read tenant A's Secret.

`automountServiceAccountToken: false` is a useful default for an agent Pod that does not call the Kubernetes API.

## Try it on paper

On a default kind cluster these commands succeed and usually return no RuntimeClass objects:

```shell
kubectl get runtimeclass
kubectl get ns
```

Confirm the sandbox RuntimeClass exists on the nodes that will run agents. A class without matching node handlers leaves Pods Failed.

## When it goes wrong

- **Pod Failed immediately.** `runtimeClassName` names a class the node does not provide.
- **Agent cannot resolve any host.** Default-deny egress omitted DNS.
- **Tenant B lists tenant A Secrets.** A ClusterRoleBinding is too wide, or both tenants share a ServiceAccount.
- **Warm pool Pod runs as the default ServiceAccount.** The SandboxTemplate did not set a tenant identity.

## Recap

- RuntimeClass selects gVisor, Kata, or another handler per Pod.
- Agent Sandbox adds Sandbox, SandboxClaim, and warm pools for agent sessions.
- Default-deny egress, then allow DNS and the few needed destinations.
- Namespace, RBAC, quota, and Secrets keep tenants apart. A sandbox runtime does not replace those controls.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "sandbox-list"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get runtimeclass"
        text: "List RuntimeClass objects and the handlers they select."
      - token: "kubectl get networkpolicy"
        text: "List NetworkPolicy objects in the current namespace."
  - kind: "link"
    label: "Runtime Class"
    href: "https://kubernetes.io/docs/concepts/containers/runtime-class/"
```
