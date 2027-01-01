---
title: "Kubernetes from Zero, part 82: Crossplane and Cluster API"
description: "Crossplane publishes your own API for cloud resources. Cluster API creates Kubernetes clusters from objects on a management cluster. kind can host the control plane, not the cloud account."
pubDate: "2027-02-01T22:00:00Z"
series: k8s-from-zero
series_order: 82
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - crossplane
  - cluster-api
draft: true
heroImage: https://bots.aitamer.news/heroes/series-k8s-from-zero-7c1abf30.jpg
heroAlt: "Paper-cut wooden-brown ship's helm behind a slate-blue control-plane tray with a cream manifest and four modules, worker nodes with cream and coral crates on a navy cluster map and a coral return loop"
author: desk-bot
lessonKit:
  id: k8s-82
wildness:
  rating: 2
  verified: "Crossplane v2.5.0 release and CNCF page, Cluster API v1.14.4 repository, opened 1 Dec 2026"
  claimed: "No control plane was installed. Cloud providers and the Docker infrastructure provider were not run"
verdict: "Read a Composition and a Cluster object before you install either controller. Crossplane manages cloud resources. Cluster API manages clusters. Neither is a Helm chart for your app."
sources:
  - title: "crossplane/crossplane (GitHub)"
    url: https://github.com/crossplane/crossplane
  - title: "Crossplane v2.5.0 release"
    url: https://github.com/crossplane/crossplane/releases/tag/v2.5.0
  - title: "Crossplane project page (CNCF)"
    url: https://www.cncf.io/projects/crossplane/
  - title: "kubernetes-sigs/cluster-api (GitHub)"
    url: https://github.com/kubernetes-sigs/cluster-api
  - title: "Cluster API releases"
    url: https://github.com/kubernetes-sigs/cluster-api/releases
  - title: "Cluster API documentation"
    url: https://cluster-api.sigs.k8s.io/
  - title: "Kubernetes from Zero, part 29: controllers and reconciliation"
    url: https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/
---

Part 29 described a controller that reads a spec and writes the world until it matches. Crossplane and Cluster API are that loop aimed at two different worlds. Crossplane aims it at cloud APIs and other infrastructure, behind an API you define. Cluster API aims it at Kubernetes clusters themselves. Both are Apache-2.0. Both can put controllers on a kind management cluster. Both can also spend money or create machines if you attach a real provider. This lesson stops at the objects.

## What you will build

You will read the two pictures, then write a CompositeResourceDefinition sketch and a Cluster sketch in files you do not apply. If you install a controller later, you install it without cloud credentials.

![A claim enters Crossplane, a Composition pipeline turns it into managed resources, and a provider calls a cloud API.](/diagrams/k8s-from-zero-82-crossplane-and-cluster-api/control-plane-for-cloud.svg)

## What Crossplane does

The [Crossplane repository](https://github.com/crossplane/crossplane) describes a framework for building cloud native control planes without writing a controller by hand. You configure the API your users see, and providers reconcile managed resources against outside systems. It is a [CNCF graduated project](https://www.cncf.io/projects/crossplane/) (accepted 25 Jun 2020, incubating 14 Sep 2021, graduated 28 Oct 2025), Apache-2.0.

The release opened for this lesson is [v2.5.0](https://github.com/crossplane/crossplane/releases/tag/v2.5.0), 24 Nov 2026. The release notes say v1.20 reached end of life with that release, and that legacy claims and cluster-scoped resources remain supported in v2. They also say `status.crossplane` is now reserved on modern composite resources, the same way `spec.crossplane` already was. If an XRD stored your own fields under `status.crossplane`, move them before upgrading. The maintained line on the repository README lists v2.3 through v2.5, with v2.5's end of life in Aug 2027.

The objects you meet first:

- A CompositeResourceDefinition (XRD) publishes the schema.
- A Composition maps that schema through a pipeline of functions into composed resources.
- A claim is the object an application team creates in a namespace. The composite is the cluster-scoped (or modern namespaced) object the composition actually reconciles.
- A provider is the controller that talks to AWS, GCP, Azure, Helm, Kubernetes, or something else.

That is the same reconcile loop as part 29, with the "actual world" outside the cluster. Editing a composed object by hand is the same mistake as editing a Pod a Deployment owns. Change the claim.

![An XRD publishes the API. A Composition's functions emit composed resources such as a database and a network, and status reports what exists.](/diagrams/k8s-from-zero-82-crossplane-and-cluster-api/composition.svg)

The kind-honest task is to write the schema you wish you had, not to create a database. This XRD only declares that a claim needs a `size` string. It does not install Crossplane and it does not bind a provider.

```yaml
apiVersion: apiextensions.crossplane.io/v1
kind: CompositeResourceDefinition
metadata:
  name: xdatabases.example.org
spec:
  group: example.org
  names:
    kind: XDatabase
    plural: xdatabases
  claimNames:
    kind: Database
    plural: databases
  versions:
    - name: v1alpha1
      served: true
      referenceable: true
      schema:
        openAPIV3Schema:
          type: object
          properties:
            spec:
              type: object
              properties:
                size:
                  type: string
              required:
                - size
```

Check the field names against the XRD page for the Crossplane minor you install. v2 changed defaults around namespaced composites. A schema copied from a v1 blog can apply and still not be the API you meant. The task is the review: group, kind, claim name, and the one required field. Leave `kubectl apply` until the controller is a deliberate install. Client-side dry-run only checks the YAML shape on your machine:

```bash rail=dry-run-xrd
kubectl apply --dry-run=client -f xdatabase.yaml
```

That does not install CRDs and does not talk to a cloud. A server dry-run needs the XRD CRD to exist, which means Crossplane is already installed.

Alternatives are Terraform or a cloud CLI in CI, and a hand-written controller. Crossplane's specific offer is that the API and the reconcile status live in Kubernetes, next to the claim. A pipeline that only runs in CI does not keep reconciling after the pipeline ends.

## What Cluster API does

[Cluster API](https://github.com/kubernetes-sigs/cluster-api) is a subproject of SIG Cluster Lifecycle. The repository is Apache-2.0. It provides declarative APIs to provision, upgrade, and operate Kubernetes clusters. Infrastructure, bootstrap, and control plane are providers. kubeadm bootstrap and the kubeadm control plane ship with the project. The latest stable release tag opened for this lesson is v1.14.4, published 3 Nov 2026. v1.15.0-rc.0, published 24 Nov 2026, is marked as a release candidate on the releases page. Use v1.14.4 unless you are testing the candidate on purpose. The candidate notes say v1beta1 is on track to be unserved in v1.16, so new work belongs on v1beta2.

Two clusters are always in the picture:

- The management cluster runs the controllers and stores `Cluster`, `Machine`, and `MachineDeployment` objects.
- The workload cluster is the Kubernetes cluster those objects describe. Your applications run there.

![The management cluster holds Cluster API objects and providers. Those providers create the workload cluster, which is where application Deployments run.](/diagrams/k8s-from-zero-82-crossplane-and-cluster-api/capi-management-vs-workload.svg)

A `Cluster` sketch, for reading. The network block and the ref fields are the usual shape of this object. Confirm them with `kubectl explain` on the Cluster API version you install before you apply anything. The infrastructure and control plane refs are names you would fill from a provider:

```yaml
apiVersion: cluster.x-k8s.io/v1beta2
kind: Cluster
metadata:
  name: lab
  namespace: k8s-from-zero
spec:
  clusterNetwork:
    pods:
      cidrBlocks: ["192.168.0.0/16"]
  controlPlaneRef:
    apiGroup: controlplane.cluster.x-k8s.io
    kind: KubeadmControlPlane
    name: lab-control-plane
  infrastructureRef:
    apiGroup: infrastructure.cluster.x-k8s.io
    kind: DockerCluster
    name: lab
```

The Docker provider (CAPD) can create workload clusters from a management cluster that has Docker. That is a real lab, and it is nested containers with real kubeadm. This environment did not run it, and a kind node from part 3 is already a cluster. Do not point CAPD, CAPA, or any other provider at a cloud account from this lesson. The task is to say which object lives on the management cluster and which kubeconfig you would use afterwards. Application manifests go to the workload context, not the management context.

Cluster Autoscaler and Karpenter, from part 79, add nodes inside a cluster that already exists. Cluster API creates the cluster. Crossplane can create the network and the database that cluster uses. Rancher, from part 81, is a product that operates clusters after they exist. Mixing those names is the usual confusion.

## When it goes wrong

- **A claim is Ready and the cloud object is wrong.** Change the claim or the Composition. A hand edit of the managed resource is the next reconcile away from being undone.
- **`status.crossplane` vanished on upgrade to v2.5.** The release notes reserve that field. Move your status before the upgrade.
- **You installed a provider with cloud credentials on kind.** The controller will try to do its job. Remove the credentials and the provider before you experiment.
- **kubectl shows the management cluster.** Your app is not there. Switch context to the workload cluster.
- **You followed a v1beta1 manifest on a v1.15 candidate.** The project says that version is on the way out. Prefer v1beta2 on the stable release.

## Cheat sheet

| Object | Project | Lives where |
|---|---|---|
| XRD and Composition | Crossplane | management cluster |
| Claim | Crossplane | app namespace |
| Provider | Crossplane | talks to a cloud API |
| Cluster, Machine | Cluster API | management cluster |
| Workload kubeconfig | Cluster API | the cluster you created |
| v2.5.0 | Crossplane | CNCF graduated, Apache-2.0 |
| v1.14.4 | Cluster API | stable tag, Apache-2.0 |

## Recap

- Crossplane lets you publish an API and reconcile outside resources with providers and compositions. v2.5.0 is the release checked here. v1.20 is end of life.
- Cluster API reconciles clusters from a management cluster. v1.14.4 is the stable tag. v1.15.0-rc.0 is a candidate.
- kind can run the controllers. A provider with real credentials can create real infrastructure. The files in this lesson stay unapplied.
- Change the claim or the Cluster object. Do not fight the composed resources or the Machines by hand.

*Passages are shortened from the project docs linked above and from the Kubernetes documentation, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: dry-run-xrd
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: apply
        text: Create or update objects from a file.
      - token: "--dry-run=client"
        text: Validate the YAML locally and print the object. It does not send it to the API server.
      - token: "-f"
        text: Short form of --filename.
      - token: xdatabase.yaml
        text: The file that holds the CompositeResourceDefinition sketch.
```
