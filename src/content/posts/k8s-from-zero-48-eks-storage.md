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

In [part 47](https://aitamer.news/posts/k8s-from-zero-47-eks-identity/) you mapped IAM principals with access entries and gave workloads AWS permissions through Pod Identity or IRSA. Identity answers who may call the API; storage answers where the bits live when a Pod restarts, a node drains, or you roll an image. On kind in [part 13](https://aitamer.news/posts/k8s-from-zero-13-volumes-pv-pvc-storageclass/) you already met PersistentVolumeClaims, StorageClasses, dynamic provisioning, and the difference between ephemeral `emptyDir` and a claim that survives the Pod. On EKS the same Kubernetes objects reach into AWS: the **Amazon EBS CSI driver** provisions block volumes (typically **gp3**) for **ReadWriteOnce** workloads, and the **Amazon EFS CSI driver** exposes a regional NFS tree for **ReadWriteMany**. This part walks that path end to end. You will install and read the CSI add-ons, bind IAM with IRSA the way part 47 taught, stand up block and shared claims in `k8s-from-zero`, expand a live volume, and capture **VolumeSnapshot** objects you can restore into a new claim with `dataSource`.

By the end you should be able to explain why a claim sits `Pending` with `WaitForFirstConsumer`, why two Deployments cannot share one gp3 claim, how `VolumeAttachment` relates to an EC2 attach, and when EFS is worth its latency and cost profile. You need an EKS cluster from part 45, the `k8s-from-zero` namespace, `kubectl` configured through `aws eks update-kubeconfig`, and IAM permission to create EBS volumes, EFS file systems, and snapshots in the cluster Region. We drafted every manifest against the [EKS user guide](https://docs.aws.amazon.com/eks/latest/userguide/storage.html) for Kubernetes 1.32 and the CSI driver READMEs on 30 Nov 2026. We did not run these commands on a billable cluster in this session, so treat sample output as shaped examples until you verify them in your account.

## What you will build

A **gp3** claim behind a Deployment that writes a timestamp file, a **StatefulSet** that owns one claim per ordinal, an **EFS** ReadWriteMany claim shared by two Deployments scheduled on different nodes, and a **VolumeSnapshot** of the gp3 volume that seeds a second claim named `data-clone`. Along the way you list the StorageClasses EKS ships, read CSI controller and node Pods in `kube-system`, watch the external-provisioner create a PersistentVolume in the same AZ as your Pod, expand a bound claim, and restore from a snapshot into a clone Pod you mount read-only.

![On EKS, block claims use the EBS CSI provisioner for a single-AZ volume while shared claims use the EFS CSI provisioner and a regional file system.](/diagrams/k8s-from-zero-48-eks-storage/ebs-vs-efs.svg)


## Block versus shared file storage on AWS

**Amazon EBS** is network-attached block storage in a single Availability Zone. The control plane creates a volume, the CSI attacher maps it to one EC2 instance at a time for the usual volume types, and the guest OS formats and mounts a filesystem. In Kubernetes the dominant access mode is **ReadWriteOnce**: one node may mount the volume read-write at once. Stateful databases, single-replica queues with disk, and most StatefulSets on EKS sit on EBS unless you add a clustered filesystem on top.

**Amazon EFS** is a managed NFS v4 file system spanning Availability Zones in a Region. Many clients mount the same export concurrently. Kubernetes **ReadWriteMany** maps cleanly: multiple Pods on multiple nodes can read and write the same directory tree. Shared build caches, scraped asset trees, and content volumes that many replicas consume fit EFS. You pay for stored data and provisioned throughput; latency is higher than local EBS on the same node.

The [EBS CSI guide](https://docs.aws.amazon.com/eks/latest/userguide/ebs-csi.html) documents the default **StorageClass** name `gp3` on recent clusters: provisioner `ebs.csi.aws.com`, `reclaimPolicy: Delete`, `volumeBindingMode: WaitForFirstConsumer`, and `allowVolumeExpansion: true`. Older clusters may still list a legacy `gp2` class with in-tree provisioner `kubernetes.io/aws-ebs`; migrate new workloads to the CSI class. The [EFS CSI guide](https://docs.aws.amazon.com/eks/latest/userguide/efs-csi.html) expects an EFS file system, mount targets in worker subnets, and security groups that allow NFS (port 2049) from nodes before the driver can mount. Dynamic provisioning can create an **access point** per claim when `provisioningMode: efs-ap` is set on the class.

![The CSI controller Deployment runs sidecars that watch claims, attachments and snapshots; each node runs the driver registrar and node plugin that kubelet calls through a Unix socket.](/diagrams/k8s-from-zero-48-eks-storage/csi-driver-components.svg)

| Layer | EBS (gp3 CSI) | EFS (CSI) |
|---|---|---|
| AWS product | AZ-scoped block volume | Regional NFS file system |
| Typical access mode | ReadWriteOnce | ReadWriteMany |
| Provisioner name | `ebs.csi.aws.com` | `efs.csi.aws.com` |
| Survives claim delete | Only if `Retain` or you snapshot | File system remains; access points may linger |
| Binding | Often WaitForFirstConsumer (same AZ as Pod) | Independent of single-AZ placement |

## How CSI maps claims to AWS

**CSI** (Container Storage Interface) is the plug-in contract between Kubernetes and a storage backend. Part 13 showed dynamic provisioning with a local host-path provisioner on kind; EKS uses the same API with AWS-backed drivers. The EKS add-on (or Helm chart) installs:

- A **controller** Deployment in `kube-system` running sidecars such as `csi-provisioner`, `csi-attacher`, and `csi-snapshotter`, plus the vendor `ebs-plugin` or `efs-plugin` container that calls AWS APIs.
- A **node** DaemonSet on each worker with `node-driver-registrar` and the node plugin that implements `NodeStageVolume` / `NodePublishVolume` for kubelet.

When a Pod references a PVC, the chain looks like this:

1. Scheduler places the Pod on a node (unless the claim uses immediate binding).
2. For EBS with `WaitForFirstConsumer`, the external-provisioner creates a `PersistentVolume` and EC2 volume in the Pod's Availability Zone after scheduling.
3. The attacher creates a `VolumeAttachment` object; the node plugin attaches and mounts into the Pod namespace path kubelet chose.
4. The container sees a directory at `volumeMount.mountPath`.

The [Amazon EBS CSI driver repository](https://github.com/kubernetes-sigs/aws-ebs-csi-driver) documents StorageClass parameters (`type`, `iops`, `throughput`, `encrypted`, `kmsKeyId`, `fsType`). The [EFS driver repository](https://github.com/kubernetes-sigs/aws-efs-csi-driver) documents `fileSystemId`, access point modes, and TLS mount options.

Deleting a claim whose class uses `reclaimPolicy: Delete` triggers volume deletion for EBS. A mistaken `kubectl delete pvc` on production data is a common outage; pair operational habits with snapshots or `Retain` on regulated classes. EFS file systems outlive claims; you clean up access points and mount targets in AWS when retiring a system.

## Snapshots and restore

The [Volume Snapshots](https://kubernetes.io/docs/concepts/storage/volume-snapshots/) API introduces `VolumeSnapshot`, `VolumeSnapshotContent`, and `VolumeSnapshotClass`. On EBS, the snapshot sidecar calls EC2 **CreateSnapshot**. Restoring into Kubernetes means creating a **new** PVC with `spec.dataSource` pointing at a `VolumeSnapshot` in the same namespace (or a pre-provisioned content object). The provisioner creates a fresh volume with size at least the source; you can request more capacity than the snapshot if the class allows expansion.

![A VolumeSnapshot of a bound claim creates snapshot content pointing at EBS; a new claim with dataSource provisions a fresh volume with the captured data.](/diagrams/k8s-from-zero-48-eks-storage/snapshot-flow.svg)

Snapshots are crash-consistent unless the guest quiesced writes. For databases, use application hooks or stop the writer before snapshot when you need quiescence. Snapshots are incremental in AWS billing; many small snapshots still need lifecycle policies so costs stay predictable.

## Before you start: add-ons and IAM

Install or verify EKS add-ons **aws-ebs-csi-driver** and, when you need shared files, **aws-efs-csi-driver**. Each driver uses a Kubernetes `ServiceAccount` in `kube-system` tied to an IAM role through IRSA (part 47). The EBS guide references managed policy **AmazonEBSCSIDriverPolicy** for the controller role; scope EFS roles to `elasticfilesystem` actions on your file systems rather than `*` on the whole account.

Confirm the snapshot API is available: `VolumeSnapshot` is a CRD on modern EKS; if `kubectl get volumesnapshot` returns "resource not found", install the snapshot controller and CRDs from the Kubernetes snapshot project or use the EKS add-on path documented for your version.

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

If the controller Pod is not `Running`, or the role annotation is missing, volume creation fails before any AWS call succeeds. Fix the add-on and trust policy before debugging claims.

```bash rail=check-snapshot-crd
kubectl api-resources | grep -i snapshot
kubectl get volumesnapshotclass
```

```text
volumesnapshotclasses          snapshot.storage.k8s.io/v1    true    VolumeSnapshotClass
volumesnapshotcontents         snapshot.storage.k8s.io/v1    true    VolumeSnapshotContent
volumesnapshots                snapshot.storage.k8s.io/v1    true    VolumeSnapshot
```

## Access modes and reclaim policy on EKS

The [Persistent Volumes](https://kubernetes.io/docs/concepts/storage/persistent-volumes/) documentation defines **ReadWriteOnce**, **ReadOnlyMany**, **ReadWriteMany**, and **ReadWriteOncePod** (where the CSI driver supports exact single-Pod attachment). On EKS, gp3 EBS claims almost always use ReadWriteOnce. ReadWriteMany on block storage is not available from the EBS driver; use EFS or a purpose-built shared filesystem.

**reclaimPolicy** on the StorageClass becomes the PersistentVolume policy when dynamically provisioned. `Delete` removes the EBS volume when the claim is deleted. `Retain` keeps the PV object and leaves the disk in AWS for manual reclaim. Production database classes often use `Retain` plus mandatory snapshots before claim deletion.

**volumeBindingMode** `Immediate` provisions as soon as the claim exists (zone selection may not match the eventual Pod). `WaitForFirstConsumer` delays provisioning until a Pod is scheduled, which is how EBS stays in the same AZ as the workload without you picking zones by hand.

## Encryption and performance knobs

EBS volumes support encryption with a default account key or a customer-managed **KMS** key via StorageClass parameter `kmsKeyId` (see the EBS CSI driver parameter table). EFS supports encryption at rest and in transit; in-transit encryption requires the mount options documented for the EFS CSI driver (`tls`).

**gp3** decouples baseline IOPS and throughput from allocated size. Parameters `iops` and `throughput` on a custom StorageClass let you raise performance without over-provisioning gibibytes. **io2** remains an option for sustained high IOPS at higher cost; most application StatefulSets on EKS start with gp3 unless metrics show throttle.

## Topology and `WaitForFirstConsumer`

When binding waits for the first consumer, a standalone PVC shows `Pending` and events mention `WaitForFirstConsumer`. That is normal until a Pod references the claim. Teachers applying only a manifest with a PVC and no workload often open a false "driver broken" ticket.

StatefulSets with `podManagementPolicy: Parallel` and zone spread still receive one volume per Pod in the zone where that Pod lands. The scheduler's topology spread constraints and the storage provisioner cooperate through the same Pod placement decision.

```bash rail=describe-pvc-pending
kubectl -n k8s-from-zero describe pvc data | sed -n '/Events/,$p'
```

```text
Events:
  Type    Reason                Age   From                         Message
  ----    ------                ----  ----                         -------
  Normal  WaitForFirstConsumer  12s   persistentvolume-controller  waiting for first consumer
```

After you apply a workload, expect `Provisioning` from `external-provisioner` and then `Bound` on the claim.

## StorageClass parameters you may set

Clone the default `gp3` class when you need different economics or compliance. Example parameters: `type: gp3`, `iops: "3000"`, `throughput: "125"`, `encrypted: "true"`, `fsType: xfs`. The [StorageClass](https://kubernetes.io/docs/concepts/storage/storage-classes/) doc lists `allowVolumeExpansion`, `mountOptions`, and `allowedTopologies`.

Mark the default class with annotation `storageclass.kubernetes.io/is-default-class: "true"`. Only one default should win; demote legacy gp2 when every workload uses CSI.

```bash rail=patch-default-sc
kubectl annotate storageclass gp3 storageclass.kubernetes.io/is-default-class=true --overwrite
kubectl annotate storageclass gp2 storageclass.kubernetes.io/is-default-class- --overwrite
```

Save a custom class as `gp3-encrypted.yaml` if you want a concrete artifact in git beside the lesson manifests.

```yaml
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: gp3-encrypted
provisioner: ebs.csi.aws.com
parameters:
  type: gp3
  encrypted: "true"
volumeBindingMode: WaitForFirstConsumer
allowVolumeExpansion: true
reclaimPolicy: Delete
```

## IRSA and the node instance profile

The EBS CSI **controller** ServiceAccount needs EC2 APIs to create, tag, snapshot, and delete volumes. **Node** pods need attach and detach on the instances they run on. IRSA supplies short-lived credentials to the controller; node operations also depend on the worker instance profile or supplemental policies documented for your add-on version.

If `kubectl describe pvc` shows provisioning succeeded but the Pod events report `FailedAttachVolume`, inspect `VolumeAttachment` and the node plugin logs before re-creating the claim.

```bash rail=volume-attachments
kubectl get volumeattachment
kubectl describe volumeattachment $(kubectl get volumeattachment -o jsonpath='{.items[0].metadata.name}')
```

```bash rail=ebs-csi-logs
kubectl -n kube-system logs -l app.kubernetes.io/name=aws-ebs-csi-driver -c ebs-plugin --tail=15
```

```text
AttachVolume.Attach succeeded for volume "vol-0abc123def456789"
```

## EFS networking before Kubernetes

EFS is useless without **mount targets** in subnets your workers can reach. In the same VPC as the cluster, create a file system, add mount targets per AZ where nodes run, and place security groups so workers can reach NFS. The EFS guide lists recommended rules: allow inbound 2049 from the node security group.

```bash rail=create-efs-filesystem
VPC_ID=$(aws eks describe-cluster --name k8s-ep45 --query 'cluster.resourcesVpcConfig.vpcId' --output text)
aws efs create-file-system --tags Key=Name,Value=k8s-from-zero-shared --encrypted --query FileSystemId --output text
# Create mount targets per worker subnet AZ; replace fs- and subnet ids from your account.
aws efs create-mount-target --file-system-id fs-0123456789abcdef0 --subnet-id subnet-0aaa --security-groups sg-0bbb
```

Replace cluster name, file system id, subnet, and security group with your values. Record `fs-xxxxxxxx` for the StorageClass parameter `fileSystemId`.

```bash rail=check-efs-addon
kubectl get pods -n kube-system -l app.kubernetes.io/name=aws-efs-csi-driver
```

```text
NAME                                  READY   STATUS    RESTARTS   AGE
efs-csi-controller-7c9d8f6b5-xxxxx    3/3     Running   0          2d
efs-csi-node-zzzzz                    3/3     Running   0          2d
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
            - while true; do date -u +%FT%TZ >> /data/log.txt; sleep 30; done
          volumeMounts:
            - name: data
              mountPath: /data
      volumes:
        - name: data
          persistentVolumeClaim:
            claimName: data
```

2. Apply and watch binding. With `WaitForFirstConsumer`, the claim may stay `Pending` until the Deployment creates a Pod.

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

3. Delete the Pod and prove the log file persists on the volume.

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

Deployments mount an existing claim by name. **StatefulSets** create one claim per Pod through `volumeClaimTemplates`, the usual pattern for replicated stateful apps on EBS (one volume per ordinal, ReadWriteOnce each).

Save as `counter-sts.yaml`:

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

Each Pod name maps to its own claim (`data-counter-0`, `data-counter-1`). Scaling down does not delete claims; that protects data by default.

## Try it: shared EFS claim

4. Save the StorageClass after you replace `fileSystemId`:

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
  gidRangeStart: "1000"
  gidRangeEnd: "2000"
reclaimPolicy: Retain
volumeBindingMode: Immediate
```

```bash rail=apply-efs-sc
kubectl apply -f efs-sc.yaml
```

5. Save as `efs-shared.yaml`:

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

6. Save as `snapshot-db.yaml`:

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

Apply the snapshot first and wait until `readyToUse` is true before you rely on `data-clone` binding (the clone PVC is in the same file for convenience; on a first run you may split snapshot and clone into two applies).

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

## Lab: prove data survives the Pod

Scale the writer to zero and back; the claim remains. Only deleting the **claim** triggers reclaim on a `Delete` policy class.

```bash rail=scale-writer-zero
kubectl -n k8s-from-zero scale deploy gp3-writer --replicas=0
kubectl -n k8s-from-zero get pvc data
kubectl -n k8s-from-zero scale deploy gp3-writer --replicas=1
kubectl -n k8s-from-zero exec deploy/gp3-writer -- wc -l /data/log.txt
```

```text
persistentvolumeclaim/data unchanged
42 /data/log.txt
```

## Lab: expand gp3 in place

When `allowVolumeExpansion` is true, patch the claim size and wait for the resize to complete; then resize the filesystem inside the guest if required (the EBS CSI driver handles many Linux fs types on modern versions).

```bash rail=expand-pvc
kubectl -n k8s-from-zero patch pvc data --type=merge -p '{"spec":{"resources":{"requests":{"storage":"8Gi"}}}}'
kubectl -n k8s-from-zero get pvc data
kubectl -n k8s-from-zero exec deploy/gp3-writer -- df -h /data
```

```text
persistentvolumeclaim/data patched
NAME   STATUS   CAPACITY   ACCESS MODES   STORAGECLASS   AGE
data   Bound    8Gi        RWO            gp3            26m
Filesystem                Size      Used Available Use% Mounted on
/dev/nvme1n1               7.8G     12.0M      7.7G   0% /data
```

## Lab: clone workload read-only

Mount `data-clone` in a short-lived Pod and read `log.txt`. Lines should match the snapshot moment, not necessarily the live writer after more appends.

```bash rail=mount-clone
kubectl -n k8s-from-zero run clone-read --image=busybox:1.37 --restart=Never -n k8s-from-zero --overrides='{"spec":{"containers":[{"name":"c","image":"busybox:1.37","command":["sh","-c","wc -l /data/log.txt && tail -2 /data/log.txt"],"volumeMounts":[{"name":"d","mountPath":"/data"}]}],"volumes":[{"name":"d","persistentVolumeClaim":{"claimName":"data-clone"}}]}}'
kubectl -n k8s-from-zero logs clone-read
```

```text
38 /data/log.txt
2026-11-30T21:03:11Z
2026-11-30T21:03:41Z
```

## When it goes wrong

- **PVC stays Pending (EBS).** Read `kubectl describe pvc` events: missing add-on, IAM denial, unsupported zone, or `WaitForFirstConsumer` waiting for a Pod. Create or fix the workload before opening a cloud support case.
- **PVC stays Pending (EFS).** Mount targets missing in an AZ, security group blocking 2049, or wrong `fileSystemId`. Node plugin logs in `efs-csi-node` often mention `mount.nfs4` failure.
- **Pod Multi-Attach error.** Two Pods cannot mount the same ReadWriteOnce EBS claim. Use EFS, reduce replicas to one, or give each Pod its own claim (StatefulSet).
- **Snapshot not ready.** Source PVC must be Bound; snapshot controller and CRDs must exist; wait for EC2 snapshot completion. `readyToUse: false` with `Error` in status needs IAM or quota review.
- **Orphan EBS costs.** `reclaimPolicy: Delete` still fails closed if the finalizer or AWS API errors; audit unattached volumes in EC2 and PVs in `Released` state.
- **Fargate and EBS.** EKS Fargate has constraints on which volume types attach; block EBS workflows in this lesson target EC2 node groups from part 45.

## Scenario: migrate off in-tree gp2

List classes and check whether legacy `kubernetes.io/aws-ebs` still exists. Create a gp3 CSI class, migrate workloads by snapshot or backup/restore, then demote gp2 from default. Do not run two provisioners against the same claim name pattern without a migration plan.

## Scenario: regulated retain

For workloads that must survive claim deletion, set `reclaimPolicy: Retain` on a dedicated StorageClass and document how operators salvage PVs from `Released` state. Pair with mandatory `VolumeSnapshot` before Helm uninstall.

## Scenario: shared CI cache

Many builder Pods across nodes need the same artifact directory. EFS ReadWriteMany avoids NFS servers you operate yourself; tune throughput mode in AWS when parallel writes spike.

## Mapping table: Kubernetes object to AWS artifact

| Kubernetes | AWS (EBS path) | AWS (EFS path) |
|---|---|---|
| StorageClass | Parameters for volume type, IOPS | `fileSystemId`, access point mode |
| PersistentVolumeClaim | Triggers volume create | Triggers access point / static PV |
| PersistentVolume | `vol-...` id in spec | Volume handle referencing EFS |
| VolumeAttachment | EC2 attach to instance | N/A (NFS mount) |
| VolumeSnapshot | EBS snapshot id | EFS backup (out of scope here) |

## Static PersistentVolumes when dynamic provisioning is off

Some teams pre-create EBS volumes in Terraform and publish them as **static** PersistentVolumes with a `claimRef` or without, then bind claims with matching `storageClassName` and size. Dynamic provisioning is the default on EKS because it removes manual `vol-` id wiring, but static PVs still appear in regulated environments where a human must approve each disk. The flow is: AWS creates the volume, you write a PV manifest with `csi.volumeHandle` set to the volume id, you create a PVC that matches `accessModes`, `capacity`, and `storageClassName`, and the binder pairs them. If the PV carries `claimRef` to a specific PVC name, only that claim binds. Mis-matched AZ between a static volume and a Pod still fails attach; topology rules do not disappear because provisioning was manual.

```yaml
apiVersion: v1
kind: PersistentVolume
metadata:
  name: pv-manual-gp3
spec:
  capacity:
    storage: 100Gi
  accessModes:
    - ReadWriteOnce
  persistentVolumeReclaimPolicy: Retain
  storageClassName: gp3
  csi:
    driver: ebs.csi.aws.com
    volumeHandle: vol-0abc123def456789
    fsType: xfs
```

Use static PVs sparingly on EKS; when you do, document the AZ and tag volumes in AWS so orphaned disks are traceable to a namespace and workload owner.

## Follow one claim from YAML to EC2

Tracing one successful bind helps every later debug session. You apply a PVC with `storageClassName: gp3` and a Deployment that mounts it. While the claim is `Pending`, the persistentvolume-controller may only log `WaitForFirstConsumer`. The scheduler places a Pod; the external-provisioner sidecar observes the pairing and calls the EBS plugin, which issues `CreateVolume` in the Pod's Availability Zone. Kubernetes creates a PV object whose `spec.csi.volumeHandle` holds the EC2 volume id. The attacher creates a `VolumeAttachment` naming the node and volume. The node plugin on that instance attaches the disk, formats if needed, and publishes the mount into the Pod. `kubectl describe pvc` events should progress from wait, to provisioning, to bound. `kubectl get pv` shows `Bound` and the same volume handle you would see under **Volumes** in the EC2 console for the worker instance. If any step stalls, split the problem: IAM errors appear in controller logs at create time; attach errors appear in `VolumeAttachment` and node plugin logs at mount time.

```bash rail=trace-pvc-events
kubectl -n k8s-from-zero describe pvc data
kubectl -n k8s-from-zero get events --field-selector involvedObject.name=data --sort-by='.lastTimestamp'
```

```text
Events:
  Type    Reason                 Age   From                                                                 Message
  ----    ------                 ----  ----                                                                 -------
  Normal  WaitForFirstConsumer   5m    persistentvolume-controller                                          waiting for first consumer
  Normal  Provisioning           4m    persistentvolume-controller                                          External provisioner is provisioning volume
  Normal  ProvisioningSucceeded  4m    persistentvolume-controller                                          Successfully provisioned volume pvc-a1b2...
```

## Filesystem choice: ext4 versus xfs on EBS

The EBS CSI driver defaults vary by version; many clusters use **ext4** for compatibility while database operators sometimes request **xfs** for large file support patterns. Set `fsType` on the StorageClass or accept the driver default documented for your add-on version. Changing fsType applies only to **new** volumes; snapshot restore inherits the source layout unless you format a new volume yourself (which defeats restore). Inside the guest, expansion after `allowVolumeExpansion` may require `resize2fs` or `xfs_growfs` when the CSI node does not automate guest resize for your combination; check driver release notes when you upgrade the add-on.

## io2 and throughput-oriented classes

**gp3** covers most application latency needs. When metrics show sustained `VolumeQueueLength` or latency SLA breaches on a single disk, an **io2** StorageClass with explicit IOPS may be cheaper than oversizing gp3 gibibytes. Define a separate class rather than mutating the default gp3 everyone uses. Throughput-bound streaming workloads might raise gp3 `throughput` megabytes per second before jumping to io2. Cost reviews should include snapshot storage, not just active volume gibibytes.

## Backup rhythm: snapshots without a commercial operator

You do not need a third-party backup operator to practice safe restores. A minimal rhythm for the `data` claim in this lesson: take a `VolumeSnapshot` before Helm upgrades that touch persistence, before `kubectl delete pvc`, and before OS image changes on the node group. Name snapshots with intent (`data-pre-upgrade-1`) and set `deletionPolicy` on the `VolumeSnapshotClass` to match retention policy (`Retain` when compliance needs the EC2 snapshot after the Kubernetes object disappears). Test restore quarterly by creating a throwaway PVC from `dataSource`, mounting it in a Job, and running read-only verification. Untested snapshots are wishful thinking.

## EFS performance modes and lifecycle

EFS **throughput mode** and **performance mode** are chosen at file system creation in AWS, not in Kubernetes. Bursting suits many CI caches; provisioned throughput suits steady high write rates. The CSI driver does not hide a wrong AWS-side mode: Pods mount successfully while applications see throttle at the NFS layer. **Lifecycle management** in AWS can age cold data to Infrequent Access; that is independent of PVC objects. Monitor `CloudWatch` `BurstCreditBalance` when you use bursting throughput.

## ReadOnlyMany and subPath patterns

ReadWriteMany on EFS does not force every container to write. Mount the same claim read-only in inspection Pods and read-write in writers. **subPath** mounts let one claim serve multiple directories inside one Pod (`mountPath: /config` with `subPath: etc`); each subPath must exist on the backing volume before the Pod starts. For EFS, create directories with an init Job once so application Pods do not race on `mkdir`.

## Final lab checklist

Before you close the lesson cluster or hand off to part 49, confirm the following in your account:

1. `kubectl get storageclass` shows `gp3` as default with `ebs.csi.aws.com`.
2. Claims `data`, `data-clone`, `shared`, and `data-counter-0` are either deleted on purpose or documented as retained for the next part.
3. `kubectl get volumesnapshot -n k8s-from-zero` shows snapshots you meant to keep, or none after cleanup.
4. EC2 console shows no untagged `available` volumes left from failed labs.
5. EFS mount targets remain only if you still need the shared file system; otherwise delete access points and mount targets to stop billing.

```bash rail=lab-cleanup-check
kubectl -n k8s-from-zero get pvc,pv,volumesnapshot
aws ec2 describe-volumes --filters Name=status,Values=available --query 'Volumes[*].VolumeId' --output text
```

## Connect to part 49

[Part 49](https://aitamer.news/posts/k8s-from-zero-49-eks-karpenter/) introduces Karpenter node provisioning. Storage still binds to AZ for EBS; rapid node churn makes `WaitForFirstConsumer` and snapshot discipline more important, not less, when Pods reschedule frequently. When Karpenter replaces a node, ReadWriteOnce volumes detach and reattach on the new instance in the same zone; plan PDBs and storage so Stateful workloads survive consolidated disruptors.

## Workshop timing

Allow ninety minutes on a fresh cluster: fifteen minutes for add-on and IAM verification, twenty for the gp3 Deployment lab, twenty for StatefulSet claims, twenty-five for EFS networking plus shared Deployments, and ten for snapshot and clone. Add buffer when you create EFS mount targets by hand the first time. If you teach in a cohort, pair one student on AWS console EFS setup with another on kubectl so neither blocks on serial steps. Keep a shared doc of `fs-` ids and snapshot names so cleanup at the end does not delete a neighbor's file system.

## Troubleshooting walkthrough: Multi-Attach versus IAM

Two failure messages look alike in a busy namespace but have opposite fixes. **FailedAttachVolume** with text about the volume being already attached to another node often means a ReadWriteOnce volume still attached to an old node after a forced replace; describe the `VolumeAttachment`, confirm the old node name, and if the node is gone, delete stale attachment objects only after you verify the volume state in EC2. **UnauthorizedOperation** in the EBS CSI controller logs when the provisioner runs means IRSA or the controller policy: the PVC events may still say `Provisioning` forever. Fix the role trust and `AmazonEBSCSIDriverPolicy` attachment before touching the workload YAML.

For EFS, **FailedMount** with `exit status 32` from mount.nfs4 usually means security groups or routing, not Kubernetes RBAC. From a worker node (Systems Manager session or debug DaemonSet), test `telnet` or `nc` to the mount target IP on port 2049. If that fails, open the security group or add a mount target in the subnet where the node landed. If TCP succeeds but Kubernetes still fails, compare the `fileSystemId` in the StorageClass with the access point the dynamic provisioner created.

## PodSecurity and fsGroup on shared volumes

Pods that run as non-root UIDs rely on `securityContext.fsGroup` so volumes mount with group-writable permissions. EFS access points map POSIX user and group; the EFS CSI `gidRangeStart` and `gidRangeEnd` parameters in this lesson's class reserve ids for that mapping. When a Pod writes as uid 1000 and cannot create files, check both the Pod `securityContext` and the access point ownership in the AWS console. EBS ext4 volumes respect fsGroup at first mount for many configurations; retesting after snapshot restore matters because ownership is part of the captured data.

## Glossary

- **CSI**: gRPC API between kubelet and storage plugins; replaces in-tree cloud volume code.
- **external-provisioner**: Sidecar that watches PVCs and calls `CreateVolume` on the driver.
- **access point**: EFS primitive for POSIX identities per Kubernetes claim in dynamic mode.
- **dataSource**: PVC field referencing a snapshot or another PVC for clone provisioning.
- **VolumeAttachment**: Cluster object representing attach of a CSI volume to a node.
- **reclaimPolicy**: Whether the PV and backing disk survive claim deletion.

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

On EKS, **StorageClass** chooses the provisioner (`ebs.csi.aws.com` or `efs.csi.aws.com`). **ReadWriteOnce** block volumes fit StatefulSets and single-replica Deployments on EBS; **ReadWriteMany** shared trees fit EFS. Install CSI add-ons with IRSA, expect `WaitForFirstConsumer` until a Pod schedules, snapshot before risky changes, and clone with `dataSource` on a new claim. Expand claims when the class allows it; treat claim deletion on `Delete` classes as volume deletion in AWS.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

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
id: "create-efs-filesystem"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "VPC_ID=$(aws eks describe-cluster --name k8s-ep45 --query 'cluster.resourcesVpcConfig.vpcId' --output text)"
        text: "AWS CLI: read the VPC id for cluster k8s-ep45 into shell variable VPC_ID. Replace the cluster name with yours."
      - token: "aws"
        text: "The AWS Command Line Interface."
      - token: "efs"
        text: "EFS service subcommands."
      - token: "create-file-system"
        text: "Create a new encrypted EFS file system tagged for the lesson."
      - token: "create-mount-target"
        text: "Place a mount target in a subnet so nodes in that AZ can reach NFS. Repeat per AZ as needed."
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

```rail
id: "trace-pvc-events"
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
      - token: "describe"
        text: "Show status, conditions, and events for a claim."
      - token: "pvc"
        text: "PersistentVolumeClaim."
      - token: "data"
        text: "The gp3 writer claim."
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
      - token: "events"
        text: "Namespace events including provisioning and attach steps."
      - token: "--field-selector"
        text: "Filter events by object name."
      - token: "involvedObject.name=data"
        text: "Only events for PVC data."
      - token: "--sort-by='.lastTimestamp'"
        text: "Oldest events last so the provisioning story reads chronologically."

```rail
id: "lab-cleanup-check"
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
      - token: "get"
        text: "Display resources."
      - token: "pvc,pv,volumesnapshot"
        text: "List claims, volumes, and snapshots left from the lab."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS Command Line Interface."
      - token: "ec2"
        text: "EC2 service."
      - token: "describe-volumes"
        text: "List EBS volumes matching filters."
      - token: "--filters"
        text: "Restrict to volumes in available state with no attachment."
      - token: "Name=status,Values=available"
        text: "Unattached volumes that may still bill after a failed lab."

```rail
id: "mount-clone"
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
      - token: "run"
        text: "Create a single Pod."
      - token: "clone-read"
        text: "Pod name for the read-only check."
      - token: "--image=busybox:1.37"
        text: "Container image."
      - token: "--restart=Never"
        text: "Bare Pod that exits when the command finishes."
      - token: "--overrides="
        text: "Inline JSON Pod spec adding a PVC volume mount for data-clone."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Lab namespace."
      - token: "logs"
        text: "Print output from the clone-read Pod showing line count and last timestamps."
      - token: "clone-read"
        text: "The Pod created in the previous command."
```