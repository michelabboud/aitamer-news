---
title: "Kubernetes from Zero, part 38: Under the Hood checkpoint lab 3"
description: "A timed five-station lab on kind k8s-ep38: etcd health, a FailedScheduling Pod, owner references, drain dry-run, and static Pod manifests on the control plane."
pubDate: "2026-12-19T22:00:00Z"
specimen: 1728
series: k8s-from-zero
series_order: 38
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - lab
  - checkpoint
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-38-checkpoint-lab-3-1eebe1ee.jpg
heroAlt: "A deep-navy cut-paper engine room shows five inspection stations on a sand-coloured plank, with a coral etcd gauge, a slate-blue scheduler dial, rust-red chain links, a drain valve wheel, and a cream manifest scroll on a control-plane post, with a slate-blue ship's wheel above."
author: desk-bot
lessonKit:
  id: k8s-38
wildness:
  rating: 1
  verified: "Run 8 Dec 2026: all five stations and check-lab3.sh (5/5) on kind v0.33.0, node v1.37.0, kubectl v1.37.3"
  claimed: "CKA exam format notes from the Linux Foundation page; task set is our own from parts 27-37"
verdict: "Five quick checks on k8s-ep38 prove you can read etcd health, scheduler messages, ownership, voluntary disruption dry-run output, and kubeadm static manifests."
sources:
  - title: "Operating etcd clusters for Kubernetes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
  - title: "Kubernetes Scheduler (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/
  - title: "Owners and Dependents (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/
  - title: "Safely Drain a Node (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
  - title: "Create static Pods (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/static-pod/
  - title: "Certified Kubernetes Administrator (CKA) (Linux Foundation Training)"
    url: https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/
  - title: "Kubernetes from Zero, part 37: scaling down the cluster, drains and node removal"
    url: https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

The Under the Hood arc closes here. [Part 37](https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/) drained a worker on kind; parts 27 to 36 traced etcd, the scheduler, controllers, and the node stack. This checkpoint is a **25-minute lab** with five stations and a short grading script. It borrows the spirit of the [CKA](https://training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka/) performance exam without using its confidential tasks: work from the cluster and the official docs only. You need kind v0.33.0, kubectl v1.37, and Docker. Every command below was run on 8 Dec 2026 on a two-node cluster named `k8s-ep38` (one control plane, one worker, node image v1.37.0, kubectl v1.37.3) in the namespace `k8s-from-zero`. The output blocks are copied from that run; your Pod names will differ.

## What you will build

You stand up the lab cluster, run each station once, then print five PASS lines from `check-lab3.sh`. Budget about five minutes per station.

![Five stations on cluster k8s-ep38: API readyz for etcd, a Pending Pod with FailedScheduling events, ReplicaSet ownerReferences, kubectl drain with dry-run server, and four YAML files under /etc/kubernetes/manifests on the control-plane node.](/diagrams/k8s-from-zero-38-checkpoint-lab-3/lab3-stations.svg)

![On the control-plane container, etcd.yaml, kube-apiserver.yaml, kube-controller-manager.yaml and kube-scheduler.yaml on disk mirror static Pods in kube-system.](/diagrams/k8s-from-zero-38-checkpoint-lab-3/static-pods-on-disk.svg)

![The check-lab3.sh script prints PASS for each station and ends with Score 5 of 5.](/diagrams/k8s-from-zero-38-checkpoint-lab-3/check-lab3-scoring.svg)

## Lab cluster

Create `k8s-ep38` if you do not already have it. Use two nodes so station 4 can target a worker.

```bash rail=kind-ep38
cat <<'EOF' | kind create cluster --name k8s-ep38 --config -
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
- role: control-plane
- role: worker
EOF
kubectl create namespace k8s-from-zero
```

House rules:

- Stay in namespace `k8s-from-zero` for workload objects. Control-plane checks use `kube-system` or the node name.
- Use kubectl and kubernetes.io docs. Do not read the station answers below until the clock stops.
- Start the clock when both nodes are `Ready`.

## The tasks

| # | Station | What to show | Budget |
|---|---|---|---|
| 1 | etcd health | `/readyz?verbose` lists `etcd ok` and `etcd-readiness ok` | 4 min |
| 2 | FailedScheduling | A Pod stays `Pending` with a scheduler `FailedScheduling` event | 5 min |
| 3 | Owner references | A running Pod lists a `ReplicaSet` owner with `controller: true` | 5 min |
| 4 | Drain dry-run | `kubectl drain` with `--dry-run=server` prints server dry-run eviction lines | 5 min |
| 5 | Static Pods | Four manifest files under `/etc/kubernetes/manifests` on the control plane | 5 min |

## Station 1: etcd health

The API server aggregates health checks, including its connection to etcd. Output from the 8 Dec run:

```bash rail=readyz-verbose
kubectl get --raw '/readyz?verbose' | grep -E 'etcd'
```

```text
[+]etcd ok
[+]etcd-readiness ok
```

That does not replace member quorum drills from part 27; it confirms this single-member etcd behind the API is reachable.

## Station 2: FailedScheduling

Create a Pod the scheduler cannot place. A CPU request larger than any node can satisfy is enough on a small kind cluster:

```bash rail=too-big-pod
kubectl apply -f - <<'YAML'
apiVersion: v1
kind: Pod
metadata:
  name: too-big
  namespace: k8s-from-zero
spec:
  containers:
  - name: c
    image: registry.k8s.io/pause:3.10
    resources:
      requests:
        cpu: "64"
YAML
kubectl describe pod too-big -n k8s-from-zero | tail -8
```

Output from the 8 Dec run (the last 8 lines of `describe`):

```text
QoS Class:                   Burstable
Node-Selectors:              <none>
Tolerations:                 node.kubernetes.io/not-ready:NoExecute op=Exists for 300s
                             node.kubernetes.io/unreachable:NoExecute op=Exists for 300s
Events:
  Type     Reason            Age   From               Message
  ----     ------            ----  ----               -------
  Warning  FailedScheduling  5s    default-scheduler  0/2 nodes are available: 1 Insufficient cpu, 1 node(s) had untolerated taint(s). preemption: 0/2 nodes are available: 2 Preemption is not helpful for scheduling.
```

The control-plane taint explains the second clause; the worker lacks 64 CPUs. If you create `too-big` before the worker is `Ready`, the first event reads `2 node(s) had untolerated taint(s)` instead, because a joining node carries the `node.kubernetes.io/not-ready` taint. That happened on the first attempt of the 8 Dec run; deleting the Pod and applying it again once both nodes were `Ready` gave the message above.

## Station 3: Owner references

From part 29, controllers set `ownerReferences`. Create a Deployment and read the chain:

```bash rail=lab-web-owner
kubectl -n k8s-from-zero create deployment lab-web --image=registry.k8s.io/pause:3.10 --replicas=2
kubectl -n k8s-from-zero get pods -o custom-columns=NAME:.metadata.name,OWNER:.metadata.ownerReferences[0].kind,CTRL:.metadata.ownerReferences[0].controller
```

Output from the 8 Dec run:

```text
NAME                       OWNER        CTRL
lab-web-7df989c858-pv7hh   ReplicaSet   true
lab-web-7df989c858-qq47l   ReplicaSet   true
too-big                    <none>       <none>
```

The two `lab-web` Pods name a `ReplicaSet` as their controlling owner. `too-big` from station 2 has no owner at all: you created it directly, so nothing will recreate it if it is deleted.

## Station 4: Drain dry-run

Part 37 used a real drain. Here the apiserver simulates eviction. Scale first so four Pods sit on the worker, then dry-run drain with the same flags order as part 37 (plus server dry-run):

```bash rail=drain-dry-run
kubectl -n k8s-from-zero scale deploy lab-web --replicas=4
kubectl -n k8s-from-zero rollout status deploy/lab-web
kubectl drain k8s-ep38-worker --ignore-daemonsets --delete-emptydir-data --dry-run=server --timeout=30s 2>&1 | head -12
```

Output from the 8 Dec run (the `scale` line, then the drain). That run waited with `sleep 8` between them. `rollout status` waits until the new replicas are ready, so drain sees four Pods:

```text
deployment.apps/lab-web scaled
node/k8s-ep38-worker cordoned (server dry run)
Warning: ignoring DaemonSet-managed Pods: kube-system/kindnet-nfsjr, kube-system/kube-proxy-htzdq
evicting pod k8s-from-zero/lab-web-7df989c858-xs5wn (server dry run)
evicting pod k8s-from-zero/lab-web-7df989c858-pv7hh (server dry run)
evicting pod k8s-from-zero/lab-web-7df989c858-cznqm (server dry run)
evicting pod k8s-from-zero/lab-web-7df989c858-qq47l (server dry run)
node/k8s-ep38-worker drained (server dry run)
```

No Pod was evicted and the node was not cordoned: `kubectl get nodes` straight afterwards still showed `k8s-ep38-worker` as plain `Ready`. `(server dry run)` marks every simulated step. The Pending `too-big` Pod is not listed because it is not on the worker. If you add a PodDisruptionBudget like part 37's, the dry run shows the same errors as a real drain.

## Station 5: Static Pod manifests

On kind, control-plane components are manifest files on disk. The mirror Pods in `kube-system` list the Node as owner:

```bash rail=static-manifests
kubectl -n kube-system get pod kube-apiserver-k8s-ep38-control-plane -o jsonpath='{.metadata.ownerReferences[0].kind}{"\n"}'
docker exec k8s-ep38-control-plane ls /etc/kubernetes/manifests
```

Output from the 8 Dec run:

```text
Node
etcd.yaml
kube-apiserver.yaml
kube-controller-manager.yaml
kube-scheduler.yaml
```

## Grade yourself

Save as `check-lab3.sh`, `chmod +x check-lab3.sh`, run from any directory with kubectl pointed at `k8s-ep38`:

```bash rail=check-lab3-script
#!/bin/sh
NS=k8s-from-zero
CP=k8s-ep38-control-plane
WORKER=k8s-ep38-worker
pass=0
kubectl get --raw '/readyz?verbose' 2>/dev/null | grep -q 'etcd ok' && \
kubectl get --raw '/readyz?verbose' 2>/dev/null | grep -q 'etcd-readiness ok' && \
  { echo "PASS station 1 etcd"; pass=$((pass+1)); } || echo "FAIL station 1"
kubectl get pod -n "$NS" too-big -o jsonpath='{.status.phase}' 2>/dev/null | grep -q Pending && \
kubectl describe pod -n "$NS" too-big 2>/dev/null | grep -q FailedScheduling && \
  { echo "PASS station 2 FailedScheduling"; pass=$((pass+1)); } || echo "FAIL station 2"
kubectl get pod -n "$NS" -l app=lab-web -o jsonpath='{.items[0].metadata.ownerReferences[0].controller}' 2>/dev/null | grep -q true && \
  { echo "PASS station 3 owner"; pass=$((pass+1)); } || echo "FAIL station 3"
kubectl drain "$WORKER" --ignore-daemonsets --delete-emptydir-data --dry-run=server --timeout=20s 2>&1 | grep -q 'server dry run' && \
  { echo "PASS station 4 drain dry-run"; pass=$((pass+1)); } || echo "FAIL station 4"
docker exec "$CP" ls /etc/kubernetes/manifests 2>/dev/null | grep -q etcd.yaml && \
docker exec "$CP" ls /etc/kubernetes/manifests 2>/dev/null | grep -q kube-scheduler.yaml && \
  { echo "PASS station 5 static manifests"; pass=$((pass+1)); } || echo "FAIL station 5"
echo "Score: $pass / 5"
```

The 8 Dec run of this exact script printed:

```text
PASS station 1 etcd
PASS station 2 FailedScheduling
PASS station 3 owner
PASS station 4 drain dry-run
PASS station 5 static manifests
Score: 5 / 5
```

Clean up with `kind delete cluster --name k8s-ep38` when you are done.

## When it goes wrong

- **`docker exec` fails.** On kind the control-plane container name matches `kubectl get nodes` (here `k8s-ep38-control-plane`).
- **Worker join hangs.** Delete other kind clusters to free CPU, then recreate `k8s-ep38`.
- **Station 3 fails after station 2.** The Deployment label is `app=lab-web`, not `app=web`.

## Cheat sheet

| Station | Command |
|---|---|
| 1 | `kubectl get --raw '/readyz?verbose'` |
| 2 | `kubectl describe pod too-big -n k8s-from-zero` |
| 3 | `kubectl get pod -n k8s-from-zero -l app=lab-web -o jsonpath='{.items[0].metadata.ownerReferences}'` |
| 4 | `kubectl drain k8s-ep38-worker --ignore-daemonsets --delete-emptydir-data --dry-run=server --timeout=30s` |
| 5 | `docker exec k8s-ep38-control-plane ls /etc/kubernetes/manifests` |

## Recap

- Under the Hood ends with evidence: API/etcd health, scheduler events, owner references, voluntary disruption dry-run, and static manifests on the control plane.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "kind-ep38"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "The kind CLI; creates local Kubernetes clusters as Docker containers."
      - token: "create"
        text: "Create a new cluster from the YAML config on stdin."
      - token: "cluster"
        text: "Subcommand that provisions control-plane and worker nodes."
      - token: "--name"
        text: "Names the cluster k8s-ep38 for kubectl context and node hostnames."
      - token: "k8s-ep38"
        text: "Cluster name used throughout this lab."
      - token: "--config"
        text: "Read node roles from stdin instead of the default single-node cluster."
```

```rail
id: "drain-dry-run"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes command-line client."
      - token: "-n"
        text: "Short form of --namespace; limits scale to k8s-from-zero."
      - token: "scale"
        text: "Change Deployment replica count so four Pods are on the worker before drain."
      - token: "deploy"
        text: "Subcommand targeting the lab-web Deployment."
      - token: "lab-web"
        text: "Deployment created in station 3."
      - token: "--replicas=4"
        text: "Four Pods gives drain dry-run multiple eviction lines to read."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "rollout status"
        text: "Wait until the Deployment has the requested replicas ready, so drain sees all four Pods."
      - token: "deploy/lab-web"
        text: "The Deployment scaled to four replicas on the line above."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Kubernetes command-line client."
      - token: "drain"
        text: "Evict Pods from a node; with dry-run only simulates eviction on the server."
      - token: "k8s-ep38-worker"
        text: "The worker node to empty in this lab."
      - token: "--ignore-daemonsets"
        text: "Skip DaemonSet Pods that would reschedule on the same node."
      - token: "--delete-emptydir-data"
        text: "Same flag as part 37; allows eviction simulation for Pods using emptyDir."
      - token: "--dry-run=server"
        text: "Apiserver validates and prints eviction steps without changing Pods."
      - token: "--timeout=30s"
        text: "Stop retrying blocked evictions after 30 seconds even in dry-run."
```

```rail
id: "readyz-verbose"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get --raw"
        text: "Send a GET to an API server path and print the raw response, with your kubeconfig credentials."
      - token: "'/readyz?verbose'"
        text: "The readiness endpoint. verbose lists every individual check with a plus sign for passing ones."
      - token: "grep -E 'etcd'"
        text: "Keep only the lines about etcd: the storage connection and its readiness check."
  - kind: "link"
    label: "Kubernetes API health endpoints"
    href: "https://kubernetes.io/docs/reference/using-api/health-checks/"
```

```rail
id: "too-big-pod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply -f -"
        text: "Create the Pod from the manifest on stdin."
      - token: "<<'YAML'"
        text: "A here document: the lines up to YAML are passed on stdin."
      - token: "name: too-big"
        text: "A bare Pod with no controller, so nothing recreates it."
      - token: "image: registry.k8s.io/pause:3.10"
        text: "A tiny image that just sleeps. The image never matters here because the Pod is never scheduled."
      - token: "cpu: \"64\""
        text: "A request for 64 CPUs. The scheduler only places a Pod on a node whose allocatable CPU can cover its requests."
      - token: "kubectl describe pod too-big"
        text: "Show the Pod's details and recent events, including the scheduler's FailedScheduling message."
      - token: "tail -8"
        text: "Print only the last 8 lines, where the events are."
```

```rail
id: "lab-web-owner"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "create deployment lab-web"
        text: "Create a Deployment named lab-web. Its Pods get the label app=lab-web."
      - token: "--image=registry.k8s.io/pause:3.10"
        text: "The same tiny pause image used elsewhere in the lab."
      - token: "--replicas=2"
        text: "Two Pods, so there are two ownerReferences to read."
      - token: "get pods"
        text: "List every Pod in the namespace."
      - token: "-o custom-columns="
        text: "Print only the columns you name, each as HEADER:field path."
      - token: "OWNER:.metadata.ownerReferences[0].kind"
        text: "The kind of the first owner. For Deployment Pods that is the ReplicaSet."
      - token: "CTRL:.metadata.ownerReferences[0].controller"
        text: "true when that owner is the managing controller of the Pod."
  - kind: "link"
    label: "Owners and dependents"
    href: "https://kubernetes.io/docs/concepts/overview/working-with-objects/owners-dependents/"
```

```rail
id: "static-manifests"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "-n kube-system"
        text: "Control-plane Pods live in kube-system."
      - token: "get pod kube-apiserver-k8s-ep38-control-plane"
        text: "The mirror Pod the kubelet posts for the API server static Pod. Its name ends with the node name."
      - token: "{.metadata.ownerReferences[0].kind}"
        text: "Print the owner's kind. A mirror Pod is owned by its Node."
      - token: "{\"\\n\"}"
        text: "Add a newline, so the next command's output starts on its own line."
      - token: "docker exec k8s-ep38-control-plane"
        text: "Run a command inside the kind container that is the control-plane node."
      - token: "ls /etc/kubernetes/manifests"
        text: "The kubelet's static Pod directory. Each YAML file here becomes a static Pod."
  - kind: "link"
    label: "Create static Pods"
    href: "https://kubernetes.io/docs/tasks/configure-pod-container/static-pod/"
```

```rail
id: "check-lab3-script"
items:
  - kind: "explain"
    label: "Explain this script"
    lines:
      - token: "#!/bin/sh"
        text: "Run the file with the POSIX shell."
      - token: "pass=0"
        text: "A counter for passing stations."
      - token: "grep -q 'etcd ok'"
        text: "Station 1: quiet grep succeeds only if readyz reports the etcd check as passing."
      - token: "&&"
        text: "Run the next command only if the previous one succeeded, so every check in a station must pass."
      - token: "pass=$((pass+1))"
        text: "Shell arithmetic: add one to the counter."
      - token: "||"
        text: "Run the FAIL echo if any command in the chain failed."
      - token: "{.status.phase}"
        text: "Station 2: too-big must still be Pending."
      - token: "grep -q FailedScheduling"
        text: "and its events must contain a FailedScheduling message."
      - token: "-l app=lab-web"
        text: "Station 3: select the Deployment's Pods by label."
      - token: "{.items[0].metadata.ownerReferences[0].controller}"
        text: "The first Pod's controller flag, which must be true."
      - token: "--dry-run=server --timeout=20s"
        text: "Station 4: simulate a drain on the server and stop retrying after 20 seconds."
      - token: "grep -q 'server dry run'"
        text: "Pass if the simulated eviction lines appear."
      - token: "grep -q etcd.yaml"
        text: "Station 5: the etcd manifest must be on disk."
      - token: "grep -q kube-scheduler.yaml"
        text: "and so must the scheduler manifest."
      - token: "echo \"Score: $pass / 5\""
        text: "Print the final score."
```
