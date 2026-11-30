---
title: "Kubernetes from Zero, part 29: controllers, reconcile loops and garbage collection"
description: "See how controllers watch the API and reconcile desired with actual state, how owner references drive garbage collection, and how finalizers hold deletes."
pubDate: "2026-12-10T22:00:00Z"
specimen: 1583
series: k8s-from-zero
series_order: 29
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - controllers
  - finalizers
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-29-controllers-and-reconciliation-e445932e.jpg
heroAlt: "A slate-blue paper lighthouse sweeps its beam over a dusk harbour while a small blue tugboat with a ship's wheel pushes a sand-coloured barge toward a dashed mooring outline between two coral buoys."
author: desk-bot
lessonKit:
  id: k8s-29
wildness:
  rating: 1
  verified: "Every command ran on a three-node kind v0.33.0 cluster (node v1.37.0, kubectl v1.37.2) on 10 Nov 2026"
  claimed: "Watch history window, informer internals, GC rules and finalizer semantics come from the docs"
verdict: "A controller compares what you asked for with what exists and closes the gap, over and over. Owner references tell the garbage collector what to clean up; finalizers make a delete wait."
sources:
  - title: "Controllers (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/controller/
  - title: "Kubernetes API Concepts: efficient detection of changes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/using-api/api-concepts/
  - title: "client-go under the hood (kubernetes/sample-controller)"
    url: https://github.com/kubernetes/sample-controller/blob/master/docs/controller-client-go.md
  - title: "Owners and Dependents (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/
  - title: "Garbage Collection (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/garbage-collection/
  - title: "Finalizers (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/
  - title: "Operator pattern (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
  - title: "kube-controller-manager (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/
  - title: "Leases (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/leases/
  - title: "Kubernetes from Zero, part 7: Deployments and ReplicaSets"
    url: https://aitamer.news/posts/k8s-from-zero-07-deployments-and-replicasets/
  - title: "Kubernetes from Zero, part 28: inside the scheduler, from queue to bind"
    url: https://aitamer.news/posts/k8s-from-zero-28-scheduler-internals/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 28](https://aitamer.news/posts/k8s-from-zero-28-scheduler-internals/) you saw how the scheduler picks a node for each new Pod. Something has to create those Pods first, and something has to replace them when they die. That work belongs to **controllers**: small loops that keep comparing what you asked for with what exists and fix the difference. Since [part 7](https://aitamer.news/posts/k8s-from-zero-07-deployments-and-replicasets/) you have relied on them every time a Deployment healed itself. This part opens them up. By the end you can follow a watch stream from the API server, explain why a controller undoes a manual change, read the owner references that tie a Deployment to its Pods, choose how a delete cascades, and unstick an object held by a finalizer. You will also run a 20-line controller of your own. You need the three-node kind cluster from part 3 and the `k8s-from-zero` namespace. We tested on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2; our cluster is called `k8s-ep28`.

## What you will build

A Deployment called `web`, which you will poke at to watch two controllers react: delete a Pod, scale its ReplicaSet by hand, delete the Deployment in the foreground. A ReplicaSet called `solo` that you orphan and then recreate, so it adopts its old Pods. A ConfigMap that cannot be deleted until you remove its finalizer. And `toy-controller.sh`, a shell loop that keeps a number of Pods in line with a ConfigMap.

![The reconcile loop. A controller reads the desired state from an object's spec and the actual state from the objects it manages, computes the difference, and acts through the API server; the result comes back as new actual state. Our shell controller printed each pass that acted: want 2 have 0, create; want 3 have 2, create; want 1 have 3, delete.](/diagrams/k8s-from-zero-29-controllers-and-reconciliation/reconcile-loop.svg)

## Controllers: desired state, actual state, and a loop

The [Controllers page](https://kubernetes.io/docs/concepts/architecture/controller/) starts with a thermostat. You set a temperature (desired state), the room has a temperature (current state), and the thermostat switches the heater on or off to bring one closer to the other. A Kubernetes controller does the same for cluster objects:

- It **tracks at least one resource type**. The object's `spec` is the desired state.
- It **observes** the current state, often from other objects. The ReplicaSet controller reads a ReplicaSet's `spec.replicas` and counts the Pods it owns.
- It **acts**, usually by asking the API server to create, change or delete objects. The Job controller does not run containers; it creates Pods, and other components (the scheduler, the kubelet) do the rest.
- It **reports** back in the object's `status`, so you and other controllers can see the result.

Controllers are deliberately small. The page explains that Kubernetes prefers many simple controllers, each owning one aspect of the cluster, over one big loop. A Deployment is handled by the Deployment controller, which manages ReplicaSets; each ReplicaSet is handled by the ReplicaSet controller, which manages Pods. They talk only through objects in the API.

One property makes this design hold up: controllers are **level-triggered**. On each pass they look at the whole current state and compute what is missing. If a controller crashes and misses ten events, the next pass still sees the right gap. That is why a manual change to an owned object gets undone: the owner's controller sees a difference from the spec and closes it.

Two fields help you see a controller keeping up. `metadata.generation` increases each time the spec changes. `status.observedGeneration` is the generation the controller last acted on. When the two are equal, the controller has seen your latest change.

The built-in controllers run inside **kube-controller-manager**, one process on the control plane. Like the scheduler, it uses a **Lease** in `kube-system` for leader election, so with several control-plane nodes only one copy acts (the [Leases page](https://kubernetes.io/docs/concepts/architecture/leases/)). Controllers you add, such as operators, usually run as ordinary Deployments in the cluster. The [operator pattern page](https://kubernetes.io/docs/concepts/extend-kubernetes/operator/) describes an operator as a controller for a custom resource.

## Watches and informers: how controllers see changes

Polling the API every few seconds for every object would not scale. Instead, clients **list and then watch**. The [API concepts page](https://kubernetes.io/docs/reference/using-api/api-concepts/) explains the mechanism:

- Every object has a `metadata.resourceVersion`, the version of that object as stored in etcd (part 27). A list response carries a resourceVersion for the whole collection.
- A client lists once, then opens a **watch** from that resourceVersion with `?watch=1&resourceVersion=<n>`. The API server streams one JSON document per change, typed `ADDED`, `MODIFIED` or `DELETED`.
- The server keeps a limited history; with etcd 3 the default is the last 5 minutes. A watch that asks for an older version gets `410 Gone`, and the client must list again and start a new watch.
- `BOOKMARK` events let the server tell a client "you are up to date to version n" without sending an object.

Real controllers do not write this by hand. The Go client library, client-go, provides it, and the [sample-controller guide](https://github.com/kubernetes/sample-controller/blob/master/docs/controller-client-go.md) names the parts:

- A **Reflector** runs the list-and-watch for one resource type and pushes changes into a queue.
- An **Informer** pops them, stores each object in a local cache (an **Indexer**, keyed by `namespace/name`), and calls your event handlers.
- The handlers put only the object's **key** into a **work queue**.
- Worker functions take keys from the queue, read the current object from the cache, and **reconcile**.

The cache means a controller reads from memory, which is cheap, and only writes go to the API server. Queuing keys instead of events means ten quick changes to one object can collapse into one reconcile of its latest state. That fits the level-triggered idea. In the kube-controller-manager log you will see informer caches fill as `"Caches are synced"` lines.

![Inside a client-go controller. The Reflector lists Pods (collection resourceVersion 2118 in our run) and then watches from that version; MODIFIED, ADDED and DELETED events flow into a DeltaFIFO queue. The Informer updates the local Indexer cache and calls event handlers, which add namespace/name keys to a work queue. Workers pop keys, read from the cache, and write changes back through the API server, highlighted.](/diagrams/k8s-from-zero-29-controllers-and-reconciliation/informer-cache.svg)

## Owner references and garbage collection

How does the ReplicaSet controller know which Pods are its own? Labels select candidates, but ownership is recorded separately, in each dependent's `metadata.ownerReferences`. The [owners and dependents page](https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/) describes the fields:

- An owner reference names the owner's `kind`, `name` and `uid`. The uid matters: a new object with the same name is a different owner.
- `controller: true` marks the reference that belongs to the managing controller. In our lab every link in the chain had it.
- `blockOwnerDeletion: true` lets the dependent hold up a foreground delete of its owner. Controllers set it for you.
- Owner references cannot cross namespaces. A namespaced dependent may point at an owner in its own namespace or at a cluster-scoped owner.

When an owner disappears, the **garbage collector** (a controller in kube-controller-manager) deletes dependents whose owners are all gone. The [garbage collection page](https://kubernetes.io/docs/concepts/architecture/garbage-collection/) lists the cascade modes you choose at delete time:

- **Background** (the default): the API server deletes the owner at once and the garbage collector removes the dependents afterwards.
- **Foreground**: the owner gets a `deletionTimestamp` and the `foregroundDeletion` finalizer, and stays visible while the garbage collector deletes its dependents; those with `blockOwnerDeletion: true` hold the owner until they are gone. Then the owner goes.
- **Orphan**: the owner goes and the dependents stay, with that owner reference removed.

A controller can also **adopt** orphans: a new ReplicaSet whose selector matches ownerless Pods takes them over and writes its own owner reference into them.

![The ownership tree from the lab. Deployment web owns ReplicaSet web-54b4c486f7, which owns three Pods; each arrow is an ownerReferences entry with controller true and blockOwnerDeletion true. Below, three ways to delete: background removes the owner first and the dependents later, foreground, highlighted, keeps the owner with deletionTimestamp and the foregroundDeletion finalizer until the dependents are gone, and orphan keeps the dependents without an owner.](/diagrams/k8s-from-zero-29-controllers-and-reconciliation/ownership-tree-and-gc.svg)

## Finalizers: a delete that waits

A **finalizer** is a key in `metadata.finalizers`. The [finalizers page](https://kubernetes.io/docs/concepts/overview/working-with-objects/finalizers/) gives the rules:

- Deleting an object that has finalizers does not remove it. The API server sets `deletionTimestamp`, returns HTTP 202 (Accepted), and the object stays, shown as Terminating where kubectl has a status column.
- The controller that owns each finalizer notices the timestamp, does its cleanup (delete a cloud disk, take a backup), then removes its key.
- When the list is empty, the object is deleted.
- After deletion starts you can remove finalizers but not add new ones, and you cannot undo the delete.

Built-in examples include `kubernetes.io/pv-protection`, which keeps a PersistentVolume while a Pod uses it, and `foregroundDeletion` from above. A finalizer whose controller is gone or broken leaves the object stuck forever; part 22 covers stuck Terminating objects from the troubleshooting side. Removing the key by hand works, but it skips the cleanup the finalizer stood for, so first find out what it was protecting.

## Try it: watch, poke, delete and reconcile

Set your context namespace to `k8s-from-zero`. We preloaded `busybox:1.37` with `kind load docker-image` because the box has no internet inside the cluster; on your laptop it pulls normally. Two steps need a second terminal.

1. **Create a Deployment and read the ownership chain.** Save as `web.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: k8s-from-zero
spec:
  replicas: 3
  selector:
    matchLabels:
      app.kubernetes.io/name: web
  template:
    metadata:
      labels:
        app.kubernetes.io/name: web
    spec:
      terminationGracePeriodSeconds: 10
      containers:
        - name: app
          image: busybox:1.37
          command: ["sleep", "3600"]
```

```bash rail=apply-web
kubectl apply -f web.yaml && kubectl rollout status deployment/web --timeout=60s && kubectl get deploy,rs,pods -l app.kubernetes.io/name=web
kubectl get pods -l app.kubernetes.io/name=web -o custom-columns=POD:.metadata.name,OWNER_KIND:.metadata.ownerReferences[0].kind,OWNER:.metadata.ownerReferences[0].name,CONTROLLER:.metadata.ownerReferences[0].controller
kubectl get rs -l app.kubernetes.io/name=web -o jsonpath="{.items[0].metadata.ownerReferences}" | python3 -m json.tool
```

```text
deployment.apps/web created
...
deployment "web" successfully rolled out
NAME                             DESIRED   CURRENT   READY   AGE
replicaset.apps/web-54b4c486f7   3         3         3       1s

NAME                       READY   STATUS    RESTARTS   AGE
pod/web-54b4c486f7-6zx57   1/1     Running   0          1s
pod/web-54b4c486f7-lf2cq   1/1     Running   0          1s
pod/web-54b4c486f7-xrwxd   1/1     Running   0          1s
POD                    OWNER_KIND   OWNER            CONTROLLER
web-54b4c486f7-6zx57   ReplicaSet   web-54b4c486f7   true
web-54b4c486f7-lf2cq   ReplicaSet   web-54b4c486f7   true
web-54b4c486f7-xrwxd   ReplicaSet   web-54b4c486f7   true
[
    {
        "apiVersion": "apps/v1",
        "blockOwnerDeletion": true,
        "controller": true,
        "kind": "Deployment",
        "name": "web",
        "uid": "51502870-7a1d-49f9-851a-ad863c4750da"
    }
]
```

The Deployment object has no labels of its own, so `-l` matched only the ReplicaSet and Pods. The chain is Pod, ReplicaSet, Deployment, each link pointing up by uid.

2. **Watch the API while a Pod dies.** Get the current resourceVersion of the Pod collection:

```bash rail=get-pods-resourceversion
kubectl get --raw /api/v1/namespaces/k8s-from-zero/pods | python3 -c "import json,sys; print(json.load(sys.stdin)[\"metadata\"][\"resourceVersion\"])"
```

```text
2118
```

Save this as `summarize.py`, to print one line per watch event:

```python
import json, sys
for line in sys.stdin:
    e = json.loads(line); o = e["object"]; m = o["metadata"]
    print(f'{e["type"]:9} {m["name"]:22} phase={o["status"].get("phase")} deleting={"yes" if m.get("deletionTimestamp") else "no"} rv={m["resourceVersion"]}')
```

In a second terminal, start a 15-second watch from your number (ours was 2118):

```bash rail=watch-pods
timeout 15 kubectl get --raw "/api/v1/namespaces/k8s-from-zero/pods?watch=1&resourceVersion=2118" | python3 summarize.py
```

Back in the first terminal, delete one Pod, using a name from your own list:

```bash rail=delete-web-pod
kubectl delete pod web-54b4c486f7-7qnq8 --wait=false
```

```text
pod "web-54b4c486f7-7qnq8" deleted from k8s-from-zero namespace
```

The second terminal prints:

```text
MODIFIED  web-54b4c486f7-7qnq8   phase=Running deleting=yes rv=2120
MODIFIED  web-54b4c486f7-7qnq8   phase=Running deleting=yes rv=2123
ADDED     web-54b4c486f7-5kjh8   phase=Pending deleting=no rv=2124
MODIFIED  web-54b4c486f7-5kjh8   phase=Pending deleting=no rv=2126
MODIFIED  web-54b4c486f7-5kjh8   phase=Pending deleting=no rv=2131
MODIFIED  web-54b4c486f7-5kjh8   phase=Pending deleting=no rv=2134
MODIFIED  web-54b4c486f7-5kjh8   phase=Running deleting=no rv=2137
MODIFIED  web-54b4c486f7-7qnq8   phase=Failed deleting=yes rv=2156
MODIFIED  web-54b4c486f7-7qnq8   phase=Failed deleting=yes rv=2159
DELETED   web-54b4c486f7-7qnq8   phase=Failed deleting=yes rv=2160
```

This is the same stream an informer reads. The delete only set `deletionTimestamp` (first line). The ReplicaSet controller saw a Pod going away and created `5kjh8` at the next resourceVersion, 2124. The scheduler bound it and the kubelet started it, each change a new version. The old Pod ended `Failed`: `sleep` as process 1 ignores SIGTERM, so the kubelet killed it at the end of the 10-second grace period (part 10). Only then did the `DELETED` event arrive. Our Pod name differs from the ones in step 1 because we had already run this once; use one of yours.

3. **Fight the Deployment controller.** Scale the ReplicaSet by hand:

```bash rail=scale-rs-five
kubectl scale rs web-54b4c486f7 --replicas=5; sleep 2; kubectl get rs web-54b4c486f7; kubectl get pods -l app.kubernetes.io/name=web
kubectl get events --field-selector involvedObject.name=web-54b4c486f7 -o custom-columns=REASON:.reason,FROM:.source.component,MESSAGE:.message | tail -4
kubectl get events --field-selector involvedObject.name=web -o custom-columns=REASON:.reason,FROM:.source.component,MESSAGE:.message
```

```text
replicaset.apps/web-54b4c486f7 scaled
NAME             DESIRED   CURRENT   READY   AGE
web-54b4c486f7   3         3         3       62s
NAME                   READY   STATUS    RESTARTS   AGE
web-54b4c486f7-5kjh8   1/1     Running   0          24s
web-54b4c486f7-lf2cq   1/1     Running   0          62s
web-54b4c486f7-xrwxd   1/1     Running   0          62s
SuccessfulCreate   replicaset-controller   Created pod: web-54b4c486f7-445pv
SuccessfulCreate   replicaset-controller   Created pod: web-54b4c486f7-2z7dw
SuccessfulDelete   replicaset-controller   Deleted pod: web-54b4c486f7-445pv
SuccessfulDelete   replicaset-controller   Deleted pod: web-54b4c486f7-2z7dw
REASON              FROM                    MESSAGE
ScalingReplicaSet   deployment-controller   Scaled up replica set web-54b4c486f7 from 0 to 3
ScalingReplicaSet   deployment-controller   Scaled down replica set web-54b4c486f7 from 5 to 3
```

Within two seconds it was back to 3. Two controllers raced: the ReplicaSet controller saw 5 wanted and created two Pods, the Deployment controller saw its ReplicaSet differ from the Deployment's `replicas: 3` and scaled it back, and the ReplicaSet controller deleted the two new Pods. Change the owner instead, and check that the controller caught up:

```bash rail=scale-deploy-four
kubectl scale deployment web --replicas=4 && kubectl get deploy web -o custom-columns=GENERATION:.metadata.generation,OBSERVED:.status.observedGeneration,REPLICAS:.status.replicas
```

```text
deployment.apps/web scaled
GENERATION   OBSERVED   REPLICAS
2            2          4
```

4. **Orphan and adopt.** Save as `solo.yaml`, a bare ReplicaSet:

```yaml
apiVersion: apps/v1
kind: ReplicaSet
metadata:
  name: solo
  namespace: k8s-from-zero
spec:
  replicas: 2
  selector:
    matchLabels:
      app.kubernetes.io/name: solo
  template:
    metadata:
      labels:
        app.kubernetes.io/name: solo
    spec:
      terminationGracePeriodSeconds: 2
      containers:
        - name: app
          image: busybox:1.37
          command: ["sleep", "3600"]
```

```bash rail=apply-solo-orphan
kubectl apply -f solo.yaml && sleep 4 && kubectl get pods -l app.kubernetes.io/name=solo -o custom-columns=POD:.metadata.name,OWNER:.metadata.ownerReferences[0].name,STATUS:.status.phase
kubectl delete rs solo --cascade=orphan && kubectl get rs solo; kubectl get pods -l app.kubernetes.io/name=solo -o custom-columns=POD:.metadata.name,OWNER:.metadata.ownerReferences[0].name,STATUS:.status.phase
```

```text
replicaset.apps/solo created
POD          OWNER   STATUS
solo-5b87f   solo    Running
solo-bgq2x   solo    Running
replicaset.apps "solo" deleted from k8s-from-zero namespace
Error from server (NotFound): replicasets.apps "solo" not found
POD          OWNER    STATUS
solo-5b87f   <none>   Running
solo-bgq2x   <none>   Running
```

The ReplicaSet is gone and its Pods run on with no owner. Create it again:

```bash rail=reapply-solo-adopt
kubectl apply -f solo.yaml && sleep 3 && kubectl get pods -l app.kubernetes.io/name=solo -o custom-columns=POD:.metadata.name,OWNER:.metadata.ownerReferences[0].name,UID:.metadata.ownerReferences[0].uid && kubectl get rs solo -o jsonpath="{.metadata.uid}"; echo
```

```text
replicaset.apps/solo created
POD          OWNER   UID
solo-5b87f   solo    d9f419e7-d38b-46cd-8cc2-c76763801edb
solo-bgq2x   solo    d9f419e7-d38b-46cd-8cc2-c76763801edb
d9f419e7-d38b-46cd-8cc2-c76763801edb
```

Same two Pods, now owned by the new ReplicaSet's uid: the controller adopted them because its selector matched and they had no controller. No new Pods were made. A plain delete (background) removes the ReplicaSet and then its Pods:

```bash rail=delete-solo-background
kubectl delete rs solo && sleep 1 && kubectl get pods -l app.kubernetes.io/name=solo
```

```text
replicaset.apps "solo" deleted from k8s-from-zero namespace
NAME         READY   STATUS        RESTARTS   AGE
solo-5b87f   1/1     Terminating   0          8s
solo-bgq2x   1/1     Terminating   0          8s
```

5. **Delete in the foreground.**

```bash rail=delete-web-foreground
kubectl delete deployment web --cascade=foreground --wait=false; sleep 1; kubectl get deploy web -o custom-columns=NAME:.metadata.name,DELETING:.metadata.deletionTimestamp,FINALIZERS:.metadata.finalizers; kubectl get rs,pods -l app.kubernetes.io/name=web
```

```text
deployment.apps "web" deleted from k8s-from-zero namespace
NAME   DELETING               FINALIZERS
web    2026-11-10T21:40:46Z   [foregroundDeletion]
NAME                             DESIRED   CURRENT   READY   AGE
replicaset.apps/web-54b4c486f7   4         0         0       87s

NAME                       READY   STATUS        RESTARTS   AGE
pod/web-54b4c486f7-5kjh8   1/1     Terminating   0          49s
pod/web-54b4c486f7-lf2cq   1/1     Terminating   0          87s
pod/web-54b4c486f7-mxcvh   1/1     Terminating   0          24s
pod/web-54b4c486f7-xrwxd   1/1     Terminating   0          87s
```

kubectl said "deleted", yet the Deployment is still there, with a deletion timestamp and the `foregroundDeletion` finalizer, while its Pods terminate. Fourteen seconds later all of it was gone:

```bash rail=check-web-gone
sleep 14; kubectl get deploy web; kubectl get rs,pods -l app.kubernetes.io/name=web
```

```text
Error from server (NotFound): deployments.apps "web" not found
No resources found in k8s-from-zero namespace.
```

6. **Hold a delete with your own finalizer.** Save as `keep.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: keep-me
  namespace: k8s-from-zero
  finalizers:
    - example.com/cleanup # nothing in the cluster removes this
data:
  note: "delete me if you can"
```

```bash rail=apply-keep
kubectl apply -f keep.yaml && kubectl delete configmap keep-me --wait=false && kubectl get configmap keep-me -o custom-columns=NAME:.metadata.name,DELETING:.metadata.deletionTimestamp,FINALIZERS:.metadata.finalizers
sleep 5; kubectl get configmap keep-me
```

```text
configmap/keep-me created
configmap "keep-me" deleted from k8s-from-zero namespace
NAME      DELETING               FINALIZERS
keep-me   2026-11-10T21:41:01Z   [example.com/cleanup]
NAME      DATA   AGE
keep-me   1      5s
```

No controller owns `example.com/cleanup`, so the ConfigMap would wait forever. Without `--wait=false`, kubectl itself would hang here. Play the missing controller and remove the key:

```bash rail=patch-keep-finalizers
kubectl patch configmap keep-me --type=json -p '[{"op":"remove","path":"/metadata/finalizers"}]'; kubectl get configmap keep-me
```

```text
configmap/keep-me patched
Error from server (NotFound): configmaps "keep-me" not found
```

7. **Meet the controller manager.**

```bash rail=inspect-controller-manager
docker exec k8s-ep28-control-plane grep -E "^    - --(controllers|leader-elect|use-service-account-credentials|kubeconfig)" /etc/kubernetes/manifests/kube-controller-manager.yaml
kubectl -n kube-system get lease kube-controller-manager -o custom-columns=HOLDER:.spec.holderIdentity,DURATION:.spec.leaseDurationSeconds,RENEWED:.spec.renewTime
kubectl -n kube-system logs kube-controller-manager-k8s-ep28-control-plane | grep -cE "\"Starting [A-Za-z -]+ controller\""
kubectl -n kube-system logs kube-controller-manager-k8s-ep28-control-plane | grep -E "Caches are synced" | head -4
kubectl -n kube-system get serviceaccounts | grep -E "deployment|replicaset|generic-garbage|namespace-controller"
```

```text
    - --controllers=*,bootstrapsigner,tokencleaner
    - --kubeconfig=/etc/kubernetes/controller-manager.conf
    - --leader-elect=true
    - --use-service-account-credentials=true
HOLDER                                                        DURATION   RENEWED
k8s-ep28-control-plane_a64c75c9-8a9f-4627-b49c-20fff5f7a060   15         2026-11-10T21:41:10.921195Z
36
I1110 21:28:04.737142       1 shared_informer.go:531] "Caches are synced"
I1110 21:28:04.737179       1 shared_informer.go:531] "Caches are synced"
I1110 21:28:04.737767       1 shared_informer.go:531] "Caches are synced"
I1110 21:28:04.737996       1 shared_informer.go:531] "Caches are synced"
deployment-controller                                 13m
generic-garbage-collector                             13m
namespace-controller                                  13m
replicaset-controller                                 13m
```

Your cluster name replaces `k8s-ep28` in the container and Pod names. `--controllers=*` turns on every on-by-default controller, and the manifest on our kind node adds two that the [kube-controller-manager reference](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/) lists as disabled by default, the bootstrap signer and the token cleaner. One process logged 36 "Starting ... controller" lines, and the informer caches synced before work began. With `--use-service-account-credentials`, each controller talks to the API with its own ServiceAccount credentials; the names match the `FROM` column of the events above.

8. **Write a controller in shell.** Save as `toy-controller.sh`:

```bash rail=toy-controller-script
#!/bin/sh
# toy-controller.sh: keep as many "toy" Pods as ConfigMap toy-desired asks for.
# Level-triggered: every pass compares desired with actual, whatever changed.
live() {
  kubectl get pods -l app.kubernetes.io/name=toy -o go-template \
    --template='{{range .items}}{{if not .metadata.deletionTimestamp}}{{.metadata.name}}{{"\n"}}{{end}}{{end}}'
}
while true; do
  want=$(kubectl get configmap toy-desired -o jsonpath='{.data.replicas}')
  have=$(live | grep -c .)
  if [ "$have" -lt "$want" ]; then
    echo "$(date -u +%T) want=$want have=$have: create one"
    kubectl run "toy-$(date +%s%N | cut -c11-15)" --image=busybox:1.37 \
      --labels=app.kubernetes.io/name=toy --restart=Never -- sleep 3600 >/dev/null
  elif [ "$have" -gt "$want" ]; then
    victim=$(live | head -1)
    echo "$(date -u +%T) want=$want have=$have: delete $victim"
    kubectl delete pod "$victim" --grace-period=1 --wait=false >/dev/null
  fi
  sleep 2
done
```

It skips Pods that already have a `deletionTimestamp`, as real controllers do. Make the script executable and create the desired state:

```bash rail=create-toy-desired
chmod +x toy-controller.sh
kubectl create configmap toy-desired --from-literal=replicas=2
```

```text
configmap/toy-desired created
```

Start the loop in the second terminal with a time limit:

```bash rail=run-toy-controller
timeout 40 ./toy-controller.sh
```

In the first terminal, list the Pods it made and raise the desired number:

```bash rail=get-toy-pods
kubectl get pods -l app.kubernetes.io/name=toy
kubectl patch configmap toy-desired -p "{\"data\":{\"replicas\":\"3\"}}"
```

```text
NAME        READY   STATUS    RESTARTS   AGE
toy-78116   1/1     Running   0          9s
toy-91127   1/1     Running   0          7s
configmap/toy-desired patched
```

The controller creates a third Pod on its next pass. Delete that new Pod behind the controller's back (ours was `toy-34257`; list the Pods again to find yours), then lower the number:

```bash rail=delete-toy-pod
kubectl delete pod toy-34257 --grace-period=1
kubectl patch configmap toy-desired -p "{\"data\":{\"replicas\":\"1\"}}"
kubectl get pods -l app.kubernetes.io/name=toy
```

```text
pod "toy-34257" deleted from k8s-from-zero namespace
configmap/toy-desired patched
NAME        READY   STATUS    RESTARTS   AGE
toy-91127   1/1     Running   0          30s
```

The controller's terminal:

```text
21:41:36 want=2 have=0: create one
21:41:38 want=2 have=1: create one
21:41:47 want=3 have=2: create one
21:41:53 want=3 have=2: create one
21:42:02 want=1 have=3: delete toy-64182
21:42:04 want=1 have=2: delete toy-78116
```

The 21:41:53 line is the repair after our manual delete: the loop never heard "a Pod was deleted", it only saw two where three were wanted. This toy polls every two seconds and reads straight from the API; a real controller would use an informer, a work queue, owner references on the Pods it creates, and status updates. Clean up with `kubectl delete configmap toy-desired` and `kubectl delete pod -l app.kubernetes.io/name=toy`.

## When it goes wrong

- **Your change keeps getting undone.** You edited an object a controller owns. Read `ownerReferences` with `kubectl get <kind> <name> -o jsonpath='{.metadata.ownerReferences}'` and change the top owner instead, which for our Pods is the Deployment.
- **An object is stuck Terminating.** Look at `metadata.finalizers` and `deletionTimestamp`. Find the controller responsible for each key and fix it. Removing a finalizer by patch works, but it skips the cleanup it guarded, such as a cloud disk or a backup.
- **`kubectl delete` hangs.** kubectl waits for the object to be gone, and a finalizer or a foreground cascade is holding it. Press Ctrl+C (the delete is already recorded), use `--wait=false`, and inspect as above.
- **Pods remain after you deleted their owner.** Someone deleted with `--cascade=orphan`, or the owner reference was missing. Check `ownerReferences` on the Pods; delete them, or recreate an owner whose selector matches so it adopts them.
- **Your own controller misses changes after a while.** A long-running watch got `410 Gone` after the history window passed. Use client-go informers, which list again and resume; hand-written watches must handle 410 themselves.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Who owns this object | `kubectl get pod <p> -o jsonpath='{.metadata.ownerReferences}'` | kind, name, uid, controller |
| Has the controller seen my change | `metadata.generation` vs `status.observedGeneration` | equal means caught up |
| Collection resourceVersion | `kubectl get --raw /api/v1/namespaces/<ns>/pods` | `.metadata.resourceVersion` |
| Raw watch | `kubectl get --raw "/api/v1/namespaces/<ns>/pods?watch=1&resourceVersion=<n>"` | ADDED, MODIFIED, DELETED |
| Default delete | `kubectl delete rs <name>` | background cascade |
| Owner last | `kubectl delete deploy <name> --cascade=foreground` | `foregroundDeletion` finalizer |
| Keep the dependents | `kubectl delete rs <name> --cascade=orphan` | a new owner can adopt them |
| Do not wait for finalizers | `kubectl delete <kind> <name> --wait=false` | delete is still recorded |
| See finalizers | `kubectl get <kind> <name> -o jsonpath='{.metadata.finalizers}'` | with `deletionTimestamp` |
| Remove all finalizers | `kubectl patch <kind> <name> --type=json -p '[{"op":"remove","path":"/metadata/finalizers"}]'` | skips their cleanup |
| Which controller acted | `kubectl get events -o custom-columns=REASON:.reason,FROM:.source.component` | e.g. `replicaset-controller` |
| Controller manager leader | `kubectl -n kube-system get lease kube-controller-manager` | holder identity |
| Controller manager flags | `docker exec <cp-node> cat /etc/kubernetes/manifests/kube-controller-manager.yaml` | kind; static Pod |

## Recap

- A controller reads desired state from a spec, observes actual state, and acts through the API server, every pass, from the whole current state.
- Controllers list once and then watch from a resourceVersion; client-go wraps that in informers with a local cache and a work queue.
- `ownerReferences` record who owns what; the garbage collector deletes dependents in the background by default, or foreground, or not at all with orphan.
- A finalizer turns a delete into "mark, clean up, then remove"; an orphaned finalizer leaves an object Terminating until someone removes the key.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "apply-web"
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
      - token: "web.yaml"
        text: "The file named by --filename. apply creates the objects or updates them to match this file."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "rollout"
        text: "The command group for rollout actions."
      - token: "status"
        text: "Show the status of the rollout. By default it watches the latest rollout until it is done. You can pass --watch=false if you do not want to wait."
      - token: "deployment/web"
        text: "The resource written as type/name: deployment/web."
      - token: "--timeout=60s"
        text: "How long to wait before giving up. This command passes 60s."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "deploy,rs,pods"
        text: "Three resource types in one request: Deployments, ReplicaSets and Pods."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=web"
        text: "The label selector passed to -l. It keeps only the objects whose labels match this query."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=web"
        text: "The label selector passed to -l. It keeps only the objects whose labels match this query."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=POD:.metadata.name,OWNER_KIND:.metadata.ownerReferences[0].kind,OWNER:.metadata.ownerReferences[0].name,CONTROLLER:.metadata.ownerReferences[0].controller"
        text: "A custom table with each Pod's name and the kind, name and controller flag of its first owner reference."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "rs"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=web"
        text: "The label selector passed to -l. It keeps only the objects whose labels match this query."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath=\"{.items[0].metadata.ownerReferences}\""
        text: "Print the ownerReferences of the first ReplicaSet in the list as JSON."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "python3"
        text: "The Python 3 interpreter."
      - token: "-m"
        text: "Run a Python module as a script. This command runs json.tool."
      - token: "json.tool"
        text: "Python's JSON formatter, run with -m. It prints the ownerReferences list with one field per line."
```

```rail
id: "get-pods-resourceversion"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "--raw"
        text: "Make a raw HTTP request to the Kubernetes API path that follows."
      - token: "/api/v1/namespaces/k8s-from-zero/pods"
        text: "The API path that lists all Pods in the k8s-from-zero namespace. The response carries the collection's resourceVersion in metadata."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "python3"
        text: "The Python 3 interpreter."
      - token: "-c"
        text: "With python3, run the program given as a string."
      - token: "\"import json,sys; print(json.load(sys.stdin)[\\\"metadata\\\"][\\\"resourceVersion\\\"])\""
        text: "A short Python program: read the list response as JSON and print the collection's metadata.resourceVersion."
```

```rail
id: "watch-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "timeout"
        text: "Run a command and stop it after the given number of seconds."
      - token: "15"
        text: "Stop the watch after 15 seconds, enough time to delete a Pod and see its replacement start."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "--raw"
        text: "Make a raw HTTP request to the Kubernetes API path that follows."
      - token: "\"/api/v1/namespaces/k8s-from-zero/pods?watch=1&resourceVersion=2118\""
        text: "The API path for a watch on Pods in k8s-from-zero. watch=1 keeps the connection open and resourceVersion=2118 starts the stream after the version our list returned."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "python3"
        text: "The Python 3 interpreter."
      - token: "summarize.py"
        text: "The script saved in this step. It prints one line per watch event: type, Pod name, phase, whether it is being deleted, and resourceVersion."
```

```rail
id: "delete-web-pod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "pod"
        text: "The resource type."
      - token: "web-54b4c486f7-7qnq8"
        text: "One Pod of the web Deployment in our run. Use a Pod name from your own kubectl get pods list."
      - token: "--wait=false"
        text: "Return right away instead of waiting until the object is gone. The delete docs say --wait waits for resources to be gone, which includes waiting for finalizers."
```

```rail
id: "scale-rs-five"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "scale"
        text: "Set a new size for a deployment, replica set, replication controller, or stateful set."
      - token: "rs"
        text: "The resource type: ReplicaSet."
      - token: "web-54b4c486f7"
        text: "The ReplicaSet owned by the web Deployment in our run. Yours has a different hash suffix."
      - token: "--replicas=5"
        text: "The number of desired replicas. This command passes 5."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "2"
        text: "Wait 2 seconds, then look at the ReplicaSet again to see whether the change stayed."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "rs"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "web-54b4c486f7"
        text: "The ReplicaSet the web Deployment created in our run. Yours has a different hash suffix."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=web"
        text: "The label selector passed to -l. It keeps only the objects whose labels match this query."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "events"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "--field-selector"
        text: "Filter the list by field. The get docs treat --field-selector as separate from a label selector."
      - token: "involvedObject.name=web-54b4c486f7"
        text: "The field query passed to --field-selector: events about the ReplicaSet web-54b4c486f7."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=REASON:.reason,FROM:.source.component,MESSAGE:.message"
        text: "A custom table with each event's reason, the component that reported it, and its message."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tail"
        text: "Shell. Print the last lines of its input."
      - token: "-4"
        text: "How many lines from the end of the input tail should print: 4."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "events"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "--field-selector"
        text: "Filter the list by field. The get docs treat --field-selector as separate from a label selector."
      - token: "involvedObject.name=web"
        text: "The field query passed to --field-selector: events about objects named web, here the Deployment."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=REASON:.reason,FROM:.source.component,MESSAGE:.message"
        text: "A custom table with each event's reason, the component that reported it, and its message."
```

```rail
id: "scale-deploy-four"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "scale"
        text: "Set a new size for a deployment, replica set, replication controller, or stateful set."
      - token: "deployment"
        text: "The resource type."
      - token: "web"
        text: "The web Deployment created from web.yaml in step 1."
      - token: "--replicas=4"
        text: "The new desired number of replicas. The scale command says --replicas is required."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "deploy"
        text: "The resource type."
      - token: "web"
        text: "The web Deployment created from web.yaml in step 1."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=GENERATION:.metadata.generation,OBSERVED:.status.observedGeneration,REPLICAS:.status.replicas"
        text: "A custom table with the Deployment's metadata.generation, the status.observedGeneration its controller last acted on, and status.replicas."
```

```rail
id: "apply-solo-orphan"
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
      - token: "solo.yaml"
        text: "The file named by --filename: the bare ReplicaSet solo from step 4."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "4"
        text: "Wait 4 seconds so both solo Pods have time to start."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=solo"
        text: "The label selector passed to -l: Pods with the label of the solo ReplicaSet."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=POD:.metadata.name,OWNER:.metadata.ownerReferences[0].name,STATUS:.status.phase"
        text: "A custom table with each Pod's name, the name in its first owner reference, and its phase. OWNER shows none when the Pod has no owner."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "rs"
        text: "The resource type: ReplicaSet."
      - token: "solo"
        text: "The ReplicaSet created from solo.yaml."
      - token: "--cascade=orphan"
        text: "Delete only the owner. Its dependents stay, and the owner reference to it is removed from them."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "rs"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "solo"
        text: "The ReplicaSet created from solo.yaml."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=solo"
        text: "The label selector passed to -l: Pods with the label of the solo ReplicaSet."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=POD:.metadata.name,OWNER:.metadata.ownerReferences[0].name,STATUS:.status.phase"
        text: "A custom table with each Pod's name, the name in its first owner reference, and its phase. OWNER shows none when the Pod has no owner."
```

```rail
id: "reapply-solo-adopt"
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
      - token: "solo.yaml"
        text: "The file named by --filename: the bare ReplicaSet solo from step 4."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "3"
        text: "Wait 3 seconds so the new ReplicaSet controller has time to adopt the Pods."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=solo"
        text: "The label selector passed to -l: Pods with the label of the solo ReplicaSet."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=POD:.metadata.name,OWNER:.metadata.ownerReferences[0].name,UID:.metadata.ownerReferences[0].uid"
        text: "A custom table with each Pod's name and the name and uid from its first owner reference."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "rs"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "solo"
        text: "The ReplicaSet created from solo.yaml."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath=\"{.metadata.uid}\""
        text: "Print only the uid of the ReplicaSet."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "echo"
        text: "Print an empty line, so the uid printed by jsonpath ends with a newline."
```

```rail
id: "delete-solo-background"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "rs"
        text: "The resource type: ReplicaSet."
      - token: "solo"
        text: "The ReplicaSet created from solo.yaml."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "1"
        text: "Wait 1 second before looking, so the delete has started."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=solo"
        text: "The label selector passed to -l: Pods with the label of the solo ReplicaSet."
```

```rail
id: "delete-web-foreground"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "deployment"
        text: "The resource type."
      - token: "web"
        text: "The web Deployment created from web.yaml in step 1."
      - token: "--cascade=foreground"
        text: "Delete the dependents first. The owner stays visible with a deletionTimestamp and the foregroundDeletion finalizer until its dependents are gone."
      - token: "--wait=false"
        text: "Return right away instead of waiting until the object is gone. The delete docs say --wait waits for resources to be gone, which includes waiting for finalizers."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "1"
        text: "Wait 1 second before looking, so the delete has started."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "deploy"
        text: "The resource type."
      - token: "web"
        text: "The web Deployment created from web.yaml in step 1."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=NAME:.metadata.name,DELETING:.metadata.deletionTimestamp,FINALIZERS:.metadata.finalizers"
        text: "A custom table with the object's name, its deletionTimestamp and its finalizers list."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "rs,pods"
        text: "Two resource types in one request: ReplicaSets and Pods."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=web"
        text: "The label selector passed to -l. It keeps only the objects whose labels match this query."
```

```rail
id: "check-web-gone"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "14"
        text: "Wait 14 seconds, long enough for the foreground delete to finish in our run."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "deploy"
        text: "The resource type."
      - token: "web"
        text: "The web Deployment created from web.yaml in step 1."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "rs,pods"
        text: "Two resource types in one request: ReplicaSets and Pods."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=web"
        text: "The label selector passed to -l. It keeps only the objects whose labels match this query."
```

```rail
id: "apply-keep"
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
      - token: "keep.yaml"
        text: "The file named by --filename: the keep-me ConfigMap with the example.com/cleanup finalizer from step 6."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "configmap"
        text: "The resource type."
      - token: "keep-me"
        text: "The ConfigMap from keep.yaml. Its finalizer keeps it after the delete."
      - token: "--wait=false"
        text: "Return right away instead of waiting until the object is gone. The delete docs say --wait waits for resources to be gone, which includes waiting for finalizers."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "configmap"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "keep-me"
        text: "The ConfigMap from keep.yaml."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=NAME:.metadata.name,DELETING:.metadata.deletionTimestamp,FINALIZERS:.metadata.finalizers"
        text: "A custom table with the object's name, its deletionTimestamp and its finalizers list."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "5"
        text: "Wait 5 seconds, then check whether the ConfigMap is still there."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "configmap"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "keep-me"
        text: "The ConfigMap from keep.yaml."
```

```rail
id: "patch-keep-finalizers"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "patch"
        text: "Update fields of a resource using a strategic merge patch, a JSON merge patch, or a JSON patch. The patch docs say JSON and YAML are accepted."
      - token: "configmap"
        text: "The resource type."
      - token: "keep-me"
        text: "The ConfigMap from keep.yaml, waiting on its finalizer."
      - token: "--type=json"
        text: "The patch type. json is a JSON patch document."
      - token: "-p"
        text: "Short form of --patch. The patch to apply, written here as JSON."
      - token: "'[{\"op\":\"remove\",\"path\":\"/metadata/finalizers\"}]'"
        text: "A JSON patch with one operation: remove the whole metadata.finalizers list."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "configmap"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "keep-me"
        text: "The ConfigMap from keep.yaml."
```

```rail
id: "inspect-controller-manager"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. kind runs each cluster node as a Docker container, so docker exec reaches the node's files."
      - token: "exec"
        text: "Run a command in a running container. Here the container is the kind control-plane node."
      - token: "k8s-ep28-control-plane"
        text: "The container that runs the kind control-plane node of the lab cluster k8s-ep28. Replace it with your own cluster's control-plane container name."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-E"
        text: "With grep, read the pattern as an extended regular expression, so the | alternatives and parentheses work."
      - token: "\"^    - --(controllers|leader-elect|use-service-account-credentials|kubeconfig)\""
        text: "The grep pattern: lines that start with four spaces and a dash, followed by one of the four kube-controller-manager flags this lesson looks at."
      - token: "/etc/kubernetes/manifests/kube-controller-manager.yaml"
        text: "The static Pod manifest of kube-controller-manager on the kind control-plane node. The kubelet runs the controller manager from this file."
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
      - token: "lease"
        text: "The resource type: Lease, a small coordination object. Control-plane components such as kube-scheduler use one in kube-system for leader election."
      - token: "kube-controller-manager"
        text: "The Lease kube-controller-manager uses for leader election."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=HOLDER:.spec.holderIdentity,DURATION:.spec.leaseDurationSeconds,RENEWED:.spec.renewTime"
        text: "A custom table with the Lease's holder, its duration in seconds, and when the holder last renewed it."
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
      - token: "kube-controller-manager-k8s-ep28-control-plane"
        text: "The kube-controller-manager static Pod on our control-plane node. Your cluster name replaces k8s-ep28."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-cE"
        text: "With grep, print only the number of matching lines (-c), and read the pattern as an extended regular expression (-E)."
      - token: "\"\\\"Starting [A-Za-z -]+ controller\\\"\""
        text: "The pattern to count: quoted log messages of the form \"Starting ... controller\", one per controller that started."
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
      - token: "kube-controller-manager-k8s-ep28-control-plane"
        text: "The kube-controller-manager static Pod on our control-plane node. Your cluster name replaces k8s-ep28."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "\"Caches are synced\""
        text: "The log text to match. kube-controller-manager logs it when an informer cache has finished its first list."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "head"
        text: "Shell. Print the first lines of its input."
      - token: "-4"
        text: "How many lines from the start of the input head should print: 4."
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
      - token: "serviceaccounts"
        text: "The resource type to list: ServiceAccounts in kube-system."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "\"deployment|replicaset|generic-garbage|namespace-controller\""
        text: "Keep only the ServiceAccounts of four controllers this lesson uses: the Deployment, ReplicaSet, garbage collector and namespace controllers."
```

```rail
id: "toy-controller-script"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "#!/bin/sh"
        text: "The shebang. This file is a POSIX shell script."
      - token: "live() {"
        text: "Define a shell function named live that prints the names of the toy Pods that are not being deleted."
      - token: "kubectl get pods -l app.kubernetes.io/name=toy -o go-template \\"
        text: "List the toy Pods and format the output with the Go template on the next line."
      - token: "--template='{{range .items}}{{if not .metadata.deletionTimestamp}}{{.metadata.name}}{{\"\\n\"}}{{end}}{{end}}'"
        text: "The Go template: print the name of each Pod that has no deletionTimestamp, one per line, so Pods already being deleted do not count."
      - token: "}"
        text: "Shell. Closes the function body."
      - token: "while true; do"
        text: "Loop forever. Each pass reads the whole current state and acts at most once."
      - token: "want=$(kubectl get configmap toy-desired -o jsonpath='{.data.replicas}')"
        text: "Read the desired number of Pods from data.replicas in the toy-desired ConfigMap."
      - token: "have=$(live | grep -c .)"
        text: "Count the live toy Pods: grep -c . counts the non-empty lines that live prints."
      - token: "if [ \"$have\" -lt \"$want\" ]; then"
        text: "If there are fewer live Pods than wanted, create one."
      - token: "echo"
        text: "Shell. Print the quoted line that follows to the terminal."
      - token: "\"$(date -u +%T) want=$want have=$have: create one\""
        text: "The log line for a pass that creates a Pod: the UTC time, the desired and the current count."
      - token: "kubectl run \"toy-$(date +%s%N | cut -c11-15)\" --image=busybox:1.37 \\"
        text: "Create one busybox Pod. Its name is toy- plus five digits cut from the current time in nanoseconds."
      - token: "--labels=app.kubernetes.io/name=toy --restart=Never -- sleep 3600 >/dev/null"
        text: "Label the Pod as a toy Pod, make it a bare Pod with restartPolicy Never, run sleep 3600 in it, and hide kubectl's output."
      - token: "elif [ \"$have\" -gt \"$want\" ]; then"
        text: "If there are more live Pods than wanted, delete one."
      - token: "victim=$(live | head -1)"
        text: "Pick the first live toy Pod in the list as the one to delete."
      - token: "echo"
        text: "Shell. Print the quoted line that follows to the terminal."
      - token: "\"$(date -u +%T) want=$want have=$have: delete $victim\""
        text: "The log line for a pass that deletes a Pod: the UTC time, both counts and the Pod it deletes."
      - token: "kubectl delete pod \"$victim\" --grace-period=1 --wait=false >/dev/null"
        text: "Delete the chosen Pod with a 1-second grace period and return without waiting for it to be gone."
      - token: "fi"
        text: "Shell. Ends an if."
      - token: "sleep 2"
        text: "Wait two seconds before the next pass."
      - token: "done"
        text: "Ends the loop."
```

```rail
id: "create-toy-desired"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "chmod"
        text: "Change file permissions."
      - token: "+x"
        text: "Make the file executable, so the shell can run it as ./toy-controller.sh."
      - token: "toy-controller.sh"
        text: "The script saved in step 8 of this lesson."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "create"
        text: "Create a resource from a file or from stdin. Here it takes the subcommand that follows."
      - token: "configmap"
        text: "The resource type."
      - token: "toy-desired"
        text: "The name of the new ConfigMap, the desired state the toy controller reads."
      - token: "--from-literal=replicas=2"
        text: "Add the key replicas with the value 2 to the new ConfigMap. The toy controller reads this as the desired number of Pods."
```

```rail
id: "run-toy-controller"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "timeout"
        text: "Run a command and stop it after the given number of seconds."
      - token: "40"
        text: "Stop the toy controller after 40 seconds."
      - token: "./toy-controller.sh"
        text: "Run the toy controller script from the current directory. It loops until timeout stops it."
```

```rail
id: "get-toy-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=toy"
        text: "The label selector passed to -l: the Pods the toy controller creates."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "patch"
        text: "Update fields of a resource using a strategic merge patch, a JSON merge patch, or a JSON patch. The patch docs say JSON and YAML are accepted."
      - token: "configmap"
        text: "The resource type."
      - token: "toy-desired"
        text: "The ConfigMap that holds the toy controller's desired number of Pods."
      - token: "-p"
        text: "Short form of --patch. The patch to apply, written here as JSON."
      - token: "\"{\\\"data\\\":{\\\"replicas\\\":\\\"3\\\"}}\""
        text: "The patch document: set data.replicas in the ConfigMap to 3."
```

```rail
id: "delete-toy-pod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "pod"
        text: "The resource type."
      - token: "toy-34257"
        text: "The Pod the toy controller created after the desired number went to 3, in our run. Your Pod name differs; list the toy Pods to find it."
      - token: "--grace-period=1"
        text: "Period of time in seconds given to the resource to terminate gracefully. This command passes 1."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "patch"
        text: "Update fields of a resource using a strategic merge patch, a JSON merge patch, or a JSON patch. The patch docs say JSON and YAML are accepted."
      - token: "configmap"
        text: "The resource type."
      - token: "toy-desired"
        text: "The ConfigMap that holds the toy controller's desired number of Pods."
      - token: "-p"
        text: "Short form of --patch. The patch to apply, written here as JSON."
      - token: "\"{\\\"data\\\":{\\\"replicas\\\":\\\"1\\\"}}\""
        text: "The patch document: set data.replicas in the ConfigMap to 1."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=toy"
        text: "The label selector passed to -l: the Pods the toy controller creates."
```
