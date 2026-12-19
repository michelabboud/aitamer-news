---
title: "Kubernetes from Zero, part 75: audit logs, Falco, and the kernel controls on a Pod"
description: "API audit policies, Falco rules, seccomp and AppArmor profiles, and user namespaces, including what kind cannot see."
pubDate: "2027-01-25T22:00:00Z"
series: k8s-from-zero
series_order: 75
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - audit
  - runtime
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-75-runtime-security-and-audit-609a10d5.jpg
heroAlt: "A slate paper watchtower casts a yellow beam over a cream crate inside a coral fence, on layered navy paper."
author: desk-bot
lessonKit:
  id: k8s-75
wildness:
  rating: 1
  verified: "Docs checked 1 Dec 2026 against the cited pages. No live cluster run."
  claimed: "Audit levels, Falco rule fields, and profile types come from those pages."
verdict: "Audit logs say who called the API. Falco says which syscall ran. Seccomp, AppArmor, and user namespaces limit that process. kind records none of this until you turn it on, and it often cannot run the Falco driver."
sources:
  - title: "Auditing (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
  - title: "Basic elements of Falco rules"
    url: https://falco.org/docs/concepts/rules/basic-elements/
  - title: "Falco on GitHub"
    url: https://github.com/falcosecurity/falco
  - title: "Restrict a container's syscalls with seccomp (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tutorials/security/seccomp/
  - title: "Restrict a container's access to resources with AppArmor (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tutorials/security/apparmor/
  - title: "User namespaces (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/pods/user-namespaces/
  - title: "Pod Security Standards (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/security/pod-security-standards/
  - title: "Kubernetes from Zero, part 74: one rule in ValidatingAdmissionPolicy, Kyverno, and Gatekeeper"
    url: https://aitamer.news/posts/k8s-from-zero-74-policy-engines/
  - title: "Kubernetes documentation"
    url: https://kubernetes.io/docs/
  - title: "Creative Commons Attribution 4.0"
    url: https://creativecommons.org/licenses/by/4.0/
---

[Part 74](https://aitamer.news/posts/k8s-from-zero-74-policy-engines/) decides whether an object may be stored. This lesson is about two records and three kernel controls. The API audit log answers who called the API, when, and on which object. Falco answers which syscall a container made. Seccomp filters those syscalls. AppArmor, on a kernel that has it, constrains files and capabilities. User namespaces map root inside the Pod to an unprivileged user on the host.

A default kind cluster does none of the recording. Audit needs an API server policy file. Falco needs a driver on the host kernel, and a kind node is a container. Seccomp and user namespaces depend on the runtime and the host kernel. Read the caveats before you treat a quiet lab as a secure lab.

## What you will build

A minimal audit `Policy` at `Metadata` level, and a note on why Secrets should stay at that level. A Falco rule that matches a shell started in a container, taken from the Falco rules page. A Pod `securityContext` that sets `seccompProfile.type: RuntimeDefault` and, where the node supports it, an AppArmor profile and `hostUsers: false`. You can apply the Pod fields on kind. You should expect the kubelet to reject some of them when the node cannot enforce them.

![Each API request can emit audit events at four stages. The first matching policy rule sets the level. A log file or a webhook stores the event. No policy file means no events.](/diagrams/k8s-from-zero-75-runtime-security-and-audit/audit-log-pipeline.svg)

## API audit

The [auditing page](https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/) says records start in kube-apiserver. Each request can produce an event at one or more stages:

- `RequestReceived`, as soon as the audit handler sees the request.
- `ResponseStarted`, after headers, for long-running requests such as watches.
- `ResponseComplete`, when the body is done.
- `Panic`, when the handler panics.

A policy file is `audit.k8s.io/v1`, kind `Policy`. Rules are first-match. Levels are `None`, `Metadata`, `Request`, and `RequestResponse`. `Metadata` logs the user, the verb, the object, and the time, not the body. `Request` adds the request body. `RequestResponse` adds the response body too. Those body levels do not apply to non-resource requests. If you omit `--audit-policy-file`, nothing is logged. A policy with zero rules is illegal.

The smallest useful file is every request at Metadata:

```yaml rail=audit-policy
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
  - level: Metadata
```

Pass it with `--audit-policy-file` and write events with `--audit-log-path`. The log backend's default mode is blocking. The webhook backend's default mode is batch, with a buffer of 10000 events, batches of 400, and a max wait of 30 seconds. If the webhook buffer overflows, events are dropped. The metrics `apiserver_audit_event_total` and `apiserver_audit_error_total` are how you see that. Auditing keeps per-request context, so it costs memory. The page says so directly.

For Secrets, Metadata is the level that avoids writing the secret value into the log. RequestResponse on `secrets` writes that value. A patch body is a JSON list of operations, not the object. The page shows that shape so you do not parse a patch as a full Secret.

On kind, the API server is a static Pod. Adding the flags means a kubeadm patch or an edited manifest, plus host paths for the policy and the log, the way the docs mount them. Until you do that, there is no audit log to tail. Do not claim a kind cluster is "logging" because kube-apiserver has other logs.

## A policy that is less noisy than "log everything"

The auditing page's longer example is worth reading before you copy the one-line Metadata policy into a busy cluster. It drops `RequestReceived` with `omitStages`, logs Pod changes at `RequestResponse`, logs `pods/log` and `pods/status` at Metadata, and sets `None` for noisy watches such as kube-proxy watching endpoints. The first matching rule wins, so the exceptions have to be written above the catch-all. A catch-all Metadata rule at the top makes every later rule dead.

Secrets and ConfigMaps in that example are Metadata, except a Request-level rule for ConfigMaps in `kube-system` that is written earlier. Follow that order. If your catch-all is RequestResponse and it is first, every Secret body lands in the log. The page also notes that audit is not the Event API. `kubectl get events` will not show these lines. You read the file or the webhook sink.

On kind, once you have mounted a policy, create one Secret and one ConfigMap and confirm the log line for the Secret has no `data` field. That single check is the one that matters. A log you cannot open because it is full of watch traffic is a log you will not read.

## Falco

Falco is Apache-2.0. A rule, from the [basic elements page](https://falco.org/docs/concepts/rules/basic-elements/), needs `rule`, `condition`, `desc`, `output`, and `priority`. The condition is a boolean over event fields. The output interpolates those fields with a `%` prefix. Priority is a severity: `EMERGENCY`, `ALERT`, `CRITICAL`, `ERROR`, `WARNING`, `NOTICE`, `INFORMATIONAL`, `DEBUG`. It does not order the rules. Load order does.

The page's shell example, shortened here to the fields it requires:

```yaml rail=falco-rule
- rule: shell_in_container
  desc: notice shell activity within a container
  condition: (evt.type in (execve, execveat)) and container.id != host and proc.name = bash
  output: shell in a container | user=%user.name container_id=%container.id shell=%proc.name cmdline=%proc.cmdline
  priority: WARNING
```

`container.id != host` means the event was in a container. Without the `evt.type` clause, the page says the condition matches metadata and can fire on every syscall that bash then makes. With `execve` and `execveat`, it fires when the shell starts. Macros and lists factor the repeated pieces. The default source is `syscall`. A rule can set `source: k8s_audit` and match the API audit stream instead. That is the previous section's log, consumed as events. It is not a syscall.

The driver is the kind problem. Falco's syscall source needs a kernel module or an eBPF probe on the host kernel. kind's node is a container. Loading a host module from inside it usually fails, and a modern eBPF probe needs privileges and a kernel that allows it. If the driver does not start, you have no syscall events. The rules file can still be read. An empty alert stream is not evidence that nobody started a shell.

Falco alerts. It does not block the syscall. The process has already run. Blocking is the job of seccomp, and of admission before the Pod starts.

![A syscall crosses a driver into Falco. A rule condition matches, and an alert is printed. On kind the driver often cannot attach to the host kernel. The process is not stopped by the alert.](/diagrams/k8s-from-zero-75-runtime-security-and-audit/falco-event-flow.svg)

## Seccomp

Seccomp profiles are stable since Kubernetes v1.19, on the [seccomp page](https://kubernetes.io/docs/tutorials/security/seccomp/). A Pod or a container sets:

```yaml rail=seccomp-pod
securityContext:
  seccompProfile:
    type: RuntimeDefault
```

`RuntimeDefault` uses the container runtime's default profile. `Localhost` uses a file on the node, named under `localhostProfile`. `Unconfined` turns seccomp off. A container with `privileged: true` always runs `Unconfined`. The page says you cannot apply a profile to it.

If the kubelet `seccompDefault` configuration is on, Pods that set nothing get `RuntimeDefault`. That kubelet default is stable since v1.27. If it is off, the default is `Unconfined`. Enabling it does not rewrite the Pod's `securityContext`. `crictl inspect` is the page's way to see which profile a container actually got. Some workloads break under the runtime default because they need a syscall the profile denies. The remedies the page lists are to run that workload `Unconfined`, or to use a `Localhost` profile that allows what it needs. Prefer the narrower profile.

The [Pod Security Standards](https://kubernetes.io/docs/concepts/security/pod-security-standards/) restricted profile does not allow an explicit `Unconfined` seccomp. Baseline and restricted allow `RuntimeDefault` and `Localhost`.

kind's containerd can enforce `RuntimeDefault` when the runtime has the profile, which current containerd builds do. Confirm with `crictl` on the node if a workload exits immediately with a syscall error. That failure is the profile working, not a broken image.

## AppArmor

The [AppArmor page](https://kubernetes.io/docs/tutorials/security/apparmor/) says the feature is stable since Kubernetes 1.31 and the feature gate is gone. Profiles are set in `securityContext.appArmorProfile`, not with the old annotations. Types are `RuntimeDefault`, `Localhost`, and `Unconfined`. A container profile overrides a Pod profile.

AppArmor is a kernel module. The page tells you to read `/sys/module/apparmor/parameters/enabled` and expect `Y`. The kubelet checks that the host has AppArmor before it admits a Pod that sets a profile. If the module is absent, the Pod is rejected. Many kind hosts, and many container-optimized node images, do not load AppArmor. SELinux is the other LSM you will meet on some distributions. Do not set an AppArmor profile on a pool that does not have the module, and do not treat a rejected Pod as a YAML typo until you have checked the node.

## User namespaces

User namespaces are stable since Kubernetes v1.36, on the [user namespaces page](https://kubernetes.io/docs/concepts/workloads/pods/user-namespaces/). A Pod opts in with `spec.hostUsers: false`. Root inside the Pod is then an unprivileged uid on the host. The kubelet picks the host uid and gid range so two Pods on a node do not share a mapping. `runAsUser` and `fsGroup` still mean the ids inside the container. Volume inodes behave as they would without the mapping.

`hostUsers: false` cannot be combined with `hostNetwork`, `hostIPC`, or `hostPID`. Pod Security Standards relax `runAsNonRoot` and `runAsUser` checks for these Pods, because root inside the user namespace is not root on the host. The page says several vulnerabilities were not exploitable when user namespaces were active. That is a reason to turn them on for ordinary workloads. It is not a reason to skip seccomp.

The API will accept the field on v1.37. The kubelet still needs a runtime that can set the mapping up. When it cannot, the Pod fails at the node. On kind, that failure is common unless the host kernel and containerd support idmapped mounts. Read the event. If it says the runtime cannot create the user namespace, the manifest is fine and the node is not. Do not delete `hostUsers` in production to match a laptop that cannot do it. Move the workload to nodes that can, or leave the field off and say so.

![From the host kernel inward: a user namespace mapping, a seccomp filter, an AppArmor profile when the node has one, and the container process. kind may accept the fields and still refuse the Pod.](/diagrams/k8s-from-zero-75-runtime-security-and-audit/kernel-isolation-layers.svg)

## When it goes wrong

- **No audit file appears.** `--audit-policy-file` is unset, or the static Pod cannot see the host path you mounted. The docs' example mounts the policy read-only and the log directory read-write.
- **The audit log contains secret values.** A rule at Request or RequestResponse matched `secrets`. Put a Metadata rule for secrets before the broader rule. First match wins.
- **Falco shows no events.** The driver did not load. Check the Falco Pod logs for the probe error before you tune rules.
- **A Pod exits on a denied syscall.** `RuntimeDefault` is doing that. Move that container to a Localhost profile, or, if you must, Unconfined, and record why.
- **AppArmor admission fails.** The node has no module. Check the sysfs file the tutorial names.
- **`hostUsers: false` is stuck in ContainerCreating.** The runtime or kernel cannot map ids. The event text is the source of truth.

## Cheat sheet

| Control | Where it is set | kind |
|---|---|---|
| Audit policy | `--audit-policy-file` | Off until you mount a file |
| Audit level for Secrets | `Metadata` | Avoids writing values |
| Falco rule | `condition`, `output`, `priority` | Driver often fails in a kind node |
| seccomp | `seccompProfile.type` | `RuntimeDefault` is the usual lab setting |
| AppArmor | `appArmorProfile.type` | Only if the host module is enabled |
| User namespace | `hostUsers: false` | Stable since 1.36, node support varies |

## Recap

- Audit events are first-match policy inside kube-apiserver. No file, no log. Metadata for Secrets.
- Falco matches syscalls or an audit source and emits alerts. It does not block. kind often cannot attach the driver.
- Seccomp `RuntimeDefault` is stable. Privileged containers stay Unconfined. The kubelet-wide default is a separate switch, stable since 1.27.
- AppArmor is stable since 1.31 and fails closed when the node has no module.
- `hostUsers: false` maps container root off the host's root. It forbids host namespaces. The node runtime has to support it.

*Audit stages, seccomp types, and profile rules come from the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: audit-policy
items:
  - kind: explain
    label: Explain this policy
    lines:
      - token: "apiVersion: audit.k8s.io/v1"
        text: "The audit policy group. The auditing page says this version is required."
      - token: "kind: Policy"
        text: "The file you pass to kube-apiserver with --audit-policy-file."
      - token: "level: Metadata"
        text: "Log who, when, the verb, and the object. Do not log request or response bodies."
  - kind: link
    label: Auditing
    href: https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
```

```rail
id: falco-rule
items:
  - kind: explain
    label: Explain this rule
    lines:
      - token: "rule: shell_in_container"
        text: "A unique rule name. The Falco page uses this name for its shell example."
      - token: "evt.type in (execve, execveat)"
        text: "Match the syscalls that start a process, so the rule does not fire on every later syscall."
      - token: "container.id != host"
        text: "The event happened in a container. host means the event was on the host itself."
      - token: "proc.name = bash"
        text: "The process name is bash. The page also shows a list of shells."
      - token: "priority: WARNING"
        text: "Severity of the alert. It does not change which rule runs first."
  - kind: link
    label: Falco rule elements
    href: https://falco.org/docs/concepts/rules/basic-elements/
```

```rail
id: seccomp-pod
items:
  - kind: explain
    label: Explain this field
    lines:
      - token: "securityContext:"
        text: "Pod-level security context. A container can set its own and override."
      - token: "seccompProfile:"
        text: "Which seccomp profile applies. Stable since Kubernetes v1.19."
      - token: "type: RuntimeDefault"
        text: "Use the container runtime's default syscall profile. Localhost is a file on the node. Unconfined disables seccomp."
  - kind: link
    label: Seccomp tutorial
    href: https://kubernetes.io/docs/tutorials/security/seccomp/
```
