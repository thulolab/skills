new_repo installed-exempt
for installed in .agents/skills/up .claude/skills/up .thulolab/bin; do
  mkdir -p "$tmp/installed-exempt/$installed"
  printf 'value = 1  # upstream\n' > "$tmp/installed-exempt/$installed/tool.py"
  printf 'echo hi # upstream\n' > "$tmp/installed-exempt/$installed/tool.sh"
  head -c 30000 /dev/zero | tr '\0' 'a' > "$tmp/installed-exempt/$installed/big.md"
done
head -c 30000 /dev/zero | tr '\0' 'a' > "$tmp/installed-exempt/skills-lock.json"
git -C "$tmp/installed-exempt" add .agents .claude .thulolab skills-lock.json
run_in "$tmp/installed-exempt" --all > "$tmp/installed-all.txt"; code=$?
expect_equal "installed skills, .thulolab and skills-lock.json: --all passes" "0" "$code"
run_in "$tmp/installed-exempt" --staged > "$tmp/installed-staged.txt"; code=$?
expect_equal "installed skills, .thulolab and skills-lock.json: --staged passes" "0" "$code"
printf 'value = 1  # mine\n' > "$tmp/installed-exempt/mine.py"
run_in "$tmp/installed-exempt" --files mine.py > /dev/null; code=$?
expect_equal "installed exemption does not hide authored files" "1" "$code"
