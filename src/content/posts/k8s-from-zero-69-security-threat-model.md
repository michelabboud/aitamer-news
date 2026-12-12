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

[Part 68](https://aitamer.news/posts/k8s-from-zero-68-dual-stack-egress-multicluster/) extended networking across families and clusters. Security work needs a map before tools: which attacker paths matter for **your** tenants, and which controls you can detect in fifteen minutes. This part uses the **four Cs** (cloud, cluster, container, code), sketches **attack surface** from the Internet to etcd, runs **kube-bench** against CIS-style checks on self-managed nodes, and ranks remediations by blast radius instead of chasing every informational line. By the end you will have a one-page threat model for a sample app, a kube-bench log excerpt with FAIL lines tied to owners, and a short list of tabletop scenarios that point forward to parts 70 and 71. We ran **kube-bench** v0.8.1 as a Job on kind `k8s-ep69` with kubectl v1.37.2 on 1 Dec 2026. You need Docker or kind on your machine and enough CPU for a single-node cluster. We use namespace `k8s-from-zero` for shop-shaped sample resources and `kube-bench` for the benchmark Job. Nothing in this lesson changes production configuration on your laptop; the kube-bench manifest mounts host paths read-only, which some corporate policies block on shared CI runners. Run the Job on a cluster whose policy allows it, or read the log excerpts here and compare them to your next staging scan.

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

## Shared responsibility on managed clusters

EKS, GKE, and AKS split the **cluster** layer: the provider operates etcd, the API server control plane, and many scheduler flags. Your platform team still owns worker nodes, add-on RBAC, namespace labels, and everything in the **container** and **code** layers. The [security overview](https://kubernetes.io/docs/concepts/security/overview/) is explicit that Kubernetes does not ship every control turned on; you choose admission, audit, and network policy.

When an auditor asks whether you are CIS compliant, answer in two sentences. First, name the benchmark **version** and Kubernetes **minor** you targeted. Second, say which targets kube-bench could run on your footprint: worker `node` and `policies` on managed clusters, full `master,node,etcd,policies` only where you can read control-plane files legally. A FAIL on API server flags in a kind lab is education; the same FAIL on EKS is often **informational** with owner **cloud provider** on your worksheet.

| Question from leadership | Practical answer |
|---|---|
| Is Kubernetes secure? | Secure enough when all four Cs match our threat model; no single product checkbox. |
| Did kube-bench pass? | Worker critical-path FAIL count trending down; master owned by CSP on managed. |
| Are we PCI ready? | Show map + detective coverage + quarterly binding review from part 71. |

Platform engineers should keep a one-page **shared responsibility** addendum beside the threat model. Each row names a CIS theme, whether kube-bench can test it on your fleet, the owner team, and the evidence store path (ticket system, not a personal Downloads folder).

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

## Building the shop worksheet step by step

Fictional SaaS **shop** sells through a public Gateway hostname, stores orders in a PostgreSQL database reached only from the `payments` namespace, and deploys through a CI ServiceAccount in `build`. Start from assets, not vulnerabilities. An **asset** is something whose loss hurts the business: customer PII, payment card flows, admin credentials, source code, etcd backups.

**Entry points** are protocols and trust boundaries where untrusted input crosses into systems you defend. For shop, list at minimum: HTTPS to the Gateway, VPN or SSO to admin `kubectl`, east-west TCP from `shop` Pods to `payments`, object-storage URLs for backups, and container image pulls from your registry. For each entry point write **authentication method** (anonymous, JWT, mTLS, kubeconfig cert) and **authorization** (app RBAC, Kubernetes RBAC, bucket policy).

**Threats** are plausible loss scenarios given an entry point and a motivated actor. Keep them short: SQL injection on search API, stolen `cluster-admin` kubeconfig, compromised CI token promoting a malicious image, lateral movement from `shop` to `payments` without NetworkPolicy, public read on an etcd snapshot bucket. Rank by **likelihood times impact** so product managers see a finite list, not fear.

**Controls** split into **preventive** (stops the attack) and **detective** (proves someone tried). A WAF rule is preventive at the edge; an audit log line showing `list secrets --all-namespaces` is detective on the control plane. Part 70 supplies preventive Pod hardening; part 71 supplies preventive API scope for CI. Part 65 through 68 supply network and mesh controls that belong on the same worksheet row as the east-west threat.

Store the worksheet in Git beside infrastructure code. Version it when Gateways, egress partners, or namespace layouts change. Threat models that live only in slide decks rot within one release cycle.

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

```bash rail=kube-bench-parse-transcript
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

## Copy-paste grep patterns for standups

```bash rail=kube-bench-standup-grep
# Unique FAIL lines for ticket titles
grep '\[FAIL\]' kube-bench.out | sed 's/^\[FAIL\] //' | sort -u | wc -l
# Count WARN without drowning standup
grep -c '\[WARN\]' kube-bench.out
# Policies section only
awk '/\[FAIL\].*policy|\[FAIL\].*RBAC/' kube-bench.out
```

Discuss **unique FAIL count** and **P0 subset** only in standup; defer INFO lines to office hours. Platform managers track delta, not absolutes, on kind labs.

Weekly platform reports should include: count of critical-path FAIL, count of new FAIL since last week, and tabletop scenarios exercised. Monthly reports add cloud posture scores where available. Avoid sending raw thousand-line kube-bench logs to executives; they need trend arrows, not log dumps.

Attach reproduction commands to each ticket (`kube-bench --version`, Job manifest hash) so fixes do not re-open when someone runs a different image tag.

## Supply chain on the diagram

Signed images with admission policies referencing sigstore or corporate PKI belong beside SQL injection under code-layer C. CI OIDC to cloud deploy roles beats long-lived cloud keys in GitHub Secrets. Chain of custody: Dockerfile change → image scan → policy admit → deploy → runtime Falco.

Falco complements kube-bench: bench may PASS while someone starts a privileged Pod because policy was not enforced yet; runtime rules catch the syscall.

## Audit log workshop

Configuration scans like kube-bench prove **static** posture. **Audit logs** prove who called the API after you deploy. On a kind cluster you can enable audit policy through cluster configuration; on production you forward audit to a SIEM. This workshop uses a minimal RoleBinding create to show fields you will search during tabletop exercises.

The audit record for an API call typically includes `user.username` or `user.extra` for ServiceAccounts, `verb`, `resource`, `namespace`, `responseStatus.code`, and `requestURI`. Incident responders grep for spikes in `list` against `secrets` or `create` against `rolebindings`. Pair those queries with **denied** calls (`responseStatus.code` 403) after RBAC tightening so you see failed attacker probes rather than only successful abuse.

When you cannot enable full audit on a laptop, read the [audit documentation](https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/) and note which verbs your detection runbook needs. Missing audit on a path you drew on the attack surface map is **residual risk** until funded; label it on the worksheet with an expiry date executives sign.

Runtime rules from Falco or Cilium Hubble complement audit: they see syscalls and drops after a Pod starts. kube-bench might **PASS** kubelet authorization while someone still schedules a privileged Pod in a namespace that has not yet flipped `enforce: restricted`. Detection coverage checklist rows should name **both** a configuration test and a runtime or audit signal where affordable.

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

Create cluster `k8s-ep69` when you want to reproduce our transcripts; skip kind if you only study the FAIL excerpts. Save manifests as you go.

1. **Start kind and baseline namespaces.**

```bash rail=ep69-kind-setup
kind create cluster --name k8s-ep69
kubectl cluster-info --context kind-k8s-ep69
kubectl create namespace k8s-from-zero
kubectl create namespace shop
kubectl label namespace shop app=shop --overwrite
```

```text
Creating cluster "k8s-ep69" ...
...
Kubernetes control plane is running at https://127.0.0.1:6443
namespace/k8s-from-zero created
namespace/shop created
namespace/shop labeled
```

2. **Draft the shop threat model table.** Copy the template into `shop-threat-model.md` and fill one row per asset. Link preventive controls to lesson parts (65–71) in the last column.

| Asset | Entry point | Threat | Preventive | Detective |
|---|---|---|---|---|
| Customer PII DB | Gateway `shop.example` | SQLi on search API | input validation, WAF | Gateway 4xx/5xx SLO, WAF alert |
| Payment API | east-west to `payments` | compromised shop Pod | NetworkPolicy default deny, mesh mTLS | Hubble drop metrics |
| Admin plane | VPN + `kubectl` | stolen admin cred | OIDC short-lived tokens, no static cluster-admin | audit denied + list secrets spike |
| etcd backups | S3-compatible bucket | public ACL | bucket policy, KMS, object lock | cloud access logs |
| Supply chain | CI deploy to prod | malicious image | signed images, admission digest | registry scan + deploy audit |

3. **Save kube-bench Job manifest** as `kube-bench-job.yaml` (same content as the YAML block in the CIS section above) and apply it.

```bash rail=kube-bench-apply
kubectl apply -f kube-bench-job.yaml
kubectl wait --for=condition=complete job/kube-bench -n kube-bench --timeout=300s
kubectl get pods -n kube-bench -o wide
```

```text
namespace/kube-bench created
job.batch/kube-bench created
job.batch/kube-bench condition met
NAME                READY   STATUS      RESTARTS   AGE
kube-bench-xxxxx    0/1     Completed   0          47s
```

If the Pod stays Pending, check whether Pod Security or policy engines block `hostPath`. On kind our Job completed in under a minute.

4. **Capture and parse logs.**

```bash rail=kube-bench-logs
kubectl logs -n kube-bench job/kube-bench | tee kube-bench.out
grep '\[FAIL\]' kube-bench.out | sort -u | tee kube-bench-fail.txt
grep -c '\[FAIL\]' kube-bench.out
grep '\[WARN\]' kube-bench.out | head -5
```

```text
[INFO] 1 Kubernetes CIS Benchmark
...
[FAIL] 4.2.10 Ensure that the --authorization-mode argument is set to Webhook
[FAIL] 4.2.6 Ensure that the --protect-kernel-defaults argument is set to true
[WARN] 1.2.1 Ensure that the --anonymous-auth argument is set to false
...
42
[WARN] 1.1.1 Ensure that the API server pod specification file permissions are set to 600 or more restrictive
```

Your FAIL count will differ by patch version. We had **42** FAIL lines on kind; many reference control-plane paths we do not own in production. For standups, track **unique** FAIL strings after `sort -u`, not raw line volume.

5. **Build the owner backlog.** Join FAIL text to CIS ids and owners:

```bash rail=fail-backlog
while IFS= read -r line; do echo "$line | platform-ami | P1"; done < kube-bench-fail.txt | head -8
```

```text
[FAIL] 4.2.10 Ensure that the --authorization-mode argument is set to Webhook | platform-ami | P1
[FAIL] 4.2.6 Ensure that the --protect-kernel-defaults argument is set to true | platform-ami | P1
```

Add rows with owner **N/A (CSP)** for master-only checks you document but do not ticket internally.

6. **Audit dry run for RoleBinding create.** Apply a harmless binding and inspect events (full audit policy on kind is optional; events still show object creates).

```bash rail=audit-dry-run
kubectl create sa auditor -n k8s-from-zero
kubectl create role auditor-read --verb=get,list,watch --resource=pods -n k8s-from-zero
kubectl create rolebinding auditor-read --role=auditor-read --serviceaccount=k8s-from-zero:auditor -n k8s-from-zero
kubectl get rolebinding auditor-read -n k8s-from-zero -o yaml | head -20
kubectl get events -n k8s-from-zero --sort-by=.lastTimestamp | tail -5
```

```text
serviceaccount/auditor created
role.rbac.authorization.k8s.io/auditor-read created
rolebinding.rbac.authorization.k8s.io/auditor-read created
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: auditor-read
  namespace: k8s-from-zero
...
LAST SEEN   TYPE    REASON   OBJECT                         MESSAGE
3s          Normal   Created   rolebinding/auditor-read      Created rolebinding
```

Mark on your attack map whether you would detect a **cluster-admin** RoleBinding with the same workflow (grep audit or policy engine).

7. **Tabletop timing drill.** Pick one scenario from the tabletop section and time how long it takes to find the relevant detector. Record minutes in tabletop minutes stored beside this commit hash.

8. **Optional Falco or privileged probe** (skip if not installed). In a namespace without enforce yet:

```bash rail=privileged-probe
kubectl run privileged-probe -n shop --image=busybox:1.37 --restart=Never --overrides='{"spec":{"containers":[{"name":"p","image":"busybox:1.37","command":["sleep","300"],"securityContext":{"privileged":true}}]}}' 2>&1 | head -3
```

```text
Error from server (Forbidden): pods "privileged-probe" is forbidden: violates PodSecurity "restricted:latest": privileged
```

After part 70 you will label namespaces; here the error may appear only if an admission plugin or policy engine is already active. The lesson point stands: **runtime** detection complements kube-bench PASS lines.

9. **Export one-page threat model** with residual risk dates and product sign-off line.

10. **Prioritize backlog:** P0 auth failures, P1 worker kubelet issues you own, P2 kind-only noise. Present sorted queue in standup.

11. **Version pin evidence:** note `aquasec/kube-bench:v0.8.1` and Job manifest git sha in the ticket footer.

12. **Clean up.**

```bash rail=ep69-cleanup
kubectl delete ns kube-bench --ignore-not-found
kubectl delete ns shop --ignore-not-found
kind delete cluster --name k8s-ep69
```

```text
namespace "kube-bench" deleted
namespace "shop" deleted
Deleting cluster "k8s-ep69" ...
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

## Pre-publish checklist for lesson artifacts

Before you store evidence for an audit or internal review, confirm:

- Threat model version in Git matches cluster generation described in tickets.
- kube-bench Job YAML and image digest appear in the ticket footer.
- FAIL grep output attached with run date and cluster name `k8s-ep69` or production equivalent.
- Tabletop minutes list detectors tested, not only scenarios read aloud.
- Residual risks show expiry within policy (for example 90 days) and named executive owner.

Skipping any item forces the next audit to rediscover the same gaps; the checklist exists to make part 69 repeatable for the next teammate.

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

The shop narrative deserves a full pass once part 70 and part 71 controls exist. Return to your attack-surface diagram after those lessons and mark each arrow **mitigated**, **detected**, or **accepted** with expiry. A north-south SQLi arrow might show mitigated by WAF and code review, detected by SLO burn, and partially accepted for legacy search endpoints until rewrite ships.

East-west arrows should gain NetworkPolicy or Cilium lines from part 65 and mesh lines from part 67 before you mark them mitigated. Control-plane arrows need RBAC and audit snippets from this series part 69 workshop and part 71 binding exports. Supply-chain arrows need digest admission and CI Role scope verified with the negative matrix.

Re-running kube-bench after worker AMI changes proves configuration drift detection; it does not prove runtime safety alone. Schedule bench Jobs after every node image rollout and compare FAIL sets to the previous run. Regressions page the AMI owner, not the application on-call.

When your diagram shows lateral movement from a compromised shop Pod to a payments Service, chain mitigations: NetworkPolicy or Cilium default deny (part 65), mesh STRICT mTLS (part 67), MCS import RBAC if controllers expose admin APIs, PSS restricted on payments namespace (part 70), and RoleBinding that blocks CI from applying exports without review (part 71). Threat modeling is the exercise that proves you did not buy three redundant firewalls on the same port.

## STRIDE and ATT&CK as worksheet companions

The four Cs align with how Kubernetes documentation splits responsibility. **STRIDE** (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege) still helps you write user stories for a single feature. When shop adds a file-upload API, run a thirty-minute STRIDE pass on that API alone, then map mitigations to Cs: code validation (code), virus scan sidecar (container), NetworkPolicy (cluster), bucket policy (cloud).

**MITRE ATT&CK for Containers** gives technique ids auditors recognize. You do not need to paste the whole matrix into your worksheet. Pick five techniques your map actually exposes (for example credential access via stolen ServiceAccount token, lateral movement via cluster DNS, impact via `delete collection`). Link each to a detective control with measured latency.

Interviewers often ask whether network policy replaces RBAC. Your attack-surface diagram should show **RBAC** gating the Kubernetes API and **NetworkPolicy or Cilium policy** gating Pod traffic. An attacker with `list secrets` breaks confidentiality on the control plane; an attacker with east-west reach breaks confidentiality on the data plane. Fixes differ.

## kube-bench targets and flags in plain language

| FAIL theme | Plain meaning | First remediation step |
|---|---|---|
| kubelet authorization Webhook | kubelet must ask API who may call it | fix worker AMI kubelet config |
| protect-kernel-defaults | resist sysctl tampering from containers | enable on node image pipeline |
| anonymous-auth API | unauthenticated API identity exists | confirm RBAC denies; CSP may own flag |
| etcd TLS | encrypt etcd peer and client traffic | CSP ticket on managed; kubeadm on self |

On kind, treat master FAIL as flashcards. On EKS worker nodes, open tickets only for rows your ASG team owns. Document CSP-owned rows as **accepted with vendor reference** so audits do not stall.

## Tabletop facilitation notes

Run tabletops quarterly with platform, application, and product roles. Read one scenario aloud for seven minutes, then ask **what detector fires first** and **who owns the runbook**. Ban blame language; score only control gaps. Store minutes in Git with date and attendees. Link each gap to a ticket or accepted risk with expiry.

Scenario pack for parts 69–71:

- CI token promotes unsigned image to production (admission digest policy + deploy Role scope).
- Engineer laptop with `cluster-admin` kubeconfig stolen (OIDC revoke + audit list secrets).
- Monitoring Role allows `pods/exec` into PII namespace (narrow Role + session recording).
- Public backup bucket for etcd snapshot (cloud guardrail + restore test without public ACL).

## Detection coverage expanded examples

**North-south abuse:** rate-limit login at Gateway (part 66), alert on 401/403 ratio, correlate with WAF rule ids.

**Stolen kubeconfig:** CloudTrail or audit spike on `list` verbs across namespaces; paging threshold per hour, not per request, to avoid noise.

**Privileged workload:** PSS enforce deny (part 70) plus optional Falco rule on privileged start; either signal suffices for coverage if SLA met.

**Malicious image:** registry scan on push, admission on digest, deploy audit on image id change; all three are not redundant if they catch different pipeline stages.

**Egress exfiltration:** egress gateway allowlist drift alert (part 68) plus unexpected SNAT volume; finance cares about bytes, security cares about destination novelty.

Gaps without detectors belong on the backlog with priority and funding ask, not as silent assumptions in architecture diagrams.

## Running the series controls as a single story

Imagine shop compromised through a search API bug (code layer). The attacker lands in a Pod without restrictive `securityContext` (container layer). Without NetworkPolicy from part 65, they scan `*.svc.cluster.local` and reach an internal admin API (cluster layer). If that API stores backups in object storage with a mis-set ACL (cloud layer), the story ends in data exfiltration even when every other control partially worked.

Walk the story in onboarding for new platform engineers. Each lesson in parts 65–71 closes one hop. Mesh mTLS from part 67 raises cost of east-west movement. Egress allowlists from part 68 block unexpected SNAT destinations. PSS restricted from part 70 prevents privileged breakout from a compromised interpreter. CI Role scope from part 71 stops a stolen pipeline token from patching every Deployment.

Threat modeling is the glue: without the worksheet, teams buy overlapping edge firewalls while leaving kubelet blast radius unreviewed.

## kube-bench Job operations in production

Scheduling kube-bench as a **Job** per node is fragile on large fleets; many teams run a **DaemonSet** approved by security on a dedicated node pool, or use the CSP’s packaged scanner. The Job pattern in this lesson fits kind and small kubeadm labs.

Operational checklist:

- Pin image digest in production, not only tag.
- Mount read-only paths explicitly; never grant write.
- Tolerations should target security-scan node pool, not all workers.
- Collect logs to object storage with retention matching compliance.
- Diff FAIL sets week over week; new FAIL after AMI rollout points to regression.

If policy forbids hostPath entirely, run kube-bench outside the cluster on each node via SSH automation you already use for patching, or accept CSP-only evidence for worker CIS and document the exception.

## Risk acceptance and legal language

Residual risk lines need plain language executives sign: “We accept east-west movement risk between shop and legacy monolith until NetworkPolicy phase 2 on DATE because detector coverage is audit-only today.” Legal and privacy teams care about **data classification** columns on the worksheet, not CIS ids.

Renew accepted risks before expiry; expired acceptance without fix is an audit finding. Tie renewal to detector SLAs when possible (“we accept because Falco rule SHIPPING-441 pages within five minutes”).

## Kind versus production honesty (extended)

kind exists to learn verbs quickly. It is not evidence of production compliance. When leadership asks for a green dashboard, show **production worker** FAIL trend from the real ASG, kind transcripts only in training footnotes.

Comparing kind FAIL to EKS worker FAIL side by side in a brown-bag prevents new hires from over-fixing toy clusters while production drifts. Columns: CIS id, kind result, prod result, owner, ticket.

## Time-boxed lab variant (45 minutes)

Run Try it steps 1, 3, 4, 6, 10, and 12 if time is short. Read the threat model and CIS sections fully; they need no cluster. Schedule the full kube-bench Job when you have hostPath policy clearance on your machine.

## Recap

Threat models age when entry points change; refresh the diagram after Gateway cutovers, new egress partners, or mesh namespace expansions.

- The four Cs order cloud, cluster, container, and code responsibilities without collapsing them into one checkbox.
- Attack surface maps record prerequisites and detections for each path from untrusted input to secrets.
- CIS benchmarks codify controls; kube-bench automates many checks on nodes where filesystem access is legitimate.
- Fix FAIL items with highest blast radius before INFO noise, and pair configuration scans with runtime detection.
- Store tabletop minutes and kube-bench artifacts with version pins so audits repeat evidence instead of restarting discovery.

Reviewers occasionally ask for quantitative risk ranking. Use a simple 1–5 likelihood and 1–5 impact matrix on the shop worksheet; multiply for coarse priority. Document assumptions beside each score so next quarter's refresh can adjust without throwing away the whole model. Keep calculator formulas in the same Git repo as the markdown table so finance and security review the same artifact.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), [Kubernetes security overview](https://kubernetes.io/docs/concepts/security/overview/), [CIS Kubernetes Benchmark](https://www.cisecurity.org/benchmark/kubernetes), and [kube-bench](https://github.com/aquasecurity/kube-bench), edited for length. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "ep69-kind-setup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Runs Kubernetes in Docker for local labs."
      - token: "create"
        text: "Create a new cluster."
      - token: "cluster"
        text: "Cluster subcommand."
      - token: "--name"
        text: "Cluster name; kubeconfig context becomes kind- plus this name."
      - token: "k8s-ep69"
        text: "Lab cluster for lesson 69 transcripts."
      - token: "kubectl"
        text: "Kubernetes CLI after cluster exists."
      - token: "cluster-info"
        text: "Print control-plane endpoint URL."
      - token: "create"
        text: "Create namespace resources."
      - token: "label"
        text: "Attach metadata labels for selectors and policy."
      - token: "namespace"
        text: "Lab shop namespace from the threat-model narrative."
```

```rail
id: "kube-bench-apply"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "apply"
        text: "Create or update resources from manifests."
      - token: "-f"
        text: "Manifest file path."
      - token: "kube-bench-job.yaml"
        text: "Job manifest with hostPath mounts for kube-bench."
      - token: "wait"
        text: "Block until Job condition is met."
      - token: "--for=condition=complete"
        text: "Wait for Job completion."
      - token: "job/kube-bench"
        text: "Benchmark Job in namespace kube-bench."
      - token: "get"
        text: "Fetch Pod status after the Job runs."
      - token: "pods"
        text: "Pod list for kube-bench completion check."
      - token: "-o"
        text: "Output format."
      - token: "wide"
        text: "Include node and IP columns."
```

```rail
id: "kube-bench-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "logs"
        text: "Stream container output from a completed Job Pod."
      - token: "-n"
        text: "Namespace filter."
      - token: "kube-bench"
        text: "Namespace hosting the benchmark Job."
      - token: "job/kube-bench"
        text: "Job name from the lab manifest."
      - token: "tee"
        text: "Copy log output to a file while printing."
      - token: "kube-bench.out"
        text: "Local file for grep and standup snippets."
      - token: "grep"
        text: "Filter benchmark status lines."
      - token: "'\\[FAIL\\]'"
        text: "Match failure markers kube-bench prints."
      - token: "sort"
        text: "Order lines for deduplication."
      - token: "-u"
        text: "Keep one copy of each unique FAIL string."
```

```rail
id: "kube-bench-parse-transcript"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "logs"
        text: "Fetch kube-bench Job output."
      - token: "tee"
        text: "Save full transcript under /tmp for parsing."
      - token: "grep"
        text: "Extract FAIL lines for the backlog table."
      - token: "awk"
        text: "Pattern scan for counting FAIL rows."
      - token: "wc"
        text: "Count lines for weekly trend metrics."
      - token: "-l"
        text: "Line count only."
```

```rail
id: "kube-bench-standup-grep"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "grep"
        text: "Filter saved kube-bench output."
      - token: "sed"
        text: "Strip the FAIL prefix for ticket titles."
      - token: "sort"
        text: "Order unique control descriptions."
      - token: "wc"
        text: "Count unique FAIL or WARN rows for standup."
      - token: "awk"
        text: "Select policy or RBAC-related FAIL lines only."
```

```rail
id: "fail-backlog"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "while"
        text: "Read kube-bench-fail.txt line by line in bash."
      - token: "read"
        text: "Load each unique FAIL string."
      - token: "echo"
        text: "Append owner and priority columns for CSV import."
      - token: "platform-ami"
        text: "Illustrative owner for worker kubelet checks."
      - token: "P1"
        text: "Priority tier for standup and remediation queue."
      - token: "head"
        text: "Preview first backlog rows without flooding the terminal."
```

```rail
id: "audit-dry-run"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "create"
        text: "Imperatively create RBAC objects for the audit exercise."
      - token: "sa"
        text: "ServiceAccount subject for the auditor identity."
      - token: "role"
        text: "Namespace Role with get, list, watch on pods."
      - token: "rolebinding"
        text: "Bind auditor SA to auditor-read Role."
      - token: "get"
        text: "Dump RoleBinding YAML for evidence storage."
      - token: "events"
        text: "Show Recent Normal events for object creates on kind."
      - token: "--sort-by=.lastTimestamp"
        text: "Chronological events for tabletop timing drills."
```

```rail
id: "privileged-probe"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "run"
        text: "Create a one-off Pod from CLI flags."
      - token: "--overrides"
        text: "Raw JSON patch to set privileged securityContext."
      - token: "privileged"
        text: "Dangerous capability set PSS restricted rejects."
      - token: "shop"
        text: "Namespace used in the shop threat-model narrative."
      - token: "2>&1"
        text: "Merge stderr into stdout for transcript capture."
      - token: "head"
        text: "Show only the admission Forbidden line in notes."
```

```rail
id: "ep69-cleanup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "delete"
        text: "Remove lab namespaces."
      - token: "ns"
        text: "Namespace shorthand."
      - token: "--ignore-not-found"
        text: "Skip errors if a namespace was already deleted."
      - token: "kind"
        text: "Local cluster tooling."
      - token: "delete"
        text: "Destroy the kind cluster and free Docker resources."
      - token: "cluster"
        text: "Cluster subcommand."
      - token: "k8s-ep69"
        text: "Lab cluster name from step 1."
```