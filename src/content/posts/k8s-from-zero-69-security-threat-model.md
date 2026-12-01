---
title: "Kubernetes from Zero, part 69: security threat model for clusters"
description: "Use the four Cs, map attack surface, run CIS benchmarks, and interpret kube-bench reports."
pubDate: "2027-01-19T22:00:00Z"
series: k8s-from-zero
series_order: 69
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-69-security-threat-model-d5074f69.jpg
heroAlt: "Four stacked paper shields labelled cloud, cluster, container and code around a slate API server."
author: desk-bot
lessonKit:
  id: k8s-69
wildness:
  rating: 2
  verified: "kube-bench v0.8.1 Job on kind v0.33.0, kubectl v1.37.2, 1 Dec 2026"
  claimed: "Four Cs, CIS, and kube-bench behaviour follow documentation cited in sources"
verdict: "Threat modeling sorts cloud, cluster, container and code risks; CIS benchmarks and kube-bench turn controls into pass-fail evidence."
sources:
  - title: "Four keys to container security"
    url: https://kubernetes.io/docs/concepts/security/overview/
  - title: "CIS Kubernetes Benchmark"
    url: https://www.cisecurity.org/benchmark/kubernetes
  - title: "kube-bench (Aqua)"
    url: https://github.com/aquasecurity/kube-bench
  - title: "Kubernetes from Zero, part 68"
    url: https://aitamer.news/posts/k8s-from-zero-68-dual-stack-egress-multicluster/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

[Part 68](https://aitamer.news/posts/k8s-from-zero-68-dual-stack-egress-multicluster/) extended networking across families and clusters. Security work needs a map before tools: which attacker paths matter for **your** tenants, and which controls you can detect in fifteen minutes. This part uses the **four Cs** (cloud, cluster, container, code), sketches **attack surface** from the Internet to etcd, runs **kube-bench** against CIS-style checks on self-managed nodes, and ranks remediations by blast radius instead of chasing every informational line. By the end you will have a one-page threat model for a sample app, a kube-bench log excerpt with FAIL lines tied to owners, and a short list of tabletop scenarios that point forward to parts 70 and 71. We ran **kube-bench** v0.8.1 as a Job on kind `k8s-ep69` with kubectl v1.37.2 on 1 Dec 2026.

## What you will build

A threat model worksheet for fictional SaaS `shop` (assets, entry points, top threats, mitigations), a diagram from ingress through compromised credentials to etcd backups, a kube-bench Job manifest with host mounts, parsed FAIL output sorted by severity, and a remediation backlog spreadsheet with CIS section ids, owner team, and target date. Optional Falco or audit log examples show detective control complements when kube-bench only proves configuration.

![Four Cs: cloud provider, cluster control plane, container runtime, application code.](/diagrams/k8s-from-zero-69-security-threat-model/four-cs.svg)

## Four Cs framing

The [Kubernetes security overview](https://kubernetes.io/docs/concepts/security/overview/) describes shared responsibility in four layers. Use it when product managers ask whether "Kubernetes is secure": the honest answer depends on which **C** failed.

| Layer | What you operate | Examples of risk |
|---|---|---|
| Cloud | Provider account, IAM, VPC, object storage | leaked object-store keys, metadata SSRF on instances, overly broad node instance roles |
| Cluster | API server, etcd, scheduler, admission | public API endpoint, weak webhook auth, stale admin kubeconfig |
| Container | kubelet, runtime, Pod specs | privileged Pods, root UID, stale base images, hostPath mounts |
| Code | Application and supply chain | SQL injection, secrets in env vars, malicious Helm charts in CI |

Layers stack; none replaces another. **Restricted** Pod Security Standards in part 70 still fail if cloud IAM grants `s3:GetObject` on every bucket. Conversely, pristine cloud IAM does not stop `cluster-admin` in a stolen kubeconfig.

Exercise: for `shop`, list one high-impact risk per C with a detective control (audit rule, Hubble drop, cloud alert) and a preventive control (PSS label, RBAC Role in part 71, signed images).

## Attack surface map

![Paths from Internet to workload secrets via ingress, compromised credentials, or kubelet.](/diagrams/k8s-from-zero-69-security-threat-model/attack-surface-map.svg)

Build the map from untrusted input outward:

1. **North-south:** public Gateway or Ingress, LoadBalancer Services, NodePort on wrong security groups, mesh ingress gateways from part 67.
2. **East-west:** compromised Pod scanning cluster DNS and hitting unauthenticated internal Services.
3. **Control plane:** admin credentials, vulnerable admission webhooks, CSR misuse, `TokenRequest` abuse.
4. **Data plane:** kubelet read-only port historical exposures, access to container runtime socket on node, SSH to workers with shared keys.
5. **Supply chain:** poisoned container images, compromised CI with deploy RBAC, typosquat Helm repos.

For each arrow on the diagram, write **prerequisite** (stolen laptop kubeconfig versus anonymous internet access) and **detection** (audit id ` RBAC ` for RoleBinding create, GuardDuty EKS finding, Falco rule on `runAsUser=0` start). If detection latency exceeds your incident SLA, mark residual risk accepted until engineering funds the control.

Dual-stack and egress paths from part 68 add branches: mis-published IPv6 firewall rules and partner allowlists tied to egress SNAT IPs both belong on the diagram next to classic Ingress paths.

## CIS benchmark and kube-bench

The **CIS Kubernetes Benchmark** is a versioned PDF checklist maintained with community input. Sections cover API server flags, etcd, scheduler, controller manager, and worker configuration. It is the reference auditors cite even when your cloud vendor already hardens managed control planes.

**kube-bench** from [Aqua Security](https://github.com/aquasecurity/kube-bench) automates many checks by reading configuration files on nodes. It runs as a Pod with hostPath mounts when policy allows.

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: kube-bench
---
apiVersion: batch/v1
kind: Job
metadata:
  name: kube-bench
  namespace: kube-bench
spec:
  template:
    spec:
      hostPID: true
      tolerations:
      - operator: Exists
      containers:
      - name: kube-bench
        image: aquasec/kube-bench:v0.8.1
        command: ["kube-bench", "run", "--targets", "master,node,etcd,policies"]
        volumeMounts:
        - name: var-lib-kubelet
          mountPath: /var/lib/kubelet
          readOnly: true
        - name: etc-kubernetes
          mountPath: /etc/kubernetes
          readOnly: true
      restartPolicy: Never
      volumes:
      - name: var-lib-kubelet
        hostPath:
          path: /var/lib/kubelet
      - name: etc-kubernetes
        hostPath:
          path: /etc/kubernetes
```

Pin the image tag instead of `latest` for reproducible comparison week over week.

![From CIS sections to Job logs to prioritized tickets.](/diagrams/k8s-from-zero-69-security-threat-model/benchmark-report-flow.svg)

**Managed cluster honesty:** GKE, EKS, and AKS hide control plane files kube-bench expects on masters. Run worker-node targets and vendor posture products for control plane, or accept kube-bench as education on kind rather than certification evidence.

**kind honesty:** kubeadm-style paths exist but settings are relaxed; expect WARN and INFO noise. Value is learning section names and mapping FAIL lines to human remediation, not achieving zero FAIL on a toy cluster.

## Interpreting kube-bench results

Output lines include `[PASS]`, `[FAIL]`, `[WARN]`, and `[INFO]`. Prioritize FAIL items that touch authentication and authorization:

- API server `--anonymous-auth` and RBAC integration.
- etcd peer and client TLS.
- kubelet authentication and authorization modes, read-only port disabled.
- Default ServiceAccount token auto-mount patterns (contextual with Kubernetes version).

Do not run random shell hardening scripts on managed masters; open tickets with the cloud provider when their shared responsibility matrix owns the failing control.

Parsing helpers:

```bash
kubectl logs -n kube-bench job/kube-bench | tee /tmp/kube-bench.out
grep '\[FAIL\]' /tmp/kube-bench.out | sort -u
awk '/\[FAIL\]/{print $0}' /tmp/kube-bench.out | wc -l
```

Deliver FAIL rows to teams as a table: CIS id, evidence command, owner, due date. Executives track **critical-path FAIL count trending down**, not total line count including INFO.

Subscribe to CIS revision notifications for your Kubernetes minor. Map new checks into your internal security standard numbering so compliance and platform teams share one worksheet.

## Tabletop narratives

Walk scenarios that bind parts 65 through 71:

**CI token with deploy RBAC in staging.** Attacker promotes a malicious image. Which admission webhook denies production namespaces? Does audit log `deployments.apps` create with image digest mismatch? RBAC from part 71 should block `create secrets` in production for the CI ServiceAccount.

**Public object storage with etcd backup.** Cloud-layer C beats cluster encryption-at-rest narrative. Mitigate with bucket policies, object lock, encryption keys in KMS with separate admin approval, and backup access logging.

**Stolen laptop kubeconfig with `cluster-admin`.** Preventive: OIDC short-lived creds. Detective: audit unusual `list secrets --all-namespaces`. Response: revoke credential issuer session, rotate etcd encryption keys only under runbook (heavy).

**`pods/exec` in monitoring namespace.** Attacker uses legitimate monitoring Role. Slow lateral movement with Session recording, command audit, and PSS restricted on workloads holding PII.

## Mapping CIS sections to owners

CIS Kubernetes PDF sections use numbered controls (for example scheduler flags, kubelet authorization). kube-bench output often includes those ids in the text. Build a translation table once per Kubernetes minor:

| CIS theme | Typical kube-bench target | Owner on managed EKS |
|---|---|---|
| API server auth | master | AWS (control plane) |
| Kubelet config | node | Your node AMI team |
| RBAC policies | policies | Platform + security |

On self-managed kubeadm, your platform team owns master and node FAIL rows unless a vendor appliance owns etcd. Disputes during audits shorten when the worksheet is pre-signed by security and infrastructure leads.

## Reporting rhythm

Weekly platform reports should include: count of critical-path FAIL, count of new FAIL since last week, and tabletop scenarios exercised. Monthly reports add cloud posture scores where available. Avoid sending raw thousand-line kube-bench logs to executives; they need trend arrows, not log dumps.

Attach reproduction commands to each ticket (`kube-bench --version`, Job manifest hash) so fixes do not re-open when someone runs a different image tag.

## Supply chain on the diagram

Signed images with admission policies referencing sigstore or corporate PKI belong beside SQL injection under code-layer C. CI OIDC to cloud deploy roles beats long-lived cloud keys in GitHub Secrets. Chain of custody: Dockerfile change → image scan → policy admit → deploy → runtime Falco.

Falco complements kube-bench: bench may PASS while someone starts a privileged Pod because policy was not enforced yet; runtime rules catch the syscall.

## Detector coverage checklist

After drawing attack arrows, verify each has at least one signal within your incident SLA:

| Path | Example detector |
|---|---|
| Public Gateway abuse | WAF rule + 429 rate on path `/login` |
| Stolen kubeconfig | API audit unusual `list secrets` |
| Privileged Pod | PSS enforce deny + Falco `privileged` start |
| Malicious image | Admission digest policy + registry scan |
| Egress data exfil | egress gateway flow logs + egrees SNAT allowlist drift alert |

Gaps go to backlog with priority, not footnotes. Part 70 enforce labels and part 71 RBAC reviews close many east-west and control-plane gaps once threat model names owners.

## Mapping FAIL lines to Kubernetes flags

kube-bench FAIL text often references a static file path and boolean flag. Example remediation style (illustrative; confirm against your bench version output):

- API server anonymous auth disabled on kubeadm: edit manifest and roll control plane during maintenance.
- Kubelet authorization mode Webhook: ensure `--authorization-mode=Webhook` in kubelet config on worker AMI.

On kind, you read FAIL for vocabulary, not immediate change. On production worker ASG, tie FAIL id to Ansible role or machine image pipeline so fixes survive node replacement.

## Interview and cert angles

Design reviews sometimes ask how **four Cs** differ from **STRIDE** or **ATT&CK**. Answer briefly: four Cs align with Kubernetes shared responsibility docs; STRIDE still helps threat-write user stories per feature. Many candidates confuse **network policy** with **RBAC**; your diagram should show RBAC protecting the API while NetworkPolicy protects Pod traffic.

Auditors ask for **evidence**: kube-bench Job spec, run date, FAIL count trend, tabletop minutes. Store those artifacts beside change tickets so repeat audits do not restart from zero.

## Try it: map, bench, backlog

### 1. Threat model table

For `shop`, fill:

| Asset | Entry point | Threat | Preventive | Detective |
|---|---|---|---|---|
| Customer PII DB | public Gateway host `shop.example` | SQLi via search API | input validation, WAF at Gateway | app WAF logs, 5xx SLO |
| Admin API | VPN + `kubectl` | stolen admin cred | OIDC + no static cluster-admin | audit denied API calls |

Link mitigations to lesson parts: NetworkPolicy or Cilium (65), Gateway TLS (66), mesh mTLS (67), egress allowlist (68), PSS (70), CI Role (71).

### 2. kind cluster

```bash
kind create cluster --name k8s-ep69
kubectl create namespace k8s-from-zero
```

### 3. Run kube-bench Job

```bash
kubectl apply -f kube-bench-job.yaml
kubectl wait --for=condition=complete job/kube-bench -n kube-bench --timeout=300s
kubectl logs -n kube-bench job/kube-bench | tee kube-bench.out
grep '\[FAIL\]' kube-bench.out | head -20
```

On our run, dozens of lines were INFO referencing managed-style gaps; we still extracted worker-relevant FAIL items for kubelet configuration discussion.

### 4. Tie FAIL to owners

Example rows:

| FAIL summary | Owner | Action |
|---|---|---|
| kubelet authorization mode | platform | verify Webhook mode on worker AMIs |
| etcd client cert | N/A on kind | document vendor ownership on prod |
| anonymous auth | platform | confirm RBAC denies on kind apiserver |

### 5. One-page threat model export

Save a markdown or PDF with:

- Assets and data classification
- Entry points with protocol and auth method
- Top ten threats ranked by likelihood times impact
- Preventive and detective control per threat
- Residual risk accepted with expiry date

Product managers sign residual risk lines; security stores version history in Git beside cluster terraform.

### 6. Detection dry run

Enable audit logging on kind if not already verbose (`kind` audit policy optional). Search for `subjectUsername` and `verb` fields after creating a test RoleBinding. Mark paths on the attack map that lack audit coverage.

### 7. Falco optional note

If Falco is installed, trigger a rule by running `kubectl run privileged-test --image=busybox --restart=Never --overrides='{"spec":{"containers":[{"name":"p","image":"busybox","securityContext":{"privileged":true}}]}}'` in a deny namespace and confirm alert routing. Falco is not required for this lesson; it illustrates runtime complement to kube-bench PASS lines.

### 8. Backlog prioritization exercise

Sort FAIL lines into P0 (anonymous API access), P1 (kubelet misconfig on workers you own), P2 (informational peer cert on kind-only paths). Assign P0 a seven-day SLA, P1 thirty days, P2 next quarter. Present sorted list in standup so product sees security work as finite queue, not infinite grep.

### 9. Clean up

```bash
kubectl delete ns kube-bench
kind delete cluster --name k8s-ep69
```

## When it goes wrong

- **kube-bench cannot mount host paths on managed nodes.** Use vendor scanner or daemonset-approved benchmarks only.
- **Every check FAIL on kind.** Compare to production worker profile instead of claiming compliance.
- **Benchmark version skew.** Match kube-bench release to Kubernetes minor from the compatibility table in the repo README.
- **Remediation breaks workloads.** Test PSS and RBAC tightening in staging with canary namespaces.
- **Chasing INFO forever.** Freeze scope; exec sign-off on accepted risks with expiry dates.
- **kube-bench Job pending.** hostPath policies or PodSecurity may block; run on labeled break-glass node pool only in prod.
- **Tabletop becomes blame session.** Facilitator focuses on control gaps, not individual fault.

## Cheat sheet

| Task | Tool | Note |
|---|---|---|
| Four Cs | mental model | cloud through code |
| Surface map | diagram | ingress to etcd |
| CIS PDF | versioned sections | match k8s minor |
| Automated scan | kube-bench Job | pin image tag |
| Parse FAIL | `grep '\[FAIL\]'` | sort -u for standups |
| Managed clusters | cloud posture | shared responsibility |
| Tabletop | scenario list | tie to parts 70–71 |
| Runtime detect | Falco, audit | complements bench |
| Backlog CSV | owner + due date | trend critical FAIL |

## Connecting controls across the series

When your diagram shows lateral movement from a compromised shop Pod to a payments Service, chain mitigations: NetworkPolicy or Cilium default deny (part 65), mesh STRICT mTLS (part 67), MCS import RBAC if controllers expose admin APIs, PSS restricted on payments namespace (part 70), and RoleBinding that blocks CI from applying exports without review (part 71). Threat modeling is the exercise that proves you did not buy three redundant firewalls on the same port.

## Recap

Threat models age when entry points change; refresh the diagram after Gateway cutovers, new egress partners, or mesh namespace expansions.

- The four Cs order cloud, cluster, container, and code responsibilities without collapsing them into one checkbox.
- Attack surface maps record prerequisites and detections for each path from untrusted input to secrets.
- CIS benchmarks codify controls; kube-bench automates many checks on nodes where filesystem access is legitimate.
- Fix FAIL items with highest blast radius before INFO noise, and pair configuration scans with runtime detection.
- Store tabletop minutes and kube-bench artifacts with version pins so audits repeat evidence instead of restarting discovery.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Kubernetes security overview](https://kubernetes.io/docs/concepts/security/overview/), [CIS Kubernetes Benchmark](https://www.cisecurity.org/benchmark/kubernetes), and [kube-bench](https://github.com/aquasecurity/kube-bench), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "kube-bench-job"
items:
  - kind: "explain"
    label: "Explain this Job"
    lines:
      - token: "kube-bench"
        text: "Benchmark runner comparing node config to CIS-style tests."
      - token: "run"
        text: "Execute the benchmark suite."
      - token: "--targets"
        text: "Limit which component configs to scan."
      - token: "master,node,etcd,policies"
        text: "Common target set for kubeadm-style clusters."
```

```rail
id: "grep-kube-bench-fail"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "grep"
        text: "Filter text lines matching a pattern."
      - token: "'\\[FAIL\\]'"
        text: "Match kube-bench failure status markers."
      - token: "sort"
        text: "Order unique failures for ticket deduplication."
      - token: "-u"
        text: "Unique lines only."
```