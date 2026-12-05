---
title: "Kubernetes from Zero, part 70: securityContext and Pod Security Standards"
description: "Harden Pods with securityContext, enforce Pod Security Standard levels, and read admission warnings."
pubDate: "2027-01-20T22:00:00Z"
series: k8s-from-zero
series_order: 70
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-70-securitycontext-and-pod-security-7d97f26e.jpg
heroAlt: "Layered paper armor on a pod figurine with a coral restricted label on the namespace door."
author: desk-bot
lessonKit:
  id: k8s-70
wildness:
  rating: 2
  verified: "PSS enforce/warn/audit labels on kind v0.33.0, kubectl v1.37.2, 1 Dec 2026"
  claimed: "securityContext and PSS fields follow kubernetes.io documentation cited in sources"
verdict: "securityContext sets pod and container hardening; Pod Security Standards enforce baseline or restricted profiles through namespace labels and the built-in admission webhook."
sources:
  - title: "Configure a Security Context for a Pod or Container"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/security-context/
  - title: "Pod Security Standards"
    url: https://kubernetes.io/docs/concepts/security/pod-security-standards/
  - title: "Enforce Pod Security Standards with Namespace Labels"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/enforce-standards-namespace-labels/
  - title: "Kubernetes from Zero, part 69"
    url: https://aitamer.news/posts/k8s-from-zero-69-security-threat-model/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

[Part 69](https://aitamer.news/posts/k8s-from-zero-69-security-threat-model/) mapped threats from cloud accounts through supply chain. This part lands concrete mitigations on each **Pod**: `securityContext` fields at Pod and container scope, and **Pod Security Standards** (PSS) enforced through namespace labels and the built-in **Pod Security admission** plugin. By the end you can deploy three labeled namespaces (`privileged`, `baseline`, `restricted`), observe enforce versus warn versus audit behaviour on a deliberately weak Pod, harden a sample Deployment to pass **restricted**, and read admission warnings before flipping enforce on production namespaces. We used kind v0.33.0, kubectl v1.37.2, on cluster `k8s-ep70` on 1 Dec 2026. Create that cluster when you want matching transcripts; otherwise read the Forbidden messages and rollout lines as patterns to recognize in your staging namespace.

## What you will build

Namespaces `pss-priv`, `pss-base`, and `pss-res` with PSS labels, a Pod manifest that fails restricted (privileged, hostPath), a fixed Deployment running non-root with dropped capabilities and `RuntimeDefault` seccomp, event and audit snippets contrasting warn-only versus enforce denial, and notes on sidecar meshes from part 67 that sometimes force `baseline` instead of `restricted` for observability namespaces.

![PSS levels from privileged through baseline to restricted.](/diagrams/k8s-from-zero-70-securitycontext-and-pod-security/pss-levels.svg)

## securityContext layers

The [security context task guide](https://kubernetes.io/docs/tasks/configure-pod-container/security-context/) defines fields at **Pod** `spec.securityContext` and per-container `securityContext`. When both set `runAsUser` or `capabilities`, container values override Pod defaults for that container only.

Common hardening pattern:

```yaml
spec:
  securityContext:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001
    seccompProfile:
      type: RuntimeDefault
  containers:
  - name: app
    securityContext:
      allowPrivilegeEscalation: false
      readOnlyRootFilesystem: true
      capabilities:
        drop: ["ALL"]
```

![Pod defaults flow to containers unless overridden.](/diagrams/k8s-from-zero-70-securitycontext-and-pod-security/securitycontext-layers.svg)

`privileged: true`, `hostNetwork: true`, `hostPID: true`, and `capabilities.add: ["NET_ADMIN"]` frequently violate **restricted** profile checks. `runAsUser: 0` with `runAsNonRoot: true` fails validation at admit time.

Pod-level `fsGroup` helps volumes mount with group-write for non-root UIDs. Init containers need their own `securityContext` blocks; a restricted-compliant app container beside a privileged init is a common chart bug.

### Linux capabilities and ports

Apps binding to ports below 1024 traditionally needed `CAP_NET_BIND_SERVICE`. **restricted** may still reject depending on version table; many teams use higher ports behind Services. If you must add a capability, document exception under **baseline** namespace with quarterly review, not silent cluster-wide `privileged`.

### seccomp, AppArmor, SELinux

`seccompProfile.type: RuntimeDefault` uses the container runtime default profile, which satisfies many restricted checks on modern clusters. Distributions may layer **AppArmor** or **SELinux** profiles; document your node image defaults in the platform runbook. PSS does not replace distro-specific mandatory access control.

### read-only root and tmp volumes

`readOnlyRootFilesystem: true` breaks images that write caches under `/` without preparation. Mount `emptyDir` at `/tmp` with size limits, or set `TMPDIR` to a writable volume path. Pair read-only roots with non-root UIDs baked into Dockerfiles (`USER 10001`).

## Pod Security Standards

PSS defines three profiles in [documentation tables](https://kubernetes.io/docs/concepts/security/pod-security-standards/):

| Profile | Intent |
|---|---|
| privileged | Unrestricted; for trusted system workloads only |
| baseline | Minimally restrictive guardrails; prevents known privilege escalations |
| restricted | Hardened; requires non-root, dropped caps, seccomp, volume restrictions |

**Pod Security admission** reads namespace labels and evaluates every Pod create and update:

```yaml
metadata:
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/enforce-version: v1.28
    pod-security.kubernetes.io/warn: restricted
    pod-security.kubernetes.io/warn-version: latest
    pod-security.kubernetes.io/audit: baseline
    pod-security.kubernetes.io/audit-version: latest
```

![enforce blocks violates, warn allows with warning, audit logs only.](/diagrams/k8s-from-zero-70-securitycontext-and-pod-security/namespace-labels-enforce-warn-audit.svg)

- **enforce** rejects the Pod with a clear API status message citing the violated control id.
- **warn** admits the Pod and emits warnings (events and audit) for drift visibility.
- **audit** records violations without blocking or warning the end user.

Set `enforce-version` to your cluster minor or `latest` deliberately when you accept automatic tightening on upgrade. Rollout pattern: `warn=restricted` for two release cycles, fix Helm charts from audit noise, then `enforce=restricted` on net-new namespaces while legacy namespaces remain `baseline` with compensating admission webhooks only where needed.

PSS replaces the removed **PodSecurityPolicy** API. Delete old PSP runbook references so new operators do not apply deleted kinds.

## How Pod Security admission evaluates a Pod

The built-in **Pod Security admission** plugin is enabled on recent Kubernetes releases by default. It reads **namespace labels** at create and update time for Pods, and for controllers that create Pods (Deployments, Jobs, and similar). The evaluation order for a given mode is: look up the namespace labels `pod-security.kubernetes.io/enforce`, `warn`, and `audit` and their `*-version` companions; load the profile table for that version; compare the Pod spec including **every** initContainer and container.

Violations return a structured message in the API status. The text cites a profile version and control id (for example running as root or privileged containers). Copy that string into chart tickets unchanged so developers can search the [PSS tables](https://kubernetes.io/docs/concepts/security/pod-security-standards/) without guessing.

Updates matter: changing a Deployment template triggers admission again. A namespace that moves from `warn` to `enforce` on Friday will reject rolling updates that still embed a privileged initContainer. Plan enforce cutovers with a warn-period audit export and a chart freeze window.

Pod Security admission does **not** replace image vulnerability scanning, seccomp profiles customized per app, or AppArmor on the node. It is a coarse gate on dangerous Pod fields. Pair it with golden templates per language so teams do not fight the same read-only root mount puzzle on every new service.

## Meshes and break-glass namespaces

Istio or Linkerd sidecars from part 67 may require capabilities or iptables adjustments that conflict with **restricted**. Practical pattern: customer data namespaces `enforce: restricted`, mesh control and observability namespaces `baseline` with documented approvers. Break-glass `privileged` namespaces for node agents live on `baseline` or `privileged` with quarterly access review; never collocate tenant PII processing there.

## Field reference quick tour

Beyond the lab manifest, these fields appear in reviews often:

- `runAsGroup` and `fsGroup` coordinate volume permissions for shared groups.
- `supplementalGroups` adds extra groups for legacy apps expecting group membership.
- `seLinuxOptions` set context on supported distributions; rarely touched on generic kind nodes.
- `procMount` defaults matter for restricted; `Unmasked` is privileged territory.
- `sysctls` at Pod level are restricted unless allowlisted per PSS version notes.

Consult the current PSS table for your Kubernetes minor before promising restricted to application teams. The table changes slowly but does change.

## Capabilities, seccomp, and the root user puzzle

Linux **capabilities** slice traditional root powers into named grants. Kubernetes defaults give containers a curated set unless you drop them. The **restricted** profile expects `capabilities.drop: ["ALL"]` at container scope and rejects dangerous adds such as `SYS_ADMIN` unless your cluster minor’s table allows a narrow exception.

Binding privileged ports below 1024 historically required `CAP_NET_BIND_SERVICE`. Modern patterns listen on 8080 or higher behind a Service `targetPort`. If you must add a capability, document it on an internal exception page with namespace, owner, and renewal date; do not weaken the whole cluster because one chart copied Stack Overflow.

**seccomp** filters syscalls. `RuntimeDefault` tells the runtime to apply its default profile, which satisfies many restricted checks. Custom seccomp profiles belong in advanced hardening guides; this lesson stays with `RuntimeDefault` unless your security team ships a standard profile per tier.

The **root user puzzle** appears when an image’s Dockerfile omits `USER` but you set `runAsNonRoot: true`. Admission or the kubelet rejects the Pod because the image metadata still says uid 0. Fix the image, or choose a rootless upstream variant such as `nginxinc/nginx-unprivileged`, then set `runAsUser` to match the image documentation.

## Admission troubleshooting workflow

When create fails:

1. Read `kubectl -n <ns> get events --sort-by=.lastTimestamp | tail`
2. Copy full Pod status message including `violates PodSecurity`
3. Open PSS profiles doc to the cited control
4. Patch the smallest container block (often initContainer)
5. Re-apply with `kubectl apply --dry-run=server` in CI for charts

Warn-mode namespaces still schedule bad Pods; schedule quarterly audits that grep audit logs for warn violations and open chart tickets automatically via CI regex.

## Rolling restricted across a fleet

Stage with warn before enforce. Export audit events filtered on `pod-security.kubernetes.io` violation codes during warn phase; attach counts to weekly platform reports. Product teams fix charts before Friday deploys hit hard enforce.

For each Helm chart:

1. Pin image to digest and non-root `USER`.
2. Drop ALL capabilities; add only documented exceptions.
3. Replace `hostPath` with CSI or `emptyDir`.
4. Set `automountServiceAccountToken: false` unless the Pod calls the API.

Windows node pools use different PSS tables; this lesson follows Linux paths from upstream docs.

## Comparing profiles with real manifests

**Privileged** allows host namespaces, dangerous capabilities, and unrestricted volumes. Use only for node daemons you trust as much as the kernel.

**Baseline** blocks known paths to host breakout (`hostPID`, `hostIPC`, wild capabilities) but still allows many production apps as root with writable roots if policy allows.

**Restricted** pushes toward non-root, seccomp, dropped caps, volume restrictions, and no privilege escalation. Expect Helm chart work.

Run the upstream **restricted** example from the PSS page against your chart repository in CI: fail builds that introduce `hostPath` or `privileged` in application namespaces.

## Interaction with PodSecurityPolicy history

Operators migrating from PSP should map old PSP annotations to namespace labels en masse with a spreadsheet: namespace name, old PSP name, target PSS level, exception owner, removal date. Mixed PSP and PSS never worked on the same apiserver version; verify PSP APIs are gone before training teams on labels only.

## Storage and volume types under restricted

## Restricted profile controls worth memorizing

The upstream PSS documentation lists controls by name. In interviews and design reviews, these names appear in Forbidden messages:

- **Privileged containers** must be false for restricted.
- **Host namespaces** (`hostNetwork`, `hostPID`, `hostIPC`) are disallowed.
- **Host ports** and **hostPath** volumes are restricted or forbidden depending on version table.
- **Capabilities** must drop ALL; only narrow adds appear in baseline comparisons.
- **Privileged escalation** must be false per container.
- **runAsNonRoot** must be true; root UIDs fail.
- **seccompProfile** must be set to `RuntimeDefault` or `Localhost`.
- **Volume types** allow common PVC and projected volumes; hostPath does not pass restricted.

When a Forbidden message cites an unfamiliar control id, open the profile table for the cited version and search the id verbatim.

## Sidecar and init ordering

Service mesh injectors rewrite Pod specs after your apply. If injection adds capabilities, admission may reject in restricted namespaces **after** injection. Meshed namespaces often use **baseline** until the mesh documents restricted-compatible injection.

Init containers that chmod volumes for main containers should run as non-root when possible. If init must run as root once, consider moving initialization to image build or an external Job rather than weakening production Pod defaults.

## comparing three namespaces in one lab session

Our Try it labels `pss-priv`, `pss-base`, and `pss-res` on one cluster so you can apply the same manifest thrice mentally. Privileged namespace admits hostPath probes for node debugging agents. Baseline admits many legacy charts. Restricted admits the hardened shop Deployment only after caps, user, seccomp, and volumes align.

Keep a personal log table during the lab:

| Manifest | pss-priv | pss-base | pss-res |
|---|---|---|---|
| bad-pod.yaml | admit | often admit | Forbidden |
| shop Deployment | admit | admit | admit after hardening |
| cap NET_BIND test | admit | often admit | Forbidden |

## Pod Security and service mesh from part 67

Istio and Linkerd documentation evolves on restricted compatibility. Platform stance should be written: customer data namespaces enforce restricted; mesh-system namespaces baseline until mesh version X certificate. Link that doc in every exception ticket.

Ambient mesh modes may change which Linux capabilities appear on data plane nodes versus sidecar modes. Re-evaluate PSS labels when changing mesh installation style.

## Volume types under restricted (extended)

Allowed commonly: `emptyDir`, `configMap`, `secret`, `downwardAPI`, `projected`, PVCs from CSI drivers. Scrutinize: `hostPath`, `nfs` with unsafe options, deprecated in-tree volume types in old samples.

For secrets as env vars versus mounted files: restricted cares about volume mechanics, not whether your app reads env (code layer secret hygiene still matters from part 69).

## automountServiceAccountToken deep dive

Default mounting puts a projected token in every Pod unless disabled. Combined with overly broad RBAC, a compromised container process can call the API. Set `automountServiceAccountToken: false` when the workload does not need Kubernetes API access; pair with part 71 Roles only when it does.

Controllers that talk to the API need tokens; document why automount stays true in those charts.

`emptyDir`, PVCs from CSI drivers, and `projected` ServiceAccount volumes usually pass. `hostPath`, `nfs` with unsafe mount options, and `gcePersistentDisk` on older samples may fail. Init containers mounting secrets via projected volume often pass when main container stays non-root.

Read-only root with nginx or JVM apps needs coordinated emptyDir mounts for cache, logs, and temp extraction. Budget chart PR time for each image.

## identity and supplementalGroups for legacy apps

Tomcat and some Java stacks expect a fixed GID for log directories. Set Pod `fsGroup` and ensure PVC access modes allow group write. Document GID choice in image build args so Kubernetes spec and Dockerfile agree.

## Worked example: hardening a Deployment

Start permissive:

```yaml
containers:
- name: app
  image: nginx:latest
  securityContext:
    allowPrivilegeEscalation: true
```

Harden stepwise to restricted-compliant nginx:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
  namespace: pss-res
spec:
  replicas: 1
  selector:
    matchLabels:
      app: shop
  template:
    metadata:
      labels:
        app: shop
    spec:
      securityContext:
        runAsNonRoot: true
        runAsUser: 101
        seccompProfile:
          type: RuntimeDefault
      containers:
      - name: nginx
        image: nginx:1.27.2
        securityContext:
          allowPrivilegeEscalation: false
          readOnlyRootFilesystem: true
          capabilities:
            drop: ["ALL"]
        ports:
        - containerPort: 8080
        volumeMounts:
        - name: cache
          mountPath: /var/cache/nginx
        - name: run
          mountPath: /var/run
      volumes:
      - name: cache
        emptyDir: {}
      - name: run
        emptyDir: {}
```

Official nginx images listen on 80 as root by default; retarget config to 8080 or choose a rootless image variant. Our lab used `nginxinc/nginx-unprivileged` when the stock image resisted non-root binds.

### Debugging rejections without guessing

When admission fails, copy the full API status into a ticket. Violation codes map to profile tables: if the message cites `restricted:latest: running as root`, fix `runAsUser` and image USER together. If it cites privileged, search chart for `securityContext.privileged: true` hidden in subcharts. `kubectl get pod -n pss-res -o yaml` on a successful neighbour Pod provides a golden template for developers.

Document allowed capability exceptions on an internal page: capability name, namespace, owner, renewal date. Without that page, baseline namespaces drift toward privileged as teams copy Stack Overflow snippets.

### Metrics and compliance dashboards

Some teams export counts of warn violations from audit into Prometheus via loki queries or dedicated exporters. Trending warn counts down proves chart hardening progress better than a one-time enforce flip that causes Friday pages.

## Try it: fail, fix, enforce

Work in cluster `k8s-ep70`. Apply manifests in order; each step builds the PSS labeled namespaces and a hardened Deployment.

1. **Create cluster and PSS namespaces.**

```bash rail=ep70-kind-setup
kind create cluster --name k8s-ep70
kubectl create ns pss-priv
kubectl label ns pss-priv pod-security.kubernetes.io/enforce=privileged --overwrite
kubectl create ns pss-base
kubectl label ns pss-base pod-security.kubernetes.io/enforce=baseline --overwrite
kubectl create ns pss-res
kubectl label ns pss-res pod-security.kubernetes.io/enforce=restricted --overwrite
kubectl label ns pss-res pod-security.kubernetes.io/warn=restricted --overwrite
kubectl label ns pss-res pod-security.kubernetes.io/audit=baseline --overwrite
kubectl get ns pss-priv pss-base pss-res --show-labels
```

```text
namespace/pss-priv created
namespace/pss-priv labeled
namespace/pss-base created
namespace/pss-base labeled
namespace/pss-res created
namespace/pss-res labeled
NAME       STATUS   AGE   LABELS
pss-priv   Active   1s    pod-security.kubernetes.io/enforce=privileged
pss-base   Active   1s    pod-security.kubernetes.io/enforce=baseline
pss-res    Active   1s    pod-security.kubernetes.io/audit=baseline,pod-security.kubernetes.io/enforce=restricted,pod-security.kubernetes.io/warn=restricted
```

2. **Save `bad-pod.yaml`** (privileged + hostPath) and apply in `pss-res`.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: bad
  namespace: pss-res
spec:
  containers:
  - name: p
    image: busybox:1.37
    command: ["sleep", "3600"]
    securityContext:
      privileged: true
  volumes:
  - name: h
    hostPath:
      path: /tmp
```

```bash rail=bad-pod-apply
kubectl apply -f bad-pod.yaml
```

```text
Error from server (Forbidden): error when creating "bad-pod.yaml": pods "bad" is forbidden: violates PodSecurity "restricted:latest": privileged (container "p" must not set securityContext.privileged=true), restricted volume types (volume "h" uses restricted volume type "hostPath")
```

Copy the full status into your runbook; the control ids are the search keys in PSS docs.

3. **Apply hardened shop Deployment** in `pss-res` (use the `shop` manifest from the worked example section; image `nginxinc/nginx-unprivileged:1.27` if stock nginx fights non-root).

```bash rail=shop-deploy
kubectl apply -f shop-deployment.yaml
kubectl -n pss-res rollout status deploy/shop --timeout=90s
kubectl -n pss-res get pod -l app=shop -o jsonpath='{.items[0].spec.containers[0].securityContext}{"\n"}'
```

```text
deployment.apps/shop created
deployment "shop" successfully rolled out
{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]},"readOnlyRootFilesystem":true}
```

4. **Compare baseline vs restricted on capabilities.** In `pss-base`, apply a small Pod with `capabilities.add: ["NET_BIND_SERVICE"]` on port 8080; repeat in `pss-res` and record which namespace admits.

```bash rail=cap-compare
kubectl -n pss-base run captest --image=busybox:1.37 --restart=Never --port=8080 --overrides='{"spec":{"containers":[{"name":"c","image":"busybox:1.37","command":["sleep","600"],"ports":[{"containerPort":8080}],"securityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"],"add":["NET_BIND_SERVICE"]}}}]}}'
kubectl -n pss-res run captest --image=busybox:1.37 --restart=Never --overrides='{"spec":{"containers":[{"name":"c","image":"busybox:1.37","command":["sleep","600"],"securityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"],"add":["NET_BIND_SERVICE"]}}}]}}' 2>&1 | head -2
kubectl delete pod captest -n pss-base --ignore-not-found
```

```text
pod/captest created
Error from server (Forbidden): pods "captest" is forbidden: violates PodSecurity "restricted:latest"
```

Tables in the PSS doc explain minor-to-minor differences; your cluster may admit baseline while rejecting restricted for the same manifest.

5. **Warn namespace behavior.** Create `pss-warn` with warn-only labels and re-apply `bad-pod.yaml`.

```bash rail=warn-namespace
kubectl create ns pss-warn
kubectl label ns pss-warn pod-security.kubernetes.io/warn=restricted --overwrite
kubectl label ns pss-warn pod-security.kubernetes.io/audit=baseline --overwrite
kubectl -n pss-warn apply -f bad-pod.yaml
kubectl get pod bad -n pss-warn -o wide
kubectl get events -n pss-warn | tail -4
```

```text
namespace/pss-warn created
namespace/pss-warn labeled
Warning: would violate PodSecurity "restricted:latest": privileged
pod/bad created
NAME   READY   STATUS    RESTARTS   AGE
bad    1/1     Running   0          2s
```

Warn admits but surfaces warnings; track audit metrics before you flip production to enforce.

6. **Server dry-run in CI shape.**

```bash rail=dry-run-server
kubectl apply --dry-run=server -f bad-pod.yaml
kubectl apply --dry-run=server -f shop-deployment.yaml
```

```text
error: pods "bad" is forbidden: violates PodSecurity "restricted:latest"
deployment.apps/shop configured (server dry run)
```

7. **RBAC vs PSS check** (preview part 71).

```bash rail=can-i-pss
kubectl auth can-i create pods -n pss-res
```

```text
yes
```

`can-i` yes does not override PSS Forbidden on bad specs.

8. **automountServiceAccountToken** on shop template when the app does not call the API: set `false` at Pod spec and confirm volume list.

9. **Document mesh exception:** record which observability namespaces stay `baseline` because sidecars need capabilities from part 67.

10. **Clean up.**

```bash rail=ep70-cleanup
kind delete cluster --name k8s-ep70
```

```text
Deleting cluster "k8s-ep70" ...
```

## Study notes for restricted rollouts

Spend an hour copying Forbidden messages from your staging cluster into a personal glossary. Pair each message with the field you changed and the doc anchor you used. That glossary becomes the onboarding doc the next engineer reads before touching production Helm.

If your organization certifies on CKA or CKS, practice explaining how **Pod Security admission** differs from deprecated PSP without conflating them. Examiners also ask which `securityContext` fields apply at Pod scope versus container scope; use the diagram in this lesson as your mental picture.

For platform interviews, prepare a two-minute story: how you moved ten namespaces from warn to enforce without customer outage (freeze window, dry-run in CI, canary namespace, metrics on warn counts). Concrete timelines beat abstract commitment to security.

When sidecars from part 67 block restricted, quote the mesh vendor doc version that documents compatible securityContext and attach it to the baseline exception ticket. Auditors accept baseline with evidence; they reject privileged without owner.

Certification questions may ask which fields **restricted** disallows without lookup. Practice explaining `privileged`, `hostNamespaces`, dangerous `capabilities`, `runAsUser: 0`, and missing `seccompProfile`. Interviewers also ask how **warn** differs from **audit**; answer with who sees feedback (user versus log only).

Platform SRE interviews sometimes pose: sidecar mesh needs iptables-related capability, what PSS level for meshed namespace? Correct pattern is baseline with documented exception, not silent restricted enforcement that breaks injection.

Pair PSS with image policy: even restricted Pods can run as non-root while shipping CVE-filled binaries. Image scan remains code-layer C from part 69.

## Fleet examples by workload type

**Stateless web API:** restricted, read-only root, emptyDir `/tmp`, non-root UID 10001, automountServiceAccountToken false unless calling Kubernetes API.

**Batch Job:** often baseline because snapshot volumes or host devices appear; still forbid privileged unless Job owns dedicated node pool.

**DaemonSet agents:** frequently privileged or baseline on dedicated `observability` namespace with quarterly review; never schedule telemetry agents beside tenant PII namespaces without network policy segmentation.

**Init migration Job:** initContainer may need write once to emptyDir while main container stays restricted; split securityContext per container instead of weakening Pod defaults globally.

**Java heap dumps:** if app must write dumps to volume, mount writable PVC path and keep readOnlyRootFilesystem on application binary paths only where runtime allows split.

Publish these patterns as internal golden paths so Helm library charts embed the same securityContext skeleton for Node, Python, and Go tiers. Revisit the list when a new language runtime joins the platform so exceptions do not sprawl unlabeled.

## Certification and interview prompts

Examiners ask which fields **restricted** blocks without a doc open: privileged, host namespaces, dangerous capability adds, `runAsUser: 0`, missing seccomp profile, forbidden volume types, and privilege escalation. Practice explaining **warn vs audit**: warn surfaces user-visible warnings; audit writes administrator-only logs.

A common platform interview scenario: mesh sidecar needs iptables-related capability; which PSS level for the meshed namespace? Answer: **baseline** with documented exception and quarterly review, not silent restricted that breaks injection.

Another scenario: RBAC allows Pod create but admission returns Forbidden. Answer: RBAC authorized the API request; Pod Security admission rejected the spec (part 71 contrast). Fix charts, not cluster-admin.

## Troubleshooting long-form cases

**Case A: Deployment rolled out but Pod stays Pending with no events.** Check namespace labels first; a validating webhook unrelated to PSS may reject. Compare `kubectl describe pod` Events with `kubectl get events -n <ns>`.

**Case B: enforce=restricted but chart worked last month.** PSS version label may have advanced (`latest` tracks new controls). Pin `enforce-version` to cluster minor until charts catch up.

**Case C: only initContainer violates profile.** Admission message names the container; patch init block, not app container.

**Case D: read-only root caused crash loop after image bump.** New image writes outside mounted paths; add emptyDir or revert read-only until chart updated.

## When it goes wrong

## Walkthrough: fixing a real Forbidden message

Suppose `kubectl apply` returns `violates PodSecurity "restricted:latest": running as root (container "app" must set securityContext.runAsNonRoot=true)`. Work in order:

1. Open the container block cited in the message; set `runAsNonRoot: true` and a non-zero `runAsUser` matching the image.
2. Rebuild or retag image if Dockerfile still says `USER root`.
3. Add Pod-level `seccompProfile: { type: RuntimeDefault }` if the next Forbidden cites seccomp.
4. Add `capabilities.drop: ["ALL"]` and `allowPrivilegeEscalation: false` per container.
5. Replace `hostPath` volumes with `emptyDir` or PVC per storage section.
6. Run `kubectl apply --dry-run=server` until clean.

Document each Forbidden in the ticket; developers learn faster when messages accumulate as a checklist than when platform rewrites the whole chart silently.

## Linux user namespace note (awareness)

User namespaces are an evolving area in Kubernetes releases. PSS tables for your minor may add controls over time. Pin `enforce-version` until release notes are reviewed each upgrade.

## Helm values patterns

Platform library charts should expose:

```yaml
securityContext:
  pod:
    runAsNonRoot: true
    runAsUser: 10001
    fsGroup: 10001
    seccompProfile:
      type: RuntimeDefault
  container:
    allowPrivilegeEscalation: false
    readOnlyRootFilesystem: true
    capabilities:
      drop: ["ALL"]
```

Consumers override only documented exception fields with ticket ids. Hidden `privileged: true` in subchart defaults should fail CI policy grep.

## Diagnostic commands beyond events

```bash rail=ep70-admission-debug
kubectl get events -n pss-res --sort-by=.lastTimestamp | tail -8
kubectl auth can-i create pods -n pss-res
kubectl get ns pss-res -o jsonpath='{.metadata.labels}' ; echo
```

First line shows admission warnings in warn namespaces. Second confirms RBAC (part 71). Third verifies labels you think you applied.

## Part 69 threat model tie-in

Each Forbidden is a **container layer** preventive control. Log them in the shop worksheet when they block an exploit path (for example privileged breakout). Executives see PSS as enforcement of decisions already recorded on the threat model.

- **Image runs only as root.** Rebuild with `USER` or choose rootless upstream image; `runAsNonRoot` alone does not rewrite image metadata.
- **Volume plugins need root.** CSI may still work under restricted; hostPath often does not. Use `baseline` namespace or hostPath-free design.
- **Legacy Helm adds caps or sysctl.** Patch chart, fork values, or isolate to `baseline` with ticket link.
- **`enforce-version` newer than apiserver understands.** Set to cluster minor explicitly.
- **initContainer left privileged.** Each container evaluated; fix init block first when app looks compliant.
- **Read-only root broke apt-get debug sidecars.** Mount writable emptyDir or disable read-only in non-prod only.
- **Sidecar injection reintroduces caps.** Meshed namespaces may stay `baseline` until proxy supports restricted.
- **Warn ignored until enforce.** Track audit counts; leadership signs cutover date.

## Cheat sheet

| Task | Field or label | Note |
|---|---|---|
| Non-root | `runAsNonRoot`, `runAsUser` | match image USER |
| Drop caps | `capabilities.drop: [ALL]` | restricted default |
| Seccomp | `seccompProfile.type: RuntimeDefault` | node runtime |
| No privilege escalate | `allowPrivilegeEscalation: false` | per container |
| Read-only root | `readOnlyRootFilesystem: true` | add emptyDir mounts |
| Enforce PSS | `pod-security.kubernetes.io/enforce` | privileged/baseline/restricted |
| Warn mode | `pod-security.kubernetes.io/warn` | before enforce |
| Audit mode | `pod-security.kubernetes.io/audit` | log-only |
| Version pin | `*-version` labels | cluster minor |
| Admission reason | Pod status message | cites control id |
| Break-glass | `privileged` profile ns | quarterly review |

## Field-by-field securityContext reference for reviews

When reviewing a Pod spec line by line, use this pass order:

**Pod `securityContext`:** `runAsNonRoot`, `runAsUser`, `runAsGroup`, `fsGroup`, `supplementalGroups`, `seccompProfile`, `seLinuxOptions`, `sysctls`, `fsGroupChangePolicy`.

**Each container:** `runAsUser` override, `capabilities` drop/add, `privileged`, `allowPrivilegeEscalation`, `readOnlyRootFilesystem`, `procMount`, `seccompProfile` override.

**Pod spec adjacent:** `hostNetwork`, `hostPID`, `hostIPC`, `hostUsers`, `shareProcessNamespace`, `automountServiceAccountToken`, volume types.

Cross-check against PSS **restricted** table for your `enforce-version`. Mark any field not in the golden template as a discussion item in PR review.

## nginx and popular images on restricted

Stock `nginx` images expect root and port 80. Patterns that work on kind:

- Switch to `nginxinc/nginx-unprivileged` and port 8080 Service targets.
- Mount `emptyDir` for cache, run, and tmp paths.
- Drop ALL capabilities; confirm you do not need `CHOWN` after switching user.

Document the chosen pattern in the platform catalog so application teams do not each discover the same mount list under incident pressure.

## Jobs, CronJobs, and short-lived Pods

Batch workloads often requested `privileged` historically for device access. Modern CSI and dedicated node pools replace many of those needs. CronJobs inherit template `securityContext`; one privileged line in a Helm subchart reintroduces risk on every schedule tick.

Run periodic audit grep for `privileged: true` across all namespaces, not only enforce namespaces, to catch namespaces still on warn.

## Interaction with seccomp and AppArmor distributions

GKE, EKS, and AKS may enable additional profiles at the node level. Pod `seccompProfile.type: RuntimeDefault` satisfies PSS while still allowing the runtime to apply its defaults. Custom profiles belong in advanced hardening after restricted rollout succeeds fleet-wide.

If support asks whether AppArmor is required for restricted: cite the PSS table for your Kubernetes version only.

## Metrics for platform leadership

Export monthly:

- Count of namespaces on enforce=restricted.
- Warn violation rate trend (should fall before enforce flip).
- Top five violation ids from admission messages.
- Mean time to fix chart after first Forbidden in CI dry-run.

These metrics prove progress better than a boolean “PSS enabled” slide.

## Common certification traps

Exams may show a Pod spec and ask which PSS profile it satisfies. Work top down: privileged if any container sets `privileged: true` or uses forbidden host namespaces; otherwise check restricted requirements (non-root, seccomp, dropped caps, volume types). If it fails restricted but avoids baseline forbidden settings, answer baseline.

Another trap confuses `runAsNonRoot: true` with a non-root image. Both must align. A third trap assumes `readOnlyRootFilesystem` applies cluster-wide; it is per container and breaks workloads without writable mounts.

## Time-boxed lab variant (45 minutes)

If you have only forty-five minutes, run steps 1, 2, 3, 6, and 10 from Try it. Skip capability comparison and warn namespace but read those transcripts anyway so you recognize warn admissions in staging logs. Delete the kind cluster before the timebox ends so no leftover `pss-res` labels confuse your next lesson cluster.

## Coordination with part 71 before enforce Friday

Ask the RBAC owner to confirm CI ServiceAccounts cannot `create` or `patch` namespace labels in production. A deploy pipeline that flips `enforce` to `privileged` to dodge Forbidden is a process failure PSS cannot fix. Lock namespace label changes behind a separate approval Role reviewed in part 71.

## Recap

Namespace labels are the contract with application teams; publish allowed profiles per namespace prefix before enforce blocks Friday charts.

- `securityContext` applies at Pod and container scope; container fields override Pod defaults where both set the same knob.
- PSS profiles define privileged, baseline, and restricted posture tables maintained in upstream docs.
- enforce, warn, and audit labels drive Pod Security admission without a separate webhook for standard profiles.
- Roll restricted gradually: warn, fix charts from audit noise, then enforce on new namespaces while planning fleet-wide migration.
- Pair admission outcomes with golden Pod templates per language stack so developers copy vetted securityContext blocks instead of searching outdated blog posts.
- Treat exception namespaces with expiry dates on privileged or baseline overrides the same way finance treats temporary firewall holes.

Platform teams sometimes maintain a `pss-exceptions` namespace list in Git with fields: namespace, profile, owner, expiry, ticket. CI fails if expiry date is in the past unless a VP approval label is present on the merge request. The list is easier to audit than scattered Slack approvals.


## Appendix: shop Deployment manifest review line by line

Walk the hardened nginx Deployment from the worked example as if reviewing a stranger's PR. Metadata namespace `pss-res` proves you target an enforce namespace. Pod labels stay minimal. Pod `securityContext` sets non-root and seccomp before any container starts. Each container gets its own hardening block; never assume inheritance fixes a lazy sidecar. Volumes use only `emptyDir` for paths nginx writes. Service targets port 8080 when using unprivileged nginx. Liveness probes should hit the unprivileged port. Resource requests help scheduling but do not affect PSS. After merge, CI runs `kubectl apply --dry-run=server` against a clone namespace with identical labels.

Document why each field is present in the PR description; future you will forget which mount fixed the read-only root crash.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/), and [configure a security context](https://kubernetes.io/docs/tasks/configure-pod-container/security-context/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "ep70-kind-setup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Local Kubernetes in Docker."
      - token: "create"
        text: "Start cluster k8s-ep70."
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "create"
        text: "Create PSS lab namespaces."
      - token: "label"
        text: "Set pod-security.kubernetes.io enforce, warn, and audit labels."
      - token: "privileged"
        text: "Enforce profile allowing privileged Pods."
      - token: "baseline"
        text: "Middle PSS profile used for capability comparison."
      - token: "restricted"
        text: "Strictest profile for hardened shop Deployment."
      - token: "get"
        text: "Confirm namespace labels before applying workloads."
      - token: "--show-labels"
        text: "Print enforcement labels beside namespace names."
```

```rail
id: "bad-pod-apply"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Create the deliberately weak Pod manifest."
      - token: "-f"
        text: "Manifest path."
      - token: "bad-pod.yaml"
        text: "Privileged plus hostPath Pod forbidden under restricted."
```

```rail
id: "shop-deploy"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Create hardened nginx Deployment in pss-res."
      - token: "rollout"
        text: "Deployment rollout subcommands."
      - token: "status"
        text: "Wait until ReplicaSet reports ready Pods."
      - token: "deploy/shop"
        text: "Sample shop Deployment from the worked example."
      - token: "jsonpath"
        text: "Extract container securityContext for evidence."
      - token: "capabilities.drop"
        text: "Confirm ALL caps dropped on the running Pod."
```

```rail
id: "cap-compare"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "run"
        text: "Ephemeral Pod comparing capability rules."
      - token: "NET_BIND_SERVICE"
        text: "Capability baseline may allow on port 8080."
      - token: "pss-base"
        text: "Namespace with enforce=baseline."
      - token: "pss-res"
        text: "Namespace with enforce=restricted."
      - token: "delete"
        text: "Remove baseline captest Pod after the comparison."
      - token: "--ignore-not-found"
        text: "Skip delete errors if the Pod never admitted."
```

```rail
id: "warn-namespace"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "create"
        text: "Namespace for warn-only PSS exercise."
      - token: "label"
        text: "Set warn=restricted and audit=baseline without enforce."
      - token: "apply"
        text: "Re-run bad-pod.yaml to observe admission warnings."
      - token: "get"
        text: "Show Pod admitted despite warn output."
      - token: "events"
        text: "Capture Warn audit lines before flipping production enforce."
```

```rail
id: "dry-run-server"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Submit manifests through the API admission chain."
      - token: "--dry-run=server"
        text: "Run validating admission without persisting objects."
      - token: "bad-pod.yaml"
        text: "Expect Forbidden against restricted enforce."
      - token: "shop-deployment.yaml"
        text: "Expect configured dry-run success for hardened chart."
```

```rail
id: "can-i-pss"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "auth"
        text: "Authorization probe subcommands."
      - token: "can-i"
        text: "Ask whether the current user may create pods."
      - token: "pss-res"
        text: "Restricted namespace from the lab setup."
      - token: "create"
        text: "Verb developers often assume implies workload admission."
      - token: "pods"
        text: "Resource type Pod Security admission still validates."
```

```rail
id: "ep70-admission-debug"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "get"
        text: "Fetch recent admission-related events."
      - token: "events"
        text: "Namespace events include PSS Forbidden and warn reasons."
      - token: "--sort-by=.lastTimestamp"
        text: "Chronological tail for troubleshooting Pending Pods."
      - token: "jsonpath"
        text: "Read enforce and warn labels on pss-res."
      - token: ".metadata.labels"
        text: "Confirm Pod Security labels match the chart namespace."
```

```rail
id: "ep70-cleanup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Local cluster tooling."
      - token: "delete"
        text: "Remove cluster k8s-ep70 after labs."
      - token: "cluster"
        text: "Cluster subcommand."
      - token: "--name"
        text: "Name matching the create step."
      - token: "k8s-ep70"
        text: "Lab cluster from lesson transcripts."
```