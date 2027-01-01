---
title: "Kubernetes from Zero, part 76: Cluster PKI and certificates"
description: "Map the kubeadm certificate tree, rotate kubelet client certs, renew control plane certs, and recognise expiry failures."
pubDate: "2027-01-26T22:00:00Z"
series: k8s-from-zero
series_order: 76
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - certificates
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-76-cluster-pki-and-certificates-ec76309f.jpg
heroAlt: "Three blank cream certificates hang from a slate paper branch, the rightmost one backed by a coral sheet, on navy paper."
author: desk-bot
lessonKit:
  id: k8s-76
wildness:
  rating: 2
  verified: "kubeadm cert checks and renew all ran on kind 1 Jan 2027"
  claimed: "Certificate lifetimes and renew steps from the kubeadm docs"
verdict: "Leaf certs last one year. Check residual time, renew on every control plane node, then restart the static Pods."
sources:
  - title: "Certificate Management with kubeadm (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/
  - title: "Configure Certificate Rotation for the Kubelet (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/tls/certificate-rotation/
  - title: "PKI certificates and requirements (Kubernetes)"
    url: https://kubernetes.io/docs/setup/best-practices/certificates/
  - title: "kubeadm reference"
    url: https://kubernetes.io/docs/reference/setup-tools/kubeadm/
  - title: "Kubernetes releases"
    url: https://kubernetes.io/releases/
---

Every control plane component talks TLS. kubeadm creates the certificate authorities and the leaf certificates that those components use. Leaf certificates expire after one year. A cluster left idle past that date fails in ways that look like a network outage.

On 1 January 2027 the kind v1.37.0 control plane ran `kubeadm certs check-expiration`, `openssl x509 -dates`, `kubectl get csr`, and `kubeadm certs renew all`. Leaf certificates showed residual time of 364 days. `kubectl get csr` listed an approved kubelet client request. Renew printed that the static Pods must be restarted. That restart was not confirmed. The kubeadm certificate page cited here is the current Kubernetes **v1.38.0** documentation.

## What you will learn

1. Which CAs kubeadm creates, and which leaf certificates each CA signs.
2. How kubelet client certificate rotation works, and why `kubelet.conf` is missing from `check-expiration`.
3. How to check residual time, renew certificates, and restart the static Pods.
4. What breaks when a given certificate expires.

![kubeadm creates a Kubernetes CA, an etcd CA, and a front-proxy CA, then signs component certificates from those authorities.](/diagrams/k8s-from-zero-76-cluster-pki-and-certificates/pki-tree.svg)

## Three CAs

By default kubeadm generates the certificates a cluster needs. Files live in `/etc/kubernetes/pki` unless you set another certificate directory. If a certificate and key already exist before `kubeadm init`, kubeadm does not overwrite them.

The [kubeadm certificate](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/) page lists the client certificates and the three certificate authorities:

- `ca`: the Kubernetes CA. Signs API server serving certs, the API server kubelet client cert, and admin kubeconfigs.
- `etcd-ca`: signs etcd server, peer, and client certificates.
- `front-proxy-ca`: signs the front-proxy client certificate used by the aggregation layer.

Default leaf lifetime is one year (`certificateValidityPeriod: 8760h`). Default CA lifetime is ten years (`caCertificateValidityPeriod: 87600h`). You can change those fields in kubeadm `ClusterConfiguration`.

kubeadm does not rotate or replace CA certificates out of the box. CA rotation is a manual procedure.

## Check residual time

On a control plane node:

```shell
sudo kubeadm certs check-expiration
```

Illustrative output, with the dates from the docs example:

```console
CERTIFICATE                EXPIRES                  RESIDUAL TIME   CERTIFICATE AUTHORITY   EXTERNALLY MANAGED
admin.conf                 Dec 30, 2020 23:36 UTC   364d                                    no
apiserver                  Dec 30, 2020 23:36 UTC   364d            ca                      no
apiserver-etcd-client      Dec 30, 2020 23:36 UTC   364d            etcd-ca                 no
...
CERTIFICATE AUTHORITY   EXPIRES                  RESIDUAL TIME   EXTERNALLY MANAGED
ca                      Dec 28, 2029 23:36 UTC   9y              no
```

The docs state that `kubelet.conf` is not in this list. kubeadm configures the kubelet for automatic certificate renewal, with rotatable certificates under `/var/lib/kubelet/pki`.

Run the check on every control plane node. Certificates are local files.

## Kubelet client rotation

[Kubelet certificate rotation](https://kubernetes.io/docs/tasks/tls/certificate-rotation/) is stable since v1.19. The kubelet flag `--rotate-certificates` makes the kubelet request a new client certificate as the current one approaches expiry. That request can happen at any point between 30 percent and 10 percent of the remaining lifetime.

The controller manager auto-approves kubelet client CSRs that meet the criteria, signs them for `--cluster-signing-duration`, and the kubelet writes the new certificate to disk.

Serving certificates are a separate path. kubeadm's default kubelet serving certificate is self-signed. `serverTLSBootstrap: true` makes the kubelet request a serving certificate. Those CSRs are not auto-approved by the default `kubernetes.io/kubelet-serving` signer. Someone, or a controller, must approve them.

If kubelet client rotation fails and the client certificate expires, the node goes NotReady. The repair path is on the kubeadm certificate page under kubelet client certificate rotation failure.

## Renew control plane certificates

`kubeadm upgrade apply` and `kubeadm upgrade node` renew control plane certificates by default. You can skip that with `--certificate-renewal=false`.

To renew without an upgrade:

```shell
sudo kubeadm certs renew all
```

On a replicated control plane, run the renew command on every control plane node. The command uses the CA certificate and key in `/etc/kubernetes/pki`. kubeadm cannot manage certificates signed by an external CA.

After a manual renew, restart the control plane static Pods. The docs say dynamic certificate reload is not supported for all components and certificates. Moving the manifests out of `/etc/kubernetes/manifests` and back is the usual kubeadm method. Confirm the procedure on the page for your version before you do it on a production node.

![Leaf certificates last one year. Kubelets rotate client certs. Control plane certs renew on upgrade or with kubeadm certs renew.](/diagrams/k8s-from-zero-76-cluster-pki-and-certificates/cert-rotation-timeline.svg)

## Expiry failure modes

![An expired API server certificate stops kubectl. An expired etcd client certificate stops the API server from reading etcd.](/diagrams/k8s-from-zero-76-cluster-pki-and-certificates/expiry-failure-mode.svg)

| Expired certificate | What you see |
|---|---|
| `apiserver` | kubectl and other clients fail TLS to the API |
| `apiserver-etcd-client` | API server cannot read etcd; the control plane stalls |
| `admin.conf` | that kubeconfig fails; other admin certs may still work |
| kubelet client cert, rotation failed | node NotReady |
| CA | nothing new can be signed; existing leaves keep working until they expire |

A cluster that sat unused for more than a year is a common expiry incident. Check residual time before you bring it back.

Managed control planes rotate their own API server certificates. You still watch node kubelet certificates, webhook certificates, and any certificate cert-manager issues for Ingress or Gateway listeners.

## Try it on paper

On that kind control plane, `kubeadm certs check-expiration`, the `openssl` dates, and `kubectl get csr` ran. On a kubeadm control plane you administer:

```shell
sudo kubeadm certs check-expiration
sudo openssl x509 -in /etc/kubernetes/pki/apiserver.crt -noout -dates
kubectl get csr
```

`openssl` prints the same dates `check-expiration` summarises. `kubectl get csr` shows pending kubelet serving requests if `serverTLSBootstrap` is on.

## When it goes wrong

- **`x509: certificate has expired`.** Identify which certificate from the error path, then renew on that node.
- **Renew succeeded and the API server still serves the old cert.** The static Pod was not restarted.
- **`check-expiration` fails with a missing CA key.** The node is in external CA mode, or the key was removed. kubeadm cannot renew without the key.
- **Node NotReady after a long shutdown.** The kubelet client certificate expired while the node was off, and rotation could not run.

## Recap

- kubeadm creates three CAs. Leaf certs last one year. CA certs last ten years.
- `kubeadm certs check-expiration` lists residual time. `kubelet.conf` is omitted because the kubelet rotates it.
- Renew on every control plane node, then restart the static Pods.
- Watch residual time. Expiry looks like a connection failure.

*Command explanations and quoted passages in this lesson come from or adapt the [kubeadm reference](https://kubernetes.io/docs/reference/setup-tools/kubeadm/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "check-expiration"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubeadm certs check-expiration"
        text: "Print expiry and residual time for kubeadm-managed certificates on this node."
  - kind: "link"
    label: "Certificate management with kubeadm"
    href: "https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/"
```

```rail
id: "renew-all"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubeadm certs renew all"
        text: "Renew every kubeadm-managed leaf certificate on this control plane node."
      - token: "all"
        text: "Renew each certificate. You can also renew one name, such as apiserver."
```
