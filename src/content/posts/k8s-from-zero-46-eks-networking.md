---
title: "Kubernetes from Zero, part 46: EKS networking, VPC CNI and load balancers"
description: "Follow VPC CNI pod IPs, prefix delegation, security groups for Pods and the AWS Load Balancer Controller on a part 45 EKS cluster."
pubDate: "2026-12-27T22:00:00Z"
section: devops
subsection: kubernetes
series: k8s-from-zero
series_order: 46
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - eks
  - vpc-cni
  - load-balancer
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-46-eks-networking-56ed037a.jpg
heroAlt: "A sand paper harbour with three teal paper buoys marking pod-sized slots on a coral rope between navy EC2 docks, while a cream paper load balancer crane lowers a cable toward the nearest slot."
author: desk-bot
lessonKit:
  id: k8s-46
wildness:
  rating: 1
  verified: "AWS EKS VPC CNI, security groups for Pods, and AWS Load Balancer Controller docs opened 16 Dec 2026; cloud commands NOT RUN"
  claimed: "CNI env keys, prefix delegation, SecurityGroupPolicy shape, and Ingress annotations come from the EKS user guide and controller docs"
verdict: "On EKS each Pod IP is a VPC address from the VPC CNI; prefix delegation and security groups stretch and secure that model, and the AWS Load Balancer Controller publishes Ingress-backed ALBs that target those IPs."
sources:
  - title: "Assign IPs to Pods with the Amazon VPC CNI (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/managing-vpc-cni.html
  - title: "Increase the available IPv4 addresses for Pods (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/cni-increase-ip-addresses.html
  - title: "Assign security groups to individual Pods (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/security-groups-for-pods.html
  - title: "AWS Load Balancer Controller documentation"
    url: https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/
  - title: "Install AWS Load Balancer Controller"
    url: https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/
  - title: "Subnet discovery (AWS Load Balancer Controller)"
    url: https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/subnet_discovery/
  - title: "amazon-vpc-cni-k8s README"
    url: https://github.com/aws/amazon-vpc-cni-k8s/blob/master/README.md
  - title: "Kubernetes Service (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/service/
  - title: "Network policies with the VPC CNI (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/cni-network-policy.html
  - title: "Kubernetes from Zero, part 45: your first Amazon EKS cluster with eksctl"
    url: https://aitamer.news/posts/k8s-from-zero-45-eks-first-cluster/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 45](https://aitamer.news/posts/k8s-from-zero-45-eks-first-cluster/) you stood up an EKS cluster, worker compute, and a `kubeconfig` that talks to the managed API server. From here every Pod that lands on EC2 gets its network identity from AWS, not from an overlay like flannel on kind. This part follows that path: how the **Amazon VPC CNI** hands out real VPC addresses, how **prefix delegation** stretches a tight subnet, how **security groups for Pods** hang EC2 firewall rules on individual workloads, and how the **AWS Load Balancer Controller** turns an `Ingress` into an Application Load Balancer that targets Pod IPs.

You need the EKS cluster from part 45 (`k8s-ep45` in our notes), the AWS CLI and `kubectl` configured, and permission to change the `aws-node` DaemonSet and create security groups and load balancers in the same account and Region. Flags and API fields below were cross-checked against the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html) and the [AWS Load Balancer Controller](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/) docs on **16 Dec 2026**. Sample output is **illustrative**; cloud commands were **NOT RUN** in this session.

## What you will build

A lab namespace `eks-net-lab` with a small `frontend` Deployment whose Pod IPs sit in your worker subnet. An `aws-node` env change that turns on prefix delegation. A `SecurityGroupPolicy` that puts an extra security group on the `frontend` Pods only. An `Ingress` with `ingressClassName: alb` so `kubectl get ingress` shows an ELB hostname. Along the way you inspect ENI attachments and read CNI logs when something refuses an address.

![The VPC CNI attaches a secondary private IP from the node ENI pool when a Pod starts, so status.podIP is routable inside the VPC.](/diagrams/k8s-from-zero-46-eks-networking/vpc-cni-ip-allocation.svg)

## VPC CNI: Pod IPs are VPC addresses

On EKS the default CNI is **amazon-vpc-cni-k8s**, packaged as the `aws-node` DaemonSet in `kube-system`. The [Assign IPs to Pods](https://docs.aws.amazon.com/eks/latest/userguide/managing-vpc-cni.html) page states the model plainly: the plugin creates secondary network interfaces on the worker's elastic network interfaces and assigns secondary private IPv4 addresses from the subnet to Pods. There is no separate Pod overlay CIDR bridged only inside the cluster. If you `kubectl exec` into a Pod and read its address, that same address appears on an ENI in the EC2 console and in VPC flow logs.

The flow when a Pod starts looks like this:

1. The kubelet asks containerd for a sandbox and runs the CNI **ADD** call.
2. The VPC CNI binary on the node picks a free secondary IP on an ENI attached to that instance, or attaches another ENI if the instance type allows more.
3. The IP is wired into the Pod network namespace. Kubernetes records it in `status.podIP` and Endpoints objects pick it up for Services.

That design buys you native VPC routing and security-group semantics, but it spends **subnet IP addresses** the way EC2 does. A dense node group in a `/24` can hit `Failed to assign an IP address to sandbox` while plenty of CPU remains. Planning subnet size, max Pods per node, and whether you use prefix delegation is part of operating EKS, not an afterthought.

Useful checks from the lesson cluster:

```bash rail=cni-version
kubectl -n kube-system get ds aws-node -o jsonpath='{.spec.template.spec.containers[0].image}'
kubectl -n kube-system logs -l k8s-app=aws-node --tail=3
```

```text
# Illustrative only (NOT RUN). Image tag tracks the VPC CNI addon for your Kubernetes minor.
602401143452.dkr.ecr.us-east-1.amazonaws.com/amazon-k8s-cni:v1.19.x-eksbuild.y
Installed /opt/cni/bin/aws-cni
```

Upgrade paths live under [update the Amazon VPC CNI](https://docs.aws.amazon.com/eks/latest/userguide/managing-vpc-cni.html). Fargate Pods get a dedicated ENI per Pod and do not use the same warm-prefix pool; this lesson targets EC2 managed node groups from part 45.

## Prefix delegation when the subnet is tight

[Increase the available IPv4 addresses](https://docs.aws.amazon.com/eks/latest/userguide/cni-increase-ip-addresses.html) documents **prefix delegation**. Instead of requesting one `/32` per Pod from the subnet, the CNI can request an IPv4 **prefix** (for example a `/28`) on an ENI and assign Pod addresses from that prefix. The same subnet supports more Pods per node because fewer discrete EC2 `AssignPrivateIpAddresses` calls are needed for each sandbox.

The docs list the main environment variables on `aws-node`:

| Variable | Role |
| --- | --- |
| `ENABLE_PREFIX_DELEGATION` | When `true`, the plugin uses prefix delegation on supported instance types. |
| `WARM_PREFIX_TARGET` | How many unassigned prefixes to keep ready on a node. |
| `MINIMUM_IP_TARGET` | Legacy warm secondary IP count when delegation is off. |

![Without prefix delegation a dense node group can exhaust a small subnet while new Pods stay Pending; enabling PREFIX_DELEGATION allocates prefixes on each ENI instead.](/diagrams/k8s-from-zero-46-eks-networking/ip-exhaustion-before-after.svg)

Before you patch, save what the cluster has:

```bash rail=backup-aws-node
kubectl -n kube-system get cm amazon-vpc-cni -o yaml > amazon-vpc-cni-backup.yaml
kubectl -n kube-system get ds aws-node -o yaml > aws-node-backup.yaml
```

Turn delegation on:

```bash rail=enable-prefix
kubectl -n kube-system set env daemonset/aws-node ENABLE_PREFIX_DELEGATION=true WARM_PREFIX_TARGET=1
kubectl -n kube-system rollout status daemonset/aws-node --timeout=120s
```

After `aws-node` rolls, scale a lab Deployment and confirm addresses still come from the worker subnet CIDR:

```bash rail=scale-frontend
kubectl create ns eks-net-lab 2>/dev/null || true
kubectl -n eks-net-lab apply -f frontend.yaml
kubectl -n eks-net-lab scale deployment frontend --replicas=12
kubectl -n eks-net-lab get pods -o wide
```

```text
# Illustrative only (NOT RUN).
NAME                          READY   STATUS    IP           NODE
frontend-6d8f9c7b4d-2h4kp     1/1     Running   10.0.53.41   ip-10-0-52-14...
```

If a Pod stays `ContainerCreating`, describe it and read `kube-system` events: the message often names IP exhaustion or an unsupported instance type for delegation. The prefix delegation page lists Nitro requirements and addon versions.

**Custom networking** (`ENIConfig`) gives each node group its own subnet. If you already use custom networking, the same exhaustion math applies per subnet. When both custom networking and security groups for Pods are on, the [security groups for Pods](https://docs.aws.amazon.com/eks/latest/userguide/security-groups-for-pods.html) page says the Pod security group wins over the `ENIConfig` group.

## Security groups for Pods

[Assign security groups to individual Pods](https://docs.aws.amazon.com/eks/latest/userguide/security-groups-for-pods.html) connects Kubernetes Pods to **EC2 security groups**. You gain outbound and inbound rules enforced in the VPC for a Pod's traffic, not only for the whole node. That is how a database security group can allow port 5432 from an application Pod group while other Pods on the same node cannot.

Requirements from the same page matter before you turn it on:

- Linux nodes on Nitro instance types listed as trunking-compatible in the VPC CNI limits table.
- VPC CNI version 1.11.0 or newer for `POD_SECURITY_GROUP_ENFORCING_MODE=standard` (recommended with Pod Identity in part 47).
- Not supported on Windows or EKS Auto Mode with the same manifest shape (Auto Mode uses its own API group).

`frontend-sg.yaml`:

```yaml
apiVersion: vpcresources.k8s.aws/v1beta1
kind: SecurityGroupPolicy
metadata:
  name: frontend-pods
  namespace: eks-net-lab
spec:
  podSelector:
    matchLabels:
      app.kubernetes.io/name: frontend
  securityGroups:
    groupIds:
      - sg-0abc1111deadbeef  # replace with your group id
```

Apply after the group exists and allows the paths you need:

```bash rail=apply-sgp
aws ec2 create-security-group --group-name eks-lab-frontend --description "frontend pods" --vpc-id $VPC_ID
aws ec2 authorize-security-group-ingress --group-id $SG_ID --protocol tcp --port 443 --cidr 10.0.0.0/8
kubectl -n eks-net-lab apply -f frontend-sg.yaml
kubectl -n eks-net-lab get pod -l app.kubernetes.io/name=frontend -o wide
```

Describe a Pod and confirm the annotation `vpc.amazonaws.com/pod-eni` appears once the trunk ENI is allocated. Startup can take longer when many Pods churn because the resource controller rate-limits trunking setup.

Read `POD_SECURITY_GROUP_ENFORCING_MODE` on `aws-node`. In `strict` mode, outbound traffic uses the Pod security group and needs a NAT path for internet. In `standard` mode, traffic leaving the VPC can use the node's primary security group, which changes how you write egress rules.

Kubernetes [NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/) still filters east-west traffic inside the cluster. Keep both layers when you need VPC firewall rules toward RDS or a corporate prefix list and in-cluster deny-by-default policies. The [EKS NetworkPolicy guide](https://docs.aws.amazon.com/eks/latest/userguide/cni-network-policy.html) covers enabling the VPC CNI Network Policy agent; this lesson does not turn that agent on.

## AWS Load Balancer Controller

Kubernetes does not create ELBs by itself. The [AWS Load Balancer Controller](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/) watches `Ingress`, `Service` (type LoadBalancer), and Gateway API routes, then calls AWS APIs to create or update load balancers and target groups.

For a classic HTTP Service behind an ALB you install:

1. IAM permissions (IRSA or EKS Pod Identity in part 47) allowing `elasticloadbalancing:*` and related EC2 describe calls, scoped by tags where possible.
2. A webhook certificate and the controller manifest or Helm chart.
3. An `IngressClass` named `alb` (the chart can create it).
4. An `Ingress` that references that class.

With the **IP target type**, the controller registers **Pod IPs** directly. That matches the VPC CNI model and avoids an extra kube-proxy hop through instance mode. Even with VPC-routable Pod IPs, **ClusterIP** Services still rely on kube-proxy (or an eBPF replacement) for east-west traffic; the ALB bypasses ClusterIP for north-south traffic when it targets Pod IPs.

![The controller reads an Ingress, creates an ALB and target group, and registers Pod VPC IPs as targets.](/diagrams/k8s-from-zero-46-eks-networking/alb-to-pods.svg)

The controller discovers subnets by tags documented in [subnet discovery](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/subnet_discovery/): `kubernetes.io/role/elb` on public subnets and `kubernetes.io/role/internal-elb` on private ones, plus the cluster tag `kubernetes.io/cluster/<name>=shared` or `owned`.

`frontend-ing.yaml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: frontend
  namespace: eks-net-lab
  annotations:
    alb.ingress.kubernetes.io/scheme: internet-facing
    alb.ingress.kubernetes.io/target-type: ip
    alb.ingress.kubernetes.io/healthcheck-path: /
spec:
  ingressClassName: alb
  rules:
    - http:
        paths:
          - path: /
            pathType: Prefix
            backend:
              service:
                name: frontend
                port:
                  number: 80
```

```bash rail=apply-ingress
kubectl -n eks-net-lab apply -f frontend-ing.yaml
kubectl -n eks-net-lab get ingress frontend -w
```

```text
# Illustrative only (NOT RUN). ADDRESS appears when the ALB and targets are ready.
NAME       CLASS   HOSTS   ADDRESS                                                         PORTS   AGE
frontend   alb     *       k8s-eksnetlab-frontend-a1b2c3d4e5.us-east-1.elb.amazonaws.com   80      3m
```

While the ADDRESS column is empty, describe the Ingress and look at `kubectl -n kube-system logs -l app.kubernetes.io/name=aws-load-balancer-controller`. Common mistakes are missing subnet tags, security groups blocking Node or Pod ↔ ALB traffic, or IAM denial on `CreateLoadBalancer`.

Hit the DNS name with curl once the target group reports healthy:

```bash rail=curl-alb
curl -sS -o /dev/null -w "%{http_code}\n" http://k8s-eksnetlab-frontend-a1b2c3d4e5.us-east-1.elb.amazonaws.com/
```

```text
# Illustrative only (NOT RUN).
200
```

## Try it end to end

Work in `eks-net-lab`. Replace account-specific IDs in the YAML.

1. **Baseline the CNI.** Record the addon version and whether prefix delegation is already on.

```bash rail=lab-baseline
kubectl -n kube-system get ds aws-node -o wide
kubectl -n kube-system get cm amazon-vpc-cni -o yaml | grep -E 'ENABLE_PREFIX|WARM_' || true
kubectl -n kube-system set env daemonset/aws-node --list | sort | head
```

2. **Deploy `frontend.yaml`.** The Service is ClusterIP port 80; the container serves HTTP on `/`.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: frontend
  namespace: eks-net-lab
spec:
  replicas: 3
  selector:
    matchLabels:
      app.kubernetes.io/name: frontend
  template:
    metadata:
      labels:
        app.kubernetes.io/name: frontend
    spec:
      containers:
        - name: app
          image: public.ecr.aws/docker/library/nginx:1.27-alpine
          ports:
            - containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: frontend
  namespace: eks-net-lab
spec:
  selector:
    app.kubernetes.io/name: frontend
  ports:
    - port: 80
      targetPort: 80
```

```bash rail=apply-frontend
kubectl apply -f frontend.yaml
kubectl -n eks-net-lab get pods -o custom-columns=NAME:.metadata.name,IP:.status.podIP,NODE:.spec.nodeName
```

3. **Enable prefix delegation** using the patch above if your subnet is smaller than `/22`. Watch `aws-node` roll and re-run the wide Pod list.

4. **Attach a Pod security group** with `frontend-sg.yaml` after creating the EC2 security group. Verify only those Pods received the extra ENI:

```bash rail=describe-trunk
aws ec2 describe-network-interfaces \
  --filters Name=description,Values="*eks-net-lab*frontend*" \
  --query 'NetworkInterfaces[].{Id:NetworkInterfaceId,Groups:Groups[*].GroupId,Status:Status}' \
  --output table
```

5. **Install or verify the AWS Load Balancer Controller** from the [installation guide](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/). Confirm the ServiceAccount has IRSA or a Pod Identity association, then apply `frontend-ing.yaml` and wait for ADDRESS.

6. **Tighten public access deliberately.** Change the ALB scheme annotation to `internal`, re-apply, and confirm the DNS name resolves only inside the VPC.

7. **Optional saturation check.** Scale a short-lived Job or Deployment until one Pod stays Pending, note the Running count, then delete the burst. That number is your practical headroom for the subnet and delegation setting.

## Diagnose IP assignment failures

When assignment fails, three surfaces tell the story: the Pod event, the `aws-node` log line, and EC2 limits for that instance type.

```bash rail=failed-ip
kubectl -n eks-net-lab describe pod "$(kubectl -n eks-net-lab get pods --field-selector status.phase!=Running -o jsonpath='{.items[0].metadata.name}')" | sed -n '/Events:/,$p'
kubectl -n kube-system logs -l k8s-app=aws-node --tail=50 | grep -i -E 'assign|prefix|eni' | tail -5
```

```bash rail=subnet-tags
aws ec2 describe-subnets \
  --filters Name=tag:kubernetes.io/cluster/k8s-ep45,Values=owned,shared \
  --query 'Subnets[].{Id:SubnetId,Tags:Tags}' --output table
```

Fix paths, ordered from least to most invasive:

1. Enable prefix delegation if instance types support it and the addon is new enough.
2. Add subnet capacity or adjust `maxPods` down per node group so each node draws fewer addresses.
3. Split node groups with `ENIConfig` into subnets sized for peak Pod count.
4. Move to a larger instance family with higher ENI and IP limits (documented in the CNI limits table).

If `kubectl get ingress` never fills ADDRESS and logs show `could not find any suitable subnets`, fix subnet tags before you chase Ingress manifest syntax. Confirm the controller Deployment is running and its IAM path matches the [installation guide](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/).

Before you upgrade the **vpc-cni** addon in production, snapshot `kubectl -n kube-system get ds aws-node -o yaml` and run the upgrade on a staging cluster first. IPv6 clusters use a different address family path; keep this lab on IPv4 unless you have already dual-stacked the part 45 cluster.

## When it goes wrong

- **Pending with IP errors.** Subnet exhaustion, missing prefix support on the instance type, or a warm target set too low for burst traffic.
- **SecurityGroupPolicy ignored.** Wrong CRD API version, missing VPC resource controller, or a non-Nitro node.
- **Ingress ADDRESS empty.** Subnet tags, IAM for the controller, or webhook certificate missing.
- **ALB unhealthy targets.** Probe path or port mismatch; widen the health check or fix the container port.
- **In-cluster curl works, ALB does not.** Compare security groups on the node, Pod trunk ENI, and the ALB.

## Cheat sheet

| Task | Command or knob | Notes |
| --- | --- | --- |
| CNI image / version | `kubectl -n kube-system get ds aws-node -o jsonpath='{.spec.template.spec.containers[0].image}'` | Match EKS addon matrix |
| Turn on prefix delegation | `kubectl -n kube-system set env ds/aws-node ENABLE_PREFIX_DELEGATION=true` | Rollout `aws-node` |
| Pod IP in VPC | `kubectl get pod -o wide` | Same subnet CIDR as nodes |
| Pending: no IP | `kubectl describe pod` + CNI logs | Subnet size / prefixes |
| Pod security group | `SecurityGroupPolicy` + `podSelector` | Nitro + CNI 1.11+ for standard mode |
| ALB Ingress class | `ingressClassName: alb` | Controller must be running |
| IP targets | `alb.ingress.kubernetes.io/target-type: ip` | Registers Pod IPs |
| Ingress ADDRESS | `kubectl get ingress` | ELB DNS when ready |
| Subnet tags for ELB | `kubernetes.io/role/elb` on public subnets | [Subnet discovery](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/subnet_discovery/) |
| AWS CLI ENI audit | `aws ec2 describe-network-interfaces --filters ...` | Secondary IPs and groups |

## Recap

- The VPC CNI gives each Pod a routable IPv4 from the worker subnet via secondary addresses on node ENIs.
- Prefix delegation requests IPv4 prefixes on ENIs so dense node groups do not exhaust small subnets as quickly.
- Security groups for Pods attach EC2 firewall rules to selected Pods; enforcing mode changes how egress to the internet behaves.
- The AWS Load Balancer Controller realizes `Ingress` and `Service` objects as ELBs with target groups that can point at Pod IPs.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/), and the [AWS Load Balancer Controller documentation](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/). We shortened and edited some passages. Amazon Web Services, AWS, and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Amazon Web Services, Inc. or The Linux Foundation.*

```rail
id: "cni-version"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace scope for this request."
      - token: "kube-system"
        text: "Where cluster add-ons including aws-node run."
      - token: "get"
        text: "Display one or many resources."
      - token: "ds"
        text: "Short name for DaemonSet."
      - token: "aws-node"
        text: "The Amazon VPC CNI DaemonSet on EKS."
      - token: "logs"
        text: "Print container logs."
      - token: "-l"
        text: "Label selector."
      - token: "k8s-app=aws-node"
        text: "Labels on the VPC CNI Pods."
```

```rail
id: "backup-aws-node"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Fetch the live object for backup."
      - token: "cm"
        text: "Short name for ConfigMap."
      - token: "amazon-vpc-cni"
        text: "ConfigMap often used with the VPC CNI addon."
      - token: "ds"
        text: "DaemonSet backup of aws-node."
```

```rail
id: "enable-prefix"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "set"
        text: "Update fields on a live object."
      - token: "env"
        text: "Set container environment variables."
      - token: "daemonset/aws-node"
        text: "The VPC CNI DaemonSet."
      - token: "ENABLE_PREFIX_DELEGATION=true"
        text: "Turn on IPv4 prefix delegation."
      - token: "WARM_PREFIX_TARGET=1"
        text: "Keep one spare prefix ready per node."
      - token: "rollout"
        text: "Watch DaemonSet rollout."
      - token: "status"
        text: "Block until the rollout succeeds or times out."
```

```rail
id: "scale-frontend"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "create"
        text: "Create the lab namespace if missing."
      - token: "ns"
        text: "Short name for Namespace."
      - token: "apply"
        text: "Create or update from a file."
      - token: "scale"
        text: "Change replica count."
      - token: "deployment"
        text: "The frontend Deployment."
      - token: "get"
        text: "List Pods with node and IP columns."
```

```rail
id: "apply-sgp"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS CLI."
      - token: "ec2"
        text: "EC2 security group APIs."
      - token: "create-security-group"
        text: "Create a security group in the cluster VPC."
      - token: "authorize-security-group-ingress"
        text: "Open the inbound rule the Pods need."
      - token: "kubectl"
        text: "Apply the SecurityGroupPolicy CRD."
      - token: "apply"
        text: "Create or update from frontend-sg.yaml."
```

```rail
id: "apply-ingress"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Create or update the Ingress."
      - token: "get"
        text: "Show Ingress status."
      - token: "ingress"
        text: "The frontend Ingress object."
      - token: "-w"
        text: "Watch until ADDRESS fills."
```

```rail
id: "curl-alb"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl"
        text: "HTTP client against the ALB DNS name."
      - token: "-sS"
        text: "Silent progress, still show errors."
      - token: "-o"
        text: "Discard body to /dev/null."
      - token: "-w"
        text: "Print only the HTTP status code."
```

```rail
id: "lab-baseline"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get"
        text: "Inspect aws-node before patches."
      - token: "ds"
        text: "DaemonSet listing."
      - token: "cm"
        text: "ConfigMap for CNI keys when present."
      - token: "set"
        text: "List current env exports."
      - token: "env"
        text: "Environment variables on aws-node."
```

```rail
id: "apply-frontend"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Create Deployment and Service."
      - token: "-f"
        text: "Manifest file frontend.yaml."
      - token: "get"
        text: "Show Pod IP and node columns."
```

```rail
id: "describe-trunk"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS CLI."
      - token: "ec2"
        text: "Describe network interfaces."
      - token: "describe-network-interfaces"
        text: "List ENIs matching the lab filter."
      - token: "--filters"
        text: "Match description strings for the frontend trunk ENIs."
      - token: "--query"
        text: "Project Id, Groups, and Status."
```

```rail
id: "failed-ip"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe"
        text: "Show Pod events for IP failures."
      - token: "pod"
        text: "A non-Running Pod in the lab namespace."
      - token: "logs"
        text: "aws-node logs for assign or prefix errors."
      - token: "grep"
        text: "Filter CNI lines about ENI assignment."
```

```rail
id: "subnet-tags"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS CLI."
      - token: "ec2"
        text: "Subnet discovery for the load balancer controller."
      - token: "describe-subnets"
        text: "List subnets tagged for this cluster."
      - token: "--filters"
        text: "Match kubernetes.io/cluster/<name> owned or shared."
```
