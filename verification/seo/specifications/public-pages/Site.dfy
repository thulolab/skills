module PublicSite {
  datatype Day = Dated(n: int) | Undated

  datatype End = Moved(to: int) | Closed

  datatype Said = Nothing | These(others: set<int>)

  datatype Alternate = Alternate(code: int, target: int, at: int)

  datatype Node = Node(kind: int, fields: set<int>)

  datatype Claim = Claim(says: int, shows: set<int>)

  datatype Page = Page(url: int, file: int, hidden: bool, code: int, canonicals: seq<int>, alternates: seq<Alternate>, links: set<int>, via: int, depth: int, blocked: int, unread: int, nodes: seq<Node>, claims: seq<Claim>, refs: set<int>)

  datatype Article = Article(url: int, lang: int, released: bool, recorded: Day, translations: Said, at: int)

  datatype Move = Move(from: int, end: End)

  datatype Entry = Entry(target: int, day: Day)

  datatype Feed = Feed(path: int, entries: seq<int>)

  datatype Plan = Plan(path: int, lang: int, at: int)

  datatype Policy = Policy(home: int, everyone: int, today: int, hidden: set<int>, published: seq<int>, moves: seq<Move>, articles: seq<Article>, feeds: seq<Plan>, required: map<int, set<int>>)

  datatype Release = Release(named: bool, output: int, counted: int, unread: int, files: set<int>, assets: set<int>, pages: seq<Page>, sitemap: seq<Entry>, feeds: seq<Feed>, llms: seq<int>)
}
