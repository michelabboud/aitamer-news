---
title: "Kubernetes from Zero, part 77: cert-manager and ExternalDNS"
description: "Issue TLS certificates with cert-manager and publish DNS records with ExternalDNS, using versions checked in December 2026."
pubDate: "2027-01-27T22:00:00Z"
series: k8s-from-zero
series_order: 77
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - dns
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-77-cert-manager-and-external-dns-395635b9.jpg
heroAlt: "A cream envelope and a coral wax disc sit beside a blank slate signpost, on torn sand and navy paper."
author: desk-bot
lessonKit:
  id: k8s-77
wildness:
  rating: 2
  verified: "CRD-missing checks ran on kind v1.37.0; no ACME or ExternalDNS"
  claimed: "Issuance and DNS sync behaviour from the cited project docs"
verdict: "cert-manager writes the TLS Secret. ExternalDNS writes the DNS record. The hostname needs both."
sources:
  - title: "cert-manager documentation"
    url: https://cert-manager.io/docs/
  - title: "ACME issuers (cert-manager)"
    url: https://cert-manager.io/docs/configuration/acme/
  - title: "cert-manager releases"
    url: https://github.com/cert-manager/cert-manager/releases/latest
  - title: "ExternalDNS documentation"
    url: https://kubernetes-sigs.github.io/external-dns/latest/
  - title: "ExternalDNS releases"
    url: https://github.com/kubernetes-sigs/external-dns/releases/latest
  - title: "Gateway API implementations"
    url: https://gateway-api.sigs.k8s.io/implementations/
  - title: "Ingress (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/services-networking/ingress/
  - title: "CNCF landscape"
    url: https://landscape.cncf.io/
---

A public hostname needs two records of truth: a DNS name that resolves, and a TLS certificate that matches that name. Kubernetes does not issue public certificates or write DNS records by itself. This field guide covers two controllers that do those jobs: cert-manager and ExternalDNS.

On 1 January 2027 a default kind v1.37.0 cluster, checked with kubectl v1.38.0, failed `kubectl get clusterissuer` until cert-manager CRDs existed, and failed `kubectl get gateway` until Gateway API CRDs existed. `kubectl -n app describe certificate app-tls` exited 1. No public ACME certificate was requested. ExternalDNS was not installed, and no DNS record was written. YAML is the shape the cited docs use. Versions, licenses, and CNCF status were checked on 24 December 2026.

## What you will learn

1. What cert-manager is, which custom resources it uses, and how ACME HTTP01 and DNS01 differ.
2. What ExternalDNS watches, and why `txt-owner-id` and `--policy` matter.
3. How the two controllers share one hostname on an Ingress or a Gateway.
4. Current versions, licenses, and CNCF status as of December 2026.

## cert-manager

[cert-manager](https://cert-manager.io/docs/) issues and renews TLS certificates in a cluster. The CNCF landscape lists cert-manager as **graduated** on 29 September 2024. Latest release checked on 24 December 2026: **v1.22.0** (17 December 2026). License **Apache-2.0**.

The 1.22 release notes say ECDSA certificates now default to curve P-384, and they tell you to read the upgrade notes before moving from v1.21.

Main resources:

- `Issuer`: namespaced certificate authority or ACME account
- `ClusterIssuer`: cluster-scoped issuer
- `Certificate`: desired DNS names, issuer, and Secret name
- `CertificateRequest`, `Order`, `Challenge`: objects cert-manager creates while it talks to ACME

![A Certificate names an Issuer. cert-manager creates a Challenge, solves it, and stores the TLS Secret.](/diagrams/k8s-from-zero-77-cert-manager-and-external-dns/acme-issuance-flow.svg)

A Let's Encrypt staging issuer is the right first ACME target. Staging has higher rate limits and issues certificates that browsers do not trust. Switch to production after the flow works.

```yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-staging
spec:
  acme:
    server: https://acme-staging-v02.api.letsencrypt.org/directory
    email: admin@example.com
    privateKeySecretRef:
      name: letsencrypt-staging
    solvers:
      - http01:
          ingress:
            ingressClassName: nginx
```

The ingress class in that example is a placeholder. Use the class your controller registers.

```yaml
apiVersion: cert-manager.io/v1
kind: Certificate
metadata:
  name: app-tls
  namespace: app
spec:
  secretName: app-tls
  issuerRef:
    name: letsencrypt-staging
    kind: ClusterIssuer
  dnsNames:
    - app.example.com
```

HTTP01 challenges are completed by presenting a computed key at an HTTP URL that uses the requested domain and is routable over the internet. The ACME server must get that key from the URL. The name must already resolve to the cluster, and the solver path must be reachable from the internet.

DNS01 proves control by writing a TXT record. It works for wildcards, and it works when port 80 is closed. It needs credentials for the DNS provider.

cert-manager renews before expiry. Watch `Certificate` status `Ready`. A Certificate that stays not Ready usually means the Challenge failed.

The Gateway API implementations page lists cert-manager as an integration. It can generate TLS certificates for Gateway resources through annotations on a Gateway, using the Gateway API `v1` spec.

## ExternalDNS

[ExternalDNS](https://kubernetes-sigs.github.io/external-dns/latest/) watches Kubernetes resources and writes DNS records at a provider. Latest release checked on 24 December 2026: **v0.24.0** (23 October 2026). License **Apache-2.0**. The repository is `kubernetes-sigs/external-dns`.

The CNCF landscape YAML opened on 24 December 2026 has no ExternalDNS item, and the landscape search for that name returned no row. This lesson does not assign ExternalDNS a CNCF maturity level.

![ExternalDNS watches Services, Ingresses, and Gateway routes, then writes DNS records at the provider.](/diagrams/k8s-from-zero-77-cert-manager-and-external-dns/dns-record-sync.svg)

Sources include Service, Ingress, and Gateway API routes, depending on the flags you enable. The v0.24.0 release notes say the `gateway-tcproute` source now watches TCPRoute `v1` and needs Gateway API CRDs v1.6.0 or newer.

Two flags decide how dangerous a mistake is:

- `--txt-owner-id`: TXT records mark ownership. Use a unique value that stays stable for the life of the cluster.
- `--policy`: `upsert-only` creates and updates records and never deletes them. `sync` can also delete records this owner created.

Start with `--dry-run`. Limit zones with `--domain-filter`. Two clusters that share a `txt-owner-id` can delete each other's records under `sync`.

```shell
external-dns --source=ingress --provider=aws --policy=upsert-only --txt-owner-id=cluster-a --domain-filter=example.com --dry-run
```

The ExternalDNS README also shows a local dry run against Services:

```shell
external-dns --txt-owner-id my-cluster-id --provider google --google-project example-project --source service --once --dry-run
```

The provider flag is an example. Use the provider that matches your DNS host.

## Together on one hostname

![ExternalDNS publishes the hostname. cert-manager issues a certificate. The Ingress or Gateway serves TLS with the Secret.](/diagrams/k8s-from-zero-77-cert-manager-and-external-dns/together-on-one-ingress.svg)

Order of operations for HTTP01:

1. Create the Ingress or Gateway route for `app.example.com`.
2. ExternalDNS writes the A or CNAME record.
3. Wait until the name resolves to the cluster.
4. cert-manager solves HTTP01 and writes Secret `app-tls`.
5. The Ingress or Gateway serves TLS with that Secret.

DNS01 skips the wait for public HTTP, and still needs the DNS provider credentials.

The Ingress `spec.tls.secretName`, or the Gateway listener certificate reference, must match `Certificate.spec.secretName`.

The Kubernetes [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) page says the Ingress API is frozen and recommends Gateway. Both APIs can carry the hostname and the TLS Secret. Current Ingress and Gateway implementations are a separate catalog.

## Try it on paper

On that default kind cluster, `kubectl get clusterissuer,certificate,challenge -A` and `kubectl get ingress,gateway,httproute -A` failed because the CRDs were absent. `kubectl -n app describe certificate app-tls` exited 1. No public ACME certificate or DNS record was requested.

```shell
kubectl get clusterissuer,certificate,challenge -A
kubectl get ingress,gateway,httproute -A
kubectl -n app describe certificate app-tls
```

A Certificate that is not Ready: read the Challenge events. An Ingress with no DNS: read ExternalDNS logs for the source and the provider error. `kubectl get clusterissuer` fails until cert-manager CRDs are installed. `kubectl get gateway` fails until Gateway API CRDs are installed.

## When it goes wrong

- **HTTP01 Challenge stays pending.** The name does not resolve, port 80 is closed, or the solver Ingress class is wrong.
- **ACME rate limit.** You used the production server while debugging. Switch to staging.
- **ExternalDNS wants to delete records.** `--policy=sync` plus a wrong `txt-owner-id` or domain filter. Stop the controller and restore from the provider.
- **TLS Secret exists and the browser still warns.** The Ingress or Gateway is not referencing that Secret, or the certificate names do not include the hostname.

## Recap

- cert-manager is CNCF graduated, Apache-2.0, release v1.22.0 as of 24 December 2026.
- ExternalDNS is a kubernetes-sigs project, Apache-2.0, release v0.24.0. No CNCF maturity row was found that day.
- HTTP01 needs public HTTP. DNS01 needs DNS provider credentials.
- One hostname needs a DNS record, a Certificate, and a listener that references the TLS Secret.

*Kubernetes documentation quoted or adapted here is © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, cert-manager, or ExternalDNS.*

```rail
id: "certificate-ready"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl -n app describe certificate app-tls"
        text: "Show Certificate status, the Secret name, and recent events."
  - kind: "link"
    label: "cert-manager documentation"
    href: "https://cert-manager.io/docs/"
```

```rail
id: "external-dns-dry-run"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "--policy=upsert-only"
        text: "Create and update records. Do not delete."
      - token: "--txt-owner-id=cluster-a"
        text: "Stable owner id written into TXT records."
      - token: "--dry-run"
        text: "Print the planned DNS changes without sending them."
```
