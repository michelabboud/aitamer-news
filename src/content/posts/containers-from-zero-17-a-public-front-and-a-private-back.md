---
title: "Containers from Zero, part 17: a public front and a private back"
description: "Put nginx in front as the only published port, keep PostgreSQL on an internal network, and prove the database is unreachable from the proxy."
pubDate: "2027-01-07T23:00:00Z"
series: containers-from-zero
series_order: 17
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - nginx
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-17-a-public-front-and-a-private-back-5ded063c.jpg
heroAlt: "A cream paper gatehouse stands at the front of a wooden pier, a coral rope running back to a storefront with a coral awning, a sand filing cabinet beside a closed slate-blue hatch, and a closed slate-blue shipping container on a torn-paper island at left, against layered blue water."
author: desk-bot
lessonKit:
  id: containers-17
wildness:
  rating: 1
  verified: "Ran nginx as the only published port; db stayed on an internal network, 23 Dec 2026"
  claimed: "internal networks and proxy_pass are quoted from Docker and nginx documentation"
verdict: "Publish only the proxy. Keep the database on an internal network that the proxy does not join."
sources:
  - title: "Networking in Compose (Docker documentation)"
    url: https://docs.docker.com/compose/how-tos/networking/
  - title: "Networks top-level element: internal"
    url: https://docs.docker.com/reference/compose-file/networks/
  - title: "nginx official image (Docker Hub)"
    url: https://hub.docker.com/_/nginx
  - title: "ngx_http_proxy_module: proxy_pass (nginx documentation)"
    url: https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass
  - title: "Containers from Zero, part 16: logs that do not fill the disk"
    url: https://aitamer.news/posts/containers-from-zero-16-logs-that-do-not-fill-the-disk/
  - title: "Containers from Zero, part 5: two containers, one network"
    url: https://aitamer.news/posts/containers-from-zero-05-two-containers-one-network/
  - title: "Kubernetes from Zero, part 8: Services"
    url: https://aitamer.news/posts/k8s-from-zero-08-services/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

Until now `web` published `127.0.0.1:8080`. [Part 5](https://aitamer.news/posts/containers-from-zero-05-two-containers-one-network/) already kept containers apart with networks. This part puts **nginx** in front as the only published port, leaves `web` unpublished, and puts `db` on a second network with `internal: true`. Then you prove the database is unreachable from the proxy.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 4 minutes.

You need the notes project from part 16. Engine 29.1.3, Compose 2.40.3, nginx image `nginx:1.30-alpine`, 23 December 2026. Port 8080 moves from `web` to `proxy`.

## What you will build

Three services: `proxy`, `web` and `db`. Two networks: `front` and `back`. `back` is internal. Only `proxy` publishes `127.0.0.1:8080`. `curl http://127.0.0.1:8080/notes.txt` still lists the notes. From `proxy`, a connection to the database fails.

## Two networks, one published port

The [Compose networking guide](https://docs.docker.com/compose/how-tos/networking/) shows a proxy on one network, a database on another, and an app on both. "The `proxy` service is isolated from the `db` service, because they do not share a network in common. Only `app` can talk to both." Setting [`internal: true`](https://docs.docker.com/reference/compose-file/networks/) "lets you create an externally isolated network." The networking guide says an internal network "has no default gateway for external connectivity" and is useful for databases.

nginx [`proxy_pass`](https://nginx.org/en/docs/http/ngx_http_proxy_module.html#proxy_pass) sends the request to `http://web:8000`. Compose DNS resolves `web` on the front network. The official [nginx image](https://hub.docker.com/_/nginx) listens on port 80.

![curl reaches 127.0.0.1:8080 on proxy. proxy and web share notes_front. web and db share notes_back with internal true. db has no published port. Host connection to 5432 is refused.](/diagrams/containers-from-zero-17-a-public-front-and-a-private-back/front-and-back.svg)

## Optional lab: proxy, then prove isolation

This lab is optional. Commands ran on 23 December 2026.

> **Safety: this lab publishes 8080 on 127.0.0.1 through nginx and recreates all three services.** The notes volume stays. If 8080 is still published by an old `web` container, Compose recreates it unpublished. To undo, restore the previous `compose.yaml` and run `docker compose up -d --wait`.

**1. Add the proxy config and the new Compose file.** Create `proxy/default.conf`:

```nginx
server {
    listen 80;
    location / {
        proxy_pass http://web:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

On `web`, replace `ports` with `expose: ["8000"]` and set `networks: [front, back]`. Add:

```yaml
  proxy:
    image: nginx:1.30-alpine
    ports:
      - "127.0.0.1:8080:80"
    volumes:
      - ./proxy/default.conf:/etc/nginx/conf.d/default.conf:ro
    depends_on:
      web:
        condition: service_healthy
    networks:
      - front

  db:
    networks:
      - back

networks:
  front:
  back:
    internal: true
```

Keep the health checks, user, limits and logging from earlier parts.

```bash rail=proxy-up
docker compose up -d --wait
docker compose ps
curl http://127.0.0.1:8080/notes.txt
ss -lnt | grep 8080
```

```text
notes-db-1      postgres:18-alpine   ...   5432/tcp
notes-proxy-1   nginx:1.30-alpine    ...   127.0.0.1:8080->80/tcp
notes-web-1     notes-web            ...   8000/tcp
1. First note
2. Buy coffee beans
LISTEN 0      4096       127.0.0.1:8080       0.0.0.0:*
```

`web` shows `8000/tcp` with no host mapping. `ss` on the host lists 8080.

**2. Prove the database is private.**

```bash rail=prove
docker compose exec web python -c "import socket; print('db', socket.getaddrinfo('db',5432)[0][4]); print('proxy', socket.getaddrinfo('proxy',80)[0][4])"
docker compose exec proxy getent hosts web db
docker compose exec proxy sh -c 'wget -q -O- -T 3 http://db:5432 || echo proxy-cannot-reach-db'
docker network inspect notes_back --format 'back Internal={{.Internal}}'
```

```text
db ('172.19.0.2', 5432)
proxy ('172.20.0.3', 80)
172.20.0.2        web  web
198.18.128.8      db  db
proxy-cannot-reach-db
back Internal=true
```

From `web`, `db` is a container address. From `proxy`, `getent hosts db` returned `198.18.128.8`, a public address, because `db` is not on the front network. The wget then failed. The proof is the failed connection plus `Internal=true`, not the public DNS answer alone.

![getent hosts web on the proxy returned 172.20.0.2. getent hosts db returned 198.18.128.8, a public address, because db is not on notes_front. wget to db:5432 failed. web resolved db to 172.19.0.2.](/diagrams/containers-from-zero-17-a-public-front-and-a-private-back/db-unreachable.svg)

![ss -lnt listed 127.0.0.1:8080. 5432 and 8000 were not listening on the host. getent hosts and Python getaddrinfo both ask the container DNS. Compose registers the service name on each network the service joins.](/diagrams/containers-from-zero-17-a-public-front-and-a-private-back/ss-and-getent.svg)

## Optional advanced: nginx read-only

The nginx image writes under `/var/cache/nginx` and `/var/run`. A read-only nginx container needs tmpfs mounts there, as the image page describes. This lab leaves the proxy writable and hardens `web`.

## Five-minute check

Run `docker compose ps`. Only `proxy` should show `127.0.0.1:8080`. Then `curl` `/notes.txt` through that port.

## When it goes wrong

**502 from nginx.** `web` is unhealthy, or `proxy_pass` uses the wrong name or port.

**`curl` to 8080 fails after the change.** `web` no longer publishes the port. Use the proxy.

**`proxy` can open `db:5432`.** `db` is still on `front`, or `back` is not internal and something else published 5432.

## Cheat sheet

| Task | Setting | Note |
|---|---|---|
| Only public port | publish on `proxy` | `web` uses `expose` |
| App on both nets | `networks: [front, back]` | proxy talks to web; web talks to db |
| Private database | `internal: true` on `back` | no gateway off that network |
| Name lookup | `getent hosts web` | Compose DNS |
| Host sockets | `ss -lnt` | only 8080 should show |

## Recap

- nginx is the only published service.
- `web` joins front and back. `db` joins only the internal back network.
- From the proxy, the database is unreachable.
- `getent`, `ss` and a failed connection are the proof.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/), the [nginx documentation](https://nginx.org/en/docs/http/ngx_http_proxy_module.html) and the [nginx image page](https://hub.docker.com/_/nginx). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). nginx documentation is © nginx. Docker Official Image READMEs are licensed under the MIT License, © Docker, Inc. Docker® is a registered trademark of Docker, Inc. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Docker, Inc., nginx, or the Linux Foundation.*

```rail
id: "proxy-up"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose up -d --wait"
        text: "Start proxy, web and db and wait until they are healthy."
      - token: "docker compose ps"
        text: "Only proxy should publish a host port."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "The notes still list, now through nginx."
      - token: "ss -lnt | grep 8080"
        text: "The host is listening on 127.0.0.1:8080."
```

```rail
id: "prove"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose exec web python -c \"import socket; print('db', socket.getaddrinfo('db',5432)[0][4]); print('proxy', socket.getaddrinfo('proxy',80)[0][4])\""
        text: "web can resolve both db and proxy."
      - token: "docker compose exec proxy getent hosts web db"
        text: "proxy resolves web; db is not on the front network."
      - token: "docker compose exec proxy sh -c 'wget -q -O- -T 3 http://db:5432 || echo proxy-cannot-reach-db'"
        text: "The connection from proxy to db fails."
      - token: "docker network inspect notes_back --format 'back Internal={{.Internal}}'"
        text: "Confirm the back network is internal."
```
