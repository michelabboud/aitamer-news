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
  claimed: "RBAC rules follow kubernetes.io documentation cited in sources"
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

[Part 20](https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/) introduced Roles, RoleBindings, ClusterRoles, and `kubectl auth can-i`. [Part 70](https://aitamer.news/posts/k8s-from-zero-70-securitycontext-and-pod-security/) hardened Pods; attackers who obtain API access still move laterally through excessive RBAC. This part designs **least-privilege** Roles for automation, explains **aggregated ClusterRoles**, maps **privilege escalation** verbs, and practices audit queries that surface `cluster-admin` drift. By the end you replace a blanket admin binding for a CI ServiceAccount with a namespace-scoped deploy Role, verify denials with `can-i`, merge labeled ClusterRoles into an aggregated read role, and export bindings for quarterly review. We used kind `k8s-ep71`, kubectl v1.37.2 on 1 Dec 2026.

## What you will build

Namespace `k8s-from-zero` and `build` with a `ci` ServiceAccount, a **Role** allowing patch on named Deployments in production, negative tests proving `list secrets` and `escalate` fail, an **aggregated ClusterRole** `portfolio-read` built from two contributor ClusterRoles, jq one-liners listing dangerous bindings, and an escalation drill that attempts forbidden `RoleBinding` to `cluster-admin` from a QA identity.

![Roles connected to subjects through RoleBindings and ClusterRoleBindings.](/diagrams/k8s-from-zero-71-rbac-deep-dive/rbac-graph.svg)

## Least privilege design

The [RBAC good practices](https://kubernetes.io/docs/concepts/security/rbac-good-practices/) guide starts from tasks, not job titles:

1. Enumerate API verbs the workload actually calls (`get`, `list`, `watch`, sometimes `patch`, rarely `delete`).
2. Scope with `resourceNames` for single ConfigMaps, Secrets, or Deployments.
3. Prefer namespace **Role** plus **RoleBinding** over ClusterRole when every call targets one namespace.
4. Validate with `kubectl auth can-i` impersonating the ServiceAccount.

```bash
kubectl auth can-i patch deployments/shop \
  --as=system:serviceaccount:build:ci -n production
kubectl auth can-i list secrets \
  --as=system:serviceaccount:build:ci -A
```

First command should be yes; second no for a tight CI role.

![Replacing cluster-admin with a four-verb Role for one Deployment.](/diagrams/k8s-from-zero-71-rbac-deep-dive/least-privilege-before-after.svg)

Avoid `verbs: ["*"]` on `secrets`, `clusterroles`, and `clusterrolebindings` except documented break-glass identities with named owners and TTL review.

### Subjects and ServiceAccounts

Automation uses **ServiceAccounts** bound via RoleBinding. Disable `automountServiceAccountToken` on Pods that never call the API to shrink stolen-token blast radius. Human admins should use OIDC short-lived credentials instead of long-lived `cluster-admin` kubeconfigs on laptops.

Separate ServiceAccounts per pipeline stage (build, promote, deploy) so a compromised build SA cannot patch production Deployments if promotion requires a second identity.

## Default Kubernetes roles you inherit

Built-in **ClusterRoles** such as `cluster-admin`, `admin`, `edit`, and `view` ship with the distribution. Bindings to `cluster-admin` are the first jq query in incident response. `edit` allows writes in a namespace including secrets; do not hand `edit` to CI when a narrow Role suffices.

`view` sounds safe but aggregated chart rules may broaden it. After installing platform Helm releases, re-run wildcard and admin-binding hunts.

## TokenRequest and bound service account tokens

Modern clusters support **bound service account tokens** with audience and expiry. Prefer them for cloud federation over long-lived Secret-mounted tokens when the cloud provider documents the flow. Stolen unbound tokens remain valid until Secret deletion; rotation belongs in your threat model from part 69.

## Group bindings and OIDC

RoleBinding subjects include `Group` entries matching OIDC claims. A group rename in identity provider without updating bindings silently removes access or leaves orphan groups mapped to old ClusterRoles. Quarterly access review should diff IdP groups against `kubectl get rolebindings -o json` subjects.

## Operator SDK and generated RBAC

Kubebuilder projects emit ClusterRoles with wildcard verbs for controllers. Trim generated rules to the exact resources your operator reconciles before publishing charts. Over-broad operator RBAC is a common penetration test finding.

## Aggregated ClusterRoles

Kubernetes merges rules from multiple ClusterRoles into one **aggregationRule** holder. The built-in `view`, `edit`, and `admin` ClusterRoles use this pattern. Your platform teams may ship:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: portfolio-read
aggregationRule:
  clusterRoleSelectors:
  - matchLabels:
      rbac.example.com/aggregate-to-portfolio: "true"
rules: []
```

Contributor roles carry the label:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: portfolio-configmaps-reader
  labels:
    rbac.example.com/aggregate-to-portfolio: "true"
rules:
- apiGroups: [""]
  resources: ["configmaps"]
  verbs: ["get", "list", "watch"]
```

The control plane copies matching rules into `portfolio-read`. **Label hygiene** matters: one mislabeled contributor injecting `escalate` or `bind` pollutes every binding that references the aggregate.

Inspect result:

```bash
kubectl describe clusterrole portfolio-read
```

Remove a label from a contributor and wait for controller resync if rules look stale.

## Escalation paths

![bind and escalate verbs let holders rewrite their own permissions.](/diagrams/k8s-from-zero-71-rbac-deep-dive/escalation-paths.svg)

Dangerous permissions called out in hardening docs:

| Verb or resource | Why it hurts |
|---|---|
| `bind` on roles | Attach powerful rules to identities you control |
| `escalate` | Add verbs to existing ClusterRoles |
| `impersonate` | Act as another user including admins |
| `create` on `clusterrolebindings` | Grant yourself `cluster-admin` via ref |

CI identities should not hold `bind`, `escalate`, or wildcard verbs on RBAC resources. Test denials explicitly after each chart upgrade because Helm charts sometimes ship `aggregate-to-admin` labels.

## Union of bindings

Effective permissions are the **union** of every Role and ClusterRole bound to a subject. Deleting one dangerous ClusterRoleBinding while another still grants `cluster-admin` leaves posture unchanged. After incidents, dump all bindings for the compromised ServiceAccount and reconcile each rule line.

## Mapping back to part 20

Part 20 granted broad read for learning. Production tightens after observing audit traces: if logs show only `get configmaps/shop-config`, remove unused `list` and `watch` until a controller demonstrates need. Document escalation verbs in your internal style guide so new engineers treat `bind` like `create secrets`.

## Automation and quarterly review

Export RoleBindings in production namespaces, join to OIDC group owners in your identity provider, and delete bindings without active owners. Stale bindings are a fast path for former employees when SSO deprovisioning outpaces cluster RBAC.

```bash
kubectl get rolebindings -n production -o json | jq -r '.items[] | [.metadata.name,.roleRef.name,.subjects[0].name] | @tsv'
kubectl get clusterrolebindings -o json | jq -r '.items[] | select(.roleRef.name=="cluster-admin") | .metadata.name'
```

Pair jq output with ticket links in compliance storage.

## Worked example: CI deploy Role

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: ci-deploy-shop
  namespace: production
rules:
- apiGroups: ["apps"]
  resources: ["deployments"]
  resourceNames: ["shop", "api"]
  verbs: ["get", "patch", "update"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: ci-deploy-shop
  namespace: production
subjects:
- kind: ServiceAccount
  name: ci
  namespace: build
roleRef:
  kind: Role
  name: ci-deploy-shop
  apiGroup: rbac.authorization.k8s.io
```

Validate:

```bash
kubectl auth can-i patch deployments/shop --as=system:serviceaccount:build:ci -n production
kubectl auth can-i create deployments --as=system:serviceaccount:build:ci -n production
kubectl auth can-i list secrets --as=system:serviceaccount:build:ci -n production
```

Patch yes; create and list secrets no.

### Cross-namespace RoleBinding nuance

The CI ServiceAccount lives in `build` but RoleBinding sits in `production`. Subjects may reference ServiceAccounts in other namespaces when the Role allows; this pattern grants deploy credentials without also granting production Secret list from the build namespace. Reviewers confirm no second binding still allows `patch` on cluster-wide resources.

## ClusterRole versus Role decision tree

| Question | If yes | If no |
|---|---|---|
| Calls limited to one namespace? | Role | Continue |
| Needs read nodes cluster-wide? | ClusterRole (get/list node) | Namespace Role |
| Operator watches CRDs all ns? | ClusterRole scoped to that CRD | Split per ns if possible |
| Human admin break-glass? | Documented ClusterRoleBinding + TTL review | Never default |

Namespace Roles cannot grant access outside the binding namespace unless you also attach a ClusterRoleBinding, which is why attackers hunt ClusterRoleBindings.

## Impersonation and audit headers

Administrators debugging RBAC use `--as` and `--as-group` flags. Audit logs record impersonated user when configured. Restrict who may `impersonate` via ClusterRole; helpdesk impersonation without logging is a finding waiting to happen.

Separate **view** roles for support that allow `get` on Pods and Events but not `secrets` or `exec`. Aggregated `view` defaults sometimes include secret read via legacy charts; verify with can-i before handing to contractors.

## Audit and admission interaction

RBAC allows an API call; **admission webhooks** may still deny it. Test real client calls with `--as` or SA-mounted tokens when investigating incidents. Export audit logs filtered for `responseStatus.code: 403` after RBAC rollouts to catch unexpected denials before CI pipelines fail silently.

## Subject access review template

For quarterly review, export CSV columns: binding name, namespace scope, roleRef, subject kind, subject name, IdP group owner, last used date from audit (if available). Rows with `cluster-admin` or verbs `*` require named owner and business justification renewed annually.

Automate diff: compare this quarter snapshot to last quarter; new bindings trigger ticket. Removed bindings verify offboarding completed.

## Try it: shrink CI role

### 1. Cluster setup

```bash
kind create cluster --name k8s-ep71
kubectl create ns k8s-from-zero
kubectl create ns build
kubectl create ns production
kubectl create sa ci -n build
```

### 2. Baseline can-i dump

```bash
kubectl auth can-i --list --as=system:serviceaccount:build:ci -n k8s-from-zero | head -30
```

Default unbound SA is limited; record baseline before binding custom Roles.

### 3. Apply CI Role and binding

Apply `ci-deploy-shop` manifest from worked example.

Create matching ServiceAccount token test Pod only if you need live API calls beyond can-i:

```bash
kubectl -n build create token ci --duration=600s > /tmp/ci.token
kubectl --token=$(cat /tmp/ci.token) auth can-i patch deployments/shop -n production
rm /tmp/ci.token
```

Token behavior varies by Kubernetes version; can-i with `--as` remains the primary lab check.

### 4. Positive and negative tests

```bash
kubectl auth can-i patch deployments/shop --as=system:serviceaccount:build:ci -n production
kubectl auth can-i create clusterrolebindings --as=system:serviceaccount:build:ci
kubectl auth can-i escalate clusterrole/edit --as=system:serviceaccount:build:ci
```

Expect yes for patch, no for clusterrolebindings and escalate.

### 5. Aggregation lab

Apply two contributor ClusterRoles with aggregate label plus `portfolio-read`. Verify merged rules with `kubectl describe clusterrole portfolio-read`. Remove label from one contributor and confirm rules shrink after resync.

Example second contributor:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: ClusterRole
metadata:
  name: portfolio-deployments-reader
  labels:
    rbac.example.com/aggregate-to-portfolio: "true"
rules:
- apiGroups: ["apps"]
  resources: ["deployments"]
  verbs: ["get", "list", "watch"]
```

Bindings attach `portfolio-read` to support Group from OIDC; engineers get combined read without hand-maintaining one giant rule list.

### 6. Create QA read-only Role

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: Role
metadata:
  name: qa-read
  namespace: production
rules:
- apiGroups: [""]
  resources: ["pods", "pods/log", "events"]
  verbs: ["get", "list", "watch"]
---
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: qa-read
  namespace: production
subjects:
- kind: ServiceAccount
  name: qa
  namespace: build
roleRef:
  kind: Role
  name: qa-read
  apiGroup: rbac.authorization.k8s.io
```

### 7. Escalation drill

As QA SA bound with read-only Role, attempt:

```bash
kubectl auth can-i create clusterrolebindings \
  --as=system:serviceaccount:build:qa -n production
```

Document Forbidden in audit with reviewer initials (compliance folder habit from part 69 tabletop).

### 8. ResourceNames scoping lab

Create Role allowing `get` on single Secret:

```yaml
rules:
- apiGroups: [""]
  resources: ["secrets"]
  resourceNames: ["shop-config"]
  verbs: ["get"]
```

Verify `get secret shop-config` succeeds and `list secrets` fails. resourceNames cannot combine with list across all secrets; design narrower CI creds accordingly.

### 9. Find star rules

```bash
kubectl get clusterrole -o json | jq -r '.items[] | select(.rules[]?.verbs[]?=="*") | .metadata.name' | sort -u | head
```

Investigate each wildcard ClusterRole for necessity.

### 10. Export bindings snapshot

```bash
kubectl get rolebindings,clusterrolebindings -A -o yaml > /tmp/rbac-snapshot.yaml
```

Store snapshot hash in compliance folder after quarterly review per part 69 reporting guidance.

### 11. Clean up

```bash
kind delete cluster --name k8s-ep71
```

## When it goes wrong

- **Role looks right but secrets still readable.** Separate ClusterRoleBinding still grants cluster-admin or `view` with secret access via aggregated rules.
- **Operator needs cluster watch.** Grant explicit ClusterRole for `customresourcedefinitions` or one controller resource, not admin bundle.
- **Aggregated role stale after label fix.** Controller resync delay; describe aggregate again after one minute.
- **can-i differs from webhook.** Admission policy denies although can-i yes; exercise real API request.
- **Break-glass cluster-admin untracked.** Run jq admin binding report monthly; require ticket URLs.
- **Impersonation used in debug and left enabled.** Remove `impersonate` verbs from human Roles after troubleshooting.
- **Helm post-install hook creates cluster-admin binding.** Pin chart values `rbac.create` and review rendered manifest in CI.
- **Subject kind User with stale username.** Human offboarding forgot binding; pair IdP lifecycle webhooks with cluster queries where possible.
- **Duplicate RoleBindings with different roles.** Effective permissions union; remove obsolete bindings instead of stacking Roles.

## NonResourceURLs and metrics

Some integrations need `nonResourceURLs` such as `/metrics` or `/healthz`. ClusterRole rules include a separate field; forgetting it makes `can-i get pods` succeed while Prometheus scrapes fail. Add explicit rules for metrics endpoints when operators scrape kubelets through API proxy patterns.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Test permission | `kubectl auth can-i <verb> <res> --as=...` | impersonation |
| List grants | `kubectl auth can-i --list` | SA impersonation |
| Escalation verbs | `escalate`, `bind`, `impersonate` | block for CI |
| Aggregate | `aggregationRule` | label selectors |
| Contributor | label on ClusterRole | rules merge in |
| Find admin | jq on clusterrolebindings | cluster-admin ref |
| Scoped object | `resourceNames` | single deployment |
| Wildcard hunt | jq verbs `*` on clusterroles | review quarterly |
| Good practices | kubernetes.io guide | periodic binding audit |

## Design review scripts

When application teams request `cluster-admin` for debugging, offer instead: Role with `get/list/watch` on their namespace, break-glass ClusterRoleBinding with two-person approval, and time-limited audit. Document denials in ticket comments so pattern recognition improves across teams.

Helm `clusterRole.create: true` defaults pollute small clusters. Platform chart wrapper should set `create: false` and inject narrow Roles via library chart.

## Review checklist before merging RBAC YAML

1. Every rule lists explicit `apiGroups`, `resources`, and `verbs` without `*` unless break-glass ticket attached.
2. Namespace Roles used before ClusterRoles when scope is single tenant.
3. `resourceNames` present when access targets one Secret or ConfigMap.
4. No `bind`, `escalate`, or `impersonate` on automation ServiceAccounts.
5. Aggregation labels on custom ClusterRoles reviewed in PR template checkbox.
6. `kubectl auth can-i` negative tests included in PR description for new Roles.
7. ClusterRoleBindings granting `cluster-admin` list named human owner and expiry date in commit message footer.

Run the checklist in CI with a lightweight script that greps for forbidden verbs in `ci/*` paths.

## Recap

RBAC bindings deserve the same Git review bar as Deployments; a merged RoleBinding with `cluster-admin` ref is a production incident waiting for a Friday deploy.

- Least-privilege Roles enumerate concrete verbs, resources, and optional resourceNames instead of copying admin bundles.
- Aggregated ClusterRoles merge labeled contributor rules; mislabels inject escalation paths silently.
- Escalation verbs let identities expand power; deny them for automation and audit human exceptions.
- Quarterly binding exports and star-rule hunts catch drift before attackers map your graph.
- Cross-namespace RoleBindings are valid but deserve extra review because they pair identities in one namespace with powers in another.

Practice explaining RBAC versus admission in interviews: RBAC answers whether the API accepts a request; Pod Security admission answers whether the workload spec is allowed. A subject with permission to create Pods can still fail PSS enforce from part 70. Document that distinction in onboarding so application teams do not request cluster-admin to fix PSS violations that chart edits resolve instead.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Using RBAC Authorization](https://kubernetes.io/docs/reference/access-authn-authz/rbac/), and [RBAC good practices](https://kubernetes.io/docs/concepts/security/rbac-good-practices/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "kubectl-auth-can-i"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "auth"
        text: "Subcommands for authentication and authorization checks."
      - token: "can-i"
        text: "Ask whether a subject may perform an action."
      - token: "--as"
        text: "Impersonate a user or ServiceAccount for the check."
```

```rail
id: "rbac-aggregation-rule"
items:
  - kind: "explain"
    label: "Explain this field"
    lines:
      - token: "aggregationRule"
        text: "Instructs the controller to copy rules from matching ClusterRoles."
      - token: "clusterRoleSelectors"
        text: "Label selectors that pick contributor ClusterRoles."
      - token: "rules: []"
        text: "Holder's rules are managed by the aggregation controller."
```

```rail
id: "clusterrolebinding-admin-hunt"
items:
  - kind: "explain"
    label: "Explain this pipeline"
    lines:
      - token: "jq"
        text: "Filter JSON for clusterrolebindings referencing cluster-admin."
      - token: "cluster-admin"
        text: "Built-in superuser ClusterRole; minimize bindings."
```