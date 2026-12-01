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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-71-rbac-deep-dive-8c1763b6.jpg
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

## How the API authorizer evaluates RBAC

When a request reaches the API server, authentication establishes **who** is calling. Authorization asks whether that identity may perform **verb** on **resource** in **namespace** (or cluster scope). RBAC is one authorizer; Node and webhook authorizers can also deny.

Rules are triples: `apiGroups`, `resources`, `verbs`, optional `resourceNames`. A **Role** lives in one namespace. A **ClusterRole** is cluster-scoped but can be referenced from a RoleBinding in a namespace to grant that namespace’s permissions only. A **ClusterRoleBinding** grants cluster-wide permissions; that is where `cluster-admin` bindings hide.

`kubectl auth can-i` asks the API server the same question without performing the mutation. It is the fastest regression test after you tighten a Role. Impersonation flags (`--as`, `--as-group`) simulate another subject; audit logs should record when humans use impersonation in production.

Effective permissions are the **union** of all bindings. Removing one overly broad ClusterRoleBinding while leaving another that grants `secrets` `list` changes nothing. After incidents, dump **all** bindings for the compromised ServiceAccount before declaring cleanup done.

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

## Aggregation controller behavior

The RBAC **aggregation controller** watches ClusterRoles with an `aggregationRule`. When a contributor ClusterRole carries a matching label, its rules are copied into the holder’s effective rule set. The holder’s own `rules` field should stay empty for fully aggregated roles like `view` and `edit`.

**Label hygiene** is a supply-chain problem: a Helm chart that adds `rbac.example.com/aggregate-to-portfolio: "true"` to a chart with `verbs: ["*"]` pollutes every binding that references `portfolio-read`. Code review for aggregation labels belongs in the same checklist as escalation verbs.

After you remove a label, wait for resync and run `kubectl describe clusterrole portfolio-read` again. Stale rules in client caches rarely last more than a minute; if they persist, look for a second contributor you missed.

## Escalation paths

![bind and escalate verbs let holders rewrite their own permissions.](/diagrams/k8s-from-zero-71-rbac-deep-dive/escalation-paths.svg)

Dangerous permissions called out in hardening docs:

| Verb or resource | Why it hurts |
|---|---|
| `bind` on roles | Attach broad rules to identities you control |
| `escalate` | Add verbs to existing ClusterRoles |
| `impersonate` | Act as another user including admins |
| `create` on `clusterrolebindings` | Grant yourself `cluster-admin` via ref |

CI identities should not hold `bind`, `escalate`, or wildcard verbs on RBAC resources. Test denials explicitly after each chart upgrade because Helm charts sometimes ship `aggregate-to-admin` labels.

## Union of bindings

Effective permissions are the **union** of every Role and ClusterRole bound to a subject. Deleting one dangerous ClusterRoleBinding while another still grants `cluster-admin` leaves posture unchanged. After incidents, dump all bindings for the compromised ServiceAccount and reconcile each rule line.

## Mapping back to part 20

## Worked negative matrix for CI SA

After binding `ci-deploy-shop`, run the matrix and file in compliance storage:

| Verb + resource | production namespace | cluster scope |
|---|---|---|
| patch deployments/shop | yes | n/a |
| patch deployments/other | no | n/a |
| create deployments | no | n/a |
| get secrets | no | n/a |
| list secrets | no | n/a |
| create rolebindings | no | n/a |
| create clusterrolebindings | no | no |
| escalate clusterrole/edit | no | no |

Any unexpected **yes** triggers incident response before merge.

## Helm and operator RBAC traps

- `clusterRole.create: true` defaults in charts bundle admin-like powers.
- Post-install hooks may bind `cluster-admin` to a release ServiceAccount.
- OLM and Operator Lifecycle Manager bundles cluster roles operators may not need.
- Kubebuilder scaffolds wide rules; trim before shipping.

Render manifests in CI (`helm template` | review) and diff ClusterRoleBinding subjects against allowlist.

## Part 20 to part 71 learning arc

Part 20 introduced verbs and bindings for learning with broad read access. Production tightening removes verbs you never observed in audit. If audit shows only `get configmap/shop-config`, drop `list` and `watch` on ConfigMaps until a controller proves need. Document the audit observation window (30 days) in the ticket.

Part 20 granted broad read for learning. Production tightens after observing audit traces: if logs show only `get configmaps/shop-config`, remove unused `list` and `watch` until a controller demonstrates need. Document escalation verbs in your internal style guide so new engineers treat `bind` like `create secrets`.

## Automation and quarterly review

Export RoleBindings in production namespaces, join to OIDC group owners in your identity provider, and delete bindings without active owners. Stale bindings are a fast path for former employees when SSO deprovisioning outpaces cluster RBAC.

```bash rail=rbac-export-review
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

## rule syntax edges that surprise teams

**Subresources:** `pods/log`, `pods/exec`, `pods/portforward`, and `pods/attach` are separate from `pods`. A Role granting `get` on `pods` does not grant `get` on `pods/log` unless listed.

**resourceNames:** When set, `list` across all objects of that resource usually does not work as newcomers expect; design `get` on named Secrets instead of `list secrets`.

**apiGroups:** Core resources use `""`. `apps` holds Deployments; `rbac.authorization.k8s.io` holds Roles; mistyping group strings yields silent no permission.

**nonResourceURLs:** Metrics and health endpoints use separate ClusterRole stanzas. Prometheus scrapes fail with confusing 403 until `/metrics` is allowed.

**aggregateRules:** Never hand-edit merged rules on holder ClusterRoles; change contributors or labels.

## bind versus escalate versus impersonate in prose

**bind** lets a subject create RoleBindings that attach broad Roles to identities they control.

**escalate** lets a subject add verbs to an existing ClusterRole they can edit.

**impersonate** lets support act as another user; audit must record impersonated username.

Deny all three for CI ServiceAccounts by policy; grep rendered charts in CI.

## ClusterRoleBinding hygiene

List cluster-admin bindings monthly with jq. Every row needs a human owner or break-glass workflow id.

## Testing RBAC changes before merge

Apply to staging, run can-i matrix, optional real SA token call, export bindings snapshot hash diff, link threat-model row.

## Multi-namespace production RoleBinding pattern

CI ServiceAccount in `build` binds to Role in `production` without granting Secret list in `build`. Verify no ClusterRoleBinding grants `edit` cluster-wide to the same SA.

## OIDC group rename runbook

Maintain report mapping IdP groups to ClusterRoleBindings; diff after IdP change window.

## Read-only operator pattern

Build aggregated ClusterRole with contributors that exclude secrets; never copy default `view` blindly.

## cert-manager and external-dns RBAC

Trim add-on ClusterRoles to watched CRDs only.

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

Cluster `k8s-ep71`. Every `can-i` uses impersonation of `system:serviceaccount:build:ci` unless noted.

1. **Create cluster and namespaces.**

```bash rail=ep71-kind-setup
kind create cluster --name k8s-ep71
kubectl create ns k8s-from-zero
kubectl create ns build
kubectl create ns production
kubectl create sa ci -n build
kubectl create sa qa -n build
kubectl get sa -n build
```

```text
namespace/k8s-from-zero created
namespace/build created
namespace/production created
serviceaccount/ci created
serviceaccount/qa created
NAME   SECRETS   AGE
ci     0         0s
qa     0         0s
```

2. **Baseline permissions before bindings.**

```bash rail=can-i-baseline
kubectl auth can-i --list --as=system:serviceaccount:build:ci -n production 2>&1 | head -15
```

```text
Resources  Non-Resource URLs  Resource Names  Verbs
selfsubjectaccessreviews.authorization.k8s.io  []  []  [create]
selfsubjectrulesreviews.authorization.k8s.io   []  []  [create]
...
```

Unbound ServiceAccounts are nearly powerless; record this snippet so newcomers see the default.

3. **Apply CI Role and RoleBinding** (`ci-deploy-shop` from worked example).

```bash rail=apply-ci-role
kubectl apply -f ci-deploy-shop.yaml
kubectl auth can-i patch deployments/shop --as=system:serviceaccount:build:ci -n production
kubectl auth can-i patch deployments/not-shop --as=system:serviceaccount:build:ci -n production
kubectl auth can-i list secrets --as=system:serviceaccount:build:ci -n production
```

```text
role.rbac.authorization.k8s.io/ci-deploy-shop created
rolebinding.rbac.authorization.k8s.io/ci-deploy-shop created
yes
no
no
```

`resourceNames` scopes patch to `shop` and `api` only.

4. **Escalation negative tests.**

```bash rail=escalation-tests
kubectl auth can-i create clusterrolebindings --as=system:serviceaccount:build:ci
kubectl auth can-i escalate clusterrole/edit --as=system:serviceaccount:build:ci
kubectl auth can-i impersonate user:admin --as=system:serviceaccount:build:ci
```

```text
no
no
no
```

5. **Apply QA read Role** and confirm `pods/exec` is not granted unless you added it.

```bash rail=qa-read
kubectl apply -f qa-read.yaml
kubectl auth can-i get pods --as=system:serviceaccount:build:qa -n production
kubectl auth can-i create pods/exec --as=system:serviceaccount:build:qa -n production
```

```text
role.rbac.authorization.k8s.io/qa-read created
rolebinding.rbac.authorization.k8s.io/qa-read created
yes
no
```

6. **Aggregation lab:** apply `portfolio-read` holder and two contributor ClusterRoles with aggregate label; describe merged rules.

```bash rail=aggregation-lab
kubectl apply -f portfolio-aggregation.yaml
kubectl describe clusterrole portfolio-read | sed -n '1,25p'
```

```text
clusterrole.rbac.authorization.k8s.io/portfolio-read created
clusterrole.rbac.authorization.k8s.io/portfolio-configmaps-reader created
clusterrole.rbac.authorization.k8s.io/portfolio-deployments-reader created
Name:         portfolio-read
...
PolicyRule:
  Resources   Non-Resource URLs  Resource Names  Verbs
  ---------   -----------------  --------------  -----
  configmaps  []                 []              [get list watch]
  deployments.apps []            []              [get list watch]
```

7. **resourceNames Secret lab** (optional manifest from lesson body).

```bash rail=secret-scoped
kubectl auth can-i get secret/shop-config --as=system:serviceaccount:build:ci -n production
kubectl auth can-i list secrets --as=system:serviceaccount:build:ci -n production
```

```text
no
no
```

Until you bind a Role with that rule, CI still cannot read secrets (desired).

8. **Wildcard hunt.**

```bash rail=wildcard-hunt
kubectl get clusterrole -o json | jq -r '.items[] | select(.rules[]?.verbs[]?=="*") | .metadata.name' | sort -u | head -10
```

```text
admin
cluster-admin
edit
...
```

Review custom roles separately from built-ins.

9. **Export bindings snapshot** for quarterly review folder.

```bash rail=rbac-snapshot
kubectl get rolebindings,clusterrolebindings -A -o yaml | sha256sum
kubectl get clusterrolebindings -o json | jq -r '.items[] | select(.roleRef.name=="cluster-admin") | .metadata.name'
```

```text
a3f2....  -
cluster-admin-kind
```

10. **Bound token smoke test** (optional, version-dependent).

```bash rail=token-smoke
kubectl -n build create token ci --duration=600s | wc -c
```

```text
891
```

11. **Clean up.**

```bash rail=ep71-cleanup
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

## Deep dive: why union of bindings bites after layoffs

HR offboarding that disables SSO does not remove Kubernetes RoleBindings. A former engineer’s User subject may still exist in cluster state until quarterly review. Automate binding export diff against IdP user list where APIs allow; where they do not, manual jq review beats incident discovery.

Union math example: binding A grants `get pods` in namespace `app`; binding B grants `list secrets` cluster-wide via mis-scoped ClusterRoleBinding. Removing A does not help confidentiality on secrets. Export **all** bindings for a subject, not only the binding you edited last.

## Deep dive: CSR and TokenRequest hardening

**TokenRequest** API mints bound tokens with audience and expiry for cloud federation. Prefer it over long-lived Secret-based tokens when documented for your cloud. Stolen unbound tokens remain valid until Secret deletion.

**CSR approval** Roles should be limited to platform security identities. Tenant access to approve CSRs is a common pen-test finding; add a threat-model row when enabling custom issuers.

## Deep dive: documenting can-i in tickets

Paste negative tests verbatim:

```text
$ kubectl auth can-i list secrets --as=system:serviceaccount:build:ci -n production
no
```

Reviewers trust pasted output more than prose claims. Include kubectl minor in ticket for reproducibility.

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

## Extended Try it commentary

Step 3’s `resourceNames` constraint is how you grant CI permission to roll one Deployment without read access to every Secret in the namespace. Step 6’s aggregation shows how platform teams ship composable read roles without one 400-line ClusterRole that rots.

When step 8 lists built-in wildcard ClusterRoles, focus review on **custom** roles from your charts. Built-in `admin` and `edit` are expected; `acme-operator-manager` with `verbs: ["*"]` on all resources is not.

Step 9’s snapshot hash becomes evidence in part 69 quarterly reporting. Store `/tmp/rbac-snapshot.yaml` in compliant storage, not a laptop Downloads folder.

## Simulating attacker paths after RBAC hardening

After tightening CI Roles, walk part 69 tabletop scenarios again:

- Stolen CI token: confirm patch to unrelated Deployment still Forbidden.
- Stolen CI token: confirm Secret list Forbidden in production and build namespaces.
- QA SA: confirm cannot create clusterrolebindings.

Record `can-i` outputs in tabletop minutes as proof, not screenshots of cluster-admin denials only.

## Namespace default ServiceAccount bindings

Many clusters bind `default` ServiceAccount in a namespace to `edit` via Helm mistake. Hunt:

```bash
kubectl get rolebindings -A -o json | jq -r '.items[] | select(.subjects[]?.name=="default") | [.metadata.namespace,.metadata.name,.roleRef.name] | @tsv'
```

Remove unintended default bindings; workloads should use named ServiceAccounts per part 70 automount guidance.

## Emergency access without cluster-admin permanence

Patterns that work: break-glass NamespaceRole with time-bounded Group binding, incident ticket id in annotation, automatic delete after TTL. Permanent shared `cluster-admin` kubeconfig on a wiki is a finding, not a culture.

## Documentation expected from application teams

When requesting a new Role, application teams supply: API calls observed in audit (if any), intended resources and verbs, namespaces, and negative tests. Platform supplies the YAML and merge approval. Neither side copies `edit` from a tutorial.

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

## Role review in pull requests

Treat RBAC YAML like application code. Required in PR description for new Roles:

- Negative `kubectl auth can-i` output for forbidden verbs.
- Explanation when `ClusterRole` is required instead of `Role`.
- Link to threat-model row (part 69) this binding closes.
- Confirmation that no second binding grants superset permissions.

CI grep for `verbs: ["*"]` or `verb: '*'` under `deploy/` paths should fail builds unless a break-glass ticket id is in the commit footer.

## break-glass cluster-admin with TTL

Some organizations grant `cluster-admin` through a **time-limited** ClusterRoleBinding created by a workflow with two-person approval. The binding carries an annotation with expiry; a controller or cronjob deletes it. Monthly jq report lists static `cluster-admin` bindings without expiry as severity high.

Never use break-glass to bypass PSS violations; fix charts or temporarily move namespace to warn while repairing.

## Cloud IAM and Kubernetes RBAC together

EKS pod identity, GKE workload identity, and similar features map ServiceAccounts to cloud IAM roles. A narrow Kubernetes Role plus overly broad cloud IAM policy still exfiltrates data to object storage. Review both sides in the same ticket. Part 69 cloud layer C belongs on the review checklist.

## CSR and certificate subjects

`certificates.k8s.io` CSR approvals are RBAC-gated. Operators sometimes grant `approve` on CSRs too widely, letting a tenant mint client certs for the API. Restrict CSR approver Roles to platform security; audit `certificatesigningrequests` creates after incidents.

## List, watch, and informer cost

Controllers need `list` and `watch` on resources they reconcile. Human `view` Roles often include watch. CI jobs rarely need cluster-wide `list secrets`; prefer `get` on named Secrets via `resourceNames` when a single credential is required.

Removing unused `list` and `watch` verbs from human Roles reduces audit noise and lateral discovery if a token leaks.

## Subject kinds in bindings

RoleBinding and ClusterRoleBinding subjects may be:

- **User** (static x509 or OIDC username string)
- **Group** (OIDC group claim)
- **ServiceAccount** (namespaced)

Groups scale access for humans; avoid binding Groups to `cluster-admin`. ServiceAccounts power automation; one SA per pipeline stage limits blast radius. Users in bindings are fragile during HR offboarding unless IdP lifecycle automation deletes bindings.

Audit quarterly for User subjects that do not exist in IdP anymore.

## namespace-scoped list versus cluster list

`kubectl auth can-i list pods -n app` may be yes while `kubectl auth can-i list pods -A` is no. CI Roles should almost never receive cluster-scoped `list` on sensitive resources. Operators watching all namespaces need explicit ClusterRole rules for only the resources their controller reconciles.

## escalation verbs in vendor charts

Penetration tests frequently file findings on Helm charts that grant `escalate` or wildcard RBAC to operator ServiceAccounts. Response playbook:

1. Identify chart version and rendered ClusterRole.
2. Upstream fix or local patch with trimmed rules.
3. Negative can-i tests in CI for operator SA.
4. Document remaining risk until upgrade ships.

## Federation and multi-cluster RBAC

When part 68 multicluster imports Services, RBAC on **MCS** or Gateway API export objects matters. A user who can create `ServiceExport` without review may expose internal Services. Add threat-model rows for control-plane CRDs introduced by platform addons, not only core resources.

## Audit queries to save as snippets

Store these in the platform runbook (adjust namespaces):

- Unauthorized secret listing: filter audit for `resources:"secrets"` verb `list` response 200 spike.
- New cluster-admin binding: audit `clusterrolebindings` create with `cluster-admin` ref.
- Failed escalation attempt: response 403 on `clusterroles` with subresource `escalate`.

Pair snippets with part 69 detection coverage checklist so each query maps to an attack-map arrow.

## Interview answer: RBAC vs admission vs webhook

**RBAC:** Is this identity allowed to call this API?  
**Pod Security admission:** Is this Pod spec allowed under namespace profile?  
**Custom validating webhook:** Organization policy (image signature, label rules).

A ticket that requests cluster-admin to “fix PSS” is a training moment: chart fix or namespace warn period, not admin creds.

## Default bootstrap bindings on kind

Fresh kind clusters ship a `cluster-admin` ClusterRoleBinding for the kind-generated kubeconfig user. That is expected on laptops. Do not copy that pattern to production CI. Our lab keeps admin on the human kubeconfig only; `build:ci` stays scoped through Role and RoleBinding manifests you apply in Try it step 3.

Cross-namespace RoleBindings are valid Kubernetes objects: the binding object lives in the namespace where rules apply, while subjects may reference ServiceAccounts from other namespaces. Reviewers should ask why the subject could not live in the same namespace as the workload, and whether a ClusterRoleBinding would over-expand scope. The CI pattern in this lesson keeps the ServiceAccount in `build` and the Role in `production` so a compromise in the build namespace does not automatically grant Secret list in `build` unless a second binding does.

When you export RBAC for compliance, redact unrelated namespaces but keep subject and roleRef names intact. Hash the YAML file and store the hash in the quarterly review ticket so auditors can verify the artifact was not swapped between upload and interview.

## Writable API resources and subresource gotchas

`scale`, `status`, and `/approval` subresources appear in operator Roles. A Role that grants `update` on `deployments` does not automatically grant `update` on `deployments/scale`. Controllers sometimes need both; humans rarely need scale on production Deployments unless your design explicitly delegates that verb to CI. Keep scale and status patches in separate Role reviews so promotion automation cannot change replica counts on unrelated workloads.

`pods/eviction` matters for disruption budgets and graceful drain tooling. Break-glass eviction Roles should be time-bounded like cluster-admin break-glass. `leases` and `coordination.k8s.io` resources appear in controller Roles; trim them when copying kubebuilder scaffolds for human identities.

## Cert exam RBAC scenarios

CKS-style questions ask which Role allows `kubectl logs` but not `kubectl exec`. Answer: grant `get` on `pods` and `pods/log` without `pods/exec`. Another question asks whether `resourceNames` works with `watch`; consult current docs during the exam, but in production prefer explicit verbs you observed in audit.

## Time-boxed lab variant (45 minutes)

Run steps 1–5 and 8–11 from Try it. Skip aggregation if you are fasting on ClusterRole concepts; return to step 6 when prepping for platform interviews. Keep the `can-i` negative output in your notes app; it is the template for every future CI Role review.

## After this lesson

Export bindings, update part 69 threat model east-west rows with RBAC closures, and schedule part 70 namespace enforce after chart fixes validated by dry-run. Security work is a sequence, not a checklist of unrelated tools.

## Verifying webhook denials still matter

Remember admission webhooks and ValidatingAdmissionPolicy may deny requests `can-i` says are allowed. In incidents, reproduce with `kubectl --as=... create -f` rather than trusting can-i alone when behavior diverges.

## Recap

RBAC bindings deserve the same Git review bar as Deployments; a merged RoleBinding with `cluster-admin` ref is a production incident waiting for a Friday deploy.

- Least-privilege Roles enumerate concrete verbs, resources, and optional resourceNames instead of copying admin bundles.
- Aggregated ClusterRoles merge labeled contributor rules; mislabels inject escalation paths silently.
- Escalation verbs let identities expand power; deny them for automation and audit human exceptions.
- Quarterly binding exports and star-rule hunts catch drift before attackers map your graph.
- Cross-namespace RoleBindings are valid but deserve extra review because they pair identities in one namespace with powers in another.

Practice explaining RBAC versus admission in interviews: RBAC answers whether the API accepts a request; Pod Security admission answers whether the workload spec is allowed. A subject with permission to create Pods can still fail PSS enforce from part 70. Document that distinction in onboarding so application teams do not request cluster-admin to fix PSS violations that chart edits resolve instead.

When integrating with GitOps, remember Argo CD and Flux use their own ServiceAccounts. Those identities need Roles as narrow as application CI. A cluster-admin Argo CD install is convenient on day one and expensive on day ninety; trim manifests in the same PR that enables GitOps.


## Appendix: portfolio aggregation manifests

Save `portfolio-aggregation.yaml` containing the holder ClusterRole with empty rules, two contributor ClusterRoles labeled `rbac.example.com/aggregate-to-portfolio: "true"`, and a ClusterRoleBinding to a test Group. After apply, `kubectl describe clusterrole portfolio-read` is the instructor view of aggregation. Remove one label from a contributor, wait one minute, describe again, and confirm rules shrank. That one-minute exercise prevents production incidents where a mislabeled chart grants secret list to every engineer with read portfolio access.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Using RBAC Authorization](https://kubernetes.io/docs/reference/access-authn-authz/rbac/), and [RBAC good practices](https://kubernetes.io/docs/concepts/security/rbac-good-practices/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "ep71-kind-setup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Local Kubernetes in Docker."
      - token: "create"
        text: "Start cluster k8s-ep71."
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "create"
        text: "Create k8s-from-zero, build, and production namespaces."
      - token: "sa"
        text: "ServiceAccount resources for CI and QA identities."
      - token: "ci"
        text: "Automation account receiving least-privilege Role later."
      - token: "qa"
        text: "Read-only automation identity for contrast tests."
      - token: "get"
        text: "Confirm ServiceAccounts exist before RoleBindings."
```

```rail
id: "can-i-baseline"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "auth"
        text: "Authorization diagnostics."
      - token: "can-i"
        text: "List effective permissions for an impersonated subject."
      - token: "--list"
        text: "Print all allowed verb and resource pairs."
      - token: "--as"
        text: "Impersonate the build:ci ServiceAccount."
      - token: "system:serviceaccount:build:ci"
        text: "Fully qualified ServiceAccount name for impersonation."
      - token: "-n"
        text: "Namespace scope for namespace-scoped rules."
      - token: "production"
        text: "Namespace targeted by deploy Role in the lab."
```

```rail
id: "apply-ci-role"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Create Role and RoleBinding from ci-deploy-shop.yaml."
      - token: "auth"
        text: "Re-run can-i after binding changes."
      - token: "can-i"
        text: "Verify patch allowed on named Deployment only."
      - token: "patch"
        text: "Verb CI needs for rolling deploys."
      - token: "deployments/shop"
        text: "resourceNames scope limits blast radius."
      - token: "deployments/not-shop"
        text: "Negative test: patch denied on unrelated Deployment."
      - token: "list"
        text: "Verb that must stay denied for secrets."
      - token: "secrets"
        text: "Sensitive resource excluded from CI Role."
```

```rail
id: "escalation-tests"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "auth"
        text: "Authorization probe."
      - token: "can-i"
        text: "Ask whether CI may use escalation verbs."
      - token: "create"
        text: "Verb for new clusterrolebindings."
      - token: "clusterrolebindings"
        text: "Binding that could grant cluster-admin if allowed."
      - token: "escalate"
        text: "Subresource that expands an existing ClusterRole."
      - token: "impersonate"
        text: "Verb that lets CI act as another user."
      - token: "user:admin"
        text: "Illustrative impersonation target that must stay denied."
```

```rail
id: "qa-read"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Create qa-read Role and RoleBinding."
      - token: "auth"
        text: "Validate read versus exec separation."
      - token: "can-i"
        text: "Probe QA ServiceAccount permissions."
      - token: "get"
        text: "Allow listing or reading pods for monitoring."
      - token: "pods/exec"
        text: "Subresource QA should not receive for PII namespaces."
```

```rail
id: "aggregation-lab"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Install portfolio aggregation manifests."
      - token: "describe"
        text: "Show effective rules after aggregation controller merges contributors."
      - token: "clusterrole"
        text: "Cluster-scoped Role resource."
      - token: "portfolio-read"
        text: "Holder ClusterRole with aggregationRule in the lab."
      - token: "sed"
        text: "Trim describe output for workshop notes."
```

```rail
id: "secret-scoped"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "auth"
        text: "Authorization probe."
      - token: "can-i"
        text: "Compare named Secret get versus list secrets."
      - token: "get"
        text: "Verb for one object when resourceNames is set."
      - token: "secret/shop-config"
        text: "Single Secret CI may read when Role uses resourceNames."
      - token: "list"
        text: "Verb that discovers all Secrets in a namespace."
      - token: "secrets"
        text: "Resource CI Roles should rarely list cluster-wide."
```

```rail
id: "wildcard-hunt"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "get"
        text: "Fetch all ClusterRoles as JSON."
      - token: "clusterrole"
        text: "Cluster-scoped role definitions."
      - token: "jq"
        text: "Filter rules where any verb equals star."
      - token: "verbs"
        text: "RBAC rule verb list to inspect."
      - token: "*"
        text: "Wildcard verb granting all API actions on matched resources."
      - token: "sort"
        text: "Alphabetical ClusterRole names for review queues."
      - token: "head"
        text: "Preview worst offenders without dumping entire fleet."
```

```rail
id: "rbac-snapshot"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "get"
        text: "Export binding objects for quarterly review."
      - token: "rolebindings,clusterrolebindings"
        text: "Both binding types in one request."
      - token: "-A"
        text: "All namespaces for RoleBindings."
      - token: "-o"
        text: "Serialize full objects."
      - token: "yaml"
        text: "Git-friendly format for hash and diff."
      - token: "sha256sum"
        text: "Fingerprint export for compliance tickets."
      - token: "jq"
        text: "Filter cluster-admin ClusterRoleBindings in the same snapshot."
```

```rail
id: "rbac-export-review"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "get"
        text: "Fetch RoleBindings or ClusterRoleBindings."
      - token: "rolebindings"
        text: "Namespace bindings to pair with IdP owners."
      - token: "clusterrolebindings"
        text: "Cluster-wide bindings for admin hunting."
      - token: "jq"
        text: "Format subjects and roleRef as TSV."
      - token: "cluster-admin"
        text: "Built-in superuser ClusterRole; each binding needs owner review."
      - token: "select"
        text: "Keep rows where roleRef names cluster-admin."
```

```rail
id: "token-smoke"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "create"
        text: "Mint a bound ServiceAccount token."
      - token: "token"
        text: "TokenRequest subresource for short-lived credentials."
      - token: "ci"
        text: "CI ServiceAccount from the build namespace."
      - token: "--duration=600s"
        text: "Ten-minute token for smoke tests only."
      - token: "wc"
        text: "Confirm non-empty token length without printing the secret."
      - token: "-c"
        text: "Character count column."
```

```rail
id: "ep71-cleanup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Local cluster tooling."
      - token: "delete"
        text: "Remove lab cluster after binding exports."
      - token: "cluster"
        text: "Cluster subcommand."
      - token: "--name"
        text: "Cluster name flag."
      - token: "k8s-ep71"
        text: "Lab cluster from Try it step 1."
```