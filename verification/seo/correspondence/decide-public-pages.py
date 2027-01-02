import json
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path[:0] = [*sys.argv[1:], str(Path(__file__).resolve().parents[3] / "skills/growth/thulolab-seo/scripts/assurance")]

import PublicChecker
import PublicPolicy
import PublicSite
import public_pages

assert all(Path(module.__file__).parent in map(Path, sys.argv[1:]) for module in (PublicChecker, PublicPolicy, PublicSite)), "the rules were not read from the given folder"
for line in sys.stdin:
    case = json.loads(line)
    print(json.dumps(public_pages.decide(case["policy"], case["release"])))
