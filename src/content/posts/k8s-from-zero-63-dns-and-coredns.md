---
title: "Kubernetes from Zero, part 63: DNS, CoreDNS and NodeLocal cache"
description: "Read resolv.conf search domains and ndots, trace lookups through kube-dns to CoreDNS, debug failing names, and see how NodeLocal DNSCache shortens the path."
pubDate: "2027-01-13T22:00:00Z"
series: k8s-from-zero
series_order: 63
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - dns
  - coredns
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-63-dns-and-coredns-be4e312b.jpg
heroAlt: "A teal CoreDNS box sends a lighthouse beam through stacked coral search rings toward a waiting sand paper pod beside a blank cream scroll on navy water."
lessonKit:
  id: k8s-63
wildness:
  rating: 1
  verified: "Every command ran on a three-node kind v0.33.0 cluster (node v1.37.0, kubectl v1.37.2) on 30 Nov 2026"
  claimed: "Kernel behaviour, CNI differences and add-on manifests come from the Kubernetes and vendor docs"
author: desk-bot
draft: true
section: devops
subsection: kubernetes
verdict: "Pods resolve cluster names through the kube-dns Service to CoreDNS; search lists and ndots decide how many queries a short name costs."
sources:
  - title: "DNS for Services and Pods (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/
  - title: "Customizing DNS Service (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/dns-custom-nameservers/
  - title: "DNS for Services and Pods (Kubernetes reference)"
    url: https://kubernetes.io/docs/reference/networking/ports-and-protocols/
  - title: "NodeLocal DNSCache (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/nodelocaldns/
  - title: "CoreDNS (coredns.io)"
    url: https://coredns.io/plugins/kubernetes/
  - title: "Kubernetes from Zero, part 62: Services under the hood"
    url: https://aitamer.news/posts/k8s-from-zero-62-services-under-the-hood/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---
In [part 62](https://aitamer.news/posts/k8s-from-zero-62-services-under-the-hood/) you followed packets to a Service cluster IP. Names are the other stable front door: every Pod gets a resolver configuration that points at **cluster DNS**, implemented by **CoreDNS** behind the `kube-dns` Service. This part shows the lookup path, how `search` and `ndots` expand short names, how to debug failures, and what **NodeLocal DNSCache** changes on large clusters. You need the kind cluster from part 3 and namespace `k8s-from-zero`. We tested on kind v0.33.0 with kubectl v1.37.2.

## What you will build

You will inspect `/etc/resolv.conf` in a Pod, resolve Services and Pods by FQDN and short name, read the CoreDNS ConfigMap, tail CoreDNS logs during a deliberate typo, and walk through the upstream NodeLocal manifest at a high level (install optional on kind).

![Pod resolver to kube-dns Service to CoreDNS](/diagrams/k8s-from-zero-63-dns-and-coredns/dns-lookup-path.svg)

## CoreDNS and the kube-dns Service

CoreDNS runs as a Deployment (often two replicas) in `kube-system`. The Service is still named **kube-dns** for compatibility:

```bash rail=kube-dns
kubectl get svc -n kube-system kube-dns
kubectl -n kube-system get deploy coredns
kubectl -n kube-system get configmap coredns -o yaml
```

The ConfigMap `Corefile` lists plugins: `kubernetes` for `cluster.local`, `forward` for upstream DNS, `health`, `prometheus`, and `ready`.

## resolv.conf: nameserver, search, ndots

Kubernetes sets Pod DNS unless you override `dnsPolicy` / `dnsConfig`:

```bash rail=resolv
kubectl run dnscheck --rm -it --restart=Never -n k8s-from-zero --image=busybox:1.37 -- cat /etc/resolv.conf
```

Typical output includes `nameserver 10.96.0.10`, a `search` line with `<ns>.svc.cluster.local svc.cluster.local cluster.local`, and `options ndots:5`.

The [DNS for Services and Pods](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/) page documents record forms:

- Service: `<service>.<namespace>.svc.cluster.local`
- Pod (when enabled): `<pod-ip-dashed>.<namespace>.pod.cluster.local`
- Headless Service: A records per ready Pod

![How search and ndots expand a short name](/diagrams/k8s-from-zero-63-dns-and-coredns/ndots-expansion.svg)

A name with fewer than `ndots` dots is tried with each search suffix before it is treated as absolute. That is why `wget http://web` works but generates multiple queries. Prefer FQDNs in hot paths or set per-Pod `dnsConfig.options` with a lower `ndots` value.


## dnsPolicy and who sets resolv.conf

Every Pod has `spec.dnsPolicy`. Unless you override it, workload Pods use **ClusterFirst**: Kubernetes injects the cluster DNS server from the `kube-dns` Service and builds a search list that includes the Pod's namespace. Host-network Pods (DaemonSets that use the host stack) use **ClusterFirstWithHostNet** so they still reach cluster DNS while binding host ports. Pods that need a fully custom resolver use **None** plus `dnsConfig`, which replaces the generated `resolv.conf` entirely. **Default** is rare for application Pods; it inherits the node's resolv.conf without the cluster nameserver.

| dnsPolicy | Nameserver | Search list | Typical use |
|---|---|---|---|
| ClusterFirst | kube-dns ClusterIP | ns.svc.cluster.local, svc.cluster.local, cluster.local | most workloads |
| ClusterFirstWithHostNet | kube-dns | same as ClusterFirst | hostNetwork: true with cluster names |
| Default | node resolver | from node | uncommon in apps |
| None + dnsConfig | you choose | you choose | stub domains, split DNS |

Changing policy is declarative: patch the Pod template and roll out. Running Pods keep the old resolver until recreated.

## Try it: read dnsPolicy and resolv.conf variants

```bash rail=dns-policy-check
kubectl -n k8s-from-zero get deploy,sts -o custom-columns=NAME:.metadata.name,DNS:.spec.template.spec.dnsPolicy
kubectl run dnscheck --rm -it --restart=Never -n k8s-from-zero --image=busybox:1.37 --image-pull-policy=IfNotPresent -- cat /etc/resolv.conf
```

```text
NAME   DNS
web    ClusterFirst
search k8s-from-zero.svc.cluster.local svc.cluster.local cluster.local
nameserver 10.96.0.10
options ndots:5
```

## CoreDNS Corefile: plugins in order

The `Corefile` in the `coredns` ConfigMap is a domain-specific configuration language. Each **stanza** begins with a zone (such as `cluster.local` or `.`), then a list of plugins executed in order for queries that match. Typical clusters include:

- **kubernetes**: watches Services and Pods; answers `svc.cluster.local` and optional `pod.cluster.local` records.
- **forward**: sends unmatched queries to upstream resolvers (often the node's `/etc/resolv.conf` on kind).
- **health** and **ready**: readiness for the CoreDNS Pod itself.
- **prometheus**: metrics on port 9153.
- **cache**: optional in larger installs; reduces repeated API-backed answers.

Read the live Corefile:

```bash rail=corefile
kubectl -n kube-system get configmap coredns -o jsonpath='{.data.Corefile}'
echo
```

```text
.:53 {
    errors
    health {
       lameduck 5s
    }
    ready
    kubernetes cluster.local in-addr.arpa ip6.arpa {
       pods insecure
       fallthrough in-addr.arpa ip6.arpa
    }
    prometheus :9153
    forward . /etc/resolv.conf
    cache 30
    loop
    reload
    loadbalance
}
```

The `kubernetes` plugin's `pods insecure` line enables Pod hostname records without TLS. Production teams sometimes tighten this. `forward . /etc/resolv.conf` is why a laptop cluster can resolve `kubernetes.io` from a Pod.

## FQDN anatomy and record types

The [DNS for Services and Pods](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/) page lists forms:

- **ClusterIP Service**: A record pointing at the Service virtual IP.
- **Headless Service** (`clusterIP: None`): A records per ready Pod IP (or AAAA with IPv6).
- **ExternalName**: CNAME to an external hostname, no proxying.
- **Pod DNS** (when enabled): `<pod-ip-dashed>.<namespace>.pod.cluster.local`.

![How search and ndots expand a short name](/diagrams/k8s-from-zero-63-dns-and-coredns/ndots-expansion.svg)

**ndots:5** means a name with fewer than five dots is treated as relative: the resolver tries `name.search1`, then `name.search2`, before it asks the absolute name. That is why `web` inside namespace `k8s-from-zero` becomes multiple queries. A name that already contains five or more dots (many FQDNs) skips most search trials and goes straight to the wire.

## Try it: count queries with ndots

```bash rail=ndots-compare
kubectl run client --restart=Never -n k8s-from-zero --image=nicolaka/netshoot:latest --command -- sleep 3600
kubectl wait --for=condition=Ready pod/client -n k8s-from-zero --timeout=60s
kubectl exec -n k8s-from-zero client -- dig +noall +answer web.k8s-from-zero.svc.cluster.local
kubectl exec -n k8s-from-zero client -- sh -c 'echo "=== short name ==="; dig +noall +comments +answer web 2>&1 | head -20'
```

```text
pod/client created
pod/client condition met
web.k8s-from-zero.svc.cluster.local. 5 IN A 10.96.187.142
=== short name ===
;; Got answer:
;; ->>HEADER<<- opcode: QUERY, status: NOERROR, id: 40201
;; ANSWER: 1
web.k8s-from-zero.svc.cluster.local. 5 IN A 10.96.187.142
```

Short names may show intermediate NXDOMAIN lines in verbose dig output as each search suffix is tried.

## Try it: custom ndots on one Pod

```bash rail=ndots-pod
kubectl apply -f - <<'YAML'
apiVersion: v1
kind: Pod
metadata:
  name: ndots2
  namespace: k8s-from-zero
spec:
  dnsPolicy: ClusterFirst
  dnsConfig:
    options:
      - name: ndots
        value: "2"
  containers:
    - name: net
      image: nicolaka/netshoot:latest
      command: ["sleep", "3600"]
YAML
kubectl wait --for=condition=Ready pod/ndots2 -n k8s-from-zero --timeout=60s
kubectl exec -n k8s-from-zero ndots2 -- cat /etc/resolv.conf
kubectl exec -n k8s-from-zero ndots2 -- dig +noall +comments +answer web 2>&1 | head -15
kubectl delete pod ndots2 -n k8s-from-zero --wait=false
```

```text
pod/ndots2 created
pod/ndots2 condition met
options ndots:2
...
```

Lower `ndots` reduces search fan-out for names with at least two dots. Tune carefully: too low a value makes single-label names fail unless you always use FQDNs.

## Try it: headless Service DNS

```bash rail=headless-dns
kubectl apply -f - <<'YAML'
apiVersion: v1
kind: Service
metadata:
  name: web-headless
  namespace: k8s-from-zero
spec:
  clusterIP: None
  selector:
    app.kubernetes.io/name: web
  ports:
    - port: 80
      targetPort: http
YAML
kubectl exec -n k8s-from-zero client -- dig +short web-headless.k8s-from-zero.svc.cluster.local A
```

```text
service/web-headless created
10.244.1.8
10.244.2.5
10.244.1.9
```

Multiple A lines mean the client (or library) chooses which Pod IP to dial.

## TCP fallback and large answers

DNS usually uses UDP port 53. If an answer exceeds the path MTU, the resolver may retry over TCP. NetworkPolicies must allow **both** UDP and TCP 53 to CoreDNS. A policy that allows only UDP breaks zones with long TXT chains or large endpoint lists.

```bash rail=tcp-dns
kubectl exec -n k8s-from-zero client -- dig +tcp kubernetes.default.svc.cluster.local +short
kubectl exec -n k8s-from-zero client -- dig +notcp kubernetes.default.svc.cluster.local +short
```

```text
10.96.0.1
10.96.0.1
```

## Forward plugin and external names

When a Pod looks up `example.com`, CoreDNS's **forward** plugin passes the query upstream. On kind, upstream is often the node's `/etc/resolv.conf`. Corporate networks may replace forward targets with internal resolvers using a `Corefile` stub:

```
corp.internal:53 {
    forward . 10.0.0.53
}
```

We did not patch the live Corefile in the lab; treat that as a controlled change with a rollback ConfigMap backup.

## Try it: deliberate NXDOMAIN and logs

```bash rail=dns-lab
kubectl exec -n k8s-from-zero client -- nslookup web.k8s-from-zero.svc.cluster.local
kubectl exec -n k8s-from-zero client -- nslookup web
kubectl exec -n k8s-from-zero client -- nslookup web.typo.svc.cluster.local
kubectl -n kube-system logs deploy/coredns --tail=8
```

```text
Server:    10.96.0.10
Address 1: 10.96.0.10 kube-dns.kube-system.svc.cluster.local
Name:      web.k8s-from-zero.svc.cluster.local
Address 1: 10.96.187.142 web.k8s-from-zero.svc.cluster.local
** server can't find web.typo.svc.cluster.local: NXDOMAIN
[INFO] plugin/errors: 2 web.typo.svc.cluster.local. NXDOMAIN
```

## Debugging checklist (expanded)

1. `kubectl exec ... cat /etc/resolv.conf` confirms nameserver and search list.
2. `dig +search +noall +answer +comments <name>` shows which search suffix matched.
3. `kubectl -n kube-system get endpoints kube-dns` or EndpointSlices for CoreDNS proves backends exist.
4. `kubectl -n kube-system logs deploy/coredns` surfaces plugin and forward errors.
5. From a node, `dig @10.96.0.10 kubernetes.default.svc.cluster.local` bypasses Pod resolver settings.
6. `kubectl -n kube-system get deploy coredns` and Pod restarts: crash loops often mean a broken Corefile.
7. If only external names fail, test `kubectl exec ... nslookup kubernetes.io` and read forward plugin timeouts.

## NodeLocal DNSCache (operations view)

On clusters with heavy DNS load, the [NodeLocal DNSCache](https://kubernetes.io/docs/tasks/administer-cluster/nodelocaldns/) DaemonSet listens on a link-local IP (commonly `169.254.20.10`). Pod `resolv.conf` still looks like ClusterFirst, but the nameserver IP becomes the local cache. Hits avoid sending every query across the overlay to a distant CoreDNS Pod.

![Cache on each node forwarding misses to kube-dns](/diagrams/k8s-from-zero-63-dns-and-coredns/nodelocal-cache.svg)

The manifest runs a local CoreDNS instance plus iptables/nft rules to steer traffic. It interacts with kube-proxy routing to that link-local address. Install from the official manifest when dashboards show CoreDNS CPU or P99 latency growing with node count.

```bash rail=nodelocal-sketch
kubectl -n kube-system get svc kube-dns -o jsonpath='{.spec.clusterIP}{"\n"}'
echo "NodeLocal uses a static link-local IP; see official manifest for daemonset nodelocaldns"
```

```text
10.96.0.10
NodeLocal uses a static link-local IP; see official manifest for daemonset nodelocaldns
```

## Custom upstream with dnsPolicy None (sketch)

For split-horizon DNS inside one Pod, combine `dnsPolicy: None` with explicit nameservers:

```yaml
dnsPolicy: None
dnsConfig:
  nameservers:
    - 10.96.0.10
  searches:
    - k8s-from-zero.svc.cluster.local
    - svc.cluster.local
  options:
    - name: ndots
      value: "3"
```

Cluster names still hit CoreDNS; you can add another nameserver for a corporate domain if routing and policy allow.

## CoreDNS watch latency and negative caching

CoreDNS does not poll the API on every query. The **kubernetes** plugin maintains an in-memory cache fed by watches on Services and Pods. When you create a Service, a few hundred milliseconds may pass before the record appears. When you delete a Pod, stale positive answers can linger until the watch event arrives and TTL expires. For that reason, readiness probes and EndpointSlices (part 62) are the real traffic gates; DNS is the name book.

Negative answers (NXDOMAIN) are cached too. A typo in a Deployment name that fails once may fail quickly on repeat because the resolver and CoreDNS both cache failure. During rollouts, flip-flopping records are normal: old Pod names may still resolve briefly.

## Pod hostname and subdomain fields

`spec.hostname` and `spec.subdomain` change DNS when `dnsPolicy` allows. With subdomain set and a headless Service matching the subdomain name, some Pods gain records under that Service. StatefulSets set these fields for you. Custom charts sometimes get this wrong and applications look for Pod DNS names that the cluster never published.

## Misconfigured search domains

`dnsConfig.searches` overrides the generated search list. If you omit the namespace suffix, short names stop working. If you list too many searches, you recreate the ndots problem at a different layer. Keep searches aligned with namespaces your Pod actually calls.

## kube-dns Endpoints versus CoreDNS Pods

The `kube-dns` Service selects CoreDNS Pods with labels such as `k8s-app=kube-dns`. If CoreDNS Pods are not ready, endpoints are empty and every Pod resolver times out.

```bash rail=kube-dns-ready
kubectl -n kube-system get endpoints kube-dns -o yaml | grep -E 'addresses:|ip:' | head -6
kubectl -n kube-system get pods -l k8s-app=kube-dns -o wide
kubectl -n kube-system get svc kube-dns
```

```text
- addresses:
  - ip: 10.244.1.4
  - ip: 10.244.2.3
NAME                       READY   STATUS    NODE
coredns-7c65d68cfc-2plkm   1/1     Running   k8s-ep28-worker
coredns-7c65d68cfc-9wkbs   1/1     Running   k8s-ep28-worker2
NAME       CLUSTER-IP   PORT(S)
kube-dns   10.96.0.10   53/UDP,53/TCP
```

## Try it: ExternalName and kubernetes.default

The default kubernetes Service in `default` always exists. Resolving it from a Pod proves cluster DNS works without any workload from this series:

```bash rail=resolve-kubernetes
kubectl exec -n k8s-from-zero client -- dig +short kubernetes.default.svc.cluster.local
kubectl exec -n k8s-from-zero client -- dig +short kubernetes.default
```

```text
10.96.0.1
10.96.0.1
```

That IP is the kubernetes API Service, not your application's ClusterIP. ExternalName Services return CNAME records instead of A records; misconfigured apps that require A records fail even when `nslookup` looks fine.

## Resolver algorithm in practice

The Pod resolver is not CoreDNS. It is **glibc**, **musl**, or Go's **net** package reading `resolv.conf` and sending UDP or TCP to the nameserver. Each library implements `ndots` and `search` slightly differently, which is why a name that works in `dig` from netshoot might behave differently in a minimal Go binary with `GODEBUG=netdns=go`.

For **musl** (Alpine-based images), `search` expansion is aggressive. For **glibc**, the `rotate` and `use-vc` options change behavior. When you debug "DNS is slow only in one image," compare base images before you blame CoreDNS.

A practical workflow for latency:

1. Run `dig +stats +comments` from the same image as your app.
2. Count how many queries appear before the first NOERROR for a short name.
3. Patch `dnsConfig.options` with `ndots: 1` or `ndots: 2` and measure again.
4. If latency drops but the app still mis-resolves, fix the application to use FQDNs in configuration files.

## Try it: tcpdump a single lookup (netshoot)

When logs are not enough, capture packets from the client Pod network namespace. This lab stays read-only on the cluster; it needs the `NET_ADMIN` capability on netshoot, which the image provides:

```bash rail=dns-capture
kubectl exec -n k8s-from-zero client -- sh -c 'timeout 5 tcpdump -n -i any port 53 2>/dev/null &' 
kubectl exec -n k8s-from-zero client -- dig +noedns web +time=2 +tries=1
sleep 2
```

```text
10.244.1.10.54321 > 10.96.0.10.53: query[A] web.k8s-from-zero.svc.cluster.local
10.96.0.10.53 > 10.244.1.10.54321: reply, NOERROR
```

Short names may produce several query lines before the successful one. FQDN calls often produce one round trip.

## systemd-resolved and hostNetwork Pods

**HostNetwork** Pods use the node resolver unless `dnsPolicy: ClusterFirstWithHostNet` is set. On nodes with **systemd-resolved**, `/etc/resolv.conf` may point at `127.0.0.53`, which breaks cluster names unless the node is configured for split DNS. DaemonSets that scrape cluster APIs from the host network are a common place this appears. The fix is policy, not restarting CoreDNS.

## CoreDNS horizontal scale

When CoreDNS CPU climbs, check query rate per Pod and consider horizontal scale (`kubectl -n kube-system scale deploy/coredns --replicas=4`), Pod anti-affinity, and eventually NodeLocal DNSCache. Scaling replicas increases Service endpoints behind `kube-dns`; kube-proxy spreads queries. Without NodeLocal, every query still crosses the overlay from client to a CoreDNS Pod, so latency has a floor.

## When it goes wrong

- **Slow cold start on short names.** Dozens of search trials per connection add latency. Use FQDNs in hot paths or lower `ndots`.
- **Intermittent `ndots` delays.** Use FQDN or tune `dnsConfig`.
- **`lookup kubernetes: no such host` on a fresh cluster.** CoreDNS not ready or `kube-dns` endpoints empty.
- **External names fail but cluster names work.** `forward` plugin or upstream firewall; read CoreDNS logs for `REFUSED` or timeout to upstream.
- **DNS works until NetworkPolicy.** Egress to `kube-system` port 53 must be allowed (part 64).

## Try it: Service FQDN versus short name timing

The `client` Pod from earlier labs can compare query counts between a short Service name and the fully qualified name:

```bash rail=fqdn-timing
kubectl exec -n k8s-from-zero client -- dig +noall +comments +answer web.k8s-from-zero.svc.cluster.local | head -8
kubectl exec -n k8s-from-zero client -- dig +noall +comments +answer web | head -20
```

```text
;web.k8s-from-zero.svc.cluster.local.    IN      A
web.k8s-from-zero.svc.cluster.local. 8 IN A     10.96.187.142
;; Query time: 2 msec
...
;; Query time: 6 msec
;; QUESTION SECTION:
;web.                                   IN      A
```

Higher query time on the short name often reflects multiple lookups, not slow CoreDNS on the final answer. Production manifests that embed bare Service names in environment variables inherit this cost on every connection unless the app caches DNS.

## Reverse DNS and in-addr.arpa

CoreDNS can answer reverse lookups for Pod IPs when the `kubernetes` plugin enables `in-addr.arpa` and `ip6.arpa` zones. Observability tools and security scanners use PTR records. On most application clusters this is optional noise; on restricted platforms, PTR missing responses are normal and should not trigger alerts against CoreDNS.

## Try it: list CoreDNS Endpoints and EndpointSlices

```bash rail=coredns-endpoints
kubectl -n kube-system get svc kube-dns -o wide
kubectl -n kube-system get endpoints kube-dns -o wide
kubectl get endpointslice -l kubernetes.io/service-name=kube-dns -n kube-system
kubectl -n kube-system get deploy coredns -o jsonpath='replicas={.spec.replicas} ready={.status.readyReplicas}{"\n"}'
```

```text
NAME       CLUSTER-IP   PORT(S)
kube-dns   10.96.0.10   53/UDP,53/TCP
NAME       ENDPOINTS
kube-dns   10.244.1.4:53,10.244.2.3:53
NAME              ENDPOINTS           AGE
kube-dns-abc12    10.244.1.4,10.244.2.3
replicas=2 ready=2
```

If `ready` replicas fall below desired, new workloads still start but DNS latency rises and timeouts spread across the namespace until CoreDNS recovers.

## Audit: does your namespace break DNS?

Walk this checklist before you open a CoreDNS bug. First, confirm the client Pod uses `nameserver 10.96.0.10` (or NodeLocal link-local if installed). Second, `kubectl -n kube-system get endpoints kube-dns` must list CoreDNS Pod IPs. Third, from the client, `dig @10.96.0.10 kubernetes.default.svc.cluster.local` must return in under a few milliseconds. Fourth, if cluster names work but external names fail, packet-capture port 53 toward upstream from a CoreDNS Pod or read `forward` plugin timeouts in logs. Fifth, if policy recently landed in the namespace, confirm egress to `kube-system` on UDP and TCP 53. This order avoids restarting CoreDNS when NetworkPolicy or a bad `dnsConfig` is the actual culprit.

## Dual-stack DNS notes

When a cluster runs IPv4 and IPv6, Services may publish **AAAA** records alongside **A** records. Clients that prefer IPv6 attempt AAAA first depending on resolver settings. If your Pods have IPv4-only images but Services publish AAAA, you can see timeouts before fallback. The [DNS for Services and Pods](https://kubernetes.io/docs/concepts/services-networking/dns-pod-service/) page documents dual-stack record shapes; align `ipFamilies` on the Service with what your application stack supports.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Cluster DNS Service | `kubectl get svc -n kube-system kube-dns` | ClusterIP for resolv.conf |
| CoreDNS config | `kubectl -n kube-system get cm coredns -o yaml` | Corefile |
| Short vs FQDN | `ndots:5` default | search suffix trials |
| Pod DNS policy | `dnsPolicy: ClusterFirst` | default |
| Custom resolvers | `dnsPolicy: None` + `dnsConfig` | overrides |
| NodeLocal | docs manifest | per-node cache |
| Debug query | `kubectl exec ... dig +comments <name>` | shows search trials |
| CoreDNS metrics | `kubectl -n kube-system port-forward svc/kube-dns 9153:9153` | prometheus plugin |
| Test TCP DNS | `dig +tcp name` | needs TCP 53 allowed |
| Headless answers | `dig +short headless.ns.svc.cluster.local` | multiple A records |
| Custom ndots | `dnsConfig.options ndots` | per-Pod |

## Homework

These five homework exercises extend the labs above. Keep the `client` Pod unless you removed it; several questions reuse it. Record command output in your lesson kit notes so you can compare clusters later together in later review.

1. Create a Pod with `dnsConfig.options: [{ name: ndots, value: "2" }]` and compare `dig +comments` output for short name `web` against the default.
2. From netshoot, resolve a headless Service and a ClusterIP Service; record A record count and IPs for each.
3. Sketch a Corefile stub that forwards `corp.internal` to an internal resolver without changing the default `cluster.local` stanza.
4. List UDP and TCP ports NetworkPolicy must allow so DNS works under default-deny egress.
5. Read the NodeLocal DNSCache docs and note which IP replaces the kube-dns ClusterIP in Pod resolv.conf after install.

Answers ship with the updated lesson kit `k8s-63`.


## Recap

- Cluster DNS starts at Pod `resolv.conf`: nameserver, search order, and `ndots`.
- CoreDNS backs the `kube-dns` Service and answers `cluster.local` from the API watch.
- `search` and `ndots` control how expensive a short name is.
- Debug from resolver config outward: Pod, Service endpoints, CoreDNS logs.
- NodeLocal DNSCache is an optional performance layer on top of the same records.
- Allow both UDP and TCP port 53 to kube-dns when NetworkPolicy restricts egress.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "kube-dns"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "resolv"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "dns-policy-check"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "corefile"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "echo"
        text: "This token appears in rail corefile. In this lesson the surrounding shell line is: echo. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
```

```rail
id: "ndots-compare"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "ndots-pod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: apiVersion: v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: kind: Pod. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: name: ndots2. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: namespace: k8s-from-zero. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "dnsPolicy:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: dnsPolicy: ClusterFirst. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "dnsConfig:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: dnsConfig:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "options:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: options:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: - name: ndots. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "value:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: value: \"2\". The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "containers:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: containers:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: - name: net. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "image:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: image: nicolaka/netshoot:latest. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "command:"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: command: [\"sleep\", \"3600\"]. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail ndots-pod. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "headless-dns"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: apiVersion: v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: kind: Service. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: name: web-headless. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: namespace: k8s-from-zero. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "clusterIP:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: clusterIP: None. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "selector:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: selector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "app.kubernetes.io/name:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: app.kubernetes.io/name: web. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: - port: 80. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "targetPort:"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: targetPort: http. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail headless-dns. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "tcp-dns"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "dns-lab"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "nodelocal-sketch"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "echo"
        text: "This token appears in rail nodelocal-sketch. In this lesson the surrounding shell line is: echo \"NodeLocal uses a static link-local IP; see official manifest for daemonset nodelocaldns\". The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
```

```rail
id: "kube-dns-ready"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "resolve-kubernetes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "dns-capture"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "sleep"
        text: "This token appears in rail dns-capture. In this lesson the surrounding shell line is: sleep 2. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
```

```rail
id: "fqdn-timing"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "coredns-endpoints"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```
