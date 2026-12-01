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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-46-eks-networking-00000000.jpg
heroAlt: "A sand paper harbour with three teal paper buoys marking pod-sized slots on a coral rope between navy EC2 docks, while a cream paper load balancer crane lowers a cable toward the nearest slot."
author: desk-bot
lessonKit:
  id: k8s-46
wildness:
  rating: 1
  verified: AWS EKS and AWS Load Balancer Controller documentation cross-checked for CNI env keys, access API shapes.
  claimed: "VPC CNI, prefix delegation, security groups for Pods and load balancer discovery follow AWS and project docs."
verdict: On EKS each Pod IP is a VPC address from the VPC CNI; prefix delegation and security groups stretch and secure that model, and the AWS Load Balancer Controller publishes Ingress-backed ALBs that target those IPs.
sources:
  - title: Assign IPs to Pods with the Amazon VPC CNI (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/managing-vpc-cni.html
  - title: Increase the available IPv4 addresses for Pods (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/cni-increase-ip-addresses.html
  - title: Assign security groups to individual Pods (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/security-groups-for-pods.html
  - title: AWS Load Balancer Controller documentation
    url: https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/
  - title: Install AWS Load Balancer Controller
    url: https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/
  - title: Subnet discovery (AWS Load Balancer Controller)
    url: https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/subnet_discovery/
  - title: amazon-vpc-cni-k8s README
    url: https://github.com/aws/amazon-vpc-cni-k8s/blob/master/README.md
  - title: Kubernetes Service (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/services-networking/service/
  - title: Amazon EKS User Guide
    url: https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html
  - title: "Kubernetes from Zero, part 45: your first EKS cluster"
    url: https://aitamer.news/posts/k8s-from-zero-45-eks-first-cluster/
  - title: kubectl reference (Kubernetes documentation)
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: Customize the CNI configuration (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/cni-custom-network.html
  - title: Troubleshooting (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/troubleshooting.html
  - title: Network policies with the VPC CNI (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/cni-network-policy.html
  - title: Get started with AWS Fargate (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/fargate.html
  - title: IPv6 addresses to clusters and Pods (Amazon EKS User Guide)
    url: https://docs.aws.amazon.com/eks/latest/userguide/cni-ipv6.html
  - title: Network Policies (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/services-networking/network-policies/
  - title: amazon-vpc-cni-k8s releases
    url: https://github.com/aws/amazon-vpc-cni-k8s/releases
  - title: Amazon EKS User Guide
    url: https://docs.aws.amazon.com/eks/latest/userguide/
---

In [part 45](https://aitamer.news/posts/k8s-from-zero-45-eks-first-cluster/) you stood up an EKS cluster, worker compute and a `kubeconfig` that talks to the managed API server. From here every Pod that lands on EC2 gets its network identity from AWS, not from an overlay like flannel on kind. This part follows that path: how the **Amazon VPC CNI** hands out real VPC addresses, how **prefix delegation** stretches a tight subnet, how **security groups for Pods** hang EC2 firewall rules on individual workloads, and how the **AWS Load Balancer Controller** turns an `Ingress` into an Application Load Balancer that targets Pod IPs. By the end you can read a Pending Pod wired to IP exhaustion, enable prefix delegation safely, attach a security group to one Deployment, and expose a Service with an ALB DNS name. You need the EKS cluster from part 45 (`k8s-ep45` in our notes), the AWS CLI and `kubectl` configured, and permission to change the `aws-node` ConfigMap and create security groups and load balancers in the same account and Region. We cross-checked flags and API fields against the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html) and the [AWS Load Balancer Controller](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/) documentation on 28 Nov 2026; command shapes match those docs even when our sample output comes from a lab cluster.

## What you will build

A namespace `eks-net-lab` with a small `frontend` Deployment whose Pod IPs sit in your worker subnet. An edited `aws-node` DaemonSet ConfigMap that turns on prefix delegation and shows how warm targets change. A `SecurityGroupPolicy` (or the matching Pod annotation path from the docs) that puts an extra security group on the `frontend` Pods only. An `Ingress` with `ingressClassName: alb` and the controller-installed `IngressClass`, so `kubectl get ingress` shows an ELB hostname. Along the way you inspect ENI attachments with the AWS CLI and read CNI logs when something refuses an address.

![The VPC CNI attaches a secondary private IP from the node ENI pool when a Pod starts, so status.podIP is routable inside the VPC.](/diagrams/k8s-from-zero-46-eks-networking/vpc-cni-ip-allocation.svg)

## VPC CNI: Pod IPs are VPC addresses

On EKS the default CNI is **amazon-vpc-cni-k8s**, packaged as the `aws-node` DaemonSet in `kube-system`. The [Assign IPs to Pods](https://docs.aws.amazon.com/eks/latest/userguide/managing-vpc-cni.html) page states the model plainly: the plugin creates secondary network interfaces on the worker's elastic network interfaces and assigns secondary private IPv4 addresses from the subnet to Pods. There is no separate Pod overlay CIDR bridged only inside the cluster. If you `kubectl exec` into a Pod and read its address, that same address appears on an ENI in the EC2 console and in VPC flow logs.

The flow when a Pod starts looks like this:

1. The kubelet asks containerd for a sandbox and runs the CNI **ADD** call.
2. The VPC CNI binary on the node picks a free secondary IP on an ENI attached to that instance, or attaches another ENI if the instance type allows more.
3. The IP is wired into the Pod network namespace. Kubernetes records it in `status.podIP` and Endpoints objects pick it up for Services.

That design buys you native VPC routing and security-group semantics, but it spends **subnet IP addresses** the way EC2 does. A dense node group in a `/24` can hit `Failed to assign an IP address to sandbox` while plenty of CPU remains. Planning subnet size, max Pods per node (`maxPods` in the launch template or managed node group), and whether you use prefix delegation is part of operating EKS, not an afterthought.

Useful checks from the lesson cluster:

```bash rail=cni-version
kubectl -n kube-system get ds aws-node -o jsonpath='{.spec.template.spec.containers[0].image}'
kubectl -n kube-system logs -l k8s-app=aws-node --tail=3
```

```text
602401143452.dkr.ecr.us-east-1.amazonaws.com/amazon-k8s-cni:v1.19.2-eksbuild.1
...
Installed /opt/cni/bin/aws-cni
```

The image tag tracks the add-on version EKS published for our Kubernetes minor version. Upgrade paths live under [update the Amazon VPC CNI](https://docs.aws.amazon.com/eks/latest/userguide/managing-vpc-cni.html).

## Prefix delegation when the subnet is tight

[Increase the available IPv4 addresses](https://docs.aws.amazon.com/eks/latest/userguide/cni-increase-ip-addresses.html) documents **prefix delegation**. Instead of requesting one `/32` per Pod from the subnet, the CNI can request an IPv4 **prefix** (for example a `/28`) on an ENI and assign Pod addresses from that prefix. The same subnet supports more Pods per node because fewer discrete EC2 `AssignPrivateIpAddresses` calls are needed for each sandbox.

The docs list the main environment variables on `aws-node`:

| Variable | Role |
| --- | --- |
| `ENABLE_PREFIX_DELEGATION` | When `true`, the plugin uses prefix delegation on supported instance types. |
| `WARM_PREFIX_TARGET` | How many unassigned prefixes to keep ready on a node. |
| `MINIMUM_IP_TARGET` | Legacy warm secondary IP count when delegation is off. |

![Without prefix delegation a dense node group can exhaust a small subnet while new Pods stay Pending; enabling PREFIX_DELEGATION allocates prefixes on each ENI instead.](/diagrams/k8s-from-zero-46-eks-networking/ip-exhaustion-before-after.svg)

Patching the DaemonSet is the usual lab path. Save what the cluster has first:

```bash rail=backup-aws-node
kubectl -n kube-system get cm amazon-vpc-cni -o yaml > amazon-vpc-cni-backup.yaml
kubectl -n kube-system get cm amazon-vpc-cni -o jsonpath='{.data}' | python3 -m json.tool | head -20
```

Turn delegation on with a merge patch on the ConfigMap data keys the chart reads:

```bash rail=enable-prefix
kubectl -n kube-system set env daemonset/aws-node ENABLE_PREFIX_DELEGATION=true WARM_PREFIX_TARGET=1
kubectl -n kube-system rollout status daemonset/aws-node --timeout=120s
```

After nodes recycle `aws-node`, scale a lab Deployment and confirm addresses still come from the worker subnet CIDR:

```bash rail=scale-frontend
kubectl create ns eks-net-lab 2>/dev/null || true
kubectl -n eks-net-lab apply -f frontend.yaml
kubectl -n eks-net-lab scale deployment frontend --replicas=12
kubectl -n eks-net-lab get pods -o wide
```

```text
NAME                          READY   STATUS    IP           NODE
frontend-6d8f9c7b4d-2h4kp   1/1     Running   10.0.53.41   ip-10-0-52-14...
...
```

If a Pod stays `ContainerCreating`, describe it and read `kube-system` events: the message often names IP exhaustion or an unsupported instance type for delegation. The prefix delegation page lists Nitro requirements and addon versions.

**Custom networking** (`ENIConfig`) gives each node group its own subnet. If you already use custom networking, the same exhaustion math applies per subnet. Security groups for Pods interact with `ENIConfig` (covered next): when both are on, the [security groups for Pods](https://docs.aws.amazon.com/eks/latest/userguide/security-groups-for-pods.html) page says the Pod security group wins over the `ENIConfig` group.

## Security groups for Pods

[Assign security groups to individual Pods](https://docs.aws.amazon.com/eks/latest/userguide/security-groups-for-pods.html) connects Kubernetes Pods to **EC2 security groups**. You gain outbound and inbound rules enforced in the VPC for a Pod's traffic, not only for the whole node. That is how a database security group can allow port 5432 from an application Pod group while other Pods on the same node cannot.

Requirements from the same page matter before you turn it on:

- Linux nodes on Nitro instance types listed as trunking-compatible in the VPC CNI `limits.go` source.
- VPC CNI version 1.11.0 or newer for `POD_SECURITY_GROUP_ENFORCING_MODE=standard` (recommended with Pod Identity later in part 47).
- Not supported on Windows or EKS Auto Mode with the same manifest shape (Auto Mode uses its own `SecurityGroupPolicy` API group).

The lab creates a security group that allows only HTTPS from the corporate CIDR, then binds it to `frontend` with a `SecurityGroupPolicy` CRD after you install the VPC resource controller that ships with modern EKS versions.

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

Describe a Pod and confirm the annotation `vpc.amazonaws.com/pod-eni` appears once the trunk ENI is allocated. Startup can take longer when many Pods churn, because the [resource controller rate-limits](https://docs.aws.amazon.com/eks/latest/userguide/security-groups-for-pods.html) trunking setup.

Read `POD_SECURITY_GROUP_ENFORCING_MODE` on `aws-node`. In `strict` mode, outbound traffic uses the Pod security group and needs a NAT path for internet. In `standard` mode, traffic leaving the VPC can use the node's primary security group, which changes how you write egress rules.

## AWS Load Balancer Controller

Kubernetes does not create ELBs by itself. The [AWS Load Balancer Controller](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/) is a controller Deployment that watches `Ingress`, `Service` (type LoadBalancer), and Gateway API routes, then calls AWS APIs to create or update load balancers and target groups.

For a classic HTTP Service behind an ALB you install:

1. IAM permissions (IRSA or EKS Pod Identity in part 47) allowing `elasticloadbalancing:*` and related EC2 describe calls, scoped by tags where possible.
2. A webhook certificate and the controller manifest or Helm chart.
3. An `IngressClass` named `alb` (the chart can create it).
4. An `Ingress` that references that class.

With the **IP target type**, the controller registers **Pod IPs** directly. That matches the VPC CNI model and avoids an extra kube-proxy hop through instance mode. The controller page describes annotations for schemes (`internet-facing` or `internal`), health check paths, and certificate ARNs on `Ingress` or `Service`.

![The controller reads an Ingress, creates an ALB and target group, and registers Pod VPC IPs as targets.](/diagrams/k8s-from-zero-46-eks-networking/alb-to-pods.svg)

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
NAME       CLASS   HOSTS   ADDRESS                                              PORTS   AGE
frontend   alb     *       k8s-eksnetlab-frontend-a1b2c3d4e5.us-east-1.elb.amazonaws.com   80      3m
```

While the ADDRESS column is empty, describe the Ingress and look at `kubectl -n kube-system logs -l app.kubernetes.io/name=aws-load-balancer-controller`. Common mistakes are missing subnets tags (`kubernetes.io/role/elb`), security groups blocking Node ↔ ALB traffic, or IAM denial on `CreateLoadBalancer`.

Hit the DNS name with curl once the target group reports healthy:

```bash rail=curl-alb
curl -sS -o /dev/null -w "%{http_code}\n" http://k8s-eksnetlab-frontend-a1b2c3d4e5.us-east-1.elb.amazonaws.com/
```

```text
200
```

## Try it end to end

Work in `eks-net-lab`. Replace account-specific IDs in the YAML.

1. **Baseline the CNI.** Record the addon version and whether prefix delegation is already on in your part 45 cluster.

```bash rail=lab-baseline
kubectl -n kube-system get ds aws-node -o wide
kubectl -n kube-system get cm amazon-vpc-cni -o yaml | grep -E 'ENABLE_PREFIX|WARM_'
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

3. **Enable prefix delegation** using the patch above if your subnet is smaller than `/22`. Watch `aws-node` roll and re-run the wide Pod list. Note how many Pods fit before Pending.

4. **Attach a Pod security group** with `frontend-sg.yaml` after creating the EC2 security group. Verify only those Pods received the extra ENI in the EC2 API.

```bash rail=describe-trunk
aws ec2 describe-network-interfaces --filters Name=description,Values="*eks-net-lab*frontend*" --query 'NetworkInterfaces[].{Id:NetworkInterfaceId,Groups:Groups[*].GroupId,Status:Status}' --output table
```

5. **Install or verify the AWS Load Balancer Controller** from the [installation guide](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/). Then apply `frontend-ing.yaml` and wait for ADDRESS.

6. **Tighten public access deliberately.** Change the ALB scheme annotation to `internal`, re-apply, and confirm the DNS name resolves only inside the VPC.



## Warm pool settings and when to change them

The [amazon-vpc-cni-k8s configuration](https://github.com/aws/amazon-vpc-cni-k8s/blob/master/README.md) documents warm IP and warm **prefix** targets. Before a Pod schedules, the CNI tries to keep spare capacity on each node so the kubelet does not wait on EC2 `AssignPrivateIpAddresses` on the hot path. `WARM_ENI_TARGET` and `MINIMUM_IP_TARGET` matter on older settings without prefix delegation. With delegation enabled, `WARM_PREFIX_TARGET` plays the same role for `/28` slices.

In the lab, list the keys the DaemonSet actually exports:

```bash rail=inspect-env
kubectl -n kube-system set env daemonset/aws-node --list | sort
kubectl describe daemonset -n kube-system aws-node | sed -n '/Environment:/,/Mounts:/p'
```

If `ENABLE_PREFIX_DELEGATION` is `false` on a part 45 cluster that uses large bursty Jobs, edit the targets before you import a large Deployment from staging. Jumping straight from defaults to `replicas: 200` without checking subnet capacity is how platform tickets get opened on Friday afternoon.

For **custom networking**, each `ENIConfig` names the subnet and security groups for a node group. The [custom networking section](https://docs.aws.amazon.com/eks/latest/userguide/cni-custom-network.html) shows the `min` alpha annotation on node objects and the `cni.eks.amazonaws.com/eniConfig` label on nodes. Pods still get VPC IPs, but from the subnet in the `ENIConfig` selected for that node rather than the node primary subnet. When you read `kubectl get pod -o wide`, compare the Pod IP to the node internal IP: they should live in the same subnet per config.

```bash rail=eni-config
kubectl get nodes -L eks.amazonaws.com/nodegroup --show-labels | head
kubectl get eniconfigs 2>/dev/null || kubectl get crd eniconfigs.crd.k8s.amazonaws.com
```

## Diagnose IP assignment failures

When assignment fails, three surfaces tell the story: the Pod event, the `aws-node` log line, and EC2 limits for that instance type.

```bash rail=failed-ip
kubectl -n eks-net-lab describe pod "$(kubectl -n eks-net-lab get pods --field-selector status.phase!=Running -o jsonpath='{.items[0].metadata.name}')" | sed -n '/Events:/,$p'
kubectl -n kube-system logs -l k8s-app=aws-node --tail=50 | grep -i -E 'assign|prefix|eni' | tail -5
```

Common strings include `too many IPs already allocated` and `Unmanaged ENI`. The [troubleshooting](https://docs.aws.amazon.com/eks/latest/userguide/troubleshooting.html) page routes CNI failures to addon logs. On the AWS side, `aws ec2 describe-instances --instance-ids $NODE_ID --query 'Reservations[].Instances[].NetworkInterfaces'` shows how many secondary addresses and prefixes sit on each ENI.

Fix paths, ordered from least to most invasive:

1. Enable prefix delegation if instance types support it and the addon is new enough.
2. Add subnet capacity or adjust `maxPods` down per node group so each node draws fewer addresses.
3. Split node groups with `ENIConfig` into subnets sized for peak Pod count.
4. Move to a larger instance family with higher ENI and IP limits (documented in the CNI limits table).

## Load balancer subnets and tags

The controller discovers subnets by tags. Public ALBs expect tags documented in [subnet discovery](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/subnet_discovery/): `kubernetes.io/role/elb` on public subnets and `kubernetes.io/role/internal-elb` on private ones, plus the cluster tag `kubernetes.io/cluster/<name>=shared` or `owned`.

```bash rail=subnet-tags
aws ec2 describe-subnets --filters Name=tag:kubernetes.io/cluster/k8s-ep45,Values=owned,shared --query 'Subnets[].{Id:SubnetId,Tags:Tags}' --output table
```

If `kubectl get ingress` never fills ADDRESS and logs show `could not find any suitable subnets`, fix tags before you chase Ingress manifest syntax. Internal-only Services that still need an ALB reuse the internal tag set. Network Load Balancers use the same discovery rules with different annotations on the `Service`.

## Controller IAM and tags

The controller creates AWS resources with tags that tie back to the cluster. The [IAM policy examples](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/) list `elasticloadbalancing:CreateLoadBalancer`, `RegisterTargets`, and EC2 `Describe` calls. Least privilege means scoping by cluster tag, which part 47 covers for Pod Identity. For this lesson, confirm the controller ServiceAccount annotation or Pod Identity Association exists and matches what the installation guide prints for your release:

```bash rail=lbc-sa
kubectl -n kube-system get sa aws-load-balancer-controller -o yaml | sed -n '/Annotations:/,/ImagePullSecrets:/p'
kubectl -n kube-system get deployment aws-load-balancer-controller -o wide
```

If the Deployment is missing, install from the guide linked in sources before applying Ingress objects. A missing webhook certificate shows up as rejected Ingress updates, not as Pending Pods.

## NetworkPolicy and security groups together

Kubernetes [NetworkPolicy](https://kubernetes.io/docs/concepts/services-networking/network-policies/) filters traffic in the cluster control plane. EC2 security groups filter in the VPC data plane. On EKS you often keep both: NetworkPolicy for east-west segmentation inside the cluster, security groups for Pods when traffic leaves the Pod network interface toward RDS or a corporate prefix list. The AWS docs note Calico policy interacts with `POD_SECURITY_GROUP_ENFORCING_MODE`: use CNI 1.11+ and `standard` if you need both enforcement layers.

Apply a deny-by-default policy in the lab only after your CNI supports it; the [EKS NetworkPolicy guide](https://docs.aws.amazon.com/eks/latest/userguide/cni-network-policy.html) explains the role of the VPC CNI Network Policy agent when you enable it on the addon. This lesson does not turn the agent on; it warns you so a later networking arc does not surprise you.

## Manifest reference snippets

**Instance mode versus IP mode.** Instance mode registers node ports and depends on kube-proxy DNAT. IP mode registers the Pod address directly and matches the VPC CNI tutorial here. Mixed clusters with Fargate use different target rules; our part 45 cluster uses managed node groups on EC2 only.

**Shared Ingress group.** The annotation `alb.ingress.kubernetes.io/group.name` merges rules onto one ALB. That saves cost and keeps one public IP for several microservices. The tradeoff is blast radius on mis-typed paths.

**Shield and WAF.** Annotations can attach WAF ACL ARNs. Those live outside Kubernetes but show up on the same Ingress object, which operators like because Git tracks intent.

## Deeper lab: saturation without breaking prod

Run saturation in `eks-net-lab` only. Create a Job that starts Pods until one stays Pending, record how many Running Pods you had, then delete the Job and scale `aws-node` back if you changed env:

```bash rail=saturate
kubectl -n eks-net-lab create job net-saturate --image=public.ecr.aws/docker/library/busybox:1.36 -- /bin/sh -c 'sleep 3600'
kubectl -n eks-net-lab patch job net-saturate -p '{"spec":{"parallelism":40,"completions":40}}' 2>/dev/null || kubectl -n eks-net-lab scale job/net-saturate --replicas=40
kubectl -n eks-net-lab get pods | grep -c Running
kubectl -n eks-net-lab delete job net-saturate --cascade=foreground --wait=false
```

Compare Running count before and after prefix delegation. Document the number in your runbook; it is the practical headroom for burst scale in that subnet.

## Homework for your cluster

These items do not need answers in the post; they connect part 45 to the next week of operations.

1. Draw your worker subnet CIDR and mark how many /28 prefixes fit at your instance `maxPods` and delegation setting.
2. List which Services still use `NodePort` and whether any Ingress still sets `target-type: instance`.
3. Export your `amazon-vpc-cni` env to git (redacted account) so the next addon upgrade is a diff, not a surprise rollout.
4. Confirm public and private subnet tags for the load balancer controller before you expose a customer-facing hostname.


## How kube-proxy still matters

Even with VPC-routable Pod IPs, **ClusterIP** Services rely on kube-proxy (or eBPF replacements) unless you adopt kube-proxy-less Service networking. The [Service](https://kubernetes.io/docs/concepts/services-networking/service/) virtual IP still DNATs to backends for in-cluster clients. The ALB in this lesson bypasses ClusterIP for **north-south** traffic by targeting Pod IPs. East-west traffic from another Pod still hits `frontend.eks-net-lab.svc` unless you hardcode Pod IPs, which you should not.

When you `kubectl run curl --rm -it --image=curlimages/curl -- curl http://frontend.eks-net-lab.svc`, packets hairpin through kube-proxy rules on the node. When the ALB sends traffic, it goes VPC-routable to the Pod ENI. Debug with:

```bash rail=curl-in-cluster
kubectl -n eks-net-lab run curl-test --rm -it --restart=Never --image=curlimages/curl --command -- curl -sS -o /dev/null -w "%{http_code}\n" http://frontend.eks-net-lab.svc/
```

Expect `200`. If in-cluster works but the ALB does not, compare security groups on node, Pod trunk ENI, and the ALB.

## Fargate networking contrast (why this lesson is EC2)

[Fargate Pods](https://docs.aws.amazon.com/eks/latest/userguide/fargate.html) get an address from a dedicated elastic network interface per Pod, not from the prefix pool on a shared node. Prefix delegation and many `aws-node` settings in this lesson target EC2 managed node groups from part 45. If you add a Fargate profile later, revisit IP planning separately; the exhaustion pattern is per-ENI per-Pod, not per-node warm pool.

## Addon upgrades during maintenance

EKS publishes a new **amazon-vpc-cni** addon about each Kubernetes release. Upgrade with `aws eks update-addon --cluster-name ... --addon-name vpc-cni --addon-version ...` or the console. Before you upgrade production, snapshot `kubectl -n kube-system get ds aws-node -o yaml` and run the upgrade on a staging cluster first. The release notes in the [aws/amazon-vpc-cni-k8s](https://github.com/aws/amazon-vpc-cni-k8s/releases) repository list breaking changes for enforcement mode and NetworkPolicy.

```bash rail=addon-version
aws eks describe-addon --cluster-name k8s-ep45 --addon-name vpc-cni --query 'addon.{version:addonVersion,status:status}'
```

## IPv6 family pointer

Clusters with `kubernetesNetworkConfig.ipFamily=ipv6` use IPv6 address assignment described in [Learn about IPv6](https://docs.aws.amazon.com/eks/latest/userguide/cni-ipv6.html). This lesson keeps IPv4 because our part 45 lab did. Security groups for Pods on IPv6 families have version gates in the docs; read that page before you dual-stack a cluster that already runs the manifests here.

## Readiness gates and Ingress

AWS Load Balancer Controller respects readiness. Pods that fail probes are not registered in the target group until they pass. If you see `501` or target unhealthy in the ELB console while Pods show `Running`, widen the probe or fix the application port mismatch. The Ingress annotation `alb.ingress.kubernetes.io/healthcheck-interval-seconds` tunes how aggressive the ALB checks are.

```bash rail=target-health
aws elbv2 describe-target-health --target-group-arn "$TG_ARN" --query 'TargetHealthDescriptions[].{IP:Target.Id,State:TargetHealth.State,Reason:TargetHealth.Reason}' --output table
```

Find `TG_ARN` on the target group attached to the ALB the controller created, or use the AWS console.

## Cost and chargeback notes

Every Pod IP is a real address that could have been an ENI on a bastion. ELBs bill hourly plus LCU. Prefix delegation reduces **subnet** pressure but does not replace ELB cost control. Tag Ingress with `tags` annotations from the controller guide so FinOps can allocate ALBs to teams. That tagging is IAM-gated the same way resource creation is.

## Command timeline for the instructor

| Step | Purpose |
| --- | --- |
| Baseline `aws-node` | Know addon version before patches |
| Deploy `frontend` | Create Pod IPs to observe |
| Patch delegation | Increase headroom |
| Saturate Job | Measure headroom |
| SecurityGroupPolicy | Per-Pod SG |
| Ingress + curl | North-south path |

Stick to this order on workshop day so learners see IP addresses before load balancers obscure them behind DNS.

## Glossary (EKS networking)

| Term | Meaning |
| --- | --- |
| VPC CNI | amazon-vpc-cni-k8s; assigns VPC IPs to Pods |
| Prefix delegation | Assign /28 (or similar) prefixes per ENI |
| Warm target | Spare IPs or prefixes held before Pod create |
| Trunk ENI | Shared ENI for security groups on Pods |
| Target type IP | ELB registers Pod addresses |
| aws-node | DaemonSet running the CNI on each EC2 node |

## Verify links in your cluster

These URLs should open the pages cited in the prose body; add them to your bookmark folder when operating EKS:

- [Managing the VPC CNI](https://docs.aws.amazon.com/eks/latest/userguide/managing-vpc-cni.html)
- [Increase IP addresses](https://docs.aws.amazon.com/eks/latest/userguide/cni-increase-ip-addresses.html)
- [Security groups for Pods](https://docs.aws.amazon.com/eks/latest/userguide/security-groups-for-pods.html)
- [Install AWS Load Balancer Controller](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/deploy/installation/)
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

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/), and the [AWS Load Balancer Controller documentation](https://kubernetes-sigs.github.io/aws-load-balancer-controller/latest/). Amazon Web Services, AWS, and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation.*


```rail
id: "cni-version"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. If present, the namespace scope for this CLI request."
      - token: "kube-system"
        text: "The namespace where cluster add-ons including aws-node run."
      - token: "get"
        text: "Display one or many resources."
      - token: "ds"
        text: "Short name for DaemonSet."
      - token: "aws-node"
        text: "The Amazon VPC CNI DaemonSet on EKS."
      - token: "-o"
        text: "Short form of --output."
      - token: "jsonpath"
        text: "Print fields using a jsonpath expression."
      - token: "logs"
        text: "Print the logs for a container in a Pod."
      - token: "-l"
        text: "Label selector."
      - token: "k8s-app=aws-node"
        text: "Labels on the VPC CNI Pods."
      - token: "--tail=3"
        text: "Only the last three lines of each log."
```

```rail
id: "enable-prefix"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "set"
        text: "The kubectl subcommand to set environment variables on a Pod template."
      - token: "env"
        text: "Subcommand under set."
      - token: "daemonset/aws-node"
        text: "The VPC CNI DaemonSet resource."
      - token: "ENABLE_PREFIX_DELEGATION=true"
        text: "Environment variable documented by AWS to turn on prefix delegation."
      - token: "WARM_PREFIX_TARGET=1"
        text: "How many spare IPv4 prefixes to keep warm on each node."
      - token: "rollout"
        text: "Manage rollouts of a Deployment, DaemonSet or StatefulSet."
      - token: "status"
        text: "Wait until the rollout completes or fails."
      - token: "--timeout=120s"
        text: "Give up waiting after 120 seconds."
```

```rail
id: "apply-ingress"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "apply"
        text: "Apply a configuration from a file."
      - token: "-f"
        text: "Short form of --filename."
      - token: "frontend-ing.yaml"
        text: "The Ingress manifest for the lab Service."
      - token: "get"
        text: "Display resources."
      - token: "ingress"
        text: "The Ingress kind."
      - token: "frontend"
        text: "The Ingress name in the lab."
      - token: "-w"
        text: "Watch for changes; keeps printing until you interrupt."
```

```rail
id: "apply-frontend"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "apply"
        text: "Apply a configuration from a file."
      - token: "frontend.yaml"
        text: "Deployment and Service for the lab."
      - token: "custom-columns"
        text: "Print a table with arbitrary columns from jsonpath fields."
      - token: "IP:.status.podIP"
        text: "Each Pod's VPC address assigned by the CNI."
```

```rail
id: "backup-aws-node"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get"
        text: "Display resources."
      - token: "cm"
        text: "Short for ConfigMap."
      - token: "amazon-vpc-cni"
        text: "Legacy ConfigMap name; some clusters store env only on the DaemonSet."
      - token: "-o yaml"
        text: "Write the full object as YAML for backup."
```

```rail
id: "scale-frontend"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "create"
        text: "Create a resource."
      - token: "ns"
        text: "Short for namespace."
      - token: "eks-net-lab"
        text: "Lab namespace for this lesson."
      - token: "scale"
        text: "Change the desired size of a workload."
      - token: "deployment"
        text: "Resource type."
      - token: "--replicas=12"
        text: "Stress the node for IP assignment."
      - token: "get"
        text: "List Pods with node and IP columns via -o wide."
```

```rail
id: "lab-baseline"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws-node"
        text: "DaemonSet to inspect before changing networking."
      - token: "grep"
        text: "Shell filter; here shows prefix-related keys in the ConfigMap."
```

```rail
id: "curl-alb"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl"
        text: "HTTP client."
      - token: "-sS"
        text: "Silent on progress but still show errors."
      - token: "-o /dev/null"
        text: "Discard the body."
      - token: "-w"
        text: "Print a format string after the transfer."
      - token: "%{http_code}"
        text: "HTTP status code only."
```

```rail
id: "apply-sgp"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "AWS CLI."
      - token: "ec2"
        text: "EC2 service commands."
      - token: "create-security-group"
        text: "Create a VPC security group."
      - token: "authorize-security-group-ingress"
        text: "Add an inbound rule."
```

```rail
id: "describe-trunk"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-network-interfaces"
        text: "List ENIs and security groups for trunk attachments."
      - token: "--filters"
        text: "Limit results; here by ENI description containing the workload."
      - token: "--query"
        text: "JMESPath projection for table output."
```


```rail
id: "inspect-env"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "set"
        text: "kubectl subcommand to change object fields."
      - token: "env"
        text: "When used with --list, prints environment variables on the DaemonSet template."
      - token: "describe"
        text: "Shows detailed state including Environment on containers."
```

```rail
id: "eni-config"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "-L"
        text: "Add a label column to get output."
      - token: "eks.amazonaws.com/nodegroup"
        text: "EKS label tying a node to a managed node group."
```

```rail
id: "failed-ip"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe"
        text: "Show Pod events for CNI failures."
      - token: "field-selector"
        text: "Pick a non-Running Pod name for the example."
```

```rail
id: "subnet-tags"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws ec2 describe-subnets"
        text: "Verify ELB discovery tags on subnets used by the cluster."
```

```rail
id: "lbc-sa"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws-load-balancer-controller"
        text: "ServiceAccount and Deployment installed by the LBC chart."
```

```rail
id: "saturate"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "job"
        text: "Create many Pods quickly to test IP headroom."
      - token: "parallelism"
        text: "How many Pods the Job runs at once."
```

```rail
id: "curl-in-cluster"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "run"
        text: "Create a one-off Pod for a command."
      - token: "frontend.eks-net-lab.svc"
        text: "In-cluster DNS name for the Service."
```
```rail
id: "addon-version"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-addon"
        text: "Read the managed vpc-cni addon version EKS reports."
```
```rail
id: "target-health"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-target-health"
        text: "See why the ALB marks Pod IPs unhealthy."
```
