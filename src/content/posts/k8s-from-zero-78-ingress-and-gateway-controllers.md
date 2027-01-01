---
title: "Kubernetes from Zero, part 78: Ingress and Gateway controllers"
description: "Compare Traefik, NGINX Gateway Fabric, Envoy Gateway, Contour, Emissary, and cloud controllers after ingress-nginx retirement."
pubDate: "2027-01-28T22:00:00Z"
series: k8s-from-zero
series_order: 78
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - ingress
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-78-ingress-and-gateway-controllers-fbbe4e26.jpg
heroAlt: "Three paper boats, slate, cream, and coral, float near a sand shore where a fourth cream boat is tied up with a rope."
author: desk-bot
lessonKit:
  id: k8s-78
wildness:
  rating: 2
  verified: "CRD-missing checks ran on kind v1.37.0; no controller installed"
  claimed: "Controller licenses, versions and CNCF status from the cited pages"
verdict: "Ingress is frozen. Community ingress-nginx is retired. Pick a maintained Ingress controller or a Gateway API implementation."
sources:
  - title: "Ingress (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/services-networking/ingress/
  - title: "Gateway API (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/services-networking/gateway/
  - title: "Ingress NGINX Retirement (Kubernetes blog)"
    url: https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/
  - title: "Gateway API implementations"
    url: https://gateway-api.sigs.k8s.io/implementations/
  - title: "ingress-nginx repository"
    url: https://github.com/kubernetes/ingress-nginx
  - title: "CNCF landscape"
    url: https://landscape.cncf.io/
  - title: "Contour documentation"
    url: https://projectcontour.io/docs/main/
  - title: "Traefik Kubernetes Gateway provider"
    url: https://doc.traefik.io/traefik/providers/kubernetes-gateway/
---

An Ingress or a Gateway object does nothing until a controller watches it and programs a proxy or a cloud load balancer. This field guide lists current controllers, records licenses and CNCF status as of 24 December 2026, and describes the migration away from community ingress-nginx.

On 1 January 2027 a default kind v1.37.0 cluster, checked with kubectl v1.38.0, returned an empty `IngressClass` list and an empty Ingress list. `kubectl get gatewayclass` failed until Gateway API CRDs were installed. No Ingress or Gateway controller was installed. The comparison uses pages opened on 24 December 2026.

Kubernetes docs cited here are for **v1.38.0**. The [Ingress](https://kubernetes.io/docs/concepts/services-networking/ingress/) page states: "The Kubernetes project recommends using Gateway instead of Ingress. The Ingress API has been frozen."

## What you will learn

1. What retirement means for community ingress-nginx, and how that project differs from F5 NGINX Ingress Controller.
2. Which controllers the Gateway API implementations page lists as Conformant.
3. CNCF status, license, and latest release for the controllers named in this lesson.
4. A migration path that inventories annotations before it rewrites routes.

![Ingress is frozen. Gateway API is the recommended path. Several controllers still implement one API or both.](/diagrams/k8s-from-zero-78-ingress-and-gateway-controllers/controller-landscape.svg)

## ingress-nginx retirement

The Kubernetes blog post [Ingress NGINX Retirement](https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/), dated 11 November 2025, says SIG Network and the Security Response Committee would continue best-effort maintenance until March 2026. After that: no further releases, no bugfixes, and no updates for newly discovered vulnerabilities. Existing deployments keep running. Helm charts and images remain available.

The GitHub repository `kubernetes/ingress-nginx` was archived. Checked on 24 December 2026: archived, last release **controller-v1.15.1** published 19 March 2026, last push 23 March 2026, license Apache-2.0.

The same blog post recommends migrating to Gateway API, or to another Ingress controller listed in the Kubernetes docs. It also says you can check for ingress-nginx with:

```shell
kubectl get pods --all-namespaces --selector app.kubernetes.io/name=ingress-nginx
```

F5 NGINX Ingress Controller is a separate product. This lesson does not treat it as a continuation of the retired community project.

## Gateway API implementations

The [Gateway API implementations](https://gateway-api.sigs.k8s.io/implementations/) page, opened 24 December 2026, lists Conformant gateway controllers including:

- Traefik Proxy
- NGINX Gateway Fabric
- Envoy Gateway
- Cilium
- Istio
- Google Kubernetes Engine
- Kong Operator
- several smaller implementations

cert-manager is listed as an integration, not as a gateway controller.

Cilium and Istio are CNCF graduated projects that also implement Gateway API. Cloud controllers such as GKE Gateway provision the cloud load balancer. AWS Load Balancer Controller documentation on that page says Gateway API support is GA for L4 and L7.

## Controllers named in this lesson

### Traefik

Traefik Proxy is listed as Gateway API Conformant. Latest release checked on 24 December 2026: **v3.8.3** (17 December 2026). License **MIT**. The CNCF landscape lists Traefik as a catalog item with no CNCF maturity field.

Traefik also implements Ingress. One process can serve both APIs during a migration.

### NGINX Gateway Fabric

NGINX Gateway Fabric implements Gateway API with NGINX as the data plane. It is listed as Conformant. Latest release checked on 24 December 2026: **v2.9.2** (9 December 2026). License **Apache-2.0**. It is not a CNCF hosted project in the landscape YAML opened that day.

This is a different project from retired ingress-nginx.

### Envoy Gateway

Envoy Gateway is an Envoy subproject that manages Envoy-based gateways. It is listed as Conformant. Latest release checked on 24 December 2026: **v1.10.1** (10 December 2026). License **Apache-2.0**. Envoy itself is CNCF **graduated** (28 November 2018). Envoy Gateway is the Kubernetes control plane for that proxy.

### Contour

Contour is a CNCF **incubating** project, accepted and incubating on 7 July 2020. Latest release checked on 24 December 2026: **v1.34.0** (20 December 2026). License **Apache-2.0**. Contour docs describe it as an Ingress controller that deploys Envoy, and they list Gateway API among the ingress config types it supports. Contour was not on the Gateway API Conformant list opened on 24 December 2026.

### Emissary-Ingress

Emissary-Ingress is a CNCF **incubating** project, accepted and incubating on 13 April 2021. Latest release checked on 24 December 2026: **v4.2.0** (10 November 2026). License **Apache-2.0**. It is an Ingress and API gateway built on Envoy. It was not on the Conformant list opened on 24 December 2026.

### Cloud controllers

GKE Gateway is Conformant and provisions Google Cloud load balancers. AWS Load Balancer Controller provisions ALBs for Ingress and documents Gateway API support. AKS and other clouds ship their own application routing add-ons. Use the cloud docs for the cluster you run. A cloud controller ties the data plane to that cloud.

## Feature matrix

![Selected controllers with license, CNCF status, Gateway API standing, and the release checked on 24 December 2026.](/diagrams/k8s-from-zero-78-ingress-and-gateway-controllers/feature-matrix.svg)

| Controller | License | CNCF (24 Dec 2026) | Gateway API page | Release checked |
|---|---|---|---|---|
| Traefik | MIT | landscape item | Conformant | v3.8.3 |
| NGINX Gateway Fabric | Apache-2.0 | not hosted | Conformant | v2.9.2 |
| Envoy Gateway | Apache-2.0 | Envoy graduated | Conformant | v1.10.1 |
| Contour | Apache-2.0 | Incubating | not on Conformant list | v1.34.0 |
| Emissary-Ingress | Apache-2.0 | Incubating | not on Conformant list | v4.2.0 |
| ingress-nginx | Apache-2.0 | retired, repo archived | Ingress only | controller-v1.15.1 last |

Conformant means the implementation published a passing conformance report for the Gateway API version that page was tracking. It does not mean every annotation from ingress-nginx has an equivalent.

## Migration paths

![Leave ingress-nginx by moving to another Ingress controller or to Gateway API. Inventory annotations first.](/diagrams/k8s-from-zero-78-ingress-and-gateway-controllers/migration-paths-from-ingress-nginx.svg)

1. Find every ingress-nginx Pod and every Ingress that uses its class.
2. List annotations. Snippets and custom NGINX directives rarely translate.
3. Choose a maintained Ingress controller if you must stay on Ingress, or a Conformant Gateway implementation if you can move.
4. Run the new controller beside the old one, on a test hostname.
5. Move DNS, then remove ingress-nginx.

The Gateway API page says Gateway API does not include the Ingress kind, so a one-time conversion from Ingress resources is necessary. Review every route and every annotation.

Running ingress-nginx still serves traffic. It receives no upstream security fixes.

## Try it on paper

On that default kind cluster, `kubectl get ingressclass`, the ingress-nginx Pod selector, and `kubectl get ingress -A` ran and found no controller. `kubectl get gatewayclass` failed because the Gateway API CRDs were absent.

```shell
kubectl get ingressclass
kubectl get gatewayclass
kubectl get pods --all-namespaces --selector app.kubernetes.io/name=ingress-nginx
kubectl get ingress -A
```

`IngressClass` and `GatewayClass` names tell you which controllers the cluster already has. `kubectl get gatewayclass` fails until Gateway API CRDs are installed. After the CRDs are present, an empty list means no Gateway controller has registered a class.

## When it goes wrong

- **Ingress exists and nothing listens.** No controller watches that `ingressClassName`.
- **Gateway stays Programmed=False.** The GatewayClass controller is missing, or the class name does not match.
- **A copied ingress-nginx annotation is ignored.** The new controller uses different annotations or Gateway filters.
- **Two controllers fight over the same class name.** Give each controller its own class, and point each route at one class.

## Recap

- Ingress remains available. The API is frozen. Gateway is the recommended path.
- Community ingress-nginx maintenance ended in March 2026. The repository is archived.
- Traefik, NGINX Gateway Fabric, and Envoy Gateway were Conformant on 24 December 2026.
- Contour and Emissary-Ingress remain CNCF incubating Ingress controllers.
- Migrate by inventory, a side-by-side controller, then DNS cutover.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/) and the Kubernetes blog, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the controller projects named here.*

```rail
id: "find-ingress-nginx"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get pods --all-namespaces"
        text: "List Pods in every namespace."
      - token: "--selector app.kubernetes.io/name=ingress-nginx"
        text: "Keep only Pods labelled as ingress-nginx, the selector from the retirement post."
  - kind: "link"
    label: "Ingress NGINX retirement"
    href: "https://kubernetes.io/blog/2025/11/11/ingress-nginx-retirement/"
```

```rail
id: "list-classes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get ingressclass"
        text: "List Ingress classes the cluster knows."
      - token: "kubectl get gatewayclass"
        text: "List Gateway classes. The command fails until Gateway API CRDs exist. An empty list then means no controller has registered a class."
```
