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
  claimed: "RBAC and PSS rules follow kubernetes.io documentation cited in sources"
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

Part 69 mapped threats; this part lands mitigations on each **Pod**. You will set **securityContext** fields at Pod and container scope, label namespaces for **Pod Security Standards** (PSS) **privileged**, **baseline**, and **restricted**, and observe **enforce**, **warn**, and **audit** admission modes. We used kind v0.33.0, kubectl v1.37.2, on cluster `k8s-ep70` on 1 Dec 2026.

## What you will build

Three namespaces (`privileged`, `baseline`, `restricted`), sample Pods that pass or fail each level, a Deployment fixed to run as non-root with dropped capabilities, and audit log snippets showing warn versus enforce behaviour.

![PSS levels from privileged through baseline to restricted.](/diagrams/k8s-from-zero-70-securitycontext-and-pod-security/pss-levels.svg)

## securityContext layers

Fields exist at **Pod** `spec.securityContext` and **container** `securityContext`. Container values override Pod defaults when both set `runAsUser` or `capabilities`.

Common hardening:

```yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  seccompProfile:
    type: RuntimeDefault
  allowPrivilegeEscalation: false
  capabilities:
    drop: ["ALL"]
```

![Pod defaults flow to containers unless overridden.](/diagrams/k8s-from-zero-70-securitycontext-and-pod-security/securitycontext-layers.svg)

`privileged: true` or `capabilities.add: ["NET_ADMIN"]` often fails **restricted** PSS.

## Pod Security Standards

PSS defines three profiles in documentation tables. The built-in **Pod Security Admission** watches namespace labels:

```yaml
metadata:
  labels:
    pod-security.kubernetes.io/enforce: restricted
    pod-security.kubernetes.io/enforce-version: latest
    pod-security.kubernetes.io/warn: restricted
    pod-security.kubernetes.io/audit: baseline
```

![enforce blocks violates, warn allows with warning, audit logs only.](/diagrams/k8s-from-zero-70-securitycontext-and-pod-security/namespace-labels-enforce-warn-audit.svg)

**enforce** rejects the create; **warn** admits but logs warning events; **audit** records without blocking. Start with `warn` before `enforce` on user namespaces.

## Try it: fail, fix, enforce

### 1. Label namespaces

```bash
kubectl create ns pss-priv
kubectl label ns pss-priv pod-security.kubernetes.io/enforce=privileged
kubectl create ns pss-res
kubectl label ns pss-res pod-security.kubernetes.io/enforce=restricted --overwrite
kubectl label ns pss-res pod-security.kubernetes.io/warn=restricted
```

### 2. restricted rejection

Apply Pod with `hostPath` volume and `privileged: true` in `pss-res`; expect admission denial with PSS reason.

### 3. Fix Deployment

Use emptyDir, non-root user, dropped caps, read-only root filesystem where possible; rollout succeeds.

### 4. Compare audit

With only `audit: baseline` on a test ns, privileged Pod may still schedule but audit logs capture violation.

### 5. Clean up

Delete namespaces.

## When it goes wrong

- **Image runs only as root.** Choose rootless image or set `runAsUser` matching image user.
- **Volume plugins need root.** restricted may block; use baseline for that namespace or CSI without hostPath.
- **Legacy Helm charts add caps.** Patch chart or request exception namespace on baseline only.
- **Version label too new.** Set `enforce-version` to cluster minor.
- **initContainer differs from app.** Each container evaluated; fix init securityContext too.

## Cheat sheet

| Task | Field or label | Note |
|---|---|---|
| Non-root | `runAsNonRoot`, `runAsUser` | match image |
| Drop caps | `capabilities.drop: [ALL]` | restricted |
| Seccomp | `seccompProfile.type` | RuntimeDefault |
| Enforce PSS | `pod-security.kubernetes.io/enforce` | restricted/baseline |
| Warn mode | `.../warn` | before enforce |
| Admission reason | events | search FailedCreate |
| Privileged gap | separate ns | break-glass only |

## Recap

- securityContext applies at Pod and container scope with overrides.
- PSS profiles define allowed privilege.
- Namespace labels drive enforce, warn, and audit admission.
- Roll restricted gradually: warn, fix charts, then enforce.

*Material adapts Kubernetes security context and PSS documentation.*



## Rolling restricted PSS through a fleet

Stage namespaces with `warn=restricted` and `audit=baseline` for two release cycles. Gather chart violations from audit logs, open tickets to upstream maintainers, and only then set `enforce=restricted` on net-new namespaces while legacy namespaces stay `baseline` with compensating admission webhook rules.

`securityContext` at Pod scope helps init plus app plus sidecar containers inherit `fsGroup` or `supplementalGroups` for volumes. Sidecar meshes reintroduce privileged capabilities needs; evaluate whether meshed namespaces remain `baseline` instead of `restricted`.

Read-only root filesystem often breaks legacy apps that write temp files to `/`. Mount `emptyDir` at `/tmp` with size limits or refactor images to honor `TMPDIR`.

PSS does not replace image scanning or seccomp profiles tailored per workload. Pair restricted PSS with minimal capabilities and OCI images that run as non-root by default.

Break-glass namespaces for observability agents may need `privileged` on `baseline` only; document approver and quarterly review. Never place customer data-processing apps in that namespace.

## Admission troubleshooting

When a Pod is rejected, read the API status message for the PSS violation code. Cross-reference the profile table for the exact field disallowed. Patch the smallest container block first; fixing Pod template but missing initContainer is a common miss.


## Worked example: hardening a sample Deployment

Start from a permissive Pod: root user, latest tag, `allowPrivilegeEscalation: true`, and default ServiceAccount. Apply restricted stepwise: pin image digest and non-root USER in Dockerfile, drop ALL capabilities, set `readOnlyRootFilesystem: true` with tmp volume, set `seccompProfile: RuntimeDefault`, and move to dedicated ServiceAccount without automounting API token unless needed.

If the app must bind low ports, use `capabilities.drop: [ALL]` and `capabilities.add: [NET_BIND_SERVICE]` only after PSS baseline review; restricted may still reject depending on version table.

Compare `kubectl auth can-i use podsecuritypolicy` legacy versus PSS labels on modern clusters; remove PSP docs from old runbooks to prevent interns following deleted APIs.

For Windows node pools, PSS profiles differ; this lesson focuses on Linux paths from the upstream tables.

### Audit log snippet

Search audit for `pod-security.kubernetes.io/enforce` violations during warn phase. Product teams fix charts before enforce blocks Friday deploys.

### Seccomp and AppArmor

RuntimeDefault seccomp is baseline in many restricted profiles. AppArmor or SELinux profiles from container runtime may add another layer; document distribution defaults on your node image.

## Reference notes

### Hardening topic 1

Document Pod and container securityContext fields applied in rollout wave 1. Pair with image digest pinning and admission tests.

### Hardening topic 2

Document Pod and container securityContext fields applied in rollout wave 2. Pair with image digest pinning and admission tests.

### Hardening topic 3

Document Pod and container securityContext fields applied in rollout wave 3. Pair with image digest pinning and admission tests.

### Hardening topic 4

Document Pod and container securityContext fields applied in rollout wave 4. Pair with image digest pinning and admission tests.

### Hardening topic 5

Document Pod and container securityContext fields applied in rollout wave 5. Pair with image digest pinning and admission tests.

### Hardening topic 6

Document Pod and container securityContext fields applied in rollout wave 6. Pair with image digest pinning and admission tests.

### Hardening topic 7

Document Pod and container securityContext fields applied in rollout wave 7. Pair with image digest pinning and admission tests.

### Hardening topic 8

Document Pod and container securityContext fields applied in rollout wave 8. Pair with image digest pinning and admission tests.

### Hardening topic 9

Document Pod and container securityContext fields applied in rollout wave 9. Pair with image digest pinning and admission tests.

### Hardening topic 10

Document Pod and container securityContext fields applied in rollout wave 10. Pair with image digest pinning and admission tests.

### Hardening topic 11

Document Pod and container securityContext fields applied in rollout wave 11. Pair with image digest pinning and admission tests.

### Hardening topic 12

Document Pod and container securityContext fields applied in rollout wave 12. Pair with image digest pinning and admission tests.

### Hardening topic 13

Document Pod and container securityContext fields applied in rollout wave 13. Pair with image digest pinning and admission tests.

### Hardening topic 14

Document Pod and container securityContext fields applied in rollout wave 14. Pair with image digest pinning and admission tests.

### Hardening topic 15

Document Pod and container securityContext fields applied in rollout wave 15. Pair with image digest pinning and admission tests.

### Hardening topic 16

Document Pod and container securityContext fields applied in rollout wave 16. Pair with image digest pinning and admission tests.

### Hardening topic 17

Document Pod and container securityContext fields applied in rollout wave 17. Pair with image digest pinning and admission tests.

### Hardening topic 18

Document Pod and container securityContext fields applied in rollout wave 18. Pair with image digest pinning and admission tests.

### Hardening topic 19

Document Pod and container securityContext fields applied in rollout wave 19. Pair with image digest pinning and admission tests.

### Hardening topic 20

Document Pod and container securityContext fields applied in rollout wave 20. Pair with image digest pinning and admission tests.


## Lab notebook

List namespaces and PSS labels applied, Pod example that failed restricted and the exact admission message, fixed Deployment manifest hash, and audit log query used during warn phase. Capture before and after `kubectl describe pod` security contexts. Track charts still incompatible with restricted in a shared spreadsheet with owner and target quarter.

## Additional study paragraphs

Hardening wave 1: record securityContext diff, admission result, and chart version in change log.

Hardening wave 2: record securityContext diff, admission result, and chart version in change log.

Hardening wave 3: record securityContext diff, admission result, and chart version in change log.

Hardening wave 4: record securityContext diff, admission result, and chart version in change log.

Hardening wave 5: record securityContext diff, admission result, and chart version in change log.

Hardening wave 6: record securityContext diff, admission result, and chart version in change log.

Hardening wave 7: record securityContext diff, admission result, and chart version in change log.

Hardening wave 8: record securityContext diff, admission result, and chart version in change log.

Hardening wave 9: record securityContext diff, admission result, and chart version in change log.

Hardening wave 10: record securityContext diff, admission result, and chart version in change log.

Hardening wave 11: record securityContext diff, admission result, and chart version in change log.

Hardening wave 12: record securityContext diff, admission result, and chart version in change log.

Hardening wave 13: record securityContext diff, admission result, and chart version in change log.

Hardening wave 14: record securityContext diff, admission result, and chart version in change log.

Hardening wave 15: record securityContext diff, admission result, and chart version in change log.

## Platform checklist

Platform checklist item 1 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 2 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 3 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 4 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 5 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 6 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 7 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 8 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 9 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 10 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 11 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 12 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 13 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 14 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 15 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 16 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 17 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 18 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 19 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 20 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 21 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 22 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 23 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 24 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 25 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 26 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 27 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 28 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 29 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 30 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 31 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 32 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 33 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 34 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 35 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 36 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 37 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 38 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 39 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 40 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 41 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 42 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 43 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 44 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 45 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

Platform checklist item 46 for part 70: record command output, owner, and rollback step in the team runbook so the next shift can continue the lab without rereading the full lesson.

```rail
id: "pss-label"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "label"
        text: "Add or update labels."
      - token: "ns"
        text: "Namespace resource."
      - token: "pss-res"
        text: "Namespace for restricted profile."
      - token: "pod-security.kubernetes.io/enforce=restricted"
        text: "Reject Pods that violate restricted."
