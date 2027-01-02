import json
import sys
from functools import lru_cache
from pathlib import Path

here = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
kernel = here.parents[2] / "skills/growth/thulolab-seo/scripts/assurance/kernel"
sys.path[:0] = [str(kernel / "runtime"), str(kernel / "page-groups")]

import _dafny
import GroupChecker as checker
import GroupState as state

listed = _dafny.SeqWithoutIsStrInference


@lru_cache(maxsize=None)
def text(value):
    return listed(map(_dafny.CodePoint, value))


def texts(values):
    return listed([text(value) for value in values])


def scope(s):
    return state.Scope_Scope(text(s["path"]), text(s["key"]), s["deep"])


def group(g):
    return state.Group_Group(text(g["id"]), listed([scope(x) for x in g["scopes"]]), g["frozen"], text(g["opener"]), g["day"])


def approval(a):
    e = a["evidence"]
    evidence = state.Evidence_Evidence(e["indexed"], e["seen"], e["start"], e["end"], e["captured"])
    return state.Approval_Approval(text(a["group"]), texts(a["scopes"]), a["size"], a["previous"], a["day"], a["named"], evidence, a["version"])


def record(r):
    if r["kind"] == "missing":
        return state.Record_Missing()
    if r["kind"] == "corrupt":
        return state.Record_Corrupt()
    s = r["state"]
    return state.Record_Present(state.State_State(
        listed([group(g) for g in s["groups"]]),
        listed([state.Entry_Entry(text(e["group"]), text(e["identity"]), text(e["url"]), e["day"]) for e in s["entries"]]),
        texts(s["articles"]),
        listed([approval(a) for a in s["approvals"]]),
    ))


def request(q):
    return state.Request_Request(
        q["today"],
        texts(q["published"]),
        listed([state.Page_Page(text(p["url"]), texts(p["sources"])) for p in q["pages"]]),
        listed([state.Twin_Twin(text(one), text(other)) for one, other in q["twins"]]),
        q["recording"],
        state.Option_None() if q["earlier"] is None else state.Option_Some(listed([group(g) for g in q["earlier"]])),
    )


for line in sys.stdin:
    case = json.loads(line)
    verdict = checker.default__.Decide(case["limit"], record(case["record"]), request(case["request"]))
    print(json.dumps(None if verdict.is_Accepted else {"rule": type(verdict.rule).__name__.removeprefix("Rule_"), "at": verdict.at}))
