include "Policy.dfy"
include "../quotes/Checker.dfy"

module KeywordChecker {
  import opened KeywordEvidence
  import opened KeywordRecord
  import opened KeywordLookups
  import opened KeywordPolicy
  import Quotes = QuotePolicy
  import QuoteChecker

  datatype Verdict = Accepted | QuoteRejected(quote: int, verdict: QuoteChecker.Verdict) | Rejected(rule: Rule, at: int)

  method PhrasesKeptAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(PhrasesKept, q, e)
  {
    if |q.phrases| == 0 || |e.lines| != |q.phrases| {
      return if |e.lines| < |q.phrases| then |e.lines| else |q.phrases|;
    }
    for i := 0 to |q.phrases|
      invariant forall k :: 0 <= k < i ==> LineKept(q, e, k)
    {
      if !LineKept(q, e, i) {
        return i;
      }
    }
    return -1;
  }

  method PhraseOnceAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(PhraseOnce, q, e)
  {
    var met: set<(string, Market)> := {};
    for i := 0 to |q.phrases|
      invariant forall k :: 0 <= k < i ==> (q.phrases[k].text, q.phrases[k].market) in met
      invariant forall m :: m in met ==> exists k :: 0 <= k < i && (q.phrases[k].text, q.phrases[k].market) == m
      invariant forall a, b :: 0 <= a < b < i ==> (q.phrases[a].text, q.phrases[a].market) != (q.phrases[b].text, q.phrases[b].market)
    {
      var name := (q.phrases[i].text, q.phrases[i].market);
      if name in met {
        return i;
      }
      met := met + {name};
    }
    return -1;
  }

  method SourcesKeptAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(SourcesKept, q, e)
  {
    for i := 0 to |q.sources|
      invariant forall k :: 0 <= k < i ==> SourceDated(q, q.sources[k])
    {
      if !SourceDated(q, q.sources[i]) {
        return i;
      }
    }
    for i := 0 to |q.phrases|
      invariant forall k :: 0 <= k < i ==> |q.phrases[k].seen| > 0 && forall r :: 0 <= r < |q.phrases[k].seen| ==> ReadingSourced(q, q.phrases[k], q.phrases[k].seen[r])
    {
      var p := q.phrases[i];
      if !(|p.seen| > 0 && forall r :: 0 <= r < |p.seen| ==> ReadingSourced(q, p, p.seen[r])) {
        return |q.sources| + i;
      }
    }
    return -1;
  }

  method RowsKeptAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(RowsKept, q, e)
  {
    for s := 0 to |q.sources|
      invariant forall k :: 0 <= k < s ==> Count(q.phrases, |q.phrases|, k) == q.sources[k].rows
    {
      var found := 0;
      for i := 0 to |q.phrases|
        invariant found == Count(q.phrases, i, s)
      {
        var here := 0;
        for r := 0 to |q.phrases[i].seen|
          invariant here == CountIn(q.phrases[i].seen, r, s)
        {
          if q.phrases[i].seen[r].source == s {
            here := here + 1;
          }
        }
        found := found + here;
      }
      if found != q.sources[s].rows {
        return s;
      }
    }
    return -1;
  }

  method ReadingsRealAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(ReadingsReal, q, e)
  {
    for i := 0 to |q.phrases|
      invariant forall k :: 0 <= k < i ==> forall r :: 0 <= r < |q.phrases[k].seen| ==> ReadingReal(q.phrases[k].seen[r])
    {
      if !(forall r :: 0 <= r < |q.phrases[i].seen| ==> ReadingReal(q.phrases[i].seen[r])) {
        return i;
      }
    }
    return -1;
  }

  method DemandKeptAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(DemandKept, q, e)
  {
    for i := 0 to |q.phrases|
      invariant forall k :: 0 <= k < i ==> k < |e.lines| ==> DemandHeld(q, q.phrases[k], e.lines[k].demand)
    {
      if !(i < |e.lines| ==> DemandHeld(q, q.phrases[i], e.lines[i].demand)) {
        return i;
      }
    }
    return -1;
  }

  method WindowSoundAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(WindowSound, q, e)
  {
    for i := 0 to |q.sources|
      invariant forall k :: 0 <= k < i ==> WindowHeld(q.sources[k])
    {
      if !(WindowHeld(q.sources[i])) {
        return i;
      }
    }
    return -1;
  }

  method RecurringShownAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(RecurringShown, q, e)
  {
    for i := 0 to |q.phrases|
      invariant forall k :: 0 <= k < i ==> k < |e.lines| && e.lines[k].recurring ==> ThreeMonths(q, q.phrases[k])
    {
      if !(i < |e.lines| && e.lines[i].recurring ==> ThreeMonths(q, q.phrases[i])) {
        return i;
      }
    }
    return -1;
  }

  method AbsenceHeldAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(AbsenceHeld, q, e)
  {
    for i := 0 to |e.groups|
      invariant forall k :: 0 <= k < i ==> AbsenceShown(q, e.groups[k])
    {
      if !(AbsenceShown(q, e.groups[i])) {
        return i;
      }
    }
    return -1;
  }

  method DecisionFollowsAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(DecisionFollows, q, e)
  {
    var wanted: set<int> := {};
    for i := 0 to |q.phrases|
      invariant forall g :: g in wanted <==> exists k :: 0 <= k < i && k < |e.lines| && e.lines[k].group == g && PhraseWanted(q, q.phrases[k])
    {
      if i < |e.lines| && PhraseWanted(q, q.phrases[i]) {
        wanted := wanted + {e.lines[i].group};
      }
    }
    for g := 0 to |e.groups|
      invariant forall k :: 0 <= k < g ==> e.groups[k].decision == Decide(e.groups[k], Wanted(q, e, k))
    {
      assert g in wanted <==> Wanted(q, e, g);
      if e.groups[g].decision != Decide(e.groups[g], g in wanted) {
        return g;
      }
    }
    return -1;
  }

  method PagesConsideredAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(PagesConsidered, q, e)
  {
    for i := 0 to |q.phrases|
      invariant forall k :: 0 <= k < i ==> HeadsConsidered(q, e, k)
    {
      if !(HeadsConsidered(q, e, i)) {
        return i;
      }
    }
    return -1;
  }

  method ResultsSupportAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(ResultsSupport, q, e)
  {
    for i := 0 to |e.groups|
      invariant forall k :: 0 <= k < i ==> Supported(q, e, k)
    {
      if !(Supported(q, e, i)) {
        return i;
      }
    }
    return -1;
  }

  method PurposeDistinctAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(PurposeDistinct, q, e)
  {
    for i := 0 to |e.groups|
      invariant forall k :: 0 <= k < i ==> PurposeHeld(q, e, k)
    {
      if !(PurposeHeld(q, e, i)) {
        return i;
      }
    }
    return -1;
  }

  method ReasonGivenAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(ReasonGiven, q, e)
  {
    for i := 0 to |e.groups|
      invariant forall k :: 0 <= k < i ==> e.groups[k].need != "" && e.groups[k].reason != ""
    {
      if !(e.groups[i].need != "" && e.groups[i].reason != "") {
        return i;
      }
    }
    return -1;
  }

  method LookupWithinYesAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(LookupWithinYes, q, e)
  {
    var paid := AllPaid(q);
    for k := 0 to |q.quotes|
      invariant forall j :: 0 <= j < k && q.quotes[j].approval.Approval? ==> Quotes.Spent(AllPaid(q), q.quotes[j].approval) <= q.quotes[j].approval.total
    {
      if q.quotes[k].approval.Approval? && Quotes.Spent(paid, q.quotes[k].approval) > q.quotes[k].approval.total {
        return k;
      }
    }
    return -1;
  }

  method ReviewSetAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(ReviewSet, q, e)
  {
    for i := 0 to |e.groups|
      invariant forall k :: 0 <= k < i ==> ReviewHeld(q, e.groups[k])
    {
      if !(ReviewHeld(q, e.groups[i])) {
        return i;
      }
    }
    return -1;
  }

  method JudgedAt(q: Request, e: Record) returns (at: int)
    ensures at == -1 <==> Holds(Judged, q, e)
  {
    if e.judge == "" || e.judged > q.asOf || q.site.on > e.judged {
      return |q.sources|;
    }
    for i := 0 to |q.sources|
      invariant forall k :: 0 <= k < i ==> q.sources[k].on <= e.judged
    {
      if q.sources[i].on > e.judged {
        return i;
      }
    }
    for i := 0 to |q.results|
      invariant forall k :: 0 <= k < i ==> q.results[k].on <= e.judged
    {
      if q.results[i].on > e.judged {
        return |q.sources| + 1 + i;
      }
    }
    return -1;
  }

  method CheckQuotes(q: Request, e: Record) returns (v: Verdict)
    ensures v.Accepted? <==> Holds(LookupCovered, q, e)
    ensures v.Rejected? ==> v.rule == LookupCovered
  {
    for k := 0 to |q.quotes|
      invariant forall j :: 0 <= j < k ==> Quotes.Acceptable(q.quotes[j], JudgedOn(q.quotes[j], q.asOf), [])
    {
      var one := QuoteChecker.Check(q.quotes[k], JudgedOn(q.quotes[k], q.asOf), []);
      if !one.Accepted? {
        return QuoteRejected(k, one);
      }
    }
    for i := 0 to |q.sources|
      invariant forall k :: 0 <= k < i ==> LookupHeld(q, q.sources[k])
    {
      if !LookupHeld(q, q.sources[i]) {
        return Rejected(LookupCovered, i);
      }
    }
    for i := 0 to |q.results|
      invariant forall k :: 0 <= k < i ==> PageHeld(q, q.results[k])
    {
      if !PageHeld(q, q.results[i]) {
        return Rejected(LookupCovered, |q.sources| + i);
      }
    }
    return Accepted;
  }

  method Check(q: Request, e: Record) returns (v: Verdict)
    ensures v.Accepted? <==> Acceptable(q, e)
    ensures v.QuoteRejected? ==> !Holds(LookupCovered, q, e)
    ensures v.Rejected? ==> !Holds(v.rule, q, e)
  {
    var aPhrasesKept := PhrasesKeptAt(q, e);
    if aPhrasesKept != -1 {
      return Rejected(PhrasesKept, aPhrasesKept);
    }
    var aPhraseOnce := PhraseOnceAt(q, e);
    if aPhraseOnce != -1 {
      return Rejected(PhraseOnce, aPhraseOnce);
    }
    var aSourcesKept := SourcesKeptAt(q, e);
    if aSourcesKept != -1 {
      return Rejected(SourcesKept, aSourcesKept);
    }
    var aRowsKept := RowsKeptAt(q, e);
    if aRowsKept != -1 {
      return Rejected(RowsKept, aRowsKept);
    }
    var aReadingsReal := ReadingsRealAt(q, e);
    if aReadingsReal != -1 {
      return Rejected(ReadingsReal, aReadingsReal);
    }
    var aDemandKept := DemandKeptAt(q, e);
    if aDemandKept != -1 {
      return Rejected(DemandKept, aDemandKept);
    }
    var aWindowSound := WindowSoundAt(q, e);
    if aWindowSound != -1 {
      return Rejected(WindowSound, aWindowSound);
    }
    var aRecurringShown := RecurringShownAt(q, e);
    if aRecurringShown != -1 {
      return Rejected(RecurringShown, aRecurringShown);
    }
    var quotes := CheckQuotes(q, e);
    if !quotes.Accepted? {
      return quotes;
    }
    var aLookupWithinYes := LookupWithinYesAt(q, e);
    if aLookupWithinYes != -1 {
      return Rejected(LookupWithinYes, aLookupWithinYes);
    }
    var aJudged := JudgedAt(q, e);
    if aJudged != -1 {
      return Rejected(Judged, aJudged);
    }
    var aAbsenceHeld := AbsenceHeldAt(q, e);
    if aAbsenceHeld != -1 {
      return Rejected(AbsenceHeld, aAbsenceHeld);
    }
    var aDecisionFollows := DecisionFollowsAt(q, e);
    if aDecisionFollows != -1 {
      return Rejected(DecisionFollows, aDecisionFollows);
    }
    var aPagesConsidered := PagesConsideredAt(q, e);
    if aPagesConsidered != -1 {
      return Rejected(PagesConsidered, aPagesConsidered);
    }
    var aResultsSupport := ResultsSupportAt(q, e);
    if aResultsSupport != -1 {
      return Rejected(ResultsSupport, aResultsSupport);
    }
    var aPurposeDistinct := PurposeDistinctAt(q, e);
    if aPurposeDistinct != -1 {
      return Rejected(PurposeDistinct, aPurposeDistinct);
    }
    var aReasonGiven := ReasonGivenAt(q, e);
    if aReasonGiven != -1 {
      return Rejected(ReasonGiven, aReasonGiven);
    }
    var aReviewSet := ReviewSetAt(q, e);
    if aReviewSet != -1 {
      return Rejected(ReviewSet, aReviewSet);
    }
    forall rule: Rule ensures Holds(rule, q, e) {
      match rule
      case PhrasesKept =>
      case PhraseOnce =>
      case SourcesKept =>
      case RowsKept =>
      case ReadingsReal =>
      case DemandKept =>
      case WindowSound =>
      case RecurringShown =>
      case AbsenceHeld =>
      case DecisionFollows =>
      case PagesConsidered =>
      case ResultsSupport =>
      case PurposeDistinct =>
      case ReasonGiven =>
      case LookupCovered =>
      case LookupWithinYes =>
      case ReviewSet =>
      case Judged =>
    }
    return Accepted;
  }
}
