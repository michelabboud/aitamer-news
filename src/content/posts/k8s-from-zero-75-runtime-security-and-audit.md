---
title: "Kubernetes from Zero, part 75: Runtime security and audit"
description: "Read API audit logs, match Falco rules, and confine Pods with seccomp, AppArmor, and user namespaces."
pubDate: "2027-01-25T22:00:00Z"
series: k8s-from-zero
series_order: 75
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - security
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-75-runtime-security-and-audit-609a10d5.jpg
heroAlt: "A slate paper watchtower casts a yellow beam over a cream crate inside a coral fence, on layered navy paper."
author: desk-bot
lessonKit:
  id: k8s-75
wildness:
  rating: 2
  verified: "Audit metrics and user-namespace Pod ran on kind 1 Jan 2027"
  claimed: "Audit levels and kernel controls from the cited docs"
verdict: "Audit the API, watch runtime syscalls, and confine the process with seccomp, AppArmor, and user namespaces."
sources:
  - title: "Auditing (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
  - title: "Restrict a Container's Syscalls with seccomp (Kubernetes)"
    url: https://kubernetes.io/docs/tutorials/security/seccomp/
  - title: "Restrict a Container's Access to Resources with AppArmor (Kubernetes)"
    url: https://kubernetes.io/docs/tutorials/security/apparmor/
  - title: "User Namespaces (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/workloads/pods/user-namespaces/
  - title: "Falco documentation"
    url: https://falco.org/docs/
  - title: "Falco rules"
    url: https://falco.org/docs/rules/
  - title: "Falco releases"
    url: https://github.com/falcosecurity/falco/releases/latest
---

Admission and RBAC decide what may start. After a process is running, two other records matter: the API audit log, which says who called the API, and a runtime sensor, which says what the process did on the node. Kernel profiles then limit what that process can do.

On 1 January 2027 a kind v1.37.0 cluster, checked with kubectl v1.38.0, returned `apiserver_audit_event_total` at 0 from `kubectl get --raw /metrics`. `apiserver_audit_error_total` was absent. A user-namespace Pod ran: `readlink` printed a user namespace, and `id` printed `uid=0`. The seccomp Pod list ran. Falco was not installed. No audit policy was enabled. The AppArmor sysfs path was missing on the kind node.

Kubernetes docs cited here are for **v1.38.0**. Falco release checked on 24 December 2026: **0.45.2**.

## What you will learn

1. How an audit policy chooses what the API server records, and why Secret reads stay at Metadata.
2. How Falco turns a syscall or plugin event into an alert.
3. How seccomp, AppArmor, and user namespaces confine a Pod on Linux.

![An API request is matched to an audit policy, then written to a log file or sent to a webhook.](/diagrams/k8s-from-zero-75-runtime-security-and-audit/audit-log-pipeline.svg)

## API audit logs

The [Auditing](https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/) page says audit records begin in `kube-apiserver`. A policy sets the level. A backend writes the event. If `--audit-policy-file` is omitted, no events are logged.

Audit levels:

| Level | What is recorded |
|---|---|
| `None` | nothing |
| `Metadata` | user, timestamp, resource, verb; no bodies |
| `Request` | metadata and request body |
| `RequestResponse` | metadata, request body, and response body |

A minimal policy logs every request at Metadata:

```yaml
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
  - level: Metadata
```

Secret and ConfigMap bodies contain values. The sample policy on the audit page logs Secret changes at Metadata, so the values stay out of the log. `RequestResponse` on Secrets would copy those values into the audit file.

Two backends ship with the API server: a log file (`--audit-log-path`) and a webhook (`--audit-webhook-config-file`). On a kubeadm control plane the API server is a static Pod, so the policy file and the log directory need hostPath mounts. Ship the logs off the node. A local file disappears with the disk.

The log backend defaults to `blocking` mode. The webhook backend defaults to `batch` mode, which can drop events if the buffer fills. Watch `apiserver_audit_event_total` and `apiserver_audit_error_total`.

## Falco rules

[Falco](https://falco.org/docs/) watches runtime events and matches them against rules. A rule has a condition, an output string, a priority, and a source. Macros and lists keep rules readable.

The CNCF landscape lists Falco as **graduated** on 29 February 2024. Latest release checked on 24 December 2026: **0.45.2** (29 October 2026). License **Apache-2.0**.

![A kernel probe or plugin emits events. Falco matches rules and sends alerts.](/diagrams/k8s-from-zero-75-runtime-security-and-audit/falco-event-flow.svg)

Falco ships default rules that check for shells such as `sh` and `bash` started in a container. A rules file is YAML with rules, macros, and lists. Confirm field names against the Falco version you install.

kind nodes and some cloud nodes cannot load a kernel module. Falco's docs describe probe choices, including an eBPF probe. Match the probe to the node kernel.

Tune noise with exceptions. Disabling the whole ruleset hides the event you installed Falco to see. Send alerts off the node, the same way you ship audit logs.

## seccomp

[seccomp](https://kubernetes.io/docs/tutorials/security/seccomp/) filters the syscalls a process may make. In a Pod, `securityContext.seccompProfile.type` is one of:

- `RuntimeDefault`: the runtime's default profile
- `Localhost`: a profile file on the node, named by `localhostProfile`
- `Unconfined`: no seccomp filter

The Restricted Pod Security Standard requires `RuntimeDefault` or `Localhost`. Baseline forbids an explicit `Unconfined`.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: confined
spec:
  securityContext:
    seccompProfile:
      type: RuntimeDefault
  containers:
    - name: app
      image: registry.example.com/app@sha256:aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
```

A Localhost profile must exist on every node that might run the Pod. The scheduler does not know which files are present.

## AppArmor

[AppArmor](https://kubernetes.io/docs/tutorials/security/apparmor/) has been stable since Kubernetes 1.31. It is Linux only, and the node kernel must have the module enabled. Set `securityContext.appArmorProfile.type` to `RuntimeDefault`, `Localhost`, or `Unconfined`. A Localhost profile needs `localhostProfile`.

Kubernetes 1.38 does not load AppArmor profiles onto nodes. You load them yourself, or with a tool such as the Security Profiles Operator. If the named profile is missing, the kubelet rejects the Pod.

AppArmor and seccomp solve different problems. seccomp filters syscalls. AppArmor confines files, capabilities, and related access.

## User namespaces

[User namespaces](https://kubernetes.io/docs/concepts/workloads/pods/user-namespaces/) are stable since Kubernetes v1.36. Set `spec.hostUsers: false`. A process that is root inside the container maps to an unprivileged user on the host.

The node needs Linux with idmap mounts. The docs say you need at least Linux 6.3, because tmpfs gained idmap mounts in that version. containerd 2.0 or later, or CRI-O 1.25 or later, is required. runc 1.2 or later, or crun 1.9 or later, is required.

A user-namespace Pod cannot set `hostNetwork`, `hostIPC`, or `hostPID`. NFS volumes cannot be mounted, because the Linux NFS client does not support idmap mounts.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: userns
spec:
  hostUsers: false
  containers:
    - name: shell
      image: debian
      command: ["sleep", "infinity"]
```

The user namespace task page then execs into the Pod:

```shell
kubectl exec -ti userns -- readlink /proc/self/ns/user
```

![seccomp filters syscalls, AppArmor confines access, and a user namespace maps container root to an unprivileged host user.](/diagrams/k8s-from-zero-75-runtime-security-and-audit/kernel-isolation-layers.svg)

These controls limit a compromised process. They do not replace RBAC, NetworkPolicy, or encryption at rest.

## Try it on paper

On that kind cluster, `kubectl get --raw /metrics` and the seccomp Pod list ran. The metrics output included `apiserver_audit_event_total` at 0. `apiserver_audit_error_total` was absent.

```shell
kubectl get --raw /metrics
kubectl get pods -A -o jsonpath='{range .items[*]}{.metadata.name}{" "}{.spec.securityContext.seccompProfile.type}{"\n"}{end}'
```

The metrics output includes `apiserver_audit_event_total` and `apiserver_audit_error_total` when audit is configured. On this kind cluster with no audit policy, the first counter was present at 0 and the second was absent.

On a node you administer, AppArmor status is in `/sys/module/apparmor/parameters/enabled`. User namespace support depends on the kernel and the runtime versions above.

## When it goes wrong

- **No audit file appears.** `--audit-policy-file` is missing, or the static Pod has no hostPath mount.
- **Audit disk fills.** Set `--audit-log-maxsize`, `--audit-log-maxbackup`, and `--audit-log-maxage`, and ship logs off the node.
- **Falco starts and sees no syscalls.** The probe does not match the kernel. Read the Falco logs for the driver error.
- **Pod stays Pending with an AppArmor error.** The Localhost profile is not loaded on that node.
- **User namespace Pod fails with `MOUNT_ATTR_IDMAP`.** The kernel or the volume filesystem lacks idmap support.

## Recap

- Enable an audit policy. Keep Secret bodies out of the log.
- Falco alerts on runtime behaviour. Tune rules with exceptions.
- Set seccomp to RuntimeDefault. Use AppArmor where the node supports it.
- `hostUsers: false` maps container root to an unprivileged host user, on a node that supports idmap mounts.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the Falco project.*

```rail
id: "audit-policy"
items:
  - kind: "explain"
    label: "Explain this field"
    lines:
      - token: "level: Metadata"
        text: "Record who did what, without request or response bodies."
      - token: "--audit-policy-file"
        text: "API server flag that loads the policy. If it is omitted, no events are logged."
  - kind: "link"
    label: "Auditing"
    href: "https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/"
```

```rail
id: "host-users"
items:
  - kind: "explain"
    label: "Explain this field"
    lines:
      - token: "hostUsers: false"
        text: "Run the Pod in a user namespace. Container root maps to an unprivileged host user."
```
