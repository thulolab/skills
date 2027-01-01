include "Places.dfy"
include "Types.dfy"
include "Rounds.dfy"

module ArticlePolicy {
  import opened ArticlePlaces
  import opened ArticleTypes
  import opened ArticleRounds

  const Weights: seq<int> := [15, 20, 20, 10, 15, 10, 5, 5]

  predicate TextBound(q: Record) { q.rounds != [] && q.rounds[|q.rounds| - 1].body == q.body && q.rounds[|q.rounds| - 1].text == q.text }

  predicate Shown(q: Record, p: Passage) { Stands(p, q.body) && q.start <= p.at }

  function Critical(list: seq<Question>): int { if list == [] then 0 else (if list[0].critical then 1 else 0) + Critical(list[1..]) }

  predicate QuestionsAnswered(q: Record)
  {
    && Critical(q.brief) >= 3
    && (forall i, j :: 0 <= i < j < |q.brief| ==> q.brief[i].ask != q.brief[j].ask)
    && (forall i :: 0 <= i < |q.brief| ==> q.brief[i].critical ==> exists k :: 0 <= k < |q.edit.answers| && q.edit.answers[k].ask == q.brief[i].ask && q.edit.answers[k].critical)
    && (forall k :: 0 <= k < |q.edit.answers| ==> q.edit.answers[k].critical ==> q.edit.answers[k].score == 3 && Shown(q, q.edit.answers[k].place))
  }

  function Score(ratings: seq<int>, weights: seq<int>): int
  {
    if ratings == [] || weights == [] then 0 else ratings[0] * weights[0] + Score(ratings[1..], weights[1..])
  }

  predicate EditedBy(panel: seq<Reading>, who: Name) { exists a :: 0 <= a < |panel| && panel[a].role == Editor && panel[a].who == who }

  predicate EditorClears(q: Record)
  {
    && q.edit.ready && |q.edit.ratings| == |Weights|
    && (forall i :: 0 <= i < |q.edit.ratings| ==> 3 <= q.edit.ratings[i] <= 4)
    && Score(q.edit.ratings, Weights) >= 360
    && q.rounds != []
    && EditedBy(q.rounds[|q.rounds| - 1].panel, q.edit.who)
  }

  predicate ClaimsStand(q: Record)
  {
    && |q.claims| >= 5
    && Shown(q, q.answer) && q.answer.at <= q.start + 700 && Shown(q, q.moment)
    && (forall i :: 0 <= i < |q.claims| ==> Told(q.claims[i].quote, q.whole) && q.claims[i].confirmed && q.claims[i].sourced)
    && (forall i, j :: 0 <= i < j < |q.claims| ==> q.claims[i].quote.words != q.claims[j].quote.words)
  }

  predicate Kept(list: seq<Quotation>, words: string) { exists i :: 0 <= i < |list| && list[i].place.words == words }

  predicate QuotationsStand(q: Record)
  {
    && (forall s :: 0 <= s < |q.spoken| ==> Kept(q.quotations, q.spoken[s]))
    && (forall i, j :: 0 <= i < j < |q.quotations| ==> q.quotations[i].id != q.quotations[j].id)
    && (forall i :: 0 <= i < |q.quotations| ==>
      var one := q.quotations[i];
      && Stands(one.place, q.plain) && one.pieces != [] && one.sourced && 0 < one.day <= q.today
      && (forall k :: 0 <= k < |one.pieces| ==> Stands(one.pieces[k], one.passage))
      && (forall k :: 0 <= k < |one.pieces| - 1 ==> one.pieces[k].at + |one.pieces[k].words| <= one.pieces[k + 1].at))
  }

  predicate SearchKept(q: Record)
  {
    && q.search.asked == q.search.saved && q.search.land == q.search.savedLand
    && |(set i | 0 <= i < |q.search.hosts| :: q.search.hosts[i])| >= 3
    && (forall i :: 0 <= i < |q.search.hosts| ==> q.search.hosts[i] in q.search.shown)
    && q.today - 31 <= q.search.day <= q.today + 1
  }

  predicate HuntedBy(panel: seq<Reading>, who: Name, text: Name) { exists a :: 0 <= a < |panel| && panel[a].role == Facts && panel[a].who == who && panel[a].text == text }

  predicate HuntWon(q: Record)
  {
    var h := q.hunt;
    && (exists i :: 0 <= i < |h.planted| && h.planted[i].kind == Context) && (exists i :: 0 <= i < |h.planted| && h.planted[i].kind == Overstatement)
    && Plants(q.body, h.planted) && h.copy == Copy(q.body, h.planted)
    && q.rounds != [] && HuntedBy(q.rounds[|q.rounds| - 1].panel, h.who, h.text)
    && |h.hits| == |h.planted|
    && (forall i, j :: 0 <= i < j < |h.hits| ==> h.hits[i].finding != h.hits[j].finding)
    && (forall i :: 0 <= i < |h.hits| ==> 0 <= h.hits[i].finding < |h.found| && Stands(h.found[h.hits[i].finding], h.copy) && h.hits[i].place.words == h.planted[i].wrong && Stands(h.hits[i].place, h.found[h.hits[i].finding].words))
  }

  function Visitors(panel: seq<Reading>): seq<Mark> { if panel == [] then [] else (if panel[0].role == Visitor then [Mark(panel[0].who, panel[0].mark)] else []) + Visitors(panel[1..]) }

  function People(panel: seq<Reading>): seq<Name> { if panel == [] then [] else [panel[0].who] + People(panel[1..]) }

  function Written(q: Record): Verdict
    requires q.rounds != []
  {
    var final := q.rounds[|q.rounds| - 1].panel;
    Verdict(q.url, q.text, |q.rounds|, q.edit.who, Score(q.edit.ratings, Weights), Visitors(final), [q.asker] + People(final), |q.quotations|)
  }

  datatype Rule = OwnSite | Rounds | Readers | Findings | Text | Questions | Editing | Claims | Quotations | Searched | Hunted | VerdictKept

  ghost predicate Holds(rule: Rule, q: Record, v: Verdict)
  {
    match rule
    case OwnSite => q.site == q.host
    case Rounds => RoundsWhole(q)
    case Readers => ReadersApart(q)
    case Findings => FindingsClosed(q)
    case Text => TextBound(q)
    case Questions => QuestionsAnswered(q)
    case Editing => EditorClears(q)
    case Claims => ClaimsStand(q)
    case Quotations => QuotationsStand(q)
    case Searched => SearchKept(q)
    case Hunted => HuntWon(q)
    case VerdictKept => q.rounds != [] ==> v == Written(q)
  }

  ghost predicate Acceptable(q: Record, v: Verdict) { forall rule: Rule :: Holds(rule, q, v) }
}
