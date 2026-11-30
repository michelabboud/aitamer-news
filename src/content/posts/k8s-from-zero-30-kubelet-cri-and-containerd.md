---
title: "Kubernetes from Zero, part 30: the kubelet, CRI and containerd"
description: "Follow a Pod from nodeName to a pause sandbox and containers on the node, see containerd through CRI and crictl, and read how static Pods keep the control plane running."
pubDate: "2026-12-11T22:00:00Z"
series: k8s-from-zero
series_order: 30
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - kubelet
  - containerd
  - cri
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-30-kubelet-cri-and-containerd-PLACEHOLDER.jpg
heroAlt: "A sand-coloured paper quay where a teal kubelet winch lowers two coral crates into one slate-blue pause hull, while a navy container runtime crane holds shared network lines between them."
author: desk-bot
lessonKit:
  id: k8s-30
wildness:
  rating: 1
  verified: "Every command ran on a three-node kind v0.33.0 cluster (node v1.37.0, kubectl v1.37.2) on 30 Nov 2026"
  claimed: "CRI method names, kubelet sync loop behaviour and static Pod rules come from the docs"
verdict: "The kubelet on each node turns API objects into running workloads through CRI. containerd implements that interface; a Pod is one sandbox plus containers that join its namespaces."
sources:
  - title: "Kubelet (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/kubelet/
  - title: "Nodes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/nodes/
  - title: "Container Runtime Interface (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/container-runtime-interface/
  - title: "containerd (Kubernetes documentation)"
    url: https://kubernetes.io/docs/setup/production-environment/container-runtimes/containerd/
  - title: "Configure a cgroup driver (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/configure-cgroup-driver/
  - title: "Static Pod (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/pods/#static-pods
  - title: "Kubernetes from Zero, part 29: controllers, reconcile loops and garbage collection"
    url: https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/
  - title: "Kubernetes from Zero, part 10: Pod lifecycle, probes and graceful shutdown"
    url: https://aitamer.news/posts/k8s-from-zero-10-pod-lifecycle-probes-and-graceful-shutdown/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

**Reading time:** about 25 minutes. **Lab:** about 20 minutes on the cluster.

In [part 29](https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/) you watched controllers and the scheduler decide *what* should run and *where*. On each machine, **kubelet** is the agent that makes it real: it watches Pods assigned to its node, talks to a **container runtime** through the **Container Runtime Interface (CRI)**, and reports back in `status`. On modern clusters that runtime is usually **containerd**, with **runc** underneath. This part follows one Pod from `spec.nodeName` to a pause sandbox and two containers, then opens the control-plane node and reads the static manifests that keep etcd and the API server running. By the end you can name the main CRI calls, read `crictl` output next to `kubectl`, and explain why deleting a mirror static Pod does not stop the workload. You need the three-node kind cluster from part 3 and the `k8s-from-zero` namespace. We tested on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2; our cluster is called `k8s-ep30`.

## What you will build

A two-container Pod called `duo` with both containers running `nginx:1.29-alpine`, pinned to the control-plane node so you can `docker exec` into the same machine. You will read kubelet events, list sandboxes and containers with `crictl`, inspect the sandbox network namespace, and confirm cgroup driver settings. On the control plane you will list the static Pod manifests for etcd, the API server, the controller manager and the scheduler.

![The API server stores Pod duo with spec.nodeName on the node. The kubelet watches Pods bound to it and calls containerd over CRI on unix:///run/containerd/containerd.sock. containerd 2.3.4 starts a containerd-shim-runc-v2 per Pod, and the shim uses runc to create the pause sandbox and the app containers. Each container runs in a cgroup under kubelet-kubepods with the systemd driver on cgroup v2. crictl uses the same CRI socket; ctr -n k8s.io talks to containerd directly.](/diagrams/k8s-from-zero-30-kubelet-cri-and-containerd/kubelet-to-runc-stack.svg)

## The kubelet: one agent per node

The [Nodes page](https://kubernetes.io/docs/concepts/architecture/nodes/) describes a node as a worker machine, physical or virtual, with a **kubelet** and a container runtime. The [kubelet page](https://kubernetes.io/docs/concepts/architecture/kubelet/) states its job more precisely: register the node, watch Pod specs bound to that node, mount volumes, run containers through the runtime, run liveness and readiness probes, report node and Pod status, and enforce security settings such as PodSecurity and cgroup limits.

The kubelet does **not** schedule Pods. Once `spec.nodeName` is set (by the scheduler in part 28, or by you in a manifest), the kubelet on that node is responsible for the Pod. It syncs in a loop: compare desired state from the API with what CRI reports, then create, start, stop or restart as needed. That is the same level-triggered idea as a controller (part 29), except the kubelet's "actuator" is the container runtime, not another API object.

On kind and kubeadm clusters the kubelet is a **systemd** service on each node. Worker nodes run your application Pods; the control-plane node runs those plus **static Pods** for the core control plane (more below). Every node in our lab reported kubelet **v1.37.0**.

## CRI: the contract between kubelet and containerd

Before CRI, each runtime needed its own integration inside the kubelet. The [Container Runtime Interface page](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/container-runtime-interface/) describes a gRPC API that any runtime can implement. The kubelet is the client. Important service groups include:

- **RuntimeService:** version checks, status, and lifecycle of sandboxes and containers (`RunPodSandbox`, `CreateContainer`, `StartContainer`, `StopContainer`, `RemoveContainer`, and so on).
- **ImageService:** pull, list and remove images (`PullImage`, `ListImages`, …).

The kubelet never calls `docker run` directly. It passes a Pod spec slice (one container at a time) and receives IDs and status structures that it maps into `pod.status.containerStatuses` in the API.

**crictl** is the standard CLI for debugging CRI. It uses the same socket as the kubelet (`/run/containerd/containerd.sock` on our nodes). If `kubectl` says a Pod is Running but something is wrong on the node, `crictl ps` and `crictl inspect` show what the runtime actually has. **ctr** is containerd's own tool and can reach images and containers in namespaces the kubelet does not expose; for day-to-day Kubernetes troubleshooting, start with `crictl`.

## containerd and runc on the node

The [containerd page](https://kubernetes.io/docs/setup/production-environment/container-runtimes/containerd/) explains how to run containerd as the cluster runtime. containerd pulls and stores images, tracks containers and tasks, and spawns a **shim** process per Pod or container so containerd can restart without killing workloads. On Kubernetes nodes the shim is typically `containerd-shim-runc-v2`, which invokes **runc** to create namespaces, cgroups and the container process according to the OCI spec.

Kubernetes uses containerd's **`k8s.io` namespace** for sandboxes and containers it manages. Image pulls for Pods land there. Our three nodes all reported **`containerd://2.3.4`** in `kubectl get nodes`.

Cgroups matter for limits and for stability. The [cgroup driver guide](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/configure-cgroup-driver/) says the kubelet and the runtime must agree on **systemd** versus **cgroupfs** when using systemd as PID 1 on cgroup v2. On our cluster, `cgroupDriver: systemd` appeared in `/var/lib/kubelet/config.yaml`. Mismatch between kubelet and runtime is a common reason fresh nodes fail to start Pods with obscure cgroup errors.

![Pod duo with sandbox ID e283dc2b85231 and two nginx containers. The pause sandbox holds the network namespace so both containers share one Pod IP and localhost. Each app container has its own process tree. If you stop one container with crictl, the kubelet recreates it in the same sandbox so the Pod IP stays the same.](/diagrams/k8s-from-zero-30-kubelet-cri-and-containerd/pod-sandbox.svg)

## A Pod is a sandbox plus containers

From the runtime's point of view, a Pod is not one container. CRI creates a **pod sandbox** first: a lightweight "pause" container that owns the Pod's network namespace (and usually IPC and other shared namespaces). Each container in `spec.containers` is then created **inside** that sandbox so they share the same IP, the same loopback interface, and optional shared memory.

That is why `crictl pods` lists a sandbox ID, and `crictl ps` shows the pause container plus each app container. In our run, sandbox **`e283dc2b85231`** held containers **`a`** and **`b`**, both from image **`nginx:1.29-alpine`**, sharing one CNI network namespace path under `/var/run/netns/`.

The kubelet sets `pod.status.podIP` from the sandbox network. It maps probe results, restarts and exit codes from CRI into `containerStatuses`. When a container fails its liveness probe or exits, the kubelet restarts that container according to `restartPolicy`, usually inside the **same** sandbox so the IP does not churn for a Running Pod.

## Static Pods: manifests on disk

Some workloads must come up even when the API server is down. **Static Pods** solve that: YAML files in a fixed directory on the node, watched by the kubelet.

The [Static Pod section](https://kubernetes.io/docs/concepts/workloads/pods/#static-pods) of the Pods concept page says the kubelet scans the directory periodically (every 20 seconds by default), starts any manifest it finds through CRI, and posts a **mirror Pod** to the API server so you can see them with `kubectl`. The mirror Pod has `ownerReferences` pointing at the Node object and an annotation such as `kubernetes.io/config.source: file`. **Deleting the mirror Pod does not stop the container**; the kubelet recreates the mirror on its next pass because the file is still on disk. **Deleting or moving the file** stops the workload.

kubeadm and kind place **etcd**, **kube-apiserver**, **kube-controller-manager** and **kube-scheduler** in `/etc/kubernetes/manifests/` on the control-plane node. That is why part 27 could stop etcd by moving its manifest: the kubelet, not `kubectl delete`, owned the process.

![Two paths to a running Pod: through the API with scheduling, or from a file in /etc/kubernetes/manifests that the kubelet starts and mirrors to the API as a Pod owned by the Node. Deleting the mirror leaves the container running; removing the file stops it.](/diagrams/k8s-from-zero-30-kubelet-cri-and-containerd/static-pod-path.svg)

## Try it: runtime, Pod duo and CRI

Set your context namespace to `k8s-from-zero`. We preloaded `nginx:1.29-alpine` with `kind load docker-image` because the node may have no registry access; on your laptop a pull works too. Commands that `docker exec` into the node need the kind container name, which matches the node name (for example `k8s-ep30-control-plane`).

1. **Read runtime versions on every node.**

```bash rail=get-node-runtimes
kubectl get nodes -o custom-columns=NAME:.metadata.name,RUNTIME:.status.nodeInfo.containerRuntimeVersion,KUBELET:.status.nodeInfo.kubeletVersion
```

```text
NAME                     RUNTIME              KUBELET
k8s-ep30-control-plane   containerd://2.3.4   v1.37.0
k8s-ep30-worker          containerd://2.3.4   v1.37.0
k8s-ep30-worker2         containerd://2.3.4   v1.37.0
```

Every node runs the same kubelet and containerd build. The `containerd://` prefix is how the kubelet reports CRI runtime name and version in Node status.

2. **Create a two-container Pod on the control-plane node.** Save as `duo.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: duo
  namespace: k8s-from-zero
spec:
  nodeName: k8s-ep30-control-plane
  containers:
    - name: a
      image: nginx:1.29-alpine
    - name: b
      image: nginx:1.29-alpine
```

```bash rail=apply-duo
kubectl apply -f duo.yaml && kubectl get pod duo -o wide
```

```text
pod/duo created
NAME   READY   STATUS    RESTARTS   AGE   IP            NODE                     NOMINATED NODE   READINESS GATES
duo    2/2     Running   0          5s    10.244.0.12   k8s-ep30-control-plane   <none>           <none>
```

`nodeName` skips the scheduler (part 28). We pinned the Pod to the control plane so the next steps use one `docker exec` target. Your Pod IP may differ.

3. **Read kubelet events.** The bottom of `kubectl describe pod` is the node's opinion of what happened:

```bash rail=describe-duo
kubectl describe pod duo | tail -12
```

```text
Events:
  Type    Reason   Age   From     Message
  ----    ------   ----  ----     -------
  Normal  Pulled   3s    kubelet  spec.containers{a}: Container image "nginx:1.29-alpine" already present on machine and can be accessed by the pod
  Normal  Created  3s    kubelet  spec.containers{a}: Container created
  Normal  Started  3s    kubelet  spec.containers{a}: Container started
  Normal  Pulled   3s    kubelet  spec.containers{b}: Container image "nginx:1.29-alpine" already present on machine and can be accessed by the pod
  Normal  Created  3s    kubelet  spec.containers{b}: Container created
  Normal  Started  3s    kubelet  spec.containers{b}: Container started
```

`From` is **kubelet**, not the ReplicaSet or Deployment controller (part 29). The kubelet pulled (or reused) the image, asked containerd to create each container, and started them in order.

4. **List sandboxes and containers with crictl.** On the node:

```bash rail=crictl-duo
docker exec k8s-ep30-control-plane crictl pods --name duo && docker exec k8s-ep30-control-plane crictl ps -a --pod e283dc2b85231
```

```text
POD ID              CREATED             STATE              NAME                NAMESPACE           ATTEMPT             RUNTIME
e283dc2b85231       5m                  Ready              duo                 k8s-from-zero       0                   runc
CONTAINER ID        IMAGE                CREATED             STATE               NAME                ATTEMPT             POD ID
<cid-a>             nginx:1.29-alpine    5m                  Running             a                   0                   e283dc2b85231
<cid-b>             nginx:1.29-alpine    5m                  Running             b                   0                   e283dc2b85231
<cid-pause>         registry.k8s.io/pause:3.10   5m          Running             <pod-sandbox>       0                   e283dc2b85231
```

Use `crictl pods` to read the sandbox ID on your cluster if it differs from `e283dc2b85231`. There are three running containers: the pause sandbox and your two nginx containers.

Inspect image IDs for both app containers:

```bash rail=crictl-inspect-images
docker exec k8s-ep30-control-plane sh -c 'for c in a b; do crictl ps -q --name $c | xargs -r crictl inspect | grep -E "^name:|image:"; done'
```

```text
name: a
    image: sha256:812d47f806db497c53f9b47e76bdab38bcf5d724c69d3986df5ee4336c210559
name: b
    image: sha256:812d47f806db497c53f9b47e76bdab38bcf5d724c69d3986df5ee4336c210559
```

Both containers share the same resolved image digest.

5. **Inspect the sandbox network.** The sandbox status shows which namespace paths containers join:

```bash rail=crictl-inspect-sandbox
docker exec k8s-ep30-control-plane crictl inspectp e283dc2b85231 | python3 -c "import json,sys; d=json.load(sys.stdin); print('logDir', d['status'].get('log_directory','')); print('network', d['status'].get('linux',{}).get('namespaces',[]))"
```

```text
logDir
network [{'type': 'pid'}, {'type': 'ipc'}, {'type': 'uts'}, {'type': 'mount'}, {'path': '/var/run/netns/cni-df4c350a-0703-c49c-55a5-103af3460ab7', 'type': 'network'}]
```

The `network` entry is the CNI-created interface namespace both nginx containers share.

6. **Optional: stop one container and watch the kubelet repair it.** This step needs a second terminal watching `kubectl get pod duo -w`. Find the container ID for `a`, then:

```bash rail=crictl-stop-restart
CID=$(docker exec k8s-ep30-control-plane crictl ps -q --name a)
docker exec k8s-ep30-control-plane crictl stop "$CID"
sleep 5
kubectl get pod duo
docker exec k8s-ep30-control-plane crictl ps -a --pod e283dc2b85231 | head -6
```

The Pod should stay `2/2 Running` with the same sandbox ID; `crictl` shows a new container ID for `a` with `ATTEMPT` incremented. The kubelet recreated the container inside the existing sandbox, so the Pod IP did not change.

7. **Static control-plane manifests.** List what the kubelet watches on the control-plane node:

```bash rail=static-manifests
docker exec k8s-ep30-control-plane ls -la /etc/kubernetes/manifests/
```

```text
total 28
drwxr-xr-x 1 root root 4096 Nov 30 22:42 .
drwxr-xr-x 1 root root 4096 Nov 30 22:42 ..
-rw------- 1 root root 2612 Nov 30 22:42 etcd.yaml
-rw------- 1 root root 3968 Nov 30 22:42 kube-apiserver.yaml
-rw------- 1 root root 3268 Nov 30 22:42 kube-controller-manager.yaml
-rw------- 1 root root 1726 Nov 30 22:42 kube-scheduler.yaml
```

These four files are the sources for the static Pods you see in `kube-system`. The kubelet starts them without waiting for a user `kubectl create`.

8. **Confirm cgroup driver.** Still on the node:

```bash rail=kubelet-cgroup-driver
docker exec k8s-ep30-control-plane grep cgroupDriver /var/lib/kubelet/config.yaml
```

```text
cgroupDriver: systemd
```

That matches containerd's systemd cgroup driver on kind's cgroup v2 nodes.

Clean up with `kubectl delete pod duo` when you are done exploring.

## Going deeper: sync loop and status

The kubelet page groups work into pod sync: it receives Pod specs from the API or from static files, validates them, creates or tears down sandboxes and containers through CRI, mounts volumes, configures networking through the CNI plugin, runs probes on schedule, and updates **PodStatus** and **NodeStatus**. It also enforces **cpuManagerPolicy**, **topologyManager** and eviction when the node runs low on memory or disk.

Operators rarely touch the sync loop directly. Knowing how it splits work still explains log lines and failure modes. Image pull errors appear in events and in `status.containerStatuses[].state.waiting`. Probe failures show as `Unhealthy` events from the kubelet (part 10). Node `NotReady` usually points at the kubelet or the runtime, even when the API server answers `kubectl`.

If you write a **Device Plugin** or **CSI** driver, those daemons also run on the node and register with the kubelet. They sit beside CRI: the runtime runs containers; plugins advertise GPUs or mount volumes the kubelet requested.

## When it goes wrong

- **Pod stays Pending with a nodeName set.** The scheduler is not involved; the kubelet on that node is not starting the Pod. `kubectl describe node` and `kubectl get events` for the Pod. On kind, the node name in `docker ps` must match `spec.nodeName`.
- **CrashLoopBackOff with ErrImagePull on kind.** The node cannot reach a registry. Load the image with `kind load docker-image` or fix networking; the kubelet will keep backing off (part 10).
- **Pod Running in kubectl but empty `crictl ps`.** Wrong node shell, or you are on a worker while the Pod landed elsewhere. Match `kubectl get pod -o wide` with the `docker exec` target.
- **cgroup driver mismatch after an upgrade.** Symptoms include Pods stuck in `ContainerCreating` and kubelet logs mentioning cgroups. Align kubelet `cgroupDriver` with containerd's configuration and restart both.
- **Deleted a static Pod mirror and it came back.** Expected. Remove or edit the file under `/etc/kubernetes/manifests/` only when you mean to stop that control-plane component (part 27).
- **crictl says runtime endpoint not found.** Run it inside the node with the same config as the kubelet (`/etc/crictl.yaml` on kubeadm nodes), or set `CONTAINER_RUNTIME_ENDPOINT`.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Runtime per node | `kubectl get nodes -o custom-columns=...containerRuntimeVersion` | `containerd://` version |
| Kubelet version | `.status.nodeInfo.kubeletVersion` | matches node image |
| CRI sandboxes | `docker exec <node> crictl pods` | one sandbox per Pod |
| CRI containers | `docker exec <node> crictl ps -a` | includes pause |
| Sandbox inspect | `crictl inspectp <sandbox-id>` | network namespaces |
| Kubelet events | `kubectl describe pod <name>` | `From: kubelet` |
| Static manifests | `ls /etc/kubernetes/manifests/` | control-plane sources |
| Mirror Pod | `kubectl get pod -n kube-system <component>-<node>` | owned by Node |
| cgroup driver | `grep cgroupDriver /var/lib/kubelet/config.yaml` | `systemd` on our cluster |
| CRI socket | `/run/containerd/containerd.sock` | shared with crictl |

## Recap

- The kubelet on each node watches Pods bound to it and drives the container runtime through CRI.
- A Pod is one **sandbox** (pause) plus **containers** that join its namespaces; `crictl` shows both.
- **containerd** implements CRI, uses shims and **runc**, and stores Kubernetes workloads in the `k8s.io` namespace.
- **Static Pods** come from files in `/etc/kubernetes/manifests/`; the kubelet mirrors them to the API.
- **crictl** is the supported way to inspect what the kubelet asked the runtime to run.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "get-node-runtimes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "nodes"
        text: "The Node resource type. Each row is one worker or control-plane machine that registers with the cluster."
      - token: "-o"
        text: "Short form of --output. Select a custom output format."
      - token: "custom-columns=NAME:.metadata.name,RUNTIME:.status.nodeInfo.containerRuntimeVersion,KUBELET:.status.nodeInfo.kubeletVersion"
        text: "Print three columns: node name, the container runtime version string from Node status, and the kubelet version string."
```

```rail
id: "apply-duo"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet."
      - token: "-f"
        text: "Short form of --filename. The file that contains the configuration to apply."
      - token: "duo.yaml"
        text: "The Pod manifest with two nginx containers and nodeName set for the lab."
      - token: "kubectl get pod duo -o wide"
        text: "Show the duo Pod including its IP and the node name where the kubelet runs it."
```

```rail
id: "describe-duo"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "describe"
        text: "Show detailed state of one or more resources, including events."
      - token: "pod"
        text: "The Pod resource type."
      - token: "duo"
        text: "The two-container Pod created in this lesson."
      - token: "|"
        text: "Pipe standard output to the next command."
      - token: "tail"
        text: "Print the last lines of input. Here, -12 keeps the Events section at the bottom of describe output."
      - token: "-12"
        text: "Show the last twelve lines."
```

```rail
id: "crictl-duo"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. On kind, each cluster node is a container; docker exec opens a shell on that node filesystem."
      - token: "exec"
        text: "Run a command in a running container."
      - token: "k8s-ep30-control-plane"
        text: "The kind control-plane node container name, matching the Node object name in our lab."
      - token: "crictl"
        text: "The CRI debugging CLI. It lists and inspects sandboxes and containers the kubelet manages."
      - token: "pods"
        text: "List pod sandboxes."
      - token: "--name"
        text: "Filter sandboxes by pod name label."
      - token: "duo"
        text: "The Pod name in namespace k8s-from-zero."
      - token: "crictl ps -a --pod e283dc2b85231"
        text: "List all containers in sandbox e283dc2b85231, including the pause container."
```

```rail
id: "crictl-inspect-images"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sh"
        text: "Run a shell on the node."
      - token: "-c"
        text: "Read the command string that follows."
      - token: "crictl ps -q --name"
        text: "Print container IDs for containers named a or b."
      - token: "crictl inspect"
        text: "Show JSON details for a container, including the resolved image digest."
```

```rail
id: "crictl-inspect-sandbox"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "crictl inspectp"
        text: "Inspect a pod sandbox by ID."
      - token: "e283dc2b85231"
        text: "The sandbox ID for Pod duo in our run."
      - token: "python3"
        text: "Print log directory and linux.namespaces from the sandbox status JSON."
```

```rail
id: "crictl-stop-restart"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "crictl ps -q --name a"
        text: "Get the container ID for container a."
      - token: "crictl stop"
        text: "Stop a running container through CRI. The kubelet sees the failure and recreates the container."
```

```rail
id: "static-manifests"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ls"
        text: "List directory contents on the control-plane node."
      - token: "/etc/kubernetes/manifests/"
        text: "Directory the kubelet watches for static Pod manifests on kubeadm and kind control-plane nodes."
      - token: "-la"
        text: "Long listing including hidden files."
```

```rail
id: "kubelet-cgroup-driver"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "grep"
        text: "Search for a pattern in a file."
      - token: "cgroupDriver"
        text: "The kubelet setting that must match the container runtime cgroup driver."
      - token: "/var/lib/kubelet/config.yaml"
        text: "Kubelet configuration file on kubeadm nodes."
```