#!/bin/sh
set -u

if [ "$#" -eq 0 ]; then
  echo "Usage: record-trace.sh <the usual xctrace record arguments>" >&2
  exit 2
fi

temp=${TRACE_TEMP_DIR:-$(getconf DARWIN_USER_TEMP_DIR)}
least=${TRACE_MIN_FREE_GB:-15}
free=$(df -Pk "$temp" | awk 'NR == 2 { print int($4 / 1048576) }')
if [ "$free" -lt "$least" ]; then
  echo "record-trace: $free GB free, and a recording needs $least GB. Run storage-report.sh and show the owner its rows." >&2
  exit 3
fi

marker=$(mktemp)
trap 'rm -f "$marker"' EXIT
trap : INT TERM HUP

xcrun xctrace record "$@"
code=$?

for recorder in xctrace Instruments; do
  if pgrep -x "$recorder" > /dev/null 2>&1; then
    echo "record-trace: $recorder is still running, so raw files stay. Run storage-report.sh --clean-traces an hour after it ends." >&2
    exit "$code"
  fi
done

find "$temp" -maxdepth 1 -name 'instruments*.ktrace' -newer "$marker" 2> /dev/null | while IFS= read -r raw; do
  rm -f "$raw" && echo "record-trace: removed raw file $raw" >&2
done
exit "$code"
