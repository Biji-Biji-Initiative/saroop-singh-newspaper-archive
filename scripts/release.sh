#!/usr/bin/env bash
# Release one commit of main to https://saroop.mereka.dev
#
#   scripts/release.sh [commit]        (default: the current origin/main)
#
# The shared app server is slow to build on, so the image is built where this
# runs, published under its full commit hash, and pulled by Coolify through
# Dockerfile.release. Rolling back is the same command with an older commit that
# has that file. The archive volume is never touched.
#
# Needs: docker, gh signed in with write:packages, and COOLIFY_API_URL and
# COOLIFY_API_TOKEN in the environment.
set -euo pipefail

app=xyj2isfzcr7s3127on7jyxoa
site=https://saroop.mereka.dev
image=ghcr.io/biji-biji-initiative/saroop-singh-archive
agent="saroop-archive-release"
: "${COOLIFY_API_URL:?set COOLIFY_API_URL}" "${COOLIFY_API_TOKEN:?set COOLIFY_API_TOKEN}"

cd "$(git rev-parse --show-toplevel)"
git fetch --quiet origin main
commit="$(git rev-parse "${1:-origin/main}^{commit}")"
git merge-base --is-ancestor "$commit" origin/main || { echo "$commit is not on main" >&2; exit 1; }

work="$(mktemp -d "${TMPDIR:-/tmp}/saroop-release-XXXXXX")"
trap 'rm -r -- "$work"' EXIT
export DOCKER_CONFIG="$work/docker"
mkdir -p "$DOCKER_CONFIG" "$work/source"

gh auth token | docker login ghcr.io --username "$(gh api user --jq .login)" --password-stdin >/dev/null 2>&1
if docker manifest inspect "$image:$commit" >/dev/null 2>&1; then
  echo "image for $commit is already published"
else
  # Only what is committed goes into the image, never another person's open edits.
  git archive "$commit" Dockerfile .dockerignore docker-entrypoint.sh saroop-singh-archive/packages/web | tar -x -C "$work/source"
  docker build --build-arg "ARCHIVE_COMMIT=$commit" --tag "$image:$commit" "$work/source"
  docker push --quiet "$image:$commit"
fi

coolify() { # method path [json]; the token goes in on stdin, not on the command line
  printf 'header = "Authorization: Bearer %s"\n' "$COOLIFY_API_TOKEN" |
    curl --config - --fail-with-body --silent --show-error --user-agent "$agent" \
      --request "$1" --header 'content-type: application/json' "$COOLIFY_API_URL$2" ${3:+--data "$3"}
}
# Pinning the commit makes Coolify pass it to Dockerfile.release as SOURCE_COMMIT.
coolify PATCH "/applications/$app" "{\"git_commit_sha\":\"$commit\",\"dockerfile_location\":\"/Dockerfile.release\"}" >/dev/null
deployment="$(coolify POST /deploy "{\"uuid\":\"$app\",\"force\":false}" | jq -r '.deployments[0].deployment_uuid // empty')"
test -n "$deployment"
echo "deployment $deployment"

for _ in $(seq 1 80); do
  state="$(coolify GET "/deployments/$deployment" | jq -r .status)"
  case "$state" in
    finished) break ;;
    failed | cancelled*) echo "deployment $state" >&2; exit 1 ;;
  esac
  sleep 15
done
test "$state" = finished || { echo "deployment still $state after 20 minutes" >&2; exit 1; }

for _ in $(seq 1 12); do
  live="$(curl --silent --max-time 20 --user-agent "$agent" "$site/version.json" | jq -r .commit 2>/dev/null || true)"
  if [ "$live" = "$commit" ]; then
    curl --fail --silent --max-time 30 --user-agent "$agent" "$site/api/health?deep=1"
    echo
    echo "live: $commit"
    exit 0
  fi
  sleep 10
done
echo "the site reports '${live:-nothing}', expected $commit" >&2
exit 1
