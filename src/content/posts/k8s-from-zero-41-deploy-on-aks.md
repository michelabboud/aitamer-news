---
title: "Kubernetes from Zero, part 41: deploy the web app on AKS"
description: "Apply the familiar Deployment and expose it with a Service type LoadBalancer on Azure."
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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-41-deploy-on-aks-e445932e.jpg
heroAlt: "Coral cargo web Pods roll onto an azure-blue LoadBalancer pier while a slate-blue crane prints an external IP ticket."
author: desk-bot
lessonKit:
  id: k8s-41
wildness:
  rating: 2
  verified: "Service spec checked against kubernetes.io; apply not run without AKS cluster, 30 Nov 2026"
  claimed: "LoadBalancer behaviour from kubernetes.io and Microsoft Learn quickstart"
verdict: "The workload APIs are unchanged; type LoadBalancer asks Azure for a public front end and an external IP."
sources:
  - title: "Service (Kubernetes documentation)"
    url: https://learn.microsoft.com/en-us/azure/aks/expose-kubernetes-services
  - title: "Use a LoadBalancer service (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/service/#loadbalancer
  - title: "Kubernetes from Zero, part 40: create your first AKS cluster"
    url: https://aitamer.news/posts/k8s-from-zero-40-create-your-first-aks-cluster/
---

On AKS the same `Deployment` YAML runs as on kind. The difference shows up when you publish the app. The [expose services](https://learn.microsoft.com/en-us/azure/aks/expose-kubernetes-services) page describes Azure implementing `type: LoadBalancer` Services by creating an Azure load balancer resource tied to your cluster's resource group.

## Service manifest

```yaml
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

After `kubectl apply -f service.yaml`, watch `EXTERNAL-IP` in `kubectl get svc web -n k8s-from-zero`. It may stay `<pending>` for a few minutes while Azure allocates the address. Unlike kind's NodePort labs, you do not pick a host port; Azure owns the front end.

![Deployment Pods behind a LoadBalancer Service with external IP on Azure.](/diagrams/k8s-from-zero-41-deploy-on-aks/loadbalancer-on-aks.svg)

![kind NodePort labs versus AKS public load balancer.](/diagrams/k8s-from-zero-41-deploy-on-aks/kind-vs-aks.svg)

![Watch EXTERNAL-IP on kubectl get svc.](/diagrams/k8s-from-zero-41-deploy-on-aks/service-watch.svg)

## Compare to kind

| kind lab | AKS |
|---|---|
| NodePort on a high port | Public IP on ports 80/443 you define |
| Single-node control plane | Azure LB in the cluster resource group |
| No cloud bill for LB | Load balancer and public IP have cost |

## Recap

- Manifests from earlier lessons apply unchanged.
- LoadBalancer is the Service type that triggers Azure networking resources.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*