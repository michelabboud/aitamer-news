---
title: "Containers from Zero, part 11: a smaller image, with a multi-stage build"
description: "Rebuild the notes app from the part 10 backup, compile psycopg in a build stage, and keep a slim runtime image. Stop at --target to inspect the build stage."
pubDate: "2027-01-01T23:00:00Z"
series: containers-from-zero
series_order: 11
section: devops
subsection: containers
tags:
  - containers-from-zero
  - docker
  - compose
  - postgresql
  - tutorial
draft: false
heroImage: https://bots.aitamer.news/heroes/containers-from-zero-11-a-smaller-image-with-a-multi-stage-build-1891388a.jpg
heroAlt: "A cream paper workbench has an open lower drawer of dark gears and a blocky machine, while the top holds a closed slate-blue shipping container and four stacked cream paper squares, against torn-paper hills and layered blue water."
author: desk-bot
lessonKit:
  id: containers-11
wildness:
  rating: 1
  verified: "Built the multi-stage notes image, restored the backup, Engine 29.10.2, 1 Jan 2027"
  claimed: "psycopg install options are quoted from the psycopg installation guide"
verdict: "Compile in one stage, copy the result into a slim runtime, and leave the compiler behind."
sources:
  - title: "Multi-stage builds (Docker documentation)"
    url: https://docs.docker.com/build/building/multi-stage/
  - title: "Installing psycopg (psycopg documentation)"
    url: https://www.psycopg.org/psycopg3/docs/basic/install.html
  - title: "psycopg 3.3.9 (PyPI)"
    url: https://pypi.org/project/psycopg/3.3.9/
  - title: "python official image (Docker Hub)"
    url: https://hub.docker.com/_/python
  - title: "postgres official image (Docker Hub)"
    url: https://hub.docker.com/_/postgres
  - title: "Compose Build Specification: target (Docker documentation)"
    url: https://docs.docker.com/reference/compose-file/build/
  - title: "Containers from Zero, part 10: clean up, and the edge of one machine"
    url: https://aitamer.news/posts/containers-from-zero-10-clean-up-and-the-edge-of-one-machine/
  - title: "Containers from Zero, part 8: configuration and the database file"
    url: https://aitamer.news/posts/containers-from-zero-08-configuration-and-the-database-file/
  - title: "Containers from Zero, part 9: when something fails"
    url: https://aitamer.news/posts/containers-from-zero-09-when-something-fails/
  - title: "Containers from Zero, part 7: a small multi-container app"
    url: https://aitamer.news/posts/containers-from-zero-07-a-small-multi-container-app/
  - title: "Containers from Zero (series page)"
    url: https://aitamer.news/series/containers-from-zero/
  - title: "Docker documentation"
    url: https://docs.docker.com/
---

[Part 10](https://aitamer.news/posts/containers-from-zero-10-clean-up-and-the-edge-of-one-machine/) removed the notes app and left one file: `~/notes-backup.sql`. This part starts the second arc, still on one machine. You recreate the `notes` folder, restore the backup, and rebuild the web image with a **multi-stage** Dockerfile. One stage compiles `psycopg`. The next stage copies only the installed package and `app.py`. The compiler stays behind.

## Time and setup

- **Reading:** about 12 minutes.
- **Optional lab:** about 25 minutes, most of it the compile.
- **Optional advanced step:** about 5 minutes.

You need `~/notes-backup.sql` from part 10, `curl`, and a working Docker install. This arc's labs ran on 1 January 2027 with Docker Engine 29.10.2 and Docker Compose v5.8.1. Earlier parts recorded Engine 29.10.1 and Compose v5.8.1. The commands are the same `docker` and `docker compose` forms. Image sizes and digests on your machine will differ. The series still writes `docker` without `sudo`.

## What you will build

The `notes` folder again: `app.py`, `requirements.txt`, `Dockerfile`, `.dockerignore`, `.env` and `compose.yaml`. The Dockerfile has two named stages, `build` and `runtime`. `docker compose up -d --wait` serves the restored notes on `http://127.0.0.1:8080/`. `docker build --target build` keeps the compiler stage so you can see how large it is.

## Why two stages

Part 7 installed `psycopg[binary]`. The [psycopg install guide](https://www.psycopg.org/psycopg3/docs/basic/install.html) describes that extra as "a self-contained package with all the libraries needed", so the slim image needed no compiler. The same guide calls a **local installation**, `pip install "psycopg[c]"`, "the preferred way to install Psycopg for a production site": it builds the C package and links it to the system `libpq`. That build needs a C compiler, Python headers and `libpq` headers. Those tools are useful while the image is being built. They are extra weight, and extra software, once the app is running.

A [multi-stage build](https://docs.docker.com/build/building/multi-stage/) uses more than one `FROM` in one Dockerfile. "Each `FROM` instruction can use a different base, and each of them begins a new stage of the build. You can selectively copy artifacts from one stage to another, leaving behind everything you don't want in the final image." Name a stage with `AS build`. Copy from it with `COPY --from=build`.

`--target` stops at a named stage. The same page says that is useful for "Debugging a specific build stage". Compose can pass the same name as `build.target`, in the [build reference](https://docs.docker.com/reference/compose-file/build/).

![Left, the build stage starts from python:3.14-slim, installs gcc, libpq-dev and python3-dev, and runs pip install psycopg[c] into /install. Right, the runtime stage starts from python:3.14-slim, installs only libpq5, copies /install and app.py, and runs python app.py. The compiler stays in the build stage.](/diagrams/containers-from-zero-11-a-smaller-image-with-a-multi-stage-build/two-stages.svg)

## Optional lab: restore, then rebuild

This lab is optional. Every command ran on 1 January 2027 with Docker Engine 29.10.2 and Compose v5.8.1; your sizes, IDs and times will differ.

> **Safety: this lab publishes port 8080 on 127.0.0.1 and recreates the notes project.** It creates the network `notes_default`, the volume `notes_db-data`, the image `notes-web`, and the containers `notes-web-1` and `notes-db-1`. It reads `~/notes-backup.sql` and does not delete that file. If port 8080 is busy, `web` fails to start. The password in `.env` is for this lab only. Other containers, networks and volumes stay untouched. To undo, run `docker compose down -v` in `~/notes`. The backup file stays in your home folder.

**1. Recreate the project files.** Part 10 removed `~/notes`. Save the same `app.py` from [part 7](https://aitamer.news/posts/containers-from-zero-07-a-small-multi-container-app/), the part 9 `compose.yaml`, and the part 7 `.dockerignore`. Change `requirements.txt` to the local install:

```bash rail=mkdir-notes
mkdir -p ~/notes && cd ~/notes
echo 'psycopg[c]==3.3.9' > requirements.txt
printf 'APP_TITLE=Kitchen notes\nPOSTGRES_PASSWORD=local-dev-only-7c2f\n' > .env
printf '__pycache__\n*.pyc\n.env\n' > .dockerignore
```

Save this as `app.py`:

```python
import html
import os
import signal
import sys
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qs

import psycopg

DATABASE_URL = os.environ.get("DATABASE_URL")
if not DATABASE_URL:
    print("DATABASE_URL is not set", file=sys.stderr, flush=True)
    sys.exit(1)
TITLE = os.environ.get("APP_TITLE", "Notes")
PORT = int(os.environ.get("PORT", "8000"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS notes (
    id serial PRIMARY KEY,
    body text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
)
"""


def connect():
    conn = psycopg.connect(DATABASE_URL, connect_timeout=3)
    conn.execute(SCHEMA)
    return conn


def all_notes():
    with connect() as conn:
        return conn.execute("SELECT id, body FROM notes ORDER BY id").fetchall()


def add_note(body):
    with connect() as conn:
        conn.execute("INSERT INTO notes (body) VALUES (%s)", (body,))


class Handler(BaseHTTPRequestHandler):
    def reply(self, status, body, content_type="text/plain; charset=utf-8"):
        data = body.encode()
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):
        try:
            if self.path == "/healthz":
                with connect() as conn:
                    conn.execute("SELECT 1")
                self.reply(200, "ok\n")
            elif self.path == "/notes.txt":
                text = "".join(f"{i}. {body}\n" for i, body in all_notes())
                self.reply(200, text or "no notes yet\n")
            elif self.path == "/":
                items = "".join(f"<li>{html.escape(body)}</li>" for _, body in all_notes())
                page = (
                    f"<!doctype html><title>{html.escape(TITLE)}</title>"
                    f"<h1>{html.escape(TITLE)}</h1><ul>{items}</ul>"
                    '<form method="post" action="/notes">'
                    '<input name="body" required> <button>Add note</button></form>'
                )
                self.reply(200, page, "text/html; charset=utf-8")
            else:
                self.reply(404, "not found\n")
        except psycopg.Error as error:
            print(f"database error: {error}", flush=True)
            self.reply(503, "database unavailable\n")

    def do_POST(self):
        if self.path != "/notes":
            self.reply(404, "not found\n")
            return
        length = int(self.headers.get("Content-Length", 0))
        form = parse_qs(self.rfile.read(length).decode())
        body = form.get("body", [""])[0].strip()
        if not body:
            self.reply(400, "empty note\n")
            return
        try:
            add_note(body)
        except psycopg.Error as error:
            print(f"database error: {error}", flush=True)
            self.reply(503, "database unavailable\n")
            return
        self.send_response(303)
        self.send_header("Location", "/")
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, fmt, *args):
        print(f"{self.address_string()} {fmt % args}", flush=True)


def stop(signum, frame):
    print("received SIGTERM, shutting down", flush=True)
    sys.exit(0)


signal.signal(signal.SIGTERM, stop)
print(f"listening on port {PORT}", flush=True)
HTTPServer(("", PORT), Handler).serve_forever()
```

Save this as `compose.yaml`. It is the part 9 file, with health checks and restart policies:

```yaml
name: notes

services:
  web:
    build: .
    ports:
      - "127.0.0.1:8080:8000"
    environment:
      APP_TITLE: ${APP_TITLE:-Notes}
      DATABASE_URL: postgresql://notes:${POSTGRES_PASSWORD:?set it in .env}@db:5432/notes
    depends_on:
      db:
        condition: service_healthy
    restart: on-failure:5
    healthcheck:
      test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8000/healthz', timeout=2)"]
      interval: 10s
      timeout: 3s
      retries: 3
      start_period: 10s

  db:
    image: postgres:18-alpine
    environment:
      POSTGRES_USER: notes
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:?set it in .env}
      POSTGRES_DB: notes
    volumes:
      - db-data:/var/lib/postgresql
    restart: unless-stopped
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -h 127.0.0.1 -U notes -d notes"]
      interval: 5s
      timeout: 3s
      retries: 5
      start_period: 10s

volumes:
  db-data:
```

Write this `Dockerfile`:

```dockerfile
FROM python:3.14-slim AS build
WORKDIR /src
RUN apt-get update \
    && apt-get install -y --no-install-recommends gcc libpq-dev python3-dev \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir --prefix=/install -r requirements.txt

FROM python:3.14-slim AS runtime
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends libpq5 \
    && rm -rf /var/lib/apt/lists/*
COPY --from=build /install /usr/local
COPY app.py .
EXPOSE 8000
CMD ["python", "app.py"]
```

`--prefix=/install` puts the built packages in one folder the runtime stage can copy. `libpq5` is the client library the compiled package loads. `.dockerignore` keeps `__pycache__`, `*.pyc` and `.env` out of the build context.

**2. Build, restore, start.**

```bash rail=restore-up
docker compose up -d db --wait
docker compose exec -T db psql -q -U notes -d notes < ~/notes-backup.sql
docker compose up -d --build --wait
curl http://127.0.0.1:8080/notes.txt
docker compose exec web sh -c 'command -v gcc || echo no-gcc'
docker compose exec web python -c "import psycopg; print(psycopg.__version__, psycopg.pq.__impl__)"
```

```text
1. First note
2. Buy coffee beans
no-gcc
3.3.9 c
```

The restore is the part 8 drill, from the file part 10 kept. `no-gcc` shows the compiler did not travel into the runtime image. `c` is the compiled implementation.

![The file notes-backup.sql sits outside the project. The notes folder is recreated with app.py, requirements.txt, Dockerfile and compose.yaml. docker compose up starts db, psql restores the dump, then web starts. curl /notes.txt shows the two notes.](/diagrams/containers-from-zero-11-a-smaller-image-with-a-multi-stage-build/restore-then-rebuild.svg)

**3. Compare sizes, and stop at the build stage.**

```bash rail=sizes
docker image ls notes-web
docker build --target build -t notes-web:build .
docker image ls notes-web
```

```text
IMAGE              ID             DISK USAGE   CONTENT SIZE
notes-web:latest   950e056a04b3        198MB         48.3MB
notes-web:build    063aa5550300        610MB          154MB
```

On this machine the part 7 single-stage image had been 213MB. The runtime image was 198MB. The build stage, kept with `--target build`, was 610MB: that is the compiler, the headers and the build cache of `pip`. The runtime image is the one Compose runs.

![Three bars. notes-web from the part 7 single-stage Dockerfile: 213MB. The multi-stage runtime image: 198MB. The build stage kept with --target build: 610MB. Sizes are docker image ls DISK USAGE on 1 January 2027.](/diagrams/containers-from-zero-11-a-smaller-image-with-a-multi-stage-build/sizes-compared.svg)

## Optional advanced: Compose can stop at a stage

```yaml
  web:
    build:
      context: .
      target: runtime
```

`runtime` is already the last stage, so this line changes nothing until you add another stage after it. `--target build` on `docker build` is the form this lab used.

## Five-minute check

Run `docker compose exec web id` and `docker compose exec web sh -c 'command -v gcc || echo no-gcc'`. You should see `uid=0(root)` for now, and `no-gcc`. Part 13 changes the user.

## When it goes wrong

**`pg_config` is missing during the build.** The build stage needs `libpq-dev`. Without it, `psycopg[c]` cannot compile.

**`import psycopg` fails with a library error.** The runtime stage needs `libpq5`. The compiler packages stay in the build stage; the client library does not.

**`curl` shows `no notes yet`.** The restore did not run, or it ran against a database that already had a different table. Restore into a fresh volume, as part 8 did.

**`docker compose build` warns that buildx is missing.** Install the Buildx plugin. Later parts use `docker buildx` for SBOMs.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Name a stage | `FROM python:3.14-slim AS build` | `AS` names it |
| Copy from a stage | `COPY --from=build /install /usr/local` | only that path |
| Stop at a stage | `docker build --target build -t notes-web:build .` | keeps the compiler |
| Restore notes | `docker compose exec -T db psql ... < ~/notes-backup.sql` | part 8 drill |
| See the implementation | `python -c "import psycopg; print(psycopg.pq.__impl__)"` | `c` after a local install |

## Recap

- Part 10 left a backup. This part recreates the project and restores it.
- A multi-stage Dockerfile compiles in `build` and copies the result into `runtime`.
- `psycopg[c]` needs a compiler at build time and `libpq5` at run time.
- `--target` builds one named stage so you can inspect it.

*Quoted passages in this lesson come from the [Docker documentation](https://docs.docker.com/) and the [psycopg documentation](https://www.psycopg.org/psycopg3/docs/basic/install.html). Docker documentation is licensed under [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0). Docker Official Image READMEs are licensed under the [MIT License](https://opensource.org/licenses/MIT), © Docker, Inc., where this lesson uses them. psycopg is licensed under LGPL-3.0-only. Docker® is a registered trademark of Docker, Inc. PostgreSQL® is a registered trademark of the PostgreSQL Community Association of Canada. Python® is a registered trademark of the Python Software Foundation. aitamer.news is not affiliated with or endorsed by Docker, Inc., the PostgreSQL Community Association of Canada, the Python Software Foundation or the Psycopg Team.*

```rail
id: "mkdir-notes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "mkdir -p ~/notes && cd ~/notes"
        text: "Create the project folder and move into it."
      - token: "echo 'psycopg[c]==3.3.9' > requirements.txt"
        text: "Pin the local, compiled install of psycopg."
      - token: "printf 'APP_TITLE=Kitchen notes\\nPOSTGRES_PASSWORD=local-dev-only-7c2f\\n' > .env"
        text: "Write the same lab settings part 8 used."
      - token: "printf '__pycache__\\n*.pyc\\n.env\\n' > .dockerignore"
        text: "Keep cache files and .env out of the build context."
```

```rail
id: "restore-up"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker compose up -d db --wait"
        text: "Start only the database and wait until it is healthy."
      - token: "docker compose exec -T db psql -q -U notes -d notes < ~/notes-backup.sql"
        text: "Restore the part 10 dump into the empty database."
      - token: "docker compose up -d --build --wait"
        text: "Build the multi-stage image and start both services."
      - token: "curl http://127.0.0.1:8080/notes.txt"
        text: "The restored notes should be listed."
      - token: "docker compose exec web sh -c 'command -v gcc || echo no-gcc'"
        text: "The runtime image should not contain the compiler."
      - token: "docker compose exec web python -c \"import psycopg; print(psycopg.__version__, psycopg.pq.__impl__)\""
        text: "Print the psycopg version and the c implementation."
```

```rail
id: "sizes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker image ls notes-web"
        text: "Show the runtime image size."
      - token: "docker build --target build -t notes-web:build ."
        text: "Build only the compiler stage and tag it."
      - token: "docker image ls notes-web"
        text: "Compare the runtime image with the build stage."
```
