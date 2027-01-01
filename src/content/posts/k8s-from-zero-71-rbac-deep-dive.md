---
title: "Kubernetes from Zero, part 71: RBAC deep dive"
description: "Apply least privilege RBAC, aggregated ClusterRoles, and audit bind, escalate, and impersonate paths."
pubDate: "2027-01-21T22:00:00Z"
series: k8s-from-zero
series_order: 71
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - rbac
  - security
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-71-rbac-deep-dive-8c1763b6.jpg
heroAlt: "Two navy paper cards: a tangled cream-node graph on the left and a tidy tree on the right, joined by a coral arrow, with coral keys and a padlock below on layered navy waves."
author: desk-bot
lessonKit:
  id: k8s-71
wildness:
  rating: 2
  verified: "RBAC, RBAC good practices, and kubectl auth can-i pages opened 1 Jan 2027; can-i lab ran on kind 1.37"
  claimed: "Escalation paths follow kubernetes.io lists; a live cluster review was not performed here"
verdict: "Grant the smallest Role that works, prefer RoleBindings, and treat bind, escalate, and impersonate as admin verbs. Prove a grant with kubectl auth can-i. Review bindings on a schedule."
sources:
  - title: "Using RBAC Authorization"
    url: https://kubernetes.io/docs/reference/access-authn-authz/rbac/
  - title: "Role Based Access Control Good Practices"
    url: https://kubernetes.io/docs/concepts/security/rbac-good-practices/
  - title: "kubectl auth can-i"
    url: https://kubernetes.io/docs/reference/kubectl/generated/kubectl_auth/kubectl_auth_can-i/
  - title: "Kubernetes from Zero, part 20: RBAC and ServiceAccounts"
    url: https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/
  - title: "Securing a Cluster"
    url: https://kubernetes.io/docs/tasks/administer-cluster/securing-a-cluster/
---

[Part 20](https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/) introduced Roles, ClusterRoles, and ServiceAccounts. Part 70 showed that a user who can patch Namespace labels can weaken Pod Security Admission. This lesson goes deeper: least privilege, aggregated ClusterRoles, escalation paths, and audit tools.

The [RBAC](https://kubernetes.io/docs/reference/access-authn-authz/rbac/), [RBAC good practices](https://kubernetes.io/docs/concepts/security/rbac-good-practices/), and [kubectl auth can-i](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_auth/kubectl_auth_can-i/) pages were opened on 1 January 2027. The `can-i` lab ran on kind `v1.37.0`.

Reading time is about 20 minutes.

## What you will build

1. A least-privilege Role and RoleBinding for one namespace.
2. An aggregated ClusterRole and why its `rules` field is overwritten.
3. The bind, escalate, and impersonate paths, plus other escalation rights.
4. Checks with `kubectl auth can-i` and a periodic review.

![A ServiceAccount is bound by a RoleBinding to a Role. ClusterRoleBinding can grant cluster-admin.](/diagrams/k8s-from-zero-71-rbac-deep-dive/rbac-graph.svg)

## Least privilege

RBAC matches a subject to rules. A rule names verbs, resources, and optional resource names. A Role is namespaced. A ClusterRole is cluster-scoped. A RoleBinding can grant a Role or a ClusterRole inside one namespace. A ClusterRoleBinding grants a ClusterRole everywhere.

The good-practices page asks for the smallest grant that works:

- Prefer RoleBindings over ClusterRoleBindings.
- Avoid wildcards, especially `*` on resources. Future CRDs inherit that wildcard.
- Keep `cluster-admin` for break-glass use.
- Do not add users to `system:masters`. That group bypasses RBAC and cannot be revoked by deleting bindings.

A namespaced reader Role:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: pod-reader
  namespace: shop
rules:
  - apiGroups: [""]
    resources: ["pods"]
    verbs: ["get", "list", "watch"]
```

Bind it to a ServiceAccount in `shop`. After you create a binding, `roleRef` is immutable. To point at a different role, delete the binding and create a new one.

The default `edit` ClusterRole can read Secrets and run Pods as any ServiceAccount in the namespace. The default `view` ClusterRole cannot read Secrets, because Secret contents include ServiceAccount credentials. Treat `edit` as a privileged namespace role.

![A cluster-admin grant can shrink to a namespaced Role that lists only the verbs the workload needs.](/diagrams/k8s-from-zero-71-rbac-deep-dive/least-privilege-before-after.svg)

## Aggregated ClusterRoles

A ClusterRole with an `aggregationRule` is filled by a controller. The rule selects other ClusterRoles by label. The control plane overwrites any `rules` you write on the aggregate object. Add permissions on the selected ClusterRoles, not on the aggregate.

The default `admin`, `edit`, and `view` ClusterRoles are aggregates. A custom CRD can ship a ClusterRole labeled to join `admin`, so namespace admins receive the new resource without a hand edit of `admin`.

## Escalation paths

RBAC blocks a user from creating a Role with rights the user does not already have, unless the user has `escalate` on roles or clusterroles. Creating a binding requires the user to already hold the granted rights, unless the user has `bind` on that role. `impersonate` lets a user act as another user, group, or ServiceAccount.

![bind, escalate, and impersonate bypass normal RBAC checks. Creating Pods can also mount Secrets.](/diagrams/k8s-from-zero-71-rbac-deep-dive/escalation-paths.svg)

Other rights the good-practices page lists as escalation risks:

- `list` or `watch` on Secrets, because list responses include Secret contents.
- Creating Pods or other workloads, which can mount Secrets and use any ServiceAccount in that namespace.
- Creating PersistentVolumes, which can use `hostPath`.
- `get` on `nodes/proxy`, which reaches kubelet exec and logs and bypasses API audit and admission.
- Approving CSRs for client certificates.
- Creating `serviceaccounts/token` TokenRequests.
- Controlling admission webhooks.
- Patching Namespace labels, which can weaken Pod Security Admission or NetworkPolicy selectors.

Grant those verbs only to tightly controlled admin identities. Namespaces are the usual trust boundary. Rights inside one namespace are a weak boundary if a user can create Pods there.

## Audit tools

`kubectl auth can-i` checks one action. Impersonation needs permission to impersonate:

```bash
kubectl auth can-i list pods --as=system:serviceaccount:shop:reader -n shop
kubectl auth can-i --list --namespace=shop
```

`--list` prints the allowed actions in that namespace. A `yes` from `can-i` is the proof. A Role YAML is only a claim.

Review bindings on a schedule. A deleted user name that is later recreated inherits leftover bindings. Remove unused ClusterRoleBindings. Turn off default ServiceAccount token automount when a Pod does not call the API.

API audit logs from part 69 show who used a grant. RBAC decides whether the call was allowed. Audit shows that the call happened.

## Optional RBAC lab

This lab needs a cluster and permission to create Roles. It ran on kind here.

1. Create namespace `shop` and ServiceAccount `reader`.
2. Create the `pod-reader` Role and a RoleBinding.
3. Run `kubectl auth can-i list pods --as=system:serviceaccount:shop:reader -n shop` and expect `yes`.
4. Run `kubectl auth can-i list secrets --as=system:serviceaccount:shop:reader -n shop` and expect `no`.
5. Delete the namespace when you finish.

## What to remember

- Prefer namespaced RoleBindings. Avoid wildcards and `system:masters`.
- Aggregated ClusterRoles take rules from labeled ClusterRoles. Do not hand-edit the aggregate `rules`.
- `bind`, `escalate`, and `impersonate` bypass normal checks. Listing Secrets and creating Pods are also escalation paths.
- Prove a grant with `kubectl auth can-i`. Review bindings on a schedule.
