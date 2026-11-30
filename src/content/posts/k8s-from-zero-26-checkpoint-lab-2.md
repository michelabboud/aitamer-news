---
title: "Kubernetes from Zero, part 26: checkpoint lab 2, ten broken apps to fix"
description: "A timed troubleshooting lab: apply ten broken apps to one namespace, find each fault from its status, events and logs, fix it, and grade with a script."
pubDate: "2026-12-07T22:00:00Z"
specimen: 1580
series: k8s-from-zero
series_order: 26
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - troubleshooting
  - lab
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-26-checkpoint-lab-2-0ecae336.jpg
heroAlt: "A deep-navy cut-paper sailboat sits in a wooden dry dock with three cream patches on its hull and a rust-red patch being hammered on, beside a navy toolbox, with a slate-blue ship's wheel in the upper left."
author: desk-bot
lessonKit:
  id: k8s-26
wildness:
  rating: 1
  verified: "Broke, diagnosed, fixed and graded all ten apps on kind v0.33.0, node v1.37.0, kubectl v1.37.2, 10 Nov 2026"
  claimed: "Exam format notes come from the Linux Foundation CKA page; the ten faults are our own"
verdict: "Read the STATUS column first, then describe and events, then logs; most broken apps tell you exactly what is wrong if you look in the right object."
sources:
  - title: "Debug Pods (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/
  - title: "Debug Services (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/
  - title: "Debug Running Pods (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/debug/debug-application/debug-running-pod/
  - title: "Pod Lifecycle (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/pods/pod-lifecycle/
  - title: "Persistent Volumes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/storage/persistent-volumes/
  - title: "Jobs (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/controllers/job/
  - title: "Horizontal Pod Autoscaling (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
  - title: "Certified Kubernetes Administrator (CKA) (Linux Foundation Training)"
    url: https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/
  - title: "Kubernetes from Zero, part 25: autoscaling Pods with the HPA, VPA and in-place resize"
    url: https://aitamer.news/posts/k8s-from-zero-25-autoscaling-pods/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 25](https://aitamer.news/posts/k8s-from-zero-25-autoscaling-pods/) you let the cluster scale your Pods. That closes the second arc of this series: storage, StatefulSets, Jobs, sidecars, scheduling, Ingress, RBAC, troubleshooting, power tools, k9s and autoscaling. This part checks that the troubleshooting habits stuck. You apply ten small apps to one namespace. Each one is broken in a single, realistic way. Your job is to find every fault from what the cluster tells you, fix it in the YAML, and get ten PASS lines from a grading script. You need the kind cluster from part 3, the `k8s-from-zero` namespace, metrics-server from part 25, and 40 minutes. We tested every step on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2.

## What you will build

Nothing new this time: you repair. The ten apps are named after what they pretend to be (a shop, a worker, an API, a cache and so on), and their faults show up in three places. Four show in the `STATUS` column of `kubectl get pods`. Two leave a Pod `Pending`. Four look fine at first glance and only break when you look at the Service, the readiness column or the autoscaler.

![The ten apps grouped by where the symptom shows: shop, worker, api and cache in the Pod STATUS column; the report Job and the uploads Pod Pending; blog, docs, status and the search HPA running but still broken, with the HPA highlighted because the fault hides in an object other than the Pod.](/diagrams/k8s-from-zero-26-checkpoint-lab-2/broken-cluster-map.svg)

## How the lab works

Troubleshooting is a large part of the real Kubernetes exams. The Linux Foundation's [CKA page](https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/) gives troubleshooting 30% of the Certified Kubernetes Administrator exam, a 2-hour, performance-based test; when we read the page on 10 Nov 2026 it said the exam was based on Kubernetes v1.37. This lab is our own task set, built only from what this series has taught. It is not exam content.

House rules:

- Work in the namespace `k8s-from-zero`. Use kubectl and the kubernetes.io docs. Do not read the solutions below until the clock stops.
- Fix the YAML files and apply them again. A fix made only with `kubectl edit` counts for the grader, but you lose it the next time someone applies the files.
- Each app has exactly one fault. Do not rewrite an app from scratch; find the one line.
- The intended behaviour of each app is in the table below. That is your spec.
- Start the clock when you run `kubectl apply -f broken/`.

App 10 needs metrics-server from part 25. Check your client version and that the metrics API is available before you start:

```bash rail=check-metrics-api
kubectl version | head -2; kubectl get apiservice v1beta1.metrics.k8s.io
```

```text
Client Version: v1.37.2
Kustomize Version: v5.8.1
NAME                     SERVICE                      AVAILABLE   AGE
v1beta1.metrics.k8s.io   kube-system/metrics-server   True        9m35s
```

## The tasks

| # | App | What it should do | Budget |
|---|---|---|---|
| 1 | `shop` | One nginx 1.29 Pod, ready | 3 min |
| 2 | `worker` | One busybox Pod that prints `working on redis://queue:6379` and keeps running | 4 min |
| 3 | `api` | One Pod that reads `LOG_LEVEL` from the ConfigMap `api-settings` | 4 min |
| 4 | `cache` | One Pod that holds about 48 MB in memory and keeps running | 4 min |
| 5 | `report` | A Job that prints `report done` and succeeds | 4 min |
| 6 | `uploads` | A Pod with a 1Gi claim from the cluster's default StorageClass | 5 min |
| 7 | `blog` | Two nginx Pods behind the Service `blog` | 4 min |
| 8 | `docs` | One nginx Pod that answers on `http://docs/` | 4 min |
| 9 | `status` | One nginx Pod that becomes ready | 4 min |
| 10 | `search` | One nginx Pod with an HPA that can read its CPU | 4 min |

Here are the ten files. Put them in a folder called `broken/`; copy the folder to `fixed/` before you start, and make your changes in `fixed/`.

Save as `broken/01-shop.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: shop
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: shop
  template:
    metadata:
      labels:
        app.kubernetes.io/name: shop
    spec:
      containers:
        - name: web
          image: nginx:1.29-alpne
```

Save as `broken/02-worker.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: worker
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: worker
  template:
    metadata:
      labels:
        app.kubernetes.io/name: worker
    spec:
      containers:
        - name: worker
          image: busybox:1.37
          command: ["sh", "-c", "test -n \"$QUEUE_URL\" || { echo 'QUEUE_URL is not set'; exit 1; }; echo working on $QUEUE_URL; sleep 3600"]
```

Save as `broken/03-api.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: api-settings
  namespace: k8s-from-zero
data:
  LOG_LEVEL: info
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: api
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: api
  template:
    metadata:
      labels:
        app.kubernetes.io/name: api
    spec:
      containers:
        - name: api
          image: busybox:1.37
          command: ["sh", "-c", "echo log level $LOG_LEVEL; sleep 3600"]
          env:
            - name: LOG_LEVEL
              valueFrom:
                configMapKeyRef:
                  name: api-config
                  key: LOG_LEVEL
```

Save as `broken/04-cache.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: cache
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: cache
  template:
    metadata:
      labels:
        app.kubernetes.io/name: cache
    spec:
      containers:
        - name: cache
          image: busybox:1.37
          # Fills a shell variable with about 48 MB and keeps it in memory.
          command: ["sh", "-c", "blob=$(head -c 48000000 /dev/zero | tr '\\0' x); echo cache warm; sleep 3600"]
          resources:
            requests:
              memory: 32Mi
            limits:
              memory: 32Mi
```

Save as `broken/05-report.yaml`:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: report
  namespace: k8s-from-zero
spec:
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: report
          image: busybox:1.37
          command: ["sh", "-c", "echo report done"]
          resources:
            requests:
              cpu: "64"
              memory: 16Mi
```

Save as `broken/06-uploads.yaml`:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: uploads
  namespace: k8s-from-zero
spec:
  accessModes: ["ReadWriteOnce"]
  storageClassName: fast-ssd
  resources:
    requests:
      storage: 1Gi
---
apiVersion: v1
kind: Pod
metadata:
  name: uploads
  namespace: k8s-from-zero
spec:
  containers:
    - name: app
      image: busybox:1.37
      command: ["sh", "-c", "date > /data/started; sleep 3600"]
      volumeMounts:
        - name: data
          mountPath: /data
  volumes:
    - name: data
      persistentVolumeClaim:
        claimName: uploads
```

Save as `broken/07-blog.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: blog
  namespace: k8s-from-zero
spec:
  replicas: 2
  selector:
    matchLabels:
      app.kubernetes.io/name: blog
  template:
    metadata:
      labels:
        app.kubernetes.io/name: blog
    spec:
      containers:
        - name: web
          image: nginx:1.29-alpine
          ports:
            - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: blog
  namespace: k8s-from-zero
spec:
  selector:
    app.kubernetes.io/name: blog-web
  ports:
    - port: 80
      targetPort: 80
```

Save as `broken/08-docs.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: docs
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: docs
  template:
    metadata:
      labels:
        app.kubernetes.io/name: docs
    spec:
      containers:
        - name: web
          image: nginx:1.29-alpine
          ports:
            - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: docs
  namespace: k8s-from-zero
spec:
  selector:
    app.kubernetes.io/name: docs
  ports:
    - port: 80
      targetPort: 8080
```

Save as `broken/09-status.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: status
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: status
  template:
    metadata:
      labels:
        app.kubernetes.io/name: status
    spec:
      containers:
        - name: web
          image: nginx:1.29-alpine
          ports:
            - containerPort: 80
          readinessProbe:
            httpGet:
              path: /healthz
              port: 80
            periodSeconds: 5
```

Save as `broken/10-search.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: search
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: search
  template:
    metadata:
      labels:
        app.kubernetes.io/name: search
    spec:
      containers:
        - name: web
          image: nginx:1.29-alpine
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: search
  namespace: k8s-from-zero
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: search
  minReplicas: 1
  maxReplicas: 4
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60
```

## Grade yourself

Save this as `check.sh` and make it executable (`chmod +x check.sh`). It reads your work through the API, plus one request through a Service, and prints a line per check:

```bash rail=check-sh
#!/bin/sh
# Grade checkpoint lab 2. One PASS or FAIL line per broken app.
NS=${NS:-k8s-from-zero}
k() { kubectl -n "$NS" "$@" 2>/dev/null; }
check() { if [ "$2" = "$3" ]; then echo "PASS  $1"; else echo "FAIL  $1 (got '$2', want '$3')"; fi; }

check "01 shop has 1 ready replica" "$(k get deploy shop -o jsonpath='{.status.readyReplicas}')" "1"
check "02 worker has 1 ready replica" "$(k get deploy worker -o jsonpath='{.status.readyReplicas}')" "1"
check "03 api has 1 ready replica" "$(k get deploy api -o jsonpath='{.status.readyReplicas}')" "1"
check "04 cache has 1 ready replica" "$(k get deploy cache -o jsonpath='{.status.readyReplicas}')" "1"
check "05 report Job succeeded" "$(k get job report -o jsonpath='{.status.succeeded}')" "1"
check "06 uploads claim is Bound" "$(k get pvc uploads -o jsonpath='{.status.phase}')" "Bound"
check "06 uploads Pod is Running" "$(k get pod uploads -o jsonpath='{.status.phase}')" "Running"
check "07 Service blog has 2 ready endpoints" "$(k get endpointslice -l kubernetes.io/service-name=blog -o jsonpath='{range .items[*].endpoints[?(@.conditions.ready==true)]}x{end}')" "xx"
check "08 Service docs answers" "$(k exec deploy/status -- wget -qO- -T 3 http://docs/ | grep -o 'Welcome to nginx' | head -1)" "Welcome to nginx"
check "09 status has 1 ready replica" "$(k get deploy status -o jsonpath='{.status.readyReplicas}')" "1"
check "10 HPA search reads CPU" "$(k get hpa search -o jsonpath='{.status.conditions[?(@.type=="ScalingActive")].status}')" "True"
```

Run it once before you start (we kept only its first two lines; every check fails because nothing exists yet), then apply the broken apps and give them a minute:

```bash rail=grade-before
./check.sh | head -n 2
kubectl apply -f broken/
kubectl -n k8s-from-zero get pods
```

```text
FAIL  01 shop has 1 ready replica (got '', want '1')
FAIL  02 worker has 1 ready replica (got '', want '1')
deployment.apps/shop created
...
horizontalpodautoscaler.autoscaling/search created
NAME                      READY   STATUS                       RESTARTS      AGE
api-6d54fbc7ff-hpcwp      0/1     CreateContainerConfigError   0             75s
blog-554659bb95-7sz6k     1/1     Running                      0             75s
blog-554659bb95-jjdsh     1/1     Running                      0             75s
cache-754f84bfcc-hzcsm    0/1     OOMKilled                    3 (58s ago)   75s
docs-6597988868-r6gpp     1/1     Running                      0             75s
report-kz7kp              0/1     Pending                      0             75s
search-767c8dcd66-pz2vn   1/1     Running                      0             75s
shop-7c8d64dbf7-cf6t9     0/1     ImagePullBackOff             0             75s
status-54ddbdd966-52ttv   0/1     Running                      0             75s
uploads                   0/1     Pending                      0             75s
worker-7f6b469667-jrjcb   0/1     Error                        3 (61s ago)   75s
```

Restarting Pods flip between their error and `CrashLoopBackOff`, so your STATUS column may differ by a few seconds. Stop the clock when all eleven lines (app 6 has two checks) say PASS. Under 40 minutes is a good first result.

## A method that scales

Ten faults at once is a lot. A fixed order of questions keeps you calm, and it is the same order parts 21 and 22 used:

![A triage flow that starts from kubectl get pods: Pending leads to describe pod and FailedScheduling or an unbound claim; image pull errors to the image name; CrashLoopBackOff to logs; CreateContainerConfigError to a missing ConfigMap or key; OOMKilled to the memory limit; Running but 0/1 to probe events; ready but silent to the Service's EndpointSlice, highlighted; and an unknown HPA target to describe hpa.](/diagrams/k8s-from-zero-26-checkpoint-lab-2/triage-flow.svg)

1. **STATUS first.** `kubectl get pods` sorts most faults for you.
2. **Then the object's own story.** `kubectl describe` for Pods, claims and HPAs; read the `Events` at the bottom.
3. **Then the app's words.** `kubectl logs`, and `--previous` for the run before a restart.
4. **Then the path.** For a Service, `kubectl get endpointslice -l kubernetes.io/service-name=NAME` tells you whether it found any Pods, and on which port. The [Debug Services](https://kubernetes.io/docs/tasks/debug/debug-application/debug-service/) page walks the same path.

A few habits make the method faster under a clock:

- **Read the whole namespace at once.** `kubectl -n k8s-from-zero get events --sort-by=.lastTimestamp` lists every warning in time order. With ten broken apps it is the quickest way to see which faults the cluster already knows about, and which it does not report at all.
- **Keep a watch open.** Run `kubectl -n k8s-from-zero get pods -w` in a second terminal, or use k9s from part 24. You see each fix take effect without typing the same command again.
- **Fix one thing, then check it.** Change one field, apply, and confirm the Pod moved to the state you expected before you start the next app. Two changes at once make it hard to tell which one helped.
- **Compare names letter by letter.** Four of the ten faults are a single wrong name: an image tag, a ConfigMap, a StorageClass and a label. When `describe` names something it cannot find, copy that name from the error and search the manifest for it.
- **Prefer the manifest over the live object.** Edit the YAML file and apply it again, instead of `kubectl edit`. Your fix then survives the next `kubectl apply`, and you can `diff` your files against the solutions below.

## Try it: full solutions

Stop the clock before you read on. Every output below is what our cluster printed. The solutions come from our first run of the lab, so Pod names and ages differ from the listing above. We cut long `describe` output with `sed` and `tail` to the part that matters; without them you get the whole object.

### 1. shop: ImagePullBackOff

```bash rail=describe-shop
kubectl -n k8s-from-zero describe pod -l app.kubernetes.io/name=shop | sed -n '/^Events/,$p' | tail -n 6
```

```text
...
  Warning  Failed     29s (x3 over 2m44s)  kubelet            spec.containers{web}: Error: ErrImagePull
  Warning  Failed     29s                  kubelet            spec.containers{web}: Failed to pull image "nginx:1.29-alpne": failed to pull and unpack image "docker.io/library/nginx:1.29-alpne": failed to resolve reference "docker.io/library/nginx:1.29-alpne": failed to do request: Head "https://registry-1.docker.io/v2/library/nginx/manifests/1.29-alpne": dial tcp: lookup registry-1.docker.io on 172.18.0.1:53: read udp 172.18.0.10:40409->172.18.0.1:53: i/o timeout
  Normal   BackOff    1s (x4 over 2m43s)   kubelet            spec.containers{web}: Back-off pulling image "nginx:1.29-alpne"
  Warning  Failed     1s (x4 over 2m43s)   kubelet            spec.containers{web}: Error: ImagePullBackOff
```

The tag is misspelt: `1.29-alpne`. Our lab box has no internet inside kind, so our `Failed to pull image` line ends in a DNS `i/o timeout`. On a machine with registry access the registry answers, so the end of your message will differ. Either way, the image name is the first thing to check. Fix: `image: nginx:1.29-alpine`.

### 2. worker: CrashLoopBackOff

The status flips between `Error` and `CrashLoopBackOff` while the kubelet waits longer and longer between restarts (part 10 covered the back-off). The app says why it quits. Use your own Pod name from the first command:

```bash rail=logs-worker
kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=worker
kubectl -n k8s-from-zero logs pod/worker-7f6b469667-6bk5w --previous
kubectl -n k8s-from-zero logs pod/worker-7f6b469667-6bk5w
```

```text
NAME                      READY   STATUS   RESTARTS      AGE
worker-7f6b469667-6bk5w   0/1     Error    5 (93s ago)   2m56s
unable to retrieve container logs for containerd://e5e4dc37dc73ec681cbd943b0b4fe094057154a193c574b59eb719dc737d47bc
QUEUE_URL is not set
```

While the container waited in back-off, `kubectl logs --previous` could not retrieve anything, and plain `kubectl logs` showed the last run. If one form returns nothing, try the other. The container needs an environment variable that the manifest never sets. Fix: add it under the container.

```yaml
          env:
            - name: QUEUE_URL
              value: "redis://queue:6379"
```

### 3. api: CreateContainerConfigError

```bash rail=describe-api
kubectl -n k8s-from-zero describe pod -l app.kubernetes.io/name=api | sed -n '/^Events/,$p' | tail -n 3
```

```text
...
  Warning  Failed     3s (x14 over 2m49s)  kubelet            spec.containers{api}: Error: configmap "api-config" not found
```

The ConfigMap exists, under another name: the file creates `api-settings` and the Pod asks for `api-config`. The kubelet keeps retrying (`x14` in the event), but the names will never match on their own. Fix the reference: `name: api-settings` under `configMapKeyRef`. That changes the Pod template, so the Deployment starts a new Pod that finds the ConfigMap.

### 4. cache: OOMKilled

```bash rail=describe-cache
kubectl -n k8s-from-zero describe pod -l app.kubernetes.io/name=cache | sed -n '/Last State/,/Exit Code/p'
```

```text
    Last State:     Terminated
      Reason:       OOMKilled
      Exit Code:    137
```

The app holds about 48 MB, and its memory limit is 32Mi, so the kernel kills it every time (part 11). Fix: give it room. We used `limits.memory: 128Mi`, and the Pod stayed up. We did not test smaller limits, so leave clear headroom above the 48 MB the app holds.

### 5. report: Pending, Insufficient cpu

```bash rail=describe-report
kubectl -n k8s-from-zero describe pod -l job-name=report | sed -n '/^Events/,$p'
```

```text
...
  Warning  FailedScheduling  75s (x3 over 2m50s)  default-scheduler  0/1 nodes are available: 1 Insufficient cpu. preemption: 0/1 nodes are available: 1 Preemption is not helpful for scheduling.
```

The Job asks for `cpu: "64"`, 64 whole CPUs. No node has that, so the scheduler never places it. Our lab cluster had a single node, so the message counts one; yours counts your nodes. Fix: `cpu: 100m`. One more step: a Job's Pod template cannot be changed after creation. Applying the fix printed `field is immutable`, so delete and recreate the Job:

```bash rail=recreate-report
kubectl -n k8s-from-zero delete job report && kubectl apply -f fixed/05-report.yaml
```

```text
job.batch "report" deleted from k8s-from-zero namespace
job.batch/report created
```

### 6. uploads: Pending, claim not bound

The Pod is Pending because its claim is. List the claims, and while you are there the HPA from app 10:

```bash rail=get-pvc-hpa
kubectl -n k8s-from-zero get pvc,hpa
```

```text
NAME                            STATUS    VOLUME   CAPACITY   ACCESS MODES   STORAGECLASS   VOLUMEATTRIBUTESCLASS   AGE
persistentvolumeclaim/uploads   Pending                                      fast-ssd       <unset>                 76s

NAME                                         REFERENCE           TARGETS              MINPODS   MAXPODS   REPLICAS   AGE
horizontalpodautoscaler.autoscaling/search   Deployment/search   cpu: <unknown>/60%   1         4         1          75s
```

Ask the claim why, and list the classes the cluster has:

```bash rail=describe-pvc-uploads
kubectl -n k8s-from-zero describe pvc uploads | sed -n '/^Events/,$p'
kubectl get storageclass
```

```text
...
  Warning  ProvisioningFailed  6s (x12 over 2m50s)  persistentvolume-controller  storageclass.storage.k8s.io "fast-ssd" not found
NAME                 PROVISIONER             RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE
standard (default)   rancher.io/local-path   Delete          WaitForFirstConsumer   false                  14m
```

`fast-ssd` does not exist on our kind cluster; `standard` does, and it is marked `(default)` (part 13). Fix: `storageClassName: standard`. The claim's spec is also fixed after creation (`spec is immutable after creation`), so delete the Pod and the claim, then apply again:

```bash rail=recreate-uploads
kubectl -n k8s-from-zero delete pod uploads && kubectl -n k8s-from-zero delete pvc uploads && kubectl apply -f fixed/06-uploads.yaml
```

```text
pod "uploads" deleted from k8s-from-zero namespace
persistentvolumeclaim "uploads" deleted from k8s-from-zero namespace
persistentvolumeclaim/uploads created
pod/uploads created
```

### 7. blog: a Service with no endpoints

Both blog Pods are `Running` and ready. The Service still reaches nothing:

```bash rail=get-endpointslice-blog
kubectl -n k8s-from-zero get endpointslice -l kubernetes.io/service-name=blog
kubectl -n k8s-from-zero get pods --show-labels -l app.kubernetes.io/name=blog
```

```text
NAME         ADDRESSTYPE   PORTS     ENDPOINTS   AGE
blog-7l9v2   IPv4          <unset>   <unset>     2m49s
NAME                    READY   STATUS    RESTARTS   AGE     LABELS
blog-554659bb95-kr6n9   1/1     Running   0          2m50s   app.kubernetes.io/name=blog,pod-template-hash=554659bb95
blog-554659bb95-tqzm8   1/1     Running   0          2m50s   app.kubernetes.io/name=blog,pod-template-hash=554659bb95
```

No endpoints means the selector matched no Pod. The Service selects `app.kubernetes.io/name: blog-web`; the Pods are labelled `blog`. Fix the Service selector to `blog`.

### 8. docs: connection refused

Call the Service from another Pod, then look at the Service and its EndpointSlice:

```bash rail=exec-blog-wget-docs
kubectl -n k8s-from-zero exec deploy/blog -- wget -qO- -T 3 http://docs/
kubectl -n k8s-from-zero get svc docs -o wide
kubectl -n k8s-from-zero get endpointslice -l kubernetes.io/service-name=docs
```

```text
wget: can't connect to remote host (10.96.48.143): Connection refused
command terminated with exit code 1
NAME   TYPE        CLUSTER-IP     EXTERNAL-IP   PORT(S)   AGE     SELECTOR
docs   ClusterIP   10.96.48.143   <none>        80/TCP    2m49s   app.kubernetes.io/name=docs
NAME         ADDRESSTYPE   PORTS   ENDPOINTS     AGE
docs-wlrwn   IPv4          8080    10.244.0.24   2m49s
```

The name resolved to the Service's ClusterIP, and this time the EndpointSlice is not empty, which is the clue. The Service found the Pod but sends traffic to port 8080, and nginx listens on 80. Fix: `targetPort: 80`.

### 9. status: Running, READY 0/1

```bash rail=describe-status
kubectl -n k8s-from-zero describe pod -l app.kubernetes.io/name=status | sed -n '/^Events/,$p' | tail -n 2
```

```text
  Warning  Unhealthy  2m50s                 kubelet            spec.containers{web}: Readiness probe failed: Get "http://10.244.0.25:80/healthz": dial tcp 10.244.0.25:80: connect: connection refused
  Warning  Unhealthy  55s (x24 over 2m49s)  kubelet            spec.containers{web}: Readiness probe failed: HTTP probe failed with statuscode: 404
```

The very first probe was refused, before nginx was listening. Every probe after that reached nginx and got a 404: `/healthz` does not exist on a stock nginx, so the readiness probe fails forever and the Pod never joins a Service (part 10). Fix: probe a path that exists, `path: /`.

### 10. search: HPA with unknown targets

The `TARGETS` column in step 6 showed `cpu: <unknown>/60%`. The HPA's events say why:

```bash rail=describe-hpa-search
kubectl -n k8s-from-zero describe hpa search | sed -n '/^Events/,$p'
```

```text
...
  Warning  FailedGetResourceMetric       5s (x10 over 2m20s)    horizontal-pod-autoscaler  failed to get cpu utilization: missing request for cpu in container web of Pod search-767c8dcd66-92l9x
...
```

The two oldest events (trimmed here) said no metrics had been returned yet; the newer ones name the real cause. A CPU utilization target is a percentage of the CPU request, and the Pod has none (part 25). Fix: add a request.

```yaml
          resources:
            requests:
              cpu: 50m
```

### Grade the fixes

Apply the fixed folder. We filtered the output and cut each line to 150 characters, because the two errors are long:

```bash rail=apply-fixed
kubectl apply -f fixed/ 2>&1 | grep -E 'immutable|configured|unchanged' | cut -c1-150
```

```text
deployment.apps/shop configured
deployment.apps/worker configured
configmap/api-settings unchanged
...
horizontalpodautoscaler.autoscaling/search unchanged
for: "fixed/05-report.yaml": error when patching "fixed/05-report.yaml": Job.batch "report" is invalid: spec.template: Invalid value: {"labels":{"batc
for: "fixed/06-uploads.yaml": error when patching "fixed/06-uploads.yaml": PersistentVolumeClaim "uploads" is invalid: spec: Forbidden: spec is immuta
```

The Job and the claim refused the change. Recreate them with the commands from steps 5 and 6, wait a minute, and grade:

```bash rail=grade-after
./check.sh
```

```text
PASS  01 shop has 1 ready replica
PASS  02 worker has 1 ready replica
PASS  03 api has 1 ready replica
PASS  04 cache has 1 ready replica
PASS  05 report Job succeeded
PASS  06 uploads claim is Bound
PASS  06 uploads Pod is Running
PASS  07 Service blog has 2 ready endpoints
PASS  08 Service docs answers
PASS  09 status has 1 ready replica
PASS  10 HPA search reads CPU
```

Three spot checks confirm that the apps also do what the spec says:

```bash rail=get-hpa-search
kubectl -n k8s-from-zero get hpa search
kubectl -n k8s-from-zero logs job/report
kubectl -n k8s-from-zero logs deploy/worker
```

```text
NAME     REFERENCE           TARGETS       MINPODS   MAXPODS   REPLICAS   AGE
search   Deployment/search   cpu: 0%/60%   1         4         1          4m17s
report done
working on redis://queue:6379
```

Clean up with the fixed folder. We kept only the last line of the output:

```bash rail=delete-fixed
kubectl delete -f fixed/ --wait=false | tail -n 1
```

```text
horizontalpodautoscaler.autoscaling "search" deleted from k8s-from-zero namespace
```

## When it goes wrong

- **`field is immutable` or `spec is immutable after creation` on apply.** Some fields cannot change on a live object: a Job's Pod template and most of a PersistentVolumeClaim's spec are two you met here. Delete and recreate the object. For a claim that holds data, think before you delete (part 13 covered reclaim policies).
- **You fixed the file, but nothing changed.** The Deployment rolled out a new ReplicaSet, and you are still reading the old Pod. Use `kubectl get pods` again, or `kubectl rollout status deploy/NAME`, and look at the new Pod's age.
- **`kubectl logs` shows nothing useful.** The container may never have started (an image or config error), so there are no logs; go back to `describe`. If it did start, try `--previous`, or drop it if you already used it.
- **Check 08 fails although docs answers from another Pod.** The grader runs `wget` from inside the `status` Pod. If `status` is broken in another way, fix it first, or run the same `wget` from any Pod in the namespace.
- **Every Service check fails on a fresh kind cluster.** Make sure cluster DNS works (part 22): `kubectl -n kube-system get pods -l k8s-app=kube-dns` should show the CoreDNS Pods ready.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Diagnose `ErrImagePull`, `ImagePullBackOff` | `kubectl describe pod` | usual cause: wrong image name, tag or registry access |
| Diagnose `CrashLoopBackOff`, `Error` | `kubectl logs POD` (`--previous`) | usual cause: the app exits on missing config or a bad command |
| Diagnose `CreateContainerConfigError` | `kubectl describe pod` | usual cause: ConfigMap, Secret or key not found |
| Diagnose `OOMKilled`, exit code 137 | `kubectl describe pod` (Last State) | usual cause: memory limit below real use |
| Diagnose `Pending`, `Insufficient cpu` | `kubectl describe pod` (Events) | usual cause: request larger than any node can give |
| Diagnose `Pending`, claim not bound | `kubectl describe pvc`, `kubectl get sc` | usual cause: StorageClass name wrong |
| Diagnose a Service with no endpoints | `kubectl get endpointslice -l kubernetes.io/service-name=S` | usual cause: selector does not match Pod labels |
| Diagnose `Connection refused` on a Service | same EndpointSlice: check PORTS | usual cause: wrong `targetPort` |
| Diagnose `Running`, `READY 0/1` | `kubectl describe pod` (Unhealthy) | usual cause: readiness probe path, port or timing |
| Diagnose HPA `cpu: <unknown>` | `kubectl describe hpa` | usual cause: no CPU request, or no metrics-server |
| Get past `field is immutable` | `kubectl delete` then `kubectl apply` | Job template, PVC spec |
| See labels quickly | `kubectl get pods --show-labels` | compare with the Service selector |

## Recap

![Arc 2 at a glance in three groups, workloads and storage (parts 13 to 16), scheduling and access (17 to 20) and operating (21 to 25), with arrows to the highlighted checkpoint lab, part 26, and a note on which faults draw on each group.](/diagrams/k8s-from-zero-26-checkpoint-lab-2/recap-map-of-arc-2.svg)

- `kubectl get pods` sorts most faults; `describe`, `logs` and EndpointSlices explain them.
- Four of the ten faults were invisible in the STATUS column: always check readiness, the Service path and the HPA.
- Some objects cannot be patched into shape; delete and recreate a Job or a claim.
- If you passed all eleven checks in 40 minutes, the habits from arc 2 stuck. If not, the triage diagram tells you which part to reread.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "check-metrics-api"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "version"
        text: "Print the client and server version information for the current context. The first two lines are the client and Kustomize versions."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "head"
        text: "Shell. Print the first lines of its input."
      - token: "-2"
        text: "Print only the first 2 lines, here the client and Kustomize versions."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "apiservice"
        text: "The resource type to display: APIService, the registration that tells the API server which service serves an extra API group."
      - token: "v1beta1.metrics.k8s.io"
        text: "The APIService for the resource metrics API that metrics-server provides. AVAILABLE True means the HPA can read Pod CPU."
```

```rail
id: "check-sh"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "#!/bin/sh"
        text: "The shebang. This file is a POSIX shell script."
      - token: "NS=${NS:-k8s-from-zero}"
        text: "Shell. Keeps NS if it is already set and not empty, otherwise sets it to k8s-from-zero."
      - token: "k() { kubectl -n \"$NS\" \"$@\" 2>/dev/null; }"
        text: "A shell function k that runs kubectl in the namespace NS with all its arguments, and discards error messages so a missing object gives an empty result."
      - token: "check() { if [ \"$2\" = \"$3\" ]; then echo \"PASS  $1\"; else echo \"FAIL  $1 (got '$2', want '$3')\"; fi; }"
        text: "A shell function check: it compares the value it got (second argument) with the value it wants (third) and prints PASS or FAIL with the label (first)."
      - token: "check \"01 shop has 1 ready replica\" \"$(k get deploy shop -o jsonpath='{.status.readyReplicas}')\" \"1\""
        text: "Check 01: reads status.readyReplicas of the shop Deployment and wants 1."
      - token: "check \"02 worker has 1 ready replica\" \"$(k get deploy worker -o jsonpath='{.status.readyReplicas}')\" \"1\""
        text: "Check 02: reads status.readyReplicas of the worker Deployment and wants 1."
      - token: "check \"03 api has 1 ready replica\" \"$(k get deploy api -o jsonpath='{.status.readyReplicas}')\" \"1\""
        text: "Check 03: reads status.readyReplicas of the api Deployment and wants 1."
      - token: "check \"04 cache has 1 ready replica\" \"$(k get deploy cache -o jsonpath='{.status.readyReplicas}')\" \"1\""
        text: "Check 04: reads status.readyReplicas of the cache Deployment and wants 1."
      - token: "check \"05 report Job succeeded\" \"$(k get job report -o jsonpath='{.status.succeeded}')\" \"1\""
        text: "Check 05: reads status.succeeded of the report Job and wants 1, one Pod that finished successfully."
      - token: "check \"06 uploads claim is Bound\" \"$(k get pvc uploads -o jsonpath='{.status.phase}')\" \"Bound\""
        text: "Check 06: reads the phase of the uploads claim and wants Bound."
      - token: "check \"06 uploads Pod is Running\" \"$(k get pod uploads -o jsonpath='{.status.phase}')\" \"Running\""
        text: "Check 06, second part: reads the phase of the uploads Pod and wants Running."
      - token: "check \"07 Service blog has 2 ready endpoints\" \"$(k get endpointslice -l kubernetes.io/service-name=blog -o jsonpath='{range .items[*].endpoints[?(@.conditions.ready==true)]}x{end}')\" \"xx\""
        text: "Check 07: prints one x for each ready endpoint in the blog Service's EndpointSlices and wants xx, two ready Pods."
      - token: "check \"08 Service docs answers\" \"$(k exec deploy/status -- wget -qO- -T 3 http://docs/ | grep -o 'Welcome to nginx' | head -1)\" \"Welcome to nginx\""
        text: "Check 08: runs wget inside a status Pod against http://docs/ and wants the nginx welcome page text back."
      - token: "check \"09 status has 1 ready replica\" \"$(k get deploy status -o jsonpath='{.status.readyReplicas}')\" \"1\""
        text: "Check 09: reads status.readyReplicas of the status Deployment and wants 1."
      - token: "check \"10 HPA search reads CPU\" \"$(k get hpa search -o jsonpath='{.status.conditions[?(@.type==\"ScalingActive\")].status}')\" \"True\""
        text: "Check 10: reads the ScalingActive condition of the search HPA and wants True, which means it can compute CPU utilization."
```

```rail
id: "grade-before"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "./check.sh"
        text: "The grading script from this lesson. It prints one PASS or FAIL line per check."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "head"
        text: "Shell. Print the first lines of its input."
      - token: "-n"
        text: "With head, the number of lines to print from the start of the input."
      - token: "2"
        text: "Print only the first 2 lines."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "broken/"
        text: "The folder named by --filename. apply reads every manifest in it, here the ten broken apps."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
```

```rail
id: "describe-shop"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "app.kubernetes.io/name=shop"
        text: "The label selector passed to -l: the Pod of the shop Deployment."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "'/^Events/,$p'"
        text: "Print from the line that starts with Events to the end of the input: the events part of describe."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tail"
        text: "Shell. Print the last lines of its input."
      - token: "-n"
        text: "With tail, the number of lines to print from the end of the input."
      - token: "6"
        text: "Print only the last 6 lines."
```

```rail
id: "logs-worker"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "app.kubernetes.io/name=worker"
        text: "The label selector passed to -l: the Pod of the worker Deployment."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "logs"
        text: "Print the logs for a container in a pod or specified resource. If the pod has only one container, the container name is optional."
      - token: "pod/worker-7f6b469667-6bk5w"
        text: "The worker Pod from our run, as type/name. Use the name from your own kubectl get pods output."
      - token: "--previous"
        text: "With logs, print the logs of the previous instance of the container, the one that crashed. The logs docs say it does this if that instance exists."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "logs"
        text: "Print the logs for a container in a pod or specified resource. If the pod has only one container, the container name is optional."
      - token: "pod/worker-7f6b469667-6bk5w"
        text: "The worker Pod from our run, as type/name. Use the name from your own kubectl get pods output."
```

```rail
id: "describe-api"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "app.kubernetes.io/name=api"
        text: "The label selector passed to -l: the Pod of the api Deployment."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "'/^Events/,$p'"
        text: "Print from the line that starts with Events to the end of the input: the events part of describe."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tail"
        text: "Shell. Print the last lines of its input."
      - token: "-n"
        text: "With tail, the number of lines to print from the end of the input."
      - token: "3"
        text: "Print only the last 3 lines."
```

```rail
id: "describe-cache"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "app.kubernetes.io/name=cache"
        text: "The label selector passed to -l: the Pod of the cache Deployment."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "'/Last State/,/Exit Code/p'"
        text: "Print the lines from Last State to Exit Code: how the container's previous run ended."
```

```rail
id: "describe-report"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "job-name=report"
        text: "The label selector passed to -l. The Job controller puts job-name on the Pods it creates, so this finds the report Job's Pod."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "'/^Events/,$p'"
        text: "Print from the line that starts with Events to the end of the input: the events part of describe."
```

```rail
id: "recreate-report"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "job"
        text: "The resource type: Job."
      - token: "report"
        text: "The object name: the report Job from 05-report.yaml."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "fixed/05-report.yaml"
        text: "The repaired Job manifest, with cpu: 100m. apply creates the Job again from it."
```

```rail
id: "get-pvc-hpa"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pvc,hpa"
        text: "Two resource types in one request, separated by a comma: PersistentVolumeClaims and HorizontalPodAutoscalers."
```

```rail
id: "describe-pvc-uploads"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "pvc"
        text: "The resource type: pvc is the short name for PersistentVolumeClaim."
      - token: "uploads"
        text: "The object name: uploads. The Pod and the claim from 06-uploads.yaml share it."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "'/^Events/,$p'"
        text: "Print from the line that starts with Events to the end of the input: the events part of describe."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "storageclass"
        text: "The resource type to display: StorageClass. The default class is marked (default) after its name."
```

```rail
id: "recreate-uploads"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "uploads"
        text: "The object name: uploads. The Pod and the claim from 06-uploads.yaml share it."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "pvc"
        text: "The resource type: pvc is the short name for PersistentVolumeClaim."
      - token: "uploads"
        text: "The object name: uploads. The Pod and the claim from 06-uploads.yaml share it."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "fixed/06-uploads.yaml"
        text: "The repaired claim and Pod manifest, with storageClassName: standard. apply creates both again from it."
```

```rail
id: "get-endpointslice-blog"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "endpointslice"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "kubernetes.io/service-name=blog"
        text: "The label selector passed to -l. EndpointSlices carry the name of their Service in this label, so this finds the slices of the blog Service."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "--show-labels"
        text: "Add a LABELS column that shows every label on each object."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "app.kubernetes.io/name=blog"
        text: "The label selector passed to -l: the Pods of the blog Deployment."
```

```rail
id: "exec-blog-wget-docs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "exec"
        text: "Execute a command in a container. The synopsis is kubectl exec (POD | TYPE/NAME) [-c CONTAINER] [flags] -- COMMAND [args...]."
      - token: "deploy/blog"
        text: "The resource written as type/name. kubectl exec picks one Pod of the blog Deployment to run the command in."
      - token: "--"
        text: "Ends kubectl's flags. The exec examples say to use two dashes so the command's own flags are read as that command's flags."
      - token: "wget"
        text: "A small HTTP client in the busybox image. It fetches the URL that follows."
      - token: "-qO-"
        text: "Quiet mode, and write the response to standard output (-O -) instead of a file."
      - token: "-T"
        text: "With wget, the network timeout in seconds."
      - token: "3"
        text: "Give up after 3 seconds."
      - token: "http://docs/"
        text: "The URL the command requests: the docs Service, by its short name in the same namespace."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "svc"
        text: "The resource type to display: svc is the short name for Service."
      - token: "docs"
        text: "The object name: the docs Service from 08-docs.yaml."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "wide"
        text: "An output format: the default table plus more columns. For a Service it adds the SELECTOR column."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "endpointslice"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "kubernetes.io/service-name=docs"
        text: "The label selector passed to -l. EndpointSlices carry the name of their Service in this label, so this finds the slices of the docs Service."
```

```rail
id: "describe-status"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "-l"
        text: "Short form of --selector. A label query; only objects whose labels match every constraint are used."
      - token: "app.kubernetes.io/name=status"
        text: "The label selector passed to -l: the Pod of the status Deployment."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "'/^Events/,$p'"
        text: "Print from the line that starts with Events to the end of the input: the events part of describe."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tail"
        text: "Shell. Print the last lines of its input."
      - token: "-n"
        text: "With tail, the number of lines to print from the end of the input."
      - token: "2"
        text: "Print only the last 2 lines."
```

```rail
id: "describe-hpa-search"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "hpa"
        text: "The resource type: hpa is the short name for HorizontalPodAutoscaler."
      - token: "search"
        text: "The object name: the search HorizontalPodAutoscaler from 10-search.yaml."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "'/^Events/,$p'"
        text: "Print from the line that starts with Events to the end of the input: the events part of describe."
```

```rail
id: "apply-fixed"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "fixed/"
        text: "The folder named by --filename. apply reads every manifest in it, here your ten repaired apps."
      - token: "2>&1"
        text: "A shell redirect. Standard error is sent to the same place as standard output, so the pipe that follows sees both."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-E"
        text: "With grep, read the pattern as an extended regular expression, so | means or."
      - token: "'immutable|configured|unchanged'"
        text: "An extended regular expression: keep only lines that contain immutable, configured or unchanged, which drops the long patch dumps."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "cut"
        text: "Shell. Print only part of each input line."
      - token: "-c1-150"
        text: "Keep characters 1 to 150 of each line, so the two long error lines stay readable."
```

```rail
id: "grade-after"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "./check.sh"
        text: "The grading script from this lesson. It prints one PASS or FAIL line per check."
```

```rail
id: "get-hpa-search"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "hpa"
        text: "The resource type: hpa is the short name for HorizontalPodAutoscaler."
      - token: "search"
        text: "The object name: the search HorizontalPodAutoscaler from 10-search.yaml."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "logs"
        text: "Print the logs for a container in a pod or specified resource. If the pod has only one container, the container name is optional."
      - token: "job/report"
        text: "The resource written as type/name. kubectl logs picks the Pod of the report Job and prints its log."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "logs"
        text: "Print the logs for a container in a pod or specified resource. If the pod has only one container, the container name is optional."
      - token: "deploy/worker"
        text: "The resource written as type/name. kubectl logs picks one Pod of the worker Deployment and prints its log."
```

```rail
id: "delete-fixed"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "-f"
        text: "Short form of --filename. For delete, the file that contains the resource to delete."
      - token: "fixed/"
        text: "The folder named by --filename. delete removes every object its manifests describe."
      - token: "--wait=false"
        text: "Return right away instead of waiting until the object is gone. The delete docs say --wait waits for resources to be gone, which includes waiting for finalizers."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tail"
        text: "Shell. Print the last lines of its input."
      - token: "-n"
        text: "With tail, the number of lines to print from the end of the input."
      - token: "1"
        text: "Print only the last line."
```
