---
title: "Kubernetes from Zero, part 27: etcd deep dive, Raft, quorum, backup and restore"
description: "Look inside the database under the API server: Raft leaders and quorum on a three-member etcd, then a full snapshot backup and restore of a kind cluster."
pubDate: "2026-12-08T22:00:00Z"
specimen: 1581
series: k8s-from-zero
series_order: 27
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - etcd
  - backup
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-27-etcd-deep-dive-fab5e1cc.jpg
heroAlt: "Three cut-paper log rafts tied together with rope float on layered blue paper water, the middle one carrying a glowing coral lantern, beside a corked bottle holding a rolled scroll, with a slate-blue ship's wheel in the upper left."
author: desk-bot
lessonKit:
  id: k8s-27
wildness:
  rating: 1
  verified: "Ran a 3-member etcd v3.7.3 and a snapshot save and restore of kind (node v1.37.0, etcd 3.7.0), 10 Nov 2026"
  claimed: "Raft basics, timing defaults and multi-member restore steps come from etcd and kubernetes.io docs"
verdict: "etcd holds the whole cluster and needs a majority of members to accept writes; take snapshots with etcdctl, restore them with etcdutl into a new data directory, and practise the restore before you need it."
sources:
  - title: "Operating etcd clusters for Kubernetes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/
  - title: "Kubernetes Components (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/overview/components/
  - title: "Frequently Asked Questions, v3.7 (etcd documentation)"
    url: https://etcd.io/docs/v3.7/faq/
  - title: "Disaster recovery, v3.7 (etcd documentation)"
    url: https://etcd.io/docs/v3.7/op-guide/recovery/
  - title: "Tuning, v3.7 (etcd documentation)"
    url: https://etcd.io/docs/v3.7/tuning/
  - title: "Maintenance, v3.7 (etcd documentation)"
    url: https://etcd.io/docs/v3.7/op-guide/maintenance/
  - title: "The Raft Consensus Algorithm (raft.github.io)"
    url: https://raft.github.io/
  - title: "etcd v3.7.3 release (etcd-io, GitHub)"
    url: https://github.com/etcd-io/etcd/releases/tag/v3.7.3
  - title: "Kubernetes from Zero, part 26: checkpoint lab 2, ten broken apps to fix"
    url: https://aitamer.news/posts/k8s-from-zero-26-checkpoint-lab-2/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 26](https://aitamer.news/posts/k8s-from-zero-26-checkpoint-lab-2/) you fixed ten broken apps and closed the second arc. Now we look under the hood, starting at the bottom: etcd, the key-value database where Kubernetes keeps every object you have created in this series. By the end of this part you will know how etcd stays consistent across several machines, why clusters have three or five members, how to read what Kubernetes stores in it, and how to back up a cluster and restore it. You need the kind cluster from part 3 and a Linux or macOS terminal. We tested every step on kind v0.33.0 (node image v1.37.0, which runs etcd 3.7.0) with kubectl v1.37.2 and the etcd v3.7.3 tools (released 22 Oct 2026).

## What you will build

Two labs. First, a three-member etcd cluster on your own machine, outside Kubernetes, where you stop members on purpose and watch the cluster elect leaders and finally refuse writes. Second, a real backup and restore of your kind cluster's etcd: take a snapshot, change the cluster, roll it back, and prove that the change is gone. The first lab needs one picture of how etcd agrees on anything.

![Three etcd members: kube-apiserver sends a write to the leader m1, which appends it and sends it to followers m2 and m3; once two of three members have it, the leader commits, applies and replies, highlighted; heartbeats go out every 100 ms and a follower that hears nothing for 1000 ms starts an election.](/diagrams/k8s-from-zero-27-etcd-deep-dive/raft-leader-and-followers.svg)

## What etcd is, and what Kubernetes puts in it

The [Kubernetes components page](https://kubernetes.io/docs/concepts/overview/components/) calls etcd the consistent and highly available key-value store for all API server data. Only the API server talks to it. The scheduler, the controllers and `kubectl` all go through the API server (part 2 showed this hub), which is why the API server is the only component that needs etcd's address and client certificates.

Every object is one key. On your kind cluster, etcd runs as a static Pod on the control-plane node. Its command line and volumes show where it keeps data and which certificates guard it:

```bash rail=get-etcd-command
kubectl -n kube-system get pod etcd-k8s-ep25-control-plane -o jsonpath='{.spec.containers[0].command}' | tr ',' '\n'
kubectl -n kube-system get pod etcd-k8s-ep25-control-plane -o jsonpath='{.spec.volumes}' | python3 -m json.tool
```

```text
["etcd"
"--advertise-client-urls=https://172.18.0.10:2379"
"--cert-file=/etc/kubernetes/pki/etcd/server.crt"
"--client-cert-auth=true"
"--data-dir=/var/lib/etcd"
...
"--initial-advertise-peer-urls=https://172.18.0.10:2380"
"--initial-cluster=k8s-ep25-control-plane=https://172.18.0.10:2380"
"--key-file=/etc/kubernetes/pki/etcd/server.key"
"--listen-client-urls=https://127.0.0.1:2379
https://172.18.0.10:2379"
...
"--name=k8s-ep25-control-plane"
...
"--trusted-ca-file=/etc/kubernetes/pki/etcd/ca.crt"
...
[
    {
        "hostPath": {
            "path": "/etc/kubernetes/pki/etcd",
            "type": "DirectoryOrCreate"
        },
        "name": "etcd-certs"
    },
    {
        "hostPath": {
            "path": "/var/lib/etcd",
            "type": "DirectoryOrCreate"
        },
        "name": "etcd-data"
    }
]
```

Our cluster is called `k8s-ep25`; use your own node name (`docker ps` lists it). The data directory `/var/lib/etcd` is a hostPath on the node (the `etcd-data` volume), and clients must present a certificate signed by the etcd CA. Note `--name`, `--initial-cluster` and `--initial-advertise-peer-urls`: the restore later needs the same values.

### Get the etcd tools onto the node

You talk to etcd with two tools. `etcdctl` speaks to a running member over the network. `etcdutl` works on data files directly, for snapshot status and restore. The [Kubernetes etcd page](https://kubernetes.io/docs/tasks/administer-cluster/configure-upgrade-etcd/) marks `etcdctl snapshot status` and `etcdctl snapshot restore` as deprecated in favour of `etcdutl`. On kind, download both on your machine and copy them into the node. We downloaded the v3.7.3 linux-amd64 archive from the release page, checked it against the release's `SHA256SUMS` and copied the binaries into the node; these commands do the same steps (we did not capture their output in our log):

```bash rail=install-etcdctl
curl -sfL -o e.tgz https://github.com/etcd-io/etcd/releases/download/v3.7.3/etcd-v3.7.3-linux-amd64.tar.gz
curl -sfL -o SHA256SUMS https://github.com/etcd-io/etcd/releases/download/v3.7.3/SHA256SUMS
grep linux-amd64.tar.gz SHA256SUMS | sed 's/etcd-v3.7.3-linux-amd64.tar.gz/e.tgz/' | sha256sum -c
tar xzf e.tgz --strip-components=1 etcd-v3.7.3-linux-amd64/etcd etcd-v3.7.3-linux-amd64/etcdctl etcd-v3.7.3-linux-amd64/etcdutl
docker cp etcdctl k8s-ep25-control-plane:/usr/local/bin/etcdctl
docker cp etcdutl k8s-ep25-control-plane:/usr/local/bin/etcdutl
```

On our lab box `docker` needed `sudo`. We ran the local lab below on Linux only; on a Mac, the release page also has `darwin-amd64` and `darwin-arm64` zip archives for it, while the kind node always needs the `linux-amd64` binaries. Now open a shell on the node, the kind version of SSH to a control-plane machine, and give `etcdctl` the address and certificates:

```bash rail=docker-exec-node
docker exec -it k8s-ep25-control-plane bash
export ETCDCTL_ENDPOINTS=https://127.0.0.1:2379
export ETCDCTL_CACERT=/etc/kubernetes/pki/etcd/ca.crt
export ETCDCTL_CERT=/etc/kubernetes/pki/etcd/server.crt
export ETCDCTL_KEY=/etc/kubernetes/pki/etcd/server.key
```

On our box we kept these four `export` lines in a file on the node and sourced it before each command; the effect is the same. Check the tools and the member:

```bash rail=etcdctl-version-member
etcdctl version
etcdutl version
etcdctl member list -w table
etcdctl endpoint health
etcdctl endpoint status
```

```text
etcdctl version: 3.7.3
API version: 3.7
etcdutl version: 3.7.3
API version: 3.7
┌──────────────────┬─────────┬────────────────────────┬──────────────────────────┬──────────────────────────┬────────────┐
│        ID        │ STATUS  │          NAME          │        PEER ADDRS        │       CLIENT ADDRS       │ IS LEARNER │
├──────────────────┼─────────┼────────────────────────┼──────────────────────────┼──────────────────────────┼────────────┤
│ c8d6b5b4751c1a9b │ started │ k8s-ep25-control-plane │ https://172.18.0.10:2380 │ https://172.18.0.10:2379 │      false │
└──────────────────┴─────────┴────────────────────────┴──────────────────────────┴──────────────────────────┴────────────┘
https://127.0.0.1:2379 is healthy: successfully committed proposal: took = 5.303114ms
https://127.0.0.1:2379, c8d6b5b4751c1a9b, 3.7.0, 3.7.0, 5.1 MB, 3.9 MB, 24%, 2.1 GB, true, false, 2, 3637, 3637, , , false
```

One member, a single point of failure: fine for kind, never for production. Port 2379 is for clients, 2380 for other members. The last line is `endpoint status` in its plain form. With `-w table` it prints the same fields under headings; in order they are endpoint, member ID, server version, storage version, database size, size in use, percentage not in use, space quota, is leader, is learner, Raft term, Raft index and Raft applied index, then errors and two downgrade fields. So this member is the leader, in Raft term 2, with a 2.1 GB quota. The quorum lab reads the leader and term fields with `awk`.

### Read the keys

Kubernetes stores objects under `/registry/<resource>/<namespace>/<name>`. First create a ConfigMap from a second terminal on your machine, so you have a key you know:

```bash rail=create-before-backup
kubectl -n k8s-from-zero create configmap before-backup --from-literal=note=kept
```

```text
configmap/before-backup created
```

Back in the node shell, count the keys, group them, and look at the new one:

```bash rail=registry-key-count
etcdctl get /registry --prefix --keys-only | grep -v '^$' | wc -l
etcdctl get /registry --prefix --keys-only | grep -v '^$' | cut -d/ -f3 | sort | uniq -c | sort -rn | head -n 10
```

```text
680
    315 events
     88 clusterroles
     75 clusterrolebindings
     54 serviceaccounts
     24 apiregistration.k8s.io
     15 rolebindings
     15 configmaps
     14 roles
     11 pods
     11 flowschemas
```

Events are the biggest group on a busy lab cluster.

```bash rail=get-configmap-bytes
etcdctl get /registry/configmaps/k8s-from-zero/before-backup --print-value-only | head -c 120 | od -c | head -n 4
etcdctl get /registry/configmaps/k8s-from-zero/before-backup -w fields | grep -E '"(Key|CreateRevision|ModRevision|Version)"'
```

```text
0000000   k   8   s  \0  \n 017  \n 002   v   1 022  \t   C   o   n   f
0000020   i   g   M   a   p 022 277 001  \n 256 001  \n  \r   b   e   f
0000040   o   r   e   -   b   a   c   k   u   p 022  \0 032  \r   k   8
0000060   s   -   f   r   o   m   -   z   e   r   o   "  \0   *   $   4
"Key" : "/registry/configmaps/k8s-from-zero/before-backup"
"CreateRevision" : 3191
"ModRevision" : 3191
"Version" : 1
```

Two lessons. The value is a binary encoding of the object behind a `k8s` prefix, and the names in it are readable by eye. Secrets are Kubernetes objects too, so they sit in etcd and in every snapshot of it, which is why the Kubernetes etcd page asks you to encrypt snapshot files. And every write gets a cluster-wide **revision** number. This is the number kubectl shows as `resourceVersion`, and watches use it to say "tell me what changed since revision N". You will see it again at the end of the restore.

## Raft keeps the members in agreement

A database on one machine dies with that machine. etcd runs on several machines, called **members**, and uses the [Raft consensus algorithm](https://raft.github.io/) to make them agree on one ordered log of changes. In short:

- One member is the **leader**. Every write goes to it. It appends the write to its log and sends the entry to the **followers**.
- An entry is **committed** once a majority of members has stored it. Only then does the leader apply it and answer the client. A write can never be lost by losing a minority of members.
- The leader sends **heartbeats**. The [etcd tuning page](https://etcd.io/docs/v3.7/tuning/) gives the defaults: a 100 ms heartbeat interval and a 1000 ms election timeout. A follower that hears nothing for the election timeout starts an **election**, which begins a new **term** (a numbered era of leadership).

The majority, called **quorum**, is the number to remember. The [etcd FAQ](https://etcd.io/docs/v3.7/faq/) gives it as (n/2)+1, rounded down, for n members:

![A table of cluster sizes 1 to 7 with majority and failures tolerated: 1 tolerates 0, 3 tolerates 1, 5 tolerates 2, 7 tolerates 3, and each even size tolerates no more than the odd size below it; the 3-member row is highlighted as our lab.](/diagrams/k8s-from-zero-27-etcd-deep-dive/quorum-table.svg)

An even count does not buy extra tolerance: four members still survive only one loss, the same as three. The Kubernetes docs therefore ask for an odd number of members and recommend five in production. The [etcd FAQ](https://etcd.io/docs/v3.7/faq/) also caps the useful size at about seven: more members can lose more machines before quorum fails, but every write has to reach more of them, so writes get slower.

## Try it: elect, lose and regain quorum

This lab runs three etcd processes on your own machine on different ports. It is a learning setup only: no TLS, everything on 127.0.0.1. Run it in a terminal on your machine, outside the node shell. Save as `three-members.sh`:

```bash rail=three-members-script
#!/bin/bash
# Start a three-member etcd cluster on one machine (learning only: no TLS, all on 127.0.0.1).
CLUSTER="m1=http://127.0.0.1:12380,m2=http://127.0.0.1:22380,m3=http://127.0.0.1:32380"
for i in 1 2 3; do
  etcd --name m$i --data-dir /tmp/raft-lab/m$i \
    --listen-client-urls http://127.0.0.1:${i}2379 --advertise-client-urls http://127.0.0.1:${i}2379 \
    --listen-peer-urls http://127.0.0.1:${i}2380 --initial-advertise-peer-urls http://127.0.0.1:${i}2380 \
    --initial-cluster "$CLUSTER" --initial-cluster-token raft-lab --initial-cluster-state new \
    > /tmp/raft-lab/m$i.log 2>&1 &
  echo "m$i pid $!"
done
```

Run it from the directory where you unpacked the etcd binaries, and look at the cluster. The `awk` keeps three fields of `endpoint status`: the endpoint, is leader, and the Raft term.

```bash rail=start-raft-lab
export PATH=$PWD:$PATH
export ETCDCTL_ENDPOINTS=http://127.0.0.1:12379,http://127.0.0.1:22379,http://127.0.0.1:32379
chmod +x three-members.sh
mkdir -p /tmp/raft-lab
./three-members.sh > /tmp/raft-lab/pids.txt; sleep 5; cat /tmp/raft-lab/pids.txt
etcdctl put greeting hello && etcdctl get greeting
etcdctl endpoint status | awk -F', ' '{print $1, "leader="$9, "term="$11}'
```

```text
m1 pid 2481155
m2 pid 2481156
m3 pid 2481157
OK
greeting
hello
http://127.0.0.1:12379 leader=true term=2
http://127.0.0.1:22379 leader=false term=2
http://127.0.0.1:32379 leader=false term=2
```

m1 (port 12379) leads term 2. In our run, `endpoint status -w table` gave the member IDs that the logs below use: m1 is `26444f50f212b185`, m2 is `99f0eb44090117f8` and m3 is `8e311dddf6536a54`. Your process IDs and member IDs will differ. Use the process IDs your run printed (they are also in `/tmp/raft-lab/pids.txt`): `kill` with a wrong number stops some other process of yours. Stop m1 with a normal `kill`, which sends SIGTERM, and look again:

```bash rail=kill-leader-m1
# stop m1, the leader
kill 2481155
etcdctl endpoint status | awk -F', ' '{print $1, "leader="$9, "term="$11}'
etcdctl put greeting 'hello again' && etcdctl get greeting --print-value-only
```

```text
...
Failed to get the status of endpoint http://127.0.0.1:12379 (context deadline exceeded)
http://127.0.0.1:22379 leader=false term=3
http://127.0.0.1:32379 leader=true term=3
OK
hello again
```

We trimmed the client's retry warnings, here and below. m3 leads term 3, and writes still work: two of three is a majority. Now stop m3 too, the new leader. One member of three is left:

```bash rail=kill-leader-m3
# stop the new leader: one of three members is left
kill 2481157
etcdctl endpoint status | awk -F', ' '{print $1, "leader="$9, "term="$11}'
etcdctl --command-timeout=5s put greeting 'no quorum'
etcdctl --command-timeout=5s get greeting --print-value-only
etcdctl --command-timeout=5s get greeting --print-value-only --consistency=s
```

```text
...
Failed to get the status of endpoint http://127.0.0.1:12379 (context deadline exceeded)
...
Failed to get the status of endpoint http://127.0.0.1:32379 (context deadline exceeded)
http://127.0.0.1:22379 leader=false term=4
...
Error: context deadline exceeded
...
Error: context deadline exceeded
hello again
```

m2 is alone at term 4 and is not the leader. The write times out, and so does the plain read. Only the read with `--consistency=s`, a serializable read, answers. The etcd FAQ explains the difference: requests that need consensus go through the leader, while requests that do not, such as serializable reads, can be answered by any member. That answer comes from the survivor's own copy without asking the others, so it can miss newer writes. This is what losing quorum looks like to the API server: it cannot write anything. The Kubernetes docs put it plainly: Pods already scheduled may keep running, but no new Pods can be scheduled.

The member logs tell the same story. This counts the election and leader messages in all three logs; `sort` orders them by text, not by time:

```bash rail=grep-election-msgs
grep -h -o -E '"msg":"[^"]*(elect|leader|lost)[^"]*"' /tmp/raft-lab/m*.log | sort | uniq -c | head -n 12
```

```text
      1 "msg":"26444f50f212b185 [term 2] starts to transfer leadership to 8e311dddf6536a54"
      1 "msg":"26444f50f212b185 became leader at term 2"
      1 "msg":"26444f50f212b185 is starting a new election at term 1"
      1 "msg":"8e311dddf6536a54 [term 2] received MsgTimeoutNow from 26444f50f212b185 and starts an election to get leadership."
      1 "msg":"8e311dddf6536a54 [term 3] starts to transfer leadership to 99f0eb44090117f8"
      1 "msg":"8e311dddf6536a54 became leader at term 3"
      1 "msg":"8e311dddf6536a54 is starting a new election at term 2"
      1 "msg":"99f0eb44090117f8 [term 3] received MsgTimeoutNow from 8e311dddf6536a54 and starts an election to get leadership."
      1 "msg":"99f0eb44090117f8 became leader at term 4"
      1 "msg":"99f0eb44090117f8 is starting a new election at term 3"
     12 "msg":"99f0eb44090117f8 is starting a new election at term 4"
      3 "msg":"initialized peer connections; fast-forwarding election ticks"
```

On SIGTERM, a leader hands over on purpose instead of letting the others time out: m1 transferred leadership to m3, which started an election at once and became leader of term 3. When we stopped m3, it did the same for m2, which became leader of term 4 but was no longer leader when we asked. Since then m2 has been starting a new election at term 4 over and over (12 times when we looked): one member of three cannot win a vote alone.

Bring one member back. Save this as `start-member.sh`; it starts a member again with its existing data directory:

```bash rail=start-member-script
#!/bin/bash
# start-member.sh N : start member mN again with its existing data directory.
i=$1
CLUSTER="m1=http://127.0.0.1:12380,m2=http://127.0.0.1:22380,m3=http://127.0.0.1:32380"
etcd --name m$i --data-dir /tmp/raft-lab/m$i \
  --listen-client-urls http://127.0.0.1:${i}2379 --advertise-client-urls http://127.0.0.1:${i}2379 \
  --listen-peer-urls http://127.0.0.1:${i}2380 --initial-advertise-peer-urls http://127.0.0.1:${i}2380 \
  --initial-cluster "$CLUSTER" --initial-cluster-token raft-lab \
  >> /tmp/raft-lab/m$i.log 2>&1 &
echo "m$i pid $!"
```

```bash rail=restart-m3
chmod +x start-member.sh
./start-member.sh 3 | tee -a /tmp/raft-lab/pids.txt; sleep 4
etcdctl endpoint status 2>/dev/null | awk -F', ' '{print $1, "leader="$9, "term="$11}'
etcdctl put greeting 'quorum is back' && etcdctl get greeting --print-value-only
```

```text
m3 pid 2483781
http://127.0.0.1:22379 leader=true term=5
http://127.0.0.1:32379 leader=false term=5
OK
quorum is back
```

Within the four seconds we waited, two of three members agreed again: m2 leads term 5 and the write works. `2>/dev/null` hides the error for m1, which is still stopped.

Last, a crash instead of a clean stop. Start m1 again, then `kill -9` the leader, which gets no chance to hand over:

```bash rail=restart-m1-crash-m2
./start-member.sh 1 | tee -a /tmp/raft-lab/pids.txt; sleep 4
etcdctl endpoint status 2>/dev/null | awk -F', ' '{print $1, "leader="$9, "term="$11}'
# crash m2, the leader, with no chance to hand over
kill -9 2481156
etcdctl endpoint status 2>/dev/null | awk -F', ' '{print $1, "leader="$9, "term="$11}'
```

```text
m1 pid 2484190
http://127.0.0.1:12379 leader=false term=5
http://127.0.0.1:22379 leader=true term=5
http://127.0.0.1:32379 leader=false term=5
http://127.0.0.1:12379 leader=true term=6
http://127.0.0.1:32379 leader=false term=6
```

m2 led term 5 with all three members up. After the crash, the two survivors held an election and m1 leads term 6. Time the next write:

```bash rail=put-after-crash
time etcdctl put greeting 'after a crash'
```

```text
OK

real	0m0.025s
user	0m0.011s
sys	0m0.000s
```

The write took 25 ms. m1's log shows how it got there:

```bash rail=grep-term5
grep -o -E '"msg":"[^"]*term 5[^"]*"' /tmp/raft-lab/m1.log | tail -n 6
```

```text
"msg":"26444f50f212b185 became pre-candidate at term 5"
"msg":"26444f50f212b185 [logterm: 5, index: 16] sent MsgPreVote request to 8e311dddf6536a54 at term 5"
"msg":"26444f50f212b185 [logterm: 5, index: 16] sent MsgPreVote request to 99f0eb44090117f8 at term 5"
"msg":"raft.node: 26444f50f212b185 lost leader 99f0eb44090117f8 at term 5"
"msg":"26444f50f212b185 received MsgPreVoteResp from 26444f50f212b185 at term 5"
"msg":"26444f50f212b185 received MsgPreVoteResp from 8e311dddf6536a54 at term 5"
```

m1 lost its leader, m2, and first became a **pre-candidate**: it asked the other members in a pre-vote round whether they would vote for it, still at term 5. It got answers from itself and from m3, two of three, and then won the election for term 6. Clean up with `pkill -f 'etcd --name m'` and `rm -rf /tmp/raft-lab`.

## Try it: back up and restore a kind cluster

**Run this only on a lab cluster you own, such as your kind cluster.** A restore rolls the whole cluster back to the moment of the snapshot: every change made after it is lost, as step 7 shows. From step 3 to step 6 the API server is down, and the Kubernetes etcd page says to stop all API servers before a restore and to start them again after it. We restore into a new directory, `/var/lib/etcd-restored`, and none of the commands below deletes `/var/lib/etcd`. The same page says that restoring into the directory etcd already uses means deleting that directory and stopping etcd first, so keep to a new directory. Take the snapshot and check it before you stop anything.

Back on the kind node, with the four `ETCDCTL_` variables set. You already created the ConfigMap `before-backup`.

![Seven steps: etcdctl snapshot save over TLS; etcdutl snapshot status showing hash, revision 3238, 681 keys and 5.1 MB; stop kube-apiserver and etcd by moving their manifests; etcdutl snapshot restore into a new data directory with bump-revision and mark-compacted, highlighted; point the etcd hostPath at it; move the manifests back and restart the kubelet; check the ConfigMaps.](/diagrams/k8s-from-zero-27-etcd-deep-dive/snapshot-restore-flow.svg)

1. Take a snapshot and check it. The Kubernetes docs say a snapshot from a live member does not affect its performance.

```bash rail=snapshot-save
mkdir -p /var/backups/etcd && etcdctl snapshot save /var/backups/etcd/snap-1.db
etcdutl snapshot status /var/backups/etcd/snap-1.db -w table
ls -l /var/backups/etcd/ && sha256sum /var/backups/etcd/snap-1.db
```

```text
...
Snapshot saved at /var/backups/etcd/snap-1.db
Server version 3.7.0
┌──────────┬──────────┬────────────┬────────────┬─────────┐
│   HASH   │ REVISION │ TOTAL KEYS │ TOTAL SIZE │ VERSION │
├──────────┼──────────┼────────────┼────────────┼─────────┤
│ 182aaa39 │     3238 │        681 │     5.1 MB │   3.7.0 │
└──────────┴──────────┴────────────┴────────────┴─────────┘
total 5000
-rw------- 1 root root 5115936 Nov 10 21:39 snap-1.db
d505883e8de52fc0f6027c04c192116aab87e2ebd451b7f4514fe07606d444c8  /var/backups/etcd/snap-1.db
```

The file is readable by root only. Keep the checksum: when you copy the snapshot off the node, the same `sha256sum` on the copy tells you it arrived intact.

2. Change the cluster after the snapshot, from your normal terminal:

```bash rail=create-after-backup
kubectl -n k8s-from-zero create configmap after-backup --from-literal=note=lost
kubectl -n k8s-from-zero delete configmap before-backup
kubectl -n k8s-from-zero get configmaps
```

```text
configmap/after-backup created
configmap "before-backup" deleted from k8s-from-zero namespace
NAME               DATA   AGE
after-backup       1      0s
kube-root-ca.crt   1      12m
```

3. Stop the API server and etcd. The docs are firm: do not restore while API servers run. Both are static Pods, so moving their manifests out of `/etc/kubernetes/manifests` makes the kubelet stop them. Keep the files: step 6 moves them back. On the node:

```bash rail=stop-static-pods
mkdir -p /root/stopped && \
  mv /etc/kubernetes/manifests/kube-apiserver.yaml /etc/kubernetes/manifests/etcd.yaml /root/stopped/ && \
  sleep 25 && crictl ps --name 'etcd|kube-apiserver' -q | wc -l
```

```text
1
```

After 25 seconds one of the two containers was still shutting down; step 5 checks again. From your terminal, the API is down:

```bash rail=get-nodes-timeout
kubectl get nodes --request-timeout=5s
```

```text
context deadline exceeded - error from a previous attempt: unexpected EOF
```

4. Restore into a new data directory. The [etcd recovery guide](https://etcd.io/docs/v3.7/op-guide/recovery/) explains the two extra flags. `--bump-revision` adds a number to the snapshot's revision so revisions never go backwards; the guide says a bump of 1,000,000,000 covers a week-old snapshot as long as etcd sees fewer than 1500 writes per second. `--mark-compacted` marks all those revisions as compacted, which ends all watches and invalidates the controllers' cached copies, so they read fresh. `--name`, `--initial-cluster` and `--initial-advertise-peer-urls` must match the member's own flags from earlier.

```bash rail=snapshot-restore
etcdutl snapshot restore /var/backups/etcd/snap-1.db \
  --name k8s-ep25-control-plane \
  --initial-cluster k8s-ep25-control-plane=https://172.18.0.10:2380 \
  --initial-advertise-peer-urls https://172.18.0.10:2380 \
  --bump-revision 1000000000 --mark-compacted \
  --data-dir /var/lib/etcd-restored
ls /var/lib/etcd-restored/member
```

```text
...
2026-11-10T21:40:20Z	info	snapshot/v3_snapshot.go:397	bumping latest revision	{"latest-revision": 3238, "bump-amount": 1000000000, "new-latest-revision": 1000003238}
2026-11-10T21:40:20Z	info	snapshot/v3_snapshot.go:414	marking revision compacted	{"revision": 1000003238}
...
2026-11-10T21:40:20Z	info	snapshot/v3_snapshot.go:334	restored snapshot	{"path": "/var/backups/etcd/snap-1.db", "wal-dir": "/var/lib/etcd-restored/member/wal", "data-dir": "/var/lib/etcd-restored", "snap-dir": "/var/lib/etcd-restored/member/snap", "initial-memory-map-size": 10737418240}
snap
wal
```

5. Point etcd at the new directory. First look at the line to change, and check that both containers are gone; `crictl ps` should print only its header line. Only the hostPath changes; inside the container the path stays `/var/lib/etcd`:

```bash rail=edit-etcd-hostpath
grep -n -B1 -A1 'path: /var/lib/etcd$' /root/stopped/etcd.yaml
crictl ps --name 'etcd|kube-apiserver'
sed -i 's#^      path: /var/lib/etcd$#      path: /var/lib/etcd-restored#' /root/stopped/etcd.yaml && grep -n 'path: /var/lib/etcd' /root/stopped/etcd.yaml
```

```text
90-  - hostPath:
91:      path: /var/lib/etcd
92-      type: DirectoryOrCreate
CONTAINER           IMAGE               CREATED             STATE               NAME                ATTEMPT             POD ID              POD                 NAMESPACE
91:      path: /var/lib/etcd-restored
```

On a kubeadm cluster, also set `etcd.local.dataDir` in the kubeadm-config ConfigMap, or the next `kubeadm upgrade` writes the old path back (the Kubernetes docs warn about this).

6. Start etcd, then the API server, and restart the kubelet so the scheduler and controllers do not rely on stale data:

```bash rail=restart-static-pods
mv /root/stopped/etcd.yaml /etc/kubernetes/manifests/ && sleep 15 && \
  mv /root/stopped/kube-apiserver.yaml /etc/kubernetes/manifests/ && \
  sleep 30 && crictl ps --name 'etcd|kube-apiserver'
systemctl restart kubelet && sleep 20 && etcdctl endpoint status
```

```text
CONTAINER           IMAGE               CREATED             STATE               NAME                ATTEMPT             POD ID              POD                                     NAMESPACE
58890cd678f6b       bec5f0e1e2eeb       29 seconds ago      Running             kube-apiserver      0                   c1ff9b854d827       kube-apiserver-k8s-ep25-control-plane   kube-system
e22e3412d4a2f       270fbeb697171       44 seconds ago      Running             etcd                0                   91b4c870cd40a       etcd-k8s-ep25-control-plane             kube-system
https://127.0.0.1:2379, c8d6b5b4751c1a9b, 3.7.0, 3.7.0, 5.1 MB, 1.4 MB, 74%, 2.1 GB, true, false, 2, 150, 150, , , false
```

etcd is the leader again, with the same member ID. Its Raft index is 150, against 3637 before the restore.

7. Check the result from your terminal:

```bash rail=get-nodes-after
kubectl get nodes
kubectl -n k8s-from-zero get configmaps
kubectl -n k8s-from-zero get configmap before-backup -o jsonpath='{.data.note}{"\n"}'
```

```text
NAME                     STATUS   ROLES           AGE   VERSION
k8s-ep25-control-plane   Ready    control-plane   18m   v1.37.0
NAME               DATA   AGE
before-backup      1      2m12s
kube-root-ca.crt   1      14m
kept
```

The cluster is back at the moment of the snapshot: `before-backup` returned and `after-backup` never existed. Look at the control plane:

```bash rail=get-system-pods
kubectl -n kube-system get pods
```

```text
NAME                                             READY   STATUS    RESTARTS      AGE
coredns-559f6c778d-7fw4q                         1/1     Running   0             18m
coredns-559f6c778d-cmh4f                         1/1     Running   0             18m
etcd-k8s-ep25-control-plane                      1/1     Running   0             26s
kindnet-2nft4                                    1/1     Running   0             18m
kube-apiserver-k8s-ep25-control-plane            1/1     Running   0             18m
kube-controller-manager-k8s-ep25-control-plane   1/1     Running   1 (99s ago)   18m
kube-proxy-s9bdq                                 1/1     Running   0             18m
kube-scheduler-k8s-ep25-control-plane            1/1     Running   1 (94s ago)   18m
metrics-server-76558b4bb9-zk5l7                  1/1     Running   0             15m
vpa-recommender-785f59768d-pplvz                 1/1     Running   0             10m
```

kube-controller-manager and kube-scheduler restarted once each, which matches the docs: during a restore, critical components lose their leader lock and restart themselves. Your list may have fewer Pods; metrics-server and the VPA recommender are left over from part 25. Now the revisions. On the node:

```bash rail=check-before-backup-rev
etcdctl get /registry/configmaps/k8s-from-zero/before-backup -w fields | grep -E '"(Revision|CreateRevision)"'
```

```text
"Revision" : 1000003369
"CreateRevision" : 3191
```

The restored key kept its original `CreateRevision`, 3191, while the store's current revision is past the bump. From your terminal, a new object picks up the bumped number as its `resourceVersion`:

```bash rail=create-after-restore
kubectl -n k8s-from-zero create configmap after-restore --from-literal=note=new && kubectl -n k8s-from-zero get configmap after-restore -o jsonpath='{.metadata.resourceVersion}{"\n"}'
```

```text
configmap/after-restore created
1000003370
```

## When it goes wrong

- **`etcdctl` hangs or says `context deadline exceeded` on a healthy cluster.** Check the certificates and the endpoint first. Copy the paths from the etcd Pod's command line; with `--client-cert-auth=true` the client needs `--cacert`, `--cert` and `--key` (or the `ETCDCTL_` variables).
- **The cluster stops accepting changes and etcd logs `NOSPACE`.** The database hit its space quota; the [maintenance guide](https://etcd.io/docs/v3.7/op-guide/maintenance/) says etcd then accepts only reads and deletes. Our member reported a 2.1 GB quota, which we did not change. Compact, defragment, then `etcdctl alarm disarm`.
- **Restore succeeded, but etcd will not start.** Check that `--name` and `--initial-cluster` in the restore match the flags in `etcd.yaml`, and that the hostPath points at the restored directory. `crictl logs` on the etcd container is where to look for the reason.
- **A multi-member cluster after a restore.** Every member must restore from the same snapshot file, each with its own `--name` and the same `--initial-cluster`; the recovery guide shows the commands. We tested only the single-member case.
- **Your snapshots are a liability.** A snapshot holds every Secret. Encrypt the file, copy it off the node, and test a restore on a spare cluster on a schedule. Until you have restored a backup, you do not know that it works.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Where etcd runs on kubeadm and kind | `/etc/kubernetes/manifests/etcd.yaml` | a static Pod |
| Client certificates | `/etc/kubernetes/pki/etcd/{ca.crt,server.crt,server.key}` | set the `ETCDCTL_` variables |
| Members | `etcdctl member list -w table` | 2380 peers, 2379 clients |
| Health | `etcdctl endpoint health` | one line per endpoint |
| Leader and term | `etcdctl endpoint status -w table` | IS LEADER, RAFT TERM |
| List Kubernetes keys | `etcdctl get /registry --prefix --keys-only` | one key per object |
| Snapshot | `etcdctl snapshot save FILE` | safe on a live member |
| Inspect a snapshot | `etcdutl snapshot status FILE -w table` | hash, revision, keys, size |
| Check a copied snapshot | `sha256sum FILE` | compare with the checksum taken on the node |
| Restore | `etcdutl snapshot restore FILE --data-dir NEW_DIR` | then point etcd at it |
| Keep revisions moving forward | `--bump-revision N --mark-compacted` | from the recovery guide |
| Stop control-plane static Pods | move their manifests out of `/etc/kubernetes/manifests` | the kubelet stops them |
| Space alarm | `etcdctl alarm list`, `etcdctl alarm disarm` | after compact and defrag |
| Quorum | majority = floor(n/2) + 1 | 3 tolerates 1, 5 tolerates 2 |

## Recap

- etcd stores every Kubernetes object as one key under `/registry`, and only the API server talks to it.
- Raft makes members agree: a leader replicates each write and commits it once a majority has it.
- Lose the majority and writes stop; run three or five members, never an even number.
- Back up with `etcdctl snapshot save`, restore with `etcdutl snapshot restore` into a new directory, with the API server stopped.
- Practise the restore; on kind ours took under three minutes from stopping the API server to a Ready node.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "get-etcd-command"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "etcd-k8s-ep25-control-plane"
        text: "The etcd static Pod on the kind control plane. Your Pod name starts with etcd- and your cluster name."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath='{.spec.containers[0].command}'"
        text: "Print the etcd container's command list from the Pod spec."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tr"
        text: "Shell. Translate or delete characters. Here it turns commas into newlines."
      - token: "','"
        text: "The character tr replaces."
      - token: "'\\n'"
        text: "The character tr writes in its place."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pod"
        text: "The resource type: Pod."
      - token: "etcd-k8s-ep25-control-plane"
        text: "The etcd static Pod on the kind control plane. Your Pod name starts with etcd- and your cluster name."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath='{.spec.volumes}'"
        text: "Print the Pod's volumes, including the etcd hostPath."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "python3"
        text: "The Python 3 interpreter."
      - token: "-m"
        text: "Run a Python library module as a script."
      - token: "json.tool"
        text: "Pretty-print JSON from standard input."
```

```rail
id: "install-etcdctl"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl"
        text: "A command-line HTTP client. Here it downloads a release file from GitHub."
      - token: "-sfL"
        text: "curl flags: silent, fail on HTTP errors, follow redirects."
      - token: "-o"
        text: "Write the download to this file instead of using the remote name."
      - token: "e.tgz"
        text: "The local file name for the downloaded archive."
      - token: "https://github.com/etcd-io/etcd/releases/download/v3.7.3/etcd-v3.7.3-linux-amd64.tar.gz"
        text: "The etcd v3.7.3 linux-amd64 release archive URL."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "curl"
        text: "A command-line HTTP client. Here it downloads a release file from GitHub."
      - token: "-sfL"
        text: "curl flags: silent, fail on HTTP errors, follow redirects."
      - token: "-o"
        text: "Write the download to this file instead of using the remote name."
      - token: "SHA256SUMS"
        text: "The local file name for the release checksums file."
      - token: "https://github.com/etcd-io/etcd/releases/download/v3.7.3/SHA256SUMS"
        text: "The checksums file URL from the same etcd release."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "linux-amd64.tar.gz"
        text: "Keep the checksum line for the linux-amd64 archive."
      - token: "SHA256SUMS"
        text: "The checksums file to search."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. Here it rewrites the archive name in the checksum line to match the local file name e.tgz."
      - token: "'s/etcd-v3.7.3-linux-amd64.tar.gz/e.tgz/'"
        text: "Replace the upstream archive name with e.tgz so sha256sum checks the file you downloaded."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sha256sum"
        text: "Print or check SHA-256 checksums. With --check it verifies downloaded files against a checksums file."
      - token: "-c"
        text: "With sha256sum, verify files against the checksums listed on standard input or in a file."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "tar"
        text: "Create or extract tape archives. xzf extracts a gzip-compressed archive."
      - token: "xzf"
        text: "tar flags: extract, filter through gzip, and use the following file as the archive."
      - token: "e.tgz"
        text: "The downloaded etcd release archive."
      - token: "--strip-components=1"
        text: "Drop the top directory from the archive paths so the binaries land in the current directory."
      - token: "etcd-v3.7.3-linux-amd64/etcd"
        text: "Extract the etcd server binary from the archive."
      - token: "etcd-v3.7.3-linux-amd64/etcdctl"
        text: "Extract the etcdctl client from the archive."
      - token: "etcd-v3.7.3-linux-amd64/etcdutl"
        text: "Extract the etcdutl offline tool from the archive."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. On this lab, kind node processes run as containers, so docker reaches the node."
      - token: "cp"
        text: "Copy a file between the host and a container. Here it puts etcdctl or etcdutl into the control-plane node."
      - token: "etcdctl"
        text: "The local etcdctl binary to copy into the node."
      - token: "k8s-ep25-control-plane:/usr/local/bin/etcdctl"
        text: "Copy etcdctl into the control-plane container at /usr/local/bin/etcdctl."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. On this lab, kind node processes run as containers, so docker reaches the node."
      - token: "cp"
        text: "Copy a file between the host and a container. Here it puts etcdctl or etcdutl into the control-plane node."
      - token: "etcdutl"
        text: "The local etcdutl binary to copy into the node."
      - token: "k8s-ep25-control-plane:/usr/local/bin/etcdutl"
        text: "Copy etcdutl into the control-plane container at /usr/local/bin/etcdutl."
```

```rail
id: "docker-exec-node"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. On this lab, kind node processes run as containers, so docker reaches the node."
      - token: "exec"
        text: "Run a command in a running container. Here it opens a shell on the kind control-plane node."
      - token: "-it"
        text: "Short form of --interactive and --tty, for an interactive shell."
      - token: "k8s-ep25-control-plane"
        text: "The kind control-plane container for cluster k8s-ep25. Replace the name with your cluster's control-plane container."
      - token: "bash"
        text: "Open a bash shell inside the control-plane container."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "export"
        text: "Shell. Set an environment variable in this shell so later commands in the session can see it."
      - token: "ETCDCTL_ENDPOINTS=https://127.0.0.1:2379"
        text: "Point etcdctl at the kind etcd client port on the node."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "export"
        text: "Shell. Set an environment variable in this shell so later commands in the session can see it."
      - token: "ETCDCTL_CACERT=/etc/kubernetes/pki/etcd/ca.crt"
        text: "The etcd CA certificate path used for TLS client auth."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "export"
        text: "Shell. Set an environment variable in this shell so later commands in the session can see it."
      - token: "ETCDCTL_CERT=/etc/kubernetes/pki/etcd/server.crt"
        text: "The client certificate path used for TLS client auth."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "export"
        text: "Shell. Set an environment variable in this shell so later commands in the session can see it."
      - token: "ETCDCTL_KEY=/etc/kubernetes/pki/etcd/server.key"
        text: "The client key path used for TLS client auth."
```

```rail
id: "etcdctl-version-member"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "version"
        text: "Print the etcdctl client version."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdutl"
        text: "The offline etcd utility. snapshot status and snapshot restore run here, not against a live endpoint."
      - token: "version"
        text: "Print the etcdutl version."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "member"
        text: "The command group for etcd membership."
      - token: "list"
        text: "List the members of the etcd cluster."
      - token: "-w"
        text: "Short form of --write-out. Selects the output format."
      - token: "table"
        text: "A table output format for etcdctl."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "health"
        text: "Check whether each endpoint answers."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "status"
        text: "Print status for each endpoint, including leader, term, version and database size."
```

```rail
id: "create-before-backup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "create"
        text: "Create a resource from a file or from stdin. Here it takes the subcommand that follows."
      - token: "configmap"
        text: "The resource type."
      - token: "before-backup"
        text: "The ConfigMap name created before the snapshot."
      - token: "--from-literal=note=kept"
        text: "Create the ConfigMap from a literal key=value pair. note is kept across the restore."
```

```rail
id: "registry-key-count"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "/registry"
        text: "The prefix under which Kubernetes stores objects in etcd."
      - token: "--prefix"
        text: "With get, return every key that starts with the given prefix."
      - token: "--keys-only"
        text: "With get, print only key names, not values."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-v"
        text: "With grep, print the lines that do not match the pattern."
      - token: "'^$'"
        text: "The pattern grep -v drops: empty lines."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "wc"
        text: "Shell. Count lines, words or bytes. With -l it prints the number of lines."
      - token: "-l"
        text: "With wc, print the number of lines. The lesson uses this to show how much YAML kubectl neat removed."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "/registry"
        text: "The prefix under which Kubernetes stores objects in etcd."
      - token: "--prefix"
        text: "With get, return every key that starts with the given prefix."
      - token: "--keys-only"
        text: "With get, print only key names, not values."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-v"
        text: "With grep, print the lines that do not match the pattern."
      - token: "'^$'"
        text: "The pattern grep -v drops: empty lines."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "cut"
        text: "Shell. Print only part of each input line."
      - token: "-d/"
        text: "Split each line on /."
      - token: "-f3"
        text: "Print the third field after the split, the Kubernetes resource kind under /registry."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sort"
        text: "Shell. Sorts the input lines."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "uniq"
        text: "Shell. Reports or filters repeated lines. With -c it prints a count in front of each unique line."
      - token: "-c"
        text: "With uniq, prefix each group of identical lines with a count. Input must be sorted first."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sort"
        text: "Shell. Sorts the input lines."
      - token: "-rn"
        text: "Sort numerically in reverse order."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "head"
        text: "Shell. Print the first lines of its input."
      - token: "-n"
        text: "With head, the number of lines to print from the start of the input."
      - token: "10"
        text: "How many lines from the start of the input head should print: 10."
```

```rail
id: "get-configmap-bytes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "/registry/configmaps/k8s-from-zero/before-backup"
        text: "The etcd key for the before-backup ConfigMap."
      - token: "--print-value-only"
        text: "With get, print only the value, without the key name."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "head"
        text: "Shell. Print the first lines of its input."
      - token: "-c"
        text: "With head, how many bytes to print from the start of the input."
      - token: "120"
        text: "How many bytes head prints. The lesson keeps the first 120 bytes of the annotation JSON."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "od"
        text: "Dump a file or stream in a readable form. -c prints each byte as a character."
      - token: "-c"
        text: "With od, print each byte as a character or an escape."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "head"
        text: "Shell. Print the first lines of its input."
      - token: "-n"
        text: "With head, the number of lines to print from the start of the input."
      - token: "4"
        text: "How many lines from the start of the input head should print: 4."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "/registry/configmaps/k8s-from-zero/before-backup"
        text: "The etcd key for the before-backup ConfigMap."
      - token: "-w"
        text: "Short form of --write-out. Selects the output format."
      - token: "fields"
        text: "A fields output format for etcdctl that prints one field per line."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "'\"(Key|CreateRevision|ModRevision|Version)\"'"
        text: "Keep only the Key and revision fields from the fields output."
```

```rail
id: "three-members-script"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "#!/bin/bash"
        text: "The shebang. This file is a bash shell script."
      - token: "CLUSTER=\"m1=http://127.0.0.1:12380,m2=http://127.0.0.1:22380,m3=http://127.0.0.1:32380\""
        text: "The peer URL list for the three local members, used as --initial-cluster."
      - token: "for i in 1 2 3; do"
        text: "A shell loop that starts members m1, m2 and m3."
      - token: "etcd --name m$i --data-dir /tmp/raft-lab/m$i \\"
        text: "Start an etcd process for this member with its data directory and listen URLs."
      - token: "--listen-client-urls http://127.0.0.1:${i}2379 --advertise-client-urls http://127.0.0.1:${i}2379 \\"
        text: "Client listen and advertise URLs for this member on 127.0.0.1."
      - token: "--listen-peer-urls http://127.0.0.1:${i}2380 --initial-advertise-peer-urls http://127.0.0.1:${i}2380 \\"
        text: "Peer listen and advertise URLs for this member on 127.0.0.1."
      - token: "--initial-cluster \"$CLUSTER\" --initial-cluster-token raft-lab --initial-cluster-state new \\"
        text: "Join the initial cluster as a new member with a shared cluster token."
      - token: "> /tmp/raft-lab/m$i.log 2>&1 &"
        text: "Write this member's log to its file under /tmp/raft-lab and run in the background."
      - token: "echo"
        text: "Shell. Print its arguments. When it is piped into another command, those arguments become that command's input."
      - token: "\"m$i pid $!\""
        text: "Print the member name and its process id so later kill commands can use it."
      - token: "done"
        text: "Ends the loop."
```

```rail
id: "start-raft-lab"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "export"
        text: "Shell. Set an environment variable in this shell so later commands in the session can see it."
      - token: "PATH=$PWD:$PATH"
        text: "Put the current directory first on PATH so the lab scripts and etcd binaries here are found."
      - token: "export"
        text: "Shell. Set an environment variable in this shell so later commands in the session can see it."
      - token: "ETCDCTL_ENDPOINTS=http://127.0.0.1:12379,http://127.0.0.1:22379,http://127.0.0.1:32379"
        text: "Point etcdctl at the three local Raft-lab members."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "chmod"
        text: "Change file permissions. +x makes the file executable, which kubectl requires for a plugin."
      - token: "+x"
        text: "The chmod mode that adds execute permission."
      - token: "three-members.sh"
        text: "Make the three-members.sh lab script executable."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "mkdir"
        text: "Create a directory. -p creates parent directories if they are missing and does not fail if the directory already exists."
      - token: "-p"
        text: "For mkdir, create parent directories as needed and do not fail if the directory already exists."
      - token: "/tmp/raft-lab"
        text: "The scratch directory for the three-member Raft lab."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "./three-members.sh"
        text: "The lab script that starts three etcd members on 127.0.0.1."
      - token: ">"
        text: "Shell. Writes the command's standard output to the file that follows, replacing that file."
      - token: "/tmp/raft-lab/pids.txt"
        text: "Write the script's process-id lines into this file."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "5"
        text: "Wait 5 seconds, then check whether the ConfigMap is still there."
      - token: "cat"
        text: "Print the contents of a file."
      - token: "/tmp/raft-lab/pids.txt"
        text: "Print the pid file so you can see each member's process id."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "put"
        text: "Write a key and value into etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "hello"
        text: "The value written when the three-member lab first comes up."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "status"
        text: "Print status for each endpoint, including leader, term, version and database size."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "awk"
        text: "A text processor. It splits each input line into fields and prints selected ones."
      - token: "-F', '"
        text: "Split each status line on comma-space, the etcdctl endpoint status field separator."
      - token: "'{print $1, \"leader=\"$9, \"term=\"$11}'"
        text: "Print the endpoint, the leader flag and the Raft term from each status line."
```

```rail
id: "kill-leader-m1"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kill"
        text: "Shell. Send a signal to a process. Without -9 it asks the process to exit."
      - token: "2481155"
        text: "The process id of member m1 from our lab run. Yours will differ; use the pid from pids.txt."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "status"
        text: "Print status for each endpoint, including leader, term, version and database size."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "awk"
        text: "A text processor. It splits each input line into fields and prints selected ones."
      - token: "-F', '"
        text: "Split each status line on comma-space, the etcdctl endpoint status field separator."
      - token: "'{print $1, \"leader=\"$9, \"term=\"$11}'"
        text: "Print the endpoint, the leader flag and the Raft term from each status line."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "put"
        text: "Write a key and value into etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "'hello again'"
        text: "The value written after leadership moved to another member."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "--print-value-only"
        text: "With get, print only the value, without the key name."
```

```rail
id: "kill-leader-m3"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kill"
        text: "Shell. Send a signal to a process. Without -9 it asks the process to exit."
      - token: "2481157"
        text: "The process id of the then-leader from our lab run. Yours will differ; use the pid from endpoint status."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "status"
        text: "Print status for each endpoint, including leader, term, version and database size."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "awk"
        text: "A text processor. It splits each input line into fields and prints selected ones."
      - token: "-F', '"
        text: "Split each status line on comma-space, the etcdctl endpoint status field separator."
      - token: "'{print $1, \"leader=\"$9, \"term=\"$11}'"
        text: "Print the endpoint, the leader flag and the Raft term from each status line."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "--command-timeout=5s"
        text: "Give up this etcdctl call after 5 seconds."
      - token: "put"
        text: "Write a key and value into etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "'no quorum'"
        text: "The value we try to write while only one of three members is up. It times out."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "--command-timeout=5s"
        text: "Give up this etcdctl call after 5 seconds."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "--print-value-only"
        text: "With get, print only the value, without the key name."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "--command-timeout=5s"
        text: "Give up this etcdctl call after 5 seconds."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "--print-value-only"
        text: "With get, print only the value, without the key name."
      - token: "--consistency=s"
        text: "Serializable (local) read. It can answer from one member without a quorum."
```

```rail
id: "grep-election-msgs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-h"
        text: "With grep, do not print the file name before each match."
      - token: "-o"
        text: "With grep, print only the matching part of the line."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "'\"msg\":\"[^\"]*(elect|leader|lost)[^\"]*\"'"
        text: "Keep log lines whose message mentions elect, leader or lost."
      - token: "/tmp/raft-lab/m*.log"
        text: "The Raft lab member log files."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sort"
        text: "Shell. Sorts the input lines."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "uniq"
        text: "Shell. Reports or filters repeated lines. With -c it prints a count in front of each unique line."
      - token: "-c"
        text: "With uniq, prefix each group of identical lines with a count. Input must be sorted first."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "head"
        text: "Shell. Print the first lines of its input."
      - token: "-n"
        text: "With head, the number of lines to print from the start of the input."
      - token: "12"
        text: "How many lines from the start of the input head should print: 12."
```

```rail
id: "start-member-script"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "#!/bin/bash"
        text: "The shebang. This file is a bash shell script."
      - token: "i=$1"
        text: "The member number passed as the first argument, for example 1 for m1."
      - token: "CLUSTER=\"m1=http://127.0.0.1:12380,m2=http://127.0.0.1:22380,m3=http://127.0.0.1:32380\""
        text: "The peer URL list for the three local members, used as --initial-cluster."
      - token: "etcd --name m$i --data-dir /tmp/raft-lab/m$i \\"
        text: "Start an etcd process for this member with its data directory and listen URLs."
      - token: "--listen-client-urls http://127.0.0.1:${i}2379 --advertise-client-urls http://127.0.0.1:${i}2379 \\"
        text: "Client listen and advertise URLs for this member on 127.0.0.1."
      - token: "--listen-peer-urls http://127.0.0.1:${i}2380 --initial-advertise-peer-urls http://127.0.0.1:${i}2380 \\"
        text: "Peer listen and advertise URLs for this member on 127.0.0.1."
      - token: "--initial-cluster \"$CLUSTER\" --initial-cluster-token raft-lab \\"
        text: "Rejoin the same initial cluster with the existing data directory."
      - token: ">> /tmp/raft-lab/m$i.log 2>&1 &"
        text: "Append this member's log to its file under /tmp/raft-lab and run in the background."
      - token: "echo"
        text: "Shell. Print its arguments. When it is piped into another command, those arguments become that command's input."
      - token: "\"m$i pid $!\""
        text: "Print the member name and its process id so later kill commands can use it."
```

```rail
id: "restart-m3"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "chmod"
        text: "Change file permissions. +x makes the file executable, which kubectl requires for a plugin."
      - token: "+x"
        text: "The chmod mode that adds execute permission."
      - token: "start-member.sh"
        text: "Make the start-member.sh lab script executable."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "./start-member.sh"
        text: "The lab script that starts one member again with its existing data directory."
      - token: "3"
        text: "The member number passed to start-member.sh: start m3."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tee"
        text: "Shell. Write its input both to a file and to standard output."
      - token: "-a"
        text: "With tee, append to the file instead of overwriting it."
      - token: "/tmp/raft-lab/pids.txt"
        text: "Append the new member's pid line to the lab's pid file."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "4"
        text: "Wait 4 seconds so both solo Pods have time to start."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "status"
        text: "Print status for each endpoint, including leader, term, version and database size."
      - token: "2>/dev/null"
        text: "A shell redirect. Standard error is discarded so the output stays short."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "awk"
        text: "A text processor. It splits each input line into fields and prints selected ones."
      - token: "-F', '"
        text: "Split each status line on comma-space, the etcdctl endpoint status field separator."
      - token: "'{print $1, \"leader=\"$9, \"term=\"$11}'"
        text: "Print the endpoint, the leader flag and the Raft term from each status line."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "put"
        text: "Write a key and value into etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "'quorum is back'"
        text: "The value written once a majority is back."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "--print-value-only"
        text: "With get, print only the value, without the key name."
```

```rail
id: "restart-m1-crash-m2"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "./start-member.sh"
        text: "The lab script that starts one member again with its existing data directory."
      - token: "1"
        text: "The member number passed to start-member.sh: start m1."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tee"
        text: "Shell. Write its input both to a file and to standard output."
      - token: "-a"
        text: "With tee, append to the file instead of overwriting it."
      - token: "/tmp/raft-lab/pids.txt"
        text: "Append the new member's pid line to the lab's pid file."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "4"
        text: "Wait 4 seconds so both solo Pods have time to start."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "status"
        text: "Print status for each endpoint, including leader, term, version and database size."
      - token: "2>/dev/null"
        text: "A shell redirect. Standard error is discarded so the output stays short."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "awk"
        text: "A text processor. It splits each input line into fields and prints selected ones."
      - token: "-F', '"
        text: "Split each status line on comma-space, the etcdctl endpoint status field separator."
      - token: "'{print $1, \"leader=\"$9, \"term=\"$11}'"
        text: "Print the endpoint, the leader flag and the Raft term from each status line."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kill"
        text: "Shell. Send a signal to a process. Without -9 it asks the process to exit."
      - token: "-9"
        text: "Send SIGKILL so the process stops at once, with no chance to hand over leadership."
      - token: "2481156"
        text: "The process id of member m2 from our lab run. Yours will differ; use the pid from pids.txt."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "status"
        text: "Print status for each endpoint, including leader, term, version and database size."
      - token: "2>/dev/null"
        text: "A shell redirect. Standard error is discarded so the output stays short."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "awk"
        text: "A text processor. It splits each input line into fields and prints selected ones."
      - token: "-F', '"
        text: "Split each status line on comma-space, the etcdctl endpoint status field separator."
      - token: "'{print $1, \"leader=\"$9, \"term=\"$11}'"
        text: "Print the endpoint, the leader flag and the Raft term from each status line."
```

```rail
id: "put-after-crash"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "time"
        text: "Shell. Print how long the following command took."
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "put"
        text: "Write a key and value into etcd."
      - token: "greeting"
        text: "The key name written in the Raft lab."
      - token: "'after a crash'"
        text: "The value written after the crash, to show the cluster accepts writes again."
```

```rail
id: "grep-term5"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-o"
        text: "With grep, print only the matching part of the line."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "'\"msg\":\"[^\"]*term 5[^\"]*\"'"
        text: "Keep log lines that mention Raft term 5."
      - token: "/tmp/raft-lab/m1.log"
        text: "The log file of member m1."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tail"
        text: "Shell. Print the last lines of its input."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "6"
        text: "Print only the last 6 lines."
```

```rail
id: "snapshot-save"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "mkdir"
        text: "Create a directory. -p creates parent directories if they are missing and does not fail if the directory already exists."
      - token: "-p"
        text: "For mkdir, create parent directories as needed and do not fail if the directory already exists."
      - token: "/var/backups/etcd"
        text: "The directory on the node that will hold etcd snapshots."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "snapshot"
        text: "The command group for snapshot save."
      - token: "save"
        text: "Write a consistent snapshot of the current etcd state to a file."
      - token: "/var/backups/etcd/snap-1.db"
        text: "The snapshot file path on the node."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdutl"
        text: "The offline etcd utility. snapshot status and snapshot restore run here, not against a live endpoint."
      - token: "snapshot"
        text: "The command group for offline snapshot status and restore."
      - token: "status"
        text: "Print hash, revision, key count and size of a snapshot file."
      - token: "/var/backups/etcd/snap-1.db"
        text: "The snapshot file to inspect or restore."
      - token: "-w"
        text: "Short form of --write-out. Selects the output format."
      - token: "table"
        text: "A table output format."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ls"
        text: "List the files in a directory. It runs inside the container."
      - token: "-l"
        text: "With ls, print a long listing that includes size and permissions."
      - token: "/var/backups/etcd/"
        text: "List the snapshot directory."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sha256sum"
        text: "Print or check SHA-256 checksums. With --check it verifies downloaded files against a checksums file."
      - token: "/var/backups/etcd/snap-1.db"
        text: "Print the SHA-256 checksum of the snapshot file so you can check a copy later."
```

```rail
id: "create-after-backup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "create"
        text: "Create a resource from a file or from stdin. Here it takes the subcommand that follows."
      - token: "configmap"
        text: "The resource type."
      - token: "after-backup"
        text: "The ConfigMap name created after the snapshot, which the restore will drop."
      - token: "--from-literal=note=lost"
        text: "Create the ConfigMap from a literal key=value pair. This object is lost after the restore because it was created after the snapshot."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "configmap"
        text: "The resource type."
      - token: "before-backup"
        text: "The ConfigMap name created before the snapshot."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "configmaps"
        text: "The resource type to display."
```

```rail
id: "stop-static-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "mkdir"
        text: "Create a directory. -p creates parent directories if they are missing and does not fail if the directory already exists."
      - token: "-p"
        text: "For mkdir, create parent directories as needed and do not fail if the directory already exists."
      - token: "/root/stopped"
        text: "The directory that will hold the moved static Pod manifests while etcd is stopped."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "mv"
        text: "Moves the file into the destination directory."
      - token: "/etc/kubernetes/manifests/kube-apiserver.yaml"
        text: "The kube-apiserver static Pod manifest. Moving it out stops the API server."
      - token: "/etc/kubernetes/manifests/etcd.yaml"
        text: "The etcd static Pod manifest. Moving it out stops etcd."
      - token: "/root/stopped/"
        text: "Where the manifests are kept while the restore runs."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "25"
        text: "Let stern run for 25 seconds, long enough for the rollout to replace both Pods."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "crictl"
        text: "The CRI client on the node. It lists containers the kubelet manages through the container runtime."
      - token: "ps"
        text: "List running containers."
      - token: "--name"
        text: "Filter containers by name. A pattern such as etcd|kube-apiserver matches either name."
      - token: "'etcd|kube-apiserver'"
        text: "The name filter: containers whose names match etcd or kube-apiserver."
      - token: "-q"
        text: "With wget, quiet mode: print no progress messages."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "wc"
        text: "Shell. Count lines, words or bytes. With -l it prints the number of lines."
      - token: "-l"
        text: "With wc, print the number of lines. The lesson uses this to show how much YAML kubectl neat removed."
```

```rail
id: "get-nodes-timeout"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "nodes"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "--request-timeout=5s"
        text: "Give up the request after 5 seconds. Used here while the API server is stopped."
```

```rail
id: "snapshot-restore"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdutl"
        text: "The offline etcd utility. snapshot status and snapshot restore run here, not against a live endpoint."
      - token: "snapshot"
        text: "The command group for offline snapshot status and restore."
      - token: "restore"
        text: "Restore a snapshot into a new data directory for a new or rebuilt member."
      - token: "/var/backups/etcd/snap-1.db"
        text: "The snapshot file to inspect or restore."
      - token: "--name"
        text: "The member name written into the restored data directory. It must match the etcd --name flag."
      - token: "k8s-ep25-control-plane"
        text: "The member name for this kind control plane, matching the etcd --name flag."
      - token: "--initial-cluster"
        text: "The initial cluster membership string for the restored member."
      - token: "k8s-ep25-control-plane=https://172.18.0.10:2380"
        text: "The --initial-cluster string for this single-member restore. Your peer IP may differ."
      - token: "--initial-advertise-peer-urls"
        text: "The peer URL this member will advertise after the restore."
      - token: "https://172.18.0.10:2380"
        text: "The peer URL this member will advertise after the restore."
      - token: "--bump-revision"
        text: "Advance the revision after restore so watchers see a clear break from the old history."
      - token: "1000000000"
        text: "How far to bump the revision after restore, as the recovery guide describes."
      - token: "--mark-compacted"
        text: "Mark earlier revisions as compacted after a bump, as the recovery guide describes."
      - token: "--data-dir"
        text: "The new empty directory that will hold the restored data."
      - token: "/var/lib/etcd-restored"
        text: "The new data directory that will hold the restored data."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ls"
        text: "List the files in a directory. It runs inside the container."
      - token: "/var/lib/etcd-restored/member"
        text: "Confirm the restored member directory exists."
```

```rail
id: "edit-etcd-hostpath"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-n"
        text: "With grep, print the line number of each match."
      - token: "-B1"
        text: "With grep, print one line of context before each match."
      - token: "-A1"
        text: "With grep, print one line of context after each match."
      - token: "'path: /var/lib/etcd$'"
        text: "Find the hostPath line that still points at /var/lib/etcd."
      - token: "/root/stopped/etcd.yaml"
        text: "The etcd manifest file to search."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "crictl"
        text: "The CRI client on the node. It lists containers the kubelet manages through the container runtime."
      - token: "ps"
        text: "List running containers."
      - token: "--name"
        text: "Filter containers by name. A pattern such as etcd|kube-apiserver matches either name."
      - token: "'etcd|kube-apiserver'"
        text: "The name filter: containers whose names match etcd or kube-apiserver."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-i"
        text: "With sed, edit the file in place."
      - token: "'s#^      path: /var/lib/etcd$#      path: /var/lib/etcd-restored#'"
        text: "Rewrite the etcd hostPath from /var/lib/etcd to /var/lib/etcd-restored."
      - token: "/root/stopped/etcd.yaml"
        text: "The etcd manifest file being edited."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-n"
        text: "With grep, print the line number of each match."
      - token: "'path: /var/lib/etcd'"
        text: "Confirm the hostPath now mentions etcd-restored."
      - token: "/root/stopped/etcd.yaml"
        text: "The etcd manifest file to search after the edit."
```

```rail
id: "restart-static-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "mv"
        text: "Moves the file into the destination directory."
      - token: "/root/stopped/etcd.yaml"
        text: "Move the edited etcd manifest back into /etc/kubernetes/manifests so the kubelet starts etcd."
      - token: "/etc/kubernetes/manifests/"
        text: "The destination path."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "15"
        text: "How many seconds sleep waits before the next command runs."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "mv"
        text: "Moves the file into the destination directory."
      - token: "/root/stopped/kube-apiserver.yaml"
        text: "Move the kube-apiserver manifest back so the kubelet starts the API server."
      - token: "/etc/kubernetes/manifests/"
        text: "The destination path."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "30"
        text: "Part of the comment, not passed to kubectl."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "crictl"
        text: "The CRI client on the node. It lists containers the kubelet manages through the container runtime."
      - token: "ps"
        text: "List running containers."
      - token: "--name"
        text: "Filter containers by name. A pattern such as etcd|kube-apiserver matches either name."
      - token: "'etcd|kube-apiserver'"
        text: "The name filter: containers whose names match etcd or kube-apiserver."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "systemctl"
        text: "Control a systemd service on the node."
      - token: "restart"
        text: "The systemctl action: restart the service."
      - token: "kubelet"
        text: "The systemd service to act on: the kubelet, the agent on each node."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "20"
        text: "How many seconds sleep waits before the next command runs."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "endpoint"
        text: "The command group for endpoint health and status."
      - token: "status"
        text: "Print status for each endpoint, including leader, term, version and database size."
```

```rail
id: "get-nodes-after"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "nodes"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "configmaps"
        text: "The resource type to display."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "configmap"
        text: "The resource type."
      - token: "before-backup"
        text: "The ConfigMap name created before the snapshot."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath='{.data.note}{\"\\n\"}'"
        text: "Print the note value from the ConfigMap."
```

```rail
id: "get-system-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
```

```rail
id: "check-before-backup-rev"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "etcdctl"
        text: "The etcd command-line client. It talks to an etcd cluster over the client URL."
      - token: "get"
        text: "Read a key or a range of keys from etcd."
      - token: "/registry/configmaps/k8s-from-zero/before-backup"
        text: "The etcd key for the before-backup ConfigMap."
      - token: "-w"
        text: "Short form of --write-out. Selects the output format."
      - token: "fields"
        text: "A fields output format for etcdctl that prints one field per line."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "'\"(Revision|CreateRevision)\"'"
        text: "Keep only the Revision and CreateRevision fields after the restore."
```

```rail
id: "create-after-restore"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "create"
        text: "Create a resource from a file or from stdin. Here it takes the subcommand that follows."
      - token: "configmap"
        text: "The resource type."
      - token: "after-restore"
        text: "The ConfigMap name created after the restore, to show new writes work."
      - token: "--from-literal=note=new"
        text: "Create the ConfigMap from a literal key=value pair after the restore, to show new writes work."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "configmap"
        text: "The resource type."
      - token: "after-restore"
        text: "The ConfigMap name created after the restore, to show new writes work."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath='{.metadata.resourceVersion}{\"\\n\"}'"
        text: "Print the resourceVersion of the new ConfigMap after the restore."
```
