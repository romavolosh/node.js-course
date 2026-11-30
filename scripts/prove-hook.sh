#!/bin/sh
# Try one dirty commit and record that the hook rejected it.
set -eu
cd "$(git rev-parse --show-toplevel)"

if [ -n "$(git status --porcelain)" ]; then
  printf 'prove-hook needs a clean work tree\n' >&2
  exit 1
fi

tmp=src/dirty-proof.js
cleanup() {
  git restore --staged -- "$tmp" 2>/dev/null || true
  rm -f "$tmp"
}
trap cleanup EXIT

printf 'const unused = "double-quotes";\n' >"$tmp"
git add -- "$tmp"

set +e
output=$(git commit -m "proof: this dirty commit must be rejected" 2>&1)
code=$?
set -e

mkdir -p reports
{
  printf '%s\n' '--- hook ---'
  cat .githooks/pre-commit
  printf '%s\n' '--- commit ---'
  printf 'exit=%s\n' "$code"
  printf '%s\n' "$output"
} >reports/hook-block.txt

if [ "$code" -eq 0 ]; then
  printf 'hook allowed a dirty commit\n' >&2
  exit 1
fi

printf 'hook blocked dirty commit (exit %s)\n' "$code"
