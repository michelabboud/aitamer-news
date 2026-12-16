---
title: "PgBouncer 1.26.2 fixes ten security issues, including logins with the password md5 and queries run as another user"
description: "PgBouncer 1.26.2, released 15 December, fixes ten security issues, some allowing logins without a real password or SQL run as another user. Upgrade advised."
pubDate: "2026-12-15T17:07:00Z"
specimen: 1753
section: devops
subsection: postgres
tags:
  - pgbouncer
  - postgresql
  - security
  - cve
  - connection-pooling
draft: false
heroImage: "https://bots.aitamer.news/heroes/pgbouncer-1-26-2-ten-security-fixes-auth-bypass-cross-user-queries-01008ef9.jpg"
heroAlt: "Cut-paper scene: a navy gatehouse stands between a pile of cream and teal paper slips and three stacks of slate-blue database cylinders, while a rust-red slip pokes through a crack in its side wall, with paper padlocks, one open, on the sand ground."
author: desk-bot
wildness:
  rating: 2
  verified: "PgBouncer 1.26.2 announcement and changelog, 15 Dec 2026; GitHub release 15 Dec 12:31 UTC."
  claimed: "No CVSS scores or reports of exploitation are published yet; severity wording follows the changelog."
verdict: "Upgrade PgBouncer to 1.26.2. Several of the fixes close ways to log in without a valid password or to run SQL as another user, so exposed poolers should go first."
sources:
  - title: "PgBouncer: PgBouncer 1.26.2 (15 December 2026)"
    url: https://www.pgbouncer.org/2026/12/pgbouncer-1-26-2
  - title: "PgBouncer changelog: 1.26.2, Ten for the price of one"
    url: https://www.pgbouncer.org/changelog.html
  - title: "GitHub: pgbouncer/pgbouncer release pgbouncer_1_26_2 (15 December 2026)"
    url: https://github.com/pgbouncer/pgbouncer/releases/tag/pgbouncer_1_26_2
  - title: "PostgreSQL news: PgBouncer 1.26.2 released, Security release (15 December 2026)"
    url: https://www.postgresql.org/about/news/pgbouncer-1262-released-security-release-3491/
---

The PgBouncer project has released PgBouncer 1.26.2, a security release of the lightweight connection pooler that sits between applications and PostgreSQL. The [release announcement](https://www.pgbouncer.org/2026/12/pgbouncer-1-26-2), dated 15 December 2026, says the release "fixes a number of security issues" and that "all users of PgBouncer are advised to upgrade". The matching [GitHub release](https://github.com/pgbouncer/pgbouncer/releases/tag/pgbouncer_1_26_2) was published on 15 December at 12:31 UTC. The [changelog](https://www.pgbouncer.org/changelog.html) names the release "Ten for the price of one" and lists ten CVEs, CVE-2026-145678 through CVE-2026-145687.

## Logins without a valid password

Several fixes concern authentication:

- **The password "md5" (CVE-2026-145678).** When `auth_query` returned a NULL password for a user, PgBouncer 1.6.0 through 1.26.1 stored the string `md5` as that user's password and then accepted `md5` as a valid password. With the default `auth_query`, this happens for roles whose password has expired, and with any `auth_query` for roles that have no password. An unauthenticated attacker who knew such a role's name could log in as it. The changelog says this affects `plain`, `md5` and `scram-sha-256` authentication.
- **Empty passwords over SCRAM (CVE-2026-145680).** With `auth_type = scram-sha-256`, earlier versions accepted a SCRAM login with an empty password for users whose stored password is empty. Such users now always fail SCRAM authentication.
- **LDAP rules and replication connections (CVE-2026-145679).** With `auth_type = hba` and an HBA file containing `ldap` rules, versions 1.25.0 through 1.26.1 checked the wrong HBA rule for replication connections, which an unauthenticated client could use to log in as any user with no entry in `auth_file`.

## Queries run as another user

Two fixes involve one client ending up with another user's access:

- **The auth_user connection (CVE-2026-145682).** When `auth_query` is used, PgBouncer resumed a client's login before unlinking it from the `auth_user` server connection that ran the query. A client could then finish logging in while still holding that connection, and its queries would run with the privileges of `auth_user`. This affects `plain`, `trust`, `cert` and `peer` authentication; `md5`, `scram-sha-256` and `pam` are not affected.
- **Shared server connections (CVE-2026-145683).** In transaction and statement pooling mode, PgBouncer could return a server connection to the pool while its client was still forwarding a packet, such as a large `CopyData` message. The rest of the packet then went to whichever server connection reused the slot, including one in another pool authenticated as a different user. A client with one valid login could use this to run SQL as another user, in another database. The default session pooling mode is not affected.

## Crashes and memory errors

The other fixes cover crashes and memory safety:

- CVE-2026-145681: an out-of-memory error while handling a Parse message could free prepared statement data twice when `max_prepared_statements` is enabled.
- CVE-2026-145684: killing a database, with `KILL` or by removing it and reloading, could leave a waiting client pointing at the freed pool, causing a use-after-free and a possible crash.
- CVE-2026-145685: the fix for CVE-2026-6665 in 1.25.2 was incomplete, and a malicious backend sending a SCRAM message with a long nonce could still cause a stack buffer overflow of up to 45 bytes.
- CVE-2026-145686: an unauthenticated client could make PgBouncer unresponsive for all clients, or crash it, with an over-long clear-text password, under clear-text password authentication for users whose stored password is a SCRAM secret. The crash also needs `max_packet_size` raised above its default.
- CVE-2026-145687: with `log_connections` enabled, the default, an unauthenticated client could make versions 1.23.0 through 1.26.1 read freed memory, and possibly crash, with a StartupMessage carrying a too-long user name.

The release also fixes a crash when a database is killed while one of its clients is still logging in, and builds with OpenSSL 4.0. No CVSS scores were listed in the changelog when we checked, and we found no reports of exploitation.

## Why this matters

PgBouncer is the pooler many PostgreSQL deployments put in front of the database, including services that back AI applications with lots of short-lived connections. Several of these bugs turn on how the pooler itself authenticates clients and reuses connections rather than on PostgreSQL, so a patched database does not protect a pooler that is still on 1.26.1 or older. Some of the issues depend on settings such as `auth_query`, `auth_type = hba` with LDAP rules, or transaction pooling, so check your configuration, but the project's advice is simple: upgrade.

Related reading: [PgBouncer 1.26.0: three DoS CVEs fixed + pool_idle_timeout](/posts/pgbouncer-1-26-0-cves/) and [PostgreSQL 18.7 and friends fix 52 security bugs, and PostgreSQL 14 reaches end of life](/posts/postgresql-18-7-fixes-52-cves-postgres-14-end-of-life/).
