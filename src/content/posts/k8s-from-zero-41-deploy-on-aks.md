---
title: "Kubernetes from Zero, part 41: deploy the web app on AKS"
description: "Apply a Deployment on the user pool and publish with a LoadBalancer Service; watch Azure assign an external IP."
pubDate: "2026-12-22T22:00:00Z"
specimen: 1731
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
  verified: "Specs checked vs kubernetes.io and Learn 8 Dec 2026; image smoke-tested; not applied on an AKS cluster"
  claimed: "LoadBalancer behaviour from kubernetes.io Service docs and Microsoft Learn networking topics"
verdict: "The workload APIs are unchanged; type LoadBalancer asks Azure for a public front end and an external IP."
sources:
  - title: "Use a Standard Load Balancer in AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/configure-load-balancer-standard
  - title: "Network concepts for Kubernetes and AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/concepts-network
  - title: "Use an internal load balancer with AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/internal-lb
  - title: "Deploy an AKS cluster using Azure CLI (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/learn/quick-kubernetes-deploy-cli
  - title: "AKS Store demo (Azure-Samples, GitHub)"
    url: https://github.com/Azure-Samples/aks-store-demo
  - title: "Use a LoadBalancer service (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/service/#loadbalancer
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: "Kubernetes from Zero, part 40: create your first AKS cluster"
    url: https://aitamer.news/posts/k8s-from-zero-40-create-your-first-aks-cluster/
---

On AKS the same `Deployment` YAML runs as on kind. Publishing diverges: the [Kubernetes Service](https://kubernetes.io/docs/concepts/services-networking/service/#loadbalancer) concept for `type: LoadBalancer` asks the cloud controller to provision an external load balancer and IP. AKS implements that with **Azure Standard Load Balancer** resources in the `MC_*` resource group ([configure Standard Load Balancer](https://learn.microsoft.com/en-us/azure/aks/configure-load-balancer-standard)).

aitamer.news did not apply these manifests to an AKS cluster for this lesson, so every output block is labelled **illustrative**. The container image was pulled and started locally on 8 Dec 2026 to confirm it serves HTTP and answers `/health` on port 8080. Addresses use the documentation range 203.0.113.0/24; your cluster gets a real Azure public IP.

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
        image: ghcr.io/azure-samples/aks-store-demo/store-front:2.2.0
        ports:
        - containerPort: 8080
        readinessProbe:
          httpGet:
            path: /health
            port: 8080
          periodSeconds: 3
```

This is the `store-front` container from Microsoft's [AKS Store sample](https://github.com/Azure-Samples/aks-store-demo), which the Learn quickstart deploys as `:latest`. The lesson pins release `2.2.0` so a rerun next month starts the same image, and uses a readiness probe like the quickstart's on `/health`, so the Service only sends traffic to Pods that answer. On its own, without the sample's order and product services, the storefront page loads but its product calls fail; that is fine for proving the network path.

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

**Illustrative progression** (`-w` prints a new line each time the Service changes; press Ctrl+C to stop watching):

```text
web   LoadBalancer   10.0.41.10   <pending>     80/TCP   20s
web   LoadBalancer   10.0.41.10   203.0.113.41  80/TCP   1m12s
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
kubectl -n k8s-from-zero get endpointslices -l kubernetes.io/service-name=web
kubectl -n k8s-from-zero get pods -l app=web -o wide
```

An empty ENDPOINTS column (`<unset>`) means the Service selector matches no Pods, or the matching Pods are not `Ready` because the `/health` readiness probe is failing. The `READY` column of the Pod list (`1/1` versus `0/1`) tells you which.

## Internal and private variants (reference)

Not every Service should be public. **ClusterIP** stays in-cluster. For an Azure load balancer that only has a private IP in the cluster's virtual network, the [internal load balancer](https://learn.microsoft.com/en-us/azure/aks/internal-lb) page adds the annotation `service.beta.kubernetes.io/azure-load-balancer-internal: "true"` to a `type: LoadBalancer` Service. This lesson keeps a public IP to mirror the quickstart `store-front` Service.

## Traffic path (reference)

For a browser client hitting the illustrative `http://203.0.113.41/`:

1. The Azure Standard Load Balancer in the `MC_*` group receives TCP port 80 on its public frontend IP.
2. It spreads connections across the cluster's nodes, using health probes to skip nodes that do not answer.
3. On the node, the Service rules (kube-proxy, or Cilium on clusters that use the Cilium data plane) forward the connection to a `Ready` Pod that matches `app: web`, on port 8080.
4. The Pod answers over the same connection.

When debugging, split **Azure** (LB blade, frontend IP, health probes) from **Kubernetes** (`EndpointSlices`, readiness). A healthy LB with no backends still returns errors.

```bash rail=describe-svc
kubectl -n k8s-from-zero describe svc web
kubectl get events -n k8s-from-zero --field-selector involvedObject.name=web
```

**Illustrative event line:** `Ensuring load balancer` followed by `Ensured load balancer` when the cloud controller finishes.

## Quickstart store Service (comparison)

Learn's `store-front` Service matches the same pattern: `type: LoadBalancer`, port 80, `targetPort` 8080 on the container. The lesson shrinks the manifest to one `web` Deployment but the cloud behaviour is identical. Each extra `LoadBalancer` Service gets its own frontend public IP, and each public IP is billed.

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

**Illustrative print:** `EXTERNAL-IP: 203.0.113.41` once Azure assigns the address.

## When it goes wrong

- **Long `<pending>`:** read the events in `kubectl describe svc web`. Public IP quota and permission errors from the cloud provider show up there.
- **Connection refused or timeout with the IP set:** no `Ready` endpoints behind the Service. Check `kubectl get endpointslices -l kubernetes.io/service-name=web`.
- **Pending Pods:** the Deployment's `kubernetes.azure.com/mode: user` nodeSelector needs the User pool from part 40. Without one, the scheduler reports FailedScheduling.
- **Wrong kube context:** `kubectl get nodes` shows kind instead of AKS VMSS names.
- **Forgotten cleanup:** delete the Service or the resource group to drop LB charges.

## Reuse manifests from earlier lessons

If you still have the kind `web` Deployment from the apps arc, diff only the `nodeSelector` block and image pin. Labels and Service selectors stay the same, which is the portability promise of Kubernetes. Keep separate kustomize overlays or directories (`deploy/kind`, `deploy/aks`) so you do not hand-edit YAML twice per release.

Record the **illustrative** public IP in your lab notes, then delete the Service so the IP is released:

```bash rail=cleanup
kubectl -n k8s-from-zero delete svc web
kubectl -n k8s-from-zero get svc
```

**Illustrative:** `No resources found in k8s-from-zero namespace.` The `web` Service was the only one, and Azure releases its public IP shortly after.

## Cheat sheet

| Task | Command |
|---|---|
| Apply Service | `kubectl apply -f service-web-lb.yaml` |
| Watch | `kubectl -n k8s-from-zero get svc web -w` |
| External IP | `kubectl get svc web -o jsonpath='{.status.loadBalancer.ingress[0].ip}'` |
| Backends | `kubectl get endpointslices -n k8s-from-zero -l kubernetes.io/service-name=web` |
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

```rail
id: "deploy-yaml"
items:
  - kind: "explain"
    label: "Explain this manifest"
    lines:
      - token: "kind: Deployment"
        text: "The same workload object you used on kind. AKS does not change it."
      - token: "replicas: 2"
        text: "Two Pods, so the Service has more than one backend."
      - token: "app: web"
        text: "The label the ReplicaSet selects and the Service will select."
      - token: "kubernetes.io/os: linux"
        text: "Schedule only on Linux nodes."
      - token: "kubernetes.azure.com/mode: user"
        text: "An AKS node label: schedule only on User pool nodes, keeping the app off the system pool."
      - token: "store-front:2.2.0"
        text: "The AKS Store sample's web front end, pinned to release 2.2.0."
      - token: "containerPort: 8080"
        text: "The port the container listens on. The Service's targetPort points here."
      - token: "readinessProbe"
        text: "The kubelet calls GET /health on port 8080. Until it succeeds the Pod is not Ready and gets no Service traffic."
```

```rail
id: "apply-deploy"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl create namespace k8s-from-zero --dry-run=client -o yaml"
        text: "Print the Namespace manifest without creating anything."
      - token: "kubectl apply -f -"
        text: "Apply that manifest from stdin. Unlike create, this does not fail if the namespace already exists."
      - token: "kubectl apply -f deployment-web.yaml"
        text: "Create the Deployment from the file you saved."
      - token: "rollout status deployment/web"
        text: "Wait until the new Pods are available, then exit."
      - token: "get pods -o wide"
        text: "Show the Pods with their node, which should be the userpool1 node."
```

```rail
id: "svc-yaml"
items:
  - kind: "explain"
    label: "Explain this manifest"
    lines:
      - token: "kind: Service"
        text: "A stable front for a set of Pods."
      - token: "type: LoadBalancer"
        text: "Ask the cloud provider for an external load balancer. On AKS that is an Azure Standard Load Balancer with a public IP."
      - token: "app: web"
        text: "The selector: Ready Pods with this label become the Service's endpoints."
      - token: "port: 80"
        text: "The port clients connect to on the external IP."
      - token: "targetPort: 8080"
        text: "The container port traffic is forwarded to."
```

```rail
id: "apply-svc"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl apply -f service-web-lb.yaml"
        text: "Create the Service from the file you saved."
      - token: "get svc web"
        text: "Show the Service once. EXTERNAL-IP starts as pending."
      - token: "-w"
        text: "Watch: keep the command running and print a line whenever the Service changes. Press Ctrl+C to stop."
```

```rail
id: "curl"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "IP=$("
        text: "Store the output of the command inside the parentheses in the shell variable IP."
      - token: "-o jsonpath='{.status.loadBalancer.ingress[0].ip}'"
        text: "Print only the first external IP the cloud provider wrote into the Service status."
      - token: "curl -sS"
        text: "Fetch the page quietly, but still show errors."
      - token: "\"http://$IP/\""
        text: "Port 80 on the external IP."
      - token: "head -n 6"
        text: "Show only the first 6 lines of the HTML."
```

```rail
id: "endpoints"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "get endpointslices"
        text: "List the EndpointSlices for the Service: the Pod IPs and ports currently behind it. An empty list means nothing will answer."
      - token: "get pods -l app=web"
        text: "List the Pods the selector should match, with their READY column."
```

```rail
id: "describe-svc"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "describe svc web"
        text: "Show the Service in detail, including the load balancer ingress and recent events."
      - token: "get events"
        text: "List events in the namespace."
      - token: "--field-selector involvedObject.name=web"
        text: "Keep only events about objects named web, such as the Service's load balancer events."
```

```rail
id: "watch-loop"
items:
  - kind: "explain"
    label: "Explain this script"
    lines:
      - token: "runtime=\"5 minutes\""
        text: "How long to keep polling."
      - token: "date -ud \"$runtime\" +%s"
        text: "GNU date: the time five minutes from now, as seconds since 1970."
      - token: "while"
        text: "Loop until the deadline passes."
      - token: "{.items[*].status.conditions[?(@.type==\"Ready\")].status}"
        text: "For every web Pod, print the status of its Ready condition: True or False."
      - token: "grep -q False"
        text: "If any Pod is not Ready yet, wait 10 seconds and poll again."
      - token: "{.status.loadBalancer.ingress[0].ip}"
        text: "Then read the external IP from the Service."
      - token: "test -n \"$IP\" \u0026\u0026 break"
        text: "Stop as soon as the IP is set; otherwise keep polling."
```

```rail
id: "cleanup"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "delete svc web"
        text: "Delete the Service. The cloud provider then removes its load balancer rules and releases the public IP."
      - token: "get svc"
        text: "Confirm no Service is left in the namespace."
```
