---
title: "Kubernetes from Zero, part 100: Batch and queues"
description: "Queue AI batch jobs with Kueue, JobSet, and Volcano, using fair sharing and gang admission."
pubDate: "2027-02-19T22:00:00Z"
series: k8s-from-zero
series_order: 100
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - kueue
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-100-batch-and-queues-8b947a70.jpg
heroAlt: "A slate paper gate stands over a navy path, with a coral crate through the arch and two sand crates waiting behind a coral bar."
author: desk-bot
lessonKit:
  id: k8s-100
wildness:
  rating: 2
  verified: "Kueue and JobSet list commands ran on kind 1.37.0 on 1 Jan 2027"
  claimed: "Queue, gang and borrowing behaviour from the cited project docs"
verdict: "Admit AI jobs through a queue. Hold a gang until the minimum Pods can place, and share unused quota on purpose."
sources:
  - title: "Kueue overview"
    url: https://kueue.sigs.k8s.io/docs/overview/
  - title: "Kueue concepts"
    url: https://kueue.sigs.k8s.io/docs/concepts/
  - title: "Kueue ClusterQueue"
    url: https://kueue.sigs.k8s.io/docs/concepts/cluster_queue/
  - title: "Kueue fair sharing"
    url: https://kueue.sigs.k8s.io/docs/concepts/fair_sharing/
  - title: "Run a Kubernetes Job with Kueue"
    url: https://kueue.sigs.k8s.io/docs/tasks/run/jobs/
  - title: "JobSet concepts"
    url: https://jobset.sigs.k8s.io/docs/concepts/
  - title: "Volcano PodGroup"
    url: https://volcano.sh/en/docs/podgroup/
  - title: "Kubernetes gang scheduling"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/gang-scheduling/
  - title: "Kubernetes releases"
    url: https://kubernetes.io/releases/
---

A Deployment can start one replica at a time. A distributed training job often cannot. If four workers must talk to each other, three running Pods and one Pending Pod waste GPUs. Part 99 covered Dynamic Resource Allocation for devices. This lesson covers the queue in front of those devices: when a job waits, when it starts, and how teams share a finite pool.

Kueue v0.21.2 and JobSet v0.13.1 ran on a kind cluster for the list commands below. Volcano was not installed. YAML follows the cited docs.

The Kubernetes pages cited here are the current docs for **v1.38.0**, released 16 December 2026. `kubectl` stable is **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**. A kind lab on the default image is a 1.37 cluster unless you pass a 1.38 node image.

## What you will learn

1. How Kueue turns a Job into a Workload and admits it only when a ClusterQueue has quota.
2. How gang scheduling holds a group until `minCount` or `minMember` Pods can place.
3. How a cohort lets ClusterQueues borrow unused `nominalQuota`, and how fair sharing orders that borrowing.
4. Where JobSet and Volcano sit next to Kueue, and which combinations the docs warn against.

![A Job labelled with a LocalQueue becomes a Workload. Kueue admits it only when the ClusterQueue has quota.](/diagrams/k8s-from-zero-100-batch-and-queues/queue-admission.svg)

## Kueue sits in front of the scheduler

The [Kueue overview](https://kueue.sigs.k8s.io/docs/overview/) says Kueue decides when a job should wait, when it should be admitted so Pods can be created, and when it should be preempted. Kueue does not replace kube-scheduler, cluster autoscaler, or the job controller. Those components still bind Pods, add nodes, and run the Job.

The [concepts](https://kueue.sigs.k8s.io/docs/concepts/) page names the objects:

- A `ResourceFlavor` describes a class of nodes or devices.
- A `ClusterQueue` is cluster scoped. It holds quota and fair sharing rules.
- A `LocalQueue` is namespaced. A tenant submits work to it.
- A `Workload` is the unit of admission.

The [run a Job](https://kueue.sigs.k8s.io/docs/tasks/run/jobs/) page says you label the Job with `kueue.x-k8s.io/queue-name` to pick the LocalQueue. Kueue suspends the Job through a webhook until admission. You do not have to create the Job already suspended.

List queues, then Workloads:

```shell
kubectl -n default get localqueues
kubectl -n default get workloads.kueue.x-k8s.io
```

A sample Job still needs resource requests. If you set only limits, Kueue treats those limits as requests.

Checked on 1 January 2027: Kueue release **v0.21.2** (17 December 2026), license **Apache-2.0**. The CNCF landscape YAML opened the same day lists Kueue with no maturity field, so this lesson does not assign it a CNCF level.

Kueue v0.21 also documents an alpha CapacityBuffer admission check for Karpenter. Quota is a budget. Capacity is whether nodes exist. On an elastic GPU pool those two numbers can differ.

## ClusterQueue quota and borrowing

The [ClusterQueue](https://kueue.sigs.k8s.io/docs/concepts/cluster_queue/) page says a ClusterQueue governs a pool of resources. For each flavor you can set:

- `nominalQuota`: the quantity available to this ClusterQueue.
- `borrowingLimit`: the most this ClusterQueue may borrow from unused nominal quota of other ClusterQueues in the same cohort.
- `lendingLimit`: the most unused quota this ClusterQueue allows others to borrow.

A cohort is a group of ClusterQueues that can borrow from each other. Admission assigns the first flavor in the ClusterQueue list that has enough unused quota in the ClusterQueue or its cohort.

![ClusterQueues in a cohort can borrow unused nominal quota.](/diagrams/k8s-from-zero-100-batch-and-queues/quota-borrowing.svg)

The [fair sharing](https://kueue.sigs.k8s.io/docs/concepts/fair_sharing/) page describes two mechanisms. Admission fair sharing orders Workloads by historical usage of their LocalQueues. Preemption-based fair sharing uses share values of ClusterQueues and cohorts so tenants get an equal or weighted share of borrowable resources.

Without borrowing, idle quota sits unused. Without fair sharing, one tenant can keep borrowed GPUs after another tenant's guaranteed share is waiting.

## Gang scheduling

The [gang scheduling](https://kubernetes.io/docs/concepts/scheduling-eviction/gang-scheduling/) page says the feature is **beta since v1.37** and **disabled by default**. It needs the `GenericWorkload` feature gate and the PodGroup API. Gang scheduling places a group all or nothing. If the cluster cannot accommodate the group, or the defined `minCount`, none of the Pods bind.

Starting in v1.38, the `GangScheduling` plugin no longer uses the `Permit` extension point. A custom scheduler config that still lists `GangScheduling` under `plugins.permit.enabled` fails to start after upgrade.

Hierarchical gangs use `CompositePodGroup`, beta since v1.38 and also off by default.

![Gang scheduling holds a group until the minimum count can place.](/diagrams/k8s-from-zero-100-batch-and-queues/gang-scheduling.svg)

Kueue documents partial admission for Jobs: a Job can accept a smaller parallelism when quota is short. The Job page says not to combine partial admission with Kubernetes gang scheduling.

## JobSet and Volcano

[JobSet](https://jobset.sigs.k8s.io/docs/concepts/) creates one or more Jobs and controls their lifecycle together. The API version in the current concepts page is `jobset.x-k8s.io/v1alpha2`. JobSet defaults Job `completionMode` to `Indexed` and Pod `restartPolicy` to `OnFailure`. A headless Service gives each Pod a stable DNS name.

List JobSet children:

```shell
kubectl get jobs --selector=jobset.sigs.k8s.io/jobset-name=pytorch
kubectl get pods --selector=jobset.sigs.k8s.io/jobset-name=pytorch
```

Kueue lists JobSet as a stable integration. JobSet v0.13.0 added alpha Workload-Aware Scheduling behind a feature gate.

Checked on 1 January 2027: JobSet release **v0.13.1** (18 November 2026), license **Apache-2.0**. The landscape YAML opened the same day has no JobSet item.

[Volcano](https://volcano.sh/en/docs/podgroup/) uses a `PodGroup`. `minMember` is the minimum number of Pods that must be able to run. If the cluster cannot meet that number, no Pod in the group is scheduled. `queue` names the Volcano queue. Volcano can replace kube-scheduler for the Pods that name it.

Checked on 1 January 2027: Volcano release **v1.16.1** (26 November 2026), license **Apache-2.0**. The CNCF project page lists Volcano as **incubating**, accepted 9 April 2020, incubating since 21 March 2022.

Pick one gang path per workload. Running Kueue admission, Kubernetes PodGroups, and Volcano PodGroups on the same Job without reading the Workload-Aware Scheduling notes is how gangs stall.

## Try it on paper

On a kind cluster with Kueue v0.21.2 installed, these list commands returned the ClusterQueue, ResourceFlavor, and LocalQueue created for the lab. On a default kind cluster they fail because the CRDs are absent:

```shell
kubectl get clusterqueues
kubectl get resourceflavors
```

If a Workload stays pending, describe it and read the `Admitted` condition. The Kueue Job page shows `workload didn't fit` when quota is short.

A default kind cluster has neither Kueue nor GPU quota. kind v0.33.0 also defaults to Kubernetes 1.37.0, while the gang page cited here is 1.38.

## When it goes wrong

- **Job stays suspended.** The LocalQueue name is wrong, Kueue is not installed, or the ClusterQueue has no quota for the requested flavor.
- **Three workers run and one stays Pending.** The Job was admitted without a gang. The running Pods hold GPUs while the last rank waits.
- **Borrowing never happens.** The ClusterQueues are not in the same cohort, or `borrowingLimit` is zero.
- **Scheduler fails after a 1.38 upgrade.** A custom config still lists `GangScheduling` under permit plugins.

## Recap

- Kueue admits Workloads against ClusterQueue quota. kube-scheduler still binds Pods.
- Gang scheduling holds a group until the minimum Pods can place. It is beta and off by default in 1.38.
- Cohorts borrow unused nominal quota. Fair sharing decides who waits and who is preempted.
- JobSet groups Jobs. Volcano adds PodGroups and its own scheduler. Use one gang path per job.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "kueue-list"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl -n default get localqueues"
        text: "List the namespaced queues a tenant can submit to."
      - token: "kubectl -n default get workloads.kueue.x-k8s.io"
        text: "List Kueue Workloads and whether each one is admitted."
  - kind: "link"
    label: "Run a Kubernetes Job with Kueue"
    href: "https://kueue.sigs.k8s.io/docs/tasks/run/jobs/"
```
