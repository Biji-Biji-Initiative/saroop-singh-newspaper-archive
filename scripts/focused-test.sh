#!/usr/bin/env bash
# Run one web test file on a clean tree: the landing check uses a worktree with no
# packages and no build. Called by .bbi/focused-tests.json as: focused-test.sh <test file>
set -euo pipefail

test_file="$1"
root="$(git rev-parse --show-toplevel)"
web="$root/saroop-singh-archive/packages/web"
shared="$(cd "$root" && cd "$(git rev-parse --git-common-dir)/.." && pwd)/saroop-singh-archive/packages/web"

if [ ! -d "$web/node_modules" ] || ! cmp -s "$web/package-lock.json" "$web/node_modules/.focused-lock"; then
  if [ "$web" != "$shared" ] && [ ! -d "$web/node_modules" ] && [ -d "$shared/node_modules" ] &&
    cmp -s "$web/package-lock.json" "$shared/package-lock.json"; then
    cp -al "$shared/node_modules" "$web/node_modules"
    rm -f "$web/node_modules/.focused-lock"
  else
    (cd "$web" && npm ci --workspaces=false --no-audit --no-fund)
  fi
  cp "$web/package-lock.json" "$web/node_modules/.focused-lock"
fi

# Only the test that starts the real server needs a production build.
if grep -q 'next/dist/bin/next' "$root/$test_file"; then
  tree="$(cd "$root" && { git rev-parse HEAD; git diff HEAD -- saroop-singh-archive/packages/web; } | sha256sum | cut -d' ' -f1)"
  if [ "$(cat "$web/.next/focused-tree" 2>/dev/null || true)" != "$tree" ]; then
    data="$(mktemp -d "${TMPDIR:-/tmp}/saroop-focused-XXXXXX")"
    (cd "$web" && ARCHIVE_DATA_DIR="$data" npm run build)
    echo "$tree" > "$web/.next/focused-tree"
  fi
fi

cd "$web"
exec node --test "tests/$(basename "$test_file")"
