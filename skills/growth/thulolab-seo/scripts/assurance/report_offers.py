import re
from fractions import Fraction

from reading import Exact, flat, listed, ordinal, sealed
import ReportTypes as types
from report_days import parts_of

BASIS = {"CERTIFIED": types.Basis_Certified, "EVIDENCED": types.Basis_Evidenced, "TESTED": types.Basis_Tested, "JUDGED": types.Basis_Judged}
HOLE = re.compile(r"\{(\w+)\}")
MEASURED = {"retrieved": "fetched our pages", "cited": "linked to us", "named": "named us", "recommended": "recommended us"}
TITLE, IMPROVE, INTENT, WAIT, CAUSE, AGAIN = "test a new title", "improve the page", "find out what the searcher wants", "wait for more data", "look for the cause", "read it again"


def plain(value):
    found = Fraction(value if isinstance(value, Exact) else str(value))
    whole, rest = divmod(abs(round(found * 100)), 100)
    tail = f".{rest:02}".rstrip("0") if rest else ""
    return f"{'-' if found < 0 and (whole or rest) else ''}{whole:,}{tail}"


def many(kind, count, noun):
    return [cell(kind, plain(count)), types.Bit_Word(sealed(f" {noun}{'' if count == 1 else 's'}"))]


def cell(kind, text):
    return types.Bit_Cell(getattr(types, f"Kind_{kind}")(), sealed(flat(text)))


def amount(value):
    return cell("Amount", plain(value))


def money(millionths):
    whole, rest = divmod(millionths, 1000000)
    return cell("Price", f"USD {whole:,}.{f'{rest:06}'.rstrip('0').ljust(2, '0')}")


def day(text):
    return cell("Day", text[:10])


def page(url):
    return cell("Address", url)


def name(text):
    return cell("Name", text)


def bits(template, **cells):
    made = []
    for at, part in enumerate(HOLE.split(template)):
        if at % 2:
            held = cells[part]
            made += held if isinstance(held, list) else [held]
        elif part:
            made.append(types.Bit_Word(sealed(part)))
    return listed(made)


def read_at(day):
    return types.Option_None() if day is None else types.Option_Some(ordinal(day))


def offer(say, about, basis, line, subject=None, backs=(), due=None, live=False, read=None):
    when = types.Option_None() if due is None else types.Option_Some(types.Date_Date(ordinal(due[:10]), sealed(due[:10])))
    return types.Offer_Offer(sealed(say), sealed(flat(about)), BASIS[basis](), line, sealed(flat(subject or about)), listed(map(sealed, backs)), when, live, read_at(read))


def gap(line, then):
    return types.Gap_Gap(line, sealed(then))


def opportunities(list_, site):
    rule = {
        "review-title": ("{url} was shown often without a click, so it meets the rule for a title test.", TITLE),
        "improve-existing": ("{url} is close enough to the top to meet the rule for improving a page.", IMPROVE),
        "inspect-intent": ("{url} falls under the rule for checking what the searcher wants.", INTENT),
        "low-data": ("{url} has too little data for a decision.", WAIT),
    }
    for row in list_["pages"]:
        url = row["url"]
        yield offer("page", url, "EVIDENCED", bits("{url} had {shown} and {clicks} at average position {place}, from {start} to {end}.", url=page(url), shown=many("Amount", row["impressions"], "impression"), clicks=many("Amount", row["clicks"], "click"), place=amount(row["position"]), start=day(list_["start"]), end=day(list_["end"])))
        text, step = rule[row["action"]]
        yield offer("rule", url, "CERTIFIED", bits(text, url=page(url)), backs=[step])


def outlook(found, site):
    for row in found["results"]:
        about, years = row["series"], len(row["history"])
        if row["status"] == "insufficient":
            yield gap(bits("Searches for {series}: too few measured years to say whether they rise into {month}.", series=name(about), month=cell("Day", found["target"])), "Use dated evidence of our own, or make no seasonal claim.")
            continue
        yield offer("season", about, "CERTIFIED", bits("Searches for {series} went up by the house rule into {month} in {hits} of {years} measured years.", series=name(about), month=cell("Day", found["target"]), hits=cell("Part", plain(row["hits"])), years=cell("Whole", plain(years))), backs=["plan a seasonal article"] if row["status"] == "candidate" else ["leave the season out"])


def experiment(plan, site):
    span = plan["baseline"]
    yield offer("plan", plan["url"], "CERTIFIED", bits("A title test on {url} compares {start} to {end} with the weeks from {change}. It is read on {review}.", url=page(plan["url"]), start=day(span["start"]), end=day(span["end"]), change=day(plan["start"]), review=day(plan["review"])), backs=[TITLE, "read the title test"], due=plan["review"])


def uninspected(found):
    if found and found["pages"]:
        cells = dict(missed=cell("Part", plain(found["pages"])), all=many("Whole", found["of"], "released page"), never=cell("Part", plain(found["never"])), oldest=day(found["oldest"] or ""))
        yield gap(bits("Whether Google still lists {missed} of {all} is open. They were not inspected in the last run, and {never} of them never were." + (" The oldest reading is of {oldest}." if found["oldest"] else ""), **cells), "Inspect more pages in each run.")


def index_signals(signals, then):
    why = {"no-reading": "nobody read it", "partial": "it was not read in full", "unlike": "the readings cover other dates or filters", "old-period": "the reading is too old", "too-small": "there is too little to compare", "hidden": "new or removed pages could hide a loss", "disagree": "the counts do not agree"}
    what = {"indexed": "the count of indexed pages", "inspected": "the inspected pages", "clicks": "clicks", "impressions": "impressions"}
    for key, signal in signals.items():
        if signal["status"] == "UNKNOWN":
            yield gap(bits(f"Google index, {what[key]}: {why[signal['reason']]}."), then)


def index_loss(found, site):
    verdict = {
        "investigate-site": ("so many pages or visits are gone that the whole site needs a look", CAUSE),
        "investigate-pages": ("some pages left the index and need a look", CAUSE),
        "UNKNOWN": ("the readings do not settle whether pages left the index", AGAIN),
        "steady": ("nothing went down past a limit", "compare again on the next date"),
    }
    step = {"investigate": ("was in the index and is not now", CAUSE), "wait": ("is new and not in the index yet", "link it and wait"), "fix-page": ("is not in the index, while the site is steady", IMPROVE), "site-first": ("is not in the index, and the site comes first", CAUSE), "find-history": ("is not in the index, and no earlier reading exists", "find its history"), "read-again": ("could not be read", AGAIN)}
    text, then = verdict[found["verdict"]]
    yield offer("verdict", site, "CERTIFIED", bits("Between {before} and {now}, " + text + ".", before=day(found["baseline"]), now=day(found["current"])), backs=[then], due=found["recheck"])
    for row in found["pages"]:
        if row["step"] in step:
            text, then = step[row["step"]]
            yield offer("page", row["url"], "CERTIFIED", bits("{url} " + text + ", read on {now}.", url=page(row["url"]), now=day(found["current"])), backs=[then], due=found["recheck"])
    yield from index_signals(found["signals"], "Fetch what is missing and compare again. Do not report it as steady.")


def quote(found, site):
    yes = found["approval"]
    yield offer("cost", found["lookup"], "CERTIFIED", bits("The lookup {lookup} from {provider} costs at most {total}. {who} agreed to {agreed} on {on}.", lookup=name(found["lookup"]), provider=name(found["provider"]), total=money(found["total"]), who=name(yes["by"]), agreed=money(yes["total"]), on=day(yes["on"])), backs=["run the lookup"])


def spending(told, site):
    yield offer("total", site, "CERTIFIED", bits("In the weeks before {on}, paid questions to assistants cost {charged}, with {held} on hold and a limit of {cap}.", on=day(told["clock"]), charged=money(told["charged"]), held=money(told["held"]), cap=money(told["cap"])), backs=["settle the open bills"] if told["open"] else [])
    if told["open"]:
        yield gap(bits("The bill of {asks} is open.", asks=many("Amount", len(told["open"]), "paid question")), "Settle each bill before anything else is paid.")


def keywords(found, site):
    phrase = {"improve-existing": IMPROVE, "merge-existing": "merge the pages", "create-article": "write an article", "create-product-page": "build a product page", "create-tool": "build a tool", "defer": WAIT, "reject": "leave it out"}
    for group in found["groups"]:
        need_, served = group["need"], group["served"]
        pages = served.get("pages") if isinstance(served, dict) else None
        if group["decision"] == "unknown":
            yield gap(bits("The search \"{need}\" has no decision yet.", need=name(need_)), "Collect what the record lacks, then decide.")
            continue
        text = phrase[group["decision"]]
        yield offer("decision", group["id"], "CERTIFIED", bits("For the search \"{need}\", judged by {who} on {on}, the keyword rule says: " + text + ".", need=name(need_), who=name(found["judge"]["by"]), on=day(found["judge"]["on"])), subject=group["page"] or (pages or [need_])[0], backs=[text], due=group["review"])


def brief(found, site):
    new = found["page"] == "new"
    yield offer("page", found["url"], "JUDGED", bits("{who} judged the brief for {url} useful on {on}.", who=name(found["judge"]["by"]), url=page(found["url"]), on=day(found["judge"]["on"])), backs=["build a product page" if new else IMPROVE], due=found["review"])


def schedule(plan, site):
    for row in plan["dates"]:
        yield offer("date", row["path"], "CERTIFIED", bits("{path} is planned for {on}.", path=page(row["path"]), on=day(row["published"])), backs=["publish on the planned day"], due=row["published"])


def traffic(say, lead, told, origin, read):
    spans, then = told["windows"], {key: told[key]["comparison"].get("previous") for key in ("clicks", "impressions")}
    now = {key: told[key]["value"] for key in then}
    if None in now.values():
        yield gap(bits(lead + " a number of clicks or impressions that is not known, from {start} to {end}.", start=day(spans["current"]["start"]), end=day(spans["current"]["end"])), "Collect it and run the scorecard again.")
        return
    known = None not in then.values()
    counts = {f"{key}{when}": many(kind if known else "Amount", held[key], key[:-1]) for when, kind, held in (("", "Now", now), ("_then", "Before", then)) for key in now if held[key] is not None}
    days = {f"{edge}{when}": day(spans[period][edge]) for when, period in (("", "current"), ("_then", "previous")) for edge in ("start", "end") if spans.get(period)}
    line = lead + " {clicks} and {impressions} from {start} to {end}" + (", against {clicks_then} and {impressions_then} from {start_then} to {end_then}." if known else ".")
    yield offer(say, origin, "EVIDENCED", bits(line, **counts, **days), read=read)


def failed_check(task):
    first, *rest = task["members"][0].split("|")
    check = name(rest[0] if first == "external" else first)
    if task["routes"]:
        return "the check {check} fails on {pages}", dict(check=check, pages=many("Amount", len(task["routes"]), "page"))
    return "the check {check} fails for the site as a whole", dict(check=check)


def index_task(task, verdict):
    if task["members"]:
        return "{pages} left Google's index, read on", dict(pages=many("Amount", len(task["members"]), "page"))
    if verdict == "investigate-site":
        return "figures of Google's index or of Google Search went down past a limit, read on", {}
    return "pages that were in Google's index were not read, tried on", {}


def task_told(task, report, days):
    if task["kind"] == "index-loss":
        verdict = report["watch"]["answer"]["verdict"]
        both = verdict == "investigate-site" and not task["members"] and "search" in days
        return *index_task(task, verdict), min(days["index"], days["search"]) if both else days["index"]
    line, cells = failed_check(task)
    return (line + ", answered on", cells, days["answers"]) if task["kind"] == "wrong-fact" else (line + ", tested on", cells, days["gate"])


def scorecard(report, site):
    origin, days = report["origin"], parts_of(report)
    for key, told in report["categories"].items():
        if told["value"] is not None:
            yield offer("score", key, "CERTIFIED", bits("The {part} score is {value} points in the run of {on}.", part=name(key), value=amount(told["value"]), on=day(report["clock"])), subject=origin, read=days["gate"])
    if report["search"]:
        yield from traffic("search", "Google Search brought", report["search"], origin, days["search"])
    if report["ai"] and not report["ai"].get("withheld"):
        yield from traffic("google-ai", "Of the search figures, Google AI answers brought", report["ai"], origin, days["ai"])
    for task in report["tasks"]:
        line, cells, read = task_told(task, report, days)
        yield offer("task", task["id"], "CERTIFIED", bits("Task {id} is open in the run of {on}: " + line + " {read}.", id=name(task["id"]), on=day(report["clock"]), read=day(read), **cells), backs=["clear the task"], read=read)
    sources = {"gate": "the build check", "search": "search figures", "ai": "Google AI figures", "brand": "the brand split", "index": "index status", "links": "linking sites", "answers": "recorded answers"}
    for found in report["gaps"]:
        yield gap(bits(f"The scorecard has no complete reading of {sources[found['source']]}."), "Collect it and run the scorecard again.")
    if report.get("watch"):
        yield from index_signals(report["watch"]["answer"]["signals"], "Inspect the pages again, or read the count by hand.")
        yield from uninspected(report["watch"]["gap"])


def public_pages(release, site):
    made, shown = release["build"], [one for one in release["pages"] if not one["hidden"]]
    yield offer("build", site, "CERTIFIED", bits("The build of commit {commit} holds {pages}, and search engines may read {open} of them.", commit=name(made["commit"][:12]), pages=many("Whole", len(release["pages"]), "page"), open=cell("Part", plain(len(shown)))), backs=["release the build"])


def answer_audit(found, site):
    span = dict(start=day(found["first"]), end=day(found["last"]))
    basis = lambda measure: "EVIDENCED" if measure in ("retrieved", "cited") else "JUDGED"
    worded = {one["id"]: one["prompt"] for one in found["prompts"]}
    for row in found["totals"]:
        known, about = row["yes"] + row["no"], f"{row['engine']} {row['measure']}"
        asked = known + row["unknown"]
        if row["panel"] != "unbranded":
            continue
        if known:
            yield offer("total", about, basis(row["measure"]), bits("{engine} " + MEASURED[row["measure"]] + " in {yes} of {known} answers that could be read for this, to questions that do not name us, from {start} to {end}.", engine=name(row["engine"]), yes=cell("Part", plain(row["yes"])), known=cell("Whole", plain(known)), **span), subject=row["engine"])
        if row["unknown"]:
            yield gap(bits("Whether {engine} " + MEASURED[row["measure"]] + " is open for {unread} of {asked} answers.", engine=name(row["engine"]), unread=cell("Part", plain(row["unknown"])), asked=cell("Whole", plain(asked))), "Capture those answers again with their sources.")
    for engine in dict.fromkeys(one["engine"] for one in found["unanswered"]):
        silent = [one["prompt"] for one in found["unanswered"] if one["engine"] == engine]
        for prompt in (one for one in silent if one in found["terms"]["buyers"]):
            yield gap(bits("{engine} gave no first answer to the buyer question \"{prompt}\", so whether it recommends us there is unknown.", engine=name(engine), prompt=name(worded[prompt])), "Ask that question, or write down why it cannot be asked.")
        rest = [one for one in silent if one not in found["terms"]["buyers"]]
        if rest:
            yield gap(bits("{engine} gave no first answer to these other questions: {prompts}.", engine=name(engine), prompts=name(", ".join(rest))), "Ask them, or write down why they cannot be asked.")
    for engine, prompt, why in dict.fromkeys((one["engine"], one["prompt"], one["why"]) for one in found["open"]):
        said = "was not judged" if why == "not judged" else "did not recommend us in a repeat, and no first answer shows that loss"
        yield gap(bits("The answer of {engine} to \"{prompt}\" " + said + ".", engine=name(engine), prompt=name(worded[prompt])), "Read that answer again, or ask the question again.")
    for one in found["due"]:
        yield gap(bits("Whether the fix {fix} worked is open until its questions are asked again on {start}.", fix=name(one["fix"]), start=day(one["day"])), "Ask them again on that day.")
    for change in found["changes"]:
        if change["refused"]:
            yield gap(bits("The answers of {engine} cannot be compared with {since}, because the {what} changed.", engine=name(change["engine"]), since=name(found["since"]), what=name(change["refused"])), "Ask the same questions in the same way next time.")
        for move in change["moves"]:
            if move["joint"]:
                about = f"{change['engine']} {move['measure']}"
                yield offer("change", about, basis(move["measure"]), bits("{engine} " + MEASURED[move["measure"]] + " in {now} of {joint} answers that can be compared, and in {before} of them in {since}.", engine=name(change["engine"]), now=[cell("Now", plain(move["after"]))], joint=cell("Whole", plain(move["joint"])), before=cell("Before", plain(move["before"])), since=name(found["since"])), subject=change["engine"])
    for lost in found["lost"]:
        text = worded[lost["prompt"]]
        yield offer("question", f"{lost['engine']} {lost['prompt']}", "JUDGED", bits("{engine} answered \"{prompt}\" without recommending us.", engine=name(lost["engine"]), prompt=name(text)), subject=text, backs=["win the question back", "leave it out"])


def lifecycle(report, site):
    url, states = report["url"], {one["rung"]: one for one in report["rungs"]}
    waiting = next((one for one in report["rungs"] if one["state"] not in ("done", "out-of-scope")), None)
    told = "{url} has reached this rung: {reached}." if report["reached"] else "{url} has reached no rung yet."
    yield offer("rung", url, "CERTIFIED", bits(told, url=page(url), reached=name(report["reached"] or "none")), backs=["take the next rung"] if waiting else [], due=waiting and waiting["due"], live=states["deployed"]["state"] == "done")
    if report["citations"]:
        cites = report["citations"]
        known = cites["answers"] - cites["unread"]
        if known:
            yield offer("citations", url, "EVIDENCED", bits("After the release of {url}, {cited} of {known} answers whose links could be read linked to the site.", url=page(url), cited=cell("Part", plain(cites["cited"])), known=cell("Whole", plain(known))))
        if cites["unread"]:
            yield gap(bits("Whether an answer linked to the site after the release of {url} is open for {unread} of {answers} answers.", url=page(url), unread=cell("Part", plain(cites["unread"])), answers=cell("Whole", plain(cites["answers"]))), "Capture those answers again with their sources.")
    for one in report["outOfScope"]:
        yield gap(bits("For {url}, nobody checks the rung {rung}. Reason given: {reason}.", url=page(url), rung=name(one["rung"]), reason=name(one["reason"].rstrip("."))), "Get access, or keep it out of every claim.")


def article(verdict, site):
    url = verdict["url"]
    yield offer("verdict", url, "JUDGED", bits("{url} was read by {readers} in the last of {rounds}. The editor gave it {score} points.", url=page(url), readers=many("Amount", len(verdict["readBy"]), "reader"), rounds=many("Amount", verdict["rounds"], "round"), score=amount(verdict["editor"]["score"])), backs=["decide on publishing"])


OFFERS = {
    "opportunities": ("opportunities.json", opportunities),
    "outlook": ("outlook.json", outlook),
    "experiment": ("experiment.json", experiment),
    "index-loss": ("index-loss.json", index_loss),
    "quote": ("quote.json", quote),
    "spending": ("spending.json", spending),
    "keywords": ("decisions.json", keywords),
    "brief": ("brief.json", brief),
    "schedule": ("release-plan.json", schedule),
    "scorecard": ("report.json", scorecard),
    "public-pages": ("release.json", public_pages),
    "answer-audit": ("answer-audit.json", answer_audit),
    "lifecycle": ("lifecycle.json", lifecycle),
    "article": ("verdict.json", article),
}


def offers_of(kind, found, site, day=None):
    made = list(OFFERS[kind][1](found, site))
    return [one if one.read.is_Some else one._replace(read=read_at(day)) for one in made if isinstance(one, types.Offer_Offer)], [one for one in made if isinstance(one, types.Gap_Gap)]
