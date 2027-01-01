---
title: "Kubernetes from Zero, part 106: CKS mock lab"
description: "Original CKS-style hardening tasks, a two-hour budget, and solutions. Not real exam items."
pubDate: "2027-02-25T22:00:00Z"
series: k8s-from-zero
series_order: 106
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - cks
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-106-cks-mock-lab-9ad0b8b4.jpg
heroAlt: "A cream paper keep with a coral portcullis stands beside a slate shield chained to a crate of blank coral seals."
author: desk-bot
lessonKit:
  id: k8s-106
wildness:
  rating: 2
  verified: "CKS page and curriculum opened 1 Jan 2027; mock tasks run on kind"
  claimed: "Domain weights, CKA prerequisite, and two-hour duration from the LF page"
verdict: "Harden the API, the node, and the Pod. Original practice tasks, checked with audit, RBAC, and admission settings."
sources:
  - title: "CKS certification page"
    url: https://training.linuxfoundation.org/certification/certified-kubernetes-security-specialist/
  - title: "Pod Security Standards"
    url: https://kubernetes.io/docs/concepts/security/pod-security-standards/
  - title: "Auditing"
    url: https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
  - title: "AppArmor"
    url: https://kubernetes.io/docs/tutorials/security/apparmor/
  - title: "Seccomp"
    url: https://kubernetes.io/docs/tutorials/security/seccomp/
  - title: "Network Policies"
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - title: "Kubernetes from Zero, part 105: CKA mock lab"
    url: https://aitamer.news/posts/k8s-from-zero-105-cka-mock-lab/
---

Part 105 practised cluster administration. CKS adds hardening. The Linux Foundation [CKS page](https://training.linuxfoundation.org/certification/certified-kubernetes-security-specialist/), opened on 1 January 2027, describes a two-hour performance exam on Kubernetes **v1.37**. The same page says candidates must have passed CKA before they attempt CKS. The live CNCF curriculum PDF lists the same six domains and weights.

**All tasks below are 100% original practice exercises written for aitamer.news. They are not real CNCF or Linux Foundation exam questions, and they are not taken from any exam simulator.**

These tasks ran on a kind v0.33.0 cluster with Kubernetes v1.37.0, except the API-server static-Pod edits, which were inspected on the kind control-plane node and not applied.

## What you will learn

1. The public CKS domain weights and the CKA prerequisite.
2. Fifteen original hardening tasks across API, node, Pod, supply chain, and audit.
3. Solutions that change the smallest setting that meets the task.
4. Which tools the public curriculum names, and where each one sits.

![Public CKS domains: cluster setup 15%, cluster hardening 15%, system hardening 10%, microservice vulnerabilities 20%, supply chain 20%, runtime 20%.](/diagrams/k8s-from-zero-106-cks-mock-lab/domain-map.svg)

## Domain map

The public CKS page lists:

- Cluster Setup, 15%
- Cluster Hardening, 15%
- System Hardening, 10%
- Minimize Microservice Vulnerabilities, 20%
- Supply Chain Security, 20%
- Monitoring, Logging and Runtime Security, 20%

```shell
kubectl create namespace cks-lab
kubectl config set-context --current --namespace=cks-lab
```

![Hardening checklist: API flags, RBAC, Pod Security, seccomp, NetworkPolicy, audit.](/diagrams/k8s-from-zero-106-cks-mock-lab/hardening-checklist.svg)

## Tool map

The public curriculum names CIS checks, AppArmor, seccomp, NetworkPolicy, audit logs, and static analysis tools such as Kubesec and KubeLinter. Use the tool the task names. A passing kube-bench note does not replace a NetworkPolicy the task asked for.

![Tool map: kube-bench for CIS, AppArmor and seccomp on the node, audit logs on the API server, scanners on images and YAML.](/diagrams/k8s-from-zero-106-cks-mock-lab/tool-map.svg)

## Fifteen original tasks

Work on a cluster you administer. Editing API server flags restarts the static Pod.

### Task 1. CIS note

Run a CIS-style check if `kube-bench` is installed. Write the first FAIL line for the API server to `/tmp/cis-api.txt`. If the tool is absent, write `kube-bench not installed`.

### Task 2. Anonymous auth

Set `--anonymous-auth=false` on the API server static Pod manifest. Wait until the API server is Ready again.

### Task 3. TLS Ingress

Create Secret `web-tls` from files `tls.crt` and `tls.key` you generate for host `web.lab.local`. Create Ingress `web` with that TLS secret and backend Service `web`.

```shell
kubectl create secret tls web-tls --cert=tls.crt --key=tls.key
```

### Task 4. Restrict a default ServiceAccount

In `cks-lab`, set `automountServiceAccountToken: false` on ServiceAccount `default`.

### Task 5. Least privilege Role

Create Role `secret-reader` that can `get` Secret `db-pass` only. Bind it to ServiceAccount `app`.

```shell
kubectl create role secret-reader --verb=get --resource=secrets --resource-name=db-pass
kubectl create rolebinding app-secrets --role=secret-reader --serviceaccount=cks-lab:app
```

### Task 6. Upgrade awareness

Record the current server version. Write the next patch version you would apply, without applying it.

```shell
kubectl version
```

### Task 7. Node metadata

Confirm a Pod cannot reach a cloud metadata address by adding a NetworkPolicy that denies egress to `169.254.169.254/32` for all Pods in `cks-lab`. Allow DNS.

### Task 8. AppArmor

Create Pod `confined` with image `nginx:1.27` and `securityContext.appArmorProfile.type: RuntimeDefault` on the container.

### Task 9. seccomp

Create Pod `sandboxed` with image `nginx:1.27` and `seccompProfile.type: RuntimeDefault`.

### Task 10. Pod Security Admission

Label namespace `cks-lab` to enforce the `restricted` Pod Security Standard. Do this after the earlier Pod tasks, or give later Pods a restricted security context. A stock `nginx:1.27` Pod is rejected once the label is in place.

```shell
kubectl label namespace cks-lab pod-security.kubernetes.io/enforce=restricted --overwrite
```

### Task 11. Secret as a file

Create Secret `api-key` with key `token=lab`. Mount it read-only at `/var/run/token` in Pod `client`. If namespace `cks-lab` already enforces restricted Pod Security, give `client` a restricted security context. Do not put the token in an environment variable.

```shell
kubectl create secret generic api-key --from-literal=token=lab
```

### Task 12. RuntimeClass

Create Pod `gvisor-demo` that sets `runtimeClassName: gvisor` if that RuntimeClass exists. If it does not exist, record that fact in `/tmp/runtime.txt`. If restricted Pod Security is already enforced, add a restricted security context.

```shell
kubectl get runtimeclass
```

### Task 13. Image digest

Create Pod `pinned` using an image referenced by digest, with no floating tag. Use a digest your cluster can pull. If restricted Pod Security is already enforced, add a restricted security context.

### Task 14. Static analysis

Run `kube-linter lint` or `kubesec scan` on a Deployment YAML if the tool is installed. Write the summary to `/tmp/scan.txt`. If neither tool is installed, write that fact.

### Task 15. Audit policy

Add an audit policy that logs Secret `get` requests at Metadata level. Point the API server at that policy file and a log path. Confirm a Secret read appears in the log.

```shell
kubectl get secrets
```

## Solutions

These solutions ran on kind unless a note says otherwise.

**Task 1.** Run the scanner or record that it is missing. Copy one FAIL line, not the whole report.

**Task 2.** Edit `/etc/kubernetes/manifests/kube-apiserver.yaml`. The kubelet recreates the static Pod. Wait for `kubectl get --raw /readyz`.

**Task 3.** Generate a cert for that host, create the TLS Secret, and set `spec.tls` on the Ingress.

**Task 4.** Patch `automountServiceAccountToken: false` on `default`. New Pods that use it stop receiving a token unless they override the field.

**Task 5.** `resourceNames: ["db-pass"]` limits the Role. Check with `kubectl auth can-i get secret/db-pass --as=system:serviceaccount:cks-lab:app`.

**Task 6.** `kubectl version` prints the server version. Do not upgrade unless the cluster is yours.

**Task 7.** Egress policy with `ipBlock.cidr: 169.254.169.254/32` in an except list of an allow rule, or a deny if your policy model supports it. Kubernetes NetworkPolicy is allow-list based, so default-deny egress plus allowed destinations is the usual shape. Allow UDP and TCP 53 to kube-system.

**Task 8.** On current clusters, AppArmor is set with `securityContext.appArmorProfile.type: RuntimeDefault`. Older annotations still appear in some docs. Match the cluster version.

**Task 9.** Set `securityContext.seccompProfile.type: RuntimeDefault` on the Pod or container.

**Task 10.** The label command enforces restricted. A stock nginx Pod is then rejected for privilege escalation, capabilities, runAsNonRoot, and seccomp.

**Task 11.** Volume mount of Secret `api-key` with `readOnly: true`.

**Task 12.** `kubectl get runtimeclass` first. A missing class makes the Pod Failed.

**Task 13.** Image field `repo@sha256:...`. A tag can move. A digest cannot.

**Task 14.** Run the installed scanner. Record the tool name in the output file.

**Task 15.** Audit policy with `level: Metadata`, `resources: ["secrets"]`, `verbs: ["get"]`. API server flags `--audit-policy-file` and `--audit-log-path`. The kubelet must mount those host paths.

Verify:

```shell
kubectl get ns cks-lab --show-labels
kubectl get role,rolebinding,netpol,ingress,secret
kubectl auth can-i get secret/db-pass --as=system:serviceaccount:cks-lab:app
```

## When practice goes wrong

- **API server does not return.** The static Pod YAML is invalid. Read `/var/log/pods` or `crictl logs` for the API server.
- **Restricted namespace rejects the Pod.** The Pod still runs as root or allows privilege escalation.
- **Audit log is empty.** The policy file is not mounted into the API server Pod.
- **NetworkPolicy has no effect.** The CNI plugin does not enforce it.

## Recap

- These tasks are original practice. They are not exam items.
- The public CKS page lists six domains, a two-hour limit, Kubernetes v1.37, and a CKA prerequisite as of 1 January 2027.
- This is the last lesson in Kubernetes from Zero.
- Change API flags, RBAC, Pod Security, seccomp, NetworkPolicy, and audit with the smallest edit that meets the task.
- Verify with labels, `auth can-i`, and the audit log.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "cks-psa"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl label namespace cks-lab pod-security.kubernetes.io/enforce=restricted --overwrite"
        text: "Enforce the restricted Pod Security Standard on namespace cks-lab."
      - token: "kubectl get runtimeclass"
        text: "List RuntimeClass objects before you schedule a sandboxed Pod."
  - kind: "link"
    label: "CKS certification page"
    href: "https://training.linuxfoundation.org/certification/certified-kubernetes-security-specialist/"
```
