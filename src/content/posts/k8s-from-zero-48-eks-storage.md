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
  verified: "EBS/EFS CSI user guides and snapshot API docs opened 16 Dec 2026; no live EKS run here"
  claimed: "Default StorageClass names and CSI add-on steps from the EKS user guide; sample output is shaped, not from a subscription run"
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

In [part 47](https://aitamer.news/posts/k8s-from-zero-47-eks-identity/) you mapped IAM principals with access entries and gave workloads AWS permissions through Pod Identity or IRSA. Identity answers who may call the API; storage answers where the bits live when a Pod restarts, a node drains, or you roll an image. On kind in [part 13](https://aitamer.news/posts/k8s-from-zero-13-volumes-pv-pvc-storageclass/) you already met PersistentVolumeClaims, StorageClasses, dynamic provisioning, and the difference between ephemeral `emptyDir` and a claim that survives the Pod. On EKS the same Kubernetes objects reach into AWS: the **Amazon EBS CSI driver** provisions block volumes (typically **gp3**) for **ReadWriteOnce** workloads, and the **Amazon EFS CSI driver** exposes a regional NFS tree for **ReadWriteMany**.

By the end you should explain why a claim sits `Pending` with `WaitForFirstConsumer`, why two Deployments cannot share one gp3 claim, how `VolumeAttachment` relates to an EC2 attach, and when EFS is worth its latency and cost profile. You need an EKS cluster from part 45, the `k8s-from-zero` namespace, `kubectl` through `aws eks update-kubeconfig`, and IAM permission to create EBS volumes, EFS file systems, and snapshots in the cluster Region. We opened the [EKS storage guides](https://docs.aws.amazon.com/eks/latest/userguide/storage.html) and CSI driver READMEs on **16 Dec 2026**. We did **not** run these commands on a billable cluster in this session, so treat sample tables as shaped examples until you verify them in your account.

## What you will build

A **gp3** claim behind a Deployment that writes a timestamp file, a **StatefulSet** that owns one claim per ordinal, an **EFS** ReadWriteMany claim shared by two Deployments, and a **VolumeSnapshot** of the gp3 volume that seeds a second claim named `data-clone`. Along the way you list StorageClasses, read CSI Pods in `kube-system`, expand a bound claim, and restore from a snapshot.

![On EKS, block claims use the EBS CSI provisioner for a single-AZ volume while shared claims use the EFS CSI provisioner and a regional file system.](/diagrams/k8s-from-zero-48-eks-storage/ebs-vs-efs.svg)

## Block versus shared file storage on AWS

**Amazon EBS** is network-attached block storage in a single Availability Zone. The CSI attacher maps a volume to one EC2 instance at a time for the usual volume types. In Kubernetes the dominant access mode is **ReadWriteOnce**: one node may mount the volume read-write at once. Stateful databases, single-replica queues with disk, and most StatefulSets on EKS sit on EBS unless you add a clustered filesystem on top.

**Amazon EFS** is a managed NFS v4 file system spanning Availability Zones in a Region. Kubernetes **ReadWriteMany** maps cleanly: multiple Pods on multiple nodes can read and write the same directory tree. Shared build caches and content volumes that many replicas consume fit EFS. You pay for stored data and throughput; latency is higher than EBS on the same node.

The [EBS CSI guide](https://docs.aws.amazon.com/eks/latest/userguide/ebs-csi.html) documents the default **StorageClass** name `gp3` on recent clusters: provisioner `ebs.csi.aws.com`, `reclaimPolicy: Delete`, `volumeBindingMode: WaitForFirstConsumer`, and `allowVolumeExpansion: true`. Older clusters may still list a legacy `gp2` class with in-tree provisioner `kubernetes.io/aws-ebs`; migrate new workloads to the CSI class. EKS Auto Mode uses a different provisioner (`ebs.csi.eks.amazonaws.com`); this lesson targets the standard CSI driver on self-managed or managed node fleets. The [EFS CSI guide](https://docs.aws.amazon.com/eks/latest/userguide/efs-csi.html) expects an EFS file system, mount targets in worker subnets, and security groups that allow NFS (port 2049) from nodes before the driver can mount.

![The CSI controller Deployment runs sidecars that watch claims, attachments and snapshots; each node runs the driver registrar and node plugin that kubelet calls through a Unix socket.](/diagrams/k8s-from-zero-48-eks-storage/csi-driver-components.svg)

| Layer | EBS (gp3 CSI) | EFS (CSI) |
|---|---|---|
| AWS product | AZ-scoped block volume | Regional NFS file system |
| Typical access mode | ReadWriteOnce | ReadWriteMany |
| Provisioner name | `ebs.csi.aws.com` | `efs.csi.aws.com` |
| Survives claim delete | Only if `Retain` or you snapshot | File system remains; access points may linger |
| Binding | Often WaitForFirstConsumer (same AZ as Pod) | Independent of single-AZ placement |

## How CSI maps claims to AWS

**CSI** is the plug-in contract between Kubernetes and a storage backend. The EKS add-on (or Helm chart) installs a **controller** Deployment in `kube-system` with sidecars such as `csi-provisioner`, `csi-attacher`, and `csi-snapshotter`, plus the vendor plugin that calls AWS APIs, and a **node** DaemonSet with `node-driver-registrar` and the node plugin kubelet talks to.

When a Pod references a PVC:

1. The scheduler places the Pod on a node (unless the claim uses immediate binding).
2. For EBS with `WaitForFirstConsumer`, the external-provisioner creates a PersistentVolume and EC2 volume in the Pod's Availability Zone after scheduling.
3. The attacher creates a `VolumeAttachment`; the node plugin attaches and mounts into the path kubelet chose.
4. The container sees a directory at `volumeMount.mountPath`.

Deleting a claim whose class uses `reclaimPolicy: Delete` triggers volume deletion for EBS. A mistaken `kubectl delete pvc` on production data is a common outage; pair operational habits with snapshots or `Retain` on regulated classes. EFS file systems outlive claims; you clean up access points and mount targets in AWS when retiring a system.

## Snapshots and restore

The [Volume Snapshots](https://kubernetes.io/docs/concepts/storage/volume-snapshots/) API introduces `VolumeSnapshot`, `VolumeSnapshotContent`, and `VolumeSnapshotClass`. On EBS, the snapshot sidecar calls EC2 **CreateSnapshot**. Restoring into Kubernetes means creating a **new** PVC with `spec.dataSource` pointing at a `VolumeSnapshot` in the same namespace. The provisioner creates a fresh volume with size at least the source.

![A VolumeSnapshot of a bound claim creates snapshot content pointing at EBS; a new claim with dataSource provisions a fresh volume with the captured data.](/diagrams/k8s-from-zero-48-eks-storage/snapshot-flow.svg)

Snapshots are crash-consistent unless the guest quiesced writes. For databases, stop the writer or use application hooks before snapshot when you need quiescence. Install the **CSI snapshot controller** before you expect VolumeSnapshot objects to work; the EBS CSI guide calls this out as a prerequisite for snapshot features.

## Before you start: add-ons and IAM

Install or verify EKS add-ons **aws-ebs-csi-driver** and, when you need shared files, **aws-efs-csi-driver**. Each driver uses a Kubernetes `ServiceAccount` in `kube-system` tied to an IAM role through Pod Identity or IRSA (part 47). Current EBS docs point at managed policy **AmazonEBSCSIDriverPolicyV2** for the controller role; scope EFS roles to `elasticfilesystem` actions on your file systems rather than `*` on the whole account.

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
kubectl -n kube-system get sa ebs-csi-controller-sa -o yaml | grep eks.amazonaws.com/role-arn
```

```text
NAME                                 READY   STATUS    RESTARTS   AGE
ebs-csi-controller-6f7d8b9c4-xxxxx   6/6     Running   0          3d
ebs-csi-node-abcde                   3/3     Running   0          3d
    eks.amazonaws.com/role-arn: arn:aws:iam::111122223333:role/AmazonEKS_EBS_CSI_DriverRole
```

```bash rail=check-snapshot-crd
kubectl api-resources | grep -i snapshot
kubectl get volumesnapshotclass
```

```text
volumesnapshotclasses          snapshot.storage.k8s.io/v1    true    VolumeSnapshotClass
volumesnapshotcontents         snapshot.storage.k8s.io/v1    true    VolumeSnapshotContent
volumesnapshots                snapshot.storage.k8s.io/v1    true    VolumeSnapshot
```

If the controller Pod is not `Running`, or the role annotation is missing, volume creation fails before any AWS call succeeds. Fix the add-on and trust policy before debugging claims.

## Access modes, reclaim, and topology

On EKS, gp3 EBS claims almost always use **ReadWriteOnce**. ReadWriteMany on block storage is not available from the EBS driver; use EFS or a purpose-built shared filesystem. **reclaimPolicy** `Delete` removes the EBS volume when the claim is deleted; `Retain` keeps the disk for manual reclaim. **volumeBindingMode** `WaitForFirstConsumer` delays provisioning until a Pod is scheduled, which is how EBS stays in the same AZ as the workload.

When binding waits for the first consumer, a standalone PVC shows `Pending` and events mention `WaitForFirstConsumer`. That is normal until a Pod references the claim.

```bash rail=describe-pvc-pending
kubectl -n k8s-from-zero describe pvc data | sed -n '/Events/,$p'
```

```text
Events:
  Type    Reason                Age   From                         Message
  ----    ------                ----  ----                         -------
  Normal  WaitForFirstConsumer  12s   persistentvolume-controller  waiting for first consumer
```

**gp3** parameters on a custom StorageClass (`type`, `iops`, `throughput`, `encrypted`, `kmsKeyId`, `fsType`) let you raise performance or enforce encryption without over-provisioning size. Mark the default class with annotation `storageclass.kubernetes.io/is-default-class: "true"` and demote legacy gp2 when every workload uses CSI.

```bash rail=patch-default-sc
kubectl annotate storageclass gp3 storageclass.kubernetes.io/is-default-class=true --overwrite
kubectl annotate storageclass gp2 storageclass.kubernetes.io/is-default-class- --overwrite
```

If provisioning succeeds but the Pod reports `FailedAttachVolume`, inspect `VolumeAttachment` and CSI node logs before re-creating the claim.

```bash rail=volume-attachments
kubectl get volumeattachment
kubectl describe volumeattachment $(kubectl get volumeattachment -o jsonpath='{.items[0].metadata.name}')
```

```bash rail=ebs-csi-logs
kubectl -n kube-system logs -l app.kubernetes.io/name=aws-ebs-csi-driver -c ebs-plugin --tail=15
```

## Encryption, expansion, and node IMDS

EBS volumes support encryption with the account default key or a customer-managed **KMS** key via StorageClass parameter `kmsKeyId`. EFS supports encryption at rest and in transit; in-transit encryption needs the TLS mount options documented for the EFS CSI driver.

Online expansion works when the StorageClass sets `allowVolumeExpansion: true` and the volume type supports grow. You patch the PVC size; the controller expands the EBS volume, then the filesystem grows inside the running Pod for supported `fsType` values. Shrinking is not supported through the same path.

The EBS CSI node DaemonSet prefers **IMDS** to learn how many volumes the instance can attach. Managed node groups and AL2023 or Bottlerocket EKS AMIs often set the IMDS hop limit to `2`. Karpenter's default `EC2NodeClass` may set hop limit `1`, which can leave node Pods unable to reach IMDSv2 without `hostNetwork`. When IMDS is unreachable the driver falls back to conservative attachment limits and can report more attachable volumes than the instance supports. Prefer the add-on setting `node.hostNetwork: true` for the CSI node Pods over raising hop limit for every Pod on the node, as the EBS CSI considerations page describes.

## EFS networking before Kubernetes

Create the EFS file system and one mount target per worker Availability Zone before you apply an EFS StorageClass. Security groups must allow inbound TCP 2049 from the node security groups. Dynamic provisioning with `provisioningMode: efs-ap` creates an access point per claim.

```bash rail=check-efs-addon
kubectl -n kube-system get pods -l app.kubernetes.io/name=aws-efs-csi-driver
```

```text
NAME                                 READY   STATUS    RESTARTS   AGE
efs-csi-controller-5c8d7f9b6-xxxxx   3/3     Running   0          2d
efs-csi-node-abcde                   3/3     Running   0          2d
```

## Try it: gp3 volume with a Deployment

Save as `gp3-writer.yaml`:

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
            - while true; do date -u +%FT%TZ >> /data/log.txt; sleep 30; done
          volumeMounts:
            - name: data
              mountPath: /data
      volumes:
        - name: data
          persistentVolumeClaim:
            claimName: data
```

Apply and watch binding. With `WaitForFirstConsumer`, the claim may stay `Pending` until the Deployment creates a Pod.

```bash rail=apply-gp3-writer
kubectl apply -f gp3-writer.yaml
kubectl -n k8s-from-zero rollout status deploy/gp3-writer --timeout=120s
kubectl -n k8s-from-zero get pvc data
kubectl -n k8s-from-zero get pv
```

```text
persistentvolumeclaim/data created
deployment.apps/gp3-writer created
deployment "gp3-writer" successfully rolled out
NAME   STATUS   VOLUME                                     CAPACITY   ACCESS MODES   STORAGECLASS   AGE
data   Bound    pvc-a1b2c3d4-5678-90ab-cdef-111122223333   4Gi        RWO            gp3            45s
```

Delete the Pod and prove the log file persists on the volume.

```bash rail=delete-gp3-pod
kubectl -n k8s-from-zero delete pod -l app.kubernetes.io/name=gp3-writer --wait=true
kubectl -n k8s-from-zero exec deploy/gp3-writer -- tail -3 /data/log.txt
```

```text
pod "gp3-writer-6d4f8c7b9-xxxxx" deleted
2026-11-30T21:04:11Z
2026-11-30T21:04:41Z
2026-11-30T21:05:11Z
```

The timestamps continue across Pod UIDs because the data lives on EBS, not in the container layer.

## Try it: StatefulSet with volumeClaimTemplates

**StatefulSets** create one claim per Pod through `volumeClaimTemplates`, the usual pattern for replicated stateful apps on EBS.

```yaml
apiVersion: apps/v1
kind: StatefulSet
metadata:
  name: counter
  namespace: k8s-from-zero
spec:
  serviceName: counter
  replicas: 2
  selector:
    matchLabels:
      app.kubernetes.io/name: counter
  template:
    metadata:
      labels:
        app.kubernetes.io/name: counter
    spec:
      containers:
        - name: app
          image: busybox:1.37
          command:
            - sh
            - -c
            - echo "$(hostname) start" >> /data/state.log; sleep 3600
          volumeMounts:
            - name: data
              mountPath: /data
  volumeClaimTemplates:
    - metadata:
        name: data
      spec:
        accessModes: ["ReadWriteOnce"]
        storageClassName: gp3
        resources:
          requests:
            storage: 2Gi
```

```bash rail=apply-statefulset
kubectl apply -f counter-sts.yaml
kubectl -n k8s-from-zero get sts counter
kubectl -n k8s-from-zero get pvc -l app.kubernetes.io/name=counter
```

```text
statefulset.apps/counter created
NAME      READY   AGE
counter   2/2     38s
NAME                STATUS   VOLUME   CAPACITY   ACCESS MODES   STORAGECLASS   AGE
data-counter-0      Bound    pvc-...  2Gi        RWO            gp3            40s
data-counter-1      Bound    pvc-...  2Gi        RWO            gp3            36s
```

Each Pod maps to its own claim (`data-counter-0`, `data-counter-1`). Scaling down does not delete claims; that protects data by default.

## Try it: shared EFS claim

Replace `fileSystemId` with your filesystem, then apply:

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: efs-sc
provisioner: efs.csi.aws.com
parameters:
  provisioningMode: efs-ap
  fileSystemId: fs-0123456789abcdef0
  directoryPerms: "700"
reclaimPolicy: Retain
volumeBindingMode: Immediate
```

```bash rail=apply-efs-sc
kubectl apply -f efs-sc.yaml
```

Two Deployments with preferred anti-affinity can share one ReadWriteMany claim:

```yaml
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: shared
  namespace: k8s-from-zero
spec:
  accessModes:
    - ReadWriteMany
  storageClassName: efs-sc
  resources:
    requests:
      storage: 5Gi
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: efs-a
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: efs-a
  template:
    metadata:
      labels:
        app.kubernetes.io/name: efs-a
    spec:
      containers:
        - name: app
          image: busybox:1.37
          command:
            - sh
            - -c
            - while true; do echo "efs-a $(date -u +%T)" >> /shared/out.txt; sleep 20; done
          volumeMounts:
            - name: shared
              mountPath: /shared
      volumes:
        - name: shared
          persistentVolumeClaim:
            claimName: shared
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: efs-b
  namespace: k8s-from-zero
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: efs-b
  template:
    metadata:
      labels:
        app.kubernetes.io/name: efs-b
    spec:
      affinity:
        podAntiAffinity:
          preferredDuringSchedulingIgnoredDuringExecution:
            - weight: 100
              podAffinityTerm:
                labelSelector:
                  matchLabels:
                    app.kubernetes.io/name: efs-a
                topologyKey: kubernetes.io/hostname
      containers:
        - name: app
          image: busybox:1.37
          command:
            - sh
            - -c
            - while true; do echo "efs-b $(date -u +%T)" >> /shared/out.txt; sleep 25; done
          volumeMounts:
            - name: shared
              mountPath: /shared
      volumes:
        - name: shared
          persistentVolumeClaim:
            claimName: shared
```

```bash rail=apply-efs-shared
kubectl apply -f efs-shared.yaml
kubectl -n k8s-from-zero get pvc shared
kubectl -n k8s-from-zero exec deploy/efs-a -- tail -5 /shared/out.txt
```

```text
persistentvolumeclaim/shared created
deployment.apps/efs-a created
deployment.apps/efs-b created
efs-a 21:12:01
efs-b 21:12:03
efs-a 21:12:21
efs-b 21:12:28
efs-a 21:12:41
```

Both writers append to the same file because the claim is ReadWriteMany.

## Try it: snapshot and restore

```yaml
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshotClass
metadata:
  name: ebs-csi-snapclass
driver: ebs.csi.aws.com
deletionPolicy: Delete
---
apiVersion: snapshot.storage.k8s.io/v1
kind: VolumeSnapshot
metadata:
  name: data-snap-1
  namespace: k8s-from-zero
spec:
  volumeSnapshotClassName: ebs-csi-snapclass
  source:
    persistentVolumeClaimName: data
---
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: data-clone
  namespace: k8s-from-zero
spec:
  storageClassName: gp3
  dataSource:
    name: data-snap-1
    kind: VolumeSnapshot
    apiGroup: snapshot.storage.k8s.io
  accessModes:
    - ReadWriteOnce
  resources:
    requests:
      storage: 4Gi
```

Apply the snapshot and wait until `readyToUse` is true before you rely on `data-clone` binding.

```bash rail=create-snapshot
kubectl apply -f snapshot-db.yaml
kubectl -n k8s-from-zero get volumesnapshot data-snap-1 -o wide
```

```bash rail=snapshot-wait
kubectl -n k8s-from-zero wait --for=jsonpath='{.status.readyToUse}'=true volumesnapshot/data-snap-1 --timeout=300s
kubectl -n k8s-from-zero get pvc data-clone
```

```text
volumesnapshotclass.ebs-csi-snapclass created
volumesnapshot.snapshot.storage.k8s.io/data-snap-1 created
persistentvolumeclaim/data-clone created
NAME           READYTOUSE   SOURCEPVC   SOURCESNAPSHOTCONTENT   AGE
data-snap-1    true         data        snap-content-...        92s
NAME         STATUS   VOLUME   CAPACITY   ACCESS MODES   STORAGECLASS   AGE
data-clone   Bound    pvc-...  4Gi        RWO            gp3            40s
```

## Lab: prove data survives and expand gp3

Scale the writer to zero, then back to one, and confirm `log.txt` still grows. Then expand the claim in place (gp3 allows expansion when `allowVolumeExpansion: true`).

```bash rail=scale-writer-zero
kubectl -n k8s-from-zero scale deploy/gp3-writer --replicas=0
kubectl -n k8s-from-zero scale deploy/gp3-writer --replicas=1
kubectl -n k8s-from-zero exec deploy/gp3-writer -- wc -l /data/log.txt
```

```bash rail=expand-pvc
kubectl -n k8s-from-zero patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"8Gi"}}}}' --type=merge
kubectl -n k8s-from-zero get pvc data
kubectl -n k8s-from-zero exec deploy/gp3-writer -- df -h /data
```

```text
NAME   STATUS   VOLUME   CAPACITY   ACCESS MODES   STORAGECLASS   AGE
data   Bound    pvc-...  8Gi        RWO            gp3            12m
```

## When it goes wrong

| Symptom | Likely cause | What to check |
|---|---|---|
| PVC Pending forever | No consumer, wrong class, or IAM | Events for WaitForFirstConsumer; StorageClass name; CSI controller role |
| Multi-Attach error | Second Pod wants the same RWO volume | Deploy replicas greater than 1 on one claim; use StatefulSet or EFS |
| FailedAttachVolume | AZ mismatch, node plugin, or IMDS | VolumeAttachment; node DaemonSet; EBS CSI IMDS notes for Karpenter hop limit |
| Snapshot never Ready | Snapshot controller missing | `kubectl api-resources \| grep snapshot`; VolumeSnapshotClass driver |
| EFS mount timeout | No mount target or SG blocks 2049 | Mount targets per AZ; security group rules from nodes |

**Migrate off in-tree gp2:** create new claims on `gp3`, copy data (snapshot or application copy), then retire the old class. **Regulated retain:** use a StorageClass with `reclaimPolicy: Retain` plus mandatory snapshots before claim deletion. **Shared CI cache:** prefer EFS ReadWriteMany over attempting Multi-Attach on EBS.

## Mapping table: Kubernetes object to AWS artifact

| Kubernetes | AWS |
|---|---|
| StorageClass `gp3` | EBS volume type and CSI parameters |
| PersistentVolumeClaim Bound | EBS volume id in PV `volumeHandle` |
| VolumeAttachment | EC2 AttachVolume to the node |
| VolumeSnapshot ready | EBS snapshot id |
| EFS StorageClass + PVC | Access point on an existing file system |

## Static PersistentVolumes when dynamic provisioning is off

Some regulated accounts forbid dynamic CreateVolume. You can still bind by creating an EBS volume in the console or CLI, then a PersistentVolume whose `csi.volumeHandle` is the volume id and a claim that selects it by `volumeName` or matching labels. Prefer dynamic provisioning with `Retain` and snapshots unless policy forces static volumes; static trees drift from Git faster.

## Cheat sheet

| Task | Command |
|---|---|
| List classes | `kubectl get storageclass` |
| Claim events | `kubectl describe pvc -n k8s-from-zero data` |
| EBS driver | `kubectl -n kube-system get pods -l app.kubernetes.io/name=aws-ebs-csi-driver` |
| EFS driver | `kubectl -n kube-system get pods -l app.kubernetes.io/name=aws-efs-csi-driver` |
| Snapshots | `kubectl get volumesnapshot -A` |
| Expand gp3 | `kubectl patch pvc data -p '{"spec":{"resources":{"requests":{"storage":"8Gi"}}}}' --type=merge` |
| Attach debug | `kubectl get volumeattachment` |

## Recap

On EKS, **StorageClass** chooses the provisioner (`ebs.csi.aws.com` or `efs.csi.aws.com`). **ReadWriteOnce** block volumes fit StatefulSets and single-replica Deployments on EBS; **ReadWriteMany** shared trees fit EFS. Install CSI add-ons with Pod Identity or IRSA, expect `WaitForFirstConsumer` until a Pod schedules, snapshot before risky changes, and clone with `dataSource` on a new claim. Expand claims when the class allows it; treat claim deletion on `Delete` classes as volume deletion in AWS.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Kubernetes documentation](https://kubernetes.io/docs/), and the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/). We shortened and edited some passages. Amazon Web Services, AWS, and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or Amazon Web Services.*

```rail
id: "list-storageclasses"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "storageclass"
        text: "The resource type: StorageClass objects that define provisioners and default volume policies."
```

```rail
id: "check-ebs-addon"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display one or many resources."
      - token: "pods"
        text: "The Pod resource type."
      - token: "-n"
        text: "Short form of --namespace."
      - token: "kube-system"
        text: "The namespace where EKS installs system add-ons including CSI controllers."
      - token: "-l"
        text: "Short form of --selector, a label query."
      - token: "app.kubernetes.io/name=aws-ebs-csi-driver"
        text: "Label selector for the Amazon EBS CSI driver Pods."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Short form of --namespace."
      - token: "kube-system"
        text: "The namespace of the EBS CSI controller ServiceAccount."
      - token: "get"
        text: "Display one or more resources."
      - token: "sa"
        text: "Short name for ServiceAccount."
      - token: "ebs-csi-controller-sa"
        text: "The ServiceAccount the EBS CSI add-on uses for the controller Deployment."
      - token: "-o"
        text: "Short form of --output."
      - token: "yaml"
        text: "Print the object as YAML."
      - token: "|"
        text: "Shell pipe to send kubectl output into grep."
      - token: "grep"
        text: "Print lines matching a pattern."
      - token: "eks.amazonaws.com/role-arn"
        text: "The annotation IRSA adds when a ServiceAccount is linked to an IAM role."
```

```rail
id: "check-snapshot-crd"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "api-resources"
        text: "Print the supported API resources on the server."
      - token: "|"
        text: "Shell pipe."
      - token: "grep"
        text: "Filter lines."
      - token: "-i"
        text: "Case-insensitive grep."
      - token: "snapshot"
        text: "Keep only resource types whose names mention snapshot."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "volumesnapshotclass"
        text: "Cluster-scoped class that defines the driver for VolumeSnapshot objects."
```

```rail
id: "describe-pvc-pending"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Short form of --namespace."
      - token: "k8s-from-zero"
        text: "The lab namespace from earlier parts."
      - token: "describe"
        text: "Show detailed state and events for a resource."
      - token: "pvc"
        text: "PersistentVolumeClaim."
      - token: "data"
        text: "The gp3 writer claim from gp3-writer.yaml."
      - token: "|"
        text: "Shell pipe."
      - token: "sed"
        text: "Stream editor."
      - token: "-n"
        text: "With sed, only print lines matching the script."
      - token: "'/Events/,$p'"
        text: "Print from the Events section through end of file."
```

```rail
id: "patch-default-sc"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "annotate"
        text: "Update the annotations on one or more resources."
      - token: "storageclass"
        text: "The resource type."
      - token: "gp3"
        text: "The EBS CSI StorageClass to mark as default."
      - token: "storageclass.kubernetes.io/is-default-class=true"
        text: "Annotation that marks this class as the cluster default for claims with no storageClassName."
      - token: "--overwrite"
        text: "Replace the annotation if it already exists."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "annotate"
        text: "Update annotations."
      - token: "storageclass"
        text: "The resource type."
      - token: "gp2"
        text: "Legacy gp2 class to demote."
      - token: "storageclass.kubernetes.io/is-default-class-"
        text: "Remove the default-class annotation by suffixing the key with minus."
      - token: "--overwrite"
        text: "Apply even if the key is absent."
```

```rail
id: "volume-attachments"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "volumeattachment"
        text: "Cluster object recording attach/detach of a volume to a node."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "describe"
        text: "Show events and status for one resource."
      - token: "volumeattachment"
        text: "The attach object to inspect when a Pod is stuck ContainerCreating."
      - token: "$(kubectl get volumeattachment -o jsonpath='{.items[0].metadata.name}')"
        text: "Shell substitution: name of the first VolumeAttachment in the list. Use a specific name when many exist."
```

```rail
id: "ebs-csi-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace flag."
      - token: "kube-system"
        text: "Where CSI node and controller Pods run."
      - token: "logs"
        text: "Print container logs."
      - token: "-l"
        text: "Label selector for Pods."
      - token: "app.kubernetes.io/name=aws-ebs-csi-driver"
        text: "EBS CSI driver Pods."
      - token: "-c"
        text: "Container name when a Pod has more than one container."
      - token: "ebs-plugin"
        text: "The node or controller plugin container that emits attach and mount messages."
      - token: "--tail=15"
        text: "Only the last fifteen log lines."
```

```rail
id: "check-efs-addon"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "pods"
        text: "Pod resource type."
      - token: "-n"
        text: "Namespace."
      - token: "kube-system"
        text: "System namespace."
      - token: "-l"
        text: "Label selector."
      - token: "app.kubernetes.io/name=aws-efs-csi-driver"
        text: "Pods belonging to the Amazon EFS CSI add-on."
```

```rail
id: "apply-gp3-writer"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Apply configuration from a file."
      - token: "-f"
        text: "Filename."
      - token: "gp3-writer.yaml"
        text: "PVC and Deployment that write timestamps to /data/log.txt."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "rollout"
        text: "Manage workload rollouts."
      - token: "status"
        text: "Watch until the Deployment finishes scheduling Pods."
      - token: "deploy/gp3-writer"
        text: "The writer Deployment."
      - token: "--timeout=120s"
        text: "Fail if rollout does not finish within two minutes."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "pvc"
        text: "PersistentVolumeClaim."
      - token: "data"
        text: "The claim from gp3-writer.yaml."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "pv"
        text: "PersistentVolume objects bound to claims."
```

```rail
id: "delete-gp3-pod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "delete"
        text: "Delete resources."
      - token: "pod"
        text: "Pod resource type."
      - token: "-l"
        text: "Label selector."
      - token: "app.kubernetes.io/name=gp3-writer"
        text: "Deletes the writer Pod so the ReplicaSet recreates it on the same claim."
      - token: "--wait=true"
        text: "Wait until the delete completes before returning."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "exec"
        text: "Run a command in a container."
      - token: "deploy/gp3-writer"
        text: "Pick any Pod from the Deployment via the deploy shortcut."
      - token: "--"
        text: "Separates kubectl flags from the command run inside the container."
      - token: "tail"
        text: "Print the last lines of a file."
      - token: "-3"
        text: "Last three lines of /data/log.txt."
      - token: "/data/log.txt"
        text: "The file on the EBS volume."
```

```rail
id: "apply-statefulset"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Apply configuration."
      - token: "-f"
        text: "Filename."
      - token: "counter-sts.yaml"
        text: "StatefulSet with volumeClaimTemplates for per-Pod gp3 claims."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "sts"
        text: "Short name for StatefulSet."
      - token: "counter"
        text: "The StatefulSet from counter-sts.yaml."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "pvc"
        text: "List claims created from volumeClaimTemplates."
      - token: "-l"
        text: "Label selector."
      - token: "app.kubernetes.io/name=counter"
        text: "Claims owned by the counter StatefulSet Pods."
```

```rail
id: "apply-efs-sc"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Apply configuration from a file."
      - token: "-f"
        text: "Filename."
      - token: "efs-sc.yaml"
        text: "StorageClass manifest with fileSystemId set to your EFS id."
```

```rail
id: "apply-efs-shared"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Apply configuration."
      - token: "-f"
        text: "Filename."
      - token: "efs-shared.yaml"
        text: "ReadWriteMany claim and two Deployments sharing /shared/out.txt."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "pvc"
        text: "PersistentVolumeClaim."
      - token: "shared"
        text: "The EFS-backed shared claim."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "exec"
        text: "Run a command in a container."
      - token: "deploy/efs-a"
        text: "One of the two writer Deployments."
      - token: "--"
        text: "Separates kubectl flags from the inner command."
      - token: "tail"
        text: "Print the last lines of a file."
      - token: "-5"
        text: "Last five lines."
      - token: "/shared/out.txt"
        text: "Shared log on the EFS volume."
```

```rail
id: "create-snapshot"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Apply configuration."
      - token: "-f"
        text: "Filename."
      - token: "snapshot-db.yaml"
        text: "VolumeSnapshotClass, VolumeSnapshot for claim data, and clone claim data-clone."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "volumesnapshot"
        text: "Point-in-time copy of a PVC."
      - token: "data-snap-1"
        text: "The snapshot object from snapshot-db.yaml."
      - token: "-o"
        text: "Output format."
      - token: "wide"
        text: "Extra columns including readyToUse and source PVC."
```

```rail
id: "snapshot-wait"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "wait"
        text: "Block until a condition on a resource is met."
      - token: "--for=jsonpath='{.status.readyToUse}'=true"
        text: "Wait until the snapshot status reports readyToUse true."
      - token: "volumesnapshot/data-snap-1"
        text: "The snapshot resource to watch."
      - token: "--timeout=300s"
        text: "Give up after five minutes if AWS has not finished the snapshot."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "pvc"
        text: "Check that data-clone bound after the snapshot became ready."
      - token: "data-clone"
        text: "Clone claim provisioned from the snapshot."
```

```rail
id: "scale-writer-zero"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "scale"
        text: "Change desired replica count."
      - token: "deploy/gp3-writer"
        text: "The writer Deployment."
      - token: "--replicas=0"
        text: "Remove running Pods while keeping the Deployment and PVC."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "pvc"
        text: "Claim should remain Bound with no consumer Pods."
      - token: "data"
        text: "The gp3 claim."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "scale"
        text: "Change replica count."
      - token: "deploy/gp3-writer"
        text: "Writer Deployment."
      - token: "--replicas=1"
        text: "Start one Pod again on the same claim."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "exec"
        text: "Run a command in a container."
      - token: "deploy/gp3-writer"
        text: "Writer Pod."
      - token: "--"
        text: "Separator before inner command."
      - token: "wc"
        text: "Count lines in a file."
      - token: "-l"
        text: "Line count only."
      - token: "/data/log.txt"
        text: "Log on persistent disk."
```

```rail
id: "expand-pvc"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "patch"
        text: "Update fields on a resource."
      - token: "pvc"
        text: "PersistentVolumeClaim."
      - token: "data"
        text: "Claim to expand."
      - token: "--type=merge"
        text: "Merge patch strategy."
      - token: "-p"
        text: "Patch body."
      - token: "'{\"spec\":{\"resources\":{\"requests\":{\"storage\":\"8Gi\"}}}}'"
        text: "Raise requested storage to 8Gi when the StorageClass allows expansion."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "get"
        text: "Display resources."
      - token: "pvc"
        text: "Verify CAPACITY column shows 8Gi after resize completes."
      - token: "data"
        text: "The expanded claim."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "exec"
        text: "Run a command inside the Pod."
      - token: "deploy/gp3-writer"
        text: "Writer Pod."
      - token: "--"
        text: "Separator."
      - token: "df"
        text: "Report filesystem disk space usage."
      - token: "-h"
        text: "Human-readable sizes."
      - token: "/data"
        text: "Mount point of the expanded volume."
```
