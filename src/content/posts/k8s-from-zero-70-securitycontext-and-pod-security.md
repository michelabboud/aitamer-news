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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-70-securitycontext-and-pod-security-00000000.jpg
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

[Part 69](https://aitamer.news/posts/k8s-from-zero-69-security-threat-model/) mapped threats from cloud accounts through supply chain. This part lands concrete mitigations on each **Pod**: `securityContext` fields at Pod and container scope, and **Pod Security Standards** (PSS) enforced through namespace labels and the built-in **Pod Security admission** plugin. By the end you can deploy three labeled namespaces (`privileged`, `baseline`, `restricted`), observe enforce versus warn versus audit behaviour on a deliberately weak Pod, harden a sample Deployment to pass **restricted**, and read admission warnings before flipping enforce on production namespaces. We used kind v0.33.0, kubectl v1.37.2, on cluster `k8s-ep70` on 1 Dec 2026.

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

### 1. Cluster and namespaces

```bash
kind create cluster --name k8s-ep70
kubectl create ns pss-priv
kubectl label ns pss-priv pod-security.kubernetes.io/enforce=privileged --overwrite
kubectl create ns pss-base
kubectl label ns pss-base pod-security.kubernetes.io/enforce=baseline --overwrite
kubectl create ns pss-res
kubectl label ns pss-res pod-security.kubernetes.io/enforce=restricted --overwrite
kubectl label ns pss-res pod-security.kubernetes.io/warn=restricted --overwrite
kubectl label ns pss-res pod-security.kubernetes.io/audit=baseline --overwrite
```

### 2. restricted rejection test

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: bad
  namespace: pss-res
spec:
  containers:
  - name: p
    image: busybox:1.36
    command: ["sleep", "3600"]
    securityContext:
      privileged: true
  volumes:
  - name: h
    hostPath:
      path: /tmp
```

```bash
kubectl apply -f bad-pod.yaml
```

Expect `Forbidden` with PSS violation details. Copy the status message into your runbook.

### 3. Fix Deployment in pss-res

Apply hardened `shop` Deployment above (or nginx-unprivileged variant). `kubectl -n pss-res rollout status deploy/shop` should succeed.

### 4. sysctl and capabilities spot check

In `pss-base`, deploy a Pod with only `capabilities.drop: [ALL]` and `allowPrivilegeEscalation: false`. Then try `capabilities.add: [NET_BIND_SERVICE]` on port 8080. Record admission outcome compared to `pss-res`. Tables in the PSS doc explain which minor tightened sysctl rules.

### 5. warn on a scratch namespace

```bash
kubectl create ns pss-warn
kubectl label ns pss-warn pod-security.kubernetes.io/warn=restricted --overwrite
kubectl label ns pss-warn pod-security.kubernetes.io/audit=baseline --overwrite
kubectl -n pss-warn apply -f bad-pod.yaml
```

Warn namespace may admit `bad` while auditing violations. Search events:

```bash
kubectl get events -n pss-warn --field-selector reason=FailedCreate
kubectl get events -A | grep -i pod-security | tail
```

### 6. baseline versus restricted comparison

Deploy the same compliant Deployment to `pss-base` and `pss-res`. Add `capabilities.add: ["NET_BIND_SERVICE"]` only in baseline test; restricted namespace should reject while baseline may admit depending on version table. Record outcomes in your internal PSS playbook.

### 7. ServiceAccount token hardening

```yaml
automountServiceAccountToken: false
```

Add to Pod spec when the workload does not call the API. Pairs with least-privilege RBAC in part 71.

### 8. can-i sanity

PSS is admission, not RBAC. Confirm you still need RBAC to create Pods in the namespace:

```bash
kubectl auth can-i create pods -n pss-res
```

### 9. Dry-run in CI

```bash
kubectl apply --dry-run=server -f shop-deployment.yaml
```

Server-side dry-run catches PSS violations before merge to main when connected to a cluster with matching labels on a test namespace.

### 10. Clean up

```bash
kind delete cluster --name k8s-ep70
```

## Study notes for restricted rollouts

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

## When it goes wrong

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

## Recap

Namespace labels are the contract with application teams; publish allowed profiles per namespace prefix before enforce blocks Friday charts.

- `securityContext` applies at Pod and container scope; container fields override Pod defaults where both set the same knob.
- PSS profiles define privileged, baseline, and restricted posture tables maintained in upstream docs.
- enforce, warn, and audit labels drive Pod Security admission without a separate webhook for standard profiles.
- Roll restricted gradually: warn, fix charts from audit noise, then enforce on new namespaces while planning fleet-wide migration.
- Pair admission outcomes with golden Pod templates per language stack so developers copy vetted securityContext blocks instead of searching outdated blog posts.
- Treat exception namespaces with expiry dates on privileged or baseline overrides the same way finance treats temporary firewall holes.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/), and [configure a security context](https://kubernetes.io/docs/tasks/configure-pod-container/security-context/), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "pss-namespace-labels"
items:
  - kind: "explain"
    label: "Explain these labels"
    lines:
      - token: "pod-security.kubernetes.io/enforce"
        text: "Profile that rejects Pods violating the standard."
      - token: "restricted"
        text: "Most restrictive built-in profile in PSS tables."
      - token: "warn"
        text: "Admit but emit warnings for violations."
      - token: "audit"
        text: "Log violations without blocking or warning users."
```

```rail
id: "securitycontext-nonroot"
items:
  - kind: "explain"
    label: "Explain this YAML"
    lines:
      - token: "runAsNonRoot"
        text: "Kubelet rejects images whose user is root unless overridden."
      - token: "runAsUser"
        text: "Numeric UID the container process uses."
      - token: "capabilities.drop"
        text: "Remove Linux capabilities from the default set."
      - token: "ALL"
        text: "Drop every capability; common restricted pattern."
```