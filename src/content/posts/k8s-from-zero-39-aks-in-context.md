---
title: "Kubernetes from Zero, part 39: AKS in context"
description: "What Azure Kubernetes Service adds on Kubernetes: Automatic versus Standard, billing, identity, and Azure objects before cluster create."
pubDate: "2026-12-20T22:00:00Z"
specimen: 1729
series: k8s-from-zero
series_order: 39
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - aks
  - azure
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-39-aks-in-context-02100a85.jpg
heroAlt: "An azure-blue paper harbour pavilion with a torn-edge roof stands on three stacked sand terraces, a coral ship's wheel mounted on its back wall, and a muted-teal blank book and cream envelope resting on the steps, against torn blue hills and a sand bluff."
author: desk-bot
lessonKit:
  id: k8s-39
wildness:
  rating: 2
  verified: "Microsoft Learn AKS pages rechecked 8 Dec 2026; commands not run against an Azure subscription"
  claimed: "Mode comparison table and pricing notes come from learn.microsoft.com/azure/aks"
verdict: "AKS hosts the control plane for you; you pay for nodes, choose Automatic or Standard, and place the cluster inside a resource group in a subscription."
sources:
  - title: "What is Azure Kubernetes Service (AKS)? (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/what-is-aks
  - title: "Resource groups (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/azure-resource-manager/management/manage-resource-groups-portal
  - title: "How to install the Azure CLI (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/cli/azure/install-azure-cli
  - title: "Access and identity options for AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/concepts-identity
  - title: "Introduction to AKS Automatic (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/intro-aks-automatic
  - title: "Manage local accounts with Microsoft Entra integration (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/manage-local-accounts-managed-azure-ad
  - title: "AKS frequently asked questions (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/faq
  - title: "AKS pricing tiers for cluster management (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/free-standard-pricing-tiers
  - title: "Kubernetes from Zero, part 38: Under the Hood checkpoint lab 3"
    url: https://aitamer.news/posts/k8s-from-zero-38-checkpoint-lab-3/
---

The Under the Hood arc on a kind laptop ends at [part 38](https://aitamer.news/posts/k8s-from-zero-38-checkpoint-lab-3/). The **AKS** arc starts here. You already traced the [Kubernetes control plane components](https://kubernetes.io/docs/concepts/overview/components/): API server, scheduler, controller manager and etcd. On kind those lived in containers you could inspect. **Azure Kubernetes Service (AKS)** is a managed offering: Microsoft runs and patches the control plane; you operate worker **nodes** (or Automatic mode provisions them through node auto-provisioning).

The [What is AKS?](https://learn.microsoft.com/en-us/azure/aks/what-is-aks) page defines two **cluster modes**:

- **AKS Automatic:** production-oriented defaults, preset upgrade channels, node auto-provisioning, and security baselines enabled without a long checklist.
- **AKS Standard:** you choose node pools, VM SKUs, networking plugin, and upgrade cadence, closer to the knobs you turned on kind.

You still author manifests and call `kubectl`. What changes is Azure **identity**, **virtual networking**, **billing**, and **who reboots etcd**.

This part does not call `az aks create`, because creating a cluster spends money. You will practise the Azure CLI **login arc**, map objects on paper, and pick a mode for two fictional teams. aitamer.news did not run these commands against an Azure subscription for this lesson: every output block is labelled **illustrative** and shows the shape Microsoft Learn documents, not a captured run.

## What you will build

Three deliverables without spending money:

1. A diagram-level map of subscription, resource group, managed cluster, and the `MC_*` resource group Azure adds for nodes and load balancers.
2. A one-page Automatic versus Standard decision for Team A (greenfield) and Team B (custom VNet).
3. A verified CLI context: subscription ID, region, and empty resource group ready for part 40.

![Subscription contains a resource group; the resource group holds an AKS cluster and its node pools; kubectl still talks to the same Kubernetes API.](/diagrams/k8s-from-zero-39-aks-in-context/aks-azure-objects.svg)

![Automatic mode keeps defaults on; Standard mode leaves node pools and add-ons for you to configure.](/diagrams/k8s-from-zero-39-aks-in-context/automatic-vs-standard.svg)

## What stays the same

Workload objects are ordinary Kubernetes resources. The [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) still documents `apply`, `scale`, `rollout`, and `get`. Nothing about `Deployment` or `Service` fields changes when the API server moves to Azure.

| Concern | kind | AKS |
|---|---|---|
| API | `kubectl` to docker network | `kubectl` to regional FQDN |
| Nodes | kind worker container | Azure VM scale set |
| Control plane | You carried it | Azure manages it |
| Public HTTP apps | NodePort on localhost | LoadBalancer public IP (part 41) |

## Azure objects before `az aks create`

| Object | Role in AKS |
|---|---|
| Subscription | Billing boundary; quota for VM cores |
| Resource group | Holds the AKS cluster resource; you create and delete it |
| Region | Nodes and managed control plane footprint |
| Managed identity | Default path for cluster-to-Azure API calls |

When you create a cluster, AKS also creates a second group, the **node resource group**, named like `MC_myResourceGroup_myAKSCluster_eastus` by default. The [AKS FAQ](https://learn.microsoft.com/en-us/azure/aks/faq) says it holds the infrastructure behind the cluster: node VMs, virtual networking and storage. AKS deletes it when you delete the cluster, and the FAQ warns that modifying resources in it by hand is unsupported and will cause cluster operations to fail. You manage the cluster through **your** resource group; AKS manages what sits in `MC_*`.

![Run az login, then az account set before any aks command targets your subscription.](/diagrams/k8s-from-zero-39-aks-in-context/cli-login-flow.svg)

### Try it: sign in and pin a subscription

Install the [Azure CLI](https://learn.microsoft.com/en-us/cli/azure/install-azure-cli), then:

```bash rail=az-login-prep
az login
az account list -o table
az account set --subscription "<subscription-id-or-name>"
az account show --query "{name:name, id:id, tenantId:tenantId}" -o yaml
```

**Illustrative output:**

```yaml
name: Contoso Lab
id: aaaa0a0a-bb1b-cc2c-dd3d-eeeeee4e4e4e
tenantId: bbbb1b1b-cc2c-dd3d-ee4e-fffff1f1f1f1
```

Register the container provider if needed:

```bash rail=az-provider
az provider show --namespace Microsoft.ContainerService --query registrationState -o tsv
az provider register --namespace Microsoft.ContainerService
```

### Try it: resource group shell

Pick a region with quota for small VMs (Learn suggests checking **vCPU limits**):

```bash rail=az-group
az account list-locations -o table | head -n 8
az group create --name myAKSResourceGroup --location westus2 -o json
```

**Illustrative success fragment:**

```json
"properties": { "provisioningState": "Succeeded" }
```

## Automatic versus Standard in practice

Use the diagram and table together when you defend a choice in a design review.

| Question | Automatic | Standard |
|---|---|---|
| Node pools | NAP adds capacity from scheduling pressure | You declare pools, VM SKUs, zones |
| Kubernetes upgrades | `stable` channel preset | You pick `none`, `patch`, `stable`, or `rapid` (part 43) |
| OS image refresh | `NodeImage` channel preset | You configure node OS channel |
| Networking | Managed VNet with Azure CNI Overlay powered by Cilium; custom VNet optional | You choose; if you omit `--network-plugin` on `az aks create`, [that command now gives you Azure CNI Overlay](https://learn.microsoft.com/en-us/azure/aks/azure-cni-overlay) (part 42) |
| Kubernetes authorization | Azure RBAC for Kubernetes authorization, preconfigured | Local accounts by default; Microsoft Entra integration optional |
| Cluster management tier | Standard pricing tier, preconfigured | Free, Standard or Premium |

**Team A** ships a single HTTP API with no corporate network peer. Automatic keeps them inside Microsoft's recommended upgrade window without hiring a platform squad on day one.

**Team B** must attach to an existing hub VNet and use firewall rules on pod traffic. Standard plus explicit Azure CNI Overlay planning is the usual answer, because they already operate route tables and IP address management.

## How AKS maps to the Under the Hood arc

| Lesson topic | kind | AKS mental model |
|---|---|---|
| etcd (part 27) | Snapshot static Pod data dir | Managed; no customer etcd snapshots |
| Scheduler (part 28) | Pod on control plane | Same component, hidden |
| kubelet (part 30) | One per node | Labels include `kubernetes.azure.com/mode` |
| Drain (part 37) | Voluntary `kubectl drain` | Similar during node image upgrades (part 43) |

The hub pattern still holds: every path goes through **kube-apiserver**. Only machine ownership moves to Azure.

## Identity and RBAC (reference)

The [identity concepts](https://learn.microsoft.com/en-us/azure/aks/concepts-identity) page separates two questions that kind never asked:

- **Azure RBAC on Azure resources** decides who may run `az aks create`, scale a node pool or delete the resource group.
- **Kubernetes API authentication and authorization** decides who may `kubectl apply` inside the cluster. That can be Kubernetes RBAC (part 20), Kubernetes RBAC with Microsoft Entra integration, or Azure RBAC for Kubernetes authorization, which Automatic preconfigures.

The cluster itself also has an identity: a managed identity that AKS uses to call Azure APIs on your behalf, for example to create a load balancer for a `type: LoadBalancer` Service. You do not store a client secret in the cluster for that path.

Watch the **local accounts**. The same page describes them as a built-in cluster admin certificate that bypasses Entra ID, and recommends disabling them in production. The [local accounts guide](https://learn.microsoft.com/en-us/azure/aks/manage-local-accounts-managed-azure-ad) adds that they are enabled by default, and that even with RBAC or Entra integration, `az aks get-credentials --admin` remains "a non-auditable backdoor option" until you disable local accounts. A throwaway learning cluster can live with that; a shared one should not.

## Regional and quota pitfalls

Regions are independent quota islands. A SKU available in `eastus` may be constrained in `westus2`. Before part 40:

```bash rail=sku-check
az vm list-skus --location westus2 --size Standard_D2s_v3 --query "[0].name" -o tsv
```

**Illustrative line:** `Standard_D2s_v3` or empty if unavailable.

High availability across geography means **multiple clusters**, not stretching one control plane. Plan DR at the application layer.

## Try it: mode worksheet (no Azure required)

1. Read What is AKS for Automatic and Standard.
2. Write two sentences for Team A and Team B (introduced above).
3. List one cost driver finance will ask about (nodes, disks, load balancers, egress).

## When it goes wrong

- **Wrong subscription in `az account show`.** Deletes and creates hit the wrong billing boundary.
- **Quota denial on `az aks create`.** Request vCPU quota before retrying (part 40).
- **Assuming cluster management is always free.** What is AKS says Azure creates the control plane at no cost and you pay for nodes, but the [pricing tiers page](https://learn.microsoft.com/en-us/azure/aks/free-standard-pricing-tiers) adds Standard and Premium tiers for cluster management, with an uptime SLA the Free tier does not have. Automatic clusters are preconfigured with the Standard tier. Check the tier before you leave a cluster running.
- **Skipping provider registration.** `Microsoft.ContainerService` must be `Registered`.
- **Editing resources in `MC_*` by hand.** The FAQ calls this unsupported. Change node pools, load balancers and disks through `az aks` and Kubernetes objects instead.

## Cheat sheet

| Task | Command |
|---|---|
| Log in | `az login` |
| Pick subscription | `az account set --subscription <id>` |
| Confirm context | `az account show -o table` |
| List locations | `az account list-locations -o table` |
| Create resource group | `az group create --name <rg> --location <region>` |
| Provider state | `az provider show -n Microsoft.ContainerService` |

## Recap

- AKS is managed Kubernetes with **Automatic** or **Standard** modes; `kubectl` and workload APIs stay the same.
- Clusters live in a **resource group**; Azure adds an **`MC_*`** group for nodes and load balancers.
- Complete **Azure CLI login**, subscription selection, and resource group creation before part 40.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*

```rail
id: "az-login-prep"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "az login"
        text: "Sign in to Azure. The CLI opens a browser for interactive sign-in and stores a token for later commands."
      - token: "az account list"
        text: "List the subscriptions your account can see."
      - token: "-o table"
        text: "Print a compact table instead of the default JSON."
      - token: "az account set"
        text: "Choose the active subscription. Every later az command targets it."
      - token: "--subscription"
        text: "The subscription ID or name to make active."
      - token: "az account show"
        text: "Print the active subscription, so you can confirm it before you create anything."
      - token: "--query"
        text: "A JMESPath expression that keeps only the fields you name: here the subscription name, ID and tenant ID."
      - token: "-o yaml"
        text: "Print the result as YAML."
  - kind: "link"
    label: "Sign in with the Azure CLI"
    href: "https://learn.microsoft.com/en-us/cli/azure/authenticate-azure-cli"
```

```rail
id: "az-provider"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "az provider show"
        text: "Show one Azure resource provider for the active subscription."
      - token: "--namespace Microsoft.ContainerService"
        text: "The resource provider that serves AKS."
      - token: "--query registrationState"
        text: "Keep only the registration state: Registered, Registering or NotRegistered."
      - token: "-o tsv"
        text: "Print the bare value with no quotes, handy in scripts."
      - token: "az provider register"
        text: "Register the provider for this subscription. Registration can take a few minutes; rerun the show command to watch it."
```

```rail
id: "az-group"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "az account list-locations"
        text: "List the Azure regions available to the active subscription."
      - token: "head -n 8"
        text: "Show only the first 8 lines of the table."
      - token: "az group create"
        text: "Create a resource group, the container the AKS cluster resource will live in."
      - token: "--name myAKSResourceGroup"
        text: "The resource group name. It must be unique within your subscription."
      - token: "--location westus2"
        text: "The region where the resource group's metadata is stored. Use the region you plan to put the cluster in."
      - token: "-o json"
        text: "Print the created group as JSON. provisioningState should read Succeeded."
```

```rail
id: "sku-check"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az vm list-skus"
        text: "List virtual machine sizes. Without --all, sizes not available to your subscription are left out."
      - token: "--location westus2"
        text: "Check this region only."
      - token: "--size Standard_D2s_v3"
        text: "Filter by VM size name. The CLI accepts a partial name, so this can match more than one size."
      - token: "--query \"[0].name\""
        text: "Print the name of the first match, or nothing if the size is not offered to you there."
      - token: "-o tsv"
        text: "Print the bare value."
```
