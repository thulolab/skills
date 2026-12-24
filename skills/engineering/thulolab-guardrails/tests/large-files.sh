#!/bin/sh
new_repo size-many
mkdir -p "$tmp/size-many/a folder" "$tmp/size-shim"
for number in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20; do
  head -c 30000 /dev/zero > "$tmp/size-many/Picture$number.png"
  { printf '\n\n\n\nDo not edit.\n'; thirty_eight_kb_of_lines; } > "$tmp/size-many/Made$number.txt"
done
{ printf '\n\n\n\n\nDo not edit.\n'; thirty_eight_kb_of_lines; } > "$tmp/size-many/TooLate.txt"
{ printf '\377\376 caf\351\n'; thirty_eight_kb_of_lines; } > "$tmp/size-many/Latin.txt"
thirty_eight_kb_of_lines > "$tmp/size-many/a folder/x=1.txt"
for tool in grep awk jq git; do
  printf '#!/bin/sh\nprintf "%%s\\n" %s >> "%s"\nexec "%s" "$@"\n' "$tool" "$tmp/size-shim/calls.txt" "$(command -v "$tool")" > "$tmp/size-shim/$tool"
  chmod +x "$tmp/size-shim/$tool"
done
git -C "$tmp/size-many" add .
for mode in --all --staged; do
  : > "$tmp/size-shim/calls.txt"
  (cd "$tmp/size-many" && THULOLAB_EXTRA_PATH="$tmp/size-shim:/opt/homebrew/bin:/usr/local/bin" dash "$check" "$mode" > "$tmp/size-many.txt" 2>/dev/null); code=$?
  expect_equal "size many $mode: exit" "1" "$code"
  expect_equal "size many $mode: pictures and generated text pass, the rest is named" "Latin.txt
TooLate.txt
a folder/x=1.txt" "$(sed -E -n 's/^([^:]*):1: error: \[file-budget\].*/\1/p' "$tmp/size-many.txt")"
  calls=$(grep -cE '^(grep|awk|jq)$' "$tmp/size-shim/calls.txt")
  expect_true "size many $mode: 43 large files are read in one pass ($calls tool starts)" test "$calls" -gt 0 -a "$calls" -lt 30
done
