module BudgetPolicy {
  datatype Attempt = Attempt(known: bool, charge: nat, hold: nat, age: int, free: bool, running: bool, confirmed: bool)
  datatype Call = Call(settled: bool, reserved: nat, attempts: seq<Attempt>)
  datatype Terms = Terms(cap: nat, prompts: nat, perCall: nat, tries: nat, window: nat)
  datatype Answer = Ok(reserved: nat) | Halt | Settled | Tries | Unknown | Prompts | Usd

  function CostOf(a: Attempt): nat { if a.known then a.charge else a.hold }
  predicate Counts(a: Attempt, window: nat) { !a.free && (!a.known || a.age < window) }
  predicate Live(c: Call, window: nat) { exists i | 0 <= i < |c.attempts| :: Counts(c.attempts[i], window) }
  function Spent(attempts: seq<Attempt>): nat {
    if |attempts| == 0 then 0 else Spent(attempts[..|attempts| - 1]) + CostOf(attempts[|attempts| - 1])
  }
  function Max(a: nat, b: nat): nat { if a < b then b else a }
  function Liability(c: Call, window: nat): nat {
    if !Live(c, window) then 0 else if c.settled then Spent(c.attempts) else Max(c.reserved, Spent(c.attempts))
  }
  function Total(calls: seq<Call>, window: nat): nat {
    if |calls| == 0 then 0 else Total(calls[..|calls| - 1], window) + Liability(calls[|calls| - 1], window)
  } by method {
    var k, sum := 0, 0;
    while k < |calls|
      invariant 0 <= k <= |calls|
      invariant sum == Total(calls[..k], window)
    {
      assert calls[..k + 1][..k] == calls[..k];
      sum := sum + Liability(calls[k], window);
      k := k + 1;
    }
    assert calls[..k] == calls;
    return sum;
  }
  function LiveCalls(calls: seq<Call>, window: nat): nat {
    if |calls| == 0 then 0 else LiveCalls(calls[..|calls| - 1], window) + (if Live(calls[|calls| - 1], window) then 1 else 0)
  } by method {
    var k, sum := 0, 0;
    while k < |calls|
      invariant 0 <= k <= |calls|
      invariant sum == LiveCalls(calls[..k], window)
    {
      assert calls[..k + 1][..k] == calls[..k];
      if Live(calls[k], window) { sum := sum + 1; }
      k := k + 1;
    }
    assert calls[..k] == calls;
    return sum;
  }
  predicate Over(a: Attempt) { a.known && a.charge > a.hold && !a.confirmed }
  predicate Overrun(c: Call) { exists i | 0 <= i < |c.attempts| :: Over(c.attempts[i]) }
  function Tried(attempts: seq<Attempt>): nat {
    if |attempts| == 0 then 0 else Tried(attempts[..|attempts| - 1]) + (if attempts[|attempts| - 1].free then 0 else 1)
  }
  predicate Open(c: Call) { exists i | 0 <= i < |c.attempts| :: !c.attempts[i].known && c.attempts[i].running }

  function Others(calls: seq<Call>, i: nat): seq<Call>
    requires i <= |calls|
  {
    if i == |calls| then calls else calls[..i] + calls[i + 1..]
  }
  function Needed(calls: seq<Call>, i: nat, t: Terms): nat
    requires i <= |calls|
  {
    if i == |calls| then t.perCall * t.tries else Max(calls[i].reserved, Spent(calls[i].attempts) + t.perCall)
  }

  function Admission(calls: seq<Call>, i: nat, t: Terms): Answer
    requires i <= |calls|
  {
    if exists k | 0 <= k < |calls| :: Overrun(calls[k]) then Halt
    else if i < |calls| && calls[i].settled then Settled
    else if i < |calls| && Tried(calls[i].attempts) >= t.tries then Tries
    else if i < |calls| && Open(calls[i]) then Unknown
    else if !(i < |calls| && Live(calls[i], t.window)) && LiveCalls(Others(calls, i), t.window) >= t.prompts then Prompts
    else if Total(Others(calls, i), t.window) + Needed(calls, i, t) > t.cap then Usd
    else Ok(Needed(calls, i, t))
  }

  function Sent(t: Terms): Attempt { Attempt(false, 0, t.perCall, 0, false, true, false) }

  function Begin(calls: seq<Call>, i: nat, t: Terms): seq<Call>
    requires i <= |calls|
  {
    match Admission(calls, i, t)
    case Ok(reserved) =>
      if i == |calls| then calls + [Call(false, reserved, [Sent(t)])]
      else calls[i := Call(false, reserved, calls[i].attempts + [Sent(t)])]
    case _ => calls
  }

  function Finish(c: Call, j: nat, charge: nat, done: bool): Call
    requires j < |c.attempts|
  {
    c.(attempts := c.attempts[j := c.attempts[j].(known := true, charge := charge, age := 0, running := false)], settled := c.settled || done)
  }

  predicate KeptAsk(before: Attempt, after: Attempt) {
    before.hold == after.hold && (before.confirmed ==> after.confirmed)
    && (before.known ==> after.known && after.free == before.free && (after.charge == before.charge || after.confirmed))
  }
  predicate KeptCall(before: Call, after: Call) {
    |before.attempts| <= |after.attempts| && (before.settled ==> after.settled) && before.reserved <= after.reserved
    && forall i | 0 <= i < |before.attempts| :: KeptAsk(before.attempts[i], after.attempts[i])
  }

  function Later(c: Call, days: nat): Call {
    c.(attempts := seq(|c.attempts|, k requires 0 <= k < |c.attempts| => c.attempts[k].(age := c.attempts[k].age + days)))
  }
}
