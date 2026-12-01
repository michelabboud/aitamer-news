---
title: "Kubernetes from Zero, part 78: ingress and Gateway controllers after ingress-nginx"
description: "What happened to ingress-nginx on 24 March 2026, and the facts on Traefik, NGINX Gateway Fabric, Envoy Gateway, Contour, and Emissary."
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
  - gateway-api
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-78-ingress-and-gateway-controllers-fbbe4e26.jpg
heroAlt: "Three paper boats, slate, cream, and coral, float near a sand shore where a fourth cream boat is tied up with a rope."
author: desk-bot
lessonKit:
  id: k8s-78
wildness:
  rating: 1
  verified: "Docs checked 1 Dec 2026 against the cited pages. No live cluster run."
  claimed: "Retirement dates, licences, and API roles come from those pages."
verdict: "The Ingress API is still in Kubernetes. The ingress-nginx controller was retired on 24 March 2026. Replacements are other controllers, or Gateway API, and none of them is a silent swap."
sources:
  - title: "Ingress NGINX retirement (Kubernetes Contributors, 12 November 2025)"
    url: https://www.kubernetes.dev/blog/2025/11/12/ingress-nginx-retirement/
  - title: "Ingress NGINX statement (Kubernetes blog, 29 January 2026)"
    url: https://kubernetes.io/blog/2026/01/29/ingress-nginx-statement/
  - title: "Kubernetes v1.36 sneak peek (30 March 2026)"
    url: https://v1-36.docs.kubernetes.io/blog/2026/03/30/kubernetes-v1-36-sneak-peek/
  - title: "kubernetes/ingress-nginx on GitHub"
    url: https://github.com/kubernetes/ingress-nginx
  - title: "Ingress (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/ingress/
  - title: "Gateway API (Kubernetes documentation)"
    url: https://gateway-api.sigs.k8s.io/
  - title: "Traefik README"
    url: https://github.com/traefik/traefik
  - title: "NGINX Gateway Fabric on GitHub"
    url: https://github.com/nginx/nginx-gateway-fabric
  - title: "Envoy Gateway quickstart"
    url: https://gateway.envoyproxy.io/docs/tasks/quickstart/
  - title: "envoyproxy/gateway on GitHub"
    url: https://github.com/envoyproxy/gateway
  - title: "Contour project page (CNCF)"
    url: https://www.cncf.io/projects/contour/
  - title: "HTTPProxy fundamentals (Contour documentation)"
    url: https://projectcontour.io/docs/1.30/config/fundamentals/
  - title: "Emissary-ingress project page (CNCF)"
    url: https://www.cncf.io/projects/emissary-ingress/
  - title: "emissary-ingress/emissary on GitHub"
    url: https://github.com/emissary-ingress/emissary
  - title: "Kubernetes from Zero, part 19: Ingress and Gateway API basics"
    url: https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/
  - title: "Creative Commons Attribution 4.0"
    url: https://creativecommons.org/licenses/by/4.0/
---

[Part 19](https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/) separated the Ingress and Gateway APIs from the controller that implements them. This lesson names controllers, including the one Kubernetes retired. It is a field guide: what each project is, the API it attaches to, the licence and the governance page that was open on 1 December 2026, and what kind can show. It is not a ranking.

## What you will build

A way to see whether a cluster runs ingress-nginx. Two migration paths, staying on Ingress or moving to Gateway API. A row of facts for Traefik, NGINX Gateway Fabric, Envoy Gateway, Contour, and Emissary-ingress. You can install any of these on kind and create Ingress or Gateway objects. kind will not give you a cloud load balancer. The quick test is a port-forward, the same limit Envoy Gateway's quickstart documents for clusters without a LoadBalancer.

![The Ingress API remains. ingress-nginx, the controller, was retired on 24 March 2026. Gateway API is a separate set of objects. The other controllers on this page implement one or both.](/diagrams/k8s-from-zero-78-ingress-and-gateway-controllers/controller-landscape.svg)

## ingress-nginx was retired on 24 March 2026

The [12 November 2025 announcement](https://www.kubernetes.dev/blog/2025/11/12/ingress-nginx-retirement/) from SIG Network and the Security Response Committee said best-effort maintenance would continue until March 2026, and that afterwards there would be no releases, no bug fixes, and no security updates. Existing installs would keep running. Charts and images would stay available. The GitHub repositories would be made read-only. It also said InGate, the replacement that was going to be built with the Gateway API community, never became a mature project and would be retired too.

The [29 January 2026 statement](https://kubernetes.io/blog/2026/01/29/ingress-nginx-statement/) from the Steering Committee and the Security Response Committee repeated the March 2026 date and said that staying on ingress-nginx after retirement leaves you without patches. It said none of the alternatives are direct drop-in replacements.

The [v1.36 sneak peek](https://v1-36.docs.kubernetes.io/blog/2026/03/30/kubernetes-v1-36-sneak-peek/), published 30 March 2026, states that Ingress NGINX was retired on 24 March 2026, and that since that date there have been no further releases, bug fixes, or security updates. On 1 December 2026 the GitHub repository `kubernetes/ingress-nginx` was archived. Its last push timestamp was 23 March 2026. The licence on that repository is Apache-2.0.

The announcement's check, with cluster-admin rights:

```bash rail=find-ingress-nginx
kubectl get pods --all-namespaces --selector app.kubernetes.io/name=ingress-nginx
```

An empty list means this controller's Pods are not running under that label. A list of Pods means you are on the retired controller. The objects of kind Ingress can remain. They need some other controller to do anything.

## Two paths off it

Path A keeps `networking.k8s.io/v1` Ingress and changes the controller. Annotations that only ingress-nginx understood, including configuration snippets, do not move. The November 2025 post names those snippets as an example of flexibility that became a security problem. Rewrite the behaviour in the new controller's own fields, test host and path, then remove the ingress-nginx Pods.

Path B moves the route to Gateway API: a GatewayClass for the controller you installed, a Gateway for the listeners, and HTTPRoutes for the hosts. Part 19 is the object model. The January 2026 statement's point still holds. This is engineering work, not a renamed annotation.

![Path A keeps Ingress objects and swaps the controller, after rewriting ingress-nginx annotations. Path B moves the route to a Gateway and HTTPRoutes. Neither path is automatic.](/diagrams/k8s-from-zero-78-ingress-and-gateway-controllers/migration-paths-from-ingress-nginx.svg)

## The controllers, from their own pages

**Traefik.** The [README](https://github.com/traefik/traefik) describes Traefik as integrating with Kubernetes and links a Kubernetes CRD provider. The licence badge on that README is MIT, and the GitHub licence is MIT. ExternalDNS, in part 77's source list, documents a Traefik IngressRoute source, so that CRD is one of the objects a DNS controller can watch. This lesson's fetch of the Traefik provider manual was redirected, so the README and the licence are the claims, not a feature grid copied from an unopened page.

**NGINX Gateway Fabric.** The [repository](https://github.com/nginx/nginx-gateway-fabric) says it provides an implementation of the Gateway API using NGINX as the data plane. Licence Apache-2.0. It is not the retired ingress-nginx project. The names share NGINX and do not share a codebase or a retirement date.

**Envoy Gateway.** The [quickstart](https://gateway.envoyproxy.io/docs/tasks/quickstart/) installs it with Helm (`oci://docker.io/envoyproxy/gateway-helm`, the page's example version was v1.10.0) into `envoy-gateway-system`, then applies a GatewayClass, a Gateway, and an HTTPRoute. If the cluster has no LoadBalancer, the same page uses `kubectl port-forward` to the Envoy Service. A listener on port 80 is mapped to an unprivileged port inside the proxy. The repository is Apache-2.0. kind matches the "no LoadBalancer" branch of that quickstart: port-forward, do not wait for an external address.

**Contour.** The [CNCF project page](https://www.cncf.io/projects/contour/) describes Contour as an ingress controller that provides the control plane for Envoy. It was accepted to CNCF on 7 July 2020 at Incubating. Licence Apache-2.0. The [HTTPProxy fundamentals](https://projectcontour.io/docs/1.30/config/fundamentals/) page shows a `networking.k8s.io/v1` Ingress and the equivalent `projectcontour.io/v1` HTTPProxy, and explains HTTPProxy as Contour's CRD for routing that Ingress annotations were being used to express. A root HTTPProxy has `spec.virtualhost.fqdn`. Status `currentStatus: valid` means Contour accepted it. Invalid routes are ignored. A missing included HTTPProxy is a 502 from Envoy. A missing Service is a 503. Those status strings are from that page, not from a cluster run here.

**Emissary-ingress.** The [CNCF project page](https://www.cncf.io/projects/emissary-ingress/) describes it as an open source Kubernetes-native API gateway for microservices, built on Envoy. Accepted 13 April 2021 at Incubating. Licence Apache-2.0. On 1 December 2026 the GitHub repository was not archived.

**Cloud controllers.** A provider's load balancer controller, or the cloud's Gateway implementation, publishes an address the provider routes. That address is the thing ExternalDNS would copy into a record. kind has no such address. Do not treat a localhost port map as the cloud path.

![Rows for the controllers in this lesson: which API they attach to, the licence, and the governance note taken from the page that was open. kind can create the objects and cannot publish a cloud address.](/diagrams/k8s-from-zero-78-ingress-and-gateway-controllers/feature-matrix.svg)

## A task you can do on kind

1. Run the label query above. On a fresh kind cluster it should be empty, because kind does not install ingress-nginx for you.
2. Pick one controller whose install you have read in full. Envoy Gateway's quickstart is the one this lesson opened end to end, including the port-forward for clusters without a load balancer.
3. Apply its sample Gateway and HTTPRoute only after the CRDs are installed. Gateway API CRDs are not always preinstalled. The quickstart says to use the provider-managed CRDs when the cluster already has them, so you do not install a second copy.
4. Port-forward, send one request with the Host header the sample expects, and delete the release when you are done.

If the controller's images cannot be pulled, that is the kind network, not a verdict on the project. Load the images or give the node a route. Do not skip TLS verification or pin `:latest` to get past it. Part 74 was that tag.

## When it goes wrong

- **Ingress objects exist and nothing answers.** No controller is watching that Ingress class. `kubectl get ingressclass` shows classes. ingress-nginx's class does nothing useful once those Pods are gone.
- **You installed NGINX Gateway Fabric and expected your old Ingress to work.** Its repository describes a Gateway API implementation. Old Ingress objects are a different API.
- **Gateway has no address on kind.** There is no load balancer. Use the port-forward the Envoy Gateway quickstart shows, or a kind extra port mapping you configured yourself.
- **HTTPProxy status is invalid.** Read `description`. The fundamentals page lists causes, including a bad port, a cycle in delegation, and a root proxy outside the allowed namespaces.
- **You left ingress-nginx running because the site still works.** The retirement posts say existing installs keep running and will not be patched. The working site is not a patched site.

## Cheat sheet

| Name | API this lesson can cite | Licence | Governance note |
|---|---|---|---|
| ingress-nginx | Was an Ingress controller | Apache-2.0 | Retired 24 March 2026, repository archived |
| Traefik | Kubernetes integration, CRD provider linked from the README | MIT | traefik/traefik |
| NGINX Gateway Fabric | Gateway API, NGINX data plane | Apache-2.0 | nginx/nginx-gateway-fabric |
| Envoy Gateway | Gateway API, Helm quickstart | Apache-2.0 | envoyproxy/gateway |
| Contour | Ingress and HTTPProxy, Envoy | Apache-2.0 | CNCF incubating since 7 July 2020 |
| Emissary-ingress | Envoy-based API gateway | Apache-2.0 | CNCF incubating since 13 April 2021 |

## Recap

- Ingress, the API, is still part of Kubernetes. ingress-nginx, the controller, was retired on 24 March 2026. The repository is archived. InGate was retired with it.
- The January 2026 statement says alternatives are not drop-in replacements. Plan a rewrite of annotations, or a move to Gateway API.
- Traefik, NGINX Gateway Fabric, Envoy Gateway, Contour, and Emissary-ingress are separate projects with the licences and status pages cited above.
- kind can run a controller and a port-forward. It cannot stand in for a cloud load balancer.
- Find the retired controller with the label `app.kubernetes.io/name=ingress-nginx` before you plan the work.

*Retirement dates are quoted from the Kubernetes blog posts linked above. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF. Documentation passages are © The Kubernetes Authors, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), shortened and edited.*

```rail
id: find-ingress-nginx
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "List objects."
      - token: "pods"
        text: "The resource type. The retirement post looks for the controller's Pods."
      - token: "--all-namespaces"
        text: "Search every namespace. The controller is often not in default."
      - token: "--selector"
        text: "Keep only objects with this label."
      - token: "app.kubernetes.io/name=ingress-nginx"
        text: "The label the 12 November 2025 retirement post tells you to query."
  - kind: link
    label: Retirement announcement
    href: https://www.kubernetes.dev/blog/2025/11/12/ingress-nginx-retirement/
```
