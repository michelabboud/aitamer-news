---
title: "Kubernetes from Zero, part 69: security threat model"
description: "Map the 4Cs threat model, cluster attack surface, CIS Kubernetes Benchmark, and kube-bench reports."
pubDate: "2027-01-19T22:00:00Z"
series: k8s-from-zero
series_order: 69
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - security
  - kube-bench
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-69-security-threat-model-d5074f69.jpg
heroAlt: "Stacked cream paper layers showing clouds, hexagons, an oval tray and code brackets, beside a rust padlock, a coral magnifying glass and two slate shields."
author: desk-bot
lessonKit:
  id: k8s-69
wildness:
  rating: 2
  verified: "CIS Kubernetes 2.1.0 and kube-bench 0.17.0 opened 1 Jan 2027; Job ran on kind"
  claimed: "4Cs naming is a teaching model; current kubernetes.io pages organize by lifecycle and controls"
verdict: "Secure the cloud, the cluster, the container, and the code as nested layers. CIS Benchmark 2.1.0 lists checks. kube-bench runs those checks and prints findings. A FAIL is a finding, not a fix."
sources:
  - title: "Cloud Native Security and Kubernetes"
    url: https://kubernetes.io/docs/concepts/security/cloud-native-security/
  - title: "Kubernetes security overview"
    url: https://kubernetes.io/docs/concepts/security/overview/
  - title: "Securing a Cluster"
    url: https://kubernetes.io/docs/tasks/administer-cluster/securing-a-cluster/
  - title: "CIS Kubernetes Benchmarks"
    url: https://www.cisecurity.org/benchmark/kubernetes
  - title: "kube-bench"
    url: https://github.com/aquasecurity/kube-bench
  - title: "kube-bench CIS Kubernetes Benchmark support"
    url: https://github.com/aquasecurity/kube-bench/blob/v0.17.0/docs/platforms.md
  - title: "kube-bench v0.17.0 Job manifest"
    url: https://raw.githubusercontent.com/aquasecurity/kube-bench/v0.17.0/job.yaml
  - title: "Kubernetes auditing"
    url: https://kubernetes.io/docs/tasks/debug/debug-cluster/audit/
---

The networking arc ended with dual-stack, egress, and multi-cluster discovery. This lesson starts the security arc. It maps a threat model, names the cluster attack surface, and shows how the CIS Kubernetes Benchmark and kube-bench turn that model into a report.

The [cloud native security](https://kubernetes.io/docs/concepts/security/cloud-native-security/), [security overview](https://kubernetes.io/docs/concepts/security/overview/), [securing a cluster](https://kubernetes.io/docs/tasks/administer-cluster/securing-a-cluster/), [CIS Kubernetes Benchmarks](https://www.cisecurity.org/benchmark/kubernetes), and [kube-bench](https://github.com/aquasecurity/kube-bench) pages were opened on 1 January 2027. CIS listed Kubernetes Benchmark `2.1.0`. kube-bench `v0.17.0` ran as a Job on kind `v1.37.0`.

Reading time is about 18 minutes.

## What you will build

1. The 4Cs as nested layers: cloud, cluster, container, and code.
2. An attack-surface map of API, etcd, kubelet, metadata, privileged Pods, and RBAC.
3. How CIS Benchmark 2.1.0 and kube-bench produce a findings report.

![Cloud contains Cluster, which contains Container, which contains Code.](/diagrams/k8s-from-zero-69-security-threat-model/four-cs.svg)

## The 4Cs

A common teaching model for cloud native security is four nested layers:

- **Cloud**: nodes, networks, IAM, disks, and instance metadata.
- **Cluster**: API server, etcd, kubelets, admission, and RBAC.
- **Container**: image, runtime, securityContext, and Linux security modules.
- **Code**: application logic, dependencies, and secrets the app handles.

A weak outer layer undermines inner controls. A locked-down Pod still fails if the node metadata API hands out cloud credentials. Current kubernetes.io pages organize advice by lifecycle phase and by control, and they point at the CNCF cloud native security paper. The 4Cs remain a useful map of those controls.

The cloud native security page asks for a threat model that names trust boundaries. Write down who can reach the API, who can schedule Pods, and which identities a stolen token would inherit.

## Attack surface

![Attackers can reach the API server, kubelets, etcd, node metadata, privileged Pods, and wide RBAC.](/diagrams/k8s-from-zero-69-security-threat-model/attack-surface-map.svg)

The securing-a-cluster page starts with API access. All API traffic should use TLS. Every client, including nodes and controllers, must authenticate. Authorization then checks each call. RBAC is the usual authorizer. Pair it with the Node authorizer and NodeRestriction.

Other surfaces the same page names:

- **etcd**: write access is equivalent to cluster root. Restrict etcd to the API servers and use mutual TLS.
- **kubelet**: the kubelet HTTPS API can control the node. Production clusters should enable kubelet authentication and authorization.
- **cloud metadata**: Pods can often reach instance metadata and steal node credentials. Limit instance IAM, and use NetworkPolicy to block the metadata address.
- **privileged workloads**: a privileged Pod can escape container isolation. Baseline or Restricted Pod Security Standards reduce that path.
- **secrets at rest**: etcd holds API objects. Enable encryption at rest for Secrets, and encrypt backups.

Audit logging records who called the API. If `--audit-policy-file` is omitted, no events are logged. Levels are None, Metadata, Request, and RequestResponse. Store audit logs off the control-plane node.

NetworkPolicy from part 64 still belongs here. It limits which Pods can talk. It does not authenticate the API, and it does not encrypt traffic.

## CIS Benchmark and kube-bench

The CIS Kubernetes Benchmark is a consensus list of secure configuration checks. On 1 January 2027 CIS listed Kubernetes `2.1.0`, plus provider benchmarks for AKS, EKS, GKE, and others at the same 2.1.0 line. Managed clusters should use the provider benchmark that matches the product.

kube-bench runs the CIS checks as closely as it can. Tests live in YAML. By default kube-bench picks a test set from the Kubernetes version on the machine. There is no one-to-one mapping between every Kubernetes release and every benchmark release. kube-bench `v0.17.0` shipped a `cis-2.0` config and did not ship `cis-2.1`. Its platform table mapped Kubernetes 1.34 and 1.35 to CIS 2.0. A Job on kind 1.37 still printed control-plane findings.

kube-bench needs the host PID namespace and host config paths, so it often runs as a Job. Download the Job manifest that matches the release, then apply it:

```bash
curl -fsSL -o job.yaml https://raw.githubusercontent.com/aquasecurity/kube-bench/v0.17.0/job.yaml
kubectl apply -f job.yaml
kubectl logs -l job-name=kube-bench
```

On kind 1.37 the `v0.17.0` Job log started with `1 Control Plane Security Configuration`. The README sample still showed an older `Master Node Security Configuration` heading. Results are PASS, FAIL, WARN, or INFO. A FAIL is a finding. It is not an automatic fix. Match the benchmark and kube-bench versions to the cluster, then decide which findings you will remediate.

![CIS lists checks. kube-bench runs them on a node and prints PASS, FAIL, WARN, or INFO.](/diagrams/k8s-from-zero-69-security-threat-model/benchmark-report-flow.svg)

Provider-managed control planes hide some master checks. Use the AKS, EKS, or GKE benchmark for those clusters. A kubeadm report on a managed control plane will miss or mis-score checks you cannot change.

## From model to later lessons

This threat model points at later controls: Pod `securityContext`, Pod Security Admission, and RBAC least privilege. NetworkPolicy, image scanning, and secret handling stay in force the whole time.

Write the threat model down before you buy a scanner. A scanner without a model produces a pile of findings and no owner.

## Optional kube-bench lab

This lab needs a cluster and the kube-bench Job manifest. The `v0.17.0` Job ran on kind here. The Job reads host files, so treat it as a privileged diagnostic.

1. Apply the kube-bench Job that matches your cluster type.
2. Wait for the Pod to complete.
3. Read the logs and list every FAIL.
4. For each FAIL, name the owner: cloud, cluster, container, or code.
5. Delete the Job when you finish.

## What to remember

- Map cloud, cluster, container, and code as nested layers. A weak outer layer undoes inner controls.
- Protect the API, etcd, kubelets, metadata, and RBAC. Enable audit logs.
- CIS Kubernetes Benchmark 2.1.0 lists checks. Use the provider benchmark on managed clusters.
- kube-bench runs those checks. A FAIL is a finding. kube-bench 0.17.0 did not ship a CIS 2.1 config. Match versions before you trust the report.
