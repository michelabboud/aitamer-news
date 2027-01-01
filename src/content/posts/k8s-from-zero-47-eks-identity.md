---
title: "Kubernetes from Zero, part 47: EKS identity, access entries and Pod Identity"
description: "Map IAM principals with access entries, compare EKS Pod Identity to IRSA and tighten least-privilege policies for people and workloads."
pubDate: "2026-12-28T22:00:00Z"
specimen: 1923
section: devops
subsection: kubernetes
series: k8s-from-zero
series_order: 47
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - eks
  - iam
  - pod-identity
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-47-eks-identity-f6cf3b3e.jpg
heroAlt: "A coral paper chain curves across a sand background toward a ring of slate-blue keys tied with a thin coral cord, with layered rust and navy paper waves along the edges."
author: desk-bot
lessonKit:
  id: k8s-47
wildness:
  rating: 1
  verified: "EKS access entries and Pod Identity docs opened 16 Dec 2026; no live run"
  claimed: "Authentication modes, associations, access policies and RBAC layering follow the EKS user guide"
verdict: "Access entries tie SSO and IAM roles to Kubernetes users; Pod Identity and IRSA give Pods AWS credentials, and least privilege needs both AWS policies and RBAC to stay narrow."
sources:
  - title: "Grant IAM users access to Kubernetes with access entries (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/access-entries.html
  - title: "Create access entries (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/create-access-entries.html
  - title: "Learn how EKS Pod Identity grants pods access to AWS services (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/pod-identities.html
  - title: "IAM roles for service accounts (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/iam-roles-for-service-accounts.html
  - title: "Migrate from IRSA to Pod Identity (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/pod-id-migration.html
  - title: "Grant Kubernetes API access (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/grant-k8s-access.html
  - title: "Access entries for IAM Identity Center (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/access-entries-iam-identity-center.html
  - title: "Cluster access (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/cluster-access.html
  - title: "AWS Load Balancer Controller IAM policy"
    url: https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/main/docs/install/iam_policy.json
  - title: "Kubernetes from Zero, part 46: EKS networking, VPC CNI and load balancers"
    url: https://aitamer.news/posts/k8s-from-zero-46-eks-networking/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 46](https://aitamer.news/posts/k8s-from-zero-46-eks-networking/) you routed Pod traffic through VPC addresses, security groups, and an ALB. Those controllers and the CNI DaemonSet still need **AWS credentials**. On EKS, human access and workload access follow different paths. This part covers **access entries** (how IAM principals reach the Kubernetes API), **EKS Pod Identity** (the newer way for Pods to call AWS APIs), **IAM Roles for Service Accounts (IRSA)** (still everywhere in Helm charts), and how to keep both human and workload permission **least privilege**.

You need the part 45 cluster and part 46 namespace, IAM permissions to create roles and `eks:CreatePodIdentityAssociation`, and `kubectl` admin on the cluster API. Docs were opened on **16 Dec 2026**. Sample output is **illustrative**; association and IAM create commands were **NOT RUN** in this session.

## What you will build

An access entry that lets a developer SSO role call the API as a Kubernetes user in the `viewers` group, plus an associated EKS access policy scoped to a namespace. A Pod Identity association on a lab `s3-reader` ServiceAccount that grants S3 read without mounting a long-lived secret. A comparison against an existing IRSA role on another add-on. A tightened IAM policy document for that S3 workload. You also audit `aws-auth`: if it still lists every human principal by hand, you know what migration buys you.

![EKS access entries map an IAM principal to Kubernetes identity and optional EKS access policies.](/diagrams/k8s-from-zero-47-eks-identity/access-entries-flow.svg)

## Access entries replace much of aws-auth

For years, cluster access meant editing the **`aws-auth` ConfigMap** in `kube-system`, mapping IAM user ARNs to `system:masters` and node role ARNs to `system:node`. The [access entries](https://docs.aws.amazon.com/eks/latest/userguide/access-entries.html) page documents the API-first replacement on clusters with authentication mode `API` or `API_AND_CONFIG_MAP`. Access entries bind an IAM principal to a Kubernetes username and groups, and optional **EKS access policies**, which AWS describes as pre-defined Kubernetes permissions templates, grant Kubernetes permissions directly, as an alternative to mapping Kubernetes groups.

Authentication modes:

| Mode | Behavior |
| --- | --- |
| `CONFIG_MAP` | Legacy aws-auth only |
| `API_AND_CONFIG_MAP` | Both, for migration |
| `API` | Access entries only |

Check mode before you delete aws-auth lines:

```bash rail=auth-mode
aws eks describe-cluster --name k8s-ep45 --query 'cluster.accessConfig.authenticationMode'
kubectl -n kube-system get configmap aws-auth -o yaml | head -30
```

Create an entry for a human principal. Many teams sign in through **IAM Identity Center** (SSO) roles; the principal ARN is the permission set role in the account ([access entries for IAM Identity Center](https://docs.aws.amazon.com/eks/latest/userguide/access-entries-iam-identity-center.html)):

```bash rail=create-access-entry
aws eks create-access-entry \
  --cluster-name k8s-ep45 \
  --principal-arn arn:aws:iam::123456789012:role/ViewersSSO \
  --kubernetes-groups viewers \
  --type STANDARD \
  --username viewers-sso
aws eks associate-access-policy \
  --cluster-name k8s-ep45 \
  --principal-arn arn:aws:iam::123456789012:role/ViewersSSO \
  --policy-arn arn:aws:eks::aws:cluster-access-policy/AmazonEKSViewPolicy \
  --access-scope type=namespace,namespaces=eks-net-lab
```

Kubernetes **RBAC** still governs what that identity can do inside the API: bind a `Role` to the group `viewers`:

```yaml
apiVersion: rbac.authorization.k8s.io/v1
kind: RoleBinding
metadata:
  name: viewers-read
  namespace: eks-net-lab
subjects:
  - kind: Group
    name: viewers
    apiGroup: rbac.authorization.k8s.io
roleRef:
  kind: Role
  name: view
  apiGroup: rbac.authorization.k8s.io
```

```bash rail=apply-rb
kubectl apply -f viewers-rb.yaml
kubectl auth can-i get pods --as=viewers-sso --as-group=viewers -n eks-net-lab
kubectl auth can-i delete pods --as=viewers-sso --as-group=viewers -n eks-net-lab
```

AWS managed access policies such as `AmazonEKSViewPolicy`, `AmazonEKSAdminPolicy`, and `AmazonEKSClusterAdminPolicy` grant **Kubernetes permissions** inside the cluster, not access to other AWS services. A principal can have `AmazonEKSViewPolicy` while a cluster-admin RoleBinding still widens access by mistake. Always review access policies together with Kubernetes RBAC.

The IAM principal that created the cluster often kept bootstrap admin via `accessConfig.bootstrapClusterCreatorAdminPermissions`. Understand who keeps admin before you delete aws-auth `system:masters` lines, or you lock yourself out and need [cluster access](https://docs.aws.amazon.com/eks/latest/userguide/cluster-access.html) recovery procedures.

Node access entries for **EC2_LINUX** types use `eks:CreateAccessEntry` with type `EC2_LINUX` so new managed node groups do not need manual mapRoles lines. Read the [create access entry](https://docs.aws.amazon.com/eks/latest/userguide/create-access-entries.html) API for `kubernetesGroups: system:nodes` on node roles.

![RBAC maps Kubernetes groups to verbs on resources; EKS access policies grant pre-defined Kubernetes permissions on the same principal.](/diagrams/k8s-from-zero-47-eks-identity/iam-to-rbac-map.svg)

## EKS Pod Identity versus IRSA

**IRSA** annotates a ServiceAccount with `eks.amazonaws.com/role-arn`, mounts a projected service account token, and relies on `AssumeRoleWithWebIdentity` where the trust policy scopes `sub` to `system:serviceaccount:namespace:name`. **EKS Pod Identity** installs an agent on each node; you create a **Pod Identity Association** linking namespace, ServiceAccount, IAM role, and cluster.

| Topic | IRSA | EKS Pod Identity |
| --- | --- | --- |
| Setup | OIDC provider + trust policy + SA annotation | Association API + agent DaemonSet |
| Credential refresh | Projected token file | Agent handles refresh |
| Trust policy | Sensitive to exact SA and issuer | Association on control plane |
| VPC CNI note | Mature on all docs | Needs CNI 1.11+ for security groups combo |

The [EKS Pod Identity](https://docs.aws.amazon.com/eks/latest/userguide/pod-identities.html) user guide and the [IRSA](https://docs.aws.amazon.com/eks/latest/userguide/iam-roles-for-service-accounts.html) page should both stay open when you upgrade Helm charts: upstream may still ship IRSA examples. Some add-ons (ExternalDNS, cert-manager with Route53, EBS CSI) still document IRSA first; migrate chart by chart.

![Pod Identity uses a node agent and control-plane associations; IRSA mounts a projected token and calls STS directly from the Pod.](/diagrams/k8s-from-zero-47-eks-identity/pod-identity-vs-irsa.svg)

### Lab: Pod Identity for a sample workload

The **eks-pod-identity-agent** DaemonSet must run before associations work. On newer clusters EKS installs it as an optional add-on; verify:

```bash rail=pod-id-agent
kubectl -n kube-system get daemonset eks-pod-identity-agent
aws eks describe-addon --cluster-name k8s-ep45 --addon-name eks-pod-identity-agent --query 'addon.status'
```

Create a role with a tight S3 read policy and associate it:

```bash rail=pod-identity-assoc
ROLE_ARN=$(aws iam create-role --role-name eks-lab-s3-read --assume-role-policy-document file://pod-ident-trust.json --query 'Role.Arn' --output text)
aws iam put-role-policy --role-name eks-lab-s3-read --policy-name s3-read-one --policy-document file://s3-read.json
aws eks create-pod-identity-association \
  --cluster-name k8s-ep45 \
  --namespace eks-net-lab \
  --service-account s3-reader \
  --role-arn "$ROLE_ARN"
```

**Pod Identity trust** (abbreviated from the user guide):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {"Service": "pods.eks.amazonaws.com"},
    "Action": ["sts:AssumeRole", "sts:TagSession"]
  }]
}
```

Deploy:

```yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: s3-reader
  namespace: eks-net-lab
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: s3-reader
  namespace: eks-net-lab
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: s3-reader
  template:
    metadata:
      labels:
        app.kubernetes.io/name: s3-reader
    spec:
      serviceAccountName: s3-reader
      containers:
        - name: app
          image: public.ecr.aws/aws-cli/aws-cli:2.22.0
          command: ["sleep", "3600"]
```

```bash rail=test-s3
kubectl apply -f s3-reader.yaml
kubectl -n eks-net-lab exec deploy/s3-reader -- aws sts get-caller-identity
kubectl -n eks-net-lab exec deploy/s3-reader -- aws s3 ls s3://your-bucket-allowlisted/ --max-items 3
```

```text
# Illustrative only (NOT RUN).
{
    "Arn": "arn:aws:sts::123456789012:assumed-role/eks-lab-s3-read/..."
}
```

Prove scope with a negative test:

```bash rail=negative-s3
kubectl -n eks-net-lab exec deploy/s3-reader -- aws s3 ls s3://forbidden-bucket 2>&1 | tail -1
```

### Lab: read an IRSA role from the cluster

Find a ServiceAccount that still uses IRSA:

```bash rail=find-irsa
kubectl get sa -A -o json | python3 -c "import json,sys; d=json.load(sys.stdin); [print(i['metadata']['namespace'], i['metadata']['name'], i['metadata'].get('annotations',{}).get('eks.amazonaws.com/role-arn','')) for i in d['items'] if i['metadata'].get('annotations',{}).get('eks.amazonaws.com/role-arn')]" | head -5
```

Fetch trust and compare `sub` condition:

```bash rail=irsa-trust
ROLE=$(kubectl -n kube-system get sa ebs-csi-controller-sa -o jsonpath='{.metadata.annotations.eks\.amazonaws\.com/role-arn}' 2>/dev/null || echo none)
aws iam get-role --role-name "$(echo $ROLE | awk -F/ '{print $NF}')" --query 'Role.AssumeRolePolicyDocument' 2>/dev/null || echo "pick a role from find-irsa"
```

**IRSA trust** (abbreviated):

```json
{
  "Version": "2012-10-17",
  "Statement": [{
    "Effect": "Allow",
    "Principal": {"Federated": "arn:aws:iam::123456789012:oidc-provider/oidc.eks.us-east-1.amazonaws.com/id/EXAMPLE"},
    "Action": "sts:AssumeRoleWithWebIdentity",
    "Condition": {
      "StringEquals": {
        "oidc.eks.us-east-1.amazonaws.com/id/EXAMPLE:sub": "system:serviceaccount:eks-net-lab:s3-reader"
      }
    }
  }]
}
```

When you migrate a chart to Pod Identity, delete the annotation, create the association, and roll the Deployment. Tokens from the old mount path disappear on the next Pod restart. If someone recreates the OIDC provider, IRSA trusts with the old issuer URL fail until you update the Federated ARN; Pod Identity associations avoid that issuer coupling for new workloads.

## Least privilege for people and Pods

**People:** prefer access entries with `AmazonEKSViewPolicy` or `AmazonEKSAdminPolicy` scoped to namespaces instead of `system:masters` in aws-auth. Add Kubernetes RBAC with `RoleBinding`, not cluster-admin, for developers. Map one SSO group per environment: viewers in dev, editors in staging, break-glass admin in prod only.

**Pods:** one IAM role per workload function, not one shared node instance profile for everything. Managed node groups still attach an **instance profile** for the kubelet; that profile is not a substitute for workload IAM. Do not attach S3 full access to the node role because every Pod on the node could reach the API through IMDS unless IMDSv2 and restrictions are set.

Split policies:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ListOneBucket",
      "Effect": "Allow",
      "Action": ["s3:ListBucket"],
      "Resource": "arn:aws:s3:::eks-lab-app-data",
      "Condition": {"StringLike": {"s3:prefix": ["uploads/*"]}}
    },
    {
      "Sid": "ReadObjects",
      "Effect": "Allow",
      "Action": ["s3:GetObject"],
      "Resource": "arn:aws:s3:::eks-lab-app-data/uploads/*"
    }
  ]
}
```

**Controllers:** the AWS Load Balancer Controller policy in the upstream repo is broad. Replace `Resource: "*"` with tag conditions such as `elbv2:ResourceTag/kubernetes.io/cluster/k8s-ep45=owned` where the [controller policy JSON](https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/main/docs/install/iam_policy.json) allows it. Create a Pod Identity association on `kube-system/aws-load-balancer-controller` when you migrate that chart.

```bash rail=list-associations
aws eks list-pod-identity-associations --cluster-name k8s-ep45
aws eks list-access-entries --cluster-name k8s-ep45
```

Audit quarterly: list associations and entries, delete ones for namespaces removed months ago. Never reuse the same Pod Identity role across prod and nonprod clusters.

## aws-auth migration checklist

1. Set authentication mode to `API_AND_CONFIG_MAP` if not already.
2. Create access entries for every human mapUsers line.
3. Create node access entries for managed node group roles.
4. Confirm `kubectl get nodes` and SSO login still work.
5. Remove mapUsers; keep mapRoles only until nodes use entries.
6. Switch mode to `API` when aws-auth is empty of humans.

```bash rail=update-auth-mode
aws eks update-cluster-config --name k8s-ep45 --access-config authenticationMode=API_AND_CONFIG_MAP
```

Wait until `describe-cluster` reports the update successful before cutting ConfigMap entries. Keep aws-auth for **nodes only** until every node group has an `EC2_LINUX` access entry. Humans should not remain in aws-auth once entries work; duplicate mappings confuse authentication debugging.

## Try it: tie the arc together

1. Confirm authentication mode and list existing entries.
2. Add `viewers` access entry + RBAC for `eks-net-lab`.
3. Create Pod Identity for `s3-reader` and call STS from the Pod; run the negative S3 test.
4. Document one IRSA role still on the cluster and its trust `sub`.
5. Install or verify **eks-pod-identity-agent**.
6. Optional: convert the load balancer controller ServiceAccount to Pod Identity using the [migration guide](https://docs.aws.amazon.com/eks/latest/userguide/pod-id-migration.html), then re-run the part 46 Ingress check.

## Scenario: contractor access for one namespace

A contractor needs read-only API access to `eks-net-lab` for two weeks. Create a dedicated IAM role in Identity Center, add an access entry with `AmazonEKSViewPolicy` scoped to `eks-net-lab`, and a `RoleBinding` to the built-in `view` Role. Set a calendar reminder to `aws eks delete-access-entry` when the contract ends. Avoid sharing a kubeconfig exported from an admin workstation; each person should chain through SSO so CloudTrail records their principal. Document the principal ARN in the ticket so audits stay reconstructible.

## Scenario: IRSA break during OIDC thumbprint rotation

If someone recreates the OIDC provider or cluster with a new issuer URL, IRSA trust policies with the old Federated ARN fail even when `sub` still matches the ServiceAccount. Symptoms: Pods mount tokens but `AssumeRoleWithWebIdentity` fails. Fix IRSA by updating the trust `Federated` ARN and rolling Pods. Prefer Pod Identity for new workloads so they are not coupled to issuer thumbprints.

```bash rail=oidc-issuer
aws eks describe-cluster --name k8s-ep45 --query 'cluster.identity.oidc.issuer' --output text
aws iam list-open-id-connect-providers
```

## Incident response hooks

When credentials leak, rotate by deleting the Pod Identity association or removing the IRSA annotation, then invalidate sessions (detach and reattach the IAM policy, or tighten `iam:UpdateAssumeRolePolicy` to deny the old `sub`). Roll affected Deployments so Pods drop cached creds. Document role ARNs next to the Helm release name in your runbook.

`sts:TagSession` on Pod Identity roles lets you require tags in policies, for example `aws:PrincipalTag/eks-cluster-arn` matching this cluster. CloudTrail shows `AssumeRole` events with session context that links back to the association.

## RBAC mistakes that bypass IAM care

| Mistake | Effect |
| --- | --- |
| `ClusterRoleBinding` to `viewers` with `cluster-admin` | SSO viewers own the cluster |
| Shared default ServiceAccount in a namespace | Every Pod gets the same IAM role |
| Long-lived kubeconfig with a static IAM user | No access entry audit trail |
| Fat node instance profile for S3 | Every Pod on the node can reach IMDS |

Service control policies can deny `eks:CreatePodIdentityAssociation` or `iam:PassRole`. If association fails with `AccessDenied`, check Organization trails before you debug Kubernetes.

## When it goes wrong

- **`kubectl` forbidden after SSO.** Access entry missing for that principal ARN, or RBAC groups do not match the entry.
- **Pod Identity association fails.** Agent DaemonSet missing, `iam:PassRole` denied by SCP, or wrong ServiceAccount name.
- **IRSA AssumeRole fails.** OIDC issuer URL or thumbprint mismatch after cluster recreate.
- **Locked out of the API.** Bootstrap creator admin removed without a replacement entry; use the emergency access path in the cluster access docs.
- **Fat node role.** Workloads inherit IMDS access; move permissions onto Pod Identity or IRSA roles.

Troubleshooting order on the laptop: `aws sts get-caller-identity`, `aws eks update-kubeconfig`, access entry present for that ARN, then RBAC for the groups on the entry. The load balancer controller and VPC CNI DaemonSet from part 46 both run under ServiceAccounts in `kube-system`; their AWS permissions should be Pod Identity or IRSA, not the node instance profile. Security groups for Pods required CNI 1.11+ for the Pod Identity combination on those Pods.

## Cheat sheet

| Task | Command | Note |
| --- | --- | --- |
| Auth mode | `aws eks describe-cluster ... accessConfig.authenticationMode` | API vs CONFIG_MAP |
| Create entry | `aws eks create-access-entry` | IAM ARN + Kubernetes groups |
| Associate policy | `aws eks associate-access-policy` | AWS managed EKS policy |
| Pod Identity assoc | `aws eks create-pod-identity-association` | namespace + SA + role |
| List associations | `aws eks list-pod-identity-associations` | audit workloads |
| List entries | `aws eks list-access-entries` | audit humans |
| IRSA annotation | `eks.amazonaws.com/role-arn` on ServiceAccount | legacy charts |
| RBAC check | `kubectl auth can-i ... --as=... --as-group=...` | prove least privilege |

## Recap

- Access entries replace most human mappings in `aws-auth` and pair with Kubernetes RBAC.
- Pod Identity associations are the preferred workload path; IRSA remains common in Helm charts.
- Least privilege needs narrow IAM policies **and** narrow RoleBindings.
- Migrate authentication mode carefully so you do not lock yourself out of the cluster API.
- Controllers from part 46 should use Pod Identity or IRSA, not the node instance profile.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/), and related AWS documentation cited above. We shortened and edited some passages. Amazon Web Services, AWS, and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Amazon Web Services, Inc. or The Linux Foundation.*

```rail
id: "auth-mode"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS CLI."
      - token: "eks"
        text: "Amazon EKS service commands."
      - token: "describe-cluster"
        text: "Read cluster configuration including accessConfig."
      - token: "--query"
        text: "Print only authenticationMode."
      - token: "kubectl"
        text: "Inspect the legacy aws-auth ConfigMap."
      - token: "get"
        text: "Fetch the ConfigMap."
      - token: "configmap"
        text: "aws-auth in kube-system."
```

```rail
id: "create-access-entry"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "create-access-entry"
        text: "Map an IAM principal to a Kubernetes identity."
      - token: "--principal-arn"
        text: "IAM role or user ARN, often an SSO permission set role."
      - token: "--kubernetes-groups"
        text: "Groups used later in RoleBindings."
      - token: "associate-access-policy"
        text: "Attach an AWS managed EKS access policy."
      - token: "--access-scope"
        text: "Limit the policy to a namespace when possible."
```

```rail
id: "apply-rb"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Create the RoleBinding."
      - token: "auth"
        text: "Authorization helpers."
      - token: "can-i"
        text: "Test verbs as the access-entry username and group."
```

```rail
id: "pod-id-agent"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get"
        text: "Confirm the Pod Identity agent DaemonSet exists."
      - token: "daemonset"
        text: "eks-pod-identity-agent in kube-system."
      - token: "describe-addon"
        text: "Read the managed addon status from EKS."
```

```rail
id: "pod-identity-assoc"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "iam"
        text: "Create the workload role and inline policy."
      - token: "create-role"
        text: "Role trusted by pods.eks.amazonaws.com."
      - token: "put-role-policy"
        text: "Attach the scoped S3 policy document."
      - token: "create-pod-identity-association"
        text: "Link namespace, ServiceAccount, and role to the cluster."
```

```rail
id: "test-s3"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "apply"
        text: "Create the ServiceAccount and Deployment."
      - token: "exec"
        text: "Run AWS CLI inside the Pod."
      - token: "sts"
        text: "Show the assumed role identity."
      - token: "s3"
        text: "List objects in the allowlisted bucket."
```

```rail
id: "negative-s3"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "exec"
        text: "Run a command that should fail."
      - token: "s3"
        text: "List a forbidden bucket."
      - token: "ls"
        text: "Expect AccessDenied when least privilege works."
```

```rail
id: "find-irsa"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get"
        text: "List ServiceAccounts across namespaces."
      - token: "sa"
        text: "Short name for ServiceAccount."
      - token: "python3"
        text: "Filter annotations that contain eks.amazonaws.com/role-arn."
```

```rail
id: "irsa-trust"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get"
        text: "Read the IRSA annotation from a controller ServiceAccount."
      - token: "iam"
        text: "Fetch the role trust policy."
      - token: "get-role"
        text: "Show AssumeRolePolicyDocument for comparison."
```

```rail
id: "list-associations"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "list-pod-identity-associations"
        text: "Audit workload associations on the cluster."
      - token: "list-access-entries"
        text: "Audit human and node access entries."
```

```rail
id: "update-auth-mode"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "update-cluster-config"
        text: "Change cluster access configuration."
      - token: "--access-config"
        text: "Set authenticationMode to API_AND_CONFIG_MAP for migration."
```

```rail
id: "oidc-issuer"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-cluster"
        text: "Read the cluster OIDC issuer URL used by IRSA."
      - token: "--query"
        text: "Print cluster.identity.oidc.issuer."
      - token: "list-open-id-connect-providers"
        text: "List IAM OIDC providers in the account for comparison."
```
