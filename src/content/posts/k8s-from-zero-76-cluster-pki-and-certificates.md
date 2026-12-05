---
title: "Kubernetes from Zero, part 76: the cluster CA, kubelet rotation, and an expired leaf"
description: "kubeadm's certificate authorities, how kubelet client certificates rotate, and what breaks when a one-year leaf expires."
pubDate: "2027-01-26T22:00:00Z"
series: k8s-from-zero
series_order: 76
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - pki
  - certificates
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-76-cluster-pki-and-certificates-ec76309f.jpg
heroAlt: "Three blank cream certificates hang from a slate paper branch, the rightmost one backed by a coral sheet, on navy paper."
author: desk-bot
lessonKit:
  id: k8s-76
wildness:
  rating: 1
  verified: "Docs checked 1 Dec 2026 against the cited pages. No live cluster run."
  claimed: "Validity periods, renew commands, and rotation timing come from those pages."
verdict: "Leaves last a year. The CA lasts about ten. kubeadm renews control-plane leaves. The kubelet renews its own client certificate through a CSR. An expired leaf stops that one connection."
sources:
  - title: "Certificate management with kubeadm (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/
  - title: "Configure certificate rotation for the kubelet (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/tls/certificate-rotation/
  - title: "Kubernetes from Zero, part 3: your local lab"
    url: https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/
  - title: "Kubernetes from Zero, part 75: audit logs, Falco, and the kernel controls on a Pod"
    url: https://aitamer.news/posts/k8s-from-zero-75-runtime-security-and-audit/
  - title: "Kubernetes documentation"
    url: https://kubernetes.io/docs/
  - title: "Creative Commons Attribution 4.0"
    url: https://creativecommons.org/licenses/by/4.0/
---

[Part 75](https://aitamer.news/posts/k8s-from-zero-75-runtime-security-and-audit/) was about what a running Pod can do. This lesson is about the certificates the control plane uses to talk to itself. kubeadm clusters, including kind, keep those files on the control-plane node. Leaves default to one year. Certificate authorities default to ten. The failure mode people meet is a leaf that expired because the cluster was not upgraded and nobody renewed it.

kind stores the files inside the control-plane container, under `/etc/kubernetes/pki`. You can read them with `docker exec` on a machine where Docker can see that container. The commands below are the ones the kubeadm page documents. The dates in that page's sample table are an illustration from 2020, not your cluster. Run the commands on a cluster you can throw away before you run them on one you cannot.

## What you will build

A map of the three authorities kubeadm creates. The `kubeadm certs check-expiration` reading. A renewal with `kubeadm certs renew all`, followed by a restart of the static Pods. A separate timeline for kubelet client certificate rotation, which is a CertificateSigningRequest, not a kubeadm renew. And the failure you should expect from each expired leaf.

![Three authorities. The cluster CA signs the API server and the admin kubeconfig. The etcd CA signs etcd. The front-proxy CA signs the aggregated-API client. Leaves default to one year. CAs default to ten.](/diagrams/k8s-from-zero-76-cluster-pki-and-certificates/pki-tree.svg)

## Three authorities

The [kubeadm certificates page](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/) is the operational guide, including which files sign which connection. kubeadm's layout, as that page uses it:

- The cluster CA, `ca.crt` and `ca.key` in `/etc/kubernetes/pki`, signs the API server certificate, the API server's kubelet client certificate, and the kubeconfigs for admin, controller-manager, and scheduler.
- The etcd CA, under `pki/etcd`, signs the etcd server, peer, and healthcheck client certificates, and the API server's client certificate for etcd.
- The front-proxy CA signs `front-proxy-client`, which the API server uses when it proxies a request to an aggregated API.

If `ca.crt` and `ca.key` already exist before `kubeadm init`, kubeadm keeps them and signs the other certificates with that CA. If only `ca.crt` is present and the other certificates are already in place, kubeadm enters external CA mode and will not manage renewal. The page says kubeadm cannot manage certificates signed by an external CA.

Default lifetimes in the kubeadm configuration the page shows:

```yaml rail=cert-periods
certificateValidityPeriod: 8760h
caCertificateValidityPeriod: 87600h
```

`8760h` is 365 days. `87600h` is ten times that. Those are the defaults the page states. A leaf expires while the CA that signed it is still valid. That is the usual incident. Replacing the CA is a wider change than renewing a leaf, and this lesson does not walk through a CA rotation.

## What check-expiration shows

On a control-plane node:

```bash rail=check-expiration
kubeadm certs check-expiration
```

The page's sample output is dated December 2020 and is an illustration, not your cluster's dates. The columns are the certificate name, when it expires, the residual time, which authority signed it, and whether it is externally managed. It lists `admin.conf`, `apiserver`, `apiserver-etcd-client`, `apiserver-kubelet-client`, `controller-manager.conf`, `scheduler.conf`, and the etcd and front-proxy leaves. It then lists the three authorities, with residual time on the order of years in that sample.

`kubelet.conf` is absent from that list on purpose. kubeadm configures the kubelet to renew its client certificate under `/var/lib/kubelet/pki`. The page points at a separate repair if that rotation fails. On clusters inited with kubeadm older than 1.17 there was a bug that left `kubelet.conf` embedding the certificate. Current kubeadm writes paths to `kubelet-client-current.pem`. If you are on the series pin, you are far past 1.17. The bug is here so an old node does not surprise you.

Run the check on every control-plane node. The files are local. One node's healthy dates do not speak for the others.

## Renew the leaves, then restart

`kubeadm certs renew all` renews the leaves using the CA key on that node. With several control-plane nodes, run it on each. It copies attributes such as the common name and the subject alternative names from the existing certificate. The page still recommends keeping the `kubeadm-config` ConfigMap in step with what you serve, so the next reader is not confused.

Renewal does not finish when the command exits. Dynamic reload is not supported for every component. Static Pods are started by the local kubelet from `/etc/kubernetes/manifests/`. The page's restart is: move the manifest out of that directory, wait for the kubelet's `fileCheckFrequency` (it says wait 20 seconds, and points at that field), then move the manifest back. `kubectl delete pod` does not restart a static Pod, because the API server is not what keeps it running. During the API server's absence, kubectl itself will fail. That is expected. Do this when you can lose the API for that wait.

kubeadm also renews certificates during `kubeadm upgrade`. The page calls that enough when you upgrade more often than once a year and you have no extra requirements. Opt out with `--certificate-renewal=false` on `kubeadm upgrade apply` or `kubeadm upgrade node` when you renew by some other means.

After `admin.conf` is renewed, the kubeconfig you actually use is often a copy in `$HOME/.kube/config`. The page shows `cp -i` of `/etc/kubernetes/admin.conf` over that file, then `chown` to your user. Until you copy it, kubectl still presents the old client certificate.

## Kubelet client rotation is a different path

The [kubelet certificate rotation page](https://kubernetes.io/docs/tasks/tls/certificate-rotation/) says client certificates are issued for one year by default so they are not renewed constantly. `--rotate-certificates` on the kubelet makes it request a new certificate as expiry approaches. `--cluster-signing-duration` on kube-controller-manager sets how long the signed certificate lasts.

The sequence:

1. With `--bootstrap-kubeconfig`, the kubelet uses its bootstrap credential and creates a CertificateSigningRequest.
2. `kubectl get csr` shows it `Pending`, then `Approved` if the controller manager's signer accepts it, then signed.
3. The kubelet writes the certificate to `--cert-dir` and uses it.
4. When between 30 percent and 10 percent of the lifetime remains, it asks again.

That window is the page's. A one-year certificate starts asking again somewhere in the last few months, not on the morning it expires. If CSRs sit at `Pending`, nothing will sign a replacement. The node keeps working until the current certificate expires, and then it cannot authenticate. Look at the CSR list before you look at the kubelet logs.

Kubelet server certificates, the ones other components use to connect to the kubelet, are a separate rotation. This page is the client certificate the kubelet uses as a client of the API. Do not assume one flag covers both.

![A kubelet client certificate lasts a year. Between 30 percent and 10 percent of the life remaining, the kubelet sends a new CSR. The controller manager signs it. This is not kubeadm certs renew.](/diagrams/k8s-from-zero-76-cluster-pki-and-certificates/cert-rotation-timeline.svg)

## Where the files sit on a kind node

kind's control plane is a container. The paths are the kubeadm paths, inside that container: `/etc/kubernetes/pki` for the authorities and the API server leaves, `/etc/kubernetes/admin.conf` for the admin client, `/var/lib/kubelet/pki` for the kubelet client. From the host you reach them with `docker exec` on the control-plane container, using your cluster's container name, not a name copied from another lab. `kubeadm certs check-expiration` has to run in that container, because the files are not on the host filesystem.

Do not `docker cp` the `ca.key` out to a laptop directory to "look at it". The key signs every leaf. A lab key that leaks is still a key for that cluster's API. Recreate the kind cluster if you are done. On a cluster you keep, the key stays on the control-plane node, with the file permissions kubeadm set.

The kubeadm page treats `pki/sa.key` and `pki/sa.pub` as service-account keys, shared across control-plane nodes, separate from the TLS leaves `kubeadm certs renew` rewrites. `kubeadm init phase certs` is what populates them. Rotating that key is not the one-year leaf renewal in this lesson. Do not delete `sa.key` while you are renewing the API server certificate.

## What expiry looks like

The CA is usually fine. The leaf is not.

- An expired API server certificate breaks TLS for everyone who dials the API. kubectl fails. Controllers fail. Renew `apiserver`, restart the static Pod, and renew `admin.conf` if your kubeconfig embeds that client certificate.
- An expired kubelet client certificate is that node failing authentication. The node does not stay Ready. Check CSRs before you rebuild the node. Rotation should have replaced the certificate. A Pending CSR means the signer did not.
- An expired etcd client certificate is the API server unable to talk to etcd. Renew the etcd client leaf on each control-plane node. etcd server and peer certificates are their own rows in `check-expiration`.

kind makes the files easy to find and easy to forget. The control-plane container has a clock and a one-year leaf like any kubeadm node. A lab you leave running past that year will show the same failures. Recreate the kind cluster, or renew inside the container, when it is a lab. Do not copy a lab CA key into a shared drive to "save" it.

![An expired API server leaf breaks client TLS. An expired kubelet client leaf drops the node. An expired etcd client leaf splits the API server from etcd. The CA still has years.](/diagrams/k8s-from-zero-76-cluster-pki-and-certificates/expiry-failure-mode.svg)

## When it goes wrong

- **`kubeadm certs renew` says the certificate is externally managed.** The CA key is not on disk. kubeadm will not sign a replacement. Renew with whatever process holds the key.
- **You renewed and kubectl still fails.** The process is still using the old file, or your kubeconfig is a stale copy of `admin.conf`. Restart the static Pod, then refresh the kubeconfig.
- **CSRs pile up Pending.** The signer is not approving kubelet client requests. Rotation will not save you at expiry. Approve or fix the signer while residual time remains.
- **You renewed one control-plane node.** The others still have the old leaves. Repeat the command on each.
- **You deleted `ca.key` to be safe, then a leaf expired.** That is external CA mode. You needed a renewal path before you deleted the key.

## Cheat sheet

| Task | Command or path | Note |
|---|---|---|
| List expiry | `kubeadm certs check-expiration` | On every control-plane node |
| Leaf default | `8760h` | About one year |
| CA default | `87600h` | About ten years |
| Renew leaves | `kubeadm certs renew all` | Needs the CA key on that node |
| Restart a static Pod | Move its manifest out and back | Wait for fileCheckFrequency |
| Refresh kubectl | Copy `admin.conf` to the kubeconfig you use | The old client cert is still in the copy |
| Kubelet client | CSR under `kubectl get csr` | Asks again from 30% to 10% life left |
| Kubelet files | `/var/lib/kubelet/pki` | Not in the kubeadm expiry table |

## Recap

- kubeadm keeps a cluster CA, an etcd CA, and a front-proxy CA. Leaves default to a year. CAs default to ten.
- `check-expiration` is per node. `kubelet.conf` is omitted because the kubelet rotates its client certificate.
- `kubeadm certs renew all` rewrites leaves with the local CA key. Restart the static Pods afterwards. Copy `admin.conf` if that is what you use.
- Kubelet client rotation is a CSR approved by the controller manager, requested when 30 to 10 percent of the lifetime remains.
- An expired leaf breaks one connection. The CA is usually still valid. External CA mode means kubeadm will not renew.

*Periods, commands, and the sample expiry table are taken from the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: cert-periods
items:
  - kind: explain
    label: Explain these fields
    lines:
      - token: "certificateValidityPeriod: 8760h"
        text: "How long kubeadm signs leaf certificates for. The page says the default is 365 days."
      - token: "caCertificateValidityPeriod: 87600h"
        text: "How long the CA certificates last. The page says the default is 10 years."
  - kind: link
    label: kubeadm certificate management
    href: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/
```

```rail
id: check-expiration
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: "kubeadm"
        text: "The kubeadm CLI, run on a control-plane node, not from a random laptop kubeconfig."
      - token: "certs"
        text: "The certificate subcommands."
      - token: "check-expiration"
        text: "Print residual time for leaves and for the three certificate authorities on this node."
  - kind: link
    label: kubeadm certificate management
    href: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-certs/
```
