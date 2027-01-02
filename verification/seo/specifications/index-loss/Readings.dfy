module IndexLossReadings {
  datatype Option<T> = None | Some(value: T)

  datatype State = Indexed | Discovered | Crawled | NotKnown | Duplicate | Blocked | Broken | Other | NotRead

  datatype Reading = Reading(state: State, published: Option<int>)

  datatype Index = Index(measure: string, complete: bool, indexed: int, eligible: int)

  datatype Sample = Sample(measure: string, pages: map<string, Reading>)

  datatype Traffic = Traffic(scope: seq<string>, complete: bool, start: int, end: int, clicks: int, impressions: int)

  datatype Snapshot = Snapshot(site: string, day: int, index: Option<Index>, sample: Option<Sample>, traffic: Option<Traffic>)

  datatype Event = Event(day: int, topic: string, what: string)

  datatype Plan = Plan(change: set<string>, hold: set<string>, hypothesis: string, start: int, review: int)

  datatype Facts = Facts(before: Snapshot, now: Snapshot, removed: map<string, int>)

  datatype Request = Request(site: string, asOf: int, facts: Facts, events: seq<Event>, plan: Option<Plan>)
}
