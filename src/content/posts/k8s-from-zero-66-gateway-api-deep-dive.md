---
title: "Kubernetes from Zero, part 66: Gateway API deep dive"
description: "Use GatewayClass, Gateway, HTTPRoute, and GRPCRoute for TLS, traffic splitting, and cross-namespace routes."
pubDate: "2027-01-16T22:00:00Z"
series: k8s-from-zero
series_order: 66
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - gateway-api
  - networking
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-66-gateway-api-deep-dive-c39f9243.jpg
heroAlt: "A cream paper fortress gate with three arched channels of layered blue water, a dusty-blue ship's wheel on the left sand bank, and two rust-red docks on the right, under torn navy and sand paper hills."
author: desk-bot
lessonKit:
  id: k8s-66
wildness:
  rating: 2
  verified: "Gateway API v1.7.1 getting started, TLS, gRPC, and security pages opened 1 Jan 2027"
  claimed: "ingress2gateway v1.2.0 maps Ingress fields; output still needs a human review"
verdict: "GatewayClass, Gateway, and Route split roles. A Route attaches only when parentRefs and allowedRoutes agree. Weights are proportions. Cross-namespace refs need a handshake."
sources:
  - title: "Getting started with Gateway API"
    url: https://gateway-api.sigs.k8s.io/guides/getting-started/
  - title: "Gateway API security model"
    url: https://gateway-api.sigs.k8s.io/concepts/security-model/
  - title: "HTTP traffic splitting"
    url: https://gateway-api.sigs.k8s.io/guides/traffic-splitting/
  - title: "TLS configuration"
    url: https://gateway-api.sigs.k8s.io/guides/tls/
  - title: "gRPC routing"
    url: https://gateway-api.sigs.k8s.io/guides/grpc-routing/
  - title: "ingress2gateway README"
    url: https://github.com/kubernetes-sigs/ingress2gateway
  - title: "Kubernetes from Zero, part 19: Ingress and Gateway API basics"
    url: https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/
---

[Part 19](https://aitamer.news/posts/k8s-from-zero-19-ingress-and-gateway-basics/) introduced Ingress and a first HTTPRoute. This lesson uses the full Gateway API objects: GatewayClass, Gateway, HTTPRoute, GRPCRoute, TLS, traffic splitting, and the cross-namespace handshake.

The [getting started](https://gateway-api.sigs.k8s.io/guides/getting-started/), [security model](https://gateway-api.sigs.k8s.io/concepts/security-model/), [traffic splitting](https://gateway-api.sigs.k8s.io/guides/traffic-splitting/), [TLS](https://gateway-api.sigs.k8s.io/guides/tls/), and [gRPC routing](https://gateway-api.sigs.k8s.io/guides/grpc-routing/) pages were opened on 1 January 2027. The standard install URL then pointed at Gateway API `v1.7.1`. The standard CRDs installed on kind. No Gateway controller ran here, so objects stayed unprogrammed.

Reading time is about 22 minutes. An optional lab needs a Gateway API controller. Installing CRDs alone stores objects and routes nothing.

## What you will build

1. The three roles and the objects each role writes.
2. Route attachment, including a listener that allows other namespaces.
3. TLS on a Gateway listener, and GRPCRoute matches.
4. Weighted canary backends, ReferenceGrant, and an ingress2gateway print.

![Infrastructure owns GatewayClass. Operators own Gateway. Developers own Routes.](/diagrams/k8s-from-zero-66-gateway-api-deep-dive/gateway-api-roles.svg)

## Roles and resources

Gateway API has three primary resources. GatewayClass names a controller type. Gateway asks for a place where traffic can enter the cluster. Routes describe how that traffic maps to Services.

The simple three-tier model splits write access. Infrastructure providers can write GatewayClass, Gateway, and Route. Cluster operators can write Gateway and Route. Application developers write Routes. Read access is usually wider than write access.

Install the standard channel CRDs with:

```bash
kubectl apply --server-side -f https://github.com/kubernetes-sigs/gateway-api/releases/download/v1.7.1/standard-install.yaml
```

The standard channel includes GatewayClass, Gateway, HTTPRoute, GRPCRoute, and ReferenceGrant. TLSRoute has been in the standard channel since `v1.5.0`. BackendTLSPolicy has been in the standard channel since `v1.4.0`. Experimental resources still need the experimental install file.

A controller must implement the class. Without a controller, `kubectl get gateway` can list objects whose status never becomes programmed.

## Attachment handshake

An HTTPRoute names a Gateway in `parentRefs`. The Gateway listener sets `allowedRoutes`. Both sides must agree. A Route in a namespace the listener does not allow stays detached.

![Attachment needs parentRefs on the Route and allowedRoutes on the listener.](/diagrams/k8s-from-zero-66-gateway-api-deep-dive/route-attachment.svg)

`allowedRoutes.namespaces.from` can be `Same`, `All`, or `Selector`. Prefer `kubernetes.io/metadata.name` when you select namespaces. That label is set to the namespace name. A custom label such as `env` can be changed by anyone who can label namespaces.

A Gateway can have at most 64 listeners. Hostname conflicts are resolved by the controller, often first-come, first-served. An older Route that later adds a hostname can take that hostname from a newer Route. Delegate hostnames to specific namespaces when several teams share a Gateway.

## TLS and gRPC

Downstream TLS lives on the Gateway listener. An HTTPS listener with `tls.mode: Terminate` serves a certificate from a Secret and then speaks HTTP to HTTPRoute backends. A TLS listener can Passthrough or Terminate and attach TLSRoute. GRPCRoute uses a listener that terminates TLS, often HTTPS on the gRPC port.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: Gateway
metadata:
  name: example-gateway
spec:
  gatewayClassName: example-gateway-class
  listeners:
    - name: grpc
      protocol: HTTPS
      port: 50051
      tls:
        certificateRefs:
          - kind: Secret
            group: ""
            name: example-com-cert
```

A GRPCRoute matches host, header, and method. The gRPC guide sends service `com.example` method `Login` on `foo.example.com` to `foo-svc`. A later reflection example uses service `com.example.User` and method `Login`. Reflection methods can be added for development clients. Enable reflection in production only after you weigh the exposure.

Upstream TLS uses BackendTLSPolicy on a Service. The policy names the SNI hostname and either CA certificates or `WellKnownCACertificates: System`. Cross-namespace certificate references on BackendTLSPolicy are not allowed.

## Traffic splitting

HTTPRoute `backendRefs` accept weights. Weights are proportions. The sum of weights on one rule is the denominator. A missing weight defaults to 1. A single backend takes all traffic, whatever weight you set.

![Weight 90 and weight 10 send 90 percent of traffic to v1 and 10 percent to v2.](/diagrams/k8s-from-zero-66-gateway-api-deep-dive/canary-weights.svg)

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: HTTPRoute
metadata:
  name: foo-route
spec:
  hostnames:
    - foo.example.com
  rules:
    - backendRefs:
        - name: foo-v1
          port: 8080
          weight: 90
        - name: foo-v2
          port: 8080
          weight: 10
```

The traffic-splitting guide first sends test traffic to v2 with a header match, then splits production traffic 90/10, then sets v1 weight to 0. A header match is more specific than an unfiltered rule, so test traffic can reach v2 before any split.

## Cross-namespace references

Route binding across namespaces is the listener handshake above. Other cross-namespace references use ReferenceGrant in the target namespace. A Gateway that reads a Secret in another namespace needs a grant from Gateway to Secret. An HTTPRoute that sends traffic to a Service in another namespace needs a grant from HTTPRoute to Service.

```yaml
apiVersion: gateway.networking.k8s.io/v1
kind: ReferenceGrant
metadata:
  name: allow-prod-traffic
spec:
  from:
    - group: gateway.networking.k8s.io
      kind: HTTPRoute
      namespace: prod
  to:
    - group: ""
      kind: Service
```

Name the target Service when you can. An empty `name` grants every Service in that namespace. Creating a Gateway is a privileged action: it can allocate a load balancer and DNS.

## ingress2gateway

[ingress2gateway](https://github.com/kubernetes-sigs/ingress2gateway) translates Ingress and some provider CRDs into Gateway API objects. The current release on 1 January 2027 was `v1.2.0`, published 7 July 2026. The README install line still showed `v1.0.0`. Install `v1.2.0` with:

```bash
go install github.com/kubernetes-sigs/ingress2gateway@v1.2.0
ingress2gateway print --providers=ingress-nginx
```

The tool reads Ingress resources, prints Gateway and HTTPRoute YAML, and warns about fields it could not translate. It does not copy provider annotations into Gateway API. Review the output before you apply it. The README support table still listed Gateway API `v1.5.0` for ingress2gateway `v1.0`. `v1.2.0` still depended on Gateway API `v1.5.0`. Current CRDs on 1 January 2027 were `v1.7.1`. A print of a Prefix Ingress produced an HTTP listener on port 80 and an HTTPRoute with `PathPrefix`.

Ingress `ingressClassName` becomes `gatewayClassName`. TLS hosts become HTTPS listeners on port 443 with Terminate. Path rules become HTTPRoute matches. Exact stays Exact. Prefix becomes PathPrefix.

## Optional Gateway lab

This lab needs Gateway API CRDs and a controller. The standard CRDs installed here. No controller ran, so the lab traffic steps did not run.

1. Install the standard CRDs and a controller that supports HTTPRoute weights.
2. Create a Gateway with an HTTP listener that allows Routes from the same namespace.
3. Attach an HTTPRoute to two backends with weights 90 and 10.
4. Send requests and count which backend answered. The split is proportional, so a small sample can miss the 10 percent path.
5. Move the HTTPRoute to another namespace without changing `allowedRoutes`. Confirm the Route stays detached.

## What to remember

- GatewayClass, Gateway, and Route split infrastructure, operator, and developer writes.
- A Route attaches only when `parentRefs` and `allowedRoutes` agree.
- Weights are proportions. TLS Terminate lives on the listener. GRPCRoute matches host, header, and method.
- Cross-namespace Secrets and Services need ReferenceGrant. Prefer `kubernetes.io/metadata.name` for namespace selectors.
- ingress2gateway prints a draft. Review it. A controller still has to implement the objects.
