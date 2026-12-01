---
title: "Kubernetes from Zero, part 48: EKS storage with EBS, EFS, CSI and snapshots"
description: "Choose block or shared file storage on Amazon EKS, read the EBS and EFS CSI drivers, StorageClasses and VolumeSnapshots for backup and clone."
pubDate: "2026-12-29T22:00:00Z"
series: k8s-from-zero
series_order: 48
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - eks
  - storage
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-48-eks-storage-70ffa80b.jpg
heroAlt: "A coral paper crate of EBS blocks stacks beside a teal shared file cabinet on an EKS pier while a snapshot camera records both."
author: desk-bot
lessonKit:
  id: k8s-48
wildness:
  rating: 2
  verified: "EBS/EFS CSI user guides and snapshot API docs opened 30 Nov 2026; no live EKS run here"
  claimed: "Default StorageClass names and addon versions come from the EKS user guide for Kubernetes 1.32"
verdict: "Block data with the EBS CSI driver and ReadWriteOnce; share files with the EFS CSI driver and ReadWriteMany; use VolumeSnapshot before you change a Stateful workload."
sources:
  - title: "Use Kubernetes volume storage with Amazon EBS (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/ebs-csi.html
  - title: "Use elastic file storage with Amazon EFS (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/efs-csi.html
  - title: "Amazon EBS CSI driver (GitHub)"
    url: https://github.com/kubernetes-sigs/aws-ebs-csi-driver
  - title: "Amazon EFS CSI driver (GitHub)"
    url: https://github.com/kubernetes-sigs/aws-efs-csi-driver
  - title: "Volume Snapshots (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/storage/volume-snapshots/
  - title: "Storage Classes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/storage/storage-classes/
  - title: "Persistent Volumes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/storage/persistent-volumes/
  - title: "Kubernetes from Zero, part 13: Volumes, PersistentVolumes, claims and StorageClasses"
    url: https://aitamer.news/posts/k8s-from-zero-13-volumes-pv-pvc-storageclass/
  - title: "Kubernetes from Zero, part 47: EKS identity, access entries and Pod Identity"
    url: https://aitamer.news/posts/k8s-from-zero-47-eks-identity/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 47](https://aitamer.news/posts/k8s-from-zero-47-eks-identity/) you mapped IAM principals with access entries and gave workloads AWS permissions through Pod Identity or IRSA. Pods still lose their disk when the kubelet recreates them unless something outside the Pod holds the bytes. Part 13 on kind taught PersistentVolumeClaims, StorageClasses and dynamic provisioning with a local provisioner. On EKS the same API objects call AWS: the **Amazon EBS CSI driver** creates gp3 volumes for ReadWriteOnce claims, and the **Amazon EFS CSI driver** hands out shared POSIX directories for ReadWriteMany. This part adds **VolumeSnapshot** for point-in-time copies you can restore into a new claim.

You need an EKS cluster from part 45 with the `k8s-from-zero` namespace, kubectl configured through `aws eks update-kubeconfig`, and IAM permissions to create EBS volumes and EFS file systems in the account. We drafted every manifest against the EKS user guide for Kubernetes 1.32 and the CSI driver READMEs on 30 Nov 2026. We did not run these commands on a billable cluster in this session, so treat the sample output as shaped examples until you verify them in your account.

## What you will build

A **gp3** claim behind a Deployment that writes a timestamp file, an **EFS** claim shared by two Pods on different nodes, and a **VolumeSnapshot** of the gp3 volume that seeds a second claim. Along the way you will list the managed StorageClasses EKS ships, watch the external-provisioner create a PersistentVolume, and restore from a snapshot into a clone Pod.

![On EKS, block claims use the EBS CSI provisioner for a single-AZ volume while shared claims use the EFS CSI provisioner and a regional file system.](/diagrams/k8s-from-zero-48-eks-storage/ebs-vs-efs.svg)

## Block versus shared file storage on AWS

**Amazon EBS** is block storage in one Availability Zone. A volume attaches to one EC2 instance at a time (with rare multi-attach modes on specific types). In Kubernetes that maps to **ReadWriteOnce**: one node may mount read-write. Databases, queues with a disk, and most StatefulSets want EBS.

**Amazon EFS** is a managed NFS file system across Availability Zones in a Region. Many clients can mount the same export. Kubernetes **ReadWriteMany** fits CI caches, shared config trees, and read-heavy content farms. Latency is higher than local EBS and costs follow stored plus throughput.

The [EBS CSI guide](https://docs.aws.amazon.com/eks/latest/userguide/ebs-csi.html) names the default **StorageClass** `gp3` on newer clusters, provisioner `ebs.csi.aws.com`, `volumeBindingMode: WaitForFirstConsumer` so the volume is created in the same AZ as the Pod. The [EFS CSI guide](https://docs.aws.amazon.com/eks/latest/userguide/efs-csi.html) expects you to create a file system and security groups first, then install the driver add-on. Dynamic provisioning can create an **access point** per claim.

![The CSI controller Deployment runs sidecars that watch claims, attachments and snapshots; each node runs the driver registrar and node plugin that kubelet calls through a Unix socket.](/diagrams/k8s-from-zero-48-eks-storage/csi-driver-components.svg)

## How CSI maps claims to AWS

**CSI** (Container Storage Interface) is the plug-in contract between Kubernetes and a storage vendor. You already met it in part 13 as the replacement for in-tree cloud drivers. On EKS the add-on installs:

- A **controller** Deployment in `kube-system` with `csi-provisioner`, `csi-attacher`, optional `csi-snapshotter`, and the AWS-specific `ebs-plugin` or `efs-plugin`.
- A **node** DaemonSet on every worker that registers with kubelet and mounts volumes into Pod namespaces.

When a Pod uses a PVC, the sequence is: scheduler picks a node, kubelet calls `NodePublishVolume`, the attacher may create a `VolumeAttachment`, and the mount appears under `/var/lib/kubelet/...`.

For EBS, deleting a claim whose StorageClass has `reclaimPolicy: Delete` destroys the volume unless you changed the policy or use a snapshot first. For EFS, the file system outlives a claim; dynamic access points may remain until you clean them in the AWS console.

## Snapshots and restore

The [Volume Snapshots](https://kubernetes.io/docs/concepts/storage/volume-snapshots/) API adds three kinds: `VolumeSnapshot`, `VolumeSnapshotContent`, and `VolumeSnapshotClass`. On EBS, the snapshotter asks EC2 for an **EBS snapshot**. A new PVC can declare `dataSource` pointing at a snapshot; the provisioner creates a **new** volume with that data.

![A VolumeSnapshot of a bound claim creates snapshot content pointing at EBS; a new claim with dataSource provisions a fresh volume with the captured data.](/diagrams/k8s-from-zero-48-eks-storage/snapshot-flow.svg)

## Before you start: add-ons and IAM

Install or verify the EKS add-ons **aws-ebs-csi-driver** and, when you need shared files, **aws-efs-csi-driver**. Each driver needs an IAM role bound with IRSA (part 47). The EBS guide documents a managed policy such as `AmazonEBSCSIDriverPolicy`; EFS needs permissions on `elasticfilesystem:*` scoped to your file systems.

```bash rail=list-storageclasses
kubectl get storageclass
```

```text
NAME            PROVISIONER             RECLAIMPOLICY   VOLUMEBINDINGMODE      ALLOWVOLUMEEXPANSION   AGE
gp2             kubernetes.io/aws-ebs   Delete          WaitForFirstConsumer   false                  14d
gp3 (default)   ebs.csi.aws.com         Delete          WaitForFirstConsumer   true                   14d
```

```bash rail=check-ebs-addon
kubectl get pods -n kube-system -l app.kubernetes.io/name=aws-ebs-csi-driver
```

```text
NAME                                 READY   STATUS    RESTARTS   AGE
ebs-csi-controller-6f7d8b9c4-xxxxx   6/6     Running   0          3d
ebs-csi-node-abcde                   3/3     Running   0          3d
```

## Try it: gp3 volume with a Deployment

1. Save as `gp3-writer.yaml`:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data
  namespace: k8s-from-zero
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: gp3
  resources:
    requests:
      storage: 4Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: gp3-writer
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: gp3-writer
  template:
    metadata:
      labels:
        app.kubernetes.io/name: gp3-writer
    spec:
      containers:
        - name: app
          image: busybox:1.37
          command:
            - sh
            - -c
            - while true; do date >> /data/log.txt; sleep 30; done
          volumeMounts:
            - name: data
              mountPath: /data
      volumes:
        - name: data
          persistentVolumeClaim:
            claimName: data
```

2. Apply and watch binding. With `WaitForFirstConsumer`, the claim may stay `Pending` until the Deployment creates a Pod; that is normal.


3. Continue: a 4Gi `gp3` claim and a busybox Deployment that appends timestamps to `/data/log.txt`, then apply it and confirm the claim binds and the file grows across Pod restarts. Use `kubectl describe pvc data` if binding stalls.

```bash rail=apply-gp3-writer
kubectl apply -f gp3-writer.yaml
kubectl -n k8s-from-zero get pvc data
kubectl -n k8s-from-zero get pv
```

```bash rail=delete-gp3-pod
kubectl -n k8s-from-zero delete pod -l app.kubernetes.io/name=gp3-writer
kubectl -n k8s-from-zero exec deploy/gp3-writer -- tail -3 /data/log.txt
```

## Try it: shared EFS claim

Create an EFS file system in the cluster VPC, install the EFS CSI add-on, define a `StorageClass` with `provisioner: efs.csi.aws.com` and `fileSystemId`, then two Deployments mounting one ReadWriteMany claim. Both Pods should see the same lines in `/shared/out.txt`.

```bash rail=apply-efs-shared
kubectl apply -f efs-shared.yaml
kubectl -n k8s-from-zero get pvc shared
```

## Try it: snapshot and restore

Apply a `VolumeSnapshotClass` for `ebs.csi.aws.com`, snapshot the `data` claim, and create `data-clone` with `dataSource` referencing the snapshot. Mount the clone in a Pod and verify `log.txt` matches the capture point.

```bash rail=create-snapshot
kubectl apply -f snapshot-db.yaml
kubectl -n k8s-from-zero get volumesnapshot data-snap-1
```

## When it goes wrong

**PVC stays Pending.** For EBS, check events from `external-provisioner`: missing CSI add-on, IRSA, or `WaitForFirstConsumer` waiting for a Pod. For EFS, wrong security groups or mount targets block node mounts.

**Pod Multi-Attach error.** Two Pods cannot mount the same ReadWriteOnce EBS claim. Use EFS or one replica.

**Snapshot not ready.** Install the snapshot CRDs, bind the source PVC, and wait for EC2 to finish creating the snapshot.

## Cheat sheet

| Task | Command |
|---|---|
| List classes | `kubectl get storageclass` |
| Claim events | `kubectl describe pvc -n k8s-from-zero data` |
| EBS driver | `kubectl -n kube-system get pods -l app.kubernetes.io/name=aws-ebs-csi-driver` |
| Snapshots | `kubectl get volumesnapshot -A` |
| Expand gp3 | patch `spec.resources.requests.storage` on the claim |

```bash rail=expand-pvc
kubectl -n k8s-from-zero patch pvc data --type=merge -p '{"spec":{"resources":{"requests":{"storage":"8Gi"}}}}'
kubectl -n k8s-from-zero get pvc data
```


## Access modes and reclaim policy on EKS

The [Persistent Volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) page still defines the four access modes. On EKS you will see **ReadWriteOnce** on gp3 almost everywhere. **ReadWriteMany** needs EFS or a specialized driver. **ReadWriteOncePod** exists for some CSI drivers when exactly one Pod may attach.

**reclaimPolicy** on the StorageClass becomes the PV policy: `Delete` removes the EBS volume when the claim goes away; `Retain` leaves the PV and the disk in `Released` state for salvage. In regulated environments, snapshot and **Retain** beat blind `Delete`.

## Encryption and performance knobs

EBS volumes can carry **KMS** encryption keys through StorageClass parameters (`kmsKeyId` on the EBS CSI driver). EFS offers encryption at rest and in transit; transit encryption mounts need the mount option the EFS CSI documentation names for `tls`.

**gp3** separates IOPS and throughput from size. Your StorageClass parameters can set `type: gp3`, `iops`, and `throughput`. Fix latency-sensitive etcd or database disks with higher IOPS instead of oversized volumes.

## Topology and `WaitForFirstConsumer`

When `volumeBindingMode` is **WaitForFirstConsumer**, the provisioner sees which node the scheduler picked and creates the volume in that **Availability Zone**. StatefulSets with zone spread still fit: each Pod gets a volume in its zone. A claim with no Pod stays `Pending` without an error; beginners often think the driver is broken when they only applied the claim.

```bash rail=describe-pvc-pending
kubectl -n k8s-from-zero describe pvc data | sed -n '/Events/,$p'
```

```text
Events:
  Type    Reason                Age   From                         Message
  ----    ------                ----  ----                         -------
  Normal  WaitForFirstConsumer  12s   persistentvolume-controller  waiting for first consumer
```

## StorageClass parameters you may set

Beyond the default `gp3` class, you might clone a class for databases with higher IOPS or with `encrypted: "true"`. The [storage classes](https://kubernetes.io/docs/concepts/storage/storage-classes/) page lists `allowVolumeExpansion` and mount options. Changing the default class uses the annotation `storageclass.kubernetes.io/is-default-class`.

```bash rail=patch-default-sc
kubectl annotate storageclass gp3 storageclass.kubernetes.io/is-default-class=true --overwrite
kubectl annotate storageclass gp2 storageclass.kubernetes.io/is-default-class- --overwrite
```

## IRSA and the node instance profile

The EBS CSI **controller** calls `CreateVolume` with the controller role; **node** pods need attachment permissions. Part 47's IRSA role binds the service account used by the add-on chart. If volume creation works but attach hangs, the node role or the `VolumeAttachment` object is the place to read first (`kubectl describe volumeattachment`).

```bash rail=volume-attachments
kubectl get volumeattachment
kubectl describe volumeattachment <name>
```

## Lab: prove data survives the Pod

After `delete-gp3-pod`, exec again and count lines. Scale the Deployment to zero and back; the claim remains. Only deleting the **claim** triggers reclaim.

```bash rail=scale-writer-zero
kubectl -n k8s-from-zero scale deploy gp3-writer --replicas=0
kubectl -n k8s-from-zero get pvc data
kubectl -n k8s-from-zero scale deploy gp3-writer --replicas=1
kubectl -n k8s-from-zero exec deploy/gp3-writer -- wc -l /data/log.txt
```

## Lab: clone workload read-only

Mount `data-clone` in a Pod that only runs `cat /data/log.txt`. Compare checksum against the writer before you resized the original claim; expansion does not rewrite old snapshots.

```bash rail=mount-clone
kubectl -n k8s-from-zero run clone-read --image=busybox:1.37 --restart=Never --overrides='{"spec":{"containers":[{"name":"c","image":"busybox:1.37","command":["cat","/data/log.txt"],"volumeMounts":[{"name":"d","mountPath":"/data"}],"volumeClaimTemplates":null}],"volumes":[{"name":"d","persistentVolumeClaim":{"claimName":"data-clone"}}]}}'
kubectl -n k8s-from-zero logs clone-read
```

## Explain rails for the storage lab


## Recap

On EKS, **StorageClass** chooses the provisioner (`ebs.csi.aws.com` or `efs.csi.aws.com`). **ReadWriteOnce** block volumes fit StatefulSets on EBS; **ReadWriteMany** shared trees fit EFS. Install the CSI add-ons with IRSA, snapshot before risky changes, and clone with `dataSource` on a new claim.

```rail
id: "list-storageclasses"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get storageclass"
        text: "Lists cluster StorageClasses, including the default gp3 EBS CSI class on many EKS clusters."
```

```rail
id: "create-snapshot"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply -f snapshot-db.yaml"
        text: "Creates VolumeSnapshotClass, VolumeSnapshot and a clone claim with dataSource set to the snapshot."
```
