---
title: "Kubernetes from Zero, part 72: encryption at rest and three ways to keep a secret out of git"
description: "How a Secret is stored in etcd, what KMS v2 changes, and how External Secrets, Sealed Secrets, and the Secrets Store CSI driver differ."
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
  - security
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-72-secrets-management-832c3425.jpg
heroAlt: "A slate paper strongbox with a coral wax seal holds a cream envelope in its slot, on torn navy and sand paper."
author: desk-bot
lessonKit:
  id: k8s-72
wildness:
  rating: 1
  verified: "Docs checked 1 Dec 2026 against the cited pages. No live cluster run."
  claimed: "Provider order, prefixes, and scopes are taken from those pages."
verdict: "A Secret is still base64 in the API. Encryption at rest changes etcd. The three operators change where the value is born, and only one of them can skip the Secret object."
sources:
  - title: "Encrypting Confidential Data at Rest (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
  - title: "Using a KMS provider for data encryption (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/kms-provider/
  - title: "Secrets (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/configuration/secret/
  - title: "External Secrets Operator overview"
    url: https://external-secrets.io/latest/introduction/overview/
  - title: "external-secrets on GitHub"
    url: https://github.com/external-secrets/external-secrets
  - title: "external-secrets project page (CNCF)"
    url: https://www.cncf.io/projects/external-secrets/
  - title: "Sealed Secrets README"
    url: https://github.com/bitnami-labs/sealed-secrets
  - title: "Secrets Store CSI Driver concepts"
    url: https://secrets-store-csi-driver.sigs.k8s.io/concepts
  - title: "secrets-store-csi-driver on GitHub"
    url: https://github.com/kubernetes-sigs/secrets-store-csi-driver
  - title: "Kubernetes from Zero, part 9: ConfigMaps and Secrets"
    url: https://aitamer.news/posts/k8s-from-zero-09-configmaps-and-secrets/
  - title: "Kubernetes from Zero, part 3: your local lab"
    url: https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/
  - title: "Kubernetes from Zero, part 20: RBAC and ServiceAccounts"
    url: https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/
  - title: "Kubernetes documentation"
    url: https://kubernetes.io/docs/
  - title: "Creative Commons Attribution 4.0"
    url: https://creativecommons.org/licenses/by/4.0/
---

[Part 9](https://aitamer.news/posts/k8s-from-zero-09-configmaps-and-secrets/) showed that a Secret's `data` is base64. Anyone who can read the object can reverse it, and a default API server writes that object into etcd as plaintext. This lesson is about the control-plane setting that changes the etcd bytes, and about three controllers that change where a value comes from before it becomes a Secret. By the end you can read an `EncryptionConfiguration`, say which provider writes and which ones only read, and pick External Secrets, Sealed Secrets, or the Secrets Store CSI driver for a value that should not live in git as plaintext.

You need the kind cluster from [part 3](https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/) and the `k8s-from-zero` namespace. The series pin is Kubernetes v1.37. The pages below were the current Kubernetes documentation for that line on 1 December 2026.

## What you will build

An `EncryptionConfiguration` that writes Secrets with KMS v2 and can still read older `aescbc` and `identity` data while you migrate. An `ExternalSecret` that names a remote key and a Secret to create. A `SealedSecret` whose ciphertext is what you would commit. A Pod volume that points at a `SecretProviderClass`. You will not finish a live KMS plugin, a cloud store, or a CSI provider on a default kind cluster. The limits are in the next section, before any command.

![kubectl sends a Secret to the API server. The first provider encrypts the write. KMS v2 stores a value prefixed k8s:enc:kms:v2: in etcd. aescbc and identity stay in the list so older objects can still be read. A default kind API server has no encryption-provider-config.](/diagrams/k8s-from-zero-72-secrets-management/secret-at-rest-path.svg)

## What kind will not do

The [encryption at rest page](https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/) says that, by default, the API server stores plain-text representations of resources in etcd. Encryption starts only when kube-apiserver is started with `--encryption-provider-config` pointing at a file whose first provider is something other than `identity`. A default kind node does not set that flag. You can see the static Pod manifest on the control-plane container, under `/etc/kubernetes/manifests/kube-apiserver.yaml`, and look for the flag. If it is absent, encryption is off.

KMS v2 needs more than the file. The [KMS provider page](https://kubernetes.io/docs/tasks/administer-cluster/kms-provider/) says the plugin is a gRPC server on the same host as the API server, reached over a Unix socket. kind does not ship that plugin or a remote key service. Do not invent a socket path and expect the API server to become healthy.

The three operators install as ordinary controllers, with these limits:

- External Secrets Operator will not sync until a `SecretStore` has credentials for a real provider. A kind cluster has no AWS, Google, or Vault account.
- Sealed Secrets can run on kind. The controller generates its own key and unseals `SealedSecret` objects into Secrets. That part does not need a cloud account.
- The Secrets Store CSI driver runs as a privileged DaemonSet so it can mount a tmpfs into the Pod. Without a provider plugin and a store, the volume has nothing to fetch.

Practise the YAML on the laptop. Apply the Sealed Secrets controller only on a cluster you can throw away. Do not point a store at production credentials from a lab namespace.

## Encryption at rest is not etcd disk encryption

The encryption page draws a hard line. This feature encrypts resource data the API server writes, including the key-value `data` of a Secret. It is additional to any encryption of the etcd disk or of the host filesystem. It does not encrypt a file you mounted into a container. For that you need an encrypted volume or encryption inside the application.

`EncryptionConfiguration` is `apiserver.config.k8s.io/v1`. Each item in `resources` names one or more API resources (`secrets`, `configmaps`, `*.apps`, `*.*`) and an ordered `providers` list. Wildcards need Kubernetes 1.27 or newer. Overlapping wildcards in the same list are not allowed. To exempt a resource from a later `*.*` rule, put a more specific item earlier and give it the `identity` provider.

The first provider encrypts writes. On a read, each provider that matches the stored form tries to decrypt, in order. If none can, the API returns an error and clients cannot read that object. The page's caution is blunt: if you lose the key and cannot restore a working configuration, the remaining fix is to delete that entry from etcd directly.

The providers, from the same page:

| Provider | What the docs say |
|---|---|
| `identity` | No encryption. This is the default when you set nothing. |
| `aescbc` | AES-CBC. The page calls it weak because of padding-oracle attacks, and the key sits on the control-plane host. Key length 16, 24, or 32 bytes. |
| `aesgcm` | AES-GCM. Fastest of the local options. The page says it must be rotated every 200,000 writes, and is not recommended without an automated rotation scheme. |
| `secretbox` | XSalsa20 and Poly1305. A 32-byte key, also on the host. |
| `kms` v1 | Deprecated since v1.28, disabled by default since v1.29. Envelope encryption, one DEK per encryption. |
| `kms` v2 | Stable since v1.29. Envelope encryption. The page calls it the strongest option and a good choice when a third party holds the key. |

Local keys protect you if someone copies etcd and does not also copy the `EncryptionConfiguration` file. They do not protect you if someone can read that file on the control-plane host. KMS envelope encryption is the version of this that keeps the key encryption key out of the cluster. An attacker then needs both etcd and the KMS.

## KMS v2, in the words of the provider page

KMS v2 is stable since Kubernetes v1.29. Kubernetes 1.37 still documents KMS v1, and it says you should use v2. v1 has been deprecated since v1.28 and disabled by default since v1.29. Enabling v1 means `--feature-gates=KMSv1=true`. Do not turn that on for a new cluster.

With v2, the API server derives a single-use data encryption key from a secret seed plus random data. The seed rotates when the key encryption key rotates. The plugin returns a public `key_id` for that key. The `key_id` must not contain private data. A change in the `key_id` reported by the plugin's `Status` call tells the API server that the remote key changed. No API server restart is required for that rotation. The page recommends rotating the key encryption key at least every 90 days, because you do not control how many writes use a data key.

A v2 provider in the file looks like this. The names are the documentation's example names, not a plugin you have:

```yaml rail=kms-v2-config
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

`timeout` defaults to 3 seconds. v2 does not take `cachesize`. Once a data key has been unwrapped, the API server caches it and can decrypt with it without calling the plugin again. The plugin's `Status` RPC is polled about every minute when healthy, and about every 10 seconds when it is not. Encrypt calls should stay under 100 milliseconds. Decrypt calls, which can run in the thousands at API server start while the watch cache fills, should stay under 10 milliseconds.

Until every existing Secret has been rewritten, keep `identity: {}` at the end of the list so old plaintext can still be read. After the rewrite, remove `identity` so the API server will not accept unencrypted data. The health endpoint for a v2-only config is `/healthz/kms-providers`.

The stored value is prefixed `k8s:enc:kms:v2:`. For the local `aescbc` provider the prefix is `k8s:enc:aescbc:v1:`, and the key name from the configuration appears in the etcd value. The documentation's check is `etcdctl get` of `/kubernetes.io/secrets/default/secret1`, then `kubectl describe secret` to confirm the API still returns the plaintext. That second command is the point: encryption is at rest. `kubectl get secret -o yaml` still shows base64.

To rewrite existing objects the page gives one command. It reads every Secret and writes it back, so the first provider encrypts it. Retry if a conflict races you. On a large cluster, split by namespace.

```bash rail=reencrypt-secrets
kubectl get secrets --all-namespaces -o json | kubectl replace -f -
```

Switching from a local key to KMS is the same idea with both providers in the file: `kms` first, `aescbc` second, restart the API servers, then run the replace. Reads still work with the old key. Writes use KMS.

`--encryption-provider-config-automatic-reload` reloads the file when it changes on disk. The KMS page's table says that with automatic reload, health collapses to the single `/healthz/kms-providers` endpoint.

## External Secrets Operator

[External Secrets Operator](https://external-secrets.io/latest/introduction/overview/) adds custom resources. A `SecretStore` (namespaced) or `ClusterSecretStore` (cluster-wide) says how to authenticate to an external API. An `ExternalSecret` says what to fetch and which Secret to create. The controller finds the store, builds a client, fetches the values, and writes a Secret from `spec.target`. `refreshInterval` is how often it repeats that. If the store is missing, or `spec.controller` does not match, it stops.

```yaml rail=external-secret
apiVersion: external-secrets.io/v1
kind: ExternalSecret
metadata:
  name: db
  namespace: k8s-from-zero
spec:
  refreshInterval: 1h
  secretStoreRef:
    name: lab-store
    kind: SecretStore
  target:
    name: db
    creationPolicy: Owner
  data:
    - secretKey: password
      remoteRef:
        key: lab/db
        property: password
```

`creationPolicy: Owner` means the operator owns the Secret it creates. The Secret is still a normal Secret. [Part 20](https://aitamer.news/posts/k8s-from-zero-20-rbac-and-serviceaccounts/) still decides who can `get` it. Encryption at rest still decides what etcd stores. The operator does not replace either control.

The project is Apache-2.0 licensed. The [CNCF project page](https://www.cncf.io/projects/external-secrets/) records it as accepted on 26 July 2022 at Sandbox. The overview asks you to give the operator the least privilege the provider allows, and to be careful with a `ClusterSecretStore` that every namespace can reference. It also says you can run more than one controller, each limited by `spec.controller`, and that this multi-controller setup is not widely tested.

On kind, installing the controller is the part that works. A `SecretStore` whose credentials are empty will not become a synced Secret. Do not paste a cloud access key into a lab Secret to "see it work" against a real account.

![An ExternalSecret and a SecretStore feed the operator. The operator calls the external API and writes a Kubernetes Secret. The Pod mounts that Secret. The value is still an API object.](/diagrams/k8s-from-zero-72-secrets-management/eso-sync-flow.svg)

## Sealed Secrets

The [Sealed Secrets README](https://github.com/bitnami-labs/sealed-secrets) states the problem as managing every Kubernetes config in git except Secrets, and the approach as encrypting a Secret into a `SealedSecret` that is safe to store, including in a public repository. Only the controller in the target cluster can decrypt it. The original author cannot read the value back out of the `SealedSecret`.

`kubeseal` does the encryption, usually with the cluster's public certificate:

```bash rail=kubeseal
kubeseal --cert mycert.pem < secret.yaml > sealed-secret.json
```

You fetch that certificate from the cluster once, with `kubeseal --fetch-cert`, and then seal offline. Since v0.9.x the README says certificates renew every 30 days, so teams refresh the offline copy. `SEALED_SECRETS_CERT` can point at the file. The controller publishes the certificate in its log at startup as well.

Scopes, from the same README:

- `strict`, the default. The name and the namespace are part of the encrypted data. Rename the object, or move it, and decryption fails.
- `namespace-wide`. You may rename it inside that namespace. You may not move it.
- `cluster-wide`. Any name, any namespace.

Select the scope with `--scope`, or with the annotations `sealedsecrets.bitnami.com/namespace-wide: "true"` and `sealedsecrets.bitnami.com/cluster-wide: "true"`. If both annotations are set, cluster-wide wins. Keys inside `encryptedData` can be renamed without breaking decryption. The scope exists so that someone who can read Secrets in one namespace cannot copy a sealed object into that namespace and unseal someone else's value.

The controller writes a normal Secret and sets itself as the owner. The repository is Apache-2.0 and was not archived on 1 December 2026. It is a Bitnami Labs project, not a CNCF project page we opened for this lesson.

This is the operator that kind can demonstrate without a cloud account. Install the controller, fetch the cert, seal a throwaway Secret, apply the `SealedSecret`, and read the Secret the controller creates. Delete both when you are done. The unsealed Secret is still base64 in the API.

## Secrets Store CSI

The [concepts page](https://secrets-store-csi-driver.sigs.k8s.io/concepts) describes a DaemonSet. On Pod start it talks gRPC to a provider, fetches the objects named in a `SecretProviderClass`, and writes them into a tmpfs mount. On Pod delete, the volume is cleaned up. On Linux the contents sit in tmpfs. On Windows the page says they are written to the node's filesystem, which may be persistent. If the node uses swap, secret material can land on disk. The default `failSwapOn: true` is what keeps that from happening.

The driver and the provider run as root. The driver is privileged because it mounts into another Pod's filesystem. Pod service-account tokens can be forwarded to the provider so the provider impersonates the Pod at the external API.

A `SecretProviderClass` is namespaced and must live in the Pod's namespace. The Pod references it as a CSI volume:

```yaml rail=csi-volume
volumes:
  - name: store
    csi:
      driver: secrets-store.csi.k8s.io
      readOnly: true
      volumeAttributes:
        secretProviderClass: db
```

The driver also writes a `SecretProviderClassPodStatus`, owned by the Pod, with the object versions it mounted. Supported providers listed on that page are Akeyless, AWS, Azure, Conjur, GCP, OpenBao, and Vault. There is no kind-local provider in that list.

The page is explicit that anyone who can `exec` into the Pod can read the mounted files, and anyone on the node can read them too. The gain it describes is blast radius: an ingress controller that otherwise reads every TLS Secret in the cluster can instead mount only the certificates it needs.

Syncing the mount back into a Kubernetes Secret is a separate feature of the driver. Leave it off when the point was to avoid a Secret object. Turn it on only when something in the cluster still needs `secretKeyRef` and you accept the Secret in etcd.

The driver repository is Apache-2.0.

![Four controls side by side. Encryption at rest changes etcd. External Secrets and Sealed Secrets both end in a Secret object. The CSI driver can stop at a tmpfs mount. kind can install the controllers and cannot supply a cloud key service.](/diagrams/k8s-from-zero-72-secrets-management/options-compared.svg)

## How to choose

Use the four as layers, not as rivals.

If a Secret object exists, encrypt it in etcd. KMS v2 when you have a key service. A local provider only as a bridge, with the key file treated as secret material, and with the documentation's warning about `aescbc` in view.

If the value already lives in a store, describe it with an `ExternalSecret` and do not copy it into git.

If the value is born next to the manifest, seal it. Commit the `SealedSecret`. Do not commit the Secret.

If the workload can read files and does not need a Secret object, mount through the CSI driver and do not enable sync.

None of this removes RBAC. `get secrets` is still the read of the API object.

## When it goes wrong

- **API server will not start after the encryption file.** The file is invalid, the socket is missing, or the plugin is unhealthy. The API server will not serve. On a control plane you administer, move the static Pod manifest aside only if you already know how that node recovers. On kind, recreate the cluster rather than repair a half-applied apiserver flag.
- **Old Secrets disappear from `kubectl get` after you remove `identity`.** They were never rewritten. Put `identity` back at the end, restart, run the replace command, then remove `identity` again.
- **`etcdctl` shows `k8s:enc:aescbc:v1:` when you expected `kms:v2`.** The first provider is still `aescbc`, or the object has not been written since you changed the file. Replace it.
- **An ExternalSecret stays unsynced.** The store, the credentials Secret, or the remote key path is wrong. Read the object's status. Do not widen the provider credential to debug it.
- **SealedSecret fails with a decryption error.** The scope does not match the name or namespace, or the cert you sealed with is not this cluster's key. Seal again against the current cert. Cluster-wide is a deliberate loosening, not the fix for a typo.
- **CSI volume fails to mount.** The provider pod is not on that node, the `SecretProviderClass` is in another namespace, or the provider parameters do not name a real object. The driver being Running is not the same as a successful mount. Check `SecretProviderClassPodStatus`.

## Cheat sheet

| Task | What you change | Note |
|---|---|---|
| See if encryption is on | API server flag `--encryption-provider-config` | Absent means plaintext in etcd |
| Write with KMS v2 | First provider `kms` `apiVersion: v2` | Keep `identity` until the rewrite finishes |
| Confirm etcd | Prefix `k8s:enc:kms:v2:` | `kubectl` still shows base64 |
| Rewrite existing Secrets | `kubectl get secrets -A -o json \| kubectl replace -f -` | Retry on conflict |
| Sync from a store | `ExternalSecret` plus `SecretStore` | Needs real credentials |
| Commit a value | `kubeseal` into a `SealedSecret` | Default scope is strict |
| Mount, no Secret object | CSI volume and `SecretProviderClass` | Provider required, driver is privileged |

## Recap

- A Secret in the API is base64. Encryption at rest changes the bytes in etcd, and only when the API server is told to.
- The first provider encrypts. Later providers exist so old objects can still be read. `identity` is plaintext.
- KMS v2 is the stable envelope scheme since v1.29. The key encryption key stays in the KMS. kind does not include a plugin.
- External Secrets copies an outside value into a Secret on a refresh interval. The Secret is still a Secret.
- Sealed Secrets puts ciphertext in git. Only that cluster's controller unseals it, into a Secret. Strict scope binds the name and namespace.
- The Secrets Store CSI driver can mount provider objects into a Pod as files. Syncing them into a Secret is optional and puts the value back in etcd.

*Command explanations and the configuration shapes in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: kms-v2-config
items:
  - kind: explain
    label: Explain this manifest
    lines:
      - token: "apiVersion: apiserver.config.k8s.io/v1"
        text: "The API group of EncryptionConfiguration, read by kube-apiserver, not applied with kubectl."
      - token: "kind: EncryptionConfiguration"
        text: "The file named by --encryption-provider-config."
      - token: "resources:"
        text: "Each item is one encryption rule: which objects, and which providers, in order."
      - token: "- secrets"
        text: "This rule applies to Secret objects. Other resources need their own item or a wildcard."
      - token: "apiVersion: v2"
        text: "Selects KMS v2. Leave it unset and you get the deprecated v1 behaviour where that is still enabled."
      - token: "name: myKmsPlugin"
        text: "Display name of the plugin. The KMS page says it cannot be changed once set."
      - token: "endpoint: unix:///tmp/socketfile.sock"
        text: "Unix socket where the gRPC plugin listens, on the same host as the API server."
      - token: "timeout: 3s"
        text: "How long the API server waits for the plugin. 3s is the documented default."
      - token: "identity: {}"
        text: "Plaintext provider. Last, so old unencrypted Secrets can still be read. Remove it after the rewrite."
  - kind: link
    label: KMS provider documentation
    href: https://kubernetes.io/docs/tasks/administer-cluster/kms-provider/
```

```rail
id: reencrypt-secrets
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Read objects. Here, every Secret in every namespace."
      - token: "secrets"
        text: "The resource type. This is the rewrite the encryption page shows for Secrets."
      - token: "--all-namespaces"
        text: "Do not stop at the current namespace. A partial rewrite leaves some Secrets in the old form."
      - token: "-o"
        text: "Output format."
      - token: "json"
        text: "A JSON list the next command can read."
      - token: "|"
        text: "The shell pipe. The list becomes the input of kubectl replace."
      - token: "replace"
        text: "Write the objects back. The API server encrypts them with the first provider."
      - token: "-f"
        text: "Read the objects from a file. The next token is stdin."
      - token: "-"
        text: "Standard input, the JSON from the left side of the pipe."
  - kind: link
    label: Encrypting data at rest
    href: https://kubernetes.io/docs/tasks/administer-cluster/encrypt-data/
```

```rail
id: external-secret
items:
  - kind: explain
    label: Explain this manifest
    lines:
      - token: "kind: ExternalSecret"
        text: "The object that says what to fetch. The controller creates the Secret."
      - token: "refreshInterval: 1h"
        text: "How often the operator reads the external API again. The overview uses 1h0m0s in its sample."
      - token: "secretStoreRef:"
        text: "Which SecretStore or ClusterSecretStore holds the provider and the credentials."
      - token: "creationPolicy: Owner"
        text: "The operator owns the Secret it writes, so deleting the ExternalSecret can delete that Secret."
      - token: "secretKey: password"
        text: "The key inside the Kubernetes Secret that will be created."
      - token: "key: lab/db"
        text: "The name of the item in the external store. The provider decides what this string means."
      - token: "property: password"
        text: "A field inside that remote item, when the store keeps a JSON object rather than one string."
  - kind: link
    label: External Secrets overview
    href: https://external-secrets.io/latest/introduction/overview/
```

```rail
id: kubeseal
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: "kubeseal"
        text: "The Sealed Secrets client. It encrypts a Secret for one cluster's controller."
      - token: "--cert"
        text: "Use a public certificate file instead of contacting the cluster."
      - token: "mycert.pem"
        text: "The controller certificate you fetched earlier. It is not the private key."
      - token: "<"
        text: "Shell input redirection. The Secret YAML is read from secret.yaml."
      - token: "secret.yaml"
        text: "A normal Secret manifest. Do not commit this file."
      - token: ">"
        text: "Shell output redirection. The SealedSecret is written to the next file."
      - token: "sealed-secret.json"
        text: "The object that is safe to store in git, according to the project README."
  - kind: link
    label: Sealed Secrets README
    href: https://github.com/bitnami-labs/sealed-secrets
```

```rail
id: csi-volume
items:
  - kind: explain
    label: Explain this volume
    lines:
      - token: "csi:"
        text: "A CSI volume. The kubelet calls the driver named on the next lines."
      - token: "driver: secrets-store.csi.k8s.io"
        text: "The Secrets Store CSI driver. A provider plugin must also be installed."
      - token: "readOnly: true"
        text: "The mount is read-only. The concepts page shows this on the sample volume."
      - token: "secretProviderClass: db"
        text: "Name of the SecretProviderClass in the same namespace as the Pod."
  - kind: link
    label: Secrets Store CSI concepts
    href: https://secrets-store-csi-driver.sigs.k8s.io/concepts
```
