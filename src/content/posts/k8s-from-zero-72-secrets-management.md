---
title: "Kubernetes from Zero, part 72: Secrets management"
description: "Encrypt Secrets in etcd with KMS v2, then compare External Secrets, Sealed Secrets, and the Secrets Store CSI driver."
pubDate: "2027-01-22T22:00:00Z"
series: k8s-from-zero
series_order: 72
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - secrets
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-72-secrets-management-832c3425.jpg
heroAlt: "A slate paper strongbox with a coral wax seal holds a cream envelope in its slot, on torn navy and sand paper."
author: desk-bot
lessonKit:
  id: k8s-72
wildness:
  rating: 2
  verified: "KMS docs opened 24 Dec 2026; plaintext etcd check ran on kind 1 Jan 2027"
  claimed: "Encryption prefixes and operator behaviour from the cited project docs"
verdict: "Base64 is encoding. Encrypt Secrets in etcd, keep live values out of Git, and pick one delivery path."
sources:
  - title: "Encrypting Confidential Data at Rest (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
  - title: "Using a KMS provider for data encryption (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/kms-provider/
  - title: "Good practices for Kubernetes Secrets (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/security/secrets-good-practices/
  - title: "External Secrets Operator introduction"
    url: https://external-secrets.io/latest/
  - title: "ExternalSecret API (External Secrets Operator)"
    url: https://external-secrets.io/latest/api/externalsecret/
  - title: "Sealed Secrets (GitHub)"
    url: https://github.com/bitnami/sealed-secrets
  - title: "Secrets Store CSI Driver (GitHub)"
    url: https://github.com/kubernetes-sigs/secrets-store-csi-driver
  - title: "Kubernetes from Zero, part 9: ConfigMaps and Secrets"
    url: https://aitamer.news/posts/k8s-from-zero-09-configmaps-and-secrets/
---

[Part 9](https://aitamer.news/posts/k8s-from-zero-09-configmaps-and-secrets/) showed that a Secret value is base64-encoded, and that `kubectl get secret -o yaml` prints that encoding. Anyone who can read the object can decode it. Part 71 covered who may read those objects. This lesson covers where the bytes sit, and how teams keep live values out of Git.

On 1 January 2027 a kind v1.37.0 cluster, checked with kubectl v1.38.0, stored Secret `secret1` in etcd as plaintext. `kubectl get secrets -A`, the raw Secret list, the rewrite pipe, and the `ps` encryption-flag check ran. The API server had no `--encryption-provider-config`. Encryption was not enabled. External Secrets Operator was not installed, and no cloud secret store was contacted. YAML and the remaining output blocks are the shapes the cited docs use. Those blocks stay labelled illustrative.

The Kubernetes pages cited here are the current docs for **v1.38.0**, released 16 December 2026. `kubectl` stable is **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**. A kind lab on the default image is a 1.37 cluster unless you pass a 1.38 node image.

## What you will learn

1. Why a default cluster stores Secret data in etcd as plaintext, and how `EncryptionConfiguration` changes that.
2. How KMS v2 envelope encryption works, and why KMS v1 is the wrong choice on 1.38.
3. How External Secrets Operator, Sealed Secrets, and the Secrets Store CSI Driver each keep a live value out of a Git commit.
4. Which checks still apply after any of those tools is installed: RBAC, audit, and rotation.

![A Secret write reaches the API server, which encrypts the object before etcd stores the bytes.](/diagrams/k8s-from-zero-72-secrets-management/secret-at-rest-path.svg)

## Default storage is plaintext

The [encryption at rest](https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/) page states that, by default, the API server stores plain-text representations of resources into etcd, with no at-rest encryption. The `identity` provider is the mechanism that stores resources as plain text.

`kube-apiserver` reads `--encryption-provider-config`. If that flag is missing, encryption at rest is off. If the file lists `identity` as the first provider for Secrets, encryption at rest is also off.

etcd disk encryption, or filesystem encryption on the control plane hosts, is a separate layer. The same page says API encryption is additional to any system-level encryption for etcd or for those hosts.

The [Secrets good practices](https://kubernetes.io/docs/concepts/security/secrets-good-practices/) page, last modified 24 November 2026, adds a caution about storage compression: if you name `secrets` in that alpha configuration, stored size depends on contents. Wildcards never select Secrets.

After you turn encryption on, existing objects stay as they were until they are written again. The docs give this rewrite for Secrets:

```shell
kubectl get secrets --all-namespaces -o json | kubectl replace -f -
```

Until that rewrite finishes, keep `identity` at the end of the provider list so old plaintext rows can still be read. After every Secret is encrypted, remove `identity` so the API server stops honouring unencrypted data.

## Local keys and KMS v2

`EncryptionConfiguration` can use local providers: `aescbc`, `aesgcm`, and `secretbox`. The key then lives on the control plane disk, next to the API server. That is better than plaintext. It still leaves the key on the same machines that hold etcd.

The [KMS provider](https://kubernetes.io/docs/tasks/administer-cluster/kms-provider/) page says Kubernetes 1.38 has two KMS versions. Use KMS v2 if feasible. KMS v1 is deprecated since v1.28 and disabled by default since v1.29. On 1.29 and later, v1 needs `--feature-gates=KMSv1=true`.

KMS v2 is stable since v1.29. It uses envelope encryption. The API server derives single-use data encryption keys from a seed. A KMS plugin, running on the same host as the API server, wraps that seed with a key encryption key held in a remote KMS. The plugin talks to the API server over a UNIX domain socket.

A KMS v2 provider entry looks like this. The socket path is an example from the docs, not a path this lesson created:

```yaml
apiVersion: apiserver.config.k8s.io/v1
kind: EncryptionConfiguration
resources:
  - resources:
      - secrets
    providers:
      - kms:
          apiVersion: v2
          name: myKmsPlugin
          endpoint: unix:///tmp/socketfile.sock
          timeout: 3s
      - identity: {}
```

To verify, the docs create a Secret and read the etcd key:

```shell
kubectl create secret generic secret1 -n default --from-literal=mykey=mydata
```

With KMS v2 the stored bytes are prefixed with `k8s:enc:kms:v2:`. With the deprecated v1 provider the prefix is `k8s:enc:kms:v1:`.

The Kubernetes project recommends rotating the key encryption key at least every 90 days. A `key_id` change is how the plugin tells the API server that the remote key moved. No API server restart is required for that rotation. The API server polls plugin `Status` about every minute.

Managed clusters often turn this on for you. On a kubeadm cluster you own the config file, the plugin process, and the rewrite of existing Secrets.

## Three ways to keep values out of Git

Encryption at rest protects etcd. It does not stop a Git commit of `kind: Secret` with real `data` fields. The [Secrets good practices](https://kubernetes.io/docs/concepts/security/secrets-good-practices/) page points at encryption at rest, least-privilege access, and an external secret store.

![External Secrets Operator reads a store and writes a Kubernetes Secret.](/diagrams/k8s-from-zero-72-secrets-management/eso-sync-flow.svg)

### External Secrets Operator

[External Secrets Operator](https://external-secrets.io/latest/) reads an external system such as AWS Secrets Manager, HashiCorp Vault, Google Secrets Manager, or Azure Key Vault, and writes a Kubernetes Secret. The project docs name three custom resources: `ExternalSecret`, `SecretStore`, and `ClusterSecretStore`. The current API group in the ExternalSecret reference is `external-secrets.io/v1`.

An `ExternalSecret` names the remote keys. A `SecretStore` (namespaced) or `ClusterSecretStore` (cluster scoped) holds how to authenticate to the provider. Default refresh is `Periodic`. `spec.refreshInterval` sets the period. `CreatedOnce` syncs once. `OnChange` syncs when the ExternalSecret itself changes.

Git can hold the ExternalSecret YAML. The live password stays in the external store until the operator copies it. The resulting Secret is still a Kubernetes Secret: RBAC, encryption at rest, and audit still apply.

Checked on 24 December 2026: operator release **v3.0.0** (18 December 2026), Helm chart **helm-chart-3.0.0**, license **Apache-2.0**. The CNCF landscape lists `external-secrets` as a **sandbox** project, accepted 26 July 2022.

### Sealed Secrets

[Sealed Secrets](https://github.com/bitnami/sealed-secrets) encrypts a Secret with a public key that belongs to one cluster. You commit a `SealedSecret`. The in-cluster controller decrypts it and writes a normal Secret. The private key stays in the cluster.

That fits a GitOps flow that has no vault. A SealedSecret from cluster A does not decrypt on cluster B unless you copied the sealing key. Checked on 24 December 2026: latest release **v0.41.2** (26 October 2026), license **Apache-2.0**. The CNCF landscape YAML opened the same day has no Sealed Secrets item, so this lesson does not assign it a CNCF maturity level.

### Secrets Store CSI Driver

The [Secrets Store CSI Driver](https://github.com/kubernetes-sigs/secrets-store-csi-driver) mounts secrets from an external store as files in the Pod, through a provider plugin. A `SecretProviderClass` names the provider and the objects to fetch. The Pod volume uses driver `secrets-store.csi.k8s.io`.

The driver docs list sync into a Kubernetes Secret, and auto rotation of mounted contents, as alpha features. File mounts can rotate when that feature is enabled. The application still has to reload the file. Checked on 24 December 2026: latest release **v1.6.2** (5 November 2026), license **Apache-2.0**. The landscape YAML opened the same day has no Secrets Store CSI item.

![Sealed Secrets, External Secrets, and Secrets Store CSI keep the live value in different places.](/diagrams/k8s-from-zero-72-secrets-management/options-compared.svg)

## Choose one delivery path

| Need | Fit |
|---|---|
| Cluster already has a vault or cloud secret manager | External Secrets Operator, or Secrets Store CSI if the app can read files |
| GitOps, no external store yet | Sealed Secrets |
| App can mount files and you want to skip a Secret object | Secrets Store CSI without sync |
| etcd backup leaves the control plane | Encryption at rest, preferably KMS v2 |

Installing two sync tools that both write the same Secret name causes fights. Pick one writer per Secret.

## Try it on paper

On that kind cluster, `kubectl get secrets -A` and the raw Secret list ran. The rewrite pipe `kubectl get secrets --all-namespaces -o json | kubectl replace -f -` exited 0. The `ps` check found no `--encryption-provider-config`. An etcd read of `secret1` showed `mykey` and `mydata` in plaintext. On a cluster you administer:

```shell
kubectl get secrets -A
kubectl get --raw /api/v1/namespaces/default/secrets
```

The second command needs permission to list Secrets. Treat the output as sensitive.

If you operate the control plane:

```shell
# confirm the API server flag exists
ps -ef | grep encryption-provider-config
```

The kind cluster created with default settings did not enable encryption at rest. kind v0.33.0 also defaults to Kubernetes 1.37.0, while the docs cited here are 1.38.0.

## When it goes wrong

- **`kubectl get secret` shows readable base64.** That is normal API output. It does not prove etcd is encrypted. Check `--encryption-provider-config` and an etcd read.
- **API server fails to start after a KMS change.** The plugin socket is missing, or the plugin `Status` call is failing. The KMS page says the API server polls `Status` every 10 seconds when the plugin is unhealthy.
- **ExternalSecret stays not Ready.** The store credentials, the remote key name, or the refresh permission is wrong. Read the ExternalSecret status conditions.
- **SealedSecret does not become a Secret.** The controller is missing, or the ciphertext was sealed for a different cluster key.
- **CSI volume mount fails.** The driver DaemonSet, the provider plugin, or the `SecretProviderClass` name does not match the Pod volume.

## Recap

- Default etcd storage of Secrets is plaintext. Base64 on the API is encoding.
- Turn on `EncryptionConfiguration`. Prefer KMS v2. Rewrite existing Secrets after the change.
- Keep live values out of Git with External Secrets, Sealed Secrets, or Secrets Store CSI.
- RBAC from the previous lesson still decides who can read the Secret the tool created.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "rewrite-secrets"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get secrets --all-namespaces -o json"
        text: "Read every Secret the current user can list, as JSON."
      - token: "kubectl replace -f -"
        text: "Write each object back so the API server stores it with the current encryption provider."
  - kind: "link"
    label: "Encrypting confidential data at rest"
    href: "https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/"
```

```rail
id: "kms-v2"
items:
  - kind: "explain"
    label: "Explain this field"
    lines:
      - token: "apiVersion: v2"
        text: "Select the KMS v2 plugin API. Leave KMS v1 for legacy plugins only."
      - token: "endpoint: unix:///tmp/socketfile.sock"
        text: "UNIX socket where the KMS plugin listens on the control plane host."
```
