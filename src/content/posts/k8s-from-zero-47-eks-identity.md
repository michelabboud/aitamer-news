---
title: "Kubernetes from Zero, part 47: EKS identity, access entries and Pod Identity"
description: "Map IAM principals with access entries, compare EKS Pod Identity to IRSA and tighten least-privilege policies for people and workloads."
pubDate: "2026-12-28T22:00:00Z"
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
heroAlt: "Two cream paper badge counters compare a coral SSO turnstile and a teal service account kiosk, while navy paper keys hang on labeled hooks between slate RBAC gates."
author: desk-bot
lessonKit:
  id: k8s-47
wildness:
  rating: 1
  verified: Amazon EKS User Guide sections on access entries and Pod Identity cross-checked on 28 Nov 2026.
  claimed: Authentication modes, associations and RBAC layering follow the EKS user guide.
verdict: Access entries tie SSO and IAM roles to Kubernetes users; Pod Identity and IRSA give Pods AWS credentials, and least privilege needs both AWS policies and RBAC to stay narrow.
sources:
  - title: Grant IAM users access to Kubernetes with access entries (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/access-entries.html
  - title: Create access entries (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/create-access-entries.html
  - title: Learn how EKS Pod Identity grants pods access to AWS services (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/pod-identities.html
  - title: IAM roles for service accounts (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/iam-roles-for-service-accounts.html
  - title: Migrate from IRSA to Pod Identity (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/pod-id-migration.html
  - title: Grant Kubernetes API access (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/grant-k8s-access.html
  - title: "Kubernetes from Zero, part 46: EKS networking"
    url: https://aitamer.news/posts/k8s-from-zero-46-eks-networking/
  - title: kubectl reference (Kubernetes documentation)
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: Access entries for IAM Identity Center (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/access-entries-iam-identity-center.html
  - title: Cluster access (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/cluster-access.html
  - title: Amazon EKS User Guide
    url: https://docs.aws.amazon.com/eks/latest/userguide/
  - title: AWS Load Balancer Controller IAM policy
    url: https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/main/docs/install/iam_policy.json
---

In [part 46](https://aitamer.news/posts/k8s-from-zero-46-eks-networking/) you routed Pod traffic through VPC addresses, security groups and an ALB. Those controllers and the CNI DaemonSet still need **AWS credentials**. On EKS, human access and workload access follow different paths. This part covers **access entries** (how IAM principals reach the Kubernetes API), **EKS Pod Identity** (the newer way for Pods to call AWS APIs), **IAM Roles for Service Accounts (IRSA)** (still everywhere in Helm charts), and how to keep both human and workload permission **least privilege**. By the end you map an IAM role to a Kubernetes user, wire Pod Identity for the AWS Load Balancer Controller, read an existing IRSA TrustPolicy, and split a fat policy into scoped statements. You need the part 45 cluster and part 46 namespace, IAM permissions to create roles and `eks:CreatePodIdentityAssociation`, and `kubectl` admin on the cluster API.

## What you will build

An access entry that lets a developer SSO role call the API as a Kubernetes user in the `viewers` group, plus an associated access policy of type `AmazonEKSServiceAdminPolicy` or a narrower AWS managed policy on the entry. A Pod Identity association on the `aws-load-balancer-controller` ServiceAccount (or a lab `app` ServiceAccount) that grants ELB create permissions without mounting a long-lived secret. A comparison chart against an existing IRSA role on another add-on. A tightened IAM policy document you attach to a new role for an S3 read-only workload. You also audit `aws-auth` ConfigMap: if it still lists every node IAM role by hand, you know what migration buys you.

![EKS access entries map an IAM principal to Kubernetes identity and optional EKS access policies.](/diagrams/k8s-from-zero-47-eks-identity/access-entries-flow.svg)

## Access entries replace much of aws-auth

For years, cluster access meant editing the **`aws-auth` ConfigMap** in `kube-system`, mapping IAM user ARNs to `system:masters` and node role ARNs to `system:node`. The [access entries](https://docs.aws.amazon.com/eks/latest/userguide/access-entries.html) page documents the API-first replacement on clusters with authentication mode `API` or `API_AND_CONFIG_MAP`. Access entries bind an IAM principal to a Kubernetes username and groups, and optional **EKS access policies** scope what AWS APIs that principal may call through the EKS service (distinct from in-cluster RBAC).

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

Create an entry for a human principal:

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

Kubernetes **RBAC** still governs what that identity can do inside the API: bind a `ClusterRole` or `Role` to the group `viewers`:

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
```

The aws-auth ConfigMap can shrink to node entries only while you migrate. Node access entries for **EC2_LINUX** types use `eks:CreateAccessEntry` with type `EC2_LINUX` so new managed node groups do not need manual mapRoles lines. Read the [create access entry](https://docs.aws.amazon.com/eks/latest/userguide/create-access-entries.html) API for `kubernetesGroups: system:nodes` on node roles.

![RBAC maps Kubernetes groups to verbs on resources; access policies add an AWS-layer scope on the same principal.](/diagrams/k8s-from-zero-47-eks-identity/iam-to-rbac-map.svg)

## EKS Pod Identity versus IRSA

**IRSA** annotates a ServiceAccount with `eks.amazonaws.com/role-arn`, mounts a projected service account token, and relies on `AssumeRoleWithWebIdentity` where the trust policy scopes `sub` to `system:serviceaccount:namespace:name`. **EKS Pod Identity** installs an agent on each node; you create a **Pod Identity Association** linking namespace, ServiceAccount, IAM role, and cluster.

| Topic | IRSA | EKS Pod Identity |
| --- | --- | --- |
| Setup | OIDC provider + trust policy + SA annotation | Association API + agent DaemonSet |
| Credential refresh | Projected token file | Agent handles refresh |
| Trust policy | Sensitive to exact SA | Association on control plane |
| VPC CNI note | Mature on all docs | Needs CNI 1.11+ for security groups combo |

The [EKS Pod Identity](https://docs.aws.amazon.com/eks/latest/userguide/pod-identities.html) user guide and the [IRSA](https://docs.aws.amazon.com/eks/latest/userguide/iam-roles-for-service-accounts.html) page should both stay open when you upgrade Helm charts: upstream may still ship IRSA examples.

![Pod Identity uses a node agent and control-plane associations; IRSA mounts a projected token and calls STS directly from the Pod.](/diagrams/k8s-from-zero-47-eks-identity/pod-identity-vs-irsa.svg)

### Lab: Pod Identity for a sample workload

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

`pod-ident-trust.json` uses the **Pod Identity trust** for the service: `pods.eks.amazonaws.com` as principal with `sts:AssumeRole` and `sts:TagSession` actions; the user guide prints the current document. Deploy:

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
{
    "Arn": "arn:aws:sts::123456789012:assumed-role/eks-lab-s3-read/..."
}
```

Deny by adding an explicit `Deny` on `s3:ListBucket` for other buckets in the same policy to prove scope.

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

When you migrate a chart to Pod Identity, delete the annotation, create the association, and roll the Deployment. Tokens from the old mount path disappear on the next Pod restart.

## Least privilege for people and Pods

**People:** prefer access entries with `AmazonEKSViewPolicy` or `AmazonEKSAdminPolicy` scoped to namespaces instead of `system:masters` in aws-auth. Add Kubernetes RBAC with `RoleBinding`, not cluster-admin, for developers.

**Pods:** one IAM role per workload function, not one shared node instance profile for everything. Split policies:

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

Use `iam:CreatePolicyVersion` when tightening; avoid leaving `*` actions on `s3:*` from a quickstart template.

**Controllers:** the AWS Load Balancer Controller policy in the upstream repo is broad. Replace `Resource: "*"` with tag conditions `elbv2:ResourceTag/kubernetes.io/cluster/k8s-ep45=owned` where the [controller policy JSON](https://raw.githubusercontent.com/kubernetes-sigs/aws-load-balancer-controller/main/docs/install/iam_policy.json) allows it.

```bash rail=list-associations
aws eks list-pod-identity-associations --cluster-name k8s-ep45
aws eks list-access-entries --cluster-name k8s-ep45
```

Audit quarterly: list associations and entries, delete ones for namespaces removed months ago.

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

Wait until `describe-cluster` reports the update successful before cutting ConfigMap entries.

## Try it: tie the arc together

1. Confirm authentication mode and list existing entries.
2. Add `viewers` access entry + RBAC for `eks-net-lab`.
3. Create Pod Identity for `s3-reader` and call STS from the Pod.
4. Document one IRSA role still on the cluster and its trust `sub`.
5. Install or verify **eks-pod-identity-agent** add-on:

```bash rail=pod-id-agent
kubectl -n kube-system get daemonset eks-pod-identity-agent
aws eks describe-addon --cluster-name k8s-ep45 --addon-name eks-pod-identity-agent --query 'addon.status'
```

6. Optional: convert the load balancer controller ServiceAccount to Pod Identity using the [migration guide](https://docs.aws.amazon.com/eks/latest/userguide/pod-id-migration.html).

## Service account tokens and audience

IRSA trust policies often set `aud` to `sts.amazonaws.com`. Projected volumes expire; operators sometimes confuse secret-mounted legacy tokens with projected ones. `kubectl create token` on modern clusters uses TokenRequest and matches what IRSA expects:

```bash rail=create-token
kubectl -n eks-net-lab create token s3-reader --duration=3600s | head -c 40 && echo ...
```

Do not paste tokens into tickets.

## Cross-account and KMS edges

Pod Identity associations are per cluster in one account. Cross-account role assumption still needs a trust policy on the target role and often an Organization SCP review. If the workload reads a KMS-encrypted S3 object, the IAM policy needs `kms:Decrypt` on that CMK. Least privilege applies to KMS keys the same way as S3 prefixes.

## EKS access policy types (AWS layer)

AWS documents managed access policies such as `AmazonEKSViewPolicy`, `AmazonEKSAdminPolicy`, and `AmazonEKSClusterAdminPolicy` on entries. These gate **EKS control plane APIs** (`eks:DescribeCluster`, `eks:AccessKubernetesApi`, etc.), not arbitrary AWS services. A principal can have `AmazonEKSViewPolicy` while Kubernetes RBAC still allows `delete pods` if you bound cluster-admin by mistake. Always pair AWS access policies with Kubernetes RBAC review.

```bash rail=access-policies
aws eks list-associated-access-policies --cluster-name k8s-ep45 --principal-arn arn:aws:iam::123456789012:role/ViewersSSO
```

## Incident response hooks

When credentials leak, rotate by:

1. Delete the Pod Identity association or remove IRSA annotation.
2. Invalidate sessions: detach and reattach the IAM policy, or use `iam:UpdateAssumeRolePolicy` to deny old `sub`.
3. Roll affected Deployments so Pods drop cached creds.

Document role ARNs in your runbook next to the Helm release name.



## IAM Identity Center and access entries

Many teams sign in through **IAM Identity Center** (SSO) roles rather than IAM users. The principal ARN on an access entry is the **permission set role** ARN in the account. The [access entries for IAM Identity Center](https://docs.aws.amazon.com/eks/latest/userguide/access-entries-iam-identity-center.html) page walks through the console flow. In the CLI the shape is the same as `create-access-entry` for a role ARN.

Map one SSO group per environment: viewers in dev, editors in staging, break-glass admin in prod only. Do not reuse the cluster admin policy across every account.

## Cluster creator and bootstrap permissions

The IAM principal that created the cluster often kept superuser access via an entry type `STANDARD` or a bootstrap policy. `aws eks describe-cluster` returns `accessConfig.bootstrapClusterCreatorAdminPermissions`. Understand who keeps admin before you delete aws-auth `system:masters` lines, or you lock yourself out and need [emergency access](https://docs.aws.amazon.com/eks/latest/userguide/cluster-access.html) procedures.

## Pod Identity agent add-on

The **eks-pod-identity-agent** DaemonSet must run before associations work. On newer clusters EKS installs it as an optional add-on; verify:

```bash rail=agent-logs
kubectl -n kube-system logs -l app.kubernetes.io/name=eks-pod-identity-agent --tail=10
```

Errors about missing `hostPath` or incompatible OS usually mean the node AMI is too old for the agent version pinned in the add-on.

## Trust policy comparison (lab files)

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

When both patterns exist in one account, name roles clearly: `eks-lab-s3-read-podid` versus `eks-lab-s3-read-irsa`.

## Controllers that still need broad IAM

Some add-ons still document IRSA only. **ExternalDNS**, **cert-manager** with Route53, and **EBS CSI** ship IRSA examples. Pod Identity support lands chart by chart. Your migration plan can list Helm releases, current annotation, target association ID, and rollback by re-adding the annotation.

```bash rail=helm-irsa
helm list -A -o json | python3 -c "import json,sys; [print(r['namespace'],r['name']) for r in json.load(sys.stdin)]" | head
kubectl get sa -n external-dns -o yaml 2>/dev/null | grep role-arn || true
```

## Session tags and CloudTrail

`sts:TagSession` on Pod Identity roles lets you require tags in policies:

```json
"Condition": {
  "StringEquals": {
    "aws:PrincipalTag/eks-cluster-arn": "arn:aws:eks:us-east-1:123456789012:cluster/k8s-ep45"
  }
}
```

CloudTrail shows `AssumeRole` events with `sessionContext` linking back to the association. Use that for forensics when a Pod exfiltrates data.

## RBAC mistakes that bypass your IAM care

| Mistake | Effect |
| --- | --- |
| `ClusterRoleBinding` to `viewers` with `cluster-admin` | SSO viewers own the cluster |
| Shared default ServiceAccount in namespace | Every Pod gets the same IAM role |
| `automountServiceAccountToken: true` on untrusted Pods | Unexpected API access inside cluster |
| Long-lived kubeconfig with static IAM user | No access entry audit trail |

Run `kubectl auth can-i --list --as=viewers-sso --as-group=viewers -n eks-net-lab` after you create the entry (replace user with the entry username).

```bash rail=can-i
kubectl auth can-i delete pods --as=viewers-sso --as-group=viewers -n eks-net-lab
kubectl auth can-i get pods --as=viewers-sso --as-group=viewers -n eks-net-lab
```

## Node role versus Pod role

Managed node groups still attach an **instance profile** for the kubelet and `DescribeInstances` calls. That profile is not a substitute for workload IAM. Do not attach S3 full access to the node role because "it is easier"; every Pod on the node could reach the API through IMDS unless IMDSv2 and restrictions are set. Pod Identity and IRSA keep blast radius on the ServiceAccount.

## Org policies and SCPs

Service control policies can deny `eks:CreatePodIdentityAssociation` or `iam:PassRole`. If association fails with `AccessDenied`, check Organization trails before you debug Kubernetes. `iam:PassRole` must allow passing the workload role to the EKS service for associations.

## Workshop timing

| Block | Topic |
| --- | --- |
| 20 min | Access entries + viewers RBAC |
| 25 min | Pod Identity S3 lab |
| 15 min | IRSA trust read on existing add-on |
| 10 min | Audit list commands |

## Glossary

| Term | Meaning |
| --- | --- |
| Access entry | IAM principal to Kubernetes identity mapping |
| Association | Links SA + namespace to IAM role (Pod Identity) |
| IRSA | Web identity trust to an OIDC issuer for the cluster |
| Access policy | AWS-managed policy on an access entry |
| Agent | `eks-pod-identity-agent` DaemonSet on nodes |

## Further reading in the user guide

- [Grant Kubernetes API access](https://docs.aws.amazon.com/eks/latest/userguide/grant-k8s-access.html)
- [Create access entries](https://docs.aws.amazon.com/eks/latest/userguide/create-access-entries.html)
- [Learn how EKS Pod Identity grants pods access to AWS services](https://docs.aws.amazon.com/eks/latest/userguide/pod-identities.html)
- [Migrate from IRSA](https://docs.aws.amazon.com/eks/latest/userguide/pod-id-migration.html)


## Scenario: contractor access for one namespace

A contractor needs read-only API access to `eks-net-lab` for two weeks. Create a dedicated IAM role in Identity Center, add an access entry with `AmazonEKSViewPolicy` scoped to `eks-net-lab`, and a `RoleBinding` to the built-in `view` Role. Set a calendar reminder to `aws eks delete-access-entry` when the contract ends. Avoid sharing a kubeconfig exported from an admin workstation; each person should chain through SSO so CloudTrail records their principal.

Document the principal ARN in the ticket; access entry names are not secrets but make audits easier.

## Scenario: split prod and nonprod clusters

Never reuse the same IAM role for Pod Identity in prod and dev. S3 bucket ARNs differ; ELB permissions in prod should include tag conditions prod-only. `list-pod-identity-associations` output should fit on one screen per cluster. If it does not, you likely attached a shared “app-role” to dozens of ServiceAccounts.

## Scenario: IRSA break during OIDC thumbprint rotation

If someone recreates the OIDC provider or cluster with a new issuer URL, IRSA trust policies with the old `sub` path still validate only for matching ServiceAccounts, but the **issuer URL** in the trust must match. Symptoms: Pods mount tokens but `AssumeRoleWithWebIdentity` fails. Pod Identity associations avoid issuer coupling for new workloads; fix IRSA by updating trust `Federated` ARN and rolling Pods after `aws iam update-open-id-connect-provider-thumbprint` if required.

```bash rail=oidc-issuer
aws eks describe-cluster --name k8s-ep45 --query 'cluster.identity.oidc.issuer' --output text
aws iam list-open-id-connect-providers
```

## Scenario: least privilege for the load balancer controller

Start from the upstream IAM JSON and delete statements you do not need (for example WAF if you do not use it). Add `Condition` keys on cluster tags. Create a Pod Identity association on `kube-system/aws-load-balancer-controller`. Roll the Deployment. Run the part 46 Ingress lab again; if it fails, widen one statement at a time rather than reattaching `Resource: "*"` wholesale.

## Mapping table: who authenticates where

| Actor | AWS auth | Kubernetes auth |
| --- | --- | --- |
| Developer SSO | Access entry + EKS access policy | RBAC RoleBinding |
| Node kubelet | Instance profile / node entry | Node authorizer |
| Pod calling S3 | Pod Identity or IRSA | ServiceAccount |
| Controller webhook | IRSA or Pod Identity | ServiceAccount in kube-system |

The API server **always** ends the chain with RBAC for Kubernetes API calls. AWS IAM ends the chain for `aws` CLI calls from Pods.

## OpenID thumbprint and federation hygiene

The EKS OIDC issuer enables IRSA and some external integrations. It is not replaced by Pod Identity, which uses `pods.eks.amazonaws.com`. Clusters mid-migration may still need a healthy OIDC provider for third-party CI jobs that use `AssumeRoleWithWebIdentity` from GitHub Actions or GitLab. Keep that provider documented separately from Pod Identity associations.

## Testing negative cases

After you scope the S3 policy, exec into the Pod and attempt `aws s3 ls s3://forbidden-bucket`. Expect `AccessDenied`. After you bind `viewers`, run `kubectl auth can-i delete secrets --as=viewers-sso --as-group=viewers -n eks-net-lab` and expect `no`. Negative tests prove the lesson’s least-privilege section stuck.

```bash rail=negative-s3
kubectl -n eks-net-lab exec deploy/s3-reader -- aws s3 ls s3://forbidden-bucket 2>&1 | tail -1
```

## Audit exports for compliance

Export quarterly:

```bash rail=audit-export
aws eks list-access-entries --cluster-name k8s-ep45 --output json > audit-access-entries.json
aws eks list-pod-identity-associations --cluster-name k8s-ep45 --output json > audit-pod-id.json
kubectl get rolebindings,clusterrolebindings -A -o json > audit-rbac.json
```

Store them in a private bucket with versioning. Compliance teams care that human access and workload access are both reconstructible after personnel changes.

## When to keep aws-auth temporarily

`API_AND_CONFIG_MAP` exists because node AMIs and legacy automation still write mapRoles. Keep aws-auth for **nodes only** until every node group has an `EC2_LINUX` access entry. Humans should not remain in aws-auth once entries work; duplicate mappings confuse `kubectl` authentication debugging.

## kubectl and IAM troubleshooting order

1. `aws sts get-caller-identity` on the workstation (SSO session live?)
2. `aws eks update-kubeconfig` with the right cluster ARN
3. `kubectl auth whoami` if supported on your version
4. Access entry present for that principal ARN?
5. RBAC bindings for the groups on the entry?

Skipping step four after migrating off aws-auth is the most common lockout during cutover.

## Connect back to part 46

The load balancer controller and VPC CNI DaemonSet both run under ServiceAccounts in `kube-system`. Their AWS permissions should be Pod Identity or IRSA, not the node instance profile. When you tightened security groups for Pods in part 46, the docs required CNI 1.11+ for Pod Identity on those Pods. Identity and networking lessons meet on that version gate.

## Command reference card (identity)

| Intent | AWS CLI | kubectl |
| --- | --- | --- |
| Who am I on laptop | `aws sts get-caller-identity` | |
| Cluster auth mode | `aws eks describe-cluster` | |
| Human API access | `create-access-entry` | RBAC bind |
| Workload AWS API | `create-pod-identity-association` | set `serviceAccountName` |
| Legacy workload | IAM trust + SA annotation | roll Pods |
| Audit workloads | `list-pod-identity-associations` | `get sa -A` |

## Final lab checklist

- [ ] Authentication mode documented
- [ ] At least one access entry for humans tested
- [ ] Pod Identity association working with `get-caller-identity` in Pod
- [ ] One IRSA trust policy captured for comparison
- [ ] Fat policy replaced with prefix-scoped S3 or ELB policy
- [ ] Negative test recorded

Tick each box on a shared doc before you mark the EKS identity module complete for your team.
## Cheat sheet

| Task | Command | Note |
| --- | --- | --- |
| Auth mode | `aws eks describe-cluster ... accessConfig.authenticationMode` | API vs CONFIG_MAP |
| Create entry | `aws eks create-access-entry` | IAM ARN + Kubernetes groups |
| Associate policy | `aws eks associate-access-policy` | AWS managed EKS policy |
| Pod Identity assoc | `aws eks create-pod-identity-association` | namespace + SA + role |
| List assoc | `aws eks list-pod-identity-associations` | audit |
| IRSA annotation | `eks.amazonaws.com/role-arn` on ServiceAccount | legacy charts |
| Agent | `eks-pod-identity-agent` DaemonSet | required for Pod Identity |
| RBAC bind | `RoleBinding` to group `viewers` | in-cluster verbs |
| Tighten S3 | Condition keys on prefix | least privilege |

## Recap

- Access entries map IAM principals to Kubernetes users and groups; authentication mode controls whether aws-auth still matters.
- EKS access policies scope AWS-layer cluster access; Kubernetes RBAC still governs API verbs inside the cluster.
- Pod Identity uses associations and a node agent; IRSA uses OIDC trust and projected tokens. Many clusters run both during migration.
- Least privilege means separate roles per workload, scoped resources, and periodic audits of associations and trust policies.

*Command explanations and quoted passages in this lesson come from or adapt the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/) sections on access entries, Pod Identity, and IAM roles for service accounts, plus the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/). Amazon Web Services and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation.*


```rail
id: "auth-mode"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-cluster"
        text: "Read authenticationMode for the EKS cluster."
      - token: "aws-auth"
        text: "Legacy ConfigMap mapping IAM to Kubernetes users."
```

```rail
id: "create-access-entry"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "create-access-entry"
        text: "Register an IAM principal with Kubernetes username and groups."
      - token: "associate-access-policy"
        text: "Attach an AWS managed EKS access policy to that principal."
```

```rail
id: "pod-identity-assoc"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "create-pod-identity-association"
        text: "Bind a ServiceAccount in a namespace to an IAM role for Pods."
      - token: "put-role-policy"
        text: "Inline policy scoped to one S3 bucket."
```

```rail
id: "find-irsa"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "eks.amazonaws.com/role-arn"
        text: "Annotation that marks IRSA-enabled ServiceAccounts."
```

```rail
id: "test-s3"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get-caller-identity"
        text: "Confirm the Pod assumed the expected IAM role."
```

```rail
id: "apply-rb"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "RoleBinding"
        text: "Grant the viewers group read access in eks-net-lab."
```

```rail
id: "list-associations"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "list-pod-identity-associations"
        text: "Audit workload IAM bindings."
```

```rail
id: "pod-id-agent"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "eks-pod-identity-agent"
        text: "DaemonSet that serves credentials for Pod Identity."
```

```rail
id: "irsa-trust"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get-role"
        text: "Inspect trust policy sub condition for a ServiceAccount."
```

```rail
id: "create-token"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "create token"
        text: "Mint a bounded Kubernetes token for the ServiceAccount."
```

```rail
id: "access-policies"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "list-associated-access-policies"
        text: "Show AWS-layer policies on an access entry."
```

```rail
id: "update-auth-mode"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "update-cluster-config"
        text: "Move toward API-only authentication for access entries."
```

```rail
id: "agent-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "eks-pod-identity-agent"
        text: "Logs from the credential agent DaemonSet."
```
```rail
id: "helm-irsa"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm list"
        text: "Find installed charts that may still use IRSA annotations."
```
```rail
id: "can-i"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "auth can-i"
        text: "Test effective RBAC for the access entry username."
```

```rail
id: "oidc-issuer"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "oidc.issuer"
        text: "Cluster OIDC URL used in IRSA trust policies."
```
```rail
id: "negative-s3"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "forbidden-bucket"
        text: "Expect AccessDenied when IAM scope is correct."
```
```rail
id: "audit-export"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "list-access-entries"
        text: "Snapshot human access for compliance archives."
```
