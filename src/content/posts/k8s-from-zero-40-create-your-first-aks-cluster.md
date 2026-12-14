---
title: "Kubernetes from Zero, part 40: create your first AKS cluster"
description: "Current Azure CLI quickstart: az aks create with one node, a user node pool, and az aks get-credentials for kubectl."
pubDate: "2026-12-21T22:00:00Z"
specimen: 1730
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
  verified: "Learn CLI quickstart (updated 8 Jul 2026) rechecked 8 Dec 2026; commands not run on a subscription"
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

[Part 39](https://aitamer.news/posts/k8s-from-zero-39-aks-in-context/) placed AKS inside subscriptions and resource groups. This part follows the [CLI quickstart](https://learn.microsoft.com/en-us/azure/aks/learn/quick-kubernetes-deploy-cli) as Microsoft Learn documents it (page last updated 8 July 2026, rechecked 8 December 2026): **one** node on create, **no** `--enable-addons monitoring` in the minimal path, then a **user** mode node pool, then `kubectl get nodes`.

aitamer.news did not run these commands against an Azure subscription for this lesson. Every output block is labelled **illustrative**: it follows the sample output on the Learn page, not a captured run. When you run them, they create billable resources until you delete the resource group at the end.

## What you will build

On a subscription you end with:

1. A uniquely named resource group.
2. An AKS cluster with a **system** node pool (`nodepool1` by default).
3. A **user** pool (`userpool1` in the quickstart) for application Pods.
4. A merged `kubectl` context for the new cluster.

![Resource group, then az aks create, then get-credentials wiring kubectl to the cluster API.](/diagrams/k8s-from-zero-40-create-your-first-aks-cluster/aks-create-flow.svg)

## Prerequisites

The quickstart asks for a current Azure CLI, a registered `Microsoft.ContainerService` provider (part 39), permission to create resources in the subscription, and enough regional vCPU quota. Check your CLI version (`az upgrade` updates it):

```bash rail=az-version
az version -o table
```

Install [kubectl](https://kubernetes.io/docs/tasks/tools/), or let the Azure CLI install it with `az aks install-cli`.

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
| `--node-count 1` | Low cost for evaluation. Without it, `az aks create` defaults to three nodes, and Learn recommends three or more for production |
| `--generate-ssh-keys` | Creates SSH key pair if missing for Linux node break-glass |
| (omit monitoring add-on) | Matches current Learn minimal quickstart |

Wait until provisioning succeeds:

```bash rail=aks-show
az aks show -g "$RESOURCE_GROUP" -n "$CLUSTER_NAME" --query provisioningState -o tsv
```

**Illustrative line:** `Succeeded`

Inspect network defaults (overlay on new clusters):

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

Multiple node pools are a standard AKS feature. The pool created with `az aks create` is in **System** mode and runs critical add-ons such as CoreDNS. Application workloads belong on **User** pools:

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

## Connect kubectl

```bash rail=get-credentials
az aks get-credentials --resource-group "$RESOURCE_GROUP" --name "$CLUSTER_NAME"
kubectl config get-contexts
kubectl get nodes
```

**Illustrative nodes** (the shape of the Learn sample; your names, ages and version will differ):

```text
NAME                                 STATUS   ROLES    AGE     VERSION
aks-nodepool1-123456789-vmss000000   Ready    <none>   15m     v1.34.4
aks-userpool1-123456789-vmss000000   Ready    <none>   5m36s   v1.34.4
```

Each node name carries the pool name and ends in a virtual machine scale set instance number.

The [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) describes `get nodes` the same way as on kind.

Verify labels on nodes after connect:

```bash rail=node-labels
kubectl get nodes --show-labels | tr ',' '\n' | grep -E "mode=|NAME"
```

**Illustrative fragment:** `kubernetes.azure.com/mode=user` on the user pool node.

![get-credentials downloads the cluster credentials and merges them into your kubeconfig as a new context.](/diagrams/k8s-from-zero-40-create-your-first-aks-cluster/get-credentials.svg)

## Optional: quickstart store manifest

Learn continues with `aks-store-quickstart.yaml`. You may skip it; part 41 uses a smaller `web` Service. If you apply the store file, confirm every Deployment includes the user `nodeSelector` and that Pods land on `aks-userpool1-...` via `kubectl get pods -o wide`.

## Delete the evaluation cluster

```bash rail=delete
az group delete --name "$RESOURCE_GROUP" --no-wait --yes
```

Deleting the group stops VM, disk, and public IP charges; `MC_*` groups disappear with the cluster.

## What Azure creates in the background

While `az aks create` runs, AKS provisions the managed control plane, creates the `MC_*` node resource group with a virtual machine scale set for the system pool, and waits for those nodes to register with the API server. Because this `az aks create` omits `--network-plugin`, it now gives you [Azure CNI Overlay](https://learn.microsoft.com/en-us/azure/aks/azure-cni-overlay) (part 42). The command takes several minutes. If it fails, read `provisioningState` and the error message before retrying; a half-created cluster still bills until you delete it.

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
- **Pending app Pods:** a Pod with the `kubernetes.azure.com/mode: user` nodeSelector stays `Pending` until a User pool exists. Check `kubectl describe pod` for a FailedScheduling event (part 38).
- **SSH surprises:** `--generate-ssh-keys` writes keys locally; coordinate with your security team in corporate subs.

## Context switching with kind

Many readers keep a kind cluster for Under the Hood labs while AKS runs in Azure. After `get-credentials`, `kubectl` points at production-capable credentials:

```bash rail=context
kubectl config get-contexts
kubectl config use-context "$CLUSTER_NAME"
kubectl config use-context kind-k8s-ep38
```

`get-credentials` names the new context after the cluster, so it is in `$CLUSTER_NAME`. kind names its contexts `kind-` plus the cluster name, so the part 38 lab cluster is `kind-k8s-ep38`. Always confirm `kubectl get nodes` shows the `aks-...-vmss...` names before pasting destructive commands.

The quickstart cluster keeps **local accounts** enabled and has no Microsoft Entra integration, so the credentials `get-credentials` downloads give full control of the cluster: the [kubeconfig access page](https://learn.microsoft.com/en-us/azure/aks/control-kubeconfig-access) says that on clusters without Microsoft Entra ID, the cluster user role has the same effect as the cluster admin role. Treat them like root: fine for a personal sandbox, not for a shared cluster. Part 39 covers the [local accounts guidance](https://learn.microsoft.com/en-us/azure/aks/manage-local-accounts-managed-azure-ad); Entra-integrated access is the enterprise path, outside this lesson.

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

Even a one-node system pool plus one user node bills twenty-four hours a day until you delete the resource group. Allow up to an hour of wall-clock time for a first create in a new subscription (provider registration, quota requests, control plane provisioning, pool joins). The commands in this lesson are short; waiting is not.

## Recap

- Current Learn quickstart uses **`--node-count 1`** and **`--generate-ssh-keys`**, without enabling the monitoring add-on in the minimal create.
- **`az aks nodepool add --mode User`** keeps application Pods off the system pool.
- **`az aks get-credentials`** wires `kubectl` to the managed API server.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*

```rail
id: "az-version"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az version"
        text: "Print the Azure CLI version and its installed extensions."
      - token: "-o table"
        text: "Print a table instead of JSON."
```

```rail
id: "env-vars"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "export"
        text: "Set a shell variable and pass it to child processes. The later commands read these names."
      - token: "RANDOM_STRING=$(printf '%05d%05d' \"$RANDOM\" \"$RANDOM\")"
        text: "Two bash random numbers, each padded to five digits: a ten-digit suffix that makes the names unlikely to clash with earlier attempts."
      - token: "RESOURCE_GROUP=\"myAKSResourceGroup$RANDOM_STRING\""
        text: "The resource group name with the suffix."
      - token: "CLUSTER_NAME=\"myAKSCluster$RANDOM_STRING\""
        text: "The cluster name with the same suffix."
      - token: "USER_NP='userpool1'"
        text: "The name of the user node pool added later."
      - token: "LOCATION=\"westus2\""
        text: "The Azure region. Pick one where you have vCPU quota."
      - token: "echo"
        text: "Print the generated names so you can copy them into notes."
```

```rail
id: "group-create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az group create"
        text: "Create the resource group that will hold the AKS cluster resource."
      - token: "--name \"$RESOURCE_GROUP\""
        text: "The generated resource group name."
      - token: "--location \"$LOCATION\""
        text: "The region for the group's metadata."
```

```rail
id: "aks-create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks create"
        text: "Create a managed AKS cluster. This is the step that starts billing for nodes."
      - token: "--resource-group \"$RESOURCE_GROUP\""
        text: "The resource group that holds the cluster resource."
      - token: "--name \"$CLUSTER_NAME\""
        text: "The cluster name. It also becomes the kubectl context name later."
      - token: "--node-count 1"
        text: "One node in the system pool. Without this flag the default is three."
      - token: "--generate-ssh-keys"
        text: "Create an SSH key pair in ~/.ssh if one is missing and use it for the Linux nodes."
  - kind: "link"
    label: "az aks create reference"
    href: "https://learn.microsoft.com/en-us/cli/azure/aks?view=azure-cli-latest#az-aks-create"
```

```rail
id: "aks-show"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks show"
        text: "Show the cluster resource."
      - token: "-g \"$RESOURCE_GROUP\""
        text: "Short form of --resource-group."
      - token: "-n \"$CLUSTER_NAME\""
        text: "Short form of --name."
      - token: "--query provisioningState"
        text: "Keep only the provisioning state. Succeeded means the create finished."
      - token: "-o tsv"
        text: "Print the bare value."
```

```rail
id: "aks-network"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks show"
        text: "Show the cluster resource."
      - token: "--query \"networkProfile.{plugin:networkPlugin, mode:networkPluginMode}\""
        text: "Pick two fields from the network profile and rename them plugin and mode. azure plus overlay means Azure CNI Overlay."
      - token: "-o yaml"
        text: "Print the result as YAML."
```

```rail
id: "nodepool-add"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks nodepool add"
        text: "Add a node pool, a group of nodes with the same VM size and settings, to an existing cluster."
      - token: "--cluster-name \"$CLUSTER_NAME\""
        text: "The cluster to add the pool to. Note it is --cluster-name here, not --name."
      - token: "--name \"$USER_NP\""
        text: "The pool name, userpool1. Linux pool names are lowercase letters and digits, up to 12 characters."
      - token: "--node-count 1"
        text: "One node in the new pool."
      - token: "--mode User"
        text: "A User pool is meant for application Pods. System pools host critical add-ons."
```

```rail
id: "nodepool-list"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks nodepool list"
        text: "List the cluster's node pools."
      - token: "--query \"[].{Count:count, Mode:mode, Name:name}\""
        text: "For every pool, keep the node count, the mode and the name."
      - token: "-o table"
        text: "Print a table."
```

```rail
id: "nodepool-gpu-ref"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "--name batch1"
        text: "A second user pool for batch work."
      - token: "--mode User"
        text: "Application pool, not system."
      - token: "--node-vm-size Standard_D4s_v3"
        text: "The VM size for every node in this pool. Each pool can use a different size."
      - token: "--labels workload=batch"
        text: "A Kubernetes label put on every node in the pool, so Pods can target it with a nodeSelector."
```

```rail
id: "node-labels"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get nodes --show-labels"
        text: "List nodes with all their labels in one comma-separated column."
      - token: "tr ',' '\\n'"
        text: "Turn each comma into a newline, so every label sits on its own line."
      - token: "grep -E \"mode=|NAME\""
        text: "Keep the header line and the lines carrying the pool mode label."
```

```rail
id: "get-credentials"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "az aks get-credentials"
        text: "Download credentials for the cluster and merge them into ~/.kube/config as a new context, which becomes the current one."
      - token: "kubectl config get-contexts"
        text: "List the contexts in your kubeconfig. The current one is marked with an asterisk."
      - token: "kubectl get nodes"
        text: "The first call to the AKS API server. You should see one node per pool."
```

```rail
id: "delete"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az group delete"
        text: "Delete the resource group and everything in it, including the AKS cluster and with it the MC_ node resource group."
      - token: "--no-wait"
        text: "Return at once instead of waiting for the delete to finish."
      - token: "--yes"
        text: "Skip the confirmation prompt. Check the name first."
```

```rail
id: "activity"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks show"
        text: "Show the cluster resource."
      - token: "--query \"{power:powerState.code, fqdn:fqdn}\""
        text: "Keep whether the cluster is Running or Stopped, and the API server's DNS name."
      - token: "-o yaml"
        text: "Print as YAML."
```

```rail
id: "context"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl config get-contexts"
        text: "List every context in your kubeconfig."
      - token: "kubectl config use-context \"$CLUSTER_NAME\""
        text: "Switch to the AKS cluster's context."
      - token: "kubectl config use-context kind-k8s-ep38"
        text: "Switch back to the local kind cluster from part 38."
```

```rail
id: "providers"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az provider list"
        text: "List every resource provider and its registration state for the subscription."
      - token: "--query \"[?registrationState!='Registered'].{ns:namespace, state:registrationState}\""
        text: "A JMESPath filter that keeps only providers not yet registered."
      - token: "-o table"
        text: "Print a table. An empty table means nothing is left to register."
```
