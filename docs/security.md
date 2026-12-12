# Security of installs

Installs with Bun go through a scanner and a release-age rule. Both are set in `bunfig.toml`.

## Scanner

```toml
[install.security]
scanner = "@socketsecurity/bun-security-scanner"
```

The scanner is a pinned devDependency. It runs in free mode and needs no token. `bun install` prints only
`Socket Security Scanner free mode`; a clean scan prints nothing per package. The scanner contacts
`firewall-api.socket.dev` (visible through a logging proxy). It sends the names and versions of the
packages being installed to Socket, a third party; keep that in mind on private forks. When it cannot
reach Socket the install fails with `Security scanner failed:` and exit code 1. A Socket outage therefore
makes `bun install`, and the CI install step, fail, by design.
`SOCKET_API_TOKEN` is optional; set it in your shell, never in a file of this repository.

## Release age

```toml
[install]
minimumReleaseAge = 604800
minimumReleaseAgeExcludes = ["arktype@3.0.6"]
```

A version published less than 7 days ago (604800 seconds) is refused:
`No version matching "3.0.6" found for specifier "arktype" (blocked by minimum-release-age: 604800 seconds)`.
The single exclusion `arktype@3.0.6` was 3 days old when it was added. Delete it from 2026-12-16.

## Offline

The scanner fails closed: with no network `bun install` exits 1 with
`Security scanner failed: ECONNREFUSED`, also with `--offline` and a warm cache. Neither Bun nor Socket
documents a bypass. Observed workaround: keep a copy of `bunfig.toml` without `[install.security]` and run

```sh
bun install --frozen-lockfile --config=<that file>
```

It skips the scan, so use it only for installs you trust, then run a normal `bun install` online.
The copy must still keep `minimumReleaseAge` (and its excludes), and must live outside this repository
so it is never committed or mistaken for the real config. `--frozen-lockfile` still verifies the
integrity hashes recorded in `bun.lock`, which is the protection that remains in this path.

## Audit and lockfile

```sh
bun audit
```

It is read-only, reads `bun.lock` and exits 0 with `No vulnerabilities found` when clean. The lockfile
is `bun.lock`. `npm install` works but is unlocked, and the scanner and the age rule do not apply to it.
The scanner declares node `>=24`, so `npm install` on Node 22 may print an engine warning.

## CI

Workflow actions are pinned to full commit SHAs, the workflow has read-only permissions and uses no
secrets. The workflow has not been run on GitHub yet; the YAML was only checked statically.
