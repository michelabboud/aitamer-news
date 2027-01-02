---
title: "Containers from Zero, part 31: the web process reads the secret file"
description: "Show that docker inspect prints the database password while it sits in DATABASE_URL, then teach the notes app to read /run/secrets/db_password and confirm inspect no longer lists the password."
pubDate: "2027-01-21T23:00:00Z"
series: containers-from-zero
series_order: 31
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - secrets
  - tutorial
draft: true
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-31-the-web-process-reads-the-secret-file-05c88de5.jpg
heroAlt: "Paper diorama: an open cream box on a pier holding an envelope in a wall slot, with a blank card on the boards."
author: desk-bot
lessonKit:
  id: containers-31
wildness:
  rating: 1
  verified: "Moved the notes password from DATABASE_URL into a Compose secret, Engine 29.10.2, 1 Jan 2027"
  claimed: "Compose secret mount paths and env-var risks are quoted from the Docker Compose secrets guide"
verdict: "A secret that lives in an environment variable is visible to docker inspect. Mount it as a file and teach the process to read that file."
sources:
  - title: "Manage secrets securely in Docker Compose"
    url: https://docs.docker.com/compose/how-tos/use-secrets/
  - title: "Secrets top-level element (Compose file reference)"
    url: https://docs.docker.com/reference/compose-file/secrets/
  - title: "postgres official image: Docker Secrets (Docker Hub)"
    url: https://hub.docker.com/_/postgres
  - title: "docker inspect (Docker CLI reference)"
    url: https://docs.docker.com/reference/cli/docker/inspect/
  - title: "Containers from Zero, part 30: checkpoint, beyond one laptop"
    url: https://aitamer.news/posts/containers-from-zero-30-checkpoint-beyond-one-laptop/
  - title: "Containers from Zero, part 19: upgrade and roll back on one machine"
    url: https://aitamer.news/posts/containers-from-zero-19-upgrade-and-roll-back-on-one-machine/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 19](https://aitamer.news/posts/containers-from-zero-19-upgrade-and-roll-back-on-one-machine/) mounted the database password as a Compose secret for `db`, and left one gap: `web` still received the password inside `DATABASE_URL`. [Part 30](https://aitamer.news/posts/containers-from-zero-30-checkpoint-beyond-one-laptop/) checked the third arc. This part starts a fourth arc, still on one machine, aimed at a host you would leave running. You first prove the leak with `docker inspect`. Then you teach the notes process to read `/run/secrets/db_password`.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 20 minutes.
- **Optional advanced step:** about 5 minutes.

You need the notes project from the earlier arcs, served on `127.0.0.1:8080`, with `db_password.txt` already mounted for `db`. This lab ran on 1 January 2027 with Docker Engine 29.10.2, released on 10 December 2026 according to the [Engine 29 release notes](https://docs.docker.com/engine/release-notes/29/), and Compose v5.8.1. The Python in the lab image reported 3.14.11. If the project is missing, recreate the part 17 Compose file, the part 19 secret, and an `app.py` that still reads `DATABASE_URL`.

## What you will build

`docker inspect` of `notes-web-1` first prints `DATABASE_URL=postgresql://notes:local-dev-only-7c2f@db:5432/notes`. After the change, `web` receives `DATABASE_PASSWORD_FILE=/run/secrets/db_password`, the password is absent from `Config.Env`, and `curl` still lists the notes.

## Environment variables show up in inspect

The [Compose secrets guide](https://docs.docker.com/compose/how-tos/use-secrets/) says a secret "shouldn't be transmitted over a network or stored unencrypted in a Dockerfile or in your application's source code." It also says that injecting passwords as environment variables risks "unintentional information exposure", and that environment variables "can also be printed in logs when debugging errors without your knowledge." Secrets are mounted as a file in `/run/secrets/<secret_name>` inside the container.

The [postgres image](https://hub.docker.com/_/postgres) can read `POSTGRES_PASSWORD_FILE`. Part 19 used that for `db`. The notes app had no matching `_FILE` path, so Compose kept interpolating the password into `DATABASE_URL`.

![Left, Compose interpolates POSTGRES_PASSWORD into DATABASE_URL. Right, docker inspect of notes-web-1 prints DATABASE_URL=postgresql://notes:local-dev-only-7c2f@db:5432/notes.](/diagrams/containers-from-zero-31-the-web-process-reads-the-secret-file/env-leak.svg)

`docker inspect` "[returns] low-level information on Docker objects" ([inspect reference](https://docs.docker.com/reference/cli/docker/inspect/)). Anyone who can run it against the container can read `Config.Env`. That is the production problem this lesson closes.

## The process has to open the file

Mounting the secret is not enough. The process must read the file and build its own connection string. The lab keeps `DATABASE_URL` as a fallback so an older Compose file still starts. When `DATABASE_PASSWORD_FILE` is set, the app reads that file, strips the trailing newline, and builds the URL with `urllib.parse.quote` so a password with reserved characters stays intact.

![Compose mounts db_password at /run/secrets/db_password. web sets DATABASE_PASSWORD_FILE to that path. inspect now lists the path, not the password.](/diagrams/containers-from-zero-31-the-web-process-reads-the-secret-file/secret-file.svg)

## Optional lab: show the leak, then close it

This lab is optional. Every command ran on 1 January 2027 with Engine 29.10.2 and Compose v5.8.1. Your container names stay `notes-web-1` if the project name is `notes`.

> **Safety: this lab rebuilds `web` and prints a lab password.** The password `local-dev-only-7c2f` is for this lab only. Do not reuse it. `docker inspect` will print it in step 1; that is the point of the step. The notes volume stays. To undo, restore `DATABASE_URL` in `compose.yaml`, rebuild `web`, and keep `db_password.txt` out of git.

**1. Show the leak.** With the part 19 Compose file still interpolating the password:

```bash rail=inspect-leak
docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' notes-web-1
```

```text
APP_TITLE=Kitchen notes
DATABASE_URL=postgresql://notes:local-dev-only-7c2f@db:5432/notes
PATH=/usr/local/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
LANG=C.UTF-8
PYTHON_VERSION=3.14.11
PYTHON_SHA256=700b6544c39dab58dcde2d9358e77a3408995aa1bf9fa6eb51105432fe4e6335
```

The password is in the inspect output. A log collector that dumps the environment would copy it too.

**2. Teach `app.py` to read a file.** Keep the existing handlers. Replace the `DATABASE_URL` startup lines with a function that prefers the secret file:

```python
from urllib.parse import parse_qs, quote

def database_url():
    url = os.environ.get("DATABASE_URL")
    if url:
        return url
    password_file = os.environ.get("DATABASE_PASSWORD_FILE")
    password = os.environ.get("DATABASE_PASSWORD")
    if password_file:
        with open(password_file, encoding="utf-8") as handle:
            password = handle.read().strip()
    if not password:
        print("DATABASE_URL or DATABASE_PASSWORD_FILE is not set", file=sys.stderr, flush=True)
        sys.exit(1)
    user = os.environ.get("DATABASE_USER", "notes")
    host = os.environ.get("DATABASE_HOST", "db")
    name = os.environ.get("DATABASE_NAME", "notes")
    return f"postgresql://{user}:{quote(password)}@{host}:5432/{name}"

DATABASE_URL = database_url()
```

The runtime image is read-only from part 13. Reading `/run/secrets/db_password` does not need a writable root.

**3. Point Compose at the secret.** On `web`, replace `DATABASE_URL` with host, user, database and the file path, and grant the secret:

```yaml
    environment:
      APP_TITLE: ${APP_TITLE}
      DATABASE_HOST: db
      DATABASE_USER: notes
      DATABASE_NAME: notes
      DATABASE_PASSWORD_FILE: /run/secrets/db_password
    secrets:
      - db_password
```

`db` already mounts the same secret from part 19. The top-level `secrets.db_password.file` stays `./db_password.txt`.

**4. Rebuild and check.**

```bash rail=secret-up
docker compose up -d --build --wait web
docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' notes-web-1
docker compose exec web cat /run/secrets/db_password
echo
curl http://127.0.0.1:8080/notes.txt
```

```text
APP_TITLE=Kitchen notes
DATABASE_HOST=db
DATABASE_NAME=notes
DATABASE_PASSWORD_FILE=/run/secrets/db_password
DATABASE_USER=notes
...
local-dev-only-7c2f
1. First note
```

`DATABASE_URL` is gone from the environment. The file still holds the lab password, which `cat` inside the container can read. That is expected: the process needs the value. The gain is that inspect, and a casual environment dump, no longer carry it.

![Config.Env for notes-web-1 lists APP_TITLE, DATABASE_HOST, DATABASE_NAME, DATABASE_PASSWORD_FILE and DATABASE_USER. DATABASE_URL is gone.](/diagrams/containers-from-zero-31-the-web-process-reads-the-secret-file/inspect-after.svg)

## Optional advanced: confirm the password is not in compose config

```bash rail=compose-config
docker compose config | grep -n PASSWORD
```

`docker compose config` still expands values it interpolates. After this change, `web` should show `DATABASE_PASSWORD_FILE` and should not show the password. `db` should still show `POSTGRES_PASSWORD_FILE`. If `POSTGRES_PASSWORD` remains in `.env`, keep that file private; Compose uses it only if a service still interpolates it.

## Five-minute check

Run `docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' notes-web-1 | grep -F local-dev-only` . The command should print nothing. Then `curl` the notes list and confirm the app still reaches the database.

## When it goes wrong

**`web` exits with `DATABASE_URL or DATABASE_PASSWORD_FILE is not set`.** The new `app.py` is running, and Compose still has neither variable. Add `DATABASE_PASSWORD_FILE` and the `secrets` list.

**`web` is unhealthy with a password authentication failure.** The secret file and the password already stored in the database volume differ. Part 19 explained that `POSTGRES_PASSWORD_FILE` matters on first init. Restore from backup, or keep the original password.

**`cat /run/secrets/db_password` fails with permission denied.** The secret is mounted, and UID 10001 cannot read it. Compose sets the mount mode from the service `secrets` entry; leave the default unless you have a reason to change `uid`, `gid` and `mode`.

**`docker compose config` still prints the password.** A leftover `DATABASE_URL` line still interpolates `POSTGRES_PASSWORD`. Remove that line from `web`.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Show env | `docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' notes-web-1` | prints every variable |
| Secret path | `/run/secrets/db_password` | Compose default mount |
| Point the app | `DATABASE_PASSWORD_FILE` | the process reads the file |
| Grant the secret | `secrets: [db_password]` on `web` | per service |
| Confirm the app | `curl http://127.0.0.1:8080/notes.txt` | notes still load |

## Recap

- Part 19 hid the password from `db` and left it in `web`'s `DATABASE_URL`.
- `docker inspect` prints environment variables, including that URL.
- Compose mounts a secret as a file. The process must read the file.
- After the change, inspect listed the path, and the notes still loaded.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/) and the [postgres official image](https://hub.docker.com/_/postgres). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker Official Image READMEs are licensed under the [MIT License](https://opensource.org/licenses/MIT), © Docker, Inc., where this lesson uses them. Docker® is a registered trademark of Docker, Inc. PostgreSQL® is a registered trademark of the PostgreSQL Community Association of Canada. aitamer.news is not affiliated with or endorsed by Docker, Inc. or the PostgreSQL Community Association of Canada.*

```rail
id: "inspect-leak"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker inspect"
        text: "Prints low-level information about a Docker object."
      - token: "--format '{{range .Config.Env}}{{println .}}{{end}}'"
        text: "A Go template that prints each environment variable on its own line."
      - token: "notes-web-1"
        text: "The Compose container name for the web service."
```

```rail
id: "secret-up"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose up -d --build --wait web"
        text: "Rebuilds and recreates web, then waits until it is healthy."
      - token: "docker inspect --format '{{range .Config.Env}}{{println .}}{{end}}' notes-web-1"
        text: "Shows the environment after the change."
      - token: "docker compose exec web cat /run/secrets/db_password"
        text: "Reads the mounted secret from inside web."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "Confirms the app still reaches the database through the proxy."
```

```rail
id: "compose-config"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose config"
        text: "Renders the merged Compose model after interpolation."
      - token: "grep -n PASSWORD"
        text: "Finds remaining password lines in that rendered file."
```
