include "View.dfy"

module PublicPolicy {
  import opened PublicSite
  import opened PublicView

  predicate IsPublic(r: Release, at: int, url: int)
  {
    0 <= at < |r.pages| && r.pages[at].url == url && !r.pages[at].hidden
  }

  predicate Names(alternates: seq<Alternate>, code: int, target: int)
  {
    exists k :: 0 <= k < |alternates| && alternates[k].code == code && alternates[k].target == target
  }

  predicate PageOnce(r: Release, i: int)
    requires 0 <= i < |r.pages|
  {
    (i > 0 ==> r.pages[i - 1].url < r.pages[i].url) && r.pages[i].file in r.files
  }

  predicate MoveOk(p: Policy, r: Release, v: View, i: int)
    requires 0 <= i < |p.moves|
  {
    var m := p.moves[i];
    (i > 0 ==> p.moves[i - 1].from < m.from)
    && m.from !in v.built && m.from !in r.assets
    && (m.end.Moved? ==> m.end.to in v.public || m.end.to in r.assets)
  }

  predicate CanonicalOk(v: View, page: Page)
  {
    if page.hidden then forall k :: 0 <= k < |page.canonicals| ==> page.canonicals[k] == page.url || page.canonicals[k] in v.public
    else page.canonicals == [page.url]
  }

  predicate AlternateOk(p: Policy, r: Release, alternates: seq<Alternate>, k: int)
    requires 0 <= k < |alternates|
  {
    var a := alternates[k];
    (k > 0 ==> alternates[k - 1].code < a.code)
    && IsPublic(r, a.at, a.target)
    && (a.code == p.everyone || r.pages[a.at].code == a.code)
  }

  predicate AlternatesOk(p: Policy, r: Release, page: Page)
  {
    page.hidden || page.alternates == [] || (
      Names(page.alternates, page.code, page.url)
      && forall k :: 0 <= k < |page.alternates| ==> AlternateOk(p, r, page.alternates, k))
  }

  predicate ReciprocalOk(r: Release, page: Page)
  {
    page.hidden || forall k :: 0 <= k < |page.alternates| ==>
      var at := page.alternates[k].at;
      0 <= at < |r.pages| && r.pages[at].alternates == page.alternates
  }

  predicate OneContentOk(r: Release, v: View, a: Article)
  {
    !IsPublic(r, a.at, a.url) || a.translations.Nothing? || (
      var alternates := r.pages[a.at].alternates;
      (forall k :: 0 <= k < |alternates| ==> alternates[k].target == a.url || alternates[k].target in a.translations.others)
      && (forall o :: o in a.translations.others && o in v.public ==> exists k :: 0 <= k < |alternates| && alternates[k].target == o))
  }

  predicate EntryOk(p: Policy, r: Release, v: View, i: int)
    requires 0 <= i < |r.sitemap|
  {
    var e := r.sitemap[i];
    (i > 0 ==> r.sitemap[i - 1].target < e.target)
    && (e.target in v.public || e.target in r.assets)
    && e.day.Dated? && e.day.n <= p.today + 1
  }

  predicate FeedOk(v: View, f: Feed)
  {
    forall k :: 0 <= k < |f.entries| ==> (k > 0 ==> f.entries[k - 1] < f.entries[k]) && f.entries[k] in v.public
  }

  predicate FeedWhole(r: Release, v: View, plan: Plan)
  {
    0 <= plan.at < |r.feeds| && r.feeds[plan.at].path == plan.path
    && (set k | 0 <= k < |r.feeds[plan.at].entries| :: r.feeds[plan.at].entries[k]) == (set s | s in v.stories && s.0 == plan.lang :: s.1)
  }

  predicate DataWholeOk(p: Policy, page: Page)
  {
    page.hidden || (page.unread == 0 && forall k :: 0 <= k < |page.nodes| && page.nodes[k].kind in p.required ==> p.required[page.nodes[k].kind] <= page.nodes[k].fields)
  }

  predicate DataTrueOk(v: View, page: Page)
  {
    page.hidden || ((forall k :: 0 <= k < |page.claims| ==> page.claims[k].says in page.claims[k].shows) && page.refs <= v.served)
  }

  predicate ReachedOk(p: Policy, r: Release, page: Page)
  {
    page.hidden || (page.depth >= 0 && (page.url == p.home || (
      0 <= page.via < |r.pages| && !r.pages[page.via].hidden
      && page.url in r.pages[page.via].links
      && r.pages[page.via].depth < page.depth)))
  }

  function Items(rule: Rule, p: Policy, r: Release): int
  {
    match rule
    case BuildNamed => 1
    case AllRead => 1
    case ReleasedBuilt => |p.articles|
    case OneContent => |p.articles|
    case MovesOneStep => |p.moves|
    case PublishedKept => |p.published|
    case SitemapSound => |r.sitemap|
    case FeedsSound => |r.feeds|
    case FeedsWhole => |p.feeds|
    case LlmsSound => |r.llms|
    case _ => |r.pages|
  }

  predicate ItemOk(rule: Rule, p: Policy, r: Release, v: View, i: int)
    requires 0 <= i < Items(rule, p, r)
  {
    match rule
    case BuildNamed => r.named && r.output == r.counted
    case AllRead => r.unread == 0
    case PagesOnce => PageOnce(r, i)
    case HiddenListed => r.pages[i].hidden <==> r.pages[i].url in p.hidden
    case NoneWaiting => r.pages[i].url !in v.held
    case ReleasedBuilt => p.articles[i].released ==> 0 <= p.articles[i].at < |r.pages| && r.pages[p.articles[i].at].url == p.articles[i].url
    case MovesOneStep => MoveOk(p, r, v, i)
    case PublishedKept => p.published[i] in v.answered || (p.published[i] in v.held && p.published[i] !in v.live)
    case CanonicalsSound => CanonicalOk(v, r.pages[i])
    case AlternatesSound => AlternatesOk(p, r, r.pages[i])
    case Reciprocal => ReciprocalOk(r, r.pages[i])
    case OneContent => OneContentOk(r, v, p.articles[i])
    case Crawlable => r.pages[i].hidden || r.pages[i].blocked == 0
    case SitemapSound => EntryOk(p, r, v, i)
    case SitemapWhole => r.pages[i].hidden || r.pages[i].url in v.listed
    case FeedsSound => FeedOk(v, r.feeds[i])
    case FeedsWhole => FeedWhole(r, v, p.feeds[i])
    case LlmsSound => r.llms[i] in v.public || r.llms[i] in r.assets
    case LinksLead => r.pages[i].hidden || r.pages[i].links <= v.answered
    case DataWhole => DataWholeOk(p, r.pages[i])
    case DataTrue => DataTrueOk(v, r.pages[i])
    case Reachable => ReachedOk(p, r, r.pages[i])
  }

  ghost predicate Holds(rule: Rule, p: Policy, r: Release)
  {
    forall i :: 0 <= i < Items(rule, p, r) ==> ItemOk(rule, p, r, ViewOf(p, r), i)
  }

  ghost predicate Acceptable(p: Policy, r: Release)
  {
    forall rule: Rule :: Holds(rule, p, r)
  }
}
