function trim(text) {
  sub(/^[ \t]+/, "", text)
  sub(/[ \t]+$/, "", text)
  return text
}

function heredoc_name(line,    rest) {
  if (!match(line, /<<-?[ \t]*['"]?[A-Za-z_][A-Za-z0-9_]*/)) return ""
  if (RSTART > 1 && substr(line, RSTART - 1, 1) == "<") return ""
  rest = substr(line, RSTART, RLENGTH)
  sub(/^<<-?[ \t]*['"]?/, "", rest)
  return rest
}

function block(message) {
  print message > "/dev/stderr"
  exit 3
}

function ask(message) {
  if (question == "") question = message
}

function basename(path) {
  sub(/.*\//, "", path)
  return path
}

function push_token(d, text, quoted, commands) {
  count[d]++
  word[d, count[d]] = text
  quote[d, count[d]] = quoted
  substituted[d, count[d]] = commands
  separator[d, count[d]] = 0
}

function push_separator(d, kind) {
  count[d]++
  pipe[d, count[d]] = (kind == "|")
  word[d, count[d]] = ""
  quote[d, count[d]] = 0
  substituted[d, count[d]] = ""
  separator[d, count[d]] = 1
}

function flush_word(d) {
  if (pending) push_token(d, buffer, quoted, commands)
  buffer = ""
  commands = ""
  pending = 0
  quoted = 0
}

function substitution_end(text, at,    c, state, depth, backtick, length_) {
  length_ = length(text)
  backtick = (substr(text, at, 1) == "`")
  for (at++; at <= length_; at++) {
    c = substr(text, at, 1)
    if (c == "\\" && state != "'") at++
    else if (state != "") { if (c == state) state = "" }
    else if (backtick) { if (c == "`") return at }
    else if (c == "'" || c == "\"") state = c
    else if (c == "(") depth++
    else if (c == ")" && --depth == 0) return at
  }
  return 0
}

function tokenize(text, d,    length_, i, c, next_char, state, opening, end) {
  count[d] = 0
  state = 0
  buffer = ""
  commands = ""
  pending = 0
  quoted = 0
  length_ = length(text)
  for (i = 1; i <= length_; i++) {
    c = substr(text, i, 1)
    if (state == 1) {
      if (c == "'") state = 0
      else buffer = buffer c
      continue
    }
    if (state == 2) {
      if (c == "\\") {
        next_char = substr(text, i + 1, 1)
        if (next_char == "\"" || next_char == "\\" || next_char == "$" || next_char == "`") {
          buffer = buffer next_char
          i++
        } else buffer = buffer c
        continue
      }
      if (c == "\"") { state = 0; continue }
      buffer = buffer c
      continue
    }
    if (c == " " || c == "\t") { flush_word(d); continue }
    opening = (c == "`") ? 1 : (c == "$" && substr(text, i + 1, 1) == "(") ? 2 : 0
    end = opening ? substitution_end(text, i) : 0
    if (end) {
      buffer = buffer substr(text, i, end - i + 1)
      commands = commands substr(text, i + opening, end - i - opening) "\n"
      pending = 1
      i = end
      continue
    }
    if (c == "&" && (buffer ~ /[<>]$/ || substr(text, i + 1, 1) == ">")) {
      buffer = buffer c
      pending = 1
      continue
    }
    if (c == "|" && substr(text, i + 1, 1) == "|") {
      flush_word(d)
      push_separator(d, "||")
      i++
      continue
    }
    if (c == "\n" || c == ";" || c == "&" || c == "|" || c == "(" || c == ")" || c == "`") {
      flush_word(d)
      push_separator(d, c)
      continue
    }
    if (c == "#" && !pending) {
      while (i < length_ && substr(text, i + 1, 1) != "\n") i++
      continue
    }
    if (c == "\\") {
      next_char = substr(text, i + 1, 1)
      i++
      if (next_char == "\n") continue
      buffer = buffer next_char
      pending = 1
      continue
    }
    if (c == "'") { state = 1; pending = 1; quoted = 1; continue }
    if (c == "\"") { state = 2; pending = 1; quoted = 1; continue }
    buffer = buffer c
    pending = 1
  }
  flush_word(d)
}

function scan(text, d,    i, j, start, building) {
  if (d > 5) return
  tokenize(text, d)
  start = 1
  building = 0
  for (i = 1; i <= count[d] + 1; i++) {
    if (i > count[d] || separator[d, i]) {
      if (i - 1 >= start) {
        for (j = start; j < i; j++) if (substituted[d, j] != "") scan(substituted[d, j], d + 1)
        if (building && basename(word[d, start]) ~ /^(tail|head)$/) block(PIPED_BUILD)
        if (!building) building = xcode_action(d, start, i - 1)
        segment(d, start, i - 1)
      }
      if (i <= count[d] && !pipe[d, i]) building = 0
      start = i + 1
    }
  }
}

function xcode_action(d, first, last,    i, tool, action, named) {
  for (i = first; i <= last; i++) {
    if (quote[d, i]) continue
    if (tool && !named && word[d, i] ~ /^-(scheme|target|alltargets)$/) named = 1
    if (basename(word[d, i]) == "xcodebuild") tool = 1
    else if (!tool) continue
    else if (word[d, i] in takes_value) i++
    else if (word[d, i] ~ /^(build|test|archive|build-for-testing)$/) return "compile"
    else if (word[d, i] ~ /^(test-without-building|-exportArchive)$/) action = "reuse"
    else if (word[d, i] ~ /^(clean|installsrc|-list|-version|-help|-usage|-show(sdks|destinations|TestPlans|BuildSettings.*)|-resolvePackageDependencies)$/) named = -1
  }
  return (action == "" && named > 0) ? "compile" : action
}

function swift_action(d, first, last,    i) {
  if (word[d, first] !~ /^(build|test)$/) return ""
  for (i = first + 1; i <= last; i++) if (word[d, i] ~ /^(--show-bin-path|--help|-h)$/) return ""
  return "compile"
}

function found_build(action) {
  if (action == "") return
  if (turn_held == "") bare_build = 1
  if (turn_held == "sim" && action == "compile") block(SIM_COMPILES)
}

function resolve(text,    name) {
  name = text
  if (name !~ /^\$/) return text
  gsub(/[${}]/, "", name)
  return (name in assigned) ? assigned[name] : text
}

function boot(target) {
  if (!after_shutdown && boot_target == "") boot_target = (target == "" ? "?" : resolve(target))
}

function simctl_segment(d, first, last,    i, verb) {
  i = first
  while (i <= last && substr(word[d, i], 1, 1) == "-") i++
  verb = word[d, i]
  if (verb == "create" || verb == "clone") ask(NEW_SIMULATOR)
  else if (verb == "shutdown") after_shutdown = 1
  else if (verb == "boot") boot(i < last ? word[d, i + 1] : "")
  else if (verb == "bootstatus") {
    for (first = i + 1; first <= last; first++) if (word[d, first] == "-b") boot(word[d, i + 1])
  }
}

function argent_segment(d, first, last,    i, booting) {
  for (i = first; i <= last; i++) {
    if (word[d, i] == "boot-device") booting = 1
    else if (booting && word[d, i] == "--udid") boot(word[d, i + 1])
  }
}

function segment(d, first, last,    i, w, name, action, j, inner) {
  i = first
  while (i <= last) {
    w = word[d, i]
    if (quote[d, i]) break
    if (w ~ /^[A-Za-z_][A-Za-z0-9_]*=/) {
      assigned[substr(w, 1, index(w, "=") - 1)] = substr(w, index(w, "=") + 1)
      i++
      continue
    }
    if (w in skipword) { i++; continue }
    if (w in wrapper) {
      i++
      while (i <= last && !quote[d, i] && word[d, i] ~ /^(-.*|[0-9]+)$/) i++
      continue
    }
    break
  }
  if (i > last) return
  name = basename(word[d, i])
  if (name == "git") { git_segment(d, i + 1, last); return }
  if (name == "gh") { gh_segment(d, i + 1, last); return }
  if (name == "simctl") { simctl_segment(d, i + 1, last); return }
  if (name == "xcrun" && word[d, i + 1] == "simctl") { simctl_segment(d, i + 2, last); return }
  if (name == "argent") { argent_segment(d, i + 1, last); return }
  if (name == "xcrun" && word[d, i + 1] ~ /^(xcodebuild|swift)$/) name = word[d, ++i]
  if (name == "xcodebuild") {
    action = xcode_action(d, i, last)
    if (action == "compile") two_architectures(d, i + 1, last)
    found_build(action)
    return
  }
  if (name == "swift") { found_build(swift_action(d, i + 1, last)); return }
  if (name == "xcslot") { xcslot_segment(d, i + 1, last); return }
  if (name == "xctrace" && word[d, i + 1] == "record") block(RAW_TRACE)
  if (name == "xcrun" && word[d, i + 1] == "xctrace" && word[d, i + 2] == "record") block(RAW_TRACE)
  if (name == "turn.sh") { queued_segment(d, i + 1, last); return }
  if (name in shell) { shell_segment(d, i + 1, last); return }
  if (name == "eval") {
    inner = ""
    for (j = i + 1; j <= last; j++) inner = inner " " word[d, j]
    scan(inner, d + 1)
  }
}

function xcslot_segment(d, first, last) {
  while (first < last && word[d, first] !~ /^(xcodebuild|--)$/) first++
  segment(d, word[d, first] == "--" ? first + 1 : first, last)
}

function queued_segment(d, first, last,    j, outer) {
  for (j = first; j < last; j++) {
    if (word[d, j] != "--") continue
    outer = turn_held
    if (turn_held == "sim" && word[d, first] == "build") block(BUILD_INSIDE_SIM)
    if (turn_held != "build") turn_held = word[d, first]
    segment(d, j + 1, last)
    turn_held = outer
    return
  }
}

function two_architectures(d, first, last,    j, generic) {
  for (j = first; j <= last; j++) {
    if (word[d, j] ~ /generic\/platform=(iOS|watchOS|tvOS|visionOS) Simulator/) generic = 1
    if (word[d, j] ~ /^(ARCHS=|EXCLUDED_ARCHS|-arch$)/) return
  }
  if (generic) unlimited_architectures = 1
}

function shell_segment(d, first, last,    j, w) {
  for (j = first; j <= last; j++) {
    w = word[d, j]
    if (!quote[d, j] && w ~ /^-[a-zA-Z]*c[a-zA-Z]*$/) {
      if (j + 1 <= last) scan(word[d, j + 1], d + 1)
      return
    }
    if (!quote[d, j] && substr(w, 1, 1) != "-") {
      if (basename(w) == "turn.sh") queued_segment(d, j + 1, last)
      return
    }
  }
}

function git_segment(d, first, last,    i, w, verb) {
  i = first
  while (i <= last) {
    w = word[d, i]
    if (quote[d, i] || substr(w, 1, 1) != "-") break
    if (w == "-C" || w == "-c" || w == "--git-dir" || w == "--work-tree" || w == "--namespace" || w == "--config-env") i += 2
    else i++
  }
  if (i > last) return
  verb = word[d, i]
  i++
  if (verb == "commit" || verb == "c" || verb == "ci" || verb == "amend") commit_args(d, i, last)
  else if (verb == "push") push_args(d, i, last)
  else if (verb == "add") add_args(d, i, last)
  else if (verb == "pr" && i <= last && word[d, i] == "merge" && !quote[d, i]) owner_merge(d, i + 1, last)
  else if (verb == "stack" && i <= last && (word[d, i] == "merge" || word[d, i] == "land") && !quote[d, i]) owner_merge(d, i + 1, last)
}

function owner_merge(d, i, last) {
  for (; i <= last; i++) {
    if (!quote[d, i] && word[d, i] == "--dry") return
  }
  block(OWNER_MERGE)
}

function commit_args(d, i, last,    w, k, letter) {
  for (; i <= last; i++) {
    if (quote[d, i]) continue
    w = word[d, i]
    if (w == "--") return
    if (w == "--no-verify") block(NO_VERIFY)
    if (w == "--all") block(STAGE_PATHS)
    if (w ~ /^-[a-zA-Z]+$/) {
      for (k = 2; k <= length(w); k++) {
        letter = substr(w, k, 1)
        if (index("mFCcStu", letter) > 0) break
        if (letter == "n") block(NO_VERIFY)
        if (letter == "a") block(STAGE_PATHS)
      }
    }
  }
}

function push_args(d, i, last) {
  for (; i <= last; i++) {
    if (quote[d, i]) continue
    if (word[d, i] == "--no-verify") block(NO_VERIFY)
  }
}

function add_args(d, i, last,    w, flags_done) {
  flags_done = 0
  if ((word[d, i] == "-A" || word[d, i] == "--all") && word[d, i + 1] == "--" && i + 2 <= last) i += 2
  for (; i <= last; i++) {
    w = word[d, i]
    if (w == "." || w == "./") block(STAGE_PATHS)
    if (quote[d, i] || flags_done) continue
    if (w == "--") { flags_done = 1; continue }
    if (w == "--all") block(STAGE_PATHS)
    if (w ~ /^-[a-zA-Z]+$/ && w ~ /A/) block(STAGE_PATHS)
  }
}

function gh_segment(d, first, last,    i) {
  for (i = first; i < last; i++) {
    if (!quote[d, i] && !quote[d, i + 1] && word[d, i] == "pr" && word[d, i + 1] == "merge") block(NO_MERGE)
  }
}

BEGIN {
  split("then else elif do if while until ! { } function", skip_list, " ")
  for (k in skip_list) skipword[skip_list[k]] = 1
  split("env command builtin exec nohup nice sudo time", wrapper_list, " ")
  for (k in wrapper_list) wrapper[wrapper_list[k]] = 1
  split("sh bash zsh dash ksh", shell_list, " ")
  for (k in shell_list) shell[shell_list[k]] = 1
  split("-project -workspace -scheme -target -configuration -sdk -arch -destination -xcconfig -toolchain -testPlan -xctestrun -testProductsPath -derivedDataPath -archivePath -exportPath -exportOptionsPlist -resultBundlePath -resultStreamPath -clonedSourcePackagesDirPath -packageCachePath -only-testing -skip-testing -only-test-configuration -skip-test-configuration -test-enumeration-output-path -testLanguage -testRegion -localizationPath -exportLanguage -authenticationKeyPath -authenticationKeyID -authenticationKeyIssuerID --products-to", value_list, " ")
  for (k in value_list) takes_value[value_list[k]] = 1
  NO_VERIFY = "Blocked: --no-verify skips the thulolab hooks. Commit and push normally. When a check fails, fix the rows it prints (call the Skill tool with thulolab-guardrails)."
  STAGE_PATHS = "Blocked: stage explicit paths. Run git add path/a path/b, check git status --short, then git commit with no -a."
  OWNER_MERGE = "Blocked: git pr merge and git stack merge are the owner's commands. Print the exact command for the owner and stop; --dry previews are fine. See HANDBACK.md in thulolab-verify."
  PIPED_BUILD = "Blocked: a build piped into tail or head hides its exit code and shows nothing until it ends. Run xcodebuild ... > .logs/<name>.log 2>&1, check the exit code, then tail that file."
  RAW_TRACE = "Blocked: xctrace record leaves a raw file of up to 7 GB in the system temp folder each time. Pass the same arguments to .agents/skills/thulolab-verify/scripts/record-trace.sh (or the copy in ~/.agents/skills), which deletes it. See STORAGE.md in thulolab-verify."
  SIM_COMPILES = "Blocked: this compiles, and the sim turn does not keep two compiles apart. Take the build turn: turn.sh build <label> -- <command>. For tests, run build-for-testing under build, then test-without-building under sim. See TEST-RUNS.md in thulolab-verify."
  BUILD_INSIDE_SIM = "Blocked: this asks for the build turn inside the sim turn, and two sessions that do so can wait for each other for good. Take the build turn first: turn.sh build <label> -- turn.sh sim <label> -- <command>. See TEST-RUNS.md in thulolab-verify."
  NEW_SIMULATOR = "This creates a simulator. The house rule is to use one that already exists (xcrun simctl list devices available). Allow it only when none fits."
  NO_MERGE = "Blocked: merging is the owner's action. Hand the owner git pr merge <N> for a single PR, or git stack merge <top-branch> -y for a stack."
}

{
  if (waiting != "") {
    if (trim($0) == waiting) waiting = ""
    else if (into_script && $0 ~ /xctrace[ \t]+record[ \t]+-/) records_raw = 1
    next
  }
  name = heredoc_name($0)
  if (name != "") {
    waiting = name
    into_script = ($0 ~ /\.(sh|zsh|bash)|(^|[ \t;|&])(ba|z)?sh([ \t]|$)/)
  }
  whole = whole $0 "\n"
}

END {
  if (records_raw) block(RAW_TRACE)
  scan(whole, 1)
  if (boot_target != "") print "boot", boot_target
  if (unlimited_architectures) print "architectures"
  if (bare_build) print "build"
  if (question != "") print "ask", question
  exit 0
}
