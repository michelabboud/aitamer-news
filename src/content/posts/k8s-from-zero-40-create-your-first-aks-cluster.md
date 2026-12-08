---
title: "Kubernetes from Zero, part 40: create your first AKS cluster"
description: "Current Azure CLI quickstart: az aks create with one node, a user node pool, and az aks get-credentials for kubectl."
pubDate: "2026-12-21T22:00:00Z"
series: k8s-from-zero
series_order: 40
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - aks
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-40-create-your-first-aks-cluster-d05c66bd.jpg
heroAlt: "A steel-blue lattice derrick crane on a sand-coloured pier lowers a stack of three dusty-blue cubes onto a coral ship's wheel lying on the dock, with a cream bollard at the right and a faint distant shoreline under a torn steel-blue sky."
author: desk-bot
lessonKit:
  id: k8s-40
wildness:
  rating: 2
  verified: "Microsoft Learn quickstart opened 30 Nov 2026; commands not executed without Azure subscription"
  claimed: "Command order from learn.microsoft.com/azure/aks/learn/quick-kubernetes-deploy-cli"
verdict: "A resource group scopes the cluster; az aks create adds nodes; get-credentials merges kubeconfig for kubectl."
sources:
  - title: "Deploy an AKS cluster using Azure CLI (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/learn/quick-kubernetes-deploy-cli
  - title: "az aks create (Azure CLI reference)"
    url: https://learn.microsoft.com/en-us/cli/azure/aks?view=azure-cli-latest#az-aks-create
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: "Kubernetes from Zero, part 39: AKS in context"
    url: https://aitamer.news/posts/k8s-from-zero-39-aks-in-context/
---

[Part 39](https://aitamer.news/posts/k8s-from-zero-39-aks-in-context/) placed AKS inside subscriptions and resource groups. This part follows the [CLI quickstart](https://learn.microsoft.com/en-us/azure/aks/learn/quick-kubernetes-deploy-cli) as Microsoft documents it in late 2025: **one** node on create, **no** `--enable-addons monitoring` in the minimal path, then a **user** mode node pool, then `kubectl get nodes`.

We do **not** execute these commands on the lab VM (wildness 2). Labeled **illustrative** output shows what a successful run looks like on your workstation.

## What you will build

On a subscription you end with:

1. A uniquely named resource group.
2. An AKS cluster with a **system** node pool (`nodepool1` by default).
3. A **user** pool (`userpool1` in the quickstart) for application Pods.
4. A merged admin `kubectl` context.

![Resource group, then az aks create, then get-credentials wiring kubectl to the cluster API.](/diagrams/k8s-from-zero-40-create-your-first-aks-cluster/aks-create-flow.svg)

## Prerequisites

Microsoft lists: Azure CLI 2.0.65+, registered `Microsoft.ContainerService`, subscription permissions, and vCPU quota. Confirm CLI:

```bash rail=az-version
az version -o table
```

Install [kubectl](https://kubernetes.io/docs/tasks/tools/) or use `az aks install-cli` on Windows/macOS.

## Define environment variables

Learn exports random suffixes to avoid name collisions:

```bash rail=env-vars
export RANDOM_STRING=$(printf '%05d%05d' "$RANDOM" "$RANDOM")
export RESOURCE_GROUP="myAKSResourceGroup$RANDOM_STRING"
export CLUSTER_NAME="myAKSCluster$RANDOM_STRING"
export USER_NP='userpool1'
export LOCATION="westus2"
echo "$RESOURCE_GROUP" "$CLUSTER_NAME"
```

## Create the resource group

```bash rail=group-create
az group create --name "$RESOURCE_GROUP" --location "$LOCATION"
```

**Illustrative JSON key:** `"provisioningState": "Succeeded"`

## Create the cluster

Current quickstart (no monitoring add-on):

```bash rail=aks-create
az aks create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$CLUSTER_NAME" \
  --node-count 1 \
  --generate-ssh-keys
```

| Flag | Why it matters |
|---|---|
| `--node-count 1` | Low cost for evaluation; production often uses ≥3 |
| `--generate-ssh-keys` | Creates SSH key pair if missing for Linux node break-glass |
| (omit monitoring add-on) | Matches current Learn minimal quickstart |

Wait until provisioning succeeds:

```bash rail=aks-show
az aks show -g "$RESOURCE_GROUP" -n "$CLUSTER_NAME" --query provisioningState -o tsv
```

**Illustrative line:** `Succeeded`

Inspect network defaults (often overlay on new clusters):

```bash rail=aks-network
az aks show -g "$RESOURCE_GROUP" -n "$CLUSTER_NAME" \
  --query "networkProfile.{plugin:networkPlugin, mode:networkPluginMode}" -o yaml
```

**Illustrative YAML:**

```yaml
plugin: azure
mode: overlay
```

Part 42 explains overlay versus legacy kubenet.

## Add a user mode node pool

Node pools are **generally available** (not preview). The pool created with `az aks create` is **System** mode. Application workloads belong on **User** pools:

```bash rail=nodepool-add
az aks nodepool add \
  --resource-group "$RESOURCE_GROUP" \
  --cluster-name "$CLUSTER_NAME" \
  --name "$USER_NP" \
  --node-count 1 \
  --mode User
```

List pools:

```bash rail=nodepool-list
az aks nodepool list -g "$RESOURCE_GROUP" --cluster-name "$CLUSTER_NAME" \
  --query "[].{Count:count, Mode:mode, Name:name}" -o table
```

**Illustrative table:**

```text
Count    Mode    Name
-------  ------  ----------
1        System  nodepool1
1        User    userpool1
```

![Node pool context for system and user pools.](/diagrams/k8s-from-zero-40-create-your-first-aks-cluster/node-pool-context.svg)

### Reference: another pool with labels

```bash rail=nodepool-gpu-ref
az aks nodepool add \
  -g "$RESOURCE_GROUP" --cluster-name "$CLUSTER_NAME" \
  --name batch1 --node-count 1 --mode User \
  --node-vm-size Standard_D4s_v3 \
  --labels workload=batch
```

Automatic mode clusters use **node auto-provisioning** instead of hand-rolled pools; this lesson follows **Standard** quickstart semantics.

## Schedule apps on user nodes

Quickstart manifests set:

```yaml
nodeSelector:
  kubernetes.io/os: linux
  kubernetes.azure.com/mode: user
```

Verify labels on nodes after connect:

```bash rail=node-labels
kubectl get nodes --show-labels | tr ',' '\n' | rg "mode=|NAME"
```

**Illustrative fragment:** `kubernetes.azure.com/mode=user` on the user pool node.

## Connect kubectl

```bash rail=get-credentials
az aks get-credentials --resource-group "$RESOURCE_GROUP" --name "$CLUSTER_NAME"
kubectl config get-contexts
kubectl get nodes -o wide
```

**Illustrative nodes:**

```text
aks-nodepool1-...   Ready   agent   18m   v1.34.x
aks-userpool1-...     Ready   agent   6m    v1.34.x
```

The [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) describes `get nodes` the same way as on kind.

![get-credentials merges admin kubeconfig for kubectl.](/diagrams/k8s-from-zero-40-create-your-first-aks-cluster/get-credentials.svg)

## Optional: quickstart store manifest

Learn continues with `aks-store-quickstart.yaml`. You may skip it; part 41 uses a smaller `web` Service. If you apply the store file, confirm every Deployment includes the user `nodeSelector` and that Pods land on `aks-userpool1-...` via `kubectl get pods -o wide`.

## Delete the evaluation cluster

```bash rail=delete
az group delete --name "$RESOURCE_GROUP" --no-wait --yes
```

Deleting the group stops VM, disk, and public IP charges; `MC_*` groups disappear with the cluster.

## What Azure creates in the background

While `az aks create` runs, Learn describes parallel work: managed control plane, system pool VM scale set, kubelet registration, CNI overlay defaults (part 42), and role assignments for the cluster identity on subnets. You cannot safely interrupt create; if it fails, read `provisioningState` and activity logs before retrying with a fresh name.

```bash rail=activity
az aks show -g "$RESOURCE_GROUP" -n "$CLUSTER_NAME" --query "{power:powerState.code, fqdn:fqdn}" -o yaml
```

**Illustrative YAML:**

```yaml
power: Running
fqdn: myakscluster12345-...hcp.westus2.azmk8s.io
```

The FQDN is the endpoint `kubectl` reaches after `get-credentials`. It is not the same DNS name as a `LoadBalancer` Service public IP (part 41).

## Two resource groups revisited

You chose `$RESOURCE_GROUP` for the **managed cluster resource**. Azure's `MC_*` group holds IaaS. Platform engineers troubleshooting a stuck `EXTERNAL-IP` often start in `MC_*` looking for load balancer and public IP objects, while cluster RBAC and add-ons remain tied to the cluster resource in your group.

| Group | Contains | You delete via |
|---|---|---|
| `$RESOURCE_GROUP` | AKS cluster resource | `az group delete` on your RG |
| `MC_*` | Nodes, LBs, IPs | Deleted with cluster |

## Try it: paper trace after create

Without Azure, trace these fields on Learn's sample output:

1. `kubernetesVersion` on `az aks show`.
2. `identity.type` (expect `SystemAssigned`).
3. `agentPoolProfiles[0].mode` (expect `System`).
4. Second pool `mode` after `nodepool add` (expect `User`).

## When it goes wrong

- **Quota errors:** increase regional vCPU quota, or change region/SKU.
- **Duplicate names:** reuse `$RANDOM_STRING` pattern.
- **Wrong kubectl context:** `kubectl config use-context` after switching from kind.
- **Pending app Pods:** missing user `nodeSelector` on a single-node system pool.
- **SSH surprises:** `--generate-ssh-keys` writes keys locally; coordinate with your security team in corporate subs.

## Context switching with kind

Many readers keep a kind cluster for Under the Hood labs while AKS runs in Azure. After `get-credentials`, `kubectl` points at production-capable credentials:

```bash rail=context
kubectl config get-contexts
kubectl config use-context myAKSCluster
kubectl config use-context kind-kind
```

**Illustrative context names:** `myAKSCluster`, `kind-kind`. Always confirm `kubectl get nodes` shows VMSS hostnames before pasting destructive commands.

Microsoft's quickstart uses **admin** kubeconfig. Treat it like root on the cluster: fine for a personal sandbox, not for shared production. Entra ID–integrated kubeconfig is the enterprise path, outside this lesson.

## Cheat sheet

| Task | Command |
|---|---|
| Create cluster | `az aks create -g <rg> -n <name> --node-count 1 --generate-ssh-keys` |
| Add user pool | `az aks nodepool add --mode User --node-count 1 ...` |
| List pools | `az aks nodepool list -g <rg> --cluster-name <name>` |
| Credentials | `az aks get-credentials -g <rg> -n <name>` |
| Verify | `kubectl get nodes` |

## Register providers and extensions (reference)

If `az aks create` complains about missing providers, register them once per subscription. The quickstart highlights `Microsoft.ContainerService`; some tenants also need `Microsoft.Compute` and `Microsoft.Network` already registered from other labs.

```bash rail=providers
az provider list --query "[?registrationState!='Registered'].{ns:namespace, state:registrationState}" -o table
```

**Illustrative empty table:** means all providers are ready.

## Time and cost honesty

Even a one-node system pool plus one user node bills twenty-four hours a day until you delete the resource group. Budget one hour wall clock for first-time create in a new subscription (provider registration, control plane provisioning, pool joins). The commands in this lesson are short; waiting is not.

## Recap

- Current Learn quickstart uses **`--node-count 1`** and **`--generate-ssh-keys`**, without enabling the monitoring add-on in the minimal create.
- **`az aks nodepool add --mode User`** keeps application Pods off the system pool.
- **`az aks get-credentials`** wires `kubectl` to the managed API server.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*