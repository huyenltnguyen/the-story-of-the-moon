#!/usr/bin/env bash
# Runs the checks required before a commit, side by side, and prints one line per check.
# With --full, then builds the site and runs the browser behavior tests against that build.
set -uo pipefail
cd "$(dirname "$0")/.."

# A bare `mktemp -d` ignores TMPDIR on macOS, so it fails inside a command sandbox.
logs=$(mktemp -d "${TMPDIR:-/tmp}/checks.XXXXXX")
trap 'rm -rf "$logs"' EXIT
failed=0

report() {
  local name=$1 status=$2 summary
  summary=$(grep -E '^ *(Tests |[0-9]+ (passed|failed|flaky|skipped))' "$logs/$name" | tr -s ' ' | tr '\n' ' ')
  if [ "$status" -eq 0 ]; then
    echo "PASS $name $summary"
  else
    echo "FAIL $name $summary"
    cat "$logs/$name"
    failed=1
  fi
}

start() {
  local name=$1
  shift
  NO_COLOR=1 "$@" >"$logs/$name" 2>&1 &
}

# The worker limit leaves cores free for the checks that run beside the tests.
start tests pnpm exec vitest run --reporter=dot --maxWorkers=4
tests=$!
start typecheck pnpm exec tsc --noEmit --pretty false
typecheck=$!
start eslint pnpm exec eslint . --quiet
eslint=$!
start prettier pnpm exec prettier . --check --log-level warn
prettier=$!

for name in tests typecheck eslint prettier; do
  wait "${!name}"
  report "$name" $?
done

if [ "${1:-}" = "--full" ]; then
  start build pnpm build
  wait $!
  build=$?
  report build "$build"
  # The browser tests can reuse a running preview server, so a failed build would test old files.
  if [ "$build" -eq 0 ]; then
    start e2e pnpm exec playwright test --project=e2e
    wait $!
    report e2e $?
  fi
fi

exit "$failed"
