---
title: "Kubernetes from Zero, part 63: DNS, CoreDNS and NodeLocal cache"
description: "Read resolv.conf search domains and ndots, debug CoreDNS lookups, and see how NodeLocal DNSCache shortens the path."
pubDate: "2027-01-13T22:00:00Z"
series: k8s-from-zero
series_order: 63
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - dns
  - coredns
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-63-dns-and-coredns-be4e312b.jpg
heroAlt: "Concentric teal paper rings catch a pale beam above a coral paper reef, with a rolled cream scroll on sand at the lower left."
author: desk-bot
lessonKit:
  id: k8s-63
wildness:
  rating: 2
  verified: "Pod resolv.conf and CoreDNS pod lookup ran on kind v1.37.0 on 1 Jan 2027"
  claimed: "Search domains, ndots, kube-dns Service name and NodeLocal behaviour from kubernetes.io"
verdict: "Pods search their namespace first. CoreDNS answers through the kube-dns Service. NodeLocal DNSCache can keep that lookup on the node."
sources:
  - title: "DNS for Services and Pods"
    url: https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
  - title: "Debugging DNS Resolution"
    url: https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/
  - title: "Using NodeLocal DNSCache"
    url: https://kubernetes.io/docs/tasks/administer-cluster/nodelocaldns/
  - title: "Kubernetes from Zero, part 8: Services"
    url: https://aitamer.news/posts/k8s-from-zero-08-services/
  - title: "Kubernetes from Zero, part 62: Services under the hood"
    url: https://aitamer.news/posts/k8s-from-zero-62-services-under-the-hood/
---

[Part 8](https://aitamer.news/posts/k8s-from-zero-08-services/) called a Service by name. [Part 62](https://aitamer.news/posts/k8s-from-zero-62-services-under-the-hood/) followed the ClusterIP after the name resolved. This lesson opens the DNS path: what kubelet writes into `/etc/resolv.conf`, how CoreDNS answers, how to debug a failed lookup, and what NodeLocal DNSCache changes.

The [DNS for Services and Pods](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/), [Debugging DNS Resolution](https://kubernetes.io/docs/tasks/administer-cluster/dns-debugging-resolution/), and [NodeLocal DNSCache](https://kubernetes.io/docs/tasks/administer-cluster/nodelocaldns/) pages were opened on 1 January 2027. The debug and NodeLocal pages were last modified on 26 August 2026, including a kube-dns deprecation note. On a kind cluster that day, a Pod `resolv.conf` listed nameserver `10.96.0.10`, the search list for `default`, and `ndots:5`. A query sent straight to a CoreDNS Pod IP resolved `kubernetes.default.svc.cluster.local` to `10.96.0.1`. Example addresses in the docs are illustrations.

Reading time is about 20 minutes. An optional DNS debug lab is about 15 minutes and needs a cluster with CoreDNS.

## What you will build

1. A reading of Pod `resolv.conf`: nameserver, search list, and `ndots:5`.
2. The Service DNS names that are stable API, and the names that are implementation details.
3. A debug sequence: resolv.conf, CoreDNS Pods, the `kube-dns` Service, EndpointSlices, logs.
4. A picture of NodeLocal DNSCache on each node.

![kubelet writes nameserver, search domains, and ndots:5.](/diagrams/k8s-from-zero-63-dns-and-coredns/resolv-search.svg)

## What kubelet writes into the Pod

The [DNS](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/) page says kubelet configures each Pod so containers can look up Services by name. A typical Linux Pod file looks like this:

```text
nameserver 10.96.0.10
search default.svc.cluster.local svc.cluster.local cluster.local
options ndots:5
```

The nameserver is the cluster DNS Service IP. The search list starts with the Pod's own namespace. `ndots:5` means a name with fewer than five dots is tried against the search list before it is treated as absolute.

A Pod in `test` that asks for `data` looks in `test`. It does not find a Service named `data` in `prod`. The query `data.prod` or `data.prod.svc.cluster.local` does. That namespace rule is the most common "Service exists but DNS fails" bug.

`dnsPolicy` defaults to `ClusterFirst` when unset. `Default` inherits the node's resolver. `ClusterFirstWithHostNet` is required for host-network Pods that still want cluster DNS. `None` ignores cluster DNS and uses `dnsConfig` only.

Windows Pods behave differently: they use one DNS suffix, and `ClusterFirstWithHostNet` is not supported. This series lab is Linux kind.

## Which names are stable

Normal Services get A and AAAA records at `my-svc.my-namespace.svc.cluster.local`, pointing at the ClusterIP. Headless Services use the same name and return the Pod IPs.

Named ports get SRV records of the form `_port-name._port-protocol.my-svc.my-namespace.svc.cluster.local`.

Pod hostnames are a separate feature. A Pod with `hostname` and `subdomain` can get an A record under a headless Service of the same name as the subdomain. The DNS page says other layouts that happen to work are implementation details and can change.

`setHostnameAsFQDN: true` makes both `hostname` and `hostname --fqdn` return the FQDN. Linux hostnames are limited to 64 characters, so a long FQDN can leave the Pod Pending.

## CoreDNS and the kube-dns name

The debug page says the Service for CoreDNS is still named `kube-dns`, for compatibility with the original kube-dns. CoreDNS Pods still use the label `k8s-app=kube-dns`. Look for those names when you debug. Do not assume a Service named `coredns` exists.

![The Service is named kube-dns. CoreDNS Pods answer. Other names forward upstream.](/diagrams/k8s-from-zero-63-dns-and-coredns/coredns-path.svg)

CoreDNS reads a Corefile from the `coredns` ConfigMap in `kube-system`. The kubernetes plugin answers cluster names. The forward plugin sends other names to upstream resolvers. Cache, health, and reload plugins are common in the default Corefile.

CoreDNS needs RBAC to list Services and EndpointSlices. The debug page shows `system:coredns` with list and watch on endpoints, namespaces, pods, services, and endpointslices. Missing EndpointSlice permission can produce `SERVFAIL` for Service names.

## Debug sequence

The debug page uses a `dnsutils` Pod and `nslookup kubernetes.default`. A working cluster returns the kubernetes Service ClusterIP.

When lookup fails, walk this list:

1. `kubectl exec dnsutils -- cat /etc/resolv.conf` and confirm nameserver, search, and ndots.
2. `kubectl get pods -n kube-system -l k8s-app=kube-dns` and confirm CoreDNS is Running.
3. `kubectl logs -n kube-system -l k8s-app=kube-dns` and look for errors.
4. `kubectl get svc -n kube-system kube-dns` and confirm ClusterIP and port 53.
5. `kubectl get endpointslice -n kube-system -l kubernetes.io/service-name=kube-dns` and confirm endpoints.
6. If names are right and Pods are up, add the `log` plugin to the Corefile, query again, and read CoreDNS logs.

A query that omits the namespace stays in the Pod's namespace. From a Pod in `default`, `nslookup kubernetes` works because that Service lives in `default`. `nslookup kube-dns` fails unless you ask for `kube-dns.kube-system`.

Known issues on the debug page include systemd-resolved stub files on nodes, the glibc three-nameserver limit, and old Alpine images whose musl resolver mishandled large UDP replies. kind nodes and current images usually avoid those. If a custom image fails DNS while `dnsutils` works, suspect the image resolver.

## NodeLocal DNSCache

[NodeLocal DNSCache](https://kubernetes.io/docs/tasks/administer-cluster/nodelocaldns/) is stable since Kubernetes v1.18. It runs a DNS cache as a DaemonSet. Pods in `ClusterFirst` mode normally send queries to the CoreDNS ClusterIP, which kube-proxy DNATs to a CoreDNS Pod that may sit on another node. With NodeLocal DNSCache, Pods query a cache on the same node. Cache misses for cluster names go on to CoreDNS.

![A DaemonSet caches DNS on the node. Cache misses for cluster names go to CoreDNS.](/diagrams/k8s-from-zero-63-dns-and-coredns/nodelocal-dnscache.svg)

The docs list the reasons: lower latency when CoreDNS is remote, fewer DNAT and conntrack entries, the option to upgrade cache-to-CoreDNS traffic to TCP, node-level metrics, and negative caching.

The listen address must not collide with cluster IPs. The docs recommend a link-local IPv4 address such as one from `169.254.0.0/16`, or a unique local IPv6 address. In iptables kube-proxy mode, the cache can listen on both the local address and the CoreDNS ClusterIP. In IPVS mode it listens only on the local address, and kubelet `--cluster-dns` must change.

kind does not enable NodeLocal DNSCache by default. Treat it as a production cluster option, not a kind default.

## Headless names and StatefulSets

A headless Service returns Pod IPs for `my-svc.my-namespace.svc.cluster.local`. StatefulSet Pods also get names of the form `web-0.web.my-namespace.svc.cluster.local` when the Service name matches the StatefulSet service name. Part 14 used that identity. If those names fail, check that the Service is headless, that the Pod is Ready or that `publishNotReadyAddresses` is set, and that the Pod `hostname` and `subdomain` fields match the Service.

`publishNotReadyAddresses: true` is for peers that must find a Pod before it is Ready, such as some clustered databases. Leave it false for ordinary HTTP Services so DNS does not hand out starting Pods.

## From name to ClusterIP to Pod

DNS only returns an address. After `web.shop.svc.cluster.local` resolves to a ClusterIP, the packet path in part 62 takes over. A successful `nslookup` with a failing `curl` is a Service or policy problem. A failing `nslookup` is a DNS problem. Run both checks. They take a minute and stop you from restarting CoreDNS when the Service selector is wrong.

## Optional debug lab

Safety: this lab creates a `dnsutils` Pod in `default`. Delete it when you finish. Editing the CoreDNS ConfigMap can break cluster DNS; skip the `log` plugin unless you are ready to revert it.

```bash
kubectl apply -f https://k8s.io/examples/admin/dns/dnsutils.yaml
kubectl wait --for=condition=Ready pod/dnsutils --timeout=60s
kubectl exec dnsutils -- cat /etc/resolv.conf
kubectl exec dnsutils -- nslookup kubernetes.default
kubectl exec dnsutils -- nslookup kube-dns.kube-system
kubectl get pods -n kube-system -l k8s-app=kube-dns
kubectl delete pod dnsutils
```

Expected results: `resolv.conf` shows a cluster nameserver and `ndots:5`. `kubernetes.default` resolves. `kube-dns.kube-system` resolves to the DNS Service IP.

If `nslookup` fails, follow the debug sequence above before you restart random Pods.

## ndots and extra lookups

`ndots:5` means `api.example.com` has fewer than five dots, so the resolver first tries `api.example.com.default.svc.cluster.local`, then the other search domains, and only then the absolute name. That is correct for short Service names. It also means an external name can generate several NXDOMAIN answers before it succeeds. Applications that call many external hosts sometimes set a trailing dot, `api.example.com.`, to skip the search list. Custom `dnsConfig` can lower `ndots` for a Pod that mostly talks outside the cluster. Change that only when you have measured the extra lookups.

A fully qualified cluster name such as `web.shop.svc.cluster.local.` is the stable form. Short names are convenient inside one namespace and fragile across namespaces.

## Corefile pieces

A default Corefile usually includes:

- `errors` and `health` for process health
- `kubernetes cluster.local` to answer cluster names from the API
- `prometheus` metrics
- `forward . /etc/resolv.conf` for names outside the cluster
- `cache` for recent answers
- `loop` and `reload` so a bad forward loop is detected and ConfigMap edits take effect

The debug page shows adding `log` while you investigate. Remove `log` after the incident so CoreDNS does not write a line per query forever.

CoreDNS watches the API. If CoreDNS cannot list Services, cluster names fail even when the Pods are Running. Check the `system:coredns` ClusterRole before you rebuild the Deployment.

## Troubleshooting DNS

`nslookup` fails for every name: CoreDNS is down, the `kube-dns` Service has no endpoints, or the Pod nameserver is wrong.

Only cross-namespace names fail: the query omitted the namespace.

Only external names fail: the forward path or the node upstream resolver is broken. Cluster names can still work.

Intermittent timeouts around 5 or 10 seconds: UDP loss or conntrack pressure. NodeLocal DNSCache is one documented mitigation on clusters that can install it.

A custom image fails while `dnsutils` works: the image may ship a broken resolver, an old Alpine musl, or its own `resolv.conf`.

After a Corefile edit, wait for the reload. The debug page says propagation can take a minute or two.

## Cluster domain defaults

Most clusters use `cluster.local` as the cluster domain. The DNS page writes names as `my-svc.my-namespace.svc.cluster-domain.example` because the domain is configurable. kind and kubeadm default to `cluster.local`. If a lookup for `kubernetes.default.svc.cluster.local` fails and a lookup for the short name works, check the cluster domain in the Corefile and in the Pod search list. A custom domain must match in CoreDNS, kubelet, and every Pod.

`kubectl get configmap coredns -n kube-system -o yaml` shows the Corefile. Read it before you edit it. A missing `kubernetes` plugin stops cluster names. A broken `forward` plugin stops external names. Those are different incidents.

Keep one debug Pod image that has `nslookup`. BusyBox `nslookup` is enough for this lesson. If the image cannot resolve names, try a second image before you blame CoreDNS. Record the nameserver, the search list, and the exact query you ran. Those three lines usually show whether the bug is the Pod resolver, the namespace, or CoreDNS itself. If the nameserver is not the cluster DNS IP, fix kubelet or the Pod dnsPolicy before you restart CoreDNS.

## What to remember

- Short names search the Pod namespace first. Cross-namespace calls need `service.namespace`.
- The cluster DNS Service is named `kube-dns`. CoreDNS Pods keep the `k8s-app=kube-dns` label.
- Debug resolv.conf, CoreDNS Pods, the Service, EndpointSlices, then logs.
- NodeLocal DNSCache keeps lookups on the node. kind does not enable it by default.
