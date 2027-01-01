include "../../specifications/forecast/Policy.dfy"

module ForecastProperties {
  import opened ForecastPolicy

  ghost function Found(q: Request, j: int): seq<Rise>
    requires 0 <= j < |q.series|
  {
    Rises(q.series[j], q.asOfMonth + 1, Need(q.weekly))
  }

  ghost predicate Answers(q: Request, r: Outlook, i: int, j: int)
  {
    0 <= i < |r.rows| && 0 <= j < |q.series| && r.rows[i].name == q.series[j].name
  }

  lemma RowFacts(q: Request, r: Outlook, i: int, j: int)
    requires Acceptable(q, r) && Answers(q, r, i, j)
    ensures r.target == q.asOfMonth + 1
    ensures |r.rows[i].history| == |Found(q, j)|
    ensures forall k :: 0 <= k < |Found(q, j)| ==> LineFits(r.rows[i].history[k], Found(q, j)[k])
    ensures r.rows[i].missing == Gaps(q.series[j], r.target, Need(q.weekly))
    ensures r.rows[i].status == Classify(Found(q, j)) && r.rows[i].hits == Hits(Found(q, j))
  {
    assert Holds(MonthRule, q, r) && Holds(HistoryRule, q, r) && Holds(StatusRule, q, r);
  }

  lemma FC01_TargetIsTheNextMonth(q: Request, r: Outlook)
    requires Acceptable(q, r)
    ensures r.target == q.asOfMonth + 1 && r.asOf == q.asOf
  {
    assert Holds(MonthRule, q, r);
  }

  lemma FC01_SameMonthInThreeEarlierYears(q: Request, r: Outlook, i: int, j: int, k: int)
    requires Acceptable(q, r) && Answers(q, r, i, j) && 0 <= k < |r.rows[i].history|
    ensures exists years :: 1 <= years <= 3 && r.rows[i].history[k].month == r.target - 12 * years
    ensures r.rows[i].history[k].month < q.asOfMonth
  {
    assert Holds(HistoryRule, q, r) && Holds(MonthRule, q, r);
    assert LineFits(r.rows[i].history[k], Found(q, j)[k]);
    var month := Found(q, j)[k].month;
    assert month == r.target - 12 * 1 || month == r.target - 12 * 2 || month == r.target - 12 * 3;
  }

  lemma FC01_CurrentAndLaterReadingsDoNotCount(a: Series, b: Series, asOfMonth: int, need: int)
    requires need > 0
    requires forall month :: month < asOfMonth ==> Values(a.readings, month) == Values(b.readings, month)
    ensures Rises(a, asOfMonth + 1, need) == Rises(b, asOfMonth + 1, need)
  {
  }

  lemma FC02_RiseIsFivePointsAndAFifth(r: Rise)
    requires r.before > 0
    ensures Hit(r) <==> r.after as real / 2.0 - r.before as real / 2.0 >= 5.0 && r.after as real / 2.0 >= 1.2 * (r.before as real / 2.0)
  {
  }

  ghost predicate Lacks(s: Series, month: int, need: int)
  {
    |Values(s.readings, month)| < need || |Values(s.readings, month - 1)| < need
  }

  lemma FC03_FourWeeksOrOneMonth()
    ensures Need(true) == 4 && Need(false) == 1
  {
  }

  lemma LackLeavesAGap(s: Series, target: int, need: int, years: int)
    requires need > 0 && 1 <= years <= 3 && Lacks(s, target - 12 * years, need)
    ensures |Rises(s, target, need)| < 3
    ensures target - 12 * years in Gaps(s, target, need)
  {
    var month := target - 12 * years;
    assert RiseIn(s, month, need) == None;
    assert Gap(month, RiseIn(s, month, need)) == [month];
    assert month in [month];
    if years == 1 {
    } else if years == 2 {
    } else {
    }
  }

  lemma FC03_MissingHistoryIsNeverACandidate(q: Request, r: Outlook, i: int, j: int, years: int)
    requires Acceptable(q, r) && Answers(q, r, i, j) && 1 <= years <= 3
    requires Lacks(q.series[j], r.target - 12 * years, Need(q.weekly))
    ensures r.rows[i].status == Insufficient
    ensures r.target - 12 * years in r.rows[i].missing
  {
    RowFacts(q, r, i, j);
    LackLeavesAGap(q.series[j], r.target, Need(q.weekly), years);
  }

  lemma ValuesAreCounted(readings: seq<Reading>, month: int)
    ensures forall v :: v in Values(readings, month) ==> v > 0 && exists i :: 0 <= i < |readings| && readings[i].month == month && readings[i].value == v
    ensures forall i :: 0 <= i < |readings| && readings[i].month == month && readings[i].value > 0 ==> readings[i].value in Values(readings, month)
  {
    if |readings| > 0 {
      var head := readings[..|readings| - 1];
      ValuesAreCounted(head, month);
      forall v | v in Values(readings, month) ensures v > 0 && exists i :: 0 <= i < |readings| && readings[i].month == month && readings[i].value == v {
        if v in Values(head, month) {
          var i :| 0 <= i < |head| && head[i].month == month && head[i].value == v;
          assert readings[i] == head[i];
        } else {
          assert readings[|readings| - 1].value == v;
        }
      }
    }
  }

  lemma FC04_ZeroBaselineIsNeverACandidate(q: Request, r: Outlook, i: int, j: int, years: int)
    requires Acceptable(q, r) && Answers(q, r, i, j) && 1 <= years <= 3
    requires forall k :: 0 <= k < |q.series[j].readings| && q.series[j].readings[k].month == r.target - 12 * years - 1 ==> q.series[j].readings[k].value == 0
    ensures r.rows[i].status == Insufficient
  {
    var month := r.target - 12 * years;
    var before := Values(q.series[j].readings, month - 1);
    ValuesAreCounted(q.series[j].readings, month - 1);
    if |before| > 0 {
      assert before[0] in before;
    }
    FC03_MissingHistoryIsNeverACandidate(q, r, i, j, years);
  }

  lemma InsertKeepsOrder(x: int, s: seq<int>)
    requires forall i, j :: 0 <= i < j < |s| ==> s[i] <= s[j]
    ensures forall i, j :: 0 <= i < j < |Insert(x, s)| ==> Insert(x, s)[i] <= Insert(x, s)[j]
    ensures multiset(Insert(x, s)) == multiset(s) + multiset{x}
  {
    if |s| > 0 {
      assert s == [s[0]] + s[1..];
      if x > s[0] {
        InsertKeepsOrder(x, s[1..]);
        var rest := Insert(x, s[1..]);
        forall k | 0 <= k < |rest| ensures s[0] <= rest[k] {
          assert rest[k] in multiset(rest);
          assert rest[k] == x || rest[k] in s[1..];
        }
      }
    }
  }

  lemma FC05_MedianIsTheMiddleOfTheSameValues(s: seq<int>)
    ensures multiset(Sorted(s)) == multiset(s)
    ensures forall i, j :: 0 <= i < j < |s| ==> Sorted(s)[i] <= Sorted(s)[j]
    ensures |s| > 0 ==> TwiceMedian(s) == Sorted(s)[(|s| - 1) / 2] + Sorted(s)[|s| / 2]
  {
    if |s| > 0 {
      assert s == [s[0]] + s[1..];
      FC05_MedianIsTheMiddleOfTheSameValues(s[1..]);
      InsertKeepsOrder(s[0], Sorted(s[1..]));
    }
  }

  lemma RiseComesFromReadings(s: Series, target: int, need: int, k: int)
    requires need > 0 && 0 <= k < |Rises(s, target, need)|
    ensures RiseIn(s, Rises(s, target, need)[k].month, need) == Some(Rises(s, target, need)[k])
  {
    var third, second, first := RiseIn(s, target - 36, need), RiseIn(s, target - 24, need), RiseIn(s, target - 12, need);
    assert Rises(s, target, need) == Kept(target - 36, third) + Kept(target - 24, second) + Kept(target - 12, first);
    assert Rises(s, target, need)[k] in Kept(target - 36, third) || Rises(s, target, need)[k] in Kept(target - 24, second) || Rises(s, target, need)[k] in Kept(target - 12, first);
  }

  lemma FC05_ReportedNumbersAreExact(q: Request, r: Outlook, i: int, j: int, k: int)
    requires Acceptable(q, r) && Answers(q, r, i, j) && 0 <= k < |r.rows[i].history|
    ensures var line := r.rows[i].history[k];
      var before, after := Values(q.series[j].readings, line.month - 1), Values(q.series[j].readings, line.month);
      |before| >= Need(q.weekly) && |after| >= Need(q.weekly)
      && line.before.den > 0 && 2 * line.before.num == TwiceMedian(before) * line.before.den
      && line.after.den > 0 && 2 * line.after.num == TwiceMedian(after) * line.after.den
      && line.lift.den > 0 && 2 * line.lift.num == (TwiceMedian(after) - TwiceMedian(before)) * line.lift.den
  {
    RowFacts(q, r, i, j);
    assert LineFits(r.rows[i].history[k], Found(q, j)[k]);
    RiseComesFromReadings(q.series[j], r.target, Need(q.weekly), k);
  }

  ghost predicate InsufficientCase(rises: seq<Rise>) { |rises| < 3 }

  ghost predicate CandidateCase(rises: seq<Rise>) { |rises| >= 3 && Hits(rises) >= 2 }

  ghost predicate HoldCase(rises: seq<Rise>) { |rises| >= 3 && Hits(rises) <= 1 }

  lemma FC06_ExactlyOneClass(rises: seq<Rise>)
    ensures Classify(rises) == Insufficient <==> InsufficientCase(rises)
    ensures Classify(rises) == Candidate <==> CandidateCase(rises)
    ensures Classify(rises) == Hold <==> HoldCase(rises)
    ensures InsufficientCase(rises) || CandidateCase(rises) || HoldCase(rises)
    ensures !(InsufficientCase(rises) && CandidateCase(rises)) && !(InsufficientCase(rises) && HoldCase(rises)) && !(CandidateCase(rises) && HoldCase(rises))
  {
  }

  lemma HitsOfThree(rises: seq<Rise>)
    requires |rises| == 3
    ensures Hits(rises) == (if Hit(rises[0]) then 1 else 0) + (if Hit(rises[1]) then 1 else 0) + (if Hit(rises[2]) then 1 else 0)
  {
    var two := rises[1..];
    var one := two[1..];
    assert one[1..] == [];
    assert Hits(one) == if Hit(one[0]) then 1 else 0;
    assert Hits(two) == (if Hit(two[0]) then 1 else 0) + Hits(one);
  }

  lemma FC06_CandidateRoseInTwoOfThreeYears(q: Request, r: Outlook, i: int, j: int)
    requires Acceptable(q, r) && Answers(q, r, i, j) && r.rows[i].status == Candidate
    ensures |r.rows[i].history| == |Found(q, j)| == 3
    ensures exists a, b :: 0 <= a < b < 3 && r.rows[i].history[a].hit && r.rows[i].history[b].hit && Hit(Found(q, j)[a]) && Hit(Found(q, j)[b])
  {
    assert Holds(CandidateRule, q, r);
    RowFacts(q, r, i, j);
    var rises, history := Found(q, j), r.rows[i].history;
    assert |rises| <= 3;
    HitsOfThree(rises);
    assert LineFits(history[0], rises[0]) && LineFits(history[1], rises[1]) && LineFits(history[2], rises[2]);
    if Hit(rises[0]) && Hit(rises[1]) {
      assert history[0].hit && history[1].hit;
    } else if Hit(rises[0]) {
      assert history[0].hit && history[2].hit;
    } else {
      assert history[1].hit && history[2].hit;
    }
  }

  lemma RepeatCountsTwice(s: seq<string>, i: int, j: int)
    requires 0 <= i < j < |s| && s[i] == s[j]
    ensures multiset(s)[s[i]] >= 2
  {
    assert s == s[..i] + [s[i]] + s[i + 1..j] + [s[j]] + s[j + 1..];
  }

  lemma UniqueCountsOnce(s: seq<string>, x: string)
    requires forall i, j :: 0 <= i < j < |s| ==> s[i] != s[j]
    ensures multiset(s)[x] <= 1
  {
    if |s| > 0 {
      var head := s[..|s| - 1];
      assert s == head + [s[|s| - 1]];
      UniqueCountsOnce(head, x);
    }
  }

  lemma SameNamesOnce(given: seq<string>, told: seq<string>)
    requires multiset(told) == multiset(given)
    requires forall i, j :: 0 <= i < j < |given| ==> given[i] != given[j]
    ensures |told| == |given|
    ensures forall x :: x in given <==> x in told
    ensures forall i, j :: 0 <= i < j < |told| ==> told[i] != told[j]
  {
    assert |multiset(given)| == |given| && |multiset(told)| == |told|;
    forall x ensures x in given <==> x in told {
      assert x in given <==> x in multiset(given);
      assert x in told <==> x in multiset(told);
    }
    forall i, j | 0 <= i < j < |told| ensures told[i] != told[j] {
      if told[i] == told[j] {
        RepeatCountsTwice(told, i, j);
        UniqueCountsOnce(given, told[i]);
      }
    }
  }

  lemma FC07_EverySeriesAnsweredOnce(q: Request, r: Outlook)
    requires Acceptable(q, r)
    ensures |r.rows| == |q.series|
    ensures forall j :: 0 <= j < |q.series| ==> q.series[j].name in RowLabels(r.rows)
    ensures forall i :: 0 <= i < |r.rows| ==> r.rows[i].name in Labels(q.series)
    ensures forall i, k :: 0 <= i < k < |r.rows| ==> r.rows[i].name != r.rows[k].name
  {
    assert Holds(ExportValid, q, r) && Holds(Complete, q, r);
    var given, told := Labels(q.series), RowLabels(r.rows);
    SameNamesOnce(given, told);
    forall j | 0 <= j < |q.series| ensures q.series[j].name in told {
      assert given[j] in given;
    }
    forall i | 0 <= i < |r.rows| ensures r.rows[i].name in given {
      assert told[i] in told;
    }
    forall i, k | 0 <= i < k < |r.rows| ensures r.rows[i].name != r.rows[k].name {
      assert told[i] != told[k];
    }
  }

  lemma FC08_BadExportsRefused(q: Request, r: Outlook, j: int)
    requires Acceptable(q, r) && 0 <= j < |q.series|
    ensures forall i :: 0 <= i < |q.series[j].readings| ==> 0 <= q.series[j].readings[i].value <= 100
    ensures forall i, k :: 0 <= i < k < |q.series[j].readings| ==> q.series[j].readings[i].day != q.series[j].readings[k].day
    ensures q.weekly ==> forall i, k :: 0 <= i < |q.series[j].readings| && 0 <= k < |q.series[j].readings| ==> (q.series[j].readings[i].day - q.series[j].readings[k].day) % 7 == 0
    ensures forall i, k :: 0 <= i < k < |q.series| ==> q.series[i].name != q.series[k].name
  {
    assert Holds(ExportValid, q, r);
    assert ReadingsValid(q.weekly, q.series[j].readings);
  }

  lemma FC09_CandidatesComeFirst(q: Request, r: Outlook, i: int, j: int)
    requires Acceptable(q, r) && 0 <= i < j < |r.rows|
    ensures r.rows[j].status == Candidate ==> r.rows[i].status == Candidate
    ensures (r.rows[i].status == Candidate <==> r.rows[j].status == Candidate) ==> r.rows[i].hits >= r.rows[j].hits
  {
    assert Holds(Ordered, q, r);
    assert InOrder(r.rows[i], r.rows[j]);
  }

  lemma FC10_MiddleLiftIsExact(q: Request, r: Outlook, i: int, j: int)
    requires Acceptable(q, r) && Answers(q, r, i, j)
    ensures r.rows[i].middle.Some? <==> |r.rows[i].history| == 3
    ensures r.rows[i].middle.Some? ==>
      var rises := Found(q, j);
      |rises| == 3 && r.rows[i].middle.value.den > 0 && 4 * r.rows[i].middle.value.num == TwiceMedian([rises[0].after - rises[0].before, rises[1].after - rises[1].before, rises[2].after - rises[2].before]) * r.rows[i].middle.value.den
  {
    assert Holds(MiddleRule, q, r) && Holds(HistoryRule, q, r);
    assert |Found(q, j)| <= 3;
  }
}
