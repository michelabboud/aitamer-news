---
title: "Kubernetes from Zero, part 96: VMs and Windows on Kubernetes"
description: "Run virtual machines with KubeVirt, and schedule Windows containers on Windows nodes with their limits."
pubDate: "2027-02-15T22:00:00Z"
series: k8s-from-zero
series_order: 96
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - kubevirt
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-96-vms-and-windows-on-kubernetes-680fa266.jpg
heroAlt: "A cream paper machine box sits beside a dusty-blue tray, with a coral crate on a sand tray."
author: desk-bot
lessonKit:
  id: k8s-96
wildness:
  rating: 3
  verified: "Windows node list ran on kind; KubeVirt YAML checked 1 Jan 2027"
  claimed: "KubeVirt v1.10.0 from the GitHub release; CNCF graduated 4 Nov 2026"
verdict: "KubeVirt runs guests in Pods. Windows nodes need OS selectors and a shorter feature list."
sources:
  - title: "KubeVirt architecture"
    url: https://kubevirt.io/user-guide/architecture/
  - title: "KubeVirt quickstart with kind"
    url: https://kubevirt.io/quickstart_kind/
  - title: "Windows containers in Kubernetes"
    url: https://kubernetes.io/docs/concepts/windows/intro/
  - title: "Guide for Running Windows Containers in Kubernetes"
    url: https://kubernetes.io/docs/setup/production-environment/windows/user-guide-windows-containers/
  - title: "Assigning Pods to Nodes (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/assign-pod-node/
  - title: "KubeVirt GitHub releases"
    url: https://github.com/kubevirt/kubevirt/releases
  - title: "KubeVirt v1.10.0 operator manifest"
    url: https://github.com/kubevirt/kubevirt/releases/download/v1.10.0/kubevirt-operator.yaml
  - title: "KubeVirt v1.10.0 custom resource manifest"
    url: https://github.com/kubevirt/kubevirt/releases/download/v1.10.0/kubevirt-cr.yaml
  - title: "KubeVirt run strategies"
    url: https://kubevirt.io/user-guide/compute/run_strategies/
---

Some workloads still need a virtual machine or a Windows container. Kubernetes can schedule both, with extra controllers and a shorter feature list. This lesson covers KubeVirt for guests, then Windows nodes and the limits that come with them.

`kubectl get nodes -l kubernetes.io/os=windows` ran on a kind cluster and returned no Windows nodes. This lab host has no `/dev/kvm`. The KubeVirt operator manifest needs server-side apply because a client-side apply exceeds the CRD annotation size limit. No guest VM ran.

The Kubernetes pages cited here are the current docs for **v1.38.0**, released 16 December 2026. `kubectl` stable is **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**. The KubeVirt kind quickstart notes that KubeVirt needs Linux KVM on the host kernel.

## What you will learn

1. How KubeVirt adds VirtualMachine and VirtualMachineInstance objects on top of Pods.
2. How `runStrategy` and `virtctl` start and stop a guest.
3. Why the control plane stays on Linux when Windows workers join.
4. Which Pod fields Windows nodes refuse, and how to schedule by OS label.

![A VirtualMachine creates a VirtualMachineInstance. virt-controller and virt-handler run the guest in a virt-launcher Pod.](/diagrams/k8s-from-zero-96-vms-and-windows-on-kubernetes/kubevirt-architecture.svg)

## KubeVirt

[KubeVirt](https://kubevirt.io/user-guide/architecture/) is a CNCF graduated project as of 4 November 2026, license Apache-2.0. The current release on 1 January 2027 is **v1.10.0**. Scheduling, networking, and storage stay with Kubernetes. KubeVirt adds virtualization.

The architecture page names three additions: CRDs, controllers, and node daemons. `virt-controller` watches VirtualMachineInstance objects. `virt-handler` runs on each node beside the kubelet. The guest runs in a `virt-launcher` Pod.

A VirtualMachineInstance is the ephemeral guest. A VirtualMachine keeps a stable identity, start and stop, and config that applies on the next start. `spec.runStrategy` can be `Always`, `RerunOnFailure`, `Once`, `Manual`, or `Halted`.

With `Manual`, start and stop are imperative:

```shell
virtctl start vm-cirros
```

```shell
virtctl stop vm-cirros
```

The kind quickstart installs the operator, then the KubeVirt custom resource. The operator manifest CRDs are too large for a client-side apply, so use server-side apply:

```shell
kubectl apply --server-side -f https://github.com/kubevirt/kubevirt/releases/download/v1.10.0/kubevirt-operator.yaml
```

```shell
kubectl apply -f https://github.com/kubevirt/kubevirt/releases/download/v1.10.0/kubevirt-cr.yaml
```

```shell
kubectl get kubevirt.kubevirt.io/kubevirt -n kubevirt -o=jsonpath="{.status.phase}"
```

```shell
kubectl get all -n kubevirt
```

List VirtualMachines:

```shell
kubectl get virtualmachines
```

KubeVirt needs nodes that can run KVM, or emulation when nested virtualization is missing. The kind quickstart shows the emulation patch for a lab. Production guests want hardware virtualization.

## Windows nodes

![The control plane stays on Linux. Windows worker nodes run Windows containers with process isolation.](/diagrams/k8s-from-zero-96-vms-and-windows-on-kubernetes/windows-node-pool.svg)

The [Windows containers](https://kubernetes.io/docs/concepts/windows/intro/) page states that the control plane runs only on Linux. Worker nodes may run Windows or Linux. Supported Windows versions for Kubernetes v1.38 are Windows Server 2022 and Windows Server 2025.

Kubernetes uses Windows containers with process isolation. Hyper-V isolation is unsupported. Privileged containers are unsupported. HostProcess containers offer similar host access. `hostNetwork` is unsupported. Kubernetes v1.38 does not include the `WindowsHostNetwork` feature gate.

The host OS version must match the container base image OS version. Kubernetes adds `node.kubernetes.io/windows-build`. The [Windows user guide](https://kubernetes.io/docs/setup/production-environment/windows/user-guide-windows-containers/) lists `10.0.20348` for Windows Server 2022 and `10.0.26100` for Windows Server 2025.

For Kubernetes v1.38.0 the recommended pause image is `registry.k8s.io/pause:3.6`. Production environments that require signed binaries should use `mcr.microsoft.com/oss/kubernetes/pause:3.6`.

## Mixed OS scheduling

![The scheduler places a Pod on a node whose kubernetes.io/os label matches the Pod OS.](/diagrams/k8s-from-zero-96-vms-and-windows-on-kubernetes/mixed-os-scheduling.svg)

Every 1.38 node has `kubernetes.io/os`. A Pod with no OS selector can land on either OS. A Windows container runs only on Windows. A Linux container runs only on Linux. Set `nodeSelector` `kubernetes.io/os: windows` for Windows Pods. Also set `.spec.os.name` to `windows`. The scheduler does not use `.spec.os.name` to pick a node. The field still belongs on the Pod, and it forbids Linux-only fields such as `privileged` and `hostNetwork`.

List Windows nodes:

```shell
kubectl get nodes -l kubernetes.io/os=windows
```

A Windows node taint such as `os=windows:NoSchedule` keeps Linux Pods off that pool. Windows Pods then need the matching toleration as well as the node selector.

You may not put Windows and Linux containers in the same Pod.

## Commands from this lesson

```shell
virtctl start vm-cirros
```

```shell
virtctl stop vm-cirros
```

```shell
kubectl apply --server-side -f https://github.com/kubevirt/kubevirt/releases/download/v1.10.0/kubevirt-operator.yaml
```

```shell
kubectl apply -f https://github.com/kubevirt/kubevirt/releases/download/v1.10.0/kubevirt-cr.yaml
```

```shell
kubectl get kubevirt.kubevirt.io/kubevirt -n kubevirt -o=jsonpath="{.status.phase}"
```

```shell
kubectl get all -n kubevirt
```

```shell
kubectl get virtualmachines
```

```shell
kubectl get nodes -l kubernetes.io/os=windows
```

## Troubleshooting

- **KubeVirt phase is not Deployed.** Check `kubectl get all -n kubevirt`. The operator and the KubeVirt CR both need to be present.
- **VMI stays Pending.** The node may lack KVM. The kind lab can enable emulation. Production nodes need virtualization.
- **Windows Pod lands on Linux.** The Pod omitted `nodeSelector` `kubernetes.io/os: windows`.
- **Windows Pod rejected at admission.** `spec.os.name: windows` forbids fields such as `privileged` and `hostNetwork`. Remove those fields.

## Recap

- KubeVirt runs guests in virt-launcher Pods, managed by VirtualMachine objects.
- The control plane stays on Linux. Windows workers run Windows Server 2022 or 2025.
- Schedule by `kubernetes.io/os`, and match `node.kubernetes.io/windows-build` when versions mix.
- Windows Pods lose privileged mode, host networking, and Hyper-V isolation.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "windows-nodes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get nodes -l kubernetes.io/os=windows"
        text: "List worker nodes labelled as Windows."
      - token: "virtctl start vm-cirros"
        text: "Start a VirtualMachine that uses runStrategy Manual."
  - kind: "link"
    label: "Windows containers in Kubernetes"
    href: "https://kubernetes.io/docs/concepts/windows/intro/"
```
