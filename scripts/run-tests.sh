#!/usr/bin/env bash
set -euo pipefail
for test_file in scripts/*.test.mjs; do
  node "$test_file"
done
