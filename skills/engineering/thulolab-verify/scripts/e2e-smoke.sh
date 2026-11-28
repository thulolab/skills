#!/bin/sh
set -eu
udid=${1:?"usage: e2e-smoke.sh UDID [SUITE_DIR]"}
suite=${2:-.argent/e2e/smoke}
mkdir -p .logs
argent doctor > .logs/argent-doctor.log 2>&1
argent run stop-all-simulator-servers --devices "$udid" > .logs/argent-recycle.log 2>&1
for pass in 1 2; do
  argent e2e run "$suite" --device "$udid" --platform ios --output .logs/e2e-artifacts --json > ".logs/e2e-smoke-$pass.json" 2> ".logs/e2e-smoke-$pass.err"
  echo "smoke pass $pass green"
done
