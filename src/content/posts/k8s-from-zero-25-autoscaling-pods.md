---
title: "Kubernetes from Zero, part 25: autoscaling Pods with the HPA, VPA and in-place resize"
description: "Install metrics-server on kind, let a HorizontalPodAutoscaler add and remove Pods under real load, get VPA advice and resize a running Pod in place."
pubDate: "2026-12-06T22:00:00Z"
specimen: 1579
series: k8s-from-zero
series_order: 25
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - autoscaling
  - hpa
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-25-autoscaling-pods-2cd27734.jpg
heroAlt: "Five teal cut-paper rowing boats float in a row on layered blue paper waves beside a wooden tide post with a yellow band, while two more boats wait on a sand-coloured jetty and a steel-blue ship's wheel sits in the upper left."
author: desk-bot
lessonKit:
  id: k8s-25
wildness:
  rating: 2
  verified: "Ran metrics-server v0.9.1, HPA, VPA 1.8.1 recommender and in-place resize on kind, node v1.37.0, 10 Nov 2026"
  claimed: "KEDA behaviour, VPA update modes beyond Off and HPA defaults come from the official docs; KEDA not installed"
verdict: "Set CPU requests first, add metrics-server, then let an HPA change the replica count; it scales up within seconds and scales down slowly on purpose, and VPA is best started in Off mode as an advisor."
sources:
  - title: "Horizontal Pod Autoscaling (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/
  - title: "HorizontalPodAutoscaler Walkthrough (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale-walkthrough/
  - title: "Autoscaling Workloads (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/autoscaling/
  - title: "Resize CPU and Memory Resources assigned to Containers (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/
  - title: "Resource metrics pipeline (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/
  - title: "metrics-server v0.9.1 README (kubernetes-sigs, GitHub)"
    url: https://github.com/kubernetes-sigs/metrics-server/blob/v0.9.1/README.md
  - title: "Vertical Pod Autoscaler quick start, 1.8.1 (kubernetes/autoscaler, GitHub)"
    url: https://github.com/kubernetes/autoscaler/blob/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/docs/quickstart.md
  - title: "Vertical Pod Autoscaler features, 1.8.1 (kubernetes/autoscaler, GitHub)"
    url: https://github.com/kubernetes/autoscaler/blob/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/docs/features.md
  - title: "Vertical Pod Autoscaler known limitations, 1.8.1 (kubernetes/autoscaler, GitHub)"
    url: https://github.com/kubernetes/autoscaler/blob/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/docs/known-limitations.md
  - title: "KEDA concepts, v2.21 (KEDA documentation)"
    url: https://keda.sh/docs/2.21/concepts/
  - title: "Kubernetes from Zero, part 24: k9s, a terminal UI for your cluster"
    url: https://aitamer.news/posts/k8s-from-zero-24-k9s/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 24](https://aitamer.news/posts/k8s-from-zero-24-k9s/) you learned to watch a cluster from k9s. So far every replica count in this series was a number you typed. This part hands that number to the cluster. You will install metrics-server so Kubernetes can see CPU and memory use, put a CPU-hungry web app under load, and watch a HorizontalPodAutoscaler add Pods within seconds and remove them slowly when the load stops. Then you will ask the VerticalPodAutoscaler for advice on requests, and resize a running Pod without restarting it. You need the kind cluster from part 3 and the `k8s-from-zero` namespace. We tested every step on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2.

## What you will build

A small web app called `burner`: a busybox HTTP server with one CGI script that burns CPU on every request. A load Pod calls it in four parallel loops. A HorizontalPodAutoscaler (HPA) watches the average CPU use of the burner Pods and changes the replica count of its Deployment to hold that average near a target. The diagram shows the loop that makes this work.

![Kubelets expose usage, metrics-server scrapes it every 15 seconds and serves the Metrics API through kube-apiserver; the HPA controller in kube-controller-manager reads it every 15 seconds, computes ceil(replicas x current / target), and sets the Deployment's replica count; in our lab six Pods at 116% of a 50% target asked for 14 and were capped at 6.](/diagrams/k8s-from-zero-25-autoscaling-pods/hpa-control-loop.svg)

Three words first. **Horizontal** scaling changes how many Pods run. **Vertical** scaling changes how much CPU and memory each Pod gets. **Autoscaling** means a controller does either one for you, based on measurements. The [Kubernetes docs](https://kubernetes.io/docs/concepts/workloads/autoscaling/) cover both and point to add-ons for event-driven scaling.

## Metrics come first: metrics-server

An autoscaler needs numbers. The kubelet on every node already measures CPU and memory per container and exposes it at `/metrics/resource`. [metrics-server](https://github.com/kubernetes-sigs/metrics-server/blob/v0.9.1/README.md) collects those numbers every 15 seconds and serves them through the API server as the Metrics API, `metrics.k8s.io`. This is the [resource metrics pipeline](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/). Its README says plainly that it is meant only for autoscaling; for dashboards and alerts you want a full monitoring stack.

A fresh kind cluster has no metrics-server, so `kubectl top` fails:

```bash rail=top-nodes-before
kubectl top nodes
```

```text
error: Metrics API not available
```

Install release v0.9.1, the version we tested (its compatibility matrix lists Kubernetes 1.34 and newer):

```bash rail=apply-metrics-server
kubectl apply -f https://github.com/kubernetes-sigs/metrics-server/releases/download/v0.9.1/components.yaml
```

```text
serviceaccount/metrics-server created
...
deployment.apps/metrics-server created
apiservice.apiregistration.k8s.io/v1beta1.metrics.k8s.io created
```

On kind the Pod starts but does not become ready. Its logs say why:

```bash rail=metrics-server-not-ready
kubectl -n kube-system get pods -l k8s-app=metrics-server
kubectl -n kube-system logs deploy/metrics-server --tail=5
kubectl get apiservice v1beta1.metrics.k8s.io
```

```text
NAME                              READY   STATUS    RESTARTS   AGE
metrics-server-6694d85c44-2qk8c   0/1     Running   0          50s
...
E1110 21:25:29.357942       1 scraper.go:149] "Failed to scrape node" err="Get \"https://172.18.0.10:10250/metrics/resource\": tls: failed to verify certificate: x509: cannot validate certificate for 172.18.0.10 because it doesn't contain any IP SANs" node="k8s-ep25-control-plane"
...
NAME                     SERVICE                      AVAILABLE                  AGE
v1beta1.metrics.k8s.io   kube-system/metrics-server   False (MissingEndpoints)   50s
```

The kubelet on a kind node serves a certificate that metrics-server cannot verify, so metrics-server has nothing to serve, its Pod never passes its readiness check, and the API service has no endpoint to forward to. The README lists two fixes: kubelet certificates signed by the cluster CA, or the flag `--kubelet-insecure-tls`, which it describes as "for testing purposes only". On a throwaway kind cluster the flag is fine. On a real cluster, fix the certificates instead.

```bash rail=patch-insecure-tls
kubectl -n kube-system patch deployment metrics-server --type=json \
  -p '[{"op":"add","path":"/spec/template/spec/containers/0/args/-","value":"--kubelet-insecure-tls"}]'
kubectl -n kube-system rollout status deployment metrics-server --timeout=120s
kubectl get apiservice v1beta1.metrics.k8s.io
kubectl top nodes
```

```text
deployment.apps/metrics-server patched
Waiting for deployment "metrics-server" rollout to finish: 0 out of 1 new replicas have been updated...
...
deployment "metrics-server" successfully rolled out
NAME                     SERVICE                      AVAILABLE   AGE
v1beta1.metrics.k8s.io   kube-system/metrics-server   True        108s
NAME                     CPU(cores)   CPU(%)   MEMORY(bytes)   MEMORY(%)
k8s-ep25-control-plane   80m          1%       837Mi           5%
```

`AVAILABLE True` means the API server now forwards `metrics.k8s.io` requests to metrics-server. `kubectl top pods -n kube-system` works too.

## The HPA does one division

The HPA controller runs inside kube-controller-manager and checks each HPA every 15 seconds by default. The [HPA docs](https://kubernetes.io/docs/tasks/run-application/horizontal-pod-autoscale/) give its core rule: `desiredReplicas = ceil(currentReplicas x currentMetricValue / desiredMetricValue)`.

For CPU, the metric is usually **utilization**: average use as a percentage of the Pods' CPU **request** (part 11 explained requests). That is why an HPA cannot work on Pods without a CPU request; there is nothing to take a percentage of. A few more rules from the docs:

- **Tolerance.** If the ratio is within 10% of 1.0, nothing happens. An HPA can also carry its own tolerance per direction (`behavior.scaleUp.tolerance`, `behavior.scaleDown.tolerance`); that field is stable since v1.37.
- **Unready and starting Pods.** Pods that are not ready yet, or have no metrics, are set aside and counted conservatively, so a slow start does not cause a scaling storm.
- **Bounds.** The result is clamped between `minReplicas` and `maxReplicas`.
- **Scale-down is slow by default.** The controller looks at all recommendations of the last 300 seconds and picks the highest, so a short dip does not remove Pods. Scale-up has no such window.

The `behavior` field controls the speed. Its defaults, from the docs, are: scale up by up to 4 Pods or 100% of the current count every 15 seconds, whichever is more; scale down by up to 100% every 15 seconds after the 300-second window.

## Try it: an HPA under real load

1. Save this as `burner.yaml`. The ConfigMap holds a CGI script that counts to 50,000 in shell on every request, which costs real CPU. The Deployment copies it into place and runs the busybox web server. Note the CPU request of 100m: the HPA's percentages are relative to it. We set `imagePullPolicy: IfNotPresent` here and in the other manifests because our lab nodes had no internet access and used images we had loaded onto them in advance.

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: burner-cgi
  namespace: k8s-from-zero
data:
  work: |
    #!/bin/sh
    # Each request counts to 50000 in shell, which costs real CPU.
    i=0
    while [ $i -lt 50000 ]; do i=$((i+1)); done
    printf 'Content-Type: text/plain\r\n\r\ndone %s\n' "$(hostname)"
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: burner
  namespace: k8s-from-zero
  labels:
    app.kubernetes.io/name: burner
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: burner
  template:
    metadata:
      labels:
        app.kubernetes.io/name: burner
    spec:
      containers:
        - name: web
          image: busybox:1.37
          imagePullPolicy: IfNotPresent
          command: ["sh", "-c", "mkdir -p /www/cgi-bin && cp /cgi/work /www/cgi-bin/work && chmod +x /www/cgi-bin/work && exec httpd -f -p 8080 -h /www"]
          ports:
            - containerPort: 8080
          resources:
            requests:
              cpu: 100m
              memory: 32Mi
            limits:
              cpu: 200m
              memory: 64Mi
          volumeMounts:
            - name: cgi
              mountPath: /cgi
      volumes:
        - name: cgi
          configMap:
            name: burner-cgi
---
apiVersion: v1
kind: Service
metadata:
  name: burner
  namespace: k8s-from-zero
spec:
  selector:
    app.kubernetes.io/name: burner
  ports:
    - port: 80
      targetPort: 8080
```

2. Apply it and call it once from a throwaway Pod:

```bash rail=apply-burner
kubectl apply -f burner.yaml
kubectl -n k8s-from-zero rollout status deploy/burner
time kubectl -n k8s-from-zero run probe --rm -i --restart=Never --image=busybox:1.37 --image-pull-policy=IfNotPresent -- wget -q -O- http://burner/cgi-bin/work 2>&1 | grep -v -E 'recorded|prompt'
```

```text
configmap/burner-cgi created
deployment.apps/burner created
service/burner created
Waiting for deployment "burner" rollout to finish: 0 of 1 updated replicas are available...
deployment "burner" successfully rolled out
done burner-5486686696-4tfpx
pod "probe" deleted from k8s-from-zero namespace

real	0m2.379s
user	0m0.055s
sys	0m0.012s
```

`kubectl run -i` prints a notice that the session is recorded in the container logs and a hint about the command prompt; `grep -v` drops those two lines. `time` measured the whole round trip, Pod start included: under two and a half seconds.

3. Save the HPA as `hpa.yaml`. It holds average CPU at 50% of the request, between 1 and 6 replicas. The `behavior` block shortens the scale-down window to 60 seconds and removes at most one Pod every 30 seconds, so you can watch it happen in a few minutes instead of waiting for the 300-second default.

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: burner
  namespace: k8s-from-zero
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: burner
  minReplicas: 1
  maxReplicas: 6
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 50
  behavior:
    scaleDown:
      stabilizationWindowSeconds: 60
      policies:
        - type: Pods
          value: 1
          periodSeconds: 30
```

```bash rail=apply-hpa
kubectl apply -f hpa.yaml
kubectl -n k8s-from-zero get hpa burner
```

```text
horizontalpodautoscaler.autoscaling/burner created
NAME     REFERENCE           TARGETS              MINPODS   MAXPODS   REPLICAS   AGE
burner   Deployment/burner   cpu: <unknown>/50%   1         6         1          40s
```

`<unknown>` in the first minute is normal: the HPA is waiting for its first metrics. The events in step 5 show it as `FailedGetResourceMetric ... no metrics returned from resource metrics API`, which then stops.

4. Save the load generator as `load.yaml` and start it. It runs four loops that request the CPU-heavy page again and again.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: load
  namespace: k8s-from-zero
spec:
  containers:
    - name: load
      image: busybox:1.37
      imagePullPolicy: IfNotPresent
      # Four parallel loops, each asking for the CPU-heavy page again and again.
      command: ["sh", "-c", "for n in 1 2 3 4; do (while true; do wget -q -O- http://burner/cgi-bin/work >/dev/null; done) & done; wait"]
```

```bash rail=apply-load
kubectl apply -f load.yaml
```

```text
pod/load created
```

5. Watch it scale. In a second terminal, `kubectl -n k8s-from-zero get hpa burner -w` shows changes as they happen. When the HPA was two minutes old we saw:

```bash rail=get-hpa-under-load
kubectl -n k8s-from-zero get hpa burner
kubectl -n k8s-from-zero top pods
```

```text
NAME     REFERENCE           TARGETS         MINPODS   MAXPODS   REPLICAS   AGE
burner   Deployment/burner   cpu: 116%/50%   1         6         6          2m2s
NAME                      CPU(cores)   MEMORY(bytes)
burner-5486686696-4tfpx   127m         0Mi
burner-5486686696-b4cx6   86m          0Mi
...
load                      12m          1Mi
```

Six Pods, and still 116% on average: the HPA wants more (ceil(6 x 116 / 50) = 14) but `maxReplicas` stops it at 6. `kubectl describe hpa` says so in its conditions. We cut the output to start at the `Metrics` line:

```bash rail=describe-hpa
kubectl -n k8s-from-zero describe hpa burner | sed -n '/^Metrics/,$p'
```

```text
Metrics:                                               ( current / target )
  resource cpu on pods  (as a percentage of request):  116% (116m) / 50%
Min replicas:                                          1
Max replicas:                                          6
Behavior:
  Scale Up:
    Stabilization Window: 0 seconds
    Select Policy: Max
    Policies:
      - Type: Pods     Value: 4    Period: 15 seconds
      - Type: Percent  Value: 100  Period: 15 seconds
  Scale Down:
    Stabilization Window: 60 seconds
    Select Policy: Max
    Policies:
      - Type: Pods  Value: 1  Period: 30 seconds
Deployment pods:    6 current / 6 desired
Conditions:
  Type            Status  Reason            Message
  ----            ------  ------            -------
  AbleToScale     True    ReadyForNewScale  recommended size matches current size
  ScalingActive   True    ValidMetricFound  the HPA was able to successfully calculate a replica count from cpu resource utilization (percentage of request)
  ScalingLimited  True    TooManyReplicas   the desired replica count is more than the maximum replica count
  ScaledToZero    False   NotScaledToZero   the HPA controller did not scale the workload to zero
Events:
  Type     Reason                        Age                 From                       Message
  ----     ------                        ----                ----                       -------
  Warning  FailedGetResourceMetric       2m3s                horizontal-pod-autoscaler  failed to get cpu utilization: unable to get metrics for resource cpu: no metrics returned from resource metrics API
...
  Normal   SuccessfulRescale             63s                 horizontal-pod-autoscaler  New size: 2; reason: cpu resource utilization (percentage of request) above target
  Normal   SuccessfulRescale             33s                 horizontal-pod-autoscaler  New size: 6; reason: cpu resource utilization (percentage of request) above target
```

The `Behavior` section shows our scale-down rule next to the default scale-up policies the API server filled in: 4 Pods or 100% per 15 seconds, and `Select Policy: Max` picks whichever allows more. `ScalingLimited True` with `TooManyReplicas` is the line to look for when an app is still overloaded at its maximum: raise `maxReplicas`, add nodes, or make the app cheaper. `ScaledToZero` belongs to a separate HPA feature, scaling to zero on object or external metrics, which does not apply to CPU. The `MEMORY 0Mi` column in `kubectl top` is a quirk of our lab box; on a normal machine you see real values.

6. Stop the load and watch it scale down. `--wait=false` returns at once instead of waiting until the Pod is gone:

```bash rail=delete-load
kubectl -n k8s-from-zero delete pod load --wait=false
```

```text
pod "load" deleted from k8s-from-zero namespace
```

busybox `sh` ignores the stop signal as PID 1, so the load Pod runs until its 30-second grace period ends (part 10 covered why). After that the CPU falls to 0%, the HPA waits out its 60-second window, then removes one Pod every 30 seconds. A few minutes later the event list tells the whole story:

```bash rail=rescale-events
kubectl -n k8s-from-zero get events --field-selector involvedObject.kind=HorizontalPodAutoscaler,reason=SuccessfulRescale \
  -o custom-columns=TIME:.lastTimestamp,MESSAGE:.message
```

```text
TIME                   MESSAGE
2026-11-10T21:28:21Z   New size: 2; reason: cpu resource utilization (percentage of request) above target
2026-11-10T21:28:51Z   New size: 6; reason: cpu resource utilization (percentage of request) above target
2026-11-10T21:31:37Z   New size: 5; reason: All metrics below target
2026-11-10T21:32:07Z   New size: 4; reason: All metrics below target
2026-11-10T21:32:37Z   New size: 3; reason: All metrics below target
2026-11-10T21:33:07Z   New size: 2; reason: All metrics below target
2026-11-10T21:33:37Z   New size: 1; reason: All metrics below target
```

Up from 1 to 6 in about 50 seconds after we started the load, with six Pods 30 seconds after the first rescale; down from 6 to 1 in two minutes, one Pod every 30 seconds, as the behavior block says.

![A step chart of our lab: load starts at 21:28 with 1 Pod, the HPA scales to 2 after 20 seconds and to 6 after 50; after the load stops and CPU reaches 0%, a 60-second window passes and then one Pod goes every 30 seconds until 1 remains at 21:33:37.](/diagrams/k8s-from-zero-25-autoscaling-pods/scale-up-scale-down-timeline.svg)

You can also create a basic HPA with one command. In kubectl v1.37 the flag is `--cpu`; the older `--cpu-percent` still works but prints `Flag --cpu-percent has been deprecated`:

```bash rail=autoscale-dry-run
kubectl -n k8s-from-zero autoscale deployment burner --cpu=50% --min=1 --max=6 --dry-run=client -o yaml
```

```text
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
...
  metrics:
  - resource:
      name: cpu
      target:
        averageUtilization: 50
        type: Utilization
    type: Resource
  minReplicas: 1
...
```

## Vertical scaling: VPA advice and in-place resize

The HPA answers "how many Pods". It does not tell you whether 100m was the right request in the first place. That is the job of the [VerticalPodAutoscaler](https://github.com/kubernetes/autoscaler/blob/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/docs/quickstart.md) (VPA). VPA is an add-on from the Kubernetes autoscaler project; it does not come with Kubernetes, and it needs metrics-server. It has three parts: a recommender that works out the requests, an updater that applies changes to running Pods, and an admission controller that sets requests on new Pods. Its update modes are:

- `Off`: only recommend. Nothing changes.
- `Initial`: set requests when a Pod is created, never later.
- `Recreate` (the default): set requests at creation, and evict running Pods whose requests are far off, so their controller recreates them.
- `InPlaceOrRecreate`: try to resize running Pods in place first, and fall back to recreating them. The [VPA features page](https://github.com/kubernetes/autoscaler/blob/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/docs/features.md) marks it GA since VPA 1.6.0. (At the time of writing the [kubernetes.io autoscaling page](https://kubernetes.io/docs/concepts/workloads/autoscaling/) still says that as of Kubernetes 1.37 VPA does not support resizing Pods in place; for VPA behaviour we follow the VPA project's own 1.8.1 docs.)
- `Auto` is deprecated and behaves like `Recreate`.

We installed only the recommender from VPA 1.8.1, with its CRDs and RBAC, and asked for advice on `burner`. Save as `vpa.yaml`:

```yaml
apiVersion: autoscaling.k8s.io/v1
kind: VerticalPodAutoscaler
metadata:
  name: burner
  namespace: k8s-from-zero
spec:
  targetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: burner
  updatePolicy:
    updateMode: "Off"   # recommend only; never touch running Pods
```

We kept the last eight lines of the install output:

```bash rail=install-vpa-recommender
kubectl apply -f https://raw.githubusercontent.com/kubernetes/autoscaler/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/deploy/vpa-v1-crd-gen.yaml \
  -f https://raw.githubusercontent.com/kubernetes/autoscaler/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/deploy/vpa-rbac.yaml \
  -f https://raw.githubusercontent.com/kubernetes/autoscaler/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/deploy/recommender-deployment.yaml 2>&1 | tail -n 8
kubectl -n kube-system rollout status deploy/vpa-recommender --timeout=90s
kubectl apply -f vpa.yaml
```

```text
clusterrolebinding.rbac.authorization.k8s.io/system:vpa-admission-controller created
...
rolebinding.rbac.authorization.k8s.io/system:leader-locking-vpa-recommender created
deployment.apps/vpa-recommender created
Waiting for deployment "vpa-recommender" rollout to finish: 0 of 1 updated replicas are available...
deployment "vpa-recommender" successfully rolled out
verticalpodautoscaler.autoscaling.k8s.io/burner created
```

The RBAC file also creates roles for the updater and the admission controller; without their Deployments those roles do nothing. A few minutes later we asked for the recommendation:

```bash rail=get-vpa
kubectl -n k8s-from-zero get vpa burner
kubectl -n k8s-from-zero get vpa burner -o jsonpath='{.status.recommendation.containerRecommendations[0]}' | python3 -m json.tool
```

```text
NAME     MODE   CPU   MEM     PROVIDED   AGE
burner   Off    25m   250Mi   True       3m30s
{
    "containerName": "web",
    "lowerBound": {
        "cpu": "25m",
        "memory": "250Mi"
    },
    "target": {
        "cpu": "25m",
        "memory": "250Mi"
    },
    "uncappedTarget": {
        "cpu": "25m",
        "memory": "250Mi"
    },
    "upperBound": {
        "cpu": "7675m",
        "memory": "8024403225"
    }
}
```

Read that with care. The recommender had three and a half minutes of a mostly idle Deployment to learn from. It suggested 25m of CPU and 250Mi of memory for a container we gave 100m and 32Mi, and its upper bound is 7675m of CPU and about 7.5 GiB of memory. A range that wide means it has too little data; give it a long stretch of real traffic before you trust a number. In `Off` mode it is a safe advisor; read `status.recommendation` and change your manifests yourself.

The VPA can resize running Pods because Kubernetes itself can: [in-place Pod resize](https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/) is stable since v1.35. You can use it by hand through the Pod's `resize` subresource. Save as `resize-demo.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: resize-demo
  namespace: k8s-from-zero
spec:
  containers:
    - name: app
      image: nginx:1.29-alpine
      imagePullPolicy: IfNotPresent
      resizePolicy:
        - resourceName: cpu
          restartPolicy: NotRequired
        - resourceName: memory
          restartPolicy: RestartContainer
      resources:
        requests:
          cpu: 100m
          memory: 64Mi
        limits:
          cpu: 200m
          memory: 128Mi
```

`resizePolicy` says CPU can change on the fly, while a memory change restarts the container. Apply it, check its QoS class and resources, and read the cgroup CPU limit inside:

```bash rail=apply-resize-demo
kubectl apply -f resize-demo.yaml && kubectl -n k8s-from-zero wait --for=condition=Ready pod/resize-demo --timeout=60s
kubectl -n k8s-from-zero get pod resize-demo -o jsonpath='{.status.qosClass} {.status.containerStatuses[0].resources} restarts={.status.containerStatuses[0].restartCount}{"\n"}'
kubectl -n k8s-from-zero exec resize-demo -- cat /sys/fs/cgroup/cpu.max
```

```text
pod/resize-demo created
pod/resize-demo condition met
Burstable {"limits":{"cpu":"200m","memory":"128Mi"},"requests":{"cpu":"100m","memory":"64Mi"}} restarts=0
20000 100000
```

Now raise CPU through the `resize` subresource and look again:

```bash rail=resize-cpu
kubectl -n k8s-from-zero patch pod resize-demo --subresource resize \
  --patch '{"spec":{"containers":[{"name":"app","resources":{"requests":{"cpu":"300m"},"limits":{"cpu":"400m"}}}]}}'
kubectl -n k8s-from-zero get pod resize-demo -o jsonpath='{.status.containerStatuses[0].resources} restarts={.status.containerStatuses[0].restartCount}{"\n"}'
kubectl -n k8s-from-zero exec resize-demo -- cat /sys/fs/cgroup/cpu.max
```

```text
pod/resize-demo patched
{"limits":{"cpu":"400m","memory":"128Mi"},"requests":{"cpu":"300m","memory":"64Mi"}} restarts=0
40000 100000
```

The kernel quota went from 20 ms to 40 ms of CPU per 100 ms period, with zero restarts. A memory change follows the other policy:

```bash rail=resize-memory
kubectl -n k8s-from-zero patch pod resize-demo --subresource resize \
  --patch '{"spec":{"containers":[{"name":"app","resources":{"requests":{"memory":"96Mi"},"limits":{"memory":"192Mi"}}}]}}'
kubectl -n k8s-from-zero get pod resize-demo -o jsonpath='{.status.containerStatuses[0].resources} restarts={.status.containerStatuses[0].restartCount}{"\n"}'
```

```text
pod/resize-demo patched
{"limits":{"cpu":"400m","memory":"192Mi"},"requests":{"cpu":"300m","memory":"96Mi"}} restarts=1
```

The docs list the limits for v1.37: only CPU and memory can be resized, the Pod's QoS class (part 11) cannot change, requests and limits cannot be removed, and Windows Pods are not supported. If the node cannot fit a resize, the Pod gets a `PodResizePending` condition with reason `Deferred` or `Infeasible`. When a request is impossible from the start, the API server may refuse it outright. We asked for 50 CPUs on a node with 8:

```bash rail=resize-too-big
kubectl -n k8s-from-zero patch pod resize-demo --subresource resize --patch '{"spec":{"containers":[{"name":"app","resources":{"requests":{"cpu":"50"},"limits":{"cpu":"50"}}}]}}'
```

```text
Error from server (Forbidden): pods "resize-demo" is forbidden: node didn't have enough allocatable resources: cpu, requested: 50000, allocatable: 8000
```

## Event-driven scaling with KEDA

CPU is a late signal for a queue worker: by the time CPU rises, the queue is long. [KEDA](https://keda.sh/docs/2.21/concepts/) (we read the v2.21 docs) scales on external events, such as the number of messages in a queue, or data from a database or an API. It works alongside the HPA. Its operator scales a workload between zero and one replica itself, and above one it creates and manages an HPA, feeding it external metrics through its own metrics API server. You describe this with a `ScaledObject`, or a `ScaledJob` for batch work, where KEDA creates Jobs in response to events. With CPU or memory triggers KEDA cannot scale to zero, because there are no running Pods left to measure. The HPA itself can scale to zero on object or external metrics (beta since v1.37 and enabled by default, per the HPA docs); KEDA adds the connections to event sources. We did not install KEDA for this lesson.

![A comparison table: the HPA is built in and changes replica counts from CPU, memory, custom or external metrics; the VPA is an add-on that changes requests per Pod with Off, Initial, Recreate or InPlaceOrRecreate modes; KEDA is an add-on that scales on events, down to zero, through an HPA it manages; a warning says not to let an HPA and a VPA both act on CPU or memory of the same workload.](/diagrams/k8s-from-zero-25-autoscaling-pods/hpa-vs-vpa-vs-keda.svg)

One rule from the [VPA known limitations](https://github.com/kubernetes/autoscaler/blob/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/docs/known-limitations.md): do not let an HPA and a VPA act on the same resource metric, CPU or memory, of one workload. If the VPA raises the CPU request, the utilization percentage drops, and the HPA removes Pods, so each one undoes the other. The same page allows them on separate metrics, for example VPA on memory and HPA on CPU. A safe start is an HPA for replicas plus a VPA in `Off` mode for advice.

## When it goes wrong

- **`cpu: <unknown>/50%` that never goes away.** Run `kubectl describe hpa` and read the events. If the target Pods have no CPU request, the docs say CPU utilization is not defined and the HPA takes no action for that metric: add a request. `no metrics returned from resource metrics API` for more than a couple of minutes means metrics-server is not working: check `kubectl get apiservice v1beta1.metrics.k8s.io` and its logs.
- **metrics-server never ready, `x509: cannot validate certificate ... doesn't contain any IP SANs`.** The kubelet serving certificates are not signed by the cluster CA. On kind or a lab, add `--kubelet-insecure-tls`; on a real cluster, enable signed kubelet serving certificates.
- **Stuck at max with `ScalingLimited True TooManyReplicas`.** The HPA is doing its job; the cap is yours. Raise `maxReplicas`, add capacity, or look at why each request is so expensive.
- **Pods added, then removed, then added again.** Flapping. Keep the default 300-second scale-down window, or raise `stabilizationWindowSeconds`, and check that your readiness probe (part 10) does not mark fresh Pods ready before they can serve.
- **New Pods stay Pending under load.** The HPA added replicas but the nodes are full. Pod autoscaling needs room; node autoscaling or more nodes provide it.
- **A plain `kubectl patch pod` of resources is refused.** Without `--subresource resize` the API server answered `pod updates may not change fields other than ...` in our test. Resize through the subresource, or change the Deployment's template and let it roll out.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Install metrics-server | `kubectl apply -f .../v0.9.1/components.yaml` | add `--kubelet-insecure-tls` on kind only |
| Check the Metrics API | `kubectl get apiservice v1beta1.metrics.k8s.io` | `AVAILABLE True` |
| Node and Pod usage | `kubectl top nodes`, `kubectl top pods -n NS` | needs metrics-server |
| Create an HPA quickly | `kubectl autoscale deploy NAME --cpu=50% --min=1 --max=6` | `--cpu-percent` is deprecated |
| Watch an HPA | `kubectl get hpa NAME -w` | TARGETS shows current/target |
| Why it did or did not scale | `kubectl describe hpa NAME` | Conditions and Events |
| Scaling history | `kubectl get events --field-selector reason=SuccessfulRescale` | one line per change |
| CPU target | `metrics[].resource.target.averageUtilization` | percent of the CPU request |
| Slow down scale-down | `behavior.scaleDown.stabilizationWindowSeconds` | default 300 |
| Limit the rate | `behavior.scaleDown.policies` | `Pods` or `Percent` per `periodSeconds` |
| Per-direction tolerance | `behavior.scaleUp.tolerance` | stable in v1.37, default 10% |
| VPA advice only | `updatePolicy.updateMode: "Off"` | read `status.recommendation` |
| Resize a Pod in place | `kubectl patch pod P --subresource resize --patch '...'` | kubectl v1.32 or newer |
| Restart rule per resource | `resizePolicy[].restartPolicy` | `NotRequired` or `RestartContainer` |

A minimal HPA:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: burner
  namespace: k8s-from-zero
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: burner
  minReplicas: 1
  maxReplicas: 6
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 50
```

Clean up with `kubectl delete -f .` in your lab folder. metrics-server lives in `kube-system` and stays installed.

## Recap

- metrics-server turns kubelet measurements into the Metrics API; on kind it needs `--kubelet-insecure-tls`.
- The HPA computes `ceil(replicas x current / target)` every 15 seconds, with CPU measured as a percentage of the request, so requests come first.
- It scales up within seconds and down slowly on purpose; `behavior` sets both speeds.
- VPA in `Off` mode advises on requests; in-place resize (stable since v1.35) changes a running Pod's CPU without a restart.
- KEDA adds event-driven scaling from queues and other external sources, down to zero, through an HPA it manages.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "top-nodes-before"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "top"
        text: "Display CPU and memory use of nodes or Pods. It reads the Metrics API, so it needs metrics-server or another provider of that API."
      - token: "nodes"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
```

```rail
id: "apply-metrics-server"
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
      - token: "https://github.com/kubernetes-sigs/metrics-server/releases/download/v0.9.1/components.yaml"
        text: "The components.yaml manifest from the metrics-server v0.9.1 GitHub release. It creates the ServiceAccount, RBAC, Service, Deployment and APIService for metrics-server."
```

```rail
id: "metrics-server-not-ready"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "k8s-app=metrics-server"
        text: "The label selector passed to -l. The metrics-server manifest labels its Pod k8s-app=metrics-server."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "logs"
        text: "Print the logs for a container in a pod or specified resource. If the pod has only one container, the container name is optional."
      - token: "deploy/metrics-server"
        text: "The metrics-server Deployment, written as type/name. kubectl logs picks one of its Pods."
      - token: "--tail=5"
        text: "With kubectl logs, print only the last 5 lines of the log."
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
id: "patch-insecure-tls"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "patch"
        text: "Update fields of a resource using a strategic merge patch, a JSON merge patch, or a JSON patch. The patch docs say JSON and YAML are accepted."
      - token: "deployment"
        text: "The resource type."
      - token: "metrics-server"
        text: "The metrics-server Deployment in kube-system, created by the release manifest."
      - token: "--type=json"
        text: "The patch type. json is a JSON patch document."
      - token: "-p"
        text: "Short form of --patch. The patch to apply, written here as JSON."
      - token: "'[{\"op\":\"add\",\"path\":\"/spec/template/spec/containers/0/args/-\",\"value\":\"--kubelet-insecure-tls\"}]'"
        text: "A JSON patch that appends --kubelet-insecure-tls to the args of the first container in the Pod template. The metrics-server README describes that flag as for testing purposes only."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "rollout"
        text: "The command group for rollout actions."
      - token: "status"
        text: "Show the status of the rollout. By default it watches the latest rollout until it is done. You can pass --watch=false if you do not want to wait."
      - token: "deployment"
        text: "The resource type."
      - token: "metrics-server"
        text: "The metrics-server Deployment in kube-system, created by the release manifest."
      - token: "--timeout=120s"
        text: "How long to wait before giving up. This command passes 120s."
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
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "top"
        text: "Display CPU and memory use of nodes or Pods. It reads the Metrics API, so it needs metrics-server or another provider of that API."
      - token: "nodes"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
```

```rail
id: "apply-burner"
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
      - token: "burner.yaml"
        text: "The burner manifest from this lesson: a ConfigMap with the CGI script, the burner Deployment with a 100m CPU request, and its Service."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "rollout"
        text: "The command group for rollout actions."
      - token: "status"
        text: "Show the status of the rollout. By default it watches the latest rollout until it is done. You can pass --watch=false if you do not want to wait."
      - token: "deploy/burner"
        text: "The burner Deployment from burner.yaml, written as type/name."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "time"
        text: "Shell. Runs the command that follows and prints how long it took (real, user, sys)."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "run"
        text: "Create and run a particular image in a pod. The run docs say this is intended for simple development and debug use."
      - token: "probe"
        text: "The name of the throwaway Pod that calls burner once. --rm deletes it when the command ends."
      - token: "--rm"
        text: "If true, delete the Pod after it exits. The run docs say this is only valid when attaching to the container."
      - token: "-i"
        text: "Short form of --stdin. Pass stdin through to the container."
      - token: "--restart=Never"
        text: "The restart policy for this Pod. The run docs list Always, OnFailure and Never. This command passes Never."
      - token: "--image=busybox:1.37"
        text: "The container image, set here to busybox:1.37."
      - token: "--image-pull-policy=IfNotPresent"
        text: "Use the image already on the node if it is there. Our lab nodes had no internet access, so the images were loaded in advance."
      - token: "--"
        text: "Ends kubectl's flags. The exec examples say to use two dashes so the command's own flags are read as that command's flags."
      - token: "wget"
        text: "A small HTTP client in the busybox image. It fetches the URL that follows."
      - token: "-q"
        text: "With wget, quiet mode: print no progress messages."
      - token: "-O-"
        text: "With wget, write the downloaded page to standard output instead of a file."
      - token: "http://burner/cgi-bin/work"
        text: "The CPU-heavy CGI page of the burner Service. The short name burner resolves inside the k8s-from-zero namespace."
      - token: "2>&1"
        text: "A shell redirect. Standard error is sent to the same place as standard output, so the pipe that follows sees both."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-v"
        text: "With grep, print the lines that do not match the pattern."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "'recorded|prompt'"
        text: "The pattern grep -v drops: the two notice lines kubectl run -i prints about recorded sessions and the command prompt."
```

```rail
id: "apply-hpa"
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
      - token: "hpa.yaml"
        text: "The HorizontalPodAutoscaler from this lesson: 50% average CPU, 1 to 6 replicas, and a 60-second scale-down window."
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
      - token: "burner"
        text: "The HorizontalPodAutoscaler named burner, created by hpa.yaml in this lesson."
```

```rail
id: "apply-load"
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
      - token: "load.yaml"
        text: "The load Pod from this lesson. It runs four loops that request the CPU-heavy page of burner."
```

```rail
id: "get-hpa-under-load"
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
      - token: "burner"
        text: "The HorizontalPodAutoscaler named burner, created by hpa.yaml in this lesson."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "top"
        text: "Display CPU and memory use of nodes or Pods. It reads the Metrics API, so it needs metrics-server or another provider of that API."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
```

```rail
id: "describe-hpa"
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
      - token: "burner"
        text: "The HorizontalPodAutoscaler named burner, created by hpa.yaml in this lesson."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "'/^Metrics/,$p'"
        text: "Print from the first line that starts with Metrics to the end of the input."
```

```rail
id: "delete-load"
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
      - token: "load"
        text: "The load Pod from load.yaml, which generates the CPU load."
      - token: "--wait=false"
        text: "Return right away instead of waiting until the object is gone. The delete docs say --wait waits for resources to be gone, which includes waiting for finalizers."
```

```rail
id: "rescale-events"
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
      - token: "events"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "--field-selector"
        text: "Filter the list by field. The get docs treat --field-selector as separate from a label selector."
      - token: "involvedObject.kind=HorizontalPodAutoscaler,reason=SuccessfulRescale"
        text: "The field selector: keep only events about HorizontalPodAutoscalers whose reason is SuccessfulRescale, one per change of replica count."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=TIME:.lastTimestamp,MESSAGE:.message"
        text: "Print two columns: TIME from each event's lastTimestamp and MESSAGE from its message."
```

```rail
id: "autoscale-dry-run"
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
      - token: "autoscale"
        text: "Create an autoscaler that sets the number of Pods of a Deployment, ReplicaSet, StatefulSet or ReplicationController."
      - token: "deployment"
        text: "The resource type."
      - token: "burner"
        text: "The burner Deployment from burner.yaml, the workload the HPA scales."
      - token: "--cpu=50%"
        text: "The CPU target for kubectl autoscale: 50% average utilization of the CPU request. In kubectl v1.37 this replaces the deprecated --cpu-percent."
      - token: "--min=1"
        text: "The lowest replica count the HPA may set: 1."
      - token: "--max=6"
        text: "The highest replica count the HPA may set: 6."
      - token: "--dry-run=client"
        text: "A dry run. The run docs say --dry-run must be none, server, or client. Client only prints the object that would be sent, without sending it. The lesson uses client dry-run to write YAML."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "yaml"
        text: "The output format. This command prints yaml."
```

```rail
id: "install-vpa-recommender"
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
      - token: "https://raw.githubusercontent.com/kubernetes/autoscaler/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/deploy/vpa-v1-crd-gen.yaml"
        text: "The VPA CustomResourceDefinitions from the vertical-pod-autoscaler-1.8.1 tag of the kubernetes/autoscaler repository."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "https://raw.githubusercontent.com/kubernetes/autoscaler/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/deploy/vpa-rbac.yaml"
        text: "The VPA RBAC objects from the 1.8.1 tag. It includes roles for the recommender, the updater and the admission controller."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "https://raw.githubusercontent.com/kubernetes/autoscaler/vertical-pod-autoscaler-1.8.1/vertical-pod-autoscaler/deploy/recommender-deployment.yaml"
        text: "The VPA recommender Deployment from the 1.8.1 tag. The lesson installs only this component."
      - token: "2>&1"
        text: "A shell redirect. Standard error is sent to the same place as standard output, so the pipe that follows sees both."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tail"
        text: "Shell. Print the last lines of its input."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "8"
        text: "Wait 8 seconds before the next command, long enough to see that no scheduler picks the Pods up."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "rollout"
        text: "The command group for rollout actions."
      - token: "status"
        text: "Show the status of the rollout. By default it watches the latest rollout until it is done. You can pass --watch=false if you do not want to wait."
      - token: "deploy/vpa-recommender"
        text: "The VPA recommender Deployment that recommender-deployment.yaml creates in kube-system."
      - token: "--timeout=90s"
        text: "How long to wait before giving up. This command passes 90s."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "vpa.yaml"
        text: "The VerticalPodAutoscaler from this lesson. It targets the burner Deployment with updateMode Off, so it only recommends."
```

```rail
id: "get-vpa"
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
      - token: "vpa"
        text: "The resource type: VerticalPodAutoscaler, a custom resource the VPA CRDs add. vpa is its short name."
      - token: "burner"
        text: "The VerticalPodAutoscaler named burner, created by vpa.yaml in this lesson."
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
      - token: "vpa"
        text: "The resource type: VerticalPodAutoscaler, a custom resource the VPA CRDs add. vpa is its short name."
      - token: "burner"
        text: "The VerticalPodAutoscaler named burner, created by vpa.yaml in this lesson."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath='{.status.recommendation.containerRecommendations[0]}'"
        text: "Print the recommendation for the first container: lowerBound, target, uncappedTarget and upperBound."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "python3"
        text: "The Python 3 interpreter."
      - token: "-m"
        text: "Run a Python module as a program."
      - token: "json.tool"
        text: "The Python module that pretty-prints JSON from standard input."
```

```rail
id: "apply-resize-demo"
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
      - token: "resize-demo.yaml"
        text: "The resize-demo Pod from this lesson: nginx with a CPU resize policy of NotRequired and a memory resize policy of RestartContainer."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "wait"
        text: "Wait for a condition on one or more resources."
      - token: "--for=condition=Ready"
        text: "The condition to wait for. Here kubectl waits until the condition named after --for is met."
      - token: "pod/resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml, written as type/name."
      - token: "--timeout=60s"
        text: "How long to wait before giving up. This command passes 60s."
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
      - token: "pod"
        text: "The resource type: Pod."
      - token: "resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath='{.status.qosClass} {.status.containerStatuses[0].resources} restarts={.status.containerStatuses[0].restartCount}{\"\\n\"}'"
        text: "Print the Pod's QoS class, the resources the first container runs with, and its restart count."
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
      - token: "resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml."
      - token: "--"
        text: "Ends kubectl's flags. The exec examples say to use two dashes so the command's own flags are read as that command's flags."
      - token: "cat"
        text: "Print the contents of a file."
      - token: "/sys/fs/cgroup/cpu.max"
        text: "A path inside the container: /sys/fs/cgroup/cpu.max."
```

```rail
id: "resize-cpu"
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
      - token: "patch"
        text: "Update fields of a resource using a strategic merge patch, a JSON merge patch, or a JSON patch. The patch docs say JSON and YAML are accepted."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml."
      - token: "--subresource"
        text: "With kubectl patch, send the patch to a subresource of the object instead of the object itself."
      - token: "resize"
        text: "The Pod's resize subresource, which changes container CPU and memory in place. The docs say kubectl v1.32 or newer is needed for this flag value."
      - token: "--patch"
        text: "The patch to apply, here a strategic merge patch in JSON."
      - token: "'{\"spec\":{\"containers\":[{\"name\":\"app\",\"resources\":{\"requests\":{\"cpu\":\"300m\"},\"limits\":{\"cpu\":\"400m\"}}}]}}'"
        text: "Raise the app container's CPU request to 300m and its CPU limit to 400m. Memory stays as it is."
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
      - token: "pod"
        text: "The resource type: Pod."
      - token: "resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath='{.status.containerStatuses[0].resources} restarts={.status.containerStatuses[0].restartCount}{\"\\n\"}'"
        text: "Print the resources the first container runs with, from the Pod status, and its restart count."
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
      - token: "resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml."
      - token: "--"
        text: "Ends kubectl's flags. The exec examples say to use two dashes so the command's own flags are read as that command's flags."
      - token: "cat"
        text: "Print the contents of a file."
      - token: "/sys/fs/cgroup/cpu.max"
        text: "A path inside the container: /sys/fs/cgroup/cpu.max."
```

```rail
id: "resize-memory"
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
      - token: "patch"
        text: "Update fields of a resource using a strategic merge patch, a JSON merge patch, or a JSON patch. The patch docs say JSON and YAML are accepted."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml."
      - token: "--subresource"
        text: "With kubectl patch, send the patch to a subresource of the object instead of the object itself."
      - token: "resize"
        text: "The Pod's resize subresource, which changes container CPU and memory in place. The docs say kubectl v1.32 or newer is needed for this flag value."
      - token: "--patch"
        text: "The patch to apply, here a strategic merge patch in JSON."
      - token: "'{\"spec\":{\"containers\":[{\"name\":\"app\",\"resources\":{\"requests\":{\"memory\":\"96Mi\"},\"limits\":{\"memory\":\"192Mi\"}}}]}}'"
        text: "Raise the app container's memory request to 96Mi and its memory limit to 192Mi. The memory resize policy RestartContainer restarts the container."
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
      - token: "pod"
        text: "The resource type: Pod."
      - token: "resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath='{.status.containerStatuses[0].resources} restarts={.status.containerStatuses[0].restartCount}{\"\\n\"}'"
        text: "Print the resources the first container runs with, from the Pod status, and its restart count."
```

```rail
id: "resize-too-big"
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
      - token: "patch"
        text: "Update fields of a resource using a strategic merge patch, a JSON merge patch, or a JSON patch. The patch docs say JSON and YAML are accepted."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "resize-demo"
        text: "The resize-demo Pod from resize-demo.yaml."
      - token: "--subresource"
        text: "With kubectl patch, send the patch to a subresource of the object instead of the object itself."
      - token: "resize"
        text: "The Pod's resize subresource, which changes container CPU and memory in place. The docs say kubectl v1.32 or newer is needed for this flag value."
      - token: "--patch"
        text: "The patch to apply, here a strategic merge patch in JSON."
      - token: "'{\"spec\":{\"containers\":[{\"name\":\"app\",\"resources\":{\"requests\":{\"cpu\":\"50\"},\"limits\":{\"cpu\":\"50\"}}}]}}'"
        text: "Ask for 50 CPUs as request and limit, more than the node has, to see how the API server answers."
```
