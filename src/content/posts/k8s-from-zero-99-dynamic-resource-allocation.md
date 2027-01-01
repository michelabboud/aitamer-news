---
title: "Kubernetes from Zero, part 99: Dynamic Resource Allocation"
description: "Claim GPUs and other devices with DRA ResourceClaims and DeviceClasses on Kubernetes v1.38."
pubDate: "2027-02-18T22:00:00Z"
series: k8s-from-zero
series_order: 99
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - dra
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-99-dynamic-resource-allocation-e891c04d.jpg
heroAlt: "A cream claim ticket is clipped with a coral clip to a tray of slate paper slices."
author: desk-bot
lessonKit:
  id: k8s-99
wildness:
  rating: 3
  verified: "DRA objects applied on kind v1.37.0; docs opened 1 Jan 2027"
  claimed: "DRA stable since v1.35; feature gate removed in the v1.38 changelog"
verdict: "DRA claims named devices with attributes. Count-only device requests stay the older path."
sources:
  - title: "Dynamic Resource Allocation (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/
  - title: "DRA API Objects (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/dra-api/
  - title: "How DRA Works (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/how-dra-works/
  - title: "Set Up DRA in a Cluster (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/assign-resources/set-up-dra-cluster/
  - title: "Allocate Devices to Workloads with DRA (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/assign-resources/allocate-devices-dra/
  - title: "Schedule GPUs (Kubernetes)"
    url: https://kubernetes.io/docs/tasks/manage-gpus/scheduling-gpus/
  - title: "Kubernetes v1.38 changelog"
    url: https://github.com/kubernetes/kubernetes/blob/master/CHANGELOG/CHANGELOG-1.38.md
---

Device plugins advertise a count, such as `nvidia.com/gpu: 1`. Dynamic Resource Allocation lets a workload claim devices by class and attributes, share a claim, and attach per-workload configuration. This lesson covers the DRA objects on Kubernetes v1.38 and why they go beyond a count.

DRA list and apply commands ran on a kind cluster with Kubernetes v1.37.0. The example DeviceClass, ResourceClaim, and ResourceClaimTemplate applied. The claim stayed pending because no DRA driver published devices. No GPU or other device was allocated.

The Kubernetes pages cited here are the current docs for **v1.38.0**, released 16 December 2026. `kubectl` stable is **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**.

## What you will learn

1. The DRA status on v1.38, including the difference between the v1.34 and v1.35 notes in the docs.
2. The objects: DeviceClass, ResourceSlice, ResourceClaim, and ResourceClaimTemplate.
3. How a claim becomes an allocation and a scheduled Pod.
4. How DRA differs from count-only device plugin requests.

![Drivers publish ResourceSlices. Admins define DeviceClasses. Workloads claim devices with ResourceClaims or templates.](/diagrams/k8s-from-zero-99-dynamic-resource-allocation/dra-objects.svg)

## Status on v1.38

The [DRA concept page](https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/) states that DRA is stable since Kubernetes **v1.35**, first available in v1.30, and locked. Setting the `DynamicResourceAllocation` feature gate is ignored. The setup task page also says the Kubernetes server must be at least **v1.34**. The v1.38 changelog records that the `DynamicResourceAllocation` gate was removed, and that the feature has been GA and locked since v1.35.

Some DRA pieces graduated later. Prioritized lists of subrequests have been stable since v1.36. DRA partitionable devices, consumable capacity, and device binding conditions are GA in v1.38. DRA preemption is alpha in v1.38 behind `DRAPreemption` on `kube-scheduler`, default off. Without preemption, a higher-priority Pod that needs a DRA device stays Pending until the device is free.

## Objects

All core DRA kinds live in `resource.k8s.io/v1`.

A **ResourceSlice** lists devices a driver manages, with attributes and capacity. Drivers create and update slices.

A **DeviceClass** names a category of devices. Selectors can use CEL. Cluster admins or drivers create classes.

A **ResourceClaim** requests devices from a class. A claim can be shared by several Pods. The claim must exist in the same namespace as a Pod that names it.

A **ResourceClaimTemplate** lets Kubernetes create one ResourceClaim per Pod. Each generated claim lives as long as that Pod.

Verify that DRA APIs are present:

```shell
kubectl get deviceclasses
```

If the API group is missing, the command reports that the server has no resource type `deviceclasses`. After drivers are installed, list slices:

```shell
kubectl get resourceslices
```

The setup docs show a DeviceClass that selects every device from `driver.example.com`:

```yaml
apiVersion: resource.k8s.io/v1
kind: DeviceClass
metadata:
  name: example-device-class
spec:
  selectors:
  - cel:
      expression: |-
        device.driver == "driver.example.com"
```

Apply the example class:

```shell
kubectl apply -f https://k8s.io/examples/dra/deviceclass.yaml
```

## Claim and allocate

![The scheduler matches a ResourceClaim to a ResourceSlice, writes the allocation, then places the Pod on a node that can access the device.](/diagrams/k8s-from-zero-99-dynamic-resource-allocation/claim-to-device-allocation.svg)

A ResourceClaimTemplate requests devices in a class, with optional CEL selectors on attributes and capacity. Apply the example template and claim:

```shell
kubectl apply -f https://k8s.io/examples/dra/resourceclaimtemplate.yaml
```

```shell
kubectl apply -f https://k8s.io/examples/dra/resourceclaim.yaml
```

A Pod lists claims under `spec.resourceClaims`, then a container names the claim under `resources.claims`. A template name creates a per-Pod claim. A claim name shares an existing claim.

The [How DRA works](https://kubernetes.io/docs/concepts/resource-management/dynamic-resource-allocation/how-dra-works/) page describes the scheduler path. Kubernetes finds ResourceSlices with free devices that match the claim and that the Pod can reach. It writes the allocation onto the claim, then binds the Pod to a node that can access the device. The scheduler uses first-fit and walks pools and slices in name order. The driver and kubelet prepare the device, unless the driver marked node operations optional.

List claims and templates:

```shell
kubectl get resourceclaims
```

```shell
kubectl get resourceclaimtemplates
```

## Device plugins and DRA

![Device plugins advertise a count. DRA claims named devices with attributes, sharing, and per-workload configuration.](/diagrams/k8s-from-zero-99-dynamic-resource-allocation/device-plugin-vs-dra.svg)

The DRA concept page compares the two paths. Device plugins need per-container device counts. They do not support claim sharing or expression-based filtering. DRA lets operators skip device quantities on the Pod. The Pod references a claim, and the claim carries the device configuration.

Device plugins remain stable. A cluster can run both while drivers and workloads move to claims. Count requests stay the right tool when the only need is "give this container one GPU of this vendor resource." DRA is the structured path when the workload must filter by memory, share a device, or attach vendor configuration.

## Commands from this lesson

```shell
kubectl get deviceclasses
```

```shell
kubectl get resourceslices
```

```shell
kubectl apply -f https://k8s.io/examples/dra/deviceclass.yaml
```

```shell
kubectl apply -f https://k8s.io/examples/dra/resourceclaimtemplate.yaml
```

```shell
kubectl apply -f https://k8s.io/examples/dra/resourceclaim.yaml
```

```shell
kubectl get resourceclaims
```

```shell
kubectl get resourceclaimtemplates
```

## Troubleshooting

- **`deviceclasses` is unknown.** The `resource.k8s.io` API is missing. Check API server configuration.
- **No ResourceSlices.** Drivers are missing or failing to publish. Read the driver logs.
- **Pod stays Pending on a named claim.** The ResourceClaim does not exist in the Pod namespace yet.
- **Create fails with `must specify one of: resourceClaimName, resourceClaimTemplateName`.** Each `spec.resourceClaims` entry needs exactly one of those fields.

## Recap

- DRA is stable and locked on Kubernetes v1.38. Current docs date stability to v1.35.
- Drivers publish ResourceSlices. DeviceClasses name categories. Claims request devices.
- Templates create per-Pod claims. Named claims can be shared.
- Device plugins still advertise counts. DRA adds attributes, sharing, and per-workload config.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "dra-list"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get deviceclasses"
        text: "List DeviceClasses. An unknown resource type means the DRA API is missing."
      - token: "kubectl get resourceslices"
        text: "List devices that DRA drivers have published."
  - kind: "link"
    label: "Allocate Devices to Workloads with DRA"
    href: "https://kubernetes.io/docs/tasks/configure-pod-container/assign-resources/allocate-devices-dra/"
```
