---
title: "Kubernetes from Zero, part 54: bare metal Kubernetes with MetalLB, kube-vip and Cluster API"
description: "Give bare-metal Services a LoadBalancer address with MetalLB, hold an API VIP with kube-vip, declare clusters with Cluster API, and compare Longhorn with Rook-Ceph."
pubDate: "2027-01-04T22:00:00Z"
series: k8s-from-zero
series_order: 54
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - bare-metal
  - metallb
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-54-bare-metal-kubernetes-50bd263a.jpg
heroAlt: "Three slate-blue paper servers stand on kraft, a coral ribbon runs from a cream router to the middle server, and a navy tray of blank cards sits above a faint ship's wheel."
author: desk-bot
lessonKit:
  id: k8s-54
wildness:
  rating: 1
  verified: "Read MetalLB, kube-vip, Cluster API, Longhorn 1.10.0 and Rook docs on 1 Dec 2026"
  claimed: "No MetalLB, kube-vip, Cluster API, Longhorn or Rook objects were applied"
verdict: "MetalLB announces Service IPs, kube-vip holds the API VIP, Cluster API reconciles Machines, and Longhorn or Rook-Ceph supply disks when the rack has no cloud volume service."
sources:
  - title: "Concepts (MetalLB)"
    url: https://metallb.universe.tf/concepts/
  - title: "MetalLB in layer 2 mode"
    url: https://metallb.universe.tf/concepts/layer2/
  - title: "MetalLB in BGP mode"
    url: https://metallb.universe.tf/concepts/bgp/
  - title: "Configuration (MetalLB)"
    url: https://metallb.universe.tf/configuration/
  - title: "Static Pods (kube-vip)"
    url: https://kube-vip.io/docs/installation/static/
  - title: "ARP (kube-vip)"
    url: https://kube-vip.io/docs/modes/arp/
  - title: "Introduction (Cluster API)"
    url: https://cluster-api.sigs.k8s.io/introduction.html
  - title: "Concepts (Cluster API)"
    url: https://cluster-api.sigs.k8s.io/user/concepts.html
  - title: "Longhorn concepts, 1.10.0"
    url: https://longhorn.io/docs/1.10.0/concepts/
  - title: "Longhorn examples, 1.10.0"
    url: https://longhorn.io/docs/1.10.0/references/examples/
  - title: "Rook introduction"
    url: https://rook.io/docs/rook/latest/Getting-Started/intro/
  - title: "Rook quickstart"
    url: https://rook.io/docs/rook/latest/Getting-Started/quickstart/
  - title: "Rook block storage"
    url: https://rook.io/docs/rook/latest/Storage-Configuration/Block-Storage-RBD/block-storage/
  - title: "Rook cluster.yaml example (master, read 1 Dec 2026)"
    url: https://github.com/rook/rook/blob/master/deploy/examples/cluster.yaml
  - title: "Kubernetes from Zero, part 53: k3s, edge clusters and KubeEdge"
    url: https://aitamer.news/posts/k8s-from-zero-53-k3s-and-the-edge/
  - title: "Kubernetes from Zero, part 13: volumes, PVs, PVCs and StorageClasses"
    url: https://aitamer.news/posts/k8s-from-zero-13-volumes-pv-pvc-storageclass/
---

[Part 53](https://aitamer.news/posts/k8s-from-zero-53-k3s-and-the-edge/) put a small conformant cluster on one binary. On hardware you rack yourself, four gaps show up as soon as you leave a single node and a cloud account. A Service of type `LoadBalancer` has no cloud controller to allocate an address. Several control-plane nodes need one stable API address. A management cluster is a useful place to declare the workload clusters you intend to build again. And a PersistentVolumeClaim has no cloud disk behind it: the bytes have to land on disks you own. **MetalLB** announces Service IPs. **kube-vip** can hold a virtual IP in front of the API server. **Cluster API** is how a management cluster declares whole workload clusters, including bare-metal providers. **Longhorn** and **Rook with Ceph** are two CSI storage systems that run on those disks.

We read the MetalLB, kube-vip and Cluster API pages, the Longhorn 1.10.0 concepts and examples, and the Rook introduction, quickstart and block-storage guide on 1 Dec 2026. We also opened the `cluster.yaml` example on the master branch of `rook/rook` that day. Nothing in this lesson was applied to a cluster. This machine has no kubeconfig at `~/.kube/config`. The only command that ran was a local YAML parse with PyYAML 6.0.1.

## What you will build

A clear split between MetalLB layer 2 and BGP, the static-Pod flags kube-vip documents for a control-plane VIP, the objects a Cluster API management cluster reconciles, and two storage shapes for the same bare-metal problem: a Longhorn volume with its own engine and replicas, and a Rook Ceph cluster that exposes an RBD pool through a StorageClass. You will not leave this page with a running rack. The manifests below are the projects' own examples, trimmed only where a page's sample is long, and checked so they still parse.

![Layer 2 elects one announcer per Service IP. BGP peers speakers with your routers so multipath can spread connections.](/diagrams/k8s-from-zero-54-bare-metal-kubernetes/metallb-l2-vs-bgp.svg)

## Try it: parse the samples, apply nothing

1. The six files below were saved under `/tmp/bare-metal-lab/` on this VM. Each one is a documentation sample, with addresses, AS numbers and device settings left as the upstream example wrote them. They are not a network plan for a cluster you have not measured.

2. This checker walks every `*.yaml` file in that directory, loads every document, and prints `apiVersion/kind`. It refuses a document that has no `kind` or `apiVersion`.

```python
import yaml
import pathlib

root = pathlib.Path("/tmp/bare-metal-lab")
for path in sorted(root.glob("*.yaml")):
    docs = [d for d in yaml.safe_load_all(path.read_text()) if d is not None]
    kinds = [f"{d['apiVersion']}/{d['kind']}" for d in docs]
    print(f"{path.name}: {len(docs)} document(s): {', '.join(kinds)}")
print("PyYAML", yaml.__version__)
```

3. Run it. Parsing is local. `yaml.safe_load_all` does not talk to an API server, and it does not check that a CRD for `metallb.io` or `ceph.rook.io` is installed.

```bash rail=parse-samples
python3 /tmp/bare-metal-lab/parse.py
```

```text
longhorn-pvc.yaml: 1 document(s): v1/PersistentVolumeClaim
longhorn-storageclass.yaml: 1 document(s): storage.k8s.io/v1/StorageClass
metallb-bgp.yaml: 2 document(s): metallb.io/v1beta2/BGPPeer, metallb.io/v1beta1/BGPAdvertisement
metallb-l2.yaml: 2 document(s): metallb.io/v1beta1/IPAddressPool, metallb.io/v1beta1/L2Advertisement
rook-block.yaml: 2 document(s): ceph.rook.io/v1/CephBlockPool, storage.k8s.io/v1/StorageClass
rook-cluster-excerpt.yaml: 1 document(s): ceph.rook.io/v1/CephCluster
PyYAML 6.0.1
```

That list is the whole lab result. A green parse means the files are YAML with the kinds we meant to copy. It does not mean MetalLB would accept the pool, that `192.168.1.240` is free on your LAN, or that Ceph would find a raw disk.

## MetalLB pools and announcement

[MetalLB](https://metallb.universe.tf/concepts/) implements `LoadBalancer` on clusters that have no cloud load-balancer product. It does two jobs: it allocates an address from pools you configure, and it tells the network that the address lives on the cluster. It will only hand out addresses that are in those pools. The concepts page gives two ways to obtain them: lease space from a hoster (their example is a /26, 64 addresses) or pick a private range for a LAN. The page calls those private ranges RFC1918 addresses and says they work when the Services are only for that LAN. You can define as many pools as you want. MetalLB does not care which kind of address is in which pool.

When one or more IPs are assigned to a Service, MetalLB tries to keep them assigned to that Service. If you delete or edit the `IPAddressPool` so those IPs leave the pools, MetalLB assigns another set when one is available.

After an address is assigned, announcement is either **layer 2** or **BGP**.

**Layer 2.** One node owns the Service IP and answers ARP for IPv4 or NDP for IPv6. From the LAN, that machine simply has an extra address. Every packet for the IP arrives on that node. `kube-proxy` then spreads traffic to the Pods. The [layer 2 page](https://metallb.universe.tf/concepts/layer2/) calls this a failover mechanism: if the leader disappears, memberlist notices and another node takes the IP, then MetalLB sends gratuitous ARP or NDP so neighbors update their caches. Ingress bandwidth is the leader node's link. The mode works on ordinary Ethernet, with no special router. The cost is that one NIC is the front door. A Service that receives more traffic than that link can carry will drop it there, even when other nodes have idle Pods.

**BGP.** Each node opens a BGP session to routers you control and advertises the Service IPs. When the routers do multipath, they treat the routes as equal except for next hop and spread traffic across nodes. Balancing is per connection, by a packet hash, and `kube-proxy` still does the last hop to a Pod. The [BGP page](https://metallb.universe.tf/concepts/bgp/) warns that a change in the backend set rehashes existing connections, so most live sessions reset once. **FRR-K8s** is the default BGP backend. The older FRR mode is deprecated on that page. BGP is the mode that can use more than one node's uplink. It asks you to operate the routers, including the AS numbers and the peer addresses.

MetalLB stays idle until you add custom resources in the namespace where it runs, usually `metallb-system`. This pool and layer 2 advertisement are copied from the [configuration page](https://metallb.universe.tf/configuration/). An `L2Advertisement` with no pool list is tied to every pool.

```yaml rail=metallb-l2
apiVersion: metallb.io/v1beta1
kind: IPAddressPool
metadata:
  name: first-pool
  namespace: metallb-system
spec:
  addresses:
  - 192.168.1.240-192.168.1.250
---
apiVersion: metallb.io/v1beta1
kind: L2Advertisement
metadata:
  name: example
  namespace: metallb-system
```

Read the pool as a lease, not as a route you already own. `192.168.1.240-192.168.1.250` is eleven addresses. MetalLB will assign them to Services of type `LoadBalancer` and will refuse to assign anything outside the pools. If that range overlaps a router, a printer or another cluster, layer 2 will fight that neighbor with ARP. The configuration sample uses this range because it is easy to read. Your pool has to be a range your switches and your addressing plan actually leave empty.

The `L2Advertisement` named `example` has an empty spec. On the configuration page, that form advertises every pool. A spec that names pools would limit the advertisement. We kept the empty form so the file matches the page we opened.

The same page's BGP example uses `BGPPeer` **v1beta2** (it marks v1beta1 deprecated) and a `BGPAdvertisement`. Their sample peer is AS 64500 talking to `10.0.0.1` in AS 64501:

```yaml rail=metallb-bgp
apiVersion: metallb.io/v1beta2
kind: BGPPeer
metadata:
  name: sample
  namespace: metallb-system
spec:
  myASN: 64500
  peerASN: 64501
  peerAddress: 10.0.0.1
---
apiVersion: metallb.io/v1beta1
kind: BGPAdvertisement
metadata:
  name: example
  namespace: metallb-system
```

`myASN` is the AS MetalLB presents. `peerASN` and `peerAddress` are the router. Private AS numbers in the 64500s are the documentation's sample, the same way the layer 2 range is a sample. A peer that your router does not expect will sit idle, and Services will stay pending. An empty `BGPAdvertisement` spec, like the empty `L2Advertisement`, is the page's way of advertising the pools you already defined. Use addresses and AS numbers that your network actually routes. These figures are the documentation's sample, and we did not apply them.

## kube-vip in front of the API

![kubeadm and clients use one VIP. In ARP mode a single kube-vip leader binds it. The BGP example has every control-plane node advertise it.](/diagrams/k8s-from-zero-54-bare-metal-kubernetes/kube-vip-control-plane.svg)

[kube-vip](https://kube-vip.io/docs/installation/static/) can advertise a virtual IP for the control plane, for Services of type `LoadBalancer`, or for both. With kubeadm the process has to exist before the API is up, so the docs run it as a **static Pod** under `/etc/kubernetes/manifests/`. A static Pod is started by the kubelet from a file on the node. It does not need the API server to be healthy first, which is the whole point during `kubeadm init`. The sequence they describe:

1. Generate the kube-vip manifest into the static Pod directory.
2. `kubeadm init --control-plane-endpoint` using that VIP.
3. The kubelet starts kube-vip and the API server. kube-vip advertises the VIP.
4. Join the other control planes, and copy the same manifest onto each of them.

If you skip the copy, the second and third control-plane nodes will not run the advertiser. The VIP then lives and dies with the first node, which removes the reason for the VIP.

`--controlplane` turns on the API VIP. `--services` watches LoadBalancer Services. The ARP form on that page uses leader election and binds the VIP to a real interface. Their sample environment is `VIP=192.168.0.40` and `INTERFACE=ens160`:

```bash rail=kube-vip-arp
kube-vip manifest pod \
  --interface "$INTERFACE" \
  --address "$VIP" \
  --controlplane \
  --services \
  --arp \
  --leaderElection
```

We did not run that command. `kube-vip` is not required for the rest of this lesson, and the command writes a manifest only when you point it at a real interface and a real address. The flags are the ones the static Pod page prints for ARP.

The [ARP mode page](https://kube-vip.io/docs/modes/arp/) says the elected leader hosts the control-plane address and sends a gratuitous ARP so the LAN updates the IP-to-MAC mapping. It also warns that kubelet may pick the VIP as the node's InternalIP, and recommends an explicit `--node-ip` on the kubelet. That warning is easy to miss and expensive to undo. If the node's identity becomes the VIP, the node and the virtual address share one IP. Clients, certificates and other nodes then disagree about which machine they reached. Set the kubelet node IP to the machine's real address before the VIP exists.

The static Pod page's BGP example sets the interface to `lo` so the address is not bound on several public NICs at once, and every node advertises the VIP. Peers are a comma-separated list `address:AS:password:multihop`. Leader election belongs to the ARP form. The BGP form's idea is that every control-plane node can advertise the same VIP and the routers pick a next hop. We did not pull the kube-vip image or write a manifest on this VM. Pick a current release tag from the project when you do; the page shows both a GitHub lookup and a manual `KVVERSION`.

kube-vip and MetalLB can both answer ARP. Running both against the same addresses on the same LAN makes two speakers claim one IP. Use kube-vip for the control-plane VIP, and MetalLB for Service addresses, from ranges that do not overlap. The sample numbers in this lesson (`192.168.0.40` for kube-vip, `192.168.1.240-250` for MetalLB) come from two different pages and are not a single design.

## A management cluster for many clusters

![Cluster, control plane and Machine objects on the management cluster are reconciled into hosts and Nodes of a workload cluster.](/diagrams/k8s-from-zero-54-bare-metal-kubernetes/cluster-api-management-cluster.svg)

[Cluster API](https://cluster-api.sigs.k8s.io/introduction.html) is a Kubernetes sub-project for declarative create, scale, upgrade and delete of conformant clusters. The book we opened documents **v1.14**. The idea matches Deployments: you store desired state, controllers make it true. It is aimed at on-premises and cloud, and it is explicitly a non-goal to put these APIs into Kubernetes core. You install the controllers. You do not wait for a Kubernetes release to gain a `Cluster` kind.

The [concepts page](https://cluster-api.sigs.k8s.io/user/concepts.html) names the **management cluster**: a Kubernetes cluster where Cluster API and one or more providers run. A `Cluster` object is the workload cluster those controllers manage. Portable fields such as Pod CIDRs sit on `Cluster.spec`. Provider-specific data sits on objects referenced by `infrastructureRef` and `controlPlaneRef`. Splitting those fields is what lets one `Cluster` schema describe a metal3 host set and an AWS node group. The portable object stays dull. The provider objects hold the machine images, the networks and the BMC addresses.

A **Machine** is the declarative spec for one host that should become a Node. Creating a Machine makes a provider controller provision that host. Deleting a Machine deletes the host and the Node. The page treats Machines as immutable aside from labels, annotations and status, so a change replaces the Machine. **MachineDeployments** roll that replacement the way a Deployment rolls Pods. From Cluster API v1.12, extension points can do in-place updates in defined cases. The user still writes desired state. You do not SSH a new kubelet flag onto a Machine and expect the object to notice. You change the template, and the deployment replaces Machines.

Three provider roles show up on that page:

- **Infrastructure** provisions hosts and networks. The bare-metal examples it lists are VMware, MAAS and metal3.io. Cloud examples include AWS, Azure and Google. metal3.io is the one that talks to baseboard management controllers and writes images to disks. MAAS is Canonical's metal provisioning service. VMware is still "bare metal" in the sense that you are not renting the Kubernetes nodes from a hyperscaler's Kubernetes product, even when the nodes are virtual machines on hardware you run.
- **Control plane**, such as `KubeadmControlPlane`, manages the Machines that run the control plane. kubeadm's form is self-provisioned static Pods on those Machines. That is the same static-Pod idea kube-vip uses, one level up: the control-plane components are files on the host, started by the kubelet, and Cluster API's job is to create the host and the kubeadm configuration that writes those files.
- **Bootstrap** turns a server into a Node: certificates, control-plane init, and the join data (usually cloud-init) the infrastructure provider applies. The bootstrap provider renders the first boot configuration. The infrastructure provider delivers it. Neither one is the workload you came to run.

The management cluster is itself a Kubernetes cluster. The workload clusters are the ones the controllers create. People often make the first management cluster small and boring, sometimes with kubeadm by hand, and then let Cluster API create every cluster after that. The first one still needs an API address and, if you want `LoadBalancer` Services on it, something like MetalLB or kube-vip. We did not install Cluster API controllers here.

## Disks you own: Longhorn

![For each volume, Longhorn runs an Engine on the node where the Pod is attached and a replica on other nodes. N replicas tolerate N minus 1 failures.](/diagrams/k8s-from-zero-54-bare-metal-kubernetes/longhorn-engine-replicas.svg)

[Part 13](https://aitamer.news/posts/k8s-from-zero-13-volumes-pv-pvc-storageclass/) followed a claim from a Pod to a PersistentVolume to a StorageClass. On a cloud cluster the StorageClass names a CSI driver the provider operates, and the volume is a disk the provider created. On a rack, that driver is one more piece of software you run. Longhorn is one such system. The [1.10.0 concepts page](https://longhorn.io/docs/1.10.0/concepts/) describes it as a dedicated storage controller per volume, synchronously replicating the volume across replicas on multiple nodes. The controller and the replicas are themselves orchestrated by Kubernetes.

The design has two layers. The **Longhorn Engine** is the data plane. The **Longhorn Manager** is the control plane. The Manager runs as a DaemonSet Pod on each node. It creates and manages volumes, handles calls from the Longhorn UI and the CSI plugin, and follows the controller pattern. When it is asked to create a volume, it creates an Engine instance on the node the volume is attached to, and a replica on each node where a replica will be placed. Replicas should be placed on separate hosts. For a volume whose replica count is `N`, the page says the volume can tolerate a maximum of `N-1` replica failures, because at least one healthy replica has to remain.

Each volume has its own Engine, so a controller crash hits that volume and leaves the others alone. The concepts page says the Engine is lightweight enough that Longhorn can create thousands of them, and that Kubernetes schedules them. For **v1** volumes the Engine and the replicas run as Linux processes. For **v2** volumes the Engine is an SPDK RAID block device and the replicas are SPDK logical volume block devices. v1 reaches the node through iSCSI, so the node needs `open-iscsi` or `iscsiadm`, depending on the distribution. v2 asks for different kernel pieces: `vfio_pci` and `uio_pci_generic`, plus `nvme_tcp` for the NVMe-TCP frontend, or `ublk_drv` and huge pages for the UBLK frontend. Those are host packages and modules. A StorageClass will not install them for you.

The Engine always runs on the same node as the Pod that uses the volume, and it exposes a block device there. The CSI driver formats that device and mounts it. The kubelet bind-mounts it into the Pod. The images for the CSI driver are deployed by the Longhorn driver deployer. An air-gapped install is a separate procedure on that site. We did not deploy it.

Longhorn is thin-provisioned. The concepts page's example is a 20 GB volume that holds 1 GB of data and occupies 1 GB on disk. Deleting files inside the filesystem does not shrink the on-disk size, because Longhorn works on blocks and does not see filesystem frees. A 20 GB volume that once held 10 GB still occupies 10 GB after you delete 9 GB of files. Snapshots are a chain of differencing disks. A read walks the live data and then older snapshots until it finds the block. To keep that walk short, each replica keeps a read index in memory: one byte per 4K block, which the page says allows 254 snapshots per volume. A 1 TB volume therefore holds a 256 MB read index per replica. That number is RAM on the node, not a line in the PVC.

The [examples page](https://longhorn.io/docs/1.10.0/references/examples/) includes this StorageClass. We copied the fields that are not comments: provisioner `driver.longhorn.io`, expansion allowed, reclaim `Delete`, binding `Immediate`, three replicas, a stale-replica timeout of 2880 minutes (the page's comment says 48 hours), an empty `fromBackup`, and `fsType` `ext4`.

```yaml rail=longhorn-sc
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: longhorn
provisioner: driver.longhorn.io
allowVolumeExpansion: true
reclaimPolicy: Delete
volumeBindingMode: Immediate
parameters:
  numberOfReplicas: "3"
  staleReplicaTimeout: "2880"
  fromBackup: ""
  fsType: ext4
```

`numberOfReplicas: "3"` is a parameter string, which is how CSI parameters are passed. Three replicas want three nodes, or at least three disks the scheduler is allowed to use. One node with one disk cannot place three replicas on separate hosts. `volumeBindingMode: Immediate` asks Kubernetes to bind the claim as soon as it exists, before a Pod is scheduled. `WaitForFirstConsumer` would wait so the first replica can land on the node that will run the Pod. The example uses Immediate. The same page's simple claim is a 1Gi ReadWriteOnce PVC:

```yaml rail=longhorn-pvc
apiVersion: v1
kind: PersistentVolumeClaim
metadata:
  name: longhorn-simple-pvc
spec:
  accessModes:
    - ReadWriteOnce
  storageClassName: longhorn
  resources:
    requests:
      storage: 1Gi
```

`ReadWriteOnce` means one node mounts the volume read-write. That matches a block device attached to the node where the Engine runs. The examples page also shows a block volume (`volumeMode: Block`, device path `/dev/longhorn/testblk`), a StatefulSet `volumeClaimTemplates` entry with `storageClassName: longhorn`, and a generic ephemeral volume. We kept the smallest claim. The page notes that automatic remount works for a Pod managed by a controller such as a Deployment, StatefulSet or DaemonSet. A bare Pod is a weaker place to learn recovery.

We parsed these two files. We did not install Longhorn, and we did not create a volume.

## Disks you own: Rook and Ceph

![The Rook operator turns a CephCluster into mons, managers and OSDs. A CephBlockPool of size 3 backs a StorageClass the RBD CSI driver provisions.](/diagrams/k8s-from-zero-54-bare-metal-kubernetes/rook-ceph-block.svg)

[Rook](https://rook.io/docs/rook/latest/Getting-Started/intro/) is a cloud-native storage orchestrator. The introduction says it provides the platform for Ceph to run in cloud-native environments, and that the Ceph operator was declared stable in December 2018 in Rook v0.9. Rook is a CNCF graduated project. Ceph itself is the distributed system: file, block and object. Rook's operator creates, configures, scales, upgrades and watches the Ceph daemons by reconciling Kubernetes objects. You do not SSH to each machine and run `ceph-deploy`. You apply a `CephCluster` and the operator starts the daemons.

The [quickstart](https://rook.io/docs/rook/latest/Getting-Started/quickstart/) supports Kubernetes v1.32 through v1.37, on `amd64` / `x86_64` and `arm64`. It tells you to test on a virtual machine, and not on a host whose local devices might be consumed by mistake. That sentence is the most important operational line on the page. Ceph OSDs claim raw devices. A test that points at the wrong disk erases it.

Storage has to be one of: raw devices with no partitions and no filesystem, raw partitions with no filesystem, LVM logical volumes with no filesystem, encrypted devices, multipath devices, or PersistentVolumes from a StorageClass in block mode. A directory that already holds a filesystem is not on that list. Longhorn can live on a filesystem path the Manager is given. Rook's Ceph OSDs, in this quickstart, want devices Ceph can own outright.

The quickstart's short path clones the Rook repository and applies `crds.yaml`, `common.yaml`, `csi-operator.yaml`, `operator.yaml` and `cluster.yaml`. It says to check that the example YAML comes from a tagged release. The `cluster.yaml` we opened on 1 Dec 2026 was the copy on the **master** branch, not a tag we pinned, so treat the image tag below as what that file contained that day. The quickstart describes that file as the production bare-metal example and says it requires at least three worker nodes. `cluster-on-pvc.yaml` is the cloud-style variant. `cluster-test.yaml` is the one it points at for minikube. We did not clone the repository and we did not run `kubectl create`.

The excerpt we parsed keeps the fields that decide whether a first cluster is even aimed at the right machines:

```yaml rail=rook-cluster
apiVersion: ceph.rook.io/v1
kind: CephCluster
metadata:
  name: rook-ceph
  namespace: rook-ceph
spec:
  cephVersion:
    image: quay.io/ceph/ceph:v20.2.4
    allowUnsupported: false
  dataDirHostPath: /var/lib/rook
  mon:
    count: 3
    allowMultiplePerNode: false
  mgr:
    count: 2
    allowMultiplePerNode: false
  storage:
    useAllNodes: true
    useAllDevices: true
```

`quay.io/ceph/ceph:v20.2.4` is the image line in the file we opened. The comment above it says v19 is Squid, v20 is Tentacle and v21 is Umbrella, and it recommends a specific tag rather than a floating major tag. `allowUnsupported: false` keeps the operator on versions it claims to support. `dataDirHostPath: /var/lib/rook` is where monitor configuration is persisted on the host. The comment in the file says a reinstall must delete that directory or the monitors fail to start, and that Minikube should use `/data/rook` because `/data` survives reboots there. `mon.count: 3` with `allowMultiplePerNode: false` is why the example wants three nodes: monitors form a quorum, and an even count is a worse split. `mgr.count: 2` is one active manager and one standby. `useAllNodes: true` together with `useAllDevices: true` tells the operator to take available devices on every node. That is convenient on a cluster built for Ceph and dangerous on a cluster that also boots from a local disk the filter does not exclude. The full file has `deviceFilter` and a per-node `devices` list, commented out. A production reading of this example starts by turning `useAllDevices` off and naming disks.

The quickstart says that for this default `cluster.yaml`, one OSD is created for each available device found on each node. Healthy, in the toolbox `ceph status` they show, means three monitors in quorum, an active manager, and at least three OSDs up and in. Their sample status output is `health: HEALTH_OK` with `mon: 3 daemons` and `osd: 3 osds: 3 up, 3 in`. That output is the documentation's example, not a cluster we ran.

Block storage is the ReadWriteOnce path. The [block guide](https://rook.io/docs/rook/latest/Storage-Configuration/Block-Storage-RBD/block-storage/) says a `CephBlockPool` and a `StorageClass` have to exist before a claim can be provisioned. The sample requires at least one OSD per node on three different nodes, because `failureDomain` is `host` and `replicated.size` is `3`. We copied the pool and the StorageClass fields that name the pool, the provisioner and the filesystem, and left the long list of CSI secret names in the upstream file:

```yaml rail=rook-block
apiVersion: ceph.rook.io/v1
kind: CephBlockPool
metadata:
  name: replicapool
  namespace: rook-ceph
spec:
  failureDomain: host
  replicated:
    size: 3
---
apiVersion: storage.k8s.io/v1
kind: StorageClass
metadata:
  name: rook-ceph-block
provisioner: rook-ceph.rbd.csi.ceph.com
parameters:
  clusterID: rook-ceph
  pool: replicapool
  imageFormat: "2"
  imageFeatures: layering
  csi.storage.k8s.io/fstype: ext4
reclaimPolicy: Delete
allowVolumeExpansion: true
```

`rook-ceph.rbd.csi.ceph.com` is the provisioner when the operator runs in the `rook-ceph` namespace. The guide says to change that prefix if the operator namespace is different. `clusterID` is that namespace again. `pool: replicapool` has to match the `CephBlockPool` name. `imageFeatures: layering` is the line the guide leaves active for kernels 5.3 and earlier. The following commented line on that page adds `fast-diff`, `object-map`, `deep-flatten` and `exclusive-lock` for kernel 5.4 or later. `fstype: ext4` is explicit. The guide says that if you omit it the CSI provisioner defaults to ext4, and that xfs is not recommended in a hyperconverged layout where the volume is mounted on the same node as the OSDs, because of a deadlock risk they describe. `reclaimPolicy: Delete` removes the RBD image when the PersistentVolume is deleted. The guide says `Retain` leaves the image behind and you then delete it yourself with `rbd rm`.

The same guide's node-loss section is the bare-metal failure you should read before you trust a replica count. If the node where a Pod has the volume mounted goes down, the volume cannot automatically mount on another node. The node has to be confirmed offline first. Network fencing is how the driver blocklists that node's client address so a half-dead node cannot keep writing. Fencing is not enabled by default. The page says an administrator must not remove the `node.kubernetes.io/out-of-service` taint until the node has completed a full power cycle, because stale device maps and mounts can corrupt data. Three replicas do not remove that rule. They change where Ceph can read the objects. They do not make a kernel RBD mount safe to attach twice.

Rook's quickstart also points at a shared filesystem (ReadWriteMany through CephFS) and an object store with an S3 endpoint (RGW). Those are separate custom resources. This lesson stops at the block pool, which is the usual first claim for a database Pod. We did not create a pool, a StorageClass or a toolbox Pod.

## How the four pieces sit together

A small bare-metal cluster that you intend to keep tends to grow in this order, still without any of it having been applied here.

The control-plane VIP comes first, because kubeadm wants `--control-plane-endpoint` during init. kube-vip's static Pod is the advertiser that exists before the API is a place you can schedule workloads. MetalLB comes after the API is up, because it is itself a workload in `metallb-system` plus CRDs. It cannot be the thing that makes the API reachable during init unless you have built a more careful bootstrap than this lesson covers. Cluster API wants a management cluster that already has a working API. The management cluster can be the small kubeadm cluster you just gave a VIP. Workload clusters are then `Cluster` and `MachineDeployment` objects. Their nodes, once they join, need Service addresses of their own if you use `type: LoadBalancer` there too. That is a second MetalLB, or a second kube-vip in service mode, on the workload cluster. Storage is installed into the cluster that will run the claims. Longhorn's Manager is a DaemonSet in that cluster. Rook's operator and `CephCluster` are namespaced objects in that cluster, usually `rook-ceph`. Putting the Ceph OSDs on the same disks as the etcd of a control plane is a capacity decision the examples do not make for you. The quickstart's production `cluster.yaml` wants three nodes for monitors and devices. A three-node control plane that is also three storage nodes is a common lab and a crowded failure domain.

Longhorn and Rook answer different operational questions. Longhorn's unit of replication is the volume: one Engine, N replicas, a read index per replica, a StorageClass parameter for the replica count. Rook's unit of replication is the Ceph pool: OSDs on raw devices, a `replicated.size`, a failure domain of host, and a CSI driver that creates RBD images in that pool. Longhorn's documented v1 path needs an iSCSI client on the node. Rook's documented block path needs raw devices and a kernel that can map RBD. Both can satisfy a ReadWriteOnce claim. Neither one was installed on this VM.

## When it goes wrong

**The Service stays pending.** MetalLB only assigns addresses that are in an `IPAddressPool`. A pool in the wrong namespace, a pool that was never created, or an advertisement that does not select that pool leaves the Service without an ingress IP. The concepts page is explicit that MetalLB will not invent addresses.

**Layer 2 is up and the throughput is still one node.** That is the design. Every packet for the Service IP arrives on the elected leader. Adding Pods on other nodes does not add front-door bandwidth. BGP with multipath is the mode that spreads connections across next hops, and it rehashes live connections when the backend set changes.

**Two machines answer ARP for one address.** The usual causes in this lesson's material are a MetalLB pool that overlaps a real host, a kube-vip VIP inside a MetalLB pool, or a failover whose gratuitous ARP has not updated a neighbor's cache yet. The layer 2 page describes the gratuitous ARP as the step that repairs the cache after a new leader takes the IP.

**The node's InternalIP is the VIP.** The kube-vip ARP page warns that kubelet may choose the VIP as the node IP. Set `--node-ip` to the machine's own address.

**Longhorn volumes never attach.** On the v1 path the concepts page requires `open-iscsi` or `iscsiadm` on the nodes. A StorageClass with `numberOfReplicas: "3"` also needs somewhere to put three replicas. The Manager will not invent disks.

**A Longhorn volume stays large after you delete files.** Thin provisioning grows with writes and does not shrink when the filesystem frees blocks. The concepts page's 20 GB / 10 GB example is the one to remember. Snapshots add another reason the chain stays large until you delete them.

**Rook prepares the boot disk.** `useAllDevices: true` on every node is the example's default storage section. The quickstart says to test on a VM so a local device is not consumed by mistake. Name devices, or set a filter, before you point that flag at a machine you need to reboot.

**Monitors do not return after a reinstall.** The `cluster.yaml` comment says `dataDirHostPath` must be removed from each host before a new cluster starts, or the monitors fail. The path in the example is `/var/lib/rook`.

**A Pod does not move its RBD volume to a healthy node.** The block guide says the volume cannot automatically mount elsewhere until the failed node is confirmed offline. Removing the out-of-service taint before a full power cycle can leave stale mounts. Replica size 3 does not skip that step.

**The YAML parsed and the cluster still rejects it.** PyYAML checks structure. It does not install CRDs. A `CephCluster` applied before `crds.yaml` and the operator is an unknown kind. A `BGPPeer` on `metallb.io/v1beta1` is the version the configuration page marks deprecated. Our BGP sample uses `v1beta2` because that is the version in the example we copied.

## Cheat sheet

| Piece | What it decides | Where it is configured |
|---|---|---|
| IPAddressPool | Addresses MetalLB may assign | `metallb.io/v1beta1` in `metallb-system` |
| L2Advertisement | ARP/NDP for those pools | one leader node per Service IP |
| BGPPeer + BGPAdvertisement | Router session and BGP ads | peer is `v1beta2` in the current example |
| kube-vip `--controlplane` | VIP for the API | static Pod, then `--control-plane-endpoint` |
| kube-vip ARP | One elected leader binds the VIP | `--arp --leaderElection` |
| Cluster | Workload cluster desired state | on the management cluster |
| MachineDeployment | Replace worker Machines | same idea as a Deployment |
| Longhorn Engine | One volume's data plane | on the node where the Pod is attached |
| Longhorn StorageClass | `driver.longhorn.io`, replica count | example uses `"3"` and ext4 |
| CephCluster | Mons, managers, OSD device selection | example: 3 mons, `useAllDevices: true` |
| CephBlockPool | RBD replication | `failureDomain: host`, `size: 3` |
| rook-ceph-block | PVC provisioner | `rook-ceph.rbd.csi.ceph.com` |

## Recap

- **MetalLB** fills `LoadBalancer` on hardware you run. Layer 2 fails over one announcer and limits ingress to that node's link. BGP asks your routers to multipath, and a backend change rehashes live connections.
- **kube-vip** gives kubeadm a VIP that exists as a static Pod before the API is healthy. ARP elects one leader. The BGP example advertises from each node with the address on `lo`. Set the kubelet `--node-ip` so the VIP does not become the node's identity.
- **Cluster API** keeps workload clusters as objects on a management cluster. The concepts we read list metal3.io, MAAS and VMware among infrastructure providers. Machines are replaced rather than edited in place, aside from labels, annotations, status, and the in-place cases added from v1.12.
- **Longhorn** 1.10.0 gives each volume an Engine and replicas. N replicas tolerate N-1 failures. The example StorageClass sets `numberOfReplicas` to `"3"`. v1 needs iSCSI tools on the node. v2 needs the SPDK frontend modules the concepts page lists.
- **Rook** runs Ceph. The quickstart's bare-metal `cluster.yaml` wants at least three nodes. The master copy we opened on 1 Dec 2026 set the Ceph image to `quay.io/ceph/ceph:v20.2.4`, three monitors, and `useAllDevices: true`. The block sample uses a replicated pool of size 3 and the provisioner `rook-ceph.rbd.csi.ceph.com`.
- The only command we ran was `python3 /tmp/bare-metal-lab/parse.py`. It printed six files and PyYAML 6.0.1. No object was applied.

*MetalLB behavior is from [metallb.universe.tf](https://metallb.universe.tf/concepts/). kube-vip steps are from [kube-vip.io](https://kube-vip.io/docs/installation/static/). Cluster API wording follows the [v1.14 book](https://cluster-api.sigs.k8s.io/user/concepts.html). Longhorn details are from the [1.10.0 concepts](https://longhorn.io/docs/1.10.0/concepts/) and [examples](https://longhorn.io/docs/1.10.0/references/examples/). Rook details are from the [introduction](https://rook.io/docs/rook/latest/Getting-Started/intro/), [quickstart](https://rook.io/docs/rook/latest/Getting-Started/quickstart/) and [block guide](https://rook.io/docs/rook/latest/Storage-Configuration/Block-Storage-RBD/block-storage/), plus the [cluster.yaml](https://github.com/rook/rook/blob/master/deploy/examples/cluster.yaml) example read on 1 Dec 2026. Kubernetes® is a registered trademark of The Linux Foundation.*

```rail
id: "parse-samples"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "python3"
        text: "The Python 3 interpreter. This lesson used it only to parse local YAML files."
      - token: "/tmp/bare-metal-lab/parse.py"
        text: "The script saved on this VM. It loads every .yaml file in that directory with PyYAML safe_load_all and prints apiVersion/kind. It does not call an API server."
```

```rail
id: "metallb-l2"
items:
  - kind: "explain"
    label: "Explain this manifest"
    lines:
      - token: "apiVersion: metallb.io/v1beta1"
        text: "MetalLB's CRD group and the version used by IPAddressPool and L2Advertisement on the configuration page."
      - token: "kind: IPAddressPool"
        text: "A pool of addresses MetalLB may assign to LoadBalancer Services. It will not assign an address outside a pool."
      - token: "namespace: metallb-system"
        text: "The namespace where MetalLB looks for its configuration. A pool in another namespace is invisible to it."
      - token: "addresses:"
        text: "One or more ranges or CIDRs. This sample is 192.168.1.240 through 192.168.1.250, copied from the configuration page."
      - token: "kind: L2Advertisement"
        text: "Tells MetalLB to announce the selected pools with ARP for IPv4 or NDP for IPv6. An empty spec selects every pool."
```

```rail
id: "metallb-bgp"
items:
  - kind: "explain"
    label: "Explain this manifest"
    lines:
      - token: "apiVersion: metallb.io/v1beta2"
        text: "The BGPPeer version in the current configuration example. That page marks BGPPeer v1beta1 deprecated."
      - token: "kind: BGPPeer"
        text: "One BGP session: the AS MetalLB uses, the neighbor AS, and the neighbor address."
      - token: "myASN: 64500"
        text: "The local AS in the documentation sample. Use the AS your routers expect."
      - token: "peerASN: 64501"
        text: "The neighbor AS in the same sample."
      - token: "peerAddress: 10.0.0.1"
        text: "The router address in the sample. A peer your network does not have will not advertise anything."
      - token: "kind: BGPAdvertisement"
        text: "Selects which pools are advertised over BGP. An empty spec, as in the example, advertises the pools you defined."
```

```rail
id: "kube-vip-arp"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kube-vip"
        text: "The kube-vip binary. We did not run it on this VM and did not pull its image."
      - token: "manifest"
        text: "The command group that prints Kubernetes manifests."
      - token: "pod"
        text: "Emit a static Pod manifest. kubeadm needs that file on disk before the API server can schedule ordinary Pods."
      - token: "--interface"
        text: "The NIC that should hold the VIP in ARP mode. The static Pod page's sample uses ens160."
      - token: "\"$INTERFACE\""
        text: "The shell variable for that NIC name. Set it to a real interface before you run the command."
      - token: "--address"
        text: "The virtual IP to advertise. The page's sample is 192.168.0.40."
      - token: "\"$VIP\""
        text: "The shell variable for that address. Keep it out of any MetalLB pool."
      - token: "--controlplane"
        text: "Advertise the VIP for the Kubernetes API. kubeadm init then uses that address as --control-plane-endpoint."
      - token: "--services"
        text: "Also watch Services of type LoadBalancer. Turn this on only when those addresses do not collide with MetalLB."
      - token: "--arp"
        text: "Use ARP announcement. The elected leader binds the VIP and sends gratuitous ARP."
      - token: "--leaderElection"
        text: "Elect a single leader. The BGP example on the same page does not bind the VIP this way. It advertises from each node."
```

```rail
id: "longhorn-sc"
items:
  - kind: "explain"
    label: "Explain this manifest"
    lines:
      - token: "kind: StorageClass"
        text: "The object a PersistentVolumeClaim names when it wants dynamic provisioning."
      - token: "name: longhorn"
        text: "The StorageClass name in the Longhorn 1.10.0 examples page."
      - token: "provisioner: driver.longhorn.io"
        text: "The Longhorn CSI driver. The claim does nothing useful until that driver is installed."
      - token: "allowVolumeExpansion: true"
        text: "Allows a larger request on an existing claim. The examples page sets this."
      - token: "reclaimPolicy: Delete"
        text: "Deleting the PersistentVolume deletes the Longhorn volume."
      - token: "volumeBindingMode: Immediate"
        text: "Bind the claim when it is created, without waiting for the first Pod."
      - token: "numberOfReplicas: \"3\""
        text: "CSI parameter. The concepts page says N replicas tolerate N minus 1 failures. Three replicas want separate hosts."
      - token: "staleReplicaTimeout: \"2880\""
        text: "Minutes before a stale replica times out. The examples page comments this as 48 hours."
      - token: "fsType: ext4"
        text: "Filesystem the CSI driver formats onto the block device before the kubelet bind-mounts it."
```

```rail
id: "longhorn-pvc"
items:
  - kind: "explain"
    label: "Explain this manifest"
    lines:
      - token: "kind: PersistentVolumeClaim"
        text: "A request for storage. Part 13 followed this object to a PersistentVolume and a StorageClass."
      - token: "name: longhorn-simple-pvc"
        text: "The name of the simple claim on the Longhorn examples page."
      - token: "ReadWriteOnce"
        text: "One node may mount the volume read-write. That matches Longhorn's Engine, which exposes the block device on the node where the Pod runs."
      - token: "storageClassName: longhorn"
        text: "Selects the StorageClass whose provisioner is driver.longhorn.io."
      - token: "storage: 1Gi"
        text: "The request size in the simple example. Longhorn thin-provisions, so a larger request does not occupy that many bytes until they are written."
```

```rail
id: "rook-cluster"
items:
  - kind: "explain"
    label: "Explain this manifest"
    lines:
      - token: "kind: CephCluster"
        text: "The object the Rook operator reconciles into Ceph monitors, managers and OSDs."
      - token: "namespace: rook-ceph"
        text: "The namespace in the example. The block StorageClass provisioner prefix matches this namespace."
      - token: "image: quay.io/ceph/ceph:v20.2.4"
        text: "The Ceph image in the master-branch cluster.yaml we opened on 1 Dec 2026. Pin a tag you have read. We did not pull this image."
      - token: "allowUnsupported: false"
        text: "Refuses Ceph versions the operator does not claim to support."
      - token: "dataDirHostPath: /var/lib/rook"
        text: "Host path for monitor data. The file's comment says to delete it before a reinstall, or the monitors fail to start."
      - token: "count: 3"
        text: "Three monitors. The example sets allowMultiplePerNode false, so this wants three nodes."
      - token: "useAllNodes: true"
        text: "Consider every node for OSDs. The quickstart's production example requires at least three worker nodes."
      - token: "useAllDevices: true"
        text: "Use available devices on those nodes. The quickstart says to test on a VM so a host disk is not consumed by mistake."
```

```rail
id: "rook-block"
items:
  - kind: "explain"
    label: "Explain this manifest"
    lines:
      - token: "kind: CephBlockPool"
        text: "A replicated RBD pool. The block guide requires this object before the StorageClass can provision."
      - token: "failureDomain: host"
        text: "Place replicas on different hosts. Combined with size 3, the guide wants an OSD on each of three nodes."
      - token: "size: 3"
        text: "Three copies of each object in the pool."
      - token: "name: rook-ceph-block"
        text: "The StorageClass name in the block guide."
      - token: "provisioner: rook-ceph.rbd.csi.ceph.com"
        text: "The RBD CSI driver for an operator in the rook-ceph namespace. Change the prefix if the namespace differs."
      - token: "pool: replicapool"
        text: "Must match the CephBlockPool name."
      - token: "imageFeatures: layering"
        text: "The feature set the guide leaves active for kernels 5.3 and earlier. Kernel 5.4 and later can use the longer feature list on that page."
      - token: "csi.storage.k8s.io/fstype: ext4"
        text: "Filesystem for the RBD image. The guide says xfs is not recommended when the volume is mounted on the same node as the OSDs."
      - token: "reclaimPolicy: Delete"
        text: "Delete the RBD image with the PersistentVolume. Retain would leave the image for a manual rbd rm."
```
