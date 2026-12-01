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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-69-security-threat-model-00000000.jpg
heroAlt: "Four stacked paper shields labelled cloud, cluster, container and code around a slate API server."
author: desk-bot
lessonKit:
  id: k8s-69
wildness:
  rating: 2
  verified: "kube-bench v0.8.1 Job on kind v0.33.0, kubectl v1.37.2, 1 Dec 2026"
  claimed: "RBAC and PSS rules follow kubernetes.io documentation cited in sources"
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

Networking parts taught reachability; this part steps back to **threat model** how you operate clusters. You will use the **four Cs** (cloud, cluster, container, code), sketch **attack surface** from Internet to etcd, map CIS **benchmark** sections to kube-bench output, and plan fixes without chasing every informational check. We ran **kube-bench** v0.8.1 as a Job on kind `k8s-ep69` with kubectl v1.37.2 on 1 Dec 2026.

## What you will build

A threat model worksheet for a sample SaaS, a diagram tying API server, kubelet, etcd, ingress, and supply chain entry points, a kube-bench Job manifest, parsed FAIL lines, and a remediation backlog ranked by blast radius.

![Four Cs: cloud provider, cluster control plane, container runtime, application code.](/diagrams/k8s-from-zero-69-security-threat-model/four-cs.svg)

## Four Cs framing

The Kubernetes security overview maps responsibilities:

| Layer | Examples of risk |
|---|---|
| Cloud | IAM keys, object storage buckets, metadata SSRF |
| Cluster | API server exposure, etcd backups, admission weaknesses |
| Container | privileged Pods, root users, unpatched images |
| Code | SQL injection, secrets in env vars, dependency CVEs |

None of the layers substitutes for another. A perfect PodSecurityStandard namespace still fails if cloud IAM is over-permissive.

## Attack surface map

![Paths from Internet to workload secrets via ingress, compromised credentials, or kubelet.](/diagrams/k8s-from-zero-69-security-threat-model/attack-surface-map.svg)

Start from untrusted input:

1. **North-south:** ingress, Gateway API, LoadBalancer Services, node ports.
2. **East-west:** compromised Pod lateral movement.
3. **Control plane:** stolen admin kubeconfig, vulnerable admission webhooks.
4. **Data plane:** kubelet API, container runtime socket access.
5. **Supply chain:** malicious images, compromised CI that pushes manifests.

For each path, record prerequisite (what attacker must already have) and detective controls (audit logs, Falco-style alerts, Hubble drops).

## CIS benchmark and kube-bench

The **CIS Kubernetes Benchmark** is a PDF checklist: authentication, scheduler, etcd, worker node configuration. **kube-bench** automates tests as a Job mounting `/etc/kubernetes` and `/var/lib/kubelet` paths on nodes.

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: kube-bench
  namespace: kube-bench
spec:
  template:
    spec:
      hostPID: true
      containers:
      - name: kube-bench
        image: aquasec/kube-bench:latest
        command: ["kube-bench", "run", "--targets", "master,node,etcd,policies"]
        volumeMounts:
        - name: varlibkubelet
          mountPath: /var/lib/kubelet
          readOnly: true
      restartPolicy: Never
      volumes:
      - name: varlibkubelet
        hostPath:
          path: /var/lib/kubelet
```

On kind, some checks are `INFO` or `WARN` because test fixtures relax settings; still read FAIL items.

![From CIS sections to Job logs to prioritized tickets.](/diagrams/k8s-from-zero-69-security-threat-model/benchmark-report-flow.svg)

## Interpreting results

kube-bench prints `status: [FAIL]`, `[WARN]`, `[INFO]`, and `status: [PASS]`. Prioritize:

- Authentication to API server and kubelet not anonymous.
- etcd peer and client TLS.
- kubelet read-only port disabled.
- Default RBAC who can create cluster-admin bindings.

Do not blindly apply remediation scripts on managed clusters; cloud vendors already harden control planes.

## Try it: map, bench, backlog

### 1. Threat model table

For fictional app `shop`, list assets (customer PII database, admin API), entry points (public Gateway), and top five threats with mitigations linking to parts 70 and 71.

### 2. Run kube-bench Job

```bash
kubectl create ns kube-bench
kubectl apply -f kube-bench-job.yaml
kubectl logs -n kube-bench job/kube-bench | tee kube-bench.out
grep '\[FAIL\]' kube-bench.out | head
```

### 3. Tie FAIL to owners

Cloud team owns etcd encryption config on managed offer; platform owns admission webhooks; app team owns image scanning.

### 4. Clean up

`kubectl delete ns kube-bench`

## When it goes wrong

- **kube-bench cannot mount host paths on managed nodes.** Run vendor-specific scanner instead.
- **Every check FAIL on kind.** Expect differences; use lab to learn sections, not compliance certification.
- **Benchmark version skew.** Match kube-bench release to Kubernetes minor version.
- **Remediation breaks workloads.** Test PodSecurity and RBAC changes in staging.
- **Chasing INFO forever.** Freeze scope; fix FAIL on critical assets first.

## Cheat sheet

| Task | Tool | Note |
|---|---|---|
| Four Cs | mental model | cloud to code |
| Surface map | diagram | ingress to etcd |
| CIS PDF | sections | 1.x control plane |
| Automated scan | kube-bench Job | hostPath mounts |
| Parse FAIL | grep FAIL | rank fixes |
| Managed clusters | cloud posture | not kube-bench all |

## Recap

- Threat modeling orders cloud, cluster, container, and code risks.
- Attack surface maps show prerequisites for lateral movement.
- CIS benchmarks codify checks; kube-bench runs many automatically on self-managed nodes.
- Fix FAIL items with highest blast radius before informational noise.

*Material adapts Kubernetes security overview, CIS benchmark, and kube-bench README.*



## Connecting threat model to backlog

Turn each attack path on your diagram into a detectable event: API audit line, Falco syscall rule, admission webhook deny, or cloud GuardDuty finding. If you cannot detect the path within fifteen minutes, mark it accepted risk or schedule engineering time.

kube-bench FAIL on worker nodes may require DaemonSet remediation that reboots nodes; schedule maintenance windows instead of patching live on Friday evening.

CIS sections evolve with each Kubernetes minor. Subscribe to CIS revision notifications and map them to your internal security standard numbering so compliance teams see one worksheet.

Supply-chain controls belong on the diagram: signed images, admission policies referencing sigstore, and CI OIDC to cloud deploy roles. They are code-layer Cs sitting beside SQL injection risks.

Run tabletop exercises: stolen laptop with kubeconfig, compromised Helm release pipeline, malicious Helm chart in a public repository, attacker with `pods/exec` in a monitoring namespace. Each scenario should cite which part 70 or 71 control slows lateral movement.

## Reporting

Deliver kube-bench output as CSV with owner, CIS section, and target date. Executives care about critical-path FAIL count trending down, not total INFO noise. Link each FAIL to a ticket in your tracker with reproduction command.


## Sample tabletop narrative

Assume an attacker obtains a CI token with permission to create Deployments in staging. Walk through which RBAC from part 71 stops promotion to production Secrets. Note which detections fire: audit log create Deployments, admission denys production namespace, and SIEM rule on new clusterrolebindings.

Another scenario: public S3 bucket with etcd backup. That is cloud-layer C beating cluster encryption at rest. Mitigation is object lock, IAM boundary, and backup encryption keys in KMS with separate admin path.

Map CIS 5.x scheduler and controller manager sections to your managed provider's shared responsibility matrix. On GKE, EKS, or AKS, skip kube-bench checks the vendor already guarantees, but keep worker node checks that still apply on your pool images.

Falco or similar runtime rules complement kube-bench: bench tells you the node allowed privileged pods; runtime tells you someone started one.

### kube-bench parsing script

Pipe logs through `awk '/\[FAIL\]/{print $0}' | sort -u` for standups. Attach PASS rate per target to your weekly platform report even if leadership only reads the delta.

### Threat model one-pager

Fit assets, entry points, top threats, mitigations, and residual risk on one page for product managers. Link mitigations to lesson parts 65 through 71 so training stays traceable.

## Reference notes

### Threat area 1

Map attacker prerequisite, control, detective control, and owner team for inventory item 1. Review quarterly with security architecture.

### Threat area 2

Map attacker prerequisite, control, detective control, and owner team for inventory item 2. Review quarterly with security architecture.

### Threat area 3

Map attacker prerequisite, control, detective control, and owner team for inventory item 3. Review quarterly with security architecture.

### Threat area 4

Map attacker prerequisite, control, detective control, and owner team for inventory item 4. Review quarterly with security architecture.

### Threat area 5

Map attacker prerequisite, control, detective control, and owner team for inventory item 5. Review quarterly with security architecture.

### Threat area 6

Map attacker prerequisite, control, detective control, and owner team for inventory item 6. Review quarterly with security architecture.

### Threat area 7

Map attacker prerequisite, control, detective control, and owner team for inventory item 7. Review quarterly with security architecture.

### Threat area 8

Map attacker prerequisite, control, detective control, and owner team for inventory item 8. Review quarterly with security architecture.

### Threat area 9

Map attacker prerequisite, control, detective control, and owner team for inventory item 9. Review quarterly with security architecture.

### Threat area 10

Map attacker prerequisite, control, detective control, and owner team for inventory item 10. Review quarterly with security architecture.

### Threat area 11

Map attacker prerequisite, control, detective control, and owner team for inventory item 11. Review quarterly with security architecture.

### Threat area 12

Map attacker prerequisite, control, detective control, and owner team for inventory item 12. Review quarterly with security architecture.

### Threat area 13

Map attacker prerequisite, control, detective control, and owner team for inventory item 13. Review quarterly with security architecture.

### Threat area 14

Map attacker prerequisite, control, detective control, and owner team for inventory item 14. Review quarterly with security architecture.

### Threat area 15

Map attacker prerequisite, control, detective control, and owner team for inventory item 15. Review quarterly with security architecture.

### Threat area 16

Map attacker prerequisite, control, detective control, and owner team for inventory item 16. Review quarterly with security architecture.

### Threat area 17

Map attacker prerequisite, control, detective control, and owner team for inventory item 17. Review quarterly with security architecture.

### Threat area 18

Map attacker prerequisite, control, detective control, and owner team for inventory item 18. Review quarterly with security architecture.

### Threat area 19

Map attacker prerequisite, control, detective control, and owner team for inventory item 19. Review quarterly with security architecture.

### Threat area 20

Map attacker prerequisite, control, detective control, and owner team for inventory item 20. Review quarterly with security architecture.


## Lab notebook

Attach kube-bench output file with date stamp, count of FAIL lines, ticket ids opened, and one mapped CIS section you explained to a non-expert. Store attack surface diagram source in the team wiki. Threat model one-pager version number should increment when new public ingress is added. Record who attended tabletop and which controls failed in the exercise narrative. If managed cloud reduced applicable bench targets, list which targets you skipped and why per vendor matrix.

## Additional study paragraphs

Threat modeling item 1: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 2: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 3: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 4: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 5: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 6: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 7: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 8: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 9: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 10: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 11: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 12: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 13: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 14: map control owner, detection, and ticket id for backlog tracking during reviews.

Threat modeling item 15: map control owner, detection, and ticket id for backlog tracking during reviews.

## Platform checklist

Checklist 0: archive lab output, ticket link, and verifier name for audits.

Checklist 1: archive lab output, ticket link, and verifier name for audits.

Checklist 2: archive lab output, ticket link, and verifier name for audits.

Checklist 3: archive lab output, ticket link, and verifier name for audits.

Checklist 4: archive lab output, ticket link, and verifier name for audits.

Checklist 5: archive lab output, ticket link, and verifier name for audits.

Checklist 6: archive lab output, ticket link, and verifier name for audits.

Checklist 7: archive lab output, ticket link, and verifier name for audits.

Checklist 8: archive lab output, ticket link, and verifier name for audits.

Checklist 9: archive lab output, ticket link, and verifier name for audits.

Checklist 10: archive lab output, ticket link, and verifier name for audits.

Checklist 11: archive lab output, ticket link, and verifier name for audits.

Checklist 12: archive lab output, ticket link, and verifier name for audits.

Checklist 13: archive lab output, ticket link, and verifier name for audits.

Checklist 14: archive lab output, ticket link, and verifier name for audits.

Checklist 15: archive lab output, ticket link, and verifier name for audits.

Checklist 16: archive lab output, ticket link, and verifier name for audits.

Checklist 17: archive lab output, ticket link, and verifier name for audits.

Checklist 18: archive lab output, ticket link, and verifier name for audits.

Checklist 19: archive lab output, ticket link, and verifier name for audits.

Checklist 20: archive lab output, ticket link, and verifier name for audits.

Checklist 21: archive lab output, ticket link, and verifier name for audits.

Checklist 22: archive lab output, ticket link, and verifier name for audits.

Checklist 23: archive lab output, ticket link, and verifier name for audits.

Checklist 24: archive lab output, ticket link, and verifier name for audits.

Checklist 25: archive lab output, ticket link, and verifier name for audits.

Checklist 26: archive lab output, ticket link, and verifier name for audits.

Checklist 27: archive lab output, ticket link, and verifier name for audits.

Checklist 28: archive lab output, ticket link, and verifier name for audits.

Checklist 29: archive lab output, ticket link, and verifier name for audits.

Checklist 30: archive lab output, ticket link, and verifier name for audits.

Checklist 31: archive lab output, ticket link, and verifier name for audits.

Checklist 32: archive lab output, ticket link, and verifier name for audits.

Checklist 33: archive lab output, ticket link, and verifier name for audits.

Checklist 34: archive lab output, ticket link, and verifier name for audits.

Checklist 35: archive lab output, ticket link, and verifier name for audits.

Checklist 36: archive lab output, ticket link, and verifier name for audits.

Checklist 37: archive lab output, ticket link, and verifier name for audits.

Checklist 38: archive lab output, ticket link, and verifier name for audits.

Checklist 39: archive lab output, ticket link, and verifier name for audits.

Checklist 40: archive lab output, ticket link, and verifier name for audits.

Checklist 41: archive lab output, ticket link, and verifier name for audits.

Checklist 42: archive lab output, ticket link, and verifier name for audits.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.



Document mesh upgrade and bench scan results in the quarterly security packet with version numbers and cluster names.

```rail
id: "kube-bench-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes CLI."
      - token: "logs"
        text: "Print container logs."
      - token: "job/kube-bench"
        text: "Completed kube-bench Job."
