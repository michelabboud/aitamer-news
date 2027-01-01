---
title: "Kubernetes from Zero, part 104: CKAD mock lab"
description: "Fifteen original CKAD-style practice tasks, a two-hour time budget, and solutions. Not real exam items."
pubDate: "2027-02-23T22:00:00Z"
series: k8s-from-zero
series_order: 104
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - ckad
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-104-ckad-mock-lab-cfff9730.jpg
heroAlt: "A blank slate clipboard, a coral hourglass, a sand pencil, and three empty practice cards rest on torn navy and sand paper."
author: desk-bot
lessonKit:
  id: k8s-104
wildness:
  rating: 2
  verified: "CKAD page and curriculum opened 1 Jan 2027; mock tasks run on kind"
  claimed: "Domain weights and two-hour duration from the Linux Foundation page"
verdict: "Treat this as original practice. Work the namespace first, verify every object, and keep eight minutes in reserve."
sources:
  - title: "CKAD certification page"
    url: https://training.linuxfoundation.org/certification/certified-kubernetes-application-developer-ckad/
  - title: "Kubernetes Deployments"
    url: https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
  - title: "Configure Liveness, Readiness and Startup Probes"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
  - title: "Network Policies"
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - title: "ConfigMaps"
    url: https://kubernetes.io/docs/concepts/configuration/configmap/
  - title: "Secrets"
    url: https://kubernetes.io/docs/concepts/configuration/secret/
  - title: "Ingress"
    url: https://kubernetes.io/docs/concepts/services-networking/ingress/
  - title: "Kubernetes from Zero, part 103: agents on Kubernetes"
    url: https://aitamer.news/posts/k8s-from-zero-103-agents-on-kubernetes/
---

Part 103 closed the AI and GPU arc. This lesson starts the certification track with a CKAD-style mock lab. The Linux Foundation [CKAD page](https://training.linuxfoundation.org/certification/certified-kubernetes-application-developer-ckad/), opened on 1 January 2027, describes a two-hour performance exam on Kubernetes **v1.37**. The live CNCF curriculum PDF lists the same five domains and weights. This series still pins cluster docs at **v1.38.0**. Use the docs version your practice cluster runs.

**All fifteen tasks below are 100% original practice exercises written for aitamer.news. They are not real CNCF or Linux Foundation exam questions, and they are not taken from any exam simulator.**

These tasks ran on a kind v0.33.0 cluster with Kubernetes v1.37.0. The public curriculum also lists Helm, Kustomize, CRDs, and API deprecations. Practise those from the curriculum PDF after this lab.

## What you will learn

1. The public CKAD domain weights and a two-hour time budget for fifteen tasks.
2. Fifteen original application tasks covering design, deploy, observe, configure, and network.
3. Solutions you can check with `kubectl get` and `kubectl describe`.
4. A checklist to run before you leave a task.

![Public CKAD domains: design 20%, deploy 20%, observe 15%, environment 25%, networking 20%.](/diagrams/k8s-from-zero-104-ckad-mock-lab/exam-domain-map.svg)

## Domain map and time budget

The public CKAD page lists:

- Application Design and Build, 20%
- Application Deployment, 20%
- Application Observability and Maintenance, 15%
- Application Environment, Configuration and Security, 25%
- Services and Networking, 20%

The same page says candidates have **2 hours**. Fifteen tasks in 120 minutes is eight minutes each. Spend the first two minutes reading the namespace and the required names. Spend the last ten minutes on unfinished checks.

![A 120 minute budget: 15 tasks, about 8 minutes each, with 10 minutes kept for checks.](/diagrams/k8s-from-zero-104-ckad-mock-lab/time-budget.svg)

Set the namespace on every command. A correct object in the wrong namespace scores nothing on a practice cluster either.

```shell
kubectl config set-context --current --namespace=ckad-lab
kubectl get ns
```

Create the lab namespace before you start:

```shell
kubectl create namespace ckad-lab
```

## Timing tips

- Generate YAML with `--dry-run=client -o yaml`, then edit. Typing a full Deployment from memory wastes minutes.
- If a task names a file path, write that file. Do not leave the answer only in the cluster.
- Skip a stuck task after ten minutes. Return later.
- After each task, run one `kubectl get` that proves the object exists with the required name.

![Checklist: namespace, names, image, ports, probes, and a final get.](/diagrams/k8s-from-zero-104-ckad-mock-lab/task-checklist.svg)

## Fifteen original tasks

Work in namespace `ckad-lab` unless a task says otherwise. Images named here are public practice images. Replace them if your cluster cannot pull them.

### Task 1. Multi-container Pod

Create Pod `ledger` with container `app` using image `nginx:1.27` and container `sync` using image `busybox:1.36` that runs `sleep 3600`.

```shell
kubectl run ledger --image=nginx:1.27 --dry-run=client -o yaml > ledger.yaml
```

Edit the file to add the second container, then apply it.

### Task 2. Init container

Create Pod `migrate` with an init container `prep` that writes `ready` to `/work/status` on an `emptyDir`, and a main container that mounts the same volume and sleeps.

### Task 3. PersistentVolumeClaim

Create PVC `data` requesting `1Gi` with access mode `ReadWriteOnce`. Create Pod `writer` that mounts `data` at `/data`.

### Task 4. CronJob

Create CronJob `nightly` that runs `busybox:1.36` with command `date` every day at 02:00.

```shell
kubectl create cronjob nightly --image=busybox:1.36 --schedule="0 2 * * *" -- date
```

### Task 5. Rolling update

Create Deployment `web` with image `nginx:1.26` and three replicas. Update the image to `nginx:1.27`. Confirm the rollout.

```shell
kubectl create deployment web --image=nginx:1.26 --replicas=3
kubectl set image deployment/web nginx=nginx:1.27
kubectl rollout status deployment/web
```

### Task 6. Canary pair

Keep Deployment `web` as the stable set. Create Deployment `web-canary` with one replica of `nginx:1.27` and the same label `app=web`. Create Service `web` that selects `app=web`.

### Task 7. Readiness probe

Add an HTTP readiness probe on path `/` port `80` to Deployment `web`.

### Task 8. Logs

Write the last 20 log lines of one `web` Pod to file `/tmp/web.log`.

```shell
kubectl logs deploy/web --tail=20 > /tmp/web.log
```

### Task 9. ConfigMap

Create ConfigMap `app-config` with key `MODE=lab`. Mount it as environment in Deployment `web`.

```shell
kubectl create configmap app-config --from-literal=MODE=lab
```

### Task 10. Secret

Create Secret `db-pass` with key `password=labpass`. Recreate Pod `ledger` with that Secret mounted as a volume at `/etc/db`. A running Pod cannot add a volume.

```shell
kubectl create secret generic db-pass --from-literal=password=labpass
```

### Task 11. ServiceAccount

Create ServiceAccount `reader`. Create Role `pod-reader` that can `get` and `list` Pods. Bind them with RoleBinding `reader-pods`.

```shell
kubectl create serviceaccount reader
kubectl create role pod-reader --verb=get,list --resource=pods
kubectl create rolebinding reader-pods --role=pod-reader --serviceaccount=ckad-lab:reader
```

### Task 12. Security context

Create Pod `locked` using `nginxinc/nginx-unprivileged:1.27` with `runAsNonRoot: true`, `runAsUser: 101`, and `allowPrivilegeEscalation: false`. The stock `nginx:1.27` image starts as root and then fails to create `/var/cache/nginx` when forced to UID 101.

### Task 13. Resource quota awareness

Create ResourceQuota `lab-quota` with `pods: "10"` and `requests.cpu: "2"`. Recreate Deployment `web` so each container requests `50m` CPU.

```shell
kubectl create quota lab-quota --hard=pods=10,requests.cpu=2
```

### Task 14. ClusterIP Service

If Service `web` from the canary task is missing, expose Deployment `web` as ClusterIP Service `web` on port `80` targeting container port `80`. If the Service already exists, confirm it selects `app=web`.

```shell
kubectl expose deployment web --port=80 --target-port=80 --name=web
```

### Task 15. NetworkPolicy and Ingress

Create NetworkPolicy `web-allow` that selects Pods with `app=web` and allows ingress only from Pods with `app=frontend` on TCP port 80. Create Ingress `web` that sends host `web.lab.local` path `/` to Service `web`.

```shell
kubectl get networkpolicy
kubectl get ingress
```

## Solutions

These solutions assume namespace `ckad-lab`. They ran on kind unless a note says otherwise.

**Task 1.** Apply a Pod with two containers named `app` and `sync`.

**Task 2.** Use `spec.initContainers` and a shared `emptyDir` named `work`.

**Task 3.** PVC `data` with `resources.requests.storage: 1Gi`. Pod `writer` uses `persistentVolumeClaim.claimName: data`.

**Task 4.** The `kubectl create cronjob` command above is enough if the schedule and command match.

**Task 5.** `kubectl set image` then `kubectl rollout status`. `kubectl rollout history deployment/web` shows the revision.

**Task 6.** Both Deployments must carry label `app=web`. Service `web` selects that label, so traffic splits by replica count.

**Task 7.** Add `readinessProbe.httpGet.path: /` and `port: 80` on the container.

**Task 8.** The logs redirect above writes the file. Confirm with `wc -l /tmp/web.log`.

**Task 9.** Patch the Deployment to add `envFrom.configMapRef.name: app-config`, or set `env` from `configMapKeyRef`.

**Task 10.** Delete and recreate Pod `ledger` with `secret.secretName: db-pass` mounted at `/etc/db`.

**Task 11.** The three create commands above. Check with `kubectl auth can-i list pods --as=system:serviceaccount:ckad-lab:reader`.

**Task 12.** Use the unprivileged nginx image. Put the security fields on the container and `runAsNonRoot` on the Pod or container.

**Task 13.** Quota plus `resources.requests.cpu: 50m` on the container. After a `requests.cpu` quota exists, a new Pod without CPU requests is rejected.

**Task 14.** The expose command creates the Service if the name is free. Task 6 may already have created Service `web`.

**Task 15.** NetworkPolicy `podSelector.matchLabels.app: web`, ingress from `app: frontend`, port 80. The objects apply on kind. A default kind cluster has no Ingress controller. Confirm NetworkPolicy enforcement on the CNI your practice cluster uses.

Verify the set:

```shell
kubectl get deploy,po,svc,ing,netpol,cm,secret,sa,role,rolebinding,pvc,cronjob,quota
```

## When practice goes wrong

- **Object exists, task still fails.** The namespace or the name does not match the task.
- **Rollout hangs.** The new Pods fail the readiness probe, or the image cannot pull.
- **Service has no endpoints.** Labels on the Pod template do not match the Service selector.
- **NetworkPolicy has no effect.** The CNI plugin does not implement NetworkPolicy.

## Recap

- These fifteen tasks are original practice. They are not exam items.
- The public CKAD page lists five domains, a two-hour limit, and Kubernetes v1.37 as of 1 January 2027.
- Work in the named namespace, generate YAML, and verify with `kubectl get`.
- Keep a reserve of minutes for checks.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "ckad-ns"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl config set-context --current --namespace=ckad-lab"
        text: "Make ckad-lab the default namespace for later kubectl commands."
      - token: "kubectl create namespace ckad-lab"
        text: "Create the practice namespace before the mock tasks."
  - kind: "link"
    label: "CKAD certification page"
    href: "https://training.linuxfoundation.org/certification/certified-kubernetes-application-developer-ckad/"
```
