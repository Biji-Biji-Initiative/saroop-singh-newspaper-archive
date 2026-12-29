# Releasing the Saroop Singh archive

The site is one container on Coolify, app `xyj2isfzcr7s3127on7jyxoa` on `deploy-apps-01`, at https://saroop.mereka.dev.
That server is shared and slow to build on, so the image is built somewhere else and the server only pulls it.

## Release

1. Land the change on `main`.
2. On a machine with Docker, with `gh` signed in and `COOLIFY_API_URL` and `COOLIFY_API_TOKEN` set (vault `prod:/platform/coolify`):

   ```bash
   scripts/release.sh <commit>
   ```

   It builds the image from what is committed, publishes it under the full commit hash, points Coolify at that commit, waits, and
   then checks that the live site reports it.
3. Look at the site on a phone.

Pushing to `main` does not release anything.

**Going back** is the same command with an older commit that has `Dockerfile.release` (32249eb or later). It never touches `/data`.

## Coolify settings that matter

| Setting | Value | Why |
|---|---|---|
| Dockerfile | `/Dockerfile.release` | Pulls the published image instead of building |
| `include_source_commit_in_build` | on | Without it the build does not know which image to pull |
| `health_check_host` | `127.0.0.1` | `localhost` can mean IPv6, where the app does not listen |
| Health check | `/api/health`, port 3000, 5 retries | The proxy drops the only container when it is marked unhealthy |
| Secrets | runtime only | A value passed to a build stays in the image's history. It happened on 29 December 2026, and the email key was replaced. |
| Volume | `/data` | Everything people have sent. Never remove it or mount over it. |

## Check a release

```bash
curl -s https://saroop.mereka.dev/version.json          # the commit
curl -s 'https://saroop.mereka.dev/api/health?deep=1'   # also writes to the database and to storage
```

`memoryNoticeConfigured` should be `true`; otherwise nobody is emailed when a memory arrives. Test email only with
`MEMORY_NOTICE_TO=success@simulator.amazonses.com`, never with a person's address.

## Settings the app reads

The values are in the vault at `prod:/apps/saroop-singh-archive` and are copied into Coolify by hand.

| Name | What it does |
|---|---|
| `ARCHIVE_DATA_DIR` | `/data` |
| `ARCHIVE_PUBLIC_ORIGIN`, `NEXT_PUBLIC_SITE_ORIGIN` | `https://saroop.mereka.dev` |
| `ARCHIVE_ADMIN_EMAILS`, `ARCHIVE_ADMIN_PASSWORD`, `ARCHIVE_SESSION_SECRET` | The family's sign-in. Without them nobody can sign in. |
| `ADMIN_API_TOKEN` | The same access for scripts |
| `ARCHIVE_SOURCE_HASH_SECRET` | Counts how much one connection sends in a day without storing its address |
| `SES_ACCESS_KEY_ID`, `SES_SECRET_ACCESS_KEY` | Email to the family when a memory arrives |
| `MEMORY_NOTICE_TO` | Optional. Who gets that email. Otherwise `ARCHIVE_ADMIN_EMAILS`. |
| `MEMORY_DAILY_GLOBAL_LIMIT`, `CONTRIBUTION_DAILY_GLOBAL_LIMIT` | Most memories and photographs accepted in a day |
| `CONTRIBUTIONS_ENABLED` | `off` closes the photograph upload API |
| `OPENAI_API_KEY` | AI versions, made only by a signed-in family member. Without it that part of the page is closed. |
| `GEMINI_API_KEY` | No page uses it now. Older AI versions were made with it. |
| `FAMILY_GENERATION_ENABLED` | Leave unset. `on` would let any visitor make AI versions. |
| `FAMILY_WORKSPACE_ID` | Groups older AI versions |
| `ARCHIVE_REVALIDATE_SECRET` | Optional. Lets a script refresh the public pages. |

## Backups

`/data` is backed up every day at 20:30 UTC, encrypted, to B2 for 30 days. Each run restores a copy and checks it. In
`deploy.mereka.io`:

```bash
scripts/coolify-volume-backup-status.sh saroop-singh-archive    # is the last one good
```

To get a copy back, run `scripts/coolify-volume-backup-restore-proof.sh saroop-singh-archive` there; its first lines explain how. It
unpacks into a scratch folder and never writes to the live volume. On 29 December 2026 the app was started on a restored copy: 7
photographs, 36 AI versions and 50 events were there, and the database passed its check.

The database updates itself when the app starts. Take a backup before releasing a change to `db/schema.ts`.
