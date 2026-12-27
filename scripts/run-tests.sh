#!/usr/bin/env bash
set -euo pipefail
node --test packages/api-client/src/client.test.mjs
for test_file in scripts/*.test.mjs; do
  node "$test_file"
done
