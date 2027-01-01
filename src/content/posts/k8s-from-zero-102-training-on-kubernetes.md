---
title: "Kubernetes from Zero, part 102: Training on Kubernetes"
description: "Run distributed training with Kubeflow Trainer, save checkpoints, and resume after preemption."
pubDate: "2027-02-21T22:00:00Z"
series: k8s-from-zero
series_order: 102
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - training
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-102-training-on-kubernetes-15527736.jpg
heroAlt: "Four slate paper huts stand on torn sand, joined by a coral rope, with the last hut tilted beside an open cream chest of sand sheets."
author: desk-bot
lessonKit:
  id: k8s-102
wildness:
  rating: 2
  verified: "JobSet selectors ran on kind 1.37.0 on 1 Jan 2027; no GPU TrainJob"
  claimed: "TrainJob topology and checkpoint resume behaviour from the cited docs"
verdict: "Start every worker together, write checkpoints off the Pod disk, and treat preemption as a resume from the last complete save."
sources:
  - title: "Kubeflow Trainer overview"
    url: https://www.kubeflow.org/docs/components/trainer/overview/
  - title: "Kubeflow Trainer getting started"
    url: https://www.kubeflow.org/docs/components/trainer/getting-started/
  - title: "Kubeflow Trainer v2.4.0 release"
    url: https://github.com/kubeflow/trainer/releases/tag/v2.4.0
  - title: "JobSet concepts"
    url: https://jobset.sigs.k8s.io/docs/concepts/
  - title: "Kueue overview"
    url: https://kueue.sigs.k8s.io/docs/overview/
  - title: "Kubernetes Jobs"
    url: https://kubernetes.io/docs/concepts/workloads/controllers/job/
  - title: "Kubeflow CNCF landscape row"
    url: https://landscape.cncf.io/
  - title: "Kubernetes from Zero, part 100: batch and queues"
    url: https://aitamer.news/posts/k8s-from-zero-100-batch-and-queues/
---

Serving keeps a model loaded and answers requests. Training writes a new set of weights, often across many GPUs that must stay in step. Part 100 covered queues and gangs. This lesson covers the training job itself: Kubeflow Trainer, checkpoints on storage that outlives a Pod, and what to do when a node disappears.

This lesson did not run a Kubeflow TrainJob or write a training checkpoint. A JobSet named `pytorch` did run on kind with the JobSet selectors below.

Kubernetes **v1.38.0** is the series pin. kind **v0.33.0** still defaults to **v1.37.0**.

## What you will learn

1. What Kubeflow Trainer v2 runs, and how TrainJob reuses JobSet.
2. Why a distributed job needs stable DNS names and a gang start.
3. Where checkpoints must live if a Pod can be preempted.
4. How Kueue suspend and resume fit a spot or borrowed GPU pool.

![A TrainJob or JobSet creates indexed workers that meet at a coordinator address and train together.](/diagrams/k8s-from-zero-102-training-on-kubernetes/distributed-training-topology.svg)

## Kubeflow Trainer and TrainJob

The [Trainer overview](https://www.kubeflow.org/docs/components/trainer/overview/) says Kubeflow Trainer is a Kubernetes-native platform for distributed training and LLM fine-tuning. It reuses JobSet and LeaderWorkerSet. It integrates with Kueue for topology-aware scheduling and multi-cluster dispatch.

The [getting started](https://www.kubeflow.org/docs/components/trainer/getting-started/) guide installs the Python SDK with `pip install -U kubeflow`, lists runtimes, and creates a TrainJob. The sample uses runtime `torch-distributed` and `num_nodes=4`. Trainer sets the PyTorch distributed environment, including rank and world size.

Checked on 1 January 2027: Kubeflow Trainer release **v2.4.0** (6 November 2026), license **Apache-2.0**. The v2.4 notes add Workload-Aware Scheduling for TrainJob, DRA support, and an alpha OptimizationJob API. Kubeflow is a CNCF **graduated** project. The landscape YAML opened the same day records graduation on 24 July 2026. Kueue lists TrainJob as a **beta** integration.

```shell
kubectl get trainjobs
kubectl get jobs --selector=jobset.sigs.k8s.io/jobset-name=pytorch
```

The second command is the JobSet selector from the JobSet concepts page. After Trainer creates the underlying JobSet, those Jobs and Pods are what you debug.

## Topology of a distributed run

JobSet defaults Job completion mode to `Indexed`. Each Pod gets a hostname of the form `<jobSetName>-<replicatedJobName>-<jobIndex>-<podIndex>` and a DNS name under the JobSet subdomain. Rank 0 is usually the coordinator. JobSet can also set `spec.coordinator` so every Pod receives a stable coordinator label.

A [Kubernetes Job](https://kubernetes.io/docs/concepts/workloads/controllers/job/) can run indexed Pods on its own. JobSet adds the group lifecycle: success when every child Job succeeds, and a restart of the whole set when failure policy says so.

Gang admission from part 100 still applies. Four workers that start one by one can deadlock in a collective call.

## Checkpoints to storage

A training process should write checkpoints on a timer and on shutdown. The file must land on storage that survives the Pod:

- A PersistentVolumeClaim mounted into every worker, or into rank 0 if the framework gathers there.
- Object storage, if the training code uploads the checkpoint.

An `emptyDir` volume dies with the Pod. A node-local disk dies with the node. Neither is a resume source after preemption.

![Workers write a checkpoint to a shared volume. After preemption, a new run reads the last complete checkpoint.](/diagrams/k8s-from-zero-102-training-on-kubernetes/checkpoint-flow.svg)

Write to a temporary name, then rename to the checkpoint name. A crash during write then leaves the previous complete file in place. On resume, point the training command at the latest complete checkpoint directory.

```shell
kubectl get pvc
kubectl exec -it pytorch-workers-0-0 -- ls /checkpoints
```

Replace the Pod name with a worker from your JobSet. The JobSet sample in the concepts page uses names of the form `pytorch-workers-0-0`.

## Preemption-safe training

Kueue can suspend an integrated Job when it preempts the Workload. Suspend deletes or stops the Pods and releases quota. Resume starts the Job again. The training code must load the last checkpoint. If it always starts from step zero, preemption throws the run away.

![Kueue can suspend a Job. The trainer must checkpoint, then resume from storage when quota returns.](/diagrams/k8s-from-zero-102-training-on-kubernetes/spot-training.svg)

Spot or borrowed nodes make this path common. A node drain sends SIGTERM. Give the process enough `terminationGracePeriodSeconds` to finish the current checkpoint. A grace period of a few seconds is too short for a large save.

JobSet `spec.failurePolicy.maxRestarts` counts JobSet failures. A restart recreates child Jobs. That is useful after a worker crash. It does not replace checkpoints.

```shell
kubectl get trainjobs
kubectl describe jobset pytorch
```

## Try it on paper

On a default kind cluster, `kubectl get trainjobs` and `kubectl get clustertrainingruntimes` fail because those CRDs are absent. On a cluster with Trainer installed:

```shell
kubectl get clustertrainingruntimes
kubectl get jobs
```

Confirm the runtime exists before you submit a TrainJob. A missing runtime leaves the TrainJob pending with an event, not a running worker.

## When it goes wrong

- **Workers cannot resolve each other.** The headless Service is missing, or the training command uses the wrong master address.
- **Resume starts from scratch.** The checkpoint path is on `emptyDir`, or the resume flag was never set.
- **One rank is OOMKilled and the JobSet restarts forever.** `maxRestarts` is high, and the memory request is still too small.
- **Preemption loses an hour of work.** Checkpoints are hourly, and the process ignores SIGTERM.

## Recap

- Kubeflow Trainer v2 uses TrainJob and JobSet for distributed runs.
- Indexed workers need stable DNS and a gang start.
- Checkpoints belong on a PVC or object storage, written atomically.
- Preemption is safe only when suspend, grace period, and resume-from-checkpoint all work.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "train-list"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get trainjobs"
        text: "List Kubeflow TrainJob objects in the current namespace."
      - token: "kubectl get pvc"
        text: "List volume claims that can hold checkpoints past a Pod restart."
  - kind: "link"
    label: "Kubeflow Trainer overview"
    href: "https://www.kubeflow.org/docs/components/trainer/overview/"
```
