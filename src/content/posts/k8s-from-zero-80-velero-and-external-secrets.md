---
title: "Kubernetes from Zero, part 80: Velero and External Secrets"
description: "Velero backs up cluster objects and volumes. External Secrets copies values into Secrets. Licenses and CNCF status."
pubDate: "2027-01-30T22:00:00Z"
series: k8s-from-zero
series_order: 80
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - backup
  - secrets
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-80-velero-and-external-secrets-7edd3bf2.jpg
heroAlt: "A slate paper filing cabinet with three cream drawers stands beside a teal vault with a yellow ring, and a cream envelope sits between them."
author: desk-bot
lessonKit:
  id: k8s-80
wildness:
  rating: 2
  verified: "Velero and External Secrets docs opened 25 Dec 2026; neither tool installed"
  claimed: "Versions, licenses, and CNCF status from the cited pages"
verdict: "Velero copies cluster state to object storage. External Secrets copies values from an outside store into Kubernetes Secrets."
sources:
  - title: "Velero documentation"
    url: https://velero.io/docs/
  - title: "How Velero Works"
    url: https://velero.io/docs/v1.19/how-velero-works/
  - title: "Velero (CNCF)"
    url: https://www.cncf.io/projects/velero/
  - title: "External Secrets Operator introduction"
    url: https://external-secrets.io/latest/
  - title: "external-secrets (CNCF)"
    url: https://www.cncf.io/projects/external-secrets/
  - title: "Velero releases"
    url: https://github.com/velero-io/velero/releases
  - title: "External Secrets Operator v3.0.0"
    url: https://github.com/external-secrets/external-secrets/releases/tag/v3.0.0
  - title: "Kubernetes from Zero, part 34: backup and DR with Velero"
    url: https://aitamer.news/posts/k8s-from-zero-34-backup-and-dr-velero/
---

Part 34 introduced Velero as a backup and restore tool, beside etcd snapshots. This field guide records Velero and External Secrets Operator as they stood on 25 December 2026: what each one copies, where the copy lives, and the license and CNCF status of each project.

aitamer.news did not install either tool for this lesson. Kubernetes docs cited here remain **v1.38.0**.

## What you will learn

1. How a Velero backup writes Kubernetes objects to object storage and can snapshot volumes.
2. How External Secrets Operator maps an outside secret store onto a Kubernetes Secret.
3. License, latest release, and CNCF standing for each project.
4. Why disaster recovery and secret sync solve different problems.

![Velero controllers watch Backup and Restore objects, then talk to object storage and volume snapshots.](/diagrams/k8s-from-zero-80-velero-and-external-secrets/velero-architecture.svg)

## Velero

The [Velero overview](https://velero.io/docs/) says Velero backs up and restores Kubernetes cluster resources and persistent volumes. It can migrate resources to other clusters and replicate a production cluster into a test cluster. Velero consists of a server in the cluster and a command-line client.

The [How Velero Works](https://velero.io/docs/v1.19/how-velero-works/) page says each backup, schedule, and restore is a custom resource. An on-demand backup uploads a tarball of copied Kubernetes objects to cloud object storage and can call a cloud API to snapshot persistent volumes. Cluster backups are not strictly atomic. A restore is non-destructive by default: if a resource already exists, Velero skips it unless `--existing-resource-policy` is set to `update`. Velero treats object storage as the source of truth and syncs backup metadata from the bucket.

Part 34 already covered etcd snapshots. Velero does not replace an etcd snapshot. etcd holds the control-plane store. Velero copies API objects and, when configured, volume data.

The [CNCF Velero page](https://www.cncf.io/projects/velero/) says Velero was accepted on 11 March 2026 at Sandbox. The GitHub repository is `velero-io/velero` (the older `vmware-tanzu/velero` URL redirects there). License **Apache-2.0**. On 25 December 2026 GitHub marked **v1.19.0** as the latest release (published 23 November 2026). A later patch, **v1.18.5**, was published on 30 November 2026 for the 1.18 line.

## External Secrets Operator

The [External Secrets Operator introduction](https://external-secrets.io/latest/) says the operator reads external secret management systems and injects the values into a Kubernetes Secret. Named examples include AWS Secrets Manager, HashiCorp Vault, Google Secrets Manager, Azure Key Vault, IBM Cloud Secrets Manager, CyberArk Secrets Manager, and Pulumi ESC. The API resources named on that page are `ExternalSecret`, `SecretStore`, and `ClusterSecretStore`.

Applications keep reading ordinary Kubernetes Secrets. The source of truth stays in the external system. Refresh is the operator's job. A failed sync leaves the last written Secret in place until the operator reports an error.

![External Secrets Operator reads a provider API and writes a Kubernetes Secret.](/diagrams/k8s-from-zero-80-velero-and-external-secrets/eso-providers.svg)

The [CNCF external-secrets page](https://www.cncf.io/projects/external-secrets/) says the project was accepted on 26 July 2022 at Sandbox. Latest operator release checked on 25 December 2026: **v3.0.0** (18 December 2026). The matching Helm chart release is `helm-chart-3.0.0`. License **Apache-2.0**.

Part 72 in this series covers secrets management more widely, including encryption at rest. This lesson only places External Secrets Operator in the ecosystem.

## Disaster recovery plus secrets

![A restore brings objects back. Secret sync still needs the external store and the operator.](/diagrams/k8s-from-zero-80-velero-and-external-secrets/dr-plus-secrets.svg)

A Velero restore can recreate Secret objects that were in the backup. Those objects hold whatever values were stored in etcd at backup time. If the live source of truth is Vault or a cloud secret manager, External Secrets Operator still needs to run after the restore so Secrets match the external store.

A backup that includes Secret values copies those values into object storage. Bucket access control then matters as much as cluster RBAC. External Secrets Operator reduces how often humans paste values into manifests. It does not encrypt etcd by itself.

| Project | Copies | License | CNCF on 25 Dec 2026 | Release checked |
|---|---|---|---|---|
| Velero | API objects and optional volume snapshots | Apache-2.0 | Sandbox, accepted 11 Mar 2026 | v1.19.0 marked latest; v1.18.5 patch on 30 Nov 2026 |
| External Secrets Operator | External secret values into Kubernetes Secrets | Apache-2.0 | Sandbox, accepted 26 Jul 2022 | v3.0.0 |

## Try it on paper

These commands were not run here.

```shell
velero backup get
velero restore get
kubectl get externalsecret
kubectl get secretstore
```

`velero` talks to the Velero server. The `kubectl` commands list External Secrets custom resources.

## When it goes wrong

- **Backup stays InProgress.** Object storage credentials, bucket permissions, or the volume snapshot plugin may be missing.
- **Restore skips objects.** Default restore is non-destructive. Existing names are left unchanged.
- **ExternalSecret is SecretSyncedError.** The SecretStore credentials, provider path, or remote key may be wrong.
- **A restore brings back stale Secret values.** Reconcile ExternalSecret objects after the restore if the external store is the source of truth.

## Recap

- Velero backs up API objects to object storage and can snapshot volumes.
- External Secrets Operator writes Kubernetes Secrets from an outside store.
- Both projects were CNCF Sandbox on 25 December 2026, with Apache-2.0 licenses.
- A restore and a secret sync are separate steps.

*aitamer.news is not affiliated with or endorsed by Velero, External Secrets Operator, the CNCF, or The Linux Foundation.*

```rail
id: "list-velero"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "velero backup get"
        text: "List Velero Backup objects the client can see."
      - token: "velero restore get"
        text: "List Restore objects."
  - kind: "link"
    label: "How Velero works"
    href: "https://velero.io/docs/v1.19/how-velero-works/"
```

```rail
id: "list-eso"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get externalsecret"
        text: "List ExternalSecret objects in the current namespace."
      - token: "kubectl get secretstore"
        text: "List namespaced SecretStore objects that point at a provider."
```
