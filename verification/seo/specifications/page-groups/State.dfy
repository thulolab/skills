module GroupState {
  datatype Option<T> = None | Some(value: T)

  datatype Scope = Scope(path: string, key: string, deep: bool)

  const Migration := "migrate"

  datatype Group = Group(id: string, scopes: seq<Scope>, frozen: int, opener: string, day: int)

  datatype Entry = Entry(group: string, identity: string, url: string)

  datatype Evidence = Evidence(indexed: int, seen: int, start: int, end: int, captured: bool)

  datatype Approval = Approval(group: string, scopes: seq<string>, size: int, previous: int, day: int, named: bool, evidence: Evidence, version: int)

  datatype State = State(groups: seq<Group>, entries: seq<Entry>, articles: seq<string>, approvals: seq<Approval>)

  datatype Record = Missing | Corrupt | Present(state: State)

  datatype Page = Page(url: string, sources: seq<string>)

  datatype Twin = Twin(one: string, other: string)

  datatype Request = Request(today: int, published: seq<string>, pages: seq<Page>, twins: seq<Twin>, recording: bool, earlier: Option<seq<Group>>)

  function Covers(s: Scope, url: string): bool
  {
    s.path <= url && (s.deep || forall i :: |s.path| <= i < |url| - 1 ==> url[i] != '/')
  }

  function Reach(scopes: seq<Scope>, url: string): int
    ensures Reach(scopes, url) >= -1
  {
    if |scopes| == 0 then -1
    else
      var rest := Reach(scopes[1..], url);
      if Covers(scopes[0], url) && |scopes[0].path| > rest then |scopes[0].path| else rest
  }

  function Pick(groups: seq<Group>, url: string): int
    ensures -1 <= Pick(groups, url) < |groups|
  {
    if |groups| == 0 then -1
    else
      var last := |groups| - 1;
      var best := Pick(groups[..last], url);
      if Reach(groups[last].scopes, url) > (if best == -1 then -1 else Reach(groups[best].scopes, url)) then last else best
  }

  function GroupAt(groups: seq<Group>, url: string): string
  {
    var at := Pick(groups, url);
    if at == -1 then "" else groups[at].id
  }

  function Known(entries: seq<Entry>, url: string): Option<string>
  {
    if |entries| == 0 then None
    else if entries[0].url == url then Some(entries[0].identity)
    else Known(entries[1..], url)
  }

  function Live(pages: seq<Page>): set<string>
  {
    set i | 0 <= i < |pages| :: pages[i].url
  }

  function Carried(entries: seq<Entry>, live: set<string>, sources: seq<string>): Option<string>
  {
    if |sources| == 0 then None
    else if sources[0] !in live && Known(entries, sources[0]).Some? then Known(entries, sources[0])
    else Carried(entries, live, sources[1..])
  }

  function Identify(entries: seq<Entry>, live: set<string>, page: Page): string
  {
    if Known(entries, page.url).Some? then Known(entries, page.url).value
    else if Carried(entries, live, page.sources).Some? then Carried(entries, live, page.sources).value
    else page.url
  }

  function EntryOf(s: State, pages: seq<Page>, page: Page): Entry
  {
    Entry(GroupAt(s.groups, page.url), Identify(s.entries, Live(pages), page), page.url)
  }

  function Candidates(s: State, pages: seq<Page>): seq<Entry>
  {
    seq(|pages|, i requires 0 <= i < |pages| => EntryOf(s, pages, pages[i]))
  }

  function After(s: State, pages: seq<Page>): seq<Entry>
  {
    s.entries + Candidates(s, pages)
  }

  function Population(entries: seq<Entry>, group: string): set<string>
  {
    set i | 0 <= i < |entries| && entries[i].group == group :: entries[i].identity
  }
}
