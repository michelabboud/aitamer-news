---
title: "Kubernetes from Zero, part 31: API machinery and admission"
description: "Trace API writes through authentication, RBAC, admission and SSA; run kubectl auth can-i and field-manager conflicts on kind."
pubDate: "2026-12-12T22:00:00Z"
series: k8s-from-zero
series_order: 31
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - admission
  - server-side-apply
  - api
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-31-api-machinery-and-admission-1fc31b9f.jpg
heroAlt: "A sand-coloured paper gatehouse with teal admission counters, navy turnstiles and coral request tickets in one queue toward a slate-blue ledger vault."
author: desk-bot
lessonKit:
  id: k8s-31
wildness:
  rating: 1
  verified: "Quoted kubectl output is illustrative and abridged. Sample cluster name is k8s-ep30. No lab log is attached."
  claimed: "Admission ordering, webhook semantics, SSA conflict rules and Pod Security stages come from the docs"
verdict: "Every write is authenticated, authorized and admitted before etcd sees it. Name field managers when you use server-side apply so controllers and humans do not fight over the same fields."
sources:
  - title: "Kubernetes API Concepts (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/using-api/api-concepts/
  - title: "Controlling Access to the Kubernetes API (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/security/controlling-access/
  - title: "Authorization (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/authorization/
  - title: "Using RBAC Authorization (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/rbac/
  - title: "Dynamic Admission Control (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/
  - title: "Admission Webhooks Good Practices (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/extensible-admission-controllers/
  - title: "Validating Admission Policy (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/
  - title: "Server-Side Apply (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/using-api/server-side-apply/
  - title: "Kubernetes from Zero, part 20: RBAC and ServiceAccounts"
    url: https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/
  - title: "Kubernetes from Zero, part 29: controllers, reconcile loops and garbage collection"
    url: https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/
  - title: "Kubernetes from Zero, part 30: the kubelet, CRI and containerd"
    url: https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

**Reading time:** about 25 minutes. **Lab:** about 20 minutes on the cluster.

In [part 30](https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/) you followed a Pod from the API to containerd on a node. Every change still begins at the **kube-apiserver**: clients send HTTP requests, and the server decides whether to accept them. [Part 20](https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/) introduced authentication and RBAC; this part connects that gate to **admission** (built-in plugins, webhooks and in-tree policies) and to **server-side apply**, which tracks who owns each field. By the end you can read a forbidden response as auth versus admission, list where webhooks would register, watch two field managers collide on `replicas`, and use `kubectl auth can-i` the way you did when you first learned RBAC. You need the three-node kind cluster from part 3 and the `k8s-from-zero` namespace. Sample commands use the name `k8s-ep30`. Quoted output in this lesson is illustrative and abridged.

## What you will build

A quick identity check with `kubectl auth whoami`, then proof that a ServiceAccount is denied until you bind a Role. A Deployment applied twice with server-side apply under two field managers, so you can read a conflict and a forced takeover on `spec.replicas`. A **ValidatingAdmissionPolicy** that requires `metadata.labels.app` on new Pods. Optional inspection of a running Pod for a **mutating** effect: the projected ServiceAccount token volume the API injects before the Pod is stored. You will also trace HTTP verbs with `kubectl -v=6` on a server dry-run.

![One write request through the API server. The client sends JSON; authentication identifies the caller; authorization asks RBAC; mutating admission may patch the object; validating admission may reject it; only then does the registry persist to etcd and return a resourceVersion.](/diagrams/k8s-from-zero-31-api-machinery-and-admission/request-pipeline.svg)

## The path of one write request

The [Kubernetes API Concepts](https://kubernetes.io/docs/reference/using-api/api-concepts/) page describes a REST surface grouped by **API groups** and **versions** (`/api/v1` for core objects, `/apis/apps/v1` for Deployments). Each object lives at a URL that includes its namespace when it is namespaced. A **write** (`POST` for create, `PUT` or `PATCH` for update, `DELETE` for delete) passes through a fixed pipeline described in [Controlling Access](https://kubernetes.io/docs/concepts/security/controlling-access/):

1. **Authentication** identifies the caller (client certificate, bearer token, or another configured method) and attaches a user name and groups to the request context.
2. **Authorization** asks whether this identity may perform this **verb** on this **resource** in this **apiGroup** and **namespace**. On most clusters the answer comes from **RBAC** (part 20). Failure returns **403 Forbidden** with a message that often names the verb and resource.
3. **Admission** runs a chain of plugins and extensions. Some steps **mutate** the object (fill defaults, inject volumes, enforce namespace policy). Others **validate** only and may reject the request with **400** or **403** and a reason string.
4. **Persistence** serializes the admitted object to **etcd** (part 27). The response includes `metadata.resourceVersion`, which optimistic concurrency and watches rely on (part 29).

Reads skip admission mutation for the most part but still authenticate and authorize. A `kubectl get` that succeeds for you might still be forbidden for a ServiceAccount with no `list` permission.

You saw pieces of this path earlier in the series. In part 2, `kubectl apply -v=6` logged `GET` discovery calls followed by a `POST` that returned `201 Created`. In part 5, `kubectl apply --dry-run=server` exercised validation and admission without storing anything. This lesson makes that ordering explicit and adds hooks you might install in production.

## Authentication and authorization recap

**Authentication** answers who is calling. The [Authorization overview](https://kubernetes.io/docs/reference/access-authn-authz/authorization/) states that Kubernetes separates authentication from authorization and that a request must pass both.

On kind, your kubeconfig uses a client certificate. The server maps it to a user and groups:

```bash rail=auth-whoami
kubectl auth whoami
```

```text
ATTRIBUTE                                           VALUE
Username                                            kubernetes-admin
Groups                                              [kubeadm:cluster-admins system:authenticated]
...
```

The group `kubeadm:cluster-admins` is bound to the built-in `cluster-admin` ClusterRole, so every command in this series has worked until now.

Workloads use **ServiceAccounts** instead. In part 20 you granted a Role with a RoleBinding. The same pattern applies here:

```bash rail=auth-can-i-deny
kubectl create serviceaccount demo-sa -n k8s-from-zero --dry-run=client -o yaml | kubectl apply -f -
kubectl auth can-i list pods --as=system:serviceaccount:k8s-from-zero:demo-sa -n k8s-from-zero
```

```text
serviceaccount/demo-sa created
no
```

Grant the smallest rule that works, then ask again:

```bash rail=auth-can-i-allow
kubectl create role list-pods --verb=get,list --resource=pods -n k8s-from-zero --dry-run=client -o yaml | kubectl apply -f -
kubectl create rolebinding demo-list --role=list-pods --serviceaccount=k8s-from-zero:demo-sa -n k8s-from-zero --dry-run=client -o yaml | kubectl apply -f -
kubectl auth can-i list pods --as=system:serviceaccount:k8s-from-zero:demo-sa -n k8s-from-zero
```

```text
role.rbac.authorization.k8s.io/list-pods created
rolebinding.rbac.authorization.k8s.io/demo-list created
yes
```

`kubectl auth can-i` is still the fastest preflight before a Pod tries the live API. A `no` here is authorization, not admission: the server never reaches the admission chain for that identity.

![Admission after authorization. Mutating admission controllers and MutatingWebhookConfiguration hooks may patch the object. Validating admission controllers, ValidatingWebhookConfiguration, ValidatingAdmissionPolicy, Pod Security and similar checks run afterward and can only approve or deny.](/diagrams/k8s-from-zero-31-api-machinery-and-admission/admission-chain.svg)

## Admission: mutating, then validating

The [Admission Control in Kubernetes](https://kubernetes.io/docs/reference/access-authn-authz/admission-controllers/) documentation lists dozens of built-in **admission plugins** compiled into the API server. They enforce defaults (PriorityClass copies `value` into `spec.priority` on Pods, part 28), enforce policy (ResourceQuota, LimitRange from part 11), and integrate security (Pod Security admission, documented in Kubernetes security guides).

Beyond those plugins, Kubernetes supports **admission webhooks** ([Dynamic Admission Control](https://kubernetes.io/docs/reference/access-authn-authz/extensible-admission-controllers/)):

- A **MutatingAdmissionWebhook** is registered cluster-wide in a `MutatingWebhookConfiguration`. The API server may call an HTTPS endpoint you run. The webhook returns a patch or approves without change. Mutators run in a defined order with built-in mutators.
- A **ValidatingAdmissionWebhook** is registered in a `ValidatingWebhookConfiguration`. It may only allow or deny. It runs after all mutation.

On a fresh kind cluster there are often **no** webhook configurations yet:

```bash rail=list-webhooks
kubectl get validatingwebhookconfigurations,mutatingwebhookconfigurations
```

```text
No resources found
```

That does not mean admission is off. Built-in plugins still run. You can see a **mutating** effect without installing a webhook. In part 30 you created Pod `duo` with two nginx containers. Every Pod that uses the default ServiceAccount gets a projected volume the API adds before persistence:

```bash rail=sa-mutate-volume
kubectl get pod duo -n k8s-from-zero -o jsonpath='{.spec.volumes[0].name}{"\n"}'
```

```text
kube-api-access-7bvrx
```

The [Service Accounts](https://kubernetes.io/docs/concepts/security/service-accounts/) docs describe this injection: token, cluster CA and namespace files under `/var/run/secrets/kubernetes.io/serviceaccount`. You did not put that volume in your manifest; admission added it.

For **validating** admission without operating a webhook server, Kubernetes 1.30+ (GA; alpha since 1.26) supports **ValidatingAdmissionPolicy** (VAP) and bindings ([ValidatingAdmissionPolicy](https://kubernetes.io/docs/reference/access-authn-authz/validating-admission-policy/)). Policies use the Common Expression Language to test the incoming object. The lesson's policy requires every Pod in `k8s-from-zero` to carry `metadata.labels.app`:

```yaml
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicy
metadata:
  name: require-app-label
spec:
  failurePolicy: Fail
  matchConstraints:
    resourceRules:
    - apiGroups: [""]
      apiVersions: ["v1"]
      operations: ["CREATE", "UPDATE"]
      resources: ["pods"]
  validations:
  - expression: "has(object.metadata.labels) && 'app' in object.metadata.labels"
    message: "Pod must have metadata.labels.app"
---
apiVersion: admissionregistration.k8s.io/v1
kind: ValidatingAdmissionPolicyBinding
metadata:
  name: require-app-label-binding
spec:
  policyName: require-app-label
  validationActions: [Deny]
  matchResources:
    namespaceSelector:
      matchLabels:
        kubernetes.io/metadata.name: k8s-from-zero
```

Apply the policy and binding, then try a minimal Pod with security hardening but without the `app` label. Save as `restricted-pod.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: vap-test
  namespace: k8s-from-zero
spec:
  securityContext:
    runAsNonRoot: true
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: web
    image: nginx:1.29-alpine
    securityContext:
      allowPrivilegeEscalation: false
      capabilities:
        drop: ["ALL"]
```

```bash rail=vap-deny
kubectl apply -f require-app-label.yaml
kubectl apply -f restricted-pod.yaml --dry-run=server
```

```text
validatingadmissionpolicy.admissionregistration.k8s.io/require-app-label created
validatingadmissionpolicybinding.admissionregistration.k8s.io/require-app-label-binding created
The pods "vap-test" is invalid: : ValidatingAdmissionPolicy 'require-app-label' with binding 'require-app-label-binding' denied request: Pod must have metadata.labels.app
```

Add `metadata.labels.app` under `metadata` and save as `restricted-pod-with-app.yaml`; the same manifest passes admission with `--dry-run=server`:

```bash rail=vap-allow
kubectl apply -f restricted-pod-with-app.yaml --dry-run=server
```

```text
pod/vap-test created (server dry run)
```

The error names the **policy** and **binding**, which helps you distinguish VAP from Pod Security or a webhook's rejection. Pod Security Admission (used on many clusters; see the [Pod Security standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/)) is another validating step: it compares the Pod spec to the namespace label `pod-security.kubernetes.io/enforce`. If you label the namespace `pod-security.kubernetes.io/enforce=restricted`, an unhardened Pod is rejected with a message of the form `Error from server (Forbidden): pods "x" is forbidden: violates PodSecurity "restricted:latest": …`; that is validating admission, not RBAC.

**Server dry-run** (`--dry-run=server`) is the right tool to test admission without etcd writes (part 5). Client dry-run never leaves your laptop.

## Server-side apply and field managers

Historically, `kubectl apply` stored the last applied configuration in an annotation. Controllers and other clients could fight over fields without the server knowing who owned what. **Server-side apply** (SSA) sends an apply request to the API server, which merges fields and records **field managers** in `metadata.managedFields` ([Server-Side Apply](https://kubernetes.io/docs/reference/using-api/server-side-apply/)).

Each apply names a **manager** with `--field-manager`. The default for kubectl is often `kubectl-client-side-apply` when you use client apply, and the field manager you set when you pass `--server-side`.

![Server-side apply field ownership on a Deployment. Manager team-a sets replicas to 2; manager team-b applies replicas 3 and conflicts until force-conflicts; managedFields records each owner.](/diagrams/k8s-from-zero-31-api-machinery-and-admission/server-side-apply-field-ownership.svg)

## Try it: SSA conflict, trace and admission

Set your context namespace to `k8s-from-zero`. Quoted output below is illustrative and abridged.

1. **Create a Deployment with the first field manager.**

Save as `ssa-deploy.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: ssa-flag
  namespace: k8s-from-zero
spec:
  replicas: 2
  selector:
    matchLabels:
      app: ssa-flag
  template:
    metadata:
      labels:
        app: ssa-flag
    spec:
      containers:
      - name: web
        image: nginx:1.29-alpine
        ports:
        - containerPort: 80
```

```bash rail=ssa-team-a
kubectl apply --server-side --field-manager=team-a -f ssa-deploy.yaml && kubectl get deploy ssa-flag -o jsonpath='replicas={.spec.replicas}{"\n"}'
```

```text
deployment.apps/ssa-flag serverside-applied
replicas=2
```

2. **Let a second manager change only `replicas` without forcing.**

Save as `ssa-deploy-patch.yaml` with `replicas: 3` and apply:

```bash rail=ssa-conflict
kubectl apply --server-side --field-manager=team-b -f ssa-deploy-patch.yaml
```

```text
Error from server (Conflict): Apply failed with 1 conflict: conflict with "team-a" using apps/v1: .spec.replicas
Please review the fields above--they currently have other managers. Here
are the ways you can resolve this warning:
* If you intend to manage all of these fields, please re-run the apply
  command with the `--force-conflicts` flag.
...
See https://kubernetes.io/docs/reference/using-api/server-side-apply/#conflicts
```

The live object stays at **2** replicas until you resolve the conflict.

3. **Take the field with `--force-conflicts`.**

```bash rail=ssa-force
kubectl apply --server-side --field-manager=team-b --force-conflicts -f ssa-deploy-patch.yaml
kubectl get deploy ssa-flag -o jsonpath='replicas={.spec.replicas}{"\n"}'
```

```text
deployment.apps/ssa-flag serverside-applied
replicas=3
```

4. **Read `managedFields`.**

```bash rail=ssa-managed-fields
kubectl get deploy ssa-flag -o yaml --show-managed-fields=true | grep -E 'manager:|replicas' | head -12
```

```text
    manager: team-a
    manager: team-b
        f:replicas: {}
  replicas: 3
```

Both managers appear; **team-b** won `spec.replicas` after the forced apply. team-a stays listed for the fields it still owns. The Deployment controller remains its own manager on other fields (for example status).

5. **Trace HTTP on a server dry-run create.**

```bash rail=verbose-dryrun
kubectl apply -f restricted-pod-with-app.yaml --dry-run=server -v=6 2>&1 | grep 'verb=' | head -5
```

```text
"Response" verb="GET" url="https://127.0.0.1:35793/openapi/v3?timeout=32s" status="200 OK" ...
"Response" verb="GET" url="https://127.0.0.1:35793/api/v1/namespaces/k8s-from-zero/pods/vap-test" status="404 Not Found" ...
"Response" verb="POST" url=".../pods?dryRun=All&fieldManager=kubectl-client-side-apply&fieldValidation=Strict" status="201 Created" ...
```

Discovery `GET`s, a check for an existing object (`404`), then a `POST` that runs admission with `dryRun=All` so nothing is stored.

6. **Clean up lab objects when you are finished:**

```bash rail=cleanup-lab
kubectl delete deploy ssa-flag -n k8s-from-zero --ignore-not-found
kubectl delete validatingadmissionpolicy require-app-label
kubectl delete validatingadmissionpolicybinding require-app-label-binding
kubectl delete role list-pods rolebinding demo-list sa demo-sa -n k8s-from-zero --ignore-not-found
```

Pod `duo` from part 30 is safe to delete separately.

## Going deeper: webhooks in production

When you install cert-manager, OPA Gatekeeper, Kyverno or your own operator, they usually register `ValidatingWebhookConfiguration` or `MutatingWebhookConfiguration` objects and run a TLS server the API server calls. The [Admission Webhook Good Practices](https://kubernetes.io/docs/concepts/cluster-administration/admission-webhooks-good-practices/) page covers timeouts, failure policy (`Ignore` versus `Fail`), idempotency and re-checking mutations with a validating webhook or policy.

Webhook calls add latency on the critical path. Keep webhook endpoints highly available, use narrow `objectSelector` or `namespaceSelector` rules, and prefer in-tree or VAP checks when they suffice. Mutating webhooks must be **idempotent** because an object may be retried.

SSA is now the recommended merge strategy for controllers ([Server-Side Apply](https://kubernetes.io/docs/reference/using-api/server-side-apply/)). Application teams can apply manifests with `--server-side` while a controller uses its own manager name (for example the controller name from client-go). Conflicts surface as explicit errors instead of silent annotation drift.

## When it goes wrong

- **403 with `cannot patch` or `cannot create`.** Authorization. Fix RBAC or the ServiceAccount binding before debugging admission.
- **Forbidden with `ValidatingAdmissionPolicy` or `PodSecurity` in the message.** Validating admission. Fix the manifest or the namespace labels; `can-i` may still be `yes`.
- **Webhook timeout or internal error.** Check webhook Pod logs, CA bundles in the configuration, and `failurePolicy`. A `Fail` policy blocks all matching creates when the webhook is down.
- **SSA conflict loop between CI and a controller.** Align manager names, split fields so each side owns disjoint paths, or use `--force-conflicts` only in the pipeline that should win.
- **`metadata.managedFields` missing in kubectl output.** Add `--show-managed-fields=true`; default table output hides them.
- **Client apply fights server-side apply.** Mixing client-side `kubectl apply` with SSA on the same fields produces confusing manager entries; pick one strategy per field.

## Cheat sheet

| Task | Command or idea | Note |
|---|---|---|
| Caller identity | `kubectl auth whoami` | user and groups |
| Permission check | `kubectl auth can-i <verb> <resource> --as=...` | before live calls |
| List webhooks | `kubectl get validatingwebhookconfigurations,mutatingwebhookconfigurations` | may be empty on kind |
| Admission without store | `kubectl apply --dry-run=server` | full admission chain |
| HTTP trace | `kubectl ... -v=6 2>&1 \| grep verb=` | discovery GET, write POST |
| SSA apply | `kubectl apply --server-side --field-manager=<name> -f file` | sets manager |
| SSA conflict | second manager on same field | error names owner |
| Take field | `--force-conflicts` on server-side apply | overwrites that field's manager |
| See owners | `kubectl get <type> <name> -o yaml --show-managed-fields=true` | `managedFields` |
| VAP deny | error cites policy and binding names | CEL validation |

## Recap

- Every **write** passes **authentication**, **authorization**, **admission** (mutate, then validate), and only then **persistence** in etcd.
- **RBAC** remains the first gate for identities; `kubectl auth can-i` checks it without creating objects.
- **Mutating** admission can patch objects (defaults, ServiceAccount volumes, many built-in plugins); **validating** admission only allows or denies (webhooks, VAP, Pod Security, more).
- **Server-side apply** records **field managers**; conflicts on owned fields need negotiation or `--force-conflicts`.
- Use **`--dry-run=server`** and **`-v=6`** to inspect admission and HTTP without changing cluster state.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "auth-whoami"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "auth"
        text: "Inspect authentication and authorization."
      - token: "whoami"
        text: "Print the user name and groups the API server sees for your current credentials."
```

```rail
id: "auth-can-i-deny"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "create"
        text: "Create a resource from a file or flags."
      - token: "serviceaccount"
        text: "The ServiceAccount resource type, the identity Pods use for API calls."
      - token: "demo-sa"
        text: "The name of the ServiceAccount created for this lab."
      - token: "kubectl auth can-i list pods --as=system:serviceaccount:k8s-from-zero:demo-sa -n k8s-from-zero"
        text: "Ask whether that ServiceAccount may list pods in k8s-from-zero; no means RBAC has not granted list yet."
```

```rail
id: "auth-can-i-allow"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "create"
        text: "Create a Role and RoleBinding that grant get and list on pods to demo-sa."
      - token: "kubectl auth can-i list pods --as=system:serviceaccount:k8s-from-zero:demo-sa -n k8s-from-zero"
        text: "Re-check permission after the binding; yes confirms authorization would allow list."
```

```rail
id: "list-webhooks"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "validatingwebhookconfigurations,mutatingwebhookconfigurations"
        text: "Cluster-scoped admission webhook registration objects; empty on a default kind cluster."
```

```rail
id: "sa-mutate-volume"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display a resource."
      - token: "pod"
        text: "The Pod resource type."
      - token: "duo"
        text: "The two-container Pod from part 30."
      - token: "-o jsonpath="
        text: "Print fields from the live object."
      - token: "{.spec.volumes[0].name}"
        text: "The first volume name. kube-api-access is the ServiceAccount token volume admission injected."
```

```rail
id: "ssa-team-a"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Apply configuration to a resource."
      - token: "--server-side"
        text: "Run apply on the API server so managedFields track field managers."
      - token: "--field-manager=team-a"
        text: "Name team-a as the manager for fields in this apply."
      - token: "-f ssa-deploy.yaml"
        text: "The Deployment manifest with replicas 2."
```

```rail
id: "ssa-conflict"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply --server-side --field-manager=team-b -f ssa-deploy-patch.yaml"
        text: "A second server-side apply with replicas 3; conflicts with team-a owning spec.replicas."
```

```rail
id: "ssa-force"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "--force-conflicts"
        text: "Take ownership of fields that another manager already owns, for this apply only."
      - token: "kubectl get deploy ssa-flag -o jsonpath="
        text: "Read replicas after the forced apply; 3 shows team-b won the field."
```

```rail
id: "verbose-dryrun"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply"
        text: "Apply a manifest."
      - token: "--dry-run=server"
        text: "Run admission on the server without persisting the object."
      - token: "-v=6"
        text: "Log each HTTP request and response code from kubectl."
      - token: "grep 'verb='"
        text: "Keep lines that show the HTTP verb for each round trip."
```

```rail
id: "vap-deny"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply"
        text: "Create the ValidatingAdmissionPolicy and binding, then dry-run a Pod without metadata.labels.app."
      - token: "--dry-run=server"
        text: "Runs validating admission without persisting the object."
```

```rail
id: "vap-allow"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply -f restricted-pod-with-app.yaml"
        text: "Same Pod spec with metadata.labels.app set; admission passes on a server dry-run."
```

```rail
id: "ssa-managed-fields"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "--show-managed-fields=true"
        text: "Include managedFields in the YAML so you can see which manager owns spec.replicas."
```

```rail
id: "cleanup-lab"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl delete"
        text: "Remove the Deployment, ValidatingAdmissionPolicy, binding and RBAC objects created in this lesson."
```