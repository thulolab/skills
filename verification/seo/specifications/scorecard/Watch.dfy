include "../index-loss/Checker.dfy"
include "Work.dfy"

module WatchPolicy {
  import opened WorkPolicy
  import R = IndexLossReadings
  import S = IndexLossSignals
  import A = IndexLossAnswers
  import P = IndexLossPolicy

  datatype Seen = Seen(day: int, whole: bool, pages: map<string, R.State>)
  datatype Job = Job(verdict: A.Verdict, reasons: seq<R.Option<S.Reason>>)
  datatype Page = Page(known: bool, url: string, since: int, told: seq<Fate>, kept: R.Option<int>)
  datatype Known = Known(read: int, indexed: R.Option<int>)
  datatype Gap = Gap(all: int, pages: int, never: int, oldest: R.Option<int>)
  datatype Watch = Watch(
    site: string, day: int, asOf: int, stored: seq<Seen>, now: R.Option<Seen>, removed: set<string>,
    earlier: R.Option<R.Traffic>, later: R.Option<R.Traffic>, told: A.Report,
    waiting: seq<Page>, listed: set<string>, job: R.Option<Job>, next: seq<Seen>,
    seen: map<string, Known>, after: map<string, Known>, released: R.Option<set<string>>, gap: R.Option<Gap>)

  const Measure := "URL Inspection"

  function Latest(stored: seq<Seen>, day: int, whole: bool): R.Option<Seen> {
    if |stored| == 0 then R.None
    else
      var rest, last := Latest(stored[..|stored| - 1], day, whole), stored[|stored| - 1];
      if last.day < day && (whole ==> last.whole) && (rest.None? || rest.value.day <= last.day) then R.Some(last) else rest
  }

  function Baseline(stored: seq<Seen>, day: int): R.Option<Seen> {
    var sound := Latest(stored, day, true);
    if sound.Some? then sound else Latest(stored, day, false)
  }

  function SampleOf(seen: R.Option<Seen>): R.Option<R.Sample> {
    if seen.None? then R.None else R.Some(R.Sample(Measure, map url | url in seen.value.pages :: R.Reading(seen.value.pages[url], R.None)))
  }

  function RequestOf(w: Watch): R.Request {
    var base := Baseline(w.stored, w.day);
    var before := R.Snapshot(w.site, if base.Some? then base.value.day else w.day - 1, R.None, SampleOf(base), w.earlier);
    var now := R.Snapshot(w.site, w.day, R.None, SampleOf(w.now), w.later);
    R.Request(w.site, w.asOf, R.Facts(before, now, map url | url in w.removed :: w.day), [], R.None)
  }

  predicate ReportFits(w: Watch) {
    var q := RequestOf(w);
    P.Valid(q) && w.told == P.Decide(q)
  }

  function StateNow(w: Watch, url: string): R.State {
    if w.now.Some? && url in w.now.value.pages then w.now.value.pages[url] else R.NotRead
  }

  function FateNow(w: Watch, url: string): Fate {
    if url in w.removed then Superseded
    else match StateNow(w, url)
      case Indexed => Closed
      case NotRead => Carried
      case _ => Open
  }

  function OpenPages(w: Watch): set<string> {
    P.LostPages(RequestOf(w).facts) + (set i | 0 <= i < |w.waiting| && FateNow(w, w.waiting[i].url) == Open :: w.waiting[i].url)
    + (set url | url in w.seen && w.seen[url].indexed.Some? && FateNow(w, url) == Open)
  }

  function Unseen(w: Watch): set<string>
    requires w.released.Some?
  {
    set url | url in w.released.value && StateNow(w, url) == R.NotRead
  }

  predicate GapFits(w: Watch) {
    if w.released.None? then w.gap.None?
    else
      var unseen := Unseen(w);
      w.gap.Some? && w.gap.value.all == |w.released.value| && w.gap.value.pages == |unseen|
      && w.gap.value.never == |set url | url in unseen && url !in w.seen|
      && match w.gap.value.oldest
         case None => forall url :: url in unseen ==> url !in w.seen
         case Some(day) => (exists url :: url in unseen && url in w.seen && w.seen[url].read == day) && forall url :: url in unseen && url in w.seen ==> day <= w.seen[url].read
  }

  function KnownNow(w: Watch, url: string): Known {
    var was := if url in w.seen then w.seen[url] else Known(w.day, R.None);
    match StateNow(w, url)
    case NotRead => was
    case Indexed => Known(w.day, R.Some(w.day))
    case _ => Known(w.day, was.indexed)
  }

  function Remembered(w: Watch): map<string, Known> {
    var all := w.seen.Keys + if w.now.Some? then w.now.value.pages.Keys else {};
    map url | url in all && url !in w.removed && (url in w.seen || StateNow(w, url) != R.NotRead) :: KnownNow(w, url)
  }

  function Why(s: S.Signal): R.Option<S.Reason> { if s.Unknown? then R.Some(s.why) else R.None }

  function JobOf(r: A.Report): Job { Job(r.verdict, [Why(r.coverage), Why(r.sample), Why(r.clicks), Why(r.impressions)]) }

  predicate NeedsWork(w: Watch, open: set<string>) {
    w.told.verdict == A.InvestigateSite || open != {} || exists url :: url in w.told.lines && w.told.lines[url].class_ == A.Unread
  }

  predicate WorkFits(w: Watch) {
    var open := OpenPages(w);
    w.listed == open && w.job == if NeedsWork(w, open) then R.Some(JobOf(w.told)) else R.None
  }

  predicate PageFits(w: Watch, p: Page) {
    p.known && p.told == [FateNow(w, p.url)] && p.kept == if p.told[0] in {Open, Carried} then R.Some(p.since) else R.None
  }

  predicate WholeNow(w: Watch, base: R.Option<Seen>)
    requires w.now.Some?
  {
    w.now.value.whole
    && (forall url :: url in w.now.value.pages ==> w.now.value.pages[url] != R.NotRead)
    && (base.Some? ==> forall url :: url in base.value.pages ==> url in w.now.value.pages || url in w.removed)
  }

  predicate NextFits(w: Watch) {
    var base := Baseline(w.stored, w.day);
    w.after == Remembered(w) && if w.now.None? then w.next == w.stored
    else
      var held := if base.Some? then [base.value] else [];
      |w.next| == |held| + 1 && w.next[..|held|] == held
      && var last := w.next[|held|];
      last.day == w.day && last.whole == WholeNow(w, base)
      && (forall url :: url in last.pages ==> url !in w.removed && url in w.now.value.pages && last.pages[url] == w.now.value.pages[url])
      && (base.Some? ==> forall url :: url in base.value.pages ==> url in w.removed || url !in w.now.value.pages || url in last.pages)
  }
}
