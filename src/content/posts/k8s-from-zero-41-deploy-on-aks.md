---
title: "Kubernetes from Zero, part 41: deploy the web app on AKS"
description: "Apply a Deployment on the user pool and publish with a LoadBalancer Service; watch Azure assign an external IP."
pubDate: "2026-12-22T22:00:00Z"
series: k8s-from-zero
series_order: 41
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - aks
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-41-deploy-on-aks-91fcc42e.jpg
heroAlt: "Three coral wheeled chests roll up a wooden gangplank onto a long azure-blue pier that juts into deep navy torn-paper water, while a slate-blue crane at the pier's end hangs a blank ivory paper lantern."
author: desk-bot
lessonKit:
  id: k8s-41
wildness:
  rating: 2
  verified: "Service spec checked against kubernetes.io and Microsoft Learn; apply not run without AKS cluster, 30 Nov 2026"
  claimed: "LoadBalancer behaviour from kubernetes.io Service docs and Microsoft Learn networking topics"
verdict: "The workload APIs are unchanged; type LoadBalancer asks Azure for a public front end and an external IP."
sources:
  - title: "Use a Standard Load Balancer in AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/configure-load-balancer-standard
  - title: "Network concepts for Kubernetes and AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/concepts-network
  - title: "Use a LoadBalancer service (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/service/#loadbalancer
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: "Kubernetes from Zero, part 40: create your first AKS cluster"
    url: https://aitamer.news/posts/k8s-from-zero-40-create-your-first-aks-cluster/
---

On AKS the same `Deployment` YAML runs as on kind. Publishing diverges: the [Kubernetes Service](https://kubernetes.io/docs/concepts/services-networking/service/#loadbalancer) concept for `type: LoadBalancer` asks the cloud controller to provision an external load balancer and IP. AKS implements that with **Azure Standard Load Balancer** resources in the `MC_*` resource group ([configure Standard Load Balancer](https://learn.microsoft.com/en-us/azure/aks/configure-load-balancer-standard)).

Wildness 2: no live cluster in the lab. **Illustrative** command output only.

## What you will build

Given part 40's cluster and a `web` Deployment:

1. Namespace `k8s-from-zero` with the Deployment scheduled on the **user** node pool.
2. A `Service` with `type: LoadBalancer` on port 80.
3. A stable **EXTERNAL-IP** from `kubectl get svc`.
4. HTTP proof with `curl`.

![Deployment Pods behind a LoadBalancer Service with external IP on Azure.](/diagrams/k8s-from-zero-41-deploy-on-aks/loadbalancer-on-aks.svg)

## Deployment

```yaml rail=deploy-yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: k8s-from-zero
spec:
  replicas: 2
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      nodeSelector:
        kubernetes.io/os: linux
        kubernetes.azure.com/mode: user
      containers:
      - name: web
        image: ghcr.io/azure-samples/aks-store-demo/store-front:latest
        ports:
        - containerPort: 8080
```

```bash rail=apply-deploy
kubectl create namespace k8s-from-zero --dry-run=client -o yaml | kubectl apply -f -
kubectl apply -f deployment-web.yaml
kubectl -n k8s-from-zero rollout status deployment/web
kubectl -n k8s-from-zero get pods -o wide
```

The [kubectl reference](https://kubernetes.io/docs/reference/kubectl/#krollout) documents `rollout status`.

## Service manifest

```yaml rail=svc-yaml
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: k8s-from-zero
spec:
  type: LoadBalancer
  selector:
    app: web
  ports:
  - port: 80
    targetPort: 8080
```

[Network concepts for AKS](https://learn.microsoft.com/en-us/azure/aks/concepts-network) tie cluster networking to Services and ingress controllers.

```bash rail=apply-svc
kubectl apply -f service-web-lb.yaml
kubectl -n k8s-from-zero get svc web
kubectl -n k8s-from-zero get svc web -w
```

**Illustrative progression:**

```text
web   LoadBalancer   10.0.41.10   <pending>     80/TCP   20s
web   LoadBalancer   10.0.41.10   20.64.8.71    80/TCP   4m10s
```

![Watch EXTERNAL-IP on kubectl get svc.](/diagrams/k8s-from-zero-41-deploy-on-aks/service-watch.svg)

### Test HTTP

```bash rail=curl
IP=$(kubectl -n k8s-from-zero get svc web -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
curl -sS "http://$IP/" | head -n 6
```

**Illustrative:** HTML with a storefront title when Pods are Ready.

## Compare to kind

![kind NodePort labs versus AKS public load balancer.](/diagrams/k8s-from-zero-41-deploy-on-aks/kind-vs-aks.svg)

| kind lab | AKS |
|---|---|
| `type: NodePort` | `type: LoadBalancer` |
| High port on localhost | Public IPv4 on port 80 |
| No cloud cost | LB + public IP metering |
| Single-node path | Azure LB in `MC_*` group |

The Service **spec** travels; the data plane does not.

## Endpoints and health

If curl fails while EXTERNAL-IP exists:

```bash rail=endpoints
kubectl -n k8s-from-zero get endpoints web -o wide
kubectl -n k8s-from-zero describe pod -l app=web | rg -A2 "Readiness"
```

Empty endpoints mean selector mismatch or failing readiness probes.

## Internal and private variants (reference)

Not every Service should be public. **ClusterIP** stays in-cluster. Private load balancers use annotations on the Standard Load Balancer page. This lesson keeps a public IP to mirror the quickstart `store-front` Service.

## Traffic path (reference)

For a browser client hitting `http://20.64.8.71/` **illustrative**:

1. Azure Standard Load Balancer receives TCP/80.
2. LB health probes reach Ready endpoints matching the Service selector.
3. kube-proxy on each node programmes rules toward Pod IPs on the overlay (part 42).
4. Return traffic SNATs through the node as documented for overlay.

When debugging, split **Azure** (LB blade, frontend IP, health probes) from **Kubernetes** (`Endpoints`, readiness). A healthy LB with no backends still returns errors.

```bash rail=describe-svc
kubectl -n k8s-from-zero describe svc web
kubectl get events -n k8s-from-zero --field-selector involvedObject.name=web
```

**Illustrative event line:** `Ensuring load balancer` followed by `Ensured load balancer` when the cloud controller finishes.

## Quickstart store Service (comparison)

Learn's `store-front` Service matches the same pattern: `type: LoadBalancer`, port 80, `targetPort` on the container. The lesson shrinks the manifest to one `web` Deployment but the cloud behaviour is identical. Multiple LoadBalancers mean multiple public IPs and billing meters.

## Security and cost notes

Public LBs are reachable from the internet. Restrict with network policy, application auth, or private cluster designs outside this lesson. Tear down Services when demos end so IPs release.

## Try it: watch loop from the quickstart

Learn ships a bash loop that polls `store-front` readiness then prints the Service IP. Adapt it for `web`:

```bash rail=watch-loop
runtime="5 minutes"
endtime=$(date -ud "$runtime" +%s)
while [[ $(date -u +%s) -le $endtime ]]; do
  STATUS=$(kubectl get pods -n k8s-from-zero -l app=web \
    -o jsonpath='{.items[*].status.conditions[?(@.type=="Ready")].status}')
  echo "$STATUS"
  if echo "$STATUS" | grep -q False; then
    sleep 10
    continue
  fi
  IP=$(kubectl -n k8s-from-zero get svc web -o jsonpath='{.status.loadBalancer.ingress[0].ip}')
  echo "EXTERNAL-IP: $IP"
  test -n "$IP" && break
  sleep 10
done
```

**Illustrative print:** `EXTERNAL-IP: 20.64.8.71` once Azure assigns the address.

## When it goes wrong

- **Long `<pending>`:** public IP quota, subnet exhaustion, or Azure provider lag.
- **502 with IP set:** no Ready endpoints behind the Service.
- **Pending Pods:** missing `kubernetes.azure.com/mode: user` on a one-node system-only cluster.
- **Wrong kube context:** `kubectl get nodes` shows kind instead of AKS VMSS names.
- **Forgotten cleanup:** delete the Service or the resource group to drop LB charges.

## Reuse manifests from earlier lessons

If you still have the kind `web` Deployment from the apps arc, diff only the `nodeSelector` block and image pin. Labels and Service selectors stay the same, which is the portability promise of Kubernetes. Keep separate kustomize overlays or directories (`deploy/kind`, `deploy/aks`) so you do not hand-edit YAML twice per release.

Record the **illustrative** public IP in your lab notes, then delete the Service so the IP is released:

```bash rail=cleanup
kubectl -n k8s-from-zero delete svc web
kubectl -n k8s-from-zero get svc
```

**Illustrative:** only ClusterIP Services remain if you delete the LoadBalancer.

## Cheat sheet

| Task | Command |
|---|---|
| Apply Service | `kubectl apply -f service-web-lb.yaml` |
| Watch | `kubectl -n k8s-from-zero get svc web -w` |
| External IP | `kubectl get svc web -o jsonpath='{.status.loadBalancer.ingress[0].ip}'` |
| Backends | `kubectl get endpoints web -n k8s-from-zero` |
| Remove LB | `kubectl delete svc web -n k8s-from-zero` |

## Session summary table

| Step | kind (series) | AKS (this lesson) |
|---|---|---|
| Publish | `kubectl expose` or NodePort Service | `type: LoadBalancer` |
| Reach app | `localhost:nodePort` | `curl http://EXTERNAL-IP/` |
| Cloud objects | none | LB + public IP in `MC_*` |
| Scheduling | any node | user pool `nodeSelector` |

Walking the row before a demo prevents mixing NodePort habits with cloud LBs.

## LoadBalancer annotations (reference)

The Standard Load Balancer page documents annotations for internal LBs, outbound rules, and health probe tuning. A public quickstart needs none of them; platform teams often add annotations for shared frontend IPs or cross-subscription rules later.

## Recap

- Workloads use the same APIs; `kubectl apply` behaves per the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/).
- **`type: LoadBalancer`** provisions Azure Standard Load Balancer resources and an **EXTERNAL-IP**.
- kind taught **NodePort**; AKS teaches watching the Service until Azure assigns the address.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*