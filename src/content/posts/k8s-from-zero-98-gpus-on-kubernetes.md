---
title: "Kubernetes from Zero, part 98: GPUs on Kubernetes"
description: "Advertise GPUs with a device plugin, request nvidia.com/gpu, and compare MIG with time-slicing."
pubDate: "2027-02-17T22:00:00Z"
series: k8s-from-zero
series_order: 98
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - gpu
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-98-gpus-on-kubernetes-05d9730f.jpg
heroAlt: "A slate paper card is divided into cream slices, with one coral slice lifted at the right."
author: desk-bot
lessonKit:
  id: k8s-98
wildness:
  rating: 3
  verified: "GPU limit rules dry-ran on kind; Operator chart v26.7.3 pulled 1 Jan 2027"
  claimed: "GPU Operator v26.7.3 and k8s-device-plugin v0.20.2 from NVIDIA docs and releases"
verdict: "Request GPUs in limits, install a vendor plugin, and pick MIG or time-slicing on purpose."
sources:
  - title: "Schedule GPUs (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/
  - title: "Device Plugins (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/device-plugins/
  - title: "NVIDIA GPU Operator getting started"
    url: https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/getting-started.html
  - title: "MIG support in Kubernetes (NVIDIA GPU Operator)"
    url: https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-operator-mig.html
  - title: "Time-Slicing GPUs in Kubernetes (NVIDIA GPU Operator)"
    url: https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-sharing.html
  - title: "NVIDIA k8s-device-plugin GitHub releases"
    url: https://github.com/NVIDIA/k8s-device-plugin/releases
---

A CPU request is a share of time. A GPU request is usually a whole device, advertised by a vendor plugin. This lesson covers device plugins, the NVIDIA GPU Operator, the `nvidia.com/gpu` resource, and two ways to share a GPU: MIG and time-slicing.

A Pod that requests `nvidia.com/gpu` only under limits passed server dry-run on kind. A request without a limit was rejected. The GPU Operator chart v26.7.3 Helm dry-run completed. This lab host has no GPU, so no GPU Pod was scheduled and the Operator was not installed for real.

The Kubernetes pages cited here are the current docs for **v1.38.0**, released 16 December 2026. `kubectl` stable is **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**. GPU scheduling with device plugins has been stable since Kubernetes v1.26.

## What you will learn

1. How a device plugin registers with the kubelet and advertises an extended resource.
2. How to request `nvidia.com/gpu` in a Pod, and the limits-only rule.
3. What the NVIDIA GPU Operator installs on a GPU node.
4. How MIG and time-slicing share a GPU, and what each one isolates.

![The device plugin registers with the kubelet, advertises nvidia.com/gpu, and Allocate prepares the device for the container.](/diagrams/k8s-from-zero-98-gpus-on-kubernetes/gpu-device-plugin-flow.svg)

## Device plugins

The [device plugin](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/device-plugins/) framework lets vendors advertise hardware without changing Kubernetes itself. A plugin registers with the kubelet over gRPC, lists healthy devices, and later serves `Allocate`. The kubelet advertises the resource on the node.

The plugin usually runs as a DaemonSet. It mounts `/var/lib/kubelet/device-plugins`, which needs privileged access. After a kubelet restart, the plugin must register again.

The [Schedule GPUs](https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/) page says administrators install vendor drivers and the matching device plugin. The cluster then exposes a resource such as `nvidia.com/gpu` or `amd.com/gpu`.

## Requesting a GPU

GPUs belong in `limits`. You may set a GPU limit without a request, because Kubernetes copies the limit to the request. If both are set, they must be equal. You cannot set a GPU request without a limit.

```yaml
resources:
  limits:
    nvidia.com/gpu: 1
```

Nodes with different GPU models can carry labels. The docs example labels nodes with an accelerator key, then selects that label from the Pod. Node Feature Discovery can add hardware labels automatically.

The NVIDIA Kubernetes device plugin release on 1 January 2027 is **v0.20.2**, license Apache-2.0.

## GPU Operator

![A GPU node needs the driver, container toolkit, device plugin, and optional DCGM exporter and MIG manager.](/diagrams/k8s-from-zero-98-gpus-on-kubernetes/gpu-node-stack.svg)

The [GPU Operator getting started](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/getting-started.html) page installs the operator from an OCI chart. The current chart version on that page is **v26.7.3**. The default install deploys the driver, container toolkit, device plugin, GPU Feature Discovery, DCGM exporter, and MIG Manager.

Create the namespace and label it for privileged Pods, as the docs show:

```shell
kubectl create ns gpu-operator
```

```shell
kubectl label --overwrite ns gpu-operator pod-security.kubernetes.io/enforce=privileged
```

Install the pinned chart:

```shell
helm install --wait gpu-operator -n gpu-operator --create-namespace oci://nvcr.io/nvidia/cloud-native-charts/gpu-operator --version=v26.7.3
```

Watch the operator Pods:

```shell
kubectl get pods -n gpu-operator
```

The GPU Operator source is Apache-2.0. Some container images carry NVIDIA product terms. Read those terms before you redistribute the images.

## MIG and time-slicing

![MIG partitions a GPU with memory and fault isolation. Time-slicing shares one GPU by replicas without that isolation.](/diagrams/k8s-from-zero-98-gpus-on-kubernetes/mig-vs-time-slicing.svg)

[MIG](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-operator-mig.html) partitions a supported GPU into smaller instances with memory and fault isolation. The GPU Operator MIG strategy `single` exposes each MIG device as `nvidia.com/gpu`. If MIG is enabled on any GPU on the node, every GPU must use MIG with the same profile. Strategy `mixed` exposes profile resources such as `nvidia.com/mig-1g.10gb`, and still exposes full GPUs as `nvidia.com/gpu` when MIG is off.

Label a node to apply a MIG profile, after the strategy is set:

```shell
kubectl label nodes <node-name> nvidia.com/mig.config=all-1g.10gb --overwrite
```

[Time-slicing](https://docs.nvidia.com/datacenter/cloud-native/gpu-operator/latest/gpu-sharing.html) advertises replicas of one GPU. Workloads interleave on the same device. Unlike MIG, there is no memory or fault isolation between replicas. Time-slicing also works on older GPUs that lack MIG. You can combine MIG and time-slicing to share MIG instances.

A request for a time-sliced GPU is shared access. A request for more than one replica does not guarantee a proportional share of compute.

## Commands from this lesson

```shell
kubectl create ns gpu-operator
```

```shell
kubectl label --overwrite ns gpu-operator pod-security.kubernetes.io/enforce=privileged
```

```shell
helm install --wait gpu-operator -n gpu-operator --create-namespace oci://nvcr.io/nvidia/cloud-native-charts/gpu-operator --version=v26.7.3
```

```shell
kubectl get pods -n gpu-operator
```

```shell
kubectl label nodes <node-name> nvidia.com/mig.config=all-1g.10gb --overwrite
```

## Troubleshooting

- **Node shows zero nvidia.com/gpu.** The driver, toolkit, or device plugin is missing. Check GPU Operator Pods and node allocatable resources.
- **Pod rejected for GPU requests.** GPUs must appear in limits. Requests without limits fail admission.
- **MIG configuration invalid.** Strategy `single` requires every GPU on the node to use the same MIG profile.
- **Time-sliced Pods interfere.** That is expected without MIG isolation. Move the noisy workload to a full GPU or a MIG instance.

## Recap

- Device plugins advertise GPUs as extended resources.
- Request GPUs in limits. Matching requests, when set, must equal limits.
- The GPU Operator installs the node stack, including the device plugin.
- MIG isolates partitions. Time-slicing shares a GPU without that isolation.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "gpu-limit"
items:
  - kind: "explain"
    label: "Explain this field"
    lines:
      - token: "nvidia.com/gpu: 1"
        text: "Ask for one advertised NVIDIA GPU. Put this under limits."
      - token: "helm install --wait gpu-operator"
        text: "Install the pinned GPU Operator chart and wait for the release."
  - kind: "link"
    label: "Schedule GPUs"
    href: "https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/"
```
