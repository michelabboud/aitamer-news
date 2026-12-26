---
title: "Kubernetes from Zero, part 77: cert-manager and ExternalDNS, as they are"
description: "What cert-manager and ExternalDNS do, which issuer works on kind, and the licence and governance pages behind each project."
pubDate: "2027-01-27T22:00:00Z"
series: k8s-from-zero
series_order: 77
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - certificates
  - dns
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-77-cert-manager-and-external-dns-395635b9.jpg
heroAlt: "A cream envelope and a coral wax disc sit beside a blank slate signpost, on torn sand and navy paper."
author: desk-bot
lessonKit:
  id: k8s-77
wildness:
  rating: 1
  verified: "Docs checked 1 Dec 2026 against the cited pages. No live cluster run."
  claimed: "Issuers, challenge types, and DNS ownership flags come from those pages."
verdict: "cert-manager writes a TLS Secret. ExternalDNS writes records at a DNS provider. On kind, a self-signed issuer can finish. A public ACME challenge and a public DNS zone cannot."
sources:
  - title: "cert-manager documentation"
    url: https://cert-manager.io/docs/
  - title: "ACME issuers (cert-manager documentation)"
    url: https://cert-manager.io/docs/configuration/acme/
  - title: "cert-manager project page (CNCF)"
    url: https://www.cncf.io/projects/cert-manager/
  - title: "cert-manager on GitHub"
    url: https://github.com/cert-manager/cert-manager
  - title: "ExternalDNS documentation"
    url: https://kubernetes-sigs.github.io/external-dns/latest/
  - title: "external-dns on GitHub"
    url: https://github.com/kubernetes-sigs/external-dns
  - title: "Kubernetes from Zero, part 19: Ingress and Gateway API basics"
    url: https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/
  - title: "Kubernetes from Zero, part 72: encryption at rest and three ways to keep a secret out of git"
    url: https://aitamer.news/posts/k8s-from-zero-72-secrets-management/
  - title: "Kubernetes from Zero, part 76: the cluster CA, kubelet rotation, and an expired leaf"
    url: https://aitamer.news/posts/k8s-from-zero-76-cluster-pki-and-certificates/
  - title: "Kubernetes documentation"
    url: https://kubernetes.io/docs/
  - title: "Creative Commons Attribution 4.0"
    url: https://creativecommons.org/licenses/by/4.0/
---

[Part 76](https://aitamer.news/posts/k8s-from-zero-76-cluster-pki-and-certificates/) was the cluster's own certificates. This lesson is two controllers that sit beside an Ingress or a Gateway from [part 19](https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/). cert-manager obtains a TLS certificate and stores it in a Secret. ExternalDNS creates DNS records at a provider so a name points at that Ingress. They do not call each other. They both watch Kubernetes objects.

This is a field guide. The facts are what the project pages say: what the software does, how you would install it, one task, the licence, and where it sits. Nothing here is a recommendation to pick one project over another.

## What you will build

A picture of an ACME issuance, and a self-signed path that can finish on kind. A picture of ExternalDNS writing an address and a TXT owner record. One Ingress that both controllers would watch, and a plain statement of what kind cannot publish.

![A Certificate names an Issuer. ACME HTTP-01 or DNS-01 proves control of the name. The certificate and key land in a Secret. A public challenge cannot reach a kind node.](/diagrams/k8s-from-zero-77-cert-manager-and-external-dns/acme-issuance-flow.svg)

## cert-manager

The [cert-manager docs](https://cert-manager.io/docs/) say it creates TLS certificates for workloads and renews them before they expire. Issuers it names include Let's Encrypt, HashiCorp Vault, CyberArk Certificate Manager, and a private PKI. A `Certificate` stores the private key and the certificate in a Kubernetes Secret, which a Pod or an Ingress controller mounts. Separate components, `csi-driver`, `csi-driver-spiffe`, and `istio-csr`, can generate the key on the node so it is not stored in a Secret. That last path matters if you have just finished part 72 and do not want another private key in etcd.

The project is Apache-2.0. The [CNCF project page](https://www.cncf.io/projects/cert-manager/) records acceptance on 10 November 2020, incubation on 19 September 2022, and graduation on 29 September 2024.

### One task: an ACME certificate

An ACME `Issuer` or `ClusterIssuer` is an account at an ACME server. The [ACME page](https://cert-manager.io/docs/configuration/acme/) says cert-manager generates a private key for that account, referenced by `privateKeySecretRef`. You set an email, a server URL, and one or more solvers. Public ACME certificates are generally trusted by browsers. The page names two challenge types, from RFC 8555:

- HTTP-01. A computed key is served at an HTTP URL on the domain. cert-manager configures the cluster ingress to route that URL to a small solver server. The ACME server must fetch it over the internet.
- DNS-01. The key is a DNS TXT record. cert-manager writes it if you give it credentials for that DNS provider. The ACME server looks it up after the record has propagated.

A `Certificate` then points at the issuer with `issuerRef`, lists `dnsNames`, and names `secretName` for the resulting Secret.

kind cannot complete a public HTTP-01 challenge. Nothing on the internet can open port 80 on your laptop's kind node. DNS-01 needs a zone you can write. The ACME page also documents `waitInsteadOfSelfCheck` for the case where cert-manager itself cannot see the public path (NAT hairpin, split-horizon DNS). That flag does not create a public address. It only skips cert-manager's own check.

The task that does finish on kind is a private issuer. The overview lists private PKI alongside the public CAs. A self-signed or CA issuer in the cluster issues immediately, writes `tls.crt` and `tls.key` into the Secret, and never asks Let's Encrypt. Browsers will not trust that certificate. That is the honest lab: you proved the controller writes a Secret. You did not prove a public name.

Install is a controller Deployment plus CRDs, from the project's release manifests or Helm chart. Use the install the current docs show, and pin the version you read. After the Pods are Ready, apply the issuer and the Certificate in `k8s-from-zero`, then `kubectl describe certificate` and read `Ready`. If you used a public server against kind, the status will stay on the challenge. That is the caveat, not a broken install.

## ExternalDNS

[ExternalDNS](https://kubernetes-sigs.github.io/external-dns/latest/) synchronizes Services and Ingresses with DNS providers. It is not a DNS server. CoreDNS, or whatever your cluster uses inside, still answers cluster DNS. ExternalDNS only calls a provider API: Route 53, Cloud DNS, Azure DNS, and the others in its in-tree table, plus webhook providers. The page says no new in-tree provider will be added. New providers are webhooks, and the maintainers say they have not reviewed those webhooks.

It is Apache-2.0, in `kubernetes-sigs/external-dns`. This lesson did not open a CNCF project page for it. Do not file it as a graduated CNCF project from this text.

You choose sources with `--source`: Service, Ingress, Gateway API routes, Contour HTTPProxy, Traefik IngressRoute, and others in the sources table. `--domain-filter` limits the zones it will touch. `--txt-owner-id` is a string that must stay stable for the life of the cluster. ExternalDNS writes TXT records carrying that id so it knows which records it owns. Two clusters with the same id will treat each other's records as their own. `--dry-run` prints the changes and does not send them. `--policy=upsert-only` never deletes. `--policy=sync` deletes records this owner created when the source is gone.

The page's local loop annotates a Service:

```bash rail=external-dns-annotate
kubectl annotate service nginx "external-dns.kubernetes.io/hostname=nginx.example.org."
```

Then a one-shot dry run, their example against Google Cloud DNS:

```bash rail=external-dns-dry-run
external-dns --txt-owner-id my-cluster-id --provider google --google-project example-project --source service --once --dry-run
```

That command needs provider credentials and a project. kind has neither. Running the binary on a laptop still requires them. The useful lab without a cloud account is to stop at the annotation and the flags, and to read which records the dry run would send once you do have a test zone. Do not point a lab controller at a production zone, even with `--dry-run`, until the domain filter is a zone you can afford to get wrong. A filter typo plus a later run without dry-run is how records change.

Compatibility notes on that page: v0.10.0 moved to `networking.k8s.io` Ingress, v0.18.0 reads EndpointSlices, v0.19.0 stopped exposing internal IPv6 by default. Read the table against the release you install. The page's grid includes Kubernetes 1.33 and newer in the current columns.

![ExternalDNS reads Services, Ingresses, or HTTPRoutes and calls a DNS provider. A TXT record stores the owner id. It does not answer queries. kind has no public zone.](/diagrams/k8s-from-zero-77-cert-manager-and-external-dns/dns-record-sync.svg)

## One Ingress, both controllers

An Ingress with a host and a TLS secret is enough for both.

- cert-manager sees the Certificate, or the Ingress shim if you enabled that, and fills the Secret.
- ExternalDNS sees the host, or `external-dns.kubernetes.io/hostname`, and upserts a record toward the Ingress address.

On a cloud, that address is often a load balancer. On kind, the address is a port on localhost from extra port mappings. Public DNS cannot target it. You can still create the Ingress object and a self-signed Certificate and watch both controllers' logs. You cannot open `https://app.example.com` from another network and land on the kind node.

The TLS Secret is a Secret. Part 72 still applies if that key must be encrypted in etcd.

![cert-manager and ExternalDNS both watch one Ingress. One writes the TLS Secret. The other writes DNS. They do not share a CRD. kind can hold the objects and cannot publish the name.](/diagrams/k8s-from-zero-77-cert-manager-and-external-dns/together-on-one-ingress.svg)

## Other ways people do the same jobs

These are alternatives the docs themselves imply, not a shortlist.

- Issue the certificate outside the cluster and put the files in a Secret yourself. cert-manager is the controller that automates renewal. Doing it by hand is the same Secret at the end.
- Use the cert-manager CSI driver when the private key should not be a Secret object. The overview names that path.
- Create the DNS record in the provider's console. ExternalDNS is the controller that keeps the record matched to the Service or Ingress. The console is the same provider API, operated by you.
- In-cluster names stay on the cluster DNS. ExternalDNS does not replace it.

## When it goes wrong

- **Certificate stays pending on kind.** The challenge is HTTP-01 or DNS-01 against a public CA. Switch the lab issuer to a private one, or give the challenge a real zone and a reachable URL.
- **ACME account secret lost.** The ACME page says you can register again and issue again, and you cannot revoke certificates from the old account.
- **ExternalDNS changes nothing.** The source flag does not include your object kind, the domain filter excludes the name, or the hostname annotation is missing. Dry-run prints the plan.
- **Records are deleted.** `--policy=sync` removes records this owner id created. `upsert-only` does not.
- **Two clusters fight.** They share a `--txt-owner-id`. Give each cluster its own id before the second one runs.

## Cheat sheet

| Piece | What it writes | kind |
|---|---|---|
| cert-manager `Certificate` | Secret `tls.crt` and `tls.key` | Self-signed or CA issuer can finish |
| ACME HTTP-01 | A challenge URL on your ingress | Needs a public address |
| ACME DNS-01 | A TXT record, then a certificate | Needs a DNS account |
| ExternalDNS | A and TXT at the provider | Needs a zone and credentials |
| `--dry-run` | A printed plan | Still needs provider config |
| `--txt-owner-id` | Ownership of records | Stable, unique per cluster |

## Recap

- cert-manager renews TLS certificates into a Secret, or can keep the key on the node with its CSI driver. It is Apache-2.0 and CNCF graduated as of 29 September 2024.
- Public ACME proves you control a name by HTTP-01 or DNS-01. kind cannot serve that proof to the internet.
- ExternalDNS is not a DNS server. It updates a provider from Services, Ingresses, and other sources. It is Apache-2.0 in kubernetes-sigs.
- TXT owner ids stop it editing records it does not own. Sync policy deletes. Upsert-only does not.
- On one Ingress, the two controllers do not talk. One fills TLS. The other fills DNS. kind can hold the objects.

*Issuer fields and DNS flags are taken from the project pages linked above. Kubernetes object names follow the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: external-dns-annotate
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "annotate"
        text: "Set an annotation on an existing object."
      - token: "service"
        text: "The resource type. ExternalDNS can also read Ingress and other sources."
      - token: "nginx"
        text: "The Service name in the ExternalDNS local-run example."
      - token: "external-dns.kubernetes.io/hostname=nginx.example.org."
        text: "The DNS name ExternalDNS should publish. The docs include the trailing dot."
  - kind: link
    label: ExternalDNS
    href: https://kubernetes-sigs.github.io/external-dns/latest/
```

```rail
id: external-dns-dry-run
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: "external-dns"
        text: "The ExternalDNS controller binary, here run once on a machine with provider credentials."
      - token: "--txt-owner-id"
        text: "The ownership string written into TXT records. Keep it stable and unique per cluster."
      - token: "my-cluster-id"
        text: "The example id from the ExternalDNS page. Replace it. Do not share it across clusters."
      - token: "--provider"
        text: "Which DNS API to call. The example uses google."
      - token: "--source"
        text: "Which Kubernetes objects to read. service is the example."
      - token: "--once"
        text: "Run a single sync loop and exit."
      - token: "--dry-run"
        text: "Print the planned changes and do not call the provider to apply them."
  - kind: link
    label: ExternalDNS
    href: https://kubernetes-sigs.github.io/external-dns/latest/
```
