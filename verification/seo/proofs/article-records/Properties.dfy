include "../../specifications/article-records/Policy.dfy"

module ArticleProperties {
  import opened ArticlePlaces
  import opened ArticleTypes
  import opened ArticleRounds
  import opened ArticleSearch
  import opened ArticlePolicy

  function Final(q: Record): Round
    requires q.rounds != []
  {
    q.rounds[|q.rounds| - 1]
  }

  lemma ART01_TheVerdictIsForThisText(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures q.rounds != [] && v.text == q.text && Final(q).body == q.body && Final(q).text == q.text && v.url == q.url
    ensures forall a :: 0 <= a < |Final(q).panel| ==> Final(q).panel[a].role == Facts || Final(q).panel[a].text == v.text
  {
    assert Holds(Text, q, v) && Holds(VerdictKept, q, v) && Holds(Rounds, q, v);
    assert PanelWhole(Final(q));
  }

  lemma ART02_TwoWholePanelsReadIt(q: Record, v: Verdict, i: int)
    requires Acceptable(q, v) && 0 <= i < |q.rounds|
    ensures v.rounds == |q.rounds| >= 2
    ensures Roles(q.rounds[i].panel, Editor) == Roles(q.rounds[i].panel, Facts) == Roles(q.rounds[i].panel, Person) == Roles(q.rounds[i].panel, Listener) == 1
    ensures Roles(q.rounds[i].panel, Visitor) >= 2
    ensures exists a, b :: 0 <= a < b < |q.rounds[i].panel| && q.rounds[i].panel[a].role == Visitor && q.rounds[i].panel[b].role == Visitor && q.rounds[i].panel[a].task != q.rounds[i].panel[b].task
  {
    assert Holds(Rounds, q, v) && Holds(VerdictKept, q, v);
    assert PanelWhole(q.rounds[i]);
  }

  lemma ART02_NoReadingIsLeftOut(q: Record, v: Verdict, f: int)
    requires Acceptable(q, v) && 0 <= f < |q.files|
    ensures exists i, a :: 0 <= i < |q.rounds| && 0 <= a < |q.rounds[i].panel| && q.rounds[i].panel[a].file == q.files[f]
  {
    assert Holds(Rounds, q, v);
    assert Assigned(q.rounds, q.files[f]);
    var i :| 0 <= i < |q.rounds| && InPanel(q.rounds[i].panel, q.files[f]);
    var a :| 0 <= a < |q.rounds[i].panel| && q.rounds[i].panel[a].file == q.files[f];
  }

  lemma ART03_NobodyReadsTwice(q: Record, v: Verdict, i: int, a: int, j: int, b: int)
    requires Acceptable(q, v) && 0 <= i <= j < |q.rounds| && 0 <= a < |q.rounds[i].panel| && 0 <= b < |q.rounds[j].panel| && (i < j || a < b)
    ensures q.rounds[i].panel[a].who != q.rounds[j].panel[b].who && q.rounds[i].panel[a].file != q.rounds[j].panel[b].file
    ensures q.rounds[j].panel[b].who != q.writer && q.rounds[j].panel[b].who != q.asker && q.writer != q.asker
  {
    assert Holds(Readers, q, v);
  }

  lemma ART04_AFindingIsClosedByAFreshReader(q: Record, v: Verdict, i: int, a: int)
    requires Acceptable(q, v) && 0 <= i < |q.rounds| && 0 <= a < |q.rounds[i].findings|
    ensures exists j, t, b :: i < j < |q.rounds| && 0 <= t < |q.rounds[j].retests| && 0 <= b < |q.rounds[j].panel| && q.rounds[j].retests[t].id == q.rounds[i].findings[a].id && !q.rounds[j].retests[t].open && q.rounds[j].retests[t].who == q.rounds[j].panel[b].who
    decreases |q.rounds| - i
  {
    assert Holds(Findings, q, v);
    assert i + 1 < |q.rounds|;
    assert FindingsKept(q, i + 1);
    var id, next := q.rounds[i].findings[a].id, q.rounds[i + 1];
    var t :| 0 <= t < |next.retests| && next.retests[t].id == id;
    var b :| 0 <= b < |next.panel| && next.panel[b].who == next.retests[t].who;
    if next.retests[t].open {
      var c :| 0 <= c < |next.findings| && next.findings[c].id == id;
      ART04_AFindingIsClosedByAFreshReader(q, v, i + 1, c);
    }
  }

  lemma ART04_TwoFindingsOfARoundAreNeverOne(q: Record, v: Verdict, i: int, a: int, b: int)
    requires Acceptable(q, v) && 0 <= i < |q.rounds| && 0 <= a < b < |q.rounds[i].findings|
    ensures q.rounds[i].findings[a].id != q.rounds[i].findings[b].id
  {
    assert Holds(Findings, q, v);
    assert FindingsKept(q, i);
  }

  lemma ART04_AFailedDraftChanges(q: Record, v: Verdict, i: int)
    requires Acceptable(q, v) && 0 <= i < |q.rounds| && Failing(q.rounds[i].panel)
    ensures i + 1 < |q.rounds| && q.rounds[i + 1].body != q.rounds[i].body
  {
    assert Holds(Findings, q, v);
    assert FindingsKept(q, i);
    assert i + 1 < |q.rounds|;
    assert FindingsKept(q, i + 1);
  }

  lemma ART05_TheLastPanelClearsTheBar(q: Record, v: Verdict, a: int)
    requires Acceptable(q, v) && q.rounds != [] && 0 <= a < |Final(q).panel|
    ensures !Final(q).panel[a].held
    ensures Final(q).panel[a].role == Visitor ==> Final(q).panel[a].passed && Final(q).panel[a].mark >= 8000
    ensures Total(Final(q).panel) >= 9250 * Roles(Final(q).panel, Visitor)
  {
    assert Holds(Findings, q, v);
    assert FindingsKept(q, |q.rounds| - 1);
    assert !Failing(Final(q).panel);
  }

  lemma ART06_EveryFrozenQuestionIsAnswered(q: Record, v: Verdict, i: int)
    requires Acceptable(q, v) && 0 <= i < |q.brief| && q.brief[i].critical
    ensures Critical(q.brief) >= 3
    ensures exists k :: 0 <= k < |q.edit.answers| && q.edit.answers[k].ask == q.brief[i].ask && q.edit.answers[k].score == 3 && Stands(q.edit.answers[k].place, q.body) && q.start <= q.edit.answers[k].place.at
  {
    assert Holds(Questions, q, v);
  }

  lemma ART07_TheScoreIsTheWeightedSum(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures |q.edit.ratings| == 8 && v.score >= 360 && v.editor == q.edit.who
    ensures v.score == 15 * q.edit.ratings[0] + 20 * q.edit.ratings[1] + 20 * q.edit.ratings[2] + 10 * q.edit.ratings[3] + 15 * q.edit.ratings[4] + 10 * q.edit.ratings[5] + 5 * q.edit.ratings[6] + 5 * q.edit.ratings[7]
    ensures forall i :: 0 <= i < 8 ==> 3 <= q.edit.ratings[i] <= 4
  {
    assert Holds(Editing, q, v) && Holds(VerdictKept, q, v) && Holds(Text, q, v);
    SumOfEight(q.edit.ratings);
  }

  lemma Peel(r: seq<int>, k: int)
    requires 0 <= k < |r| && |r| == 8
    ensures Score(r[k..], Weights[k..]) == r[k] * Weights[k] + Score(r[k + 1..], Weights[k + 1..])
  {
    assert r[k..][1..] == r[k + 1..] && Weights[k..][1..] == Weights[k + 1..];
  }

  lemma SumOfEight(r: seq<int>)
    requires |r| == 8
    ensures Score(r, Weights) == 15 * r[0] + 20 * r[1] + 20 * r[2] + 10 * r[3] + 15 * r[4] + 10 * r[5] + 5 * r[6] + 5 * r[7]
  {
    Peel(r, 0); Peel(r, 1); Peel(r, 2); Peel(r, 3); Peel(r, 4); Peel(r, 5); Peel(r, 6); Peel(r, 7);
    assert r[0..] == r && Weights[0..] == Weights && r[8..] == [];
  }

  lemma ART07_TheFinalEditorScoredIt(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures q.rounds != [] && exists a :: 0 <= a < |Final(q).panel| && Final(q).panel[a].role == Editor && Final(q).panel[a].who == v.editor
  {
    assert Holds(Editing, q, v) && Holds(VerdictKept, q, v);
    assert EditedBy(Final(q).panel, q.edit.who);
  }

  ghost predicate Dressed(text: string, a: int, b: int)
  {
    0 <= a <= b <= |text| && forall k :: a <= k < b ==> text[k] in [' ', '\t', '*', '_', '`', '#', '>', '-', '"', '\'']
  }

  lemma WhereItOpens(text: string, at: int) returns (from: int)
    requires 0 <= at <= |text| && Opens(text, at)
    ensures Dressed(text, from, at)
    ensures from == 0 || text[from - 1] in ['\n', '|'] || (from < at && text[from] == ' ' && text[from - 1] in ['.', '!', '?'])
  {
    if at == 0 || text[at - 1] in "\n|" { return at; }
    if at >= 2 && text[at - 1] == ' ' && text[at - 2] in ".!?" { return at - 1; }
    from := WhereItOpens(text, at - 1);
  }

  lemma WhereItCloses(text: string, to: int) returns (end: int)
    requires 0 <= to <= |text| && Closes(text, to)
    ensures Dressed(text, to, end)
    ensures end == |text| || text[end] in ['\n', '|']
    decreases |text| - to
  {
    if to == |text| || text[to] in "\n|" { return to; }
    end := WhereItCloses(text, to + 1);
  }

  lemma ART08_AShortClaimIsAWholeSentence(q: Record, v: Verdict, i: int) returns (from: int, end: int)
    requires Acceptable(q, v) && 0 <= i < |q.claims| && |q.claims[i].quote.words| < 12
    ensures var p := q.claims[i].quote; var to := p.at + |p.words|; Stands(p, q.whole) && Dressed(q.whole, from, p.at) && Dressed(q.whole, to, end) && (from == 0 || q.whole[from - 1] in ['\n', '|'] || (from < p.at && q.whole[from] == ' ' && q.whole[from - 1] in ['.', '!', '?'])) && (end == |q.whole| || q.whole[end] in ['\n', '|'] || (to < end && p.words[|p.words| - 1] in ['.', '!', '?']))
  {
    assert Holds(Claims, q, v);
    var p := q.claims[i].quote;
    var to := p.at + |p.words|;
    from := WhereItOpens(q.whole, p.at);
    if Closes(q.whole, to) { end := WhereItCloses(q.whole, to); } else { end := to + 1; }
  }

  lemma ART08_EveryClaimStandsInTheText(q: Record, v: Verdict, i: int)
    requires Acceptable(q, v) && 0 <= i < |q.claims|
    ensures |q.claims| >= 5 && q.claims[i].confirmed && q.claims[i].sourced
    ensures exists a, b :: 0 <= a < b <= |q.whole| && q.whole[a..b] == q.claims[i].quote.words
    ensures |q.claims[i].quote.words| >= 12 || Alone(q.claims[i].quote, q.whole)
    ensures forall j :: 0 <= j < |q.claims| && j != i ==> q.claims[j].quote.words != q.claims[i].quote.words
  {
    assert Holds(Claims, q, v);
    var p := q.claims[i].quote;
    assert q.whole[p.at..p.at + |p.words|] == p.words;
  }

  lemma ART08_TheAnswerStandsEarlyInTheArticle(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures q.start <= q.answer.at <= q.start + 700 && Stands(q.answer, q.body)
    ensures q.start <= q.moment.at && Stands(q.moment, q.body)
  {
    assert Holds(Claims, q, v);
  }

  lemma ART09_AQuotationKeepsTheWordsInOrder(q: Record, v: Verdict, i: int, k: int)
    requires Acceptable(q, v) && 0 <= i < |q.quotations| && 0 <= k < |q.quotations[i].pieces| - 1
    ensures Stands(q.quotations[i].place, q.plain) && Stands(q.quotations[i].pieces[k], q.quotations[i].passage) && Stands(q.quotations[i].pieces[k + 1], q.quotations[i].passage)
    ensures q.quotations[i].pieces[k].at < q.quotations[i].pieces[k + 1].at
  {
    assert Holds(Quotations, q, v);
  }

  lemma ART09_NoQuotationIsWithoutARecord(q: Record, v: Verdict, s: int)
    requires Acceptable(q, v) && 0 <= s < |q.spoken|
    ensures exists i :: 0 <= i < |q.quotations| && q.quotations[i].place.words == q.spoken[s]
  {
    assert Holds(Quotations, q, v);
    assert Kept(q.quotations, q.spoken[s]);
  }

  lemma ART09_EveryQuotationHasADatedSource(q: Record, v: Verdict, i: int)
    requires Acceptable(q, v) && 0 <= i < |q.quotations|
    ensures v.quotations == |q.quotations| && q.quotations[i].sourced && 0 < q.quotations[i].day <= q.today && q.quotations[i].pieces != [] && Stands(q.quotations[i].pieces[0], q.quotations[i].passage)
  {
    assert Holds(Quotations, q, v) && Holds(VerdictKept, q, v) && Holds(Text, q, v);
  }

  lemma ART10_TheSearchIsThisOneAndRecent(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures q.search.asked == q.search.saved && q.search.land == q.search.savedLand && q.search.day <= q.today + 1 && q.today - q.search.day <= 31
    ensures exists a, b, c :: a in q.search.hosts && b in q.search.hosts && c in q.search.hosts && a != b && b != c && a != c
  {
    assert Holds(Searched, q, v);
    var all := set i | 0 <= i < |q.search.hosts| :: q.search.hosts[i];
    var a :| a in all;
    var rest := all - {a};
    assert |rest| >= 2;
    var b :| b in rest;
    var last := rest - {b};
    assert |last| >= 1;
    var c :| c in last;
    assert a in q.search.hosts && b in q.search.hosts && c in q.search.hosts;
  }

  lemma ART10_OneDayAheadIsAllowed(today: int, day: int)
    ensures Recent(today, day) <==> -1 <= today - day <= 31
  {
  }

  lemma ART10_EachRankingSiteIsOnTheSavedPage(q: Record, v: Verdict, i: int)
    requires Acceptable(q, v) && 0 <= i < |q.search.hosts|
    ensures exists k :: 0 <= k < |q.search.shown| && q.search.shown[k].host == q.search.hosts[i] && q.search.shown[k].day <= q.today + 1 && q.today - q.search.shown[k].day <= 31
  {
    assert Holds(Searched, q, v);
  }

  lemma ART10_FiveResultsAndACountWereReadLately(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures exists sites: set<Name> :: |sites| >= 5 && forall site :: site in sites ==> exists k :: 0 <= k < |q.search.listed| && q.search.listed[k].host == site && q.search.listed[k].day <= q.today + 1 && q.today - q.search.listed[k].day <= 31
    ensures exists k :: 0 <= k < |q.search.counted| && q.search.counted[k] <= q.today + 1 && q.today - q.search.counted[k] <= 31
  {
    assert Holds(Searched, q, v);
    var sites := SitesReadLately(q.today, q.search.listed);
    assert |sites| >= 5;
    forall site | site in sites ensures exists k :: 0 <= k < |q.search.listed| && q.search.listed[k].host == site && q.search.listed[k].day <= q.today + 1 && q.today - q.search.listed[k].day <= 31 {
      var k :| 0 <= k < |q.search.listed| && Recent(q.today, q.search.listed[k].day) && q.search.listed[k].host == site;
    }
  }

  lemma ART13_TheLastFactReaderFoundEachPlantedError(q: Record, v: Verdict, i: int)
    requires Acceptable(q, v) && 0 <= i < |q.hunt.planted|
    ensures exists f, a, b :: 0 <= f < |q.hunt.found| && 0 <= a < b <= |q.hunt.found[f].words| && q.hunt.found[f].words[a..b] == q.hunt.planted[i].wrong && Stands(q.hunt.found[f], q.hunt.copy)
    ensures q.hunt.planted[i].wrong != ""
  {
    assert Holds(Hunted, q, v);
    var h := q.hunt.hits[i];
    assert Stands(h.place, q.hunt.found[h.finding].words);
    assert q.hunt.found[h.finding].words[h.place.at..h.place.at + |h.place.words|] == q.hunt.planted[i].wrong;
  }

  lemma ART13_APlantedErrorIsNotWhatTheTextSays(text: string, planted: seq<Planted>, i: int)
    requires Plants(text, planted) && 0 <= i < |planted|
    ensures planted[i].wrong != planted[i].right.words
    decreases i
  {
    if i > 0 { ART13_APlantedErrorIsNotWhatTheTextSays(Altered(text, planted[0]), planted[1..], i - 1); }
  }

  lemma ART13_TheCopyIsThisTextWithBothKindsOfError(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures (exists i :: 0 <= i < |q.hunt.planted| && q.hunt.planted[i].kind == Context) && (exists i :: 0 <= i < |q.hunt.planted| && q.hunt.planted[i].kind == Overstatement)
    ensures Plants(q.body, q.hunt.planted) && q.hunt.copy == Copy(q.body, q.hunt.planted)
  {
    assert Holds(Hunted, q, v);
  }

  lemma ART13_ItIsTheReaderOfTheLastPanel(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures q.rounds != [] && exists a :: 0 <= a < |Final(q).panel| && Final(q).panel[a].role == Facts && Final(q).panel[a].who == q.hunt.who && Final(q).panel[a].text == q.hunt.text
  {
    assert Holds(Hunted, q, v);
    assert HuntedBy(Final(q).panel, q.hunt.who, q.hunt.text);
  }

  lemma ART13_OneFindingCountsForOneError(q: Record, v: Verdict, i: int, j: int)
    requires Acceptable(q, v) && 0 <= i < j < |q.hunt.planted|
    ensures |q.hunt.hits| == |q.hunt.planted| && q.hunt.hits[i].finding != q.hunt.hits[j].finding
  {
    assert Holds(Hunted, q, v);
  }

  lemma ART11_ThePageIsOnThisSite(q: Record, v: Verdict)
    requires Acceptable(q, v)
    ensures q.site == q.host && v.url == q.url
  {
    assert Holds(OwnSite, q, v) && Holds(VerdictKept, q, v) && Holds(Text, q, v);
  }

  lemma ART12_AnHonestVerdictIsAccepted(q: Record)
    requires q.site == q.host && RoundsWhole(q) && ReadersApart(q) && FindingsClosed(q) && TextBound(q) && QuestionsAnswered(q) && EditorClears(q) && ClaimsStand(q) && QuotationsStand(q) && SearchKept(q.today, q.search) && HuntWon(q)
    ensures Acceptable(q, Written(q))
  {
    forall rule: Rule ensures Holds(rule, q, Written(q)) {
      match rule
      case OwnSite => case Rounds => case Readers => case Findings => case Text => case Questions => case Editing => case Claims => case Quotations => case Searched => case Hunted => case VerdictKept =>
    }
  }
}
