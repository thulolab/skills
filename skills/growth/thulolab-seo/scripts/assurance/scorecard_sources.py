from reading import listed, moment, need, ordinal
from scorecard_values import count, grouped, option, real
import LinkPolicy as links
import PagePolicy as moved
import ScorecardBoard as parts
import SourcePolicy as sources

PERIODS = ("current", "previous")
KEYS = ("clicks", "impressions")
MARKS = {"good": links.Mark_Good, "ok": links.Mark_Okay, "bad": links.Mark_Bad, "unrated": links.Mark_Unrated}
DAY = 86400000


def pair(row):
    return sources.Pair_Pair(*(option(count, row[key]) for key in KEYS))


def period(rows, name):
    window, days, pages = rows["windows"][name], rows["days"][name], rows["pages"][name]
    cut = any(rows[part][name]["truncated"] for part in ("pages", "queries") if rows.get(part) and rows[part][name])
    return sources.Period_Period(
        sources.Window_Window(ordinal(window["start"]), ordinal(window["end"])),
        pair(rows["totals"][name]),
        option(lambda found: listed(sources.Day_Day(ordinal(day["date"]), pair(day)) for day in found["rows"]), days),
        option(lambda found: listed(pair(row) for row in found["rows"]), pages),
        bool(cut),
    )


def delta(told):
    return sources.Delta_Delta(option(count, told["value"]), option(real, told.get("relative")))


def moves(told):
    return listed(moved.Move_Move(key, count(change)) for key, change in told)


def table(pages, names):
    row = lambda key, told: moved.Row_Row(names[key], *(option(pair, told[name]) for name in PERIODS))
    listing = lambda part: moves((names[entry["page"]], entry["change"]) for entry in pages[part])
    return moved.Pages_Pages(listed(row(key, told) for key, told in pages["rows"].items()), listing("gains"), listing("losses"), listed(names[entry["page"]] for entry in pages["unproved"]))


def feeds(name, envelopes, report, names):
    told = report[name]
    if told is None:
        return option(None, None)
    envelope = envelopes[name]
    rows = envelope["rows"]
    need(told["windows"] == rows["windows"], f"the {name} figures name other dates than the run")
    figures = sources.Figures_Figures(pair({key: told[key]["value"] for key in KEYS}), option(real, told["ctr"]["value"]), *(delta(told[key]["comparison"]) for key in KEYS), option(real, told["ctr"]["comparison"]["value"]))
    feed = sources.Feed_Feed(*(period(rows, at) for at in PERIODS), envelope["status"] == "complete")
    return option(lambda part: part, parts.Part_Part(feed, figures, option(lambda pages: table(pages, names), told["pages"]), bool(told.get("withheld"))))


def splits(envelopes, report):
    brand = report["brand"]
    if brand is None:
        return []
    search, rows = envelopes["search"]["rows"], envelopes["brand"]["rows"]
    made = []
    for key in KEYS:
        for name in PERIODS:
            told = brand[key][name]
            if told is None:
                continue
            if brand["method"].startswith("aliases"):
                source = sources.Classes_Named(sum(count(row[key]) for row in search["queries"][name]["rows"]))
            else:
                classes = rows[brand["method"]][name]
                source = sources.Classes_Measured(*(option(count, classes[part][key]) for part in ("branded", "other")))
            counts = (option(count, told[part]) for part in ("total", "branded", "other", "unknown"))
            made.append(parts.Piece_Piece(option(count, search["totals"][name][key]), source, sources.Split_Split(*counts, option(real, told["share"]), option(real, told["coverage"]))))
    return made


def under(url, prefix):
    return url == prefix or (url.startswith(prefix) and (prefix[-1:] in ("/", "?", "#") or url[len(prefix)] in "/?#"))


def standing(told):
    if told["status"] == "rated":
        return links.Standing_Rated(MARKS[told["rating"]]())
    return {"tenant-rated": links.Standing_TenantRated, "pending": links.Standing_Pending}[told["status"]]()


def rated(envelopes, report, config, clock, names):
    if report["links"] is None:
        return []
    rows, now = envelopes["links"]["rows"], moment(clock)
    shared_hosts = config["links"]["sharedHosts"]

    def shared(domain):
        return any(host == known or (host.endswith("." + known) and not domain["domain"].endswith("." + known)) for host in domain["hosts"] for known in shared_hosts)

    def rating(entry):
        return links.Rating_Rating(MARKS[entry["rating"]](), moment(entry["date"]), (now - moment(entry["date"])) // DAY, option(names.__getitem__, entry.get("fingerprint") or None))

    def scoped(entry):
        scope = entry["scope"]
        kind = next(part for part in ("domain", "host", "source") if scope.get(part))
        return (kind, None if kind == "source" else scope[kind]), (scope[kind], rating(entry))

    by_scope = grouped(map(scoped, rows["ratings"]))

    def domain(entry):
        own = lambda key: listed(made for _, made in by_scope.get(key, []))
        places = by_scope.get(("source", None), [])
        return links.Domain_Domain(shared(entry), len(entry["hosts"]), names[entry["fingerprint"]], own(("domain", entry["domain"])), own(("host", entry["hosts"][0])) if len(entry["hosts"]) == 1 else listed([]), listed(listed(made for prefix, made in places if under(url, prefix)) for url in entry["sources"]))

    def provider(source, told):
        need(source["provider"] == told["provider"] and [entry["domain"] for entry in source["domains"]] == [entry["domain"] for entry in told["domains"]], "the link report names other domains than the sample")
        at = {entry["domain"]: index for index, entry in enumerate(source["domains"])}
        summary = links.Summary_Summary(*(count(told[key]) for key in ("sampled", "reviewed", "good", "ok", "bad", "pending")), option(real, told["quality"]["value"]))
        return parts.Provider_Provider(listed(map(domain, source["domains"])), listed(map(standing, told["domains"])), summary, listed(at.get(entry["domain"], -1) for entry in told["queue"]))

    need(len(rows["providers"]) == len(report["links"]["providers"]), "the link report names other providers than the run")
    return [provider(source, told) for source, told in zip(rows["providers"], report["links"]["providers"])]


def coverage(envelopes, report, config, clock):
    wanted = {"gate", "index", *(("search", "ai") if config["search"] else ()), *(("brand",) if config["search"] and config["brand"] else ()), *(name for name in ("links", "answers") if config[name])}
    limits = {**dict.fromkeys(("search", "ai", "brand", "index"), config["freshness"]["search"]), **{name: config["freshness"][name] for name in ("links", "answers")}}
    stated = {entry["source"]: entry["status"] for entry in report["sources"]}
    named = {entry["source"] for entry in report["gaps"]}
    need(set(stated) == set(envelopes), "the report names other sources than the run")
    made = []
    for name in sorted(wanted - {"index"} | set(stated)):
        entry = envelopes.get(name)
        seen = entry and entry["observedAt"]
        age = -((moment(seen) - moment(clock)) // DAY) if seen else 0
        made.append(sources.Source_Source(name in wanted, bool(entry) and entry["status"] == "complete", age, option(count, limits.get(name)), stated.get(name) == "complete", name in named))
    return made
