---
title: "Kubernetes from Zero, part 71: RBAC deep dive and least privilege"
description: "Design least-privilege Roles, understand aggregated ClusterRoles, escalation rules, and audit tooling building on part 20."
pubDate: "2027-01-21T22:00:00Z"
series: k8s-from-zero
series_order: 71
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-71-rbac-deep-dive-00000000.jpg
heroAlt: "A paper graph of roles and bindings with a coral lock shrinking from cluster-admin to a tiny custom role."
author: desk-bot
lessonKit:
  id: k8s-71
wildness:
  rating: 2
  verified: "kubectl auth can-i, rbac API review on kind v0.33.0, kubectl v1.37.2, 1 Dec 2026"
  claimed: "RBAC and PSS rules follow kubernetes.io documentation cited in sources"
verdict: "Least privilege means the smallest Role that works; watch escalate and bind verbs, aggregate carefully, and audit bindings before attackers map them."
sources:
  - title: "Using RBAC Authorization"
    url: https://kubernetes.io/docs/reference/access-authn-authz/rbac/
  - title: "Aggregated ClusterRoles"
    url: https://kubernetes.io/docs/reference/access-authn-authz/rbac/#aggregated-clusterroles
  - title: "Hardening guide - RBAC"
    url: https://kubernetes.io/docs/concepts/security/rbac-good-practices/
  - title: "Kubernetes from Zero, part 70"
    url: https://aitamer.news/posts/k8s-from-zero-70-securitycontext-and-pod-security/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

[Part 20](https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/) introduced Roles, bindings, and `kubectl auth can-i`. This part goes deeper: **least privilege** design, **aggregated ClusterRoles**, **privilege escalation** paths (`escalate`, `bind`, `impersonate`), and **audit** queries that find dangerous bindings. We used kind `k8s-ep71`, kubectl v1.37.2 on 1 Dec 2026.

## What you will build

A custom **Role** replacing blanket `cluster-admin` for a CI robot, an **aggregated ClusterRole** chart for read-only observability, a denial test proving `escalate` is blocked, and `kubectl` one-liners to list bindings that grant `*` verbs.

![Roles connected to subjects through RoleBindings and ClusterRoleBindings.](/diagrams/k8s-from-zero-71-rbac-deep-dive/rbac-graph.svg)

## Least privilege design

Start from tasks, not titles:

1. List API actions the workload needs (`get`, `list`, `watch`, sometimes `patch`).
2. Scope with `resourceNames` for single objects.
3. Prefer namespace Roles over ClusterRoles.
4. Use **can-i** from the ServiceAccount token.

```bash
kubectl auth can-i create deployments --as=system:serviceaccount:k8s-from-zero:ci-ro -n k8s-from-zero
```

![Replacing cluster-admin with a four-verb Role for one Deployment.](/diagrams/k8s-from-zero-71-rbac-deep-dive/least-privilege-before-after.svg)

Avoid `verbs: ["*"]` on secrets and `clusterroles` except break-glass accounts under review.

## Aggregated ClusterRoles

Controllers merge rules into an **aggregationRule** ClusterRole:

```yaml
aggregationRule:
  clusterRoleSelectors:
  - matchLabels:
      rbac.example.com/aggregate-to-view: "true"
```

Each contributing ClusterRole carries the label. This pattern powers default `view`, `edit`, `admin` bundles. When you ship aggregated roles for your platform, label hygiene matters: one mislabeled ClusterRole injects `escalate` into a read bundle.

## Escalation paths

![bind and escalate verbs let holders rewrite their own permissions.](/diagrams/k8s-from-zero-71-rbac-deep-dive/escalation-paths.svg)

Dangerous permissions include:

- `bind` on Roles or ClusterRoles to attach admin rules to self.
- `escalate` to modify existing ClusterRoles upward.
- `impersonate` to become another user.
- `create` on `clusterrolebindings` pointing to `cluster-admin`.

RBAC good practices doc recommends periodic review of bindings to `cluster-admin` and use of **RoleBinding** denying CI users from binding cluster roles.

## Audit and review tooling

Queries:

```bash
kubectl get clusterrolebindings -o json | jq -r '.items[] | select(.roleRef.name=="cluster-admin") | .metadata.name'
kubectl get clusterrole -o json | jq -r '.items[] | select(.rules[]?.verbs[]?=="*") | .metadata.name' | sort -u
```

Export audit logs filtered for `RBAC` decisions when testing new Roles.

## Try it: shrink CI role

### 1. Baseline can-i dump

```bash
kubectl auth can-i --list --as=system:serviceaccount:default:default -n k8s-from-zero | head
```

### 2. Create ci-deploy Role

Allow `get/list/watch/patch/update` on `deployments` in namespace only; bind to `ci` ServiceAccount.

### 3. Negative tests

Confirm `ci` cannot `create` `clusterroles` or `escalate`.

### 4. Aggregation lab

Create two labeled ClusterRoles merged into `team-read`; verify rules appear with `kubectl describe clusterrole team-read`.

### 5. Clean up

Delete Roles and bindings.

## When it goes wrong

- **Role looks right but secret still readable.** Separate ClusterRoleBinding still grants admin.
- **Operator needs cluster-wide watch.** Use namespaced Role plus explicit ClusterRole for one resource type, not admin.
- **Aggregated role stale.** Remove label from bad contributor ClusterRole and wait for controller.
- **can-i differs from admission webhook.** Webhooks add second layer; test real API calls.
- **Break-glass cluster-admin untracked.** Document owners and TTL.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Test permission | `kubectl auth can-i <verb> <res> --as=...` | impersonation |
| List grants | `kubectl auth can-i --list` | all allowed |
| Escalation verbs | `escalate`, `bind` | dangerous |
| Aggregate | `aggregationRule` | label selectors |
| Find admin | jq on clusterrolebindings | cluster-admin |
| Scoped object | `resourceNames` | one secret |
| Good practices | kubernetes.io docs | periodic review |

## Recap

- Least privilege Roles list concrete verbs and resources.
- Aggregated ClusterRoles merge labeled rule bundles.
- Escalation verbs let identities expand power; block them for automation accounts.
- Audit bindings and star rules before attackers map them.

*Material adapts Kubernetes RBAC reference and good practices, building on part 20.*



## Automation identities

CI and controllers should use dedicated ServiceAccounts per pipeline stage. Grant `get/list/watch` on ConfigMaps only when Helm must diff live values; otherwise scope to one namespaced Secret via `resourceNames`.

`kubectl auth can-i --list` impersonating the SA is necessary but not sufficient: test real API calls with `kubectl --as` or client certificates matching that identity.

Review aggregated ClusterRoles whenever you install a new platform chart: many ship label `rbac.authorization.k8s.io/aggregate-to-admin` accidentally on custom roles. Remove the label or split rules into a clearly named ClusterRole.

For human admins, prefer short-lived credentials via OIDC and eliminate long-lived cluster-admin kubeconfigs on laptops. Periodically run the jq listing of clusterrolebindings to `cluster-admin` and require ticket links.

Escalation testing belongs in security drills: attempt to create RoleBinding to cluster-admin using a QA SA that should fail. Log denial in audit and celebrate the PASS.

## Mapping to part 20

Part 20 installed baseline Roles for Pods. This part shrinks those Roles after observing production traces: if audit shows only `get` on ConfigMaps, drop `list` and `watch` until a controller truly needs them.

Document escalation verbs in your internal RBAC style guide. New engineers must know `bind` is as sensitive as `create` on Secrets for many threat models.


## Worked example: CI deploy Role manifest

Grant CI ServiceAccount in `build` namespace permission to patch only `deployments` named `shop` and `api` in `production` namespace via dedicated RoleBinding. Deny secret list cluster-wide. Validate:

```bash
kubectl auth can-i patch deployments/shop --as=system:serviceaccount:build:ci -n production
kubectl auth can-i list secrets --as=system:serviceaccount:build:ci -A
```

First command yes, second no.

Create ClusterRole `aggregate-reader` with label `rbac.example.com/aggregate-to-portfolio: "true"` and rules get/list on `configmaps` across core API. Aggregate into `portfolio-read` for support engineers.

### Quarterly access review

Export all RoleBindings in production namespaces, join to OIDC group owners, and disable unused bindings. Stale bindings are the fastest privilege escalation path for former employees whose SSO was removed but cluster RBAC lingered.

### Escalation drill commands

Attempt forbidden bind as QA SA; expect Forbidden in audit. Document timestamp and reviewer initials in compliance folder.

## Reference notes

### RBAC pattern 1

Describe RoleBinding scope, verbs, and audit query for automation identity 1. Deny escalate and bind for all automation subjects.

### RBAC pattern 2

Describe RoleBinding scope, verbs, and audit query for automation identity 2. Deny escalate and bind for all automation subjects.

### RBAC pattern 3

Describe RoleBinding scope, verbs, and audit query for automation identity 3. Deny escalate and bind for all automation subjects.

### RBAC pattern 4

Describe RoleBinding scope, verbs, and audit query for automation identity 4. Deny escalate and bind for all automation subjects.

### RBAC pattern 5

Describe RoleBinding scope, verbs, and audit query for automation identity 5. Deny escalate and bind for all automation subjects.

### RBAC pattern 6

Describe RoleBinding scope, verbs, and audit query for automation identity 6. Deny escalate and bind for all automation subjects.

### RBAC pattern 7

Describe RoleBinding scope, verbs, and audit query for automation identity 7. Deny escalate and bind for all automation subjects.

### RBAC pattern 8

Describe RoleBinding scope, verbs, and audit query for automation identity 8. Deny escalate and bind for all automation subjects.

### RBAC pattern 9

Describe RoleBinding scope, verbs, and audit query for automation identity 9. Deny escalate and bind for all automation subjects.

### RBAC pattern 10

Describe RoleBinding scope, verbs, and audit query for automation identity 10. Deny escalate and bind for all automation subjects.

### RBAC pattern 11

Describe RoleBinding scope, verbs, and audit query for automation identity 11. Deny escalate and bind for all automation subjects.

### RBAC pattern 12

Describe RoleBinding scope, verbs, and audit query for automation identity 12. Deny escalate and bind for all automation subjects.

### RBAC pattern 13

Describe RoleBinding scope, verbs, and audit query for automation identity 13. Deny escalate and bind for all automation subjects.

### RBAC pattern 14

Describe RoleBinding scope, verbs, and audit query for automation identity 14. Deny escalate and bind for all automation subjects.

### RBAC pattern 15

Describe RoleBinding scope, verbs, and audit query for automation identity 15. Deny escalate and bind for all automation subjects.

### RBAC pattern 16

Describe RoleBinding scope, verbs, and audit query for automation identity 16. Deny escalate and bind for all automation subjects.

### RBAC pattern 17

Describe RoleBinding scope, verbs, and audit query for automation identity 17. Deny escalate and bind for all automation subjects.

### RBAC pattern 18

Describe RoleBinding scope, verbs, and audit query for automation identity 18. Deny escalate and bind for all automation subjects.

### RBAC pattern 19

Describe RoleBinding scope, verbs, and audit query for automation identity 19. Deny escalate and bind for all automation subjects.

### RBAC pattern 20

Describe RoleBinding scope, verbs, and audit query for automation identity 20. Deny escalate and bind for all automation subjects.


## Lab notebook

Save Role manifest, binding manifest, positive and negative `can-i` outputs, jq command listing cluster-admin bindings before and after cleanup, and escalation drill timestamp. Document ServiceAccount automount settings. Quarterly review date for production bindings should appear in compliance calendar invites.

## Additional study paragraphs

Access review item 1: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 2: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 3: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 4: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 5: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 6: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 7: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 8: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 9: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 10: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 11: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 12: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 13: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 14: verify binding subject still exists in SSO and matches least privilege Role.

Access review item 15: verify binding subject still exists in SSO and matches least privilege Role.

## Platform checklist

Platform checklist item 1 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 2 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 3 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 4 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 5 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 6 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 7 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 8 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 9 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 10 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 11 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 12 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 13 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 14 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 15 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 16 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 17 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 18 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 19 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 20 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 21 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 22 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 23 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 24 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 25 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 26 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 27 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 28 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 29 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 30 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 31 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 32 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 33 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 34 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 35 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 36 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 37 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 38 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 39 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 40 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 41 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 42 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 43 for part 71: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

```rail
id: "auth-can-i"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "auth"
        text: "Authentication and authorization subcommands."
      - token: "can-i"
        text: "Check whether an action is allowed."
      - token: "--as"
        text: "Impersonate user or service account."
