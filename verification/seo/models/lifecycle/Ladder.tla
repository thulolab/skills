---- MODULE Ladder ----
EXTENDS Naturals

CONSTANTS LastText, LastMoment

None == [source |-> 0]
Blank == [built |-> 0, shown |-> 0, out |-> 0, ping |-> 0, crawl |-> 0]

VARIABLES clock, head, settled, live, went, pinged, crawled, servedAs, sentAs, crawledAs, note, cert

vars == <<clock, head, settled, live, went, pinged, crawled, servedAs, sentAs, crawledAs, note, cert>>

Init ==
  /\ clock = 1 /\ head = 1 /\ settled = {} /\ live = 0
  /\ went = [t \in 1..LastText |-> 0]
  /\ pinged = 0 /\ crawled = 0
  /\ servedAs = {} /\ sentAs = {} /\ crawledAs = {}
  /\ note = Blank /\ cert = None

Tick == clock < LastMoment /\ clock' = clock + 1

Edit ==
  /\ Tick /\ head < LastText
  /\ head' = head + 1
  /\ UNCHANGED <<settled, live, went, pinged, crawled, servedAs, sentAs, crawledAs, note, cert>>

Settle ==
  /\ head \notin settled \/ note.built # head
  /\ settled' = settled \cup {head}
  /\ note' = [note EXCEPT !.built = head]
  /\ UNCHANGED <<clock, head, live, went, pinged, crawled, servedAs, sentAs, crawledAs, cert>>

Deploy(t) ==
  /\ Tick /\ t \in settled
  /\ t > live
  /\ live' = t
  /\ went' = [went EXCEPT ![t] = clock]
  /\ servedAs' = servedAs \cup {t}
  /\ UNCHANGED <<head, settled, pinged, crawled, sentAs, crawledAs, note, cert>>

Ping ==
  /\ Tick /\ live # 0
  /\ pinged' = clock
  /\ sentAs' = sentAs \cup {live}
  /\ UNCHANGED <<head, settled, live, went, crawled, servedAs, crawledAs, note, cert>>

Crawl ==
  /\ Tick /\ live # 0
  /\ crawled' = clock
  /\ crawledAs' = crawledAs \cup {live}
  /\ UNCHANGED <<head, settled, live, went, pinged, servedAs, sentAs, note, cert>>

Look ==
  /\ live # 0
  /\ note' = [note EXCEPT !.shown = live, !.out = went[live]]
  /\ UNCHANGED <<clock, head, settled, live, went, pinged, crawled, servedAs, sentAs, crawledAs, cert>>

CopyPing ==
  /\ note' = [note EXCEPT !.ping = pinged]
  /\ UNCHANGED <<clock, head, settled, live, went, pinged, crawled, servedAs, sentAs, crawledAs, cert>>

CopyCrawl ==
  /\ note' = [note EXCEPT !.crawl = crawled]
  /\ UNCHANGED <<clock, head, settled, live, went, pinged, crawled, servedAs, sentAs, crawledAs, cert>>

Issue ==
  /\ cert' = [source |-> head, note |-> note]
  /\ UNCHANGED <<clock, head, settled, live, went, pinged, crawled, servedAs, sentAs, crawledAs, note>>

Next == Edit \/ Settle \/ Ping \/ Crawl \/ Look \/ CopyPing \/ CopyCrawl \/ Issue \/ \E t \in 1..LastText : Deploy(t)

Spec == Init /\ [][Next]_vars

Stands == cert # None /\ cert.source = head
SaysDeployed == Stands /\ cert.note.built = cert.source /\ cert.note.shown = cert.source
SaysSubmitted == SaysDeployed /\ cert.note.ping >= cert.note.out
SaysIndexed == SaysDeployed /\ cert.note.crawl >= cert.note.out

DeployedIsTrue == SaysDeployed => head \in servedAs
SubmittedIsTrue == SaysSubmitted => head \in sentAs
IndexedIsTrue == SaysIndexed => head \in crawledAs
====
