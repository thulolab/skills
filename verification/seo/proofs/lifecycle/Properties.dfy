include "../../specifications/lifecycle/Checker.dfy"

module LifecycleProperties {
  import opened LifecycleTypes
  import opened LifecycleRecord
  import opened LifecycleDays
  import opened LifecyclePolicy

  lemma ClearBelow(q: Record, place: nat, lower: nat)
    requires lower < place <= |Ladder| && Clear(q, place)
    ensures StateAt(q, lower) == Done || StateAt(q, lower) == Skipped
  {
    if lower < place - 1 { ClearBelow(q, place - 1, lower); }
  }

  lemma Standing(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && place < |Ladder| && place < |r.states| && r.states[place] == Done
    ensures StateAt(q, place) == Done && Own(q, Ladder[place]) == Done && Clear(q, place)
  {
    assert Holds(Followed, q, r);
  }

  lemma Required(q: Record, r: Report, place: nat, lower: nat)
    requires Acceptable(q, r) && lower < place < |Ladder| && lower < 4 && place < |r.states| && r.states[place] == Done
    ensures Own(q, Ladder[lower]) == Done && StateAt(q, lower) == Done
  {
    Standing(q, r, place);
    ClearBelow(q, place, lower);
    assert Holds(Scoped, q, r);
  }

  lemma LIF01_ADoneRungHasItsOwnRecord(q: Record, r: Report)
    requires Acceptable(q, r)
    ensures |r.states| == 7
    ensures r.states[0] == Done ==> q.staged.Some? && q.staged.value.passed
    ensures r.states[1] == Done ==> q.settled.Some? && q.settled.value.passed && q.build.Some?
    ensures r.states[2] == Done ==> q.look.Some? && q.look.value.passed && q.look.value.taken <= q.look.value.judged
    ensures r.states[3] == Done ==> q.deployment.Some? && q.live.Some? && q.live.value.passed
    ensures r.states[4] == Done ==> q.sent.Some? && q.sent.value.accepted
    ensures r.states[5] == Done ==> q.reading.Some? && q.reading.value.indexed
    ensures r.states[6] == Done ==> q.asked.Some?
  {
    assert Holds(Followed, q, r);
  }

  lemma LIF02_EveryEarlierRungIsPassedOrLeftOut(q: Record, r: Report, place: nat, lower: nat)
    requires Acceptable(q, r) && lower < place < 7 && place < |r.states| && r.states[place] == Done
    ensures r.states[lower] == Done || r.states[lower] == Skipped
    ensures lower < 4 ==> r.states[lower] == Done
  {
    assert Holds(Followed, q, r);
    Standing(q, r, place);
    ClearBelow(q, place, lower);
    if lower < 4 { Required(q, r, place, lower); }
  }

  lemma LIF02_TheHighestRungIsTheLastOneDone(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && place < 7 && |r.states| == 7
    ensures r.states[place] == Done ==> r.reached.Some? && exists top :: place <= top < 7 && r.reached.value == Ladder[top] && r.states[top] == Done
    ensures (forall i :: 0 <= i < 7 ==> r.states[i] != Done) ==> r.reached.None?
  {
    assert Holds(Followed, q, r);
    TopIsLast(q, 7, place);
    if r.reached.Some? {
      var top :| 0 <= top < 7 && StateAt(q, top) == Done && r.reached.value == Ladder[top];
      assert r.states[top] == Done;
    }
  }

  lemma TopIsLast(q: Record, below: nat, place: nat)
    requires below <= 7 && place < 7
    ensures place < below && StateAt(q, place) == Done ==> Top(q, below).Some? && exists top :: place <= top < below && Top(q, below).value == Ladder[top] && StateAt(q, top) == Done
    ensures Top(q, below).Some? ==> exists top :: 0 <= top < below && StateAt(q, top) == Done && Top(q, below).value == Ladder[top]
  {
    if below > 0 {
      if StateAt(q, below - 1) == Done {
        assert Top(q, below).Some? && Top(q, below).value == Ladder[below - 1];
      } else {
        TopIsLast(q, below - 1, place);
        assert Top(q, below) == Top(q, below - 1);
      }
    }
  }

  lemma LIF03_AChangedSourceTakesEveryRungDown(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && place < 7 && place < |r.states|
    requires q.staged.Some? ==> q.staged.value.source != q.source
    ensures r.states[place] != Done && r.reached.None?
  {
    assert Holds(Followed, q, r);
    assert Holds(Scoped, q, r);
    forall i | 0 <= i < 7 ensures StateAt(q, i) != Done {
      if StateAt(q, i) == Done && i > 0 { ClearBelow(q, i, 0); }
    }
    TopIsLast(q, 7, 0);
  }

  lemma LIF03_ARungAboveTheBuildRestsOnThisText(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && 1 <= place < 7 && place < |r.states| && r.states[place] == Done
    ensures q.settled.Some? && q.settled.value.source == q.source && q.staged.Some? && q.staged.value.source == q.source
  {
    Standing(q, r, place);
    Required(q, r, place, 0);
    if place > 1 { Required(q, r, place, 1); }
  }

  lemma LIF04_TheBuildIsCommittedAndTheOneThatRan(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && 1 <= place < 7 && place < |r.states| && r.states[place] == Done
    ensures q.build.Some? && q.settled.Some? && !q.build.value.dirty
    ensures q.settled.value.commit == q.build.value.commit && q.settled.value.output == q.build.value.output
  {
    Standing(q, r, place);
    if place > 1 { Required(q, r, place, 1); }
  }

  lemma LIF05_AnArticleHasAVerdictOnThisText(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && 1 <= place < 7 && place < |r.states| && r.states[place] == Done
    requires q.build.Some? && q.build.value.article
    ensures q.verdict == Some(Verdict(q.url, q.text))
  {
    Standing(q, r, place);
    if place > 1 { Required(q, r, place, 1); }
  }

  lemma LIF06_ThePicturesAreOfThisBuild(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && 2 <= place < 7 && place < |r.states| && r.states[place] == Done
    ensures q.look.Some? && q.build.Some? && q.build.value.file == Some(q.look.value.file)
  {
    Standing(q, r, place);
    if place > 2 { Required(q, r, place, 2); }
  }

  lemma LIF07_TheLivePageIsThisBuild(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && 3 <= place < 7 && place < |r.states| && r.states[place] == Done
    ensures q.build.Some? && q.deployment.Some? && q.live.Some?
    ensures q.deployment.value.production && q.deployment.value.commit == q.build.value.commit
    ensures q.live.value.url == q.url && q.live.value.same && q.build.value.file == Some(q.live.value.file)
    ensures q.live.value.passed && q.deployment.value.at <= q.live.value.at
  {
    Standing(q, r, place);
    if place > 3 { Required(q, r, place, 3); }
  }

  lemma LIF08_AHeldPageIsNotOut(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && place < 7 && place < |r.states| && r.states[place] == Done
    ensures 2 <= place && q.build.Some? ==> !q.build.value.held
    ensures 3 <= place && q.plan.Some? ==> q.deployment.Some? && q.plan.value <= q.deployment.value.at
  {
    Standing(q, r, place);
    if place > 2 { Required(q, r, place, 2); }
    if place > 3 { Required(q, r, place, 3); }
  }

  lemma LIF09_TheOwnerSaidYesFirst(q: Record, r: Report)
    requires Acceptable(q, r) && |r.states| == 7
    ensures r.states[3] == Done ==> exists i :: 0 <= i < |q.yeses| && q.yeses[i].act == Release && q.yeses[i].source == q.source && q.deployment.Some? && q.yeses[i].at <= q.deployment.value.at
    ensures r.states[4] == Done ==> exists i :: 0 <= i < |q.yeses| && q.yeses[i].act == Submit && q.yeses[i].source == q.source && q.sent.Some? && q.yeses[i].at <= q.sent.value.at
  {
    assert Holds(Followed, q, r);
  }

  lemma LIF10_ThisAddressWasSentAfterItWentLive(q: Record, r: Report)
    requires Acceptable(q, r) && |r.states| == 7 && r.states[4] == Done
    ensures q.sent.Some? && q.sent.value.url == q.url && q.sent.value.accepted && !q.sent.value.waiting
    ensures q.deployment.Some? && q.deployment.value.at <= q.sent.value.at
  {
    Standing(q, r, 4);
  }

  lemma LIF11_TheIndexHoldsThisTextAtThisAddress(q: Record, r: Report)
    requires Acceptable(q, r) && |r.states| == 7 && r.states[5] == Done
    ensures q.reading.Some? && q.reading.value.url == q.url && q.reading.value.indexed && q.reading.value.canonical == q.url
    ensures q.deployment.Some? && q.deployment.value.at <= q.reading.value.crawled
  {
    Standing(q, r, 5);
  }

  lemma LIF12_EveryPromptWasAskedAgain(q: Record, r: Report)
    requires Acceptable(q, r) && |r.states| == 7 && r.states[6] == Done
    ensures q.prompts != [] && q.asked.Some? && q.deployment.Some?
    ensures forall asked :: asked in q.prompts ==> exists row :: row in q.asked.value.rows && row.prompt == asked
    ensures q.asked.value.first >= Midnight(q.deployment.value.at) + 14 * 86400000
  {
    Standing(q, r, 6);
    assert Holds(Scoped, q, r);
    assert OwnAnswered(q) == Done;
    var rows := q.asked.value.rows;
    assert Asks(q, rows);
    forall asked | asked in q.prompts ensures exists row :: row in q.asked.value.rows && row.prompt == asked {
      var i :| 0 <= i < |q.prompts| && q.prompts[i] == asked;
      var k :| 0 <= k < |rows| && rows[k].prompt == q.prompts[i];
      assert rows[k] in q.asked.value.rows;
    }
  }

  function Marked(prompts: seq<Name>, rows: seq<Row>, link: Link): set<int>
  {
    set i | 0 <= i < |rows| && rows[i].prompt in prompts && rows[i].link == link
  }

  function Share(c: Cites, link: Link): int
  {
    match link
    case Linked => c.cited
    case Unread => c.unread
    case Unlinked => c.answers - c.cited - c.unread
  }

  lemma CountsMarked(prompts: seq<Name>, rows: seq<Row>, link: Link)
    ensures Share(Counted(prompts, rows), link) == |Marked(prompts, rows, link)|
    ensures 0 <= Counted(prompts, rows).answers <= |rows|
  {
    if rows != [] {
      CountsMarked(prompts, rows[1..], link);
      var rest := Marked(prompts, rows[1..], link);
      var moved := set i | i in rest :: i + 1;
      Shifted(rest, moved);
      var first := if rows[0].prompt in prompts && rows[0].link == link then {0} else {};
      assert Marked(prompts, rows, link) == first + moved by {
        forall i | i in Marked(prompts, rows, link) ensures i in first + moved {
          if i > 0 { assert rows[1..][i - 1] == rows[i]; assert i - 1 in rest; }
        }
      }
      assert first !! moved;
    }
  }

  lemma Shifted(rest: set<int>, moved: set<int>)
    requires moved == set i | i in rest :: i + 1
    ensures |moved| == |rest|
  {
    if rest != {} {
      var one :| one in rest;
      var less := rest - {one};
      var fewer := set i | i in less :: i + 1;
      Shifted(less, fewer);
      assert one + 1 !in fewer;
      forall i | i in moved ensures i in fewer + {one + 1} { assert i - 1 in rest; if i - 1 != one { assert i - 1 in less; assert (i - 1) + 1 in fewer; } }
      forall i | i in fewer + {one + 1} ensures i in moved { assert i - 1 in rest; }
      assert moved == fewer + {one + 1};
    }
  }

  lemma LIF12_AnAnswerIsNotACitation(q: Record, r: Report)
    requires Acceptable(q, r) && |r.states| == 7
    ensures r.cites.Some? <==> r.states[6] == Done
    ensures r.cites.Some? ==> q.asked.Some? && r.cites.value.cited == |Marked(q.prompts, q.asked.value.rows, Linked)| && r.cites.value.cited <= r.cites.value.answers
  {
    assert Holds(Followed, q, r);
    if q.asked.Some? {
      CountsMarked(q.prompts, q.asked.value.rows, Linked);
      CountsMarked(q.prompts, q.asked.value.rows, Unlinked);
      CountsMarked(q.prompts, q.asked.value.rows, Unread);
    }
  }

  lemma LIF12_AnUnreadAnswerIsNotAMissingLink(q: Record, r: Report)
    requires Acceptable(q, r) && r.cites.Some?
    ensures q.asked.Some? && r.cites.value.unread == |Marked(q.prompts, q.asked.value.rows, Unread)|
    ensures r.cites.value.answers - r.cites.value.unread - r.cites.value.cited == |Marked(q.prompts, q.asked.value.rows, Unlinked)|
  {
    assert Holds(Followed, q, r);
    CountsMarked(q.prompts, q.asked.value.rows, Unread);
    CountsMarked(q.prompts, q.asked.value.rows, Unlinked);
  }

  lemma LIF13_ALeftOutRungHasAReasonAndIsNeverDone(q: Record, r: Report, place: nat)
    requires Acceptable(q, r) && place < 7 && |r.states| == 7
    ensures r.states[place] == Skipped ==> place >= 4 && r.reached != Some(Ladder[place]) && exists i :: 0 <= i < |q.skips| && q.skips[i].rung == Ladder[place] && q.skips[i].reasoned
    ensures LeftOut(q, Ladder[place]) ==> r.states[place] == Skipped
  {
    assert Holds(Followed, q, r);
    assert Holds(Scoped, q, r);
    TopIsLast(q, 7, place);
    assert forall i, j :: 0 <= i < j < 7 ==> Ladder[i] != Ladder[j];
  }

  lemma LIF13_ThePageSaysWhetherAssistantsAreAsked(q: Record, r: Report)
    requires Acceptable(q, r)
    ensures q.prompts == [] <==> LeftOut(q, Answered)
  {
    assert Holds(Scoped, q, r);
  }

  lemma LIF14_TheRecordIsOfThisSiteAndNothingIsLaterThanTheNextDay(q: Record, r: Report)
    requires Acceptable(q, r)
    ensures q.host == q.site
    ensures q.staged.Some? ==> q.staged.value.at < q.today + 2 * 86400000
    ensures q.settled.Some? ==> q.settled.value.at < q.today + 2 * 86400000
    ensures q.look.Some? ==> q.look.value.judged < q.today + 2 * 86400000
    ensures q.deployment.Some? ==> q.deployment.value.at < q.today + 2 * 86400000
    ensures q.live.Some? ==> q.live.value.at < q.today + 2 * 86400000
    ensures q.sent.Some? ==> q.sent.value.at < q.today + 2 * 86400000
    ensures q.reading.Some? ==> q.reading.value.day < q.today + 2 * 86400000
    ensures q.reading.Some? ==> q.reading.value.crawled < q.today + 2 * 86400000
    ensures q.reading.Some? ==> q.reading.value.crawled < q.reading.value.day + 2 * 86400000
    ensures q.asked.Some? ==> q.asked.value.first <= q.asked.value.last < q.today + 2 * 86400000
    ensures forall i :: 0 <= i < |q.yeses| ==> q.yeses[i].at < q.today + 2 * 86400000
  {
    assert Holds(OwnSite, q, r);
    assert Holds(Dated, q, r);
  }

  lemma LIF15_AWaitingRungHasItsDay(q: Record, r: Report)
    requires Acceptable(q, r) && |r.states| == 7 && |r.dues| == 7 && r.states[3] == Done
    ensures q.deployment.Some?
    ensures r.states[5] != Done && r.states[5] != Skipped ==> r.dues[5] == Some(Midnight(q.deployment.value.at) + 7 * 86400000)
    ensures r.states[6] != Done && r.states[6] != Skipped ==> r.dues[6] == Some(Midnight(q.deployment.value.at) + 14 * 86400000)
  {
    Standing(q, r, 3);
    assert Holds(Followed, q, r);
  }

  lemma OldestIsTheLeast(prompts: seq<Name>, rows: seq<Row>)
    ensures Oldest(prompts, rows).None? <==> forall row :: row in rows ==> row.prompt !in prompts
    ensures Oldest(prompts, rows).Some? ==> exists row :: row in rows && row.prompt in prompts && row.at == Oldest(prompts, rows).value && forall other :: other in rows && other.prompt in prompts ==> row.at <= other.at
  {
    if rows != [] {
      OldestIsTheLeast(prompts, rows[1..]);
      assert forall row :: row in rows <==> row == rows[0] || row in rows[1..];
      if rows[0].prompt in prompts && Oldest(prompts, rows) == Some(rows[0].at) { assert rows[0] in rows; }
    }
  }

  predicate Supports(q: Record)
  {
    q.reading.Some? && q.deployment.Some? && q.reading.value.url == q.url && q.reading.value.indexed && q.reading.value.canonical == q.url && q.deployment.value.at <= q.reading.value.crawled
  }

  lemma LIF18_TheDayIsOfTheReadingBehindTheHighestRung(q: Record, r: Report)
    requires Acceptable(q, r)
    ensures r.read.Some? <==> r.reached.Some?
    ensures r.reached == Some(Staged) ==> q.staged.Some? && r.read == Some(Midnight(q.staged.value.at))
    ensures r.reached == Some(Settled) ==> q.settled.Some? && r.read == Some(Midnight(q.settled.value.at))
    ensures r.reached == Some(Seen) ==> q.look.Some? && r.read == Some(Midnight(q.look.value.judged))
    ensures r.reached == Some(Deployed) || r.reached == Some(Submitted) ==> exists at :: r.read == Some(Midnight(at)) && ((q.live.Some? && at == q.live.value.at) || (Supports(q) && at == q.reading.value.day))
    ensures r.reached == Some(Indexed) ==> q.reading.Some? && r.read == Some(Midnight(q.reading.value.day))
    ensures r.reached == Some(Answered) ==> q.asked.Some? && exists row :: row in q.asked.value.rows && row.prompt in q.prompts && r.read == Some(Midnight(row.at)) && forall other :: other in q.asked.value.rows && other.prompt in q.prompts ==> row.at <= other.at
  {
    assert Holds(Followed, q, r);
    TopIsLast(q, 7, 0);
    if r.reached.Some? {
      var top :| 0 <= top < 7 && StateAt(q, top) == Done && r.reached.value == Ladder[top];
      assert Own(q, Ladder[top]) == Done;
      var held := OwnIndexed(q) == Done;
      if top == 4 { ClearBelow(q, 4, 3); assert Holds(Scoped, q, r); }
      if top == 6 {
        LIF12_EveryPromptWasAskedAgain(q, r);
        assert q.prompts[0] in q.prompts;
        OldestIsTheLeast(q.prompts, q.asked.value.rows);
      }
      assert MomentOf(q, Ladder[top], held).Some?;
      assert r.read == Some(Midnight(MomentOf(q, Ladder[top], held).value));
    }
  }

  lemma SamePromptsAsked(q: Record, other: Record, rows: seq<Row>)
    requires other.prompts == q.prompts && Asks(q, rows)
    ensures Asks(other, rows)
  {
    if !Asks(other, rows) {
      var i :| 0 <= i < |other.prompts| && !exists k :: 0 <= k < |rows| && rows[k].prompt == other.prompts[i];
      var asked := q.prompts[i];
      var k :| 0 <= k < |rows| && rows[k].prompt == asked;
      assert rows[k].prompt == other.prompts[i];
    }
  }

  lemma TheDayChangesNoState(q: Record, later: int, place: nat)
    requires place < 7
    ensures StateAt(q.(today := later), place) == StateAt(q, place)
    ensures Clear(q.(today := later), place) == Clear(q, place)
  {
    var moved := q.(today := later);
    if place > 0 { TheDayChangesNoState(q, later, place - 1); }
    assert LeftOut(moved, Ladder[place]) == LeftOut(q, Ladder[place]);
    assert forall act, at :: Allowed(moved, act, at) == Allowed(q, act, at);
    if q.asked.Some? {
      if Asks(q, q.asked.value.rows) { SamePromptsAsked(q, moved, q.asked.value.rows); }
      if Asks(moved, q.asked.value.rows) { SamePromptsAsked(moved, q, q.asked.value.rows); }
    }
    assert OwnDeployed(moved) == OwnDeployed(q);
    assert OwnSubmitted(moved) == OwnSubmitted(q);
    assert OwnAnswered(moved) == OwnAnswered(q);
    assert Own(moved, Ladder[place]) == Own(q, Ladder[place]);
  }

  lemma TheDayChangesNoTop(q: Record, later: int, below: nat)
    requires below <= 7
    ensures Top(q.(today := later), below) == Top(q, below)
  {
    if below > 0 {
      TheDayChangesNoState(q, later, below - 1);
      TheDayChangesNoTop(q, later, below - 1);
    }
  }

  lemma LIF18_IssuingAgainKeepsTheDay(q: Record, r: Report, later: int, again: Report)
    requires Acceptable(q, r) && Acceptable(q.(today := later), again)
    ensures again.read == r.read && again.reached == r.reached
  {
    assert Holds(Followed, q, r);
    assert Holds(Followed, q.(today := later), again);
    TheDayChangesNoTop(q, later, 7);
  }

  lemma LIF16_OneVerdictFollowsAndItIsAccepted(q: Record, r: Report)
    requires q.host == q.site && ScopeSound(q) && TimesReal(q)
    ensures Acceptable(q, r) <==> r == Written(q)
  {
    if r == Written(q) {
      forall rule: Rule ensures Holds(rule, q, r) { match rule { case OwnSite => case Scoped => case Dated => case Followed => } }
    } else {
      assert !Holds(Followed, q, r);
    }
  }
}
