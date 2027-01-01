---- MODULE Takeover_TTrace_1798779385 ----
EXTENDS Sequences, Takeover, TLCExt, Takeover_TEConstants, Toolbox, Naturals, TLC

_expression ==
    LET Takeover_TEExpression == INSTANCE Takeover_TEExpression
    IN Takeover_TEExpression!expression
----

_trace ==
    LET Takeover_TETrace == INSTANCE Takeover_TETrace
    IN Takeover_TETrace!trace
----

_inv ==
    ~(
        TLCGet("level") = Len(_TETrace)
        /\
        file = (p2)
        /\
        guard = ("nobody")
        /\
        step = ((p1 :> "writing" @@ p2 :> "writing" @@ p3 :> "start"))
    )
----

_init ==
    /\ guard = _TETrace[1].guard
    /\ step = _TETrace[1].step
    /\ file = _TETrace[1].file
----

_next ==
    /\ \E i,j \in DOMAIN _TETrace:
        /\ \/ /\ j = i + 1
              /\ i = TLCGet("level")
        /\ guard  = _TETrace[i].guard
        /\ guard' = _TETrace[j].guard
        /\ step  = _TETrace[i].step
        /\ step' = _TETrace[j].step
        /\ file  = _TETrace[i].file
        /\ file' = _TETrace[j].file

\* Uncomment the ASSUME below to write the states of the error trace
\* to the given file in Json format. Note that you can pass any tuple
\* to `JsonSerialize`. For example, a sub-sequence of _TETrace.
    \* ASSUME
    \*     LET J == INSTANCE Json
    \*         IN J!JsonSerialize("Takeover_TTrace_1798779385.json", _TETrace)

=============================================================================

 Note that you can extract this module `Takeover_TEExpression`
  to a dedicated file to reuse `expression` (the module in the 
  dedicated `Takeover_TEExpression.tla` file takes precedence 
  over the module `Takeover_TEExpression` below).

---- MODULE Takeover_TEExpression ----
EXTENDS Sequences, Takeover, TLCExt, Takeover_TEConstants, Toolbox, Naturals, TLC

expression == 
    [
        \* To hide variables of the `Takeover` spec from the error trace,
        \* remove the variables below.  The trace will be written in the order
        \* of the fields of this record.
        guard |-> guard
        ,step |-> step
        ,file |-> file
        
        \* Put additional constant-, state-, and action-level expressions here:
        \* ,_stateNumber |-> _TEPosition
        \* ,_guardUnchanged |-> guard = guard'
        
        \* Format the `guard` variable as Json value.
        \* ,_guardJson |->
        \*     LET J == INSTANCE Json
        \*     IN J!ToJson(guard)
        
        \* Lastly, you may build expressions over arbitrary sets of states by
        \* leveraging the _TETrace operator.  For example, this is how to
        \* count the number of times a spec variable changed up to the current
        \* state in the trace.
        \* ,_guardModCount |->
        \*     LET F[s \in DOMAIN _TETrace] ==
        \*         IF s = 1 THEN 0
        \*         ELSE IF _TETrace[s].guard # _TETrace[s-1].guard
        \*             THEN 1 + F[s-1] ELSE F[s-1]
        \*     IN F[_TEPosition - 1]
    ]

=============================================================================



Parsing and semantic processing can take forever if the trace below is long.
 In this case, it is advised to uncomment the module below to deserialize the
 trace from a generated binary file.

\*
\*---- MODULE Takeover_TETrace ----
\*EXTENDS IOUtils, Takeover, Takeover_TEConstants, TLC
\*
\*trace == IODeserialize("Takeover_TTrace_1798779385.bin", TRUE)
\*
\*=============================================================================
\*

---- MODULE Takeover_TETrace ----
EXTENDS Takeover, Takeover_TEConstants, TLC

trace == 
    <<
    ([file |-> "dead",guard |-> "nobody",step |-> (p1 :> "start" @@ p2 :> "start" @@ p3 :> "start")]),
    ([file |-> "dead",guard |-> "nobody",step |-> (p1 :> "wants guard" @@ p2 :> "start" @@ p3 :> "start")]),
    ([file |-> "dead",guard |-> p1,step |-> (p1 :> "guarding" @@ p2 :> "start" @@ p3 :> "start")]),
    ([file |-> "dead",guard |-> p1,step |-> (p1 :> "judged dead" @@ p2 :> "start" @@ p3 :> "start")]),
    ([file |-> "dead",guard |-> p1,step |-> (p1 :> "judged dead" @@ p2 :> "wants guard" @@ p3 :> "start")]),
    ([file |-> "dead",guard |-> "nobody",step |-> (p1 :> "judged dead" @@ p2 :> "start" @@ p3 :> "start")]),
    ([file |-> "dead",guard |-> "nobody",step |-> (p1 :> "judged dead" @@ p2 :> "wants guard" @@ p3 :> "start")]),
    ([file |-> "dead",guard |-> p2,step |-> (p1 :> "judged dead" @@ p2 :> "guarding" @@ p3 :> "start")]),
    ([file |-> "dead",guard |-> p2,step |-> (p1 :> "judged dead" @@ p2 :> "judged dead" @@ p3 :> "start")]),
    ([file |-> "nobody",guard |-> p2,step |-> (p1 :> "create" @@ p2 :> "judged dead" @@ p3 :> "start")]),
    ([file |-> p1,guard |-> "nobody",step |-> (p1 :> "writing" @@ p2 :> "judged dead" @@ p3 :> "start")]),
    ([file |-> "nobody",guard |-> "nobody",step |-> (p1 :> "writing" @@ p2 :> "create" @@ p3 :> "start")]),
    ([file |-> p2,guard |-> "nobody",step |-> (p1 :> "writing" @@ p2 :> "writing" @@ p3 :> "start")])
    >>
----


=============================================================================

---- MODULE Takeover_TEConstants ----
EXTENDS Takeover

CONSTANTS p1, p2, p3

=============================================================================

---- CONFIG Takeover_TTrace_1798779385 ----
CONSTANTS
    Processes = { p1 , p2 , p3 }
    p1 = p1
    p2 = p2
    p3 = p3

INVARIANT
    _inv

CHECK_DEADLOCK
    \* CHECK_DEADLOCK off because of PROPERTY or INVARIANT above.
    FALSE

INIT
    _init

NEXT
    _next

CONSTANT
    _TETrace <- _trace

ALIAS
    _expression
=============================================================================
\* Generated on Fri Jan 01 10:41:25 NPT 2027