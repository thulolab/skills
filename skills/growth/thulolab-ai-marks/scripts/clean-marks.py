#!/usr/bin/env python3
import argparse
import base64
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.request

SERVICE_URL = os.environ.get("WATERMARKS_SERVICE_URL", "http://127.0.0.1:8765").rstrip("/")
API_KEY = os.environ.get("WATERMARKS_SERVER_API_KEY", "")
EDIT_TOOLS = {"Write", "Edit", "MultiEdit", "NotebookEdit"}
IMAGE_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp", ".heic", ".avif", ".gif", ".tif", ".tiff"}
VIDEO_EXTENSIONS = {".mp4", ".mov", ".m4v"}
AUDIO_EXTENSIONS = {".m4a", ".mp3", ".wav", ".flac"}
PDF_EXTENSIONS = {".pdf"}
MEDIA_EXTENSIONS = IMAGE_EXTENSIONS | VIDEO_EXTENSIONS | AUDIO_EXTENSIONS | PDF_EXTENSIONS
SKIP_DIRECTORIES = {".git", ".build", "node_modules", "build", "Pods", "DerivedData"}
BYTE_MARKERS = (b"caBX", b"jumb", b"c2pa", b"c2ma", b"cai:")
GENERATOR_TAG = re.compile(
    r"c2pa|jumbf|contentcredentials|software|creatortool|generator|producer|creator|parameters|prompt|"
    r"digitalsourcetype|historysoftwareagent|author|comment|credit|history|claim",
    re.I,
)
IGNORED_GROUPS = {"System", "File", "ExifTool", "Composite", "ICC_Profile", "ICC-header", "ICC-meta"}
MAX_SERVICE_BYTES = 100 * 1024 * 1024
CONFIG_RELATIVE_PATH = os.path.join(".claude", "clean-marks.json")


def project_dir(payload_cwd=None):
    return os.environ.get("CLAUDE_PROJECT_DIR") or payload_cwd or os.getcwd()


def configured_directories(root):
    raw = os.environ.get("THULOLAB_MARKS_DIRS")
    if raw:
        return [d for d in raw.split(":") if d]
    path = os.path.join(root, CONFIG_RELATIVE_PATH)
    try:
        with open(path) as handle:
            return list(json.load(handle).get("dirs", []))
    except (OSError, ValueError, AttributeError):
        return []


def is_inside(path, directory):
    root = os.path.realpath(directory)
    target = os.path.realpath(path)
    return target == root or target.startswith(root + os.sep)


def watched(path, root, directories):
    if os.path.splitext(path)[1].lower() not in MEDIA_EXTENSIONS:
        return False
    return any(is_inside(path, os.path.join(root, d)) for d in directories)


def exiftool_tags(path):
    result = subprocess.run(["exiftool", "-j", "-a", "-G1", path], capture_output=True, text=True)
    if result.returncode:
        return None
    try:
        record = json.loads(result.stdout)[0]
    except (ValueError, IndexError):
        return None
    return {key: value for key, value in record.items() if key != "SourceFile"}


def residue(path):
    found = []
    tags = exiftool_tags(path)
    if tags is None:
        found.append("exiftool could not read the file")
        tags = {}
    for name in tags:
        group, _, tag = name.partition(":")
        if group in IGNORED_GROUPS:
            continue
        if GENERATOR_TAG.search(tag) or GENERATOR_TAG.search(group):
            found.append(name)
    with open(path, "rb") as handle:
        head = handle.read(8 * 1024 * 1024)
    found += ["bytes:" + m.decode() for m in BYTE_MARKERS if m in head]
    return found


def dimensions(path):
    if os.path.splitext(path)[1].lower() not in IMAGE_EXTENSIONS:
        return None
    tags = exiftool_tags(path) or {}
    width = next((v for k, v in tags.items() if k.endswith(":ImageWidth")), None)
    height = next((v for k, v in tags.items() if k.endswith(":ImageHeight")), None)
    return (width, height) if width and height else None


def service_clean(path):
    with open(path, "rb") as handle:
        body = json.dumps({"file": base64.b64encode(handle.read()).decode(), "name": os.path.basename(path)}).encode()
    headers = {"Content-Type": "application/json"}
    if API_KEY:
        headers["Authorization"] = "Bearer " + API_KEY
    request = urllib.request.Request(SERVICE_URL + "/clean", body, headers)
    try:
        with urllib.request.urlopen(request, timeout=180) as response:
            data = json.load(response)
    except (OSError, ValueError):
        return None
    if not data.get("ok") or not data.get("cleaned"):
        return None
    return base64.b64decode(data["cleaned"])


def replace_with_bytes(path, data):
    handle, temporary = tempfile.mkstemp(dir=os.path.dirname(path) or ".", suffix=os.path.splitext(path)[1])
    try:
        with os.fdopen(handle, "wb") as out:
            out.write(data)
        shutil.copymode(path, temporary)
        os.replace(temporary, path)
    finally:
        if os.path.exists(temporary):
            os.unlink(temporary)


def exiftool_strip(path):
    if not shutil.which("exiftool"):
        return False
    result = subprocess.run(
        ["exiftool", "-all=", "-tagsfromfile", "@", "-icc_profile", "-overwrite_original", path],
        capture_output=True,
    )
    if path.lower().endswith(".pdf") and shutil.which("qpdf"):
        rewritten = path + ".qpdf"
        done = subprocess.run(["qpdf", "--linearize", path, rewritten], capture_output=True)
        if done.returncode in (0, 3) and os.path.exists(rewritten):
            os.replace(rewritten, path)
    return result.returncode == 0


def sips_reencode(path):
    if not path.lower().endswith(".png") or not shutil.which("sips"):
        return False
    rewritten = path + ".sips.png"
    result = subprocess.run(
        ["sips", "-s", "format", "png", "-s", "formatOptions", "best", path, "--out", rewritten],
        capture_output=True,
    )
    if result.returncode or not os.path.exists(rewritten):
        return False
    os.replace(rewritten, path)
    return True


def clean_file(path):
    with open(path, "rb") as handle:
        original = handle.read()
    before = residue(path)
    if not before:
        return {"path": path, "status": "already-clean", "before": [], "after": []}
    size_before = dimensions(path)
    attempts = []
    if len(original) <= MAX_SERVICE_BYTES:
        attempts.append(("service", lambda: service_clean_into(path)))
    attempts.append(("exiftool", lambda: exiftool_strip(path)))
    attempts.append(("sips", lambda: sips_reencode(path)))
    after = before
    method = None
    for name, action in attempts:
        if not action():
            continue
        after = residue(path)
        method = name
        if not after:
            break
    size_after = dimensions(path)
    if size_before != size_after:
        replace_with_bytes(path, original)
        return {"path": path, "status": "restored-dimensions-changed", "before": before, "after": before}
    status = "cleaned" if not after else "residue-remains"
    return {"path": path, "status": status, "method": method, "before": before, "after": after}


def service_clean_into(path):
    data = service_clean(path)
    if data is None:
        return False
    replace_with_bytes(path, data)
    return True


def scan(directories):
    for directory in directories:
        for current, names, files in os.walk(directory):
            names[:] = [n for n in names if n not in SKIP_DIRECTORIES]
            for name in files:
                if os.path.splitext(name)[1].lower() in MEDIA_EXTENSIONS:
                    yield os.path.join(current, name)


def run_hook():
    try:
        payload = json.load(sys.stdin)
        if payload.get("tool_name") not in EDIT_TOOLS:
            return
        file_path = (payload.get("tool_input") or {}).get("file_path")
        if not isinstance(file_path, str) or not file_path:
            return
        root = project_dir(payload.get("cwd"))
        absolute = file_path if os.path.isabs(file_path) else os.path.join(root, file_path)
        if not os.path.isfile(absolute) or not watched(absolute, root, configured_directories(root)):
            return
        result = clean_file(absolute)
    except Exception:
        return
    if result["status"] in {"residue-remains", "restored-dimensions-changed"}:
        message = "%s: %s. Remaining: %s" % (result["path"], result["status"], ", ".join(result["after"]) or "none")
        print(json.dumps({"hookSpecificOutput": {"hookEventName": "PostToolUse", "additionalContext": message}}))


def run_cli(args):
    root = project_dir()
    targets = list(args.paths)
    if args.scan:
        targets += list(scan(args.scan))
    failed = False
    for path in targets:
        if not os.path.isfile(path) or os.path.splitext(path)[1].lower() not in MEDIA_EXTENSIONS:
            print("skipped\t" + path)
            continue
        result = clean_file(path)
        print("%s\t%s\t%s\t%s" % (result["status"], path, result.get("method") or "none", ",".join(result["after"])))
        failed = failed or result["status"] in {"residue-remains", "restored-dimensions-changed"}
    return 1 if failed else 0


def main():
    if "--hook" in sys.argv[1:]:
        run_hook()
        return 0
    parser = argparse.ArgumentParser()
    parser.add_argument("paths", nargs="*")
    parser.add_argument("--scan", nargs="+")
    return run_cli(parser.parse_args())


if __name__ == "__main__":
    sys.exit(main())
