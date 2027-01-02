include "../../specifications/public-pages/Policy.dfy"

module PublicProperties {
  import opened PublicSite
  import opened PublicView
  import opened PublicPolicy

  lemma Item(rule: Rule, p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < Items(rule, p, r)
    ensures ItemOk(rule, p, r, ViewOf(p, r), i)
  {
    assert Holds(rule, p, r);
  }

  lemma Sorted(p: Policy, r: Release, i: int, j: int)
    requires Acceptable(p, r) && 0 <= i < j < |r.pages|
    ensures r.pages[i].url < r.pages[j].url
  {
    Item(PagesOnce, p, r, j);
    if i < j - 1 { Sorted(p, r, i, j - 1); }
  }

  lemma Hidden(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && r.pages[i].hidden
    ensures r.pages[i].url !in Public(r)
  {
    if r.pages[i].url in Public(r) {
      var j :| 0 <= j < |r.pages| && !r.pages[j].hidden && r.pages[j].url == r.pages[i].url;
      if i < j { Sorted(p, r, i, j); } else if j < i { Sorted(p, r, j, i); }
    }
  }

  ghost predicate InAList(p: Policy, r: Release, url: int)
  {
    (exists i :: 0 <= i < |r.sitemap| && r.sitemap[i].target == url)
    || (exists i :: 0 <= i < |r.feeds| && url in r.feeds[i].entries)
    || (exists i :: 0 <= i < |r.llms| && r.llms[i] == url)
    || (exists i :: 0 <= i < |p.moves| && p.moves[i].end == Moved(url))
    || (exists i, k :: 0 <= i < |r.pages| && !r.pages[i].hidden && 0 <= k < |r.pages[i].alternates| && r.pages[i].alternates[k].target == url)
  }

  lemma ListsHoldPublicPages(p: Policy, r: Release, url: int)
    requires Acceptable(p, r) && url !in r.assets && InAList(p, r, url)
    ensures url in Public(r)
  {
    if i :| 0 <= i < |r.sitemap| && r.sitemap[i].target == url { Item(SitemapSound, p, r, i); }
    if i :| 0 <= i < |r.feeds| && url in r.feeds[i].entries { Item(FeedsSound, p, r, i); }
    if i :| 0 <= i < |r.llms| && r.llms[i] == url { Item(LlmsSound, p, r, i); }
    if i :| 0 <= i < |p.moves| && p.moves[i].end == Moved(url) { Item(MovesOneStep, p, r, i); }
    if i, k :| 0 <= i < |r.pages| && !r.pages[i].hidden && 0 <= k < |r.pages[i].alternates| && r.pages[i].alternates[k].target == url {
      Item(AlternatesSound, p, r, i);
      assert AlternateOk(p, r, r.pages[i].alternates, k);
    }
  }

  lemma PUB01_HiddenPagesStayOutOfEveryList(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && r.pages[i].hidden && r.pages[i].url !in r.assets
    ensures r.pages[i].url in p.hidden && !InAList(p, r, r.pages[i].url)
  {
    Item(HiddenListed, p, r, i);
    Hidden(p, r, i);
    if InAList(p, r, r.pages[i].url) { ListsHoldPublicPages(p, r, r.pages[i].url); }
  }

  lemma PUB01_APageMeantToBeHiddenIsHidden(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && r.pages[i].url in p.hidden
    ensures r.pages[i].hidden
  {
    Item(HiddenListed, p, r, i);
  }

  lemma PUB02_WaitingPagesAreNowhere(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |p.articles| && !p.articles[i].released && p.articles[i].url !in r.assets
    ensures p.articles[i].url !in Built(r) && !InAList(p, r, p.articles[i].url)
  {
    var url := p.articles[i].url;
    assert url in Held(p);
    if url in Built(r) {
      var j :| 0 <= j < |r.pages| && r.pages[j].url == url;
      Item(NoneWaiting, p, r, j);
    }
    if InAList(p, r, url) { ListsHoldPublicPages(p, r, url); }
  }

  lemma PUB02_ReleasedPagesAreBuilt(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |p.articles| && p.articles[i].released
    ensures p.articles[i].url in Built(r)
  {
    Item(ReleasedBuilt, p, r, i);
  }

  lemma SitemapSorted(p: Policy, r: Release, i: int, j: int)
    requires Acceptable(p, r) && 0 <= i < j < |r.sitemap|
    ensures r.sitemap[i].target < r.sitemap[j].target
  {
    Item(SitemapSound, p, r, j);
    if i < j - 1 { SitemapSorted(p, r, i, j - 1); }
  }

  lemma PUB03_EveryPublicPageIsInTheSitemapOnce(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden
    ensures exists k :: 0 <= k < |r.sitemap| && r.sitemap[k].target == r.pages[i].url
    ensures forall k, m :: 0 <= k < m < |r.sitemap| ==> r.sitemap[k].target != r.sitemap[m].target
  {
    Item(SitemapWhole, p, r, i);
    forall k, m | 0 <= k < m < |r.sitemap| ensures r.sitemap[k].target != r.sitemap[m].target { SitemapSorted(p, r, k, m); }
  }

  lemma PUB03_SitemapDatesAreReal(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.sitemap|
    ensures r.sitemap[i].day.Dated? && r.sitemap[i].day.n <= p.today + 1
  {
    Item(SitemapSound, p, r, i);
  }

  lemma PUB04_ACanonicalNamesARealPage(p: Policy, r: Release, i: int, k: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && 0 <= k < |r.pages[i].canonicals|
    ensures r.pages[i].canonicals[k] in Built(r)
  {
    Item(CanonicalsSound, p, r, i);
  }

  lemma PUB04_APublicPageNamesOnlyItself(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden
    ensures r.pages[i].canonicals == [r.pages[i].url]
  {
    Item(CanonicalsSound, p, r, i);
  }

  lemma PUB05_TranslationsNameEachOther(p: Policy, r: Release, i: int, k: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden && 0 <= k < |r.pages[i].alternates|
    ensures exists j :: 0 <= j < |r.pages| && !r.pages[j].hidden && r.pages[j].url == r.pages[i].alternates[k].target && Names(r.pages[j].alternates, r.pages[i].code, r.pages[i].url) && r.pages[j].alternates == r.pages[i].alternates
    ensures forall m :: 0 <= m < k ==> r.pages[i].alternates[m].code != r.pages[i].alternates[k].code
  {
    Item(AlternatesSound, p, r, i);
    Item(Reciprocal, p, r, i);
    assert AlternateOk(p, r, r.pages[i].alternates, k);
    var j := r.pages[i].alternates[k].at;
    assert Names(r.pages[j].alternates, r.pages[i].code, r.pages[i].url);
    forall m | 0 <= m < k ensures r.pages[i].alternates[m].code < r.pages[i].alternates[k].code { CodesSorted(p, r, i, m, k); }
  }

  lemma CodesSorted(p: Policy, r: Release, i: int, m: int, k: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden && 0 <= m < k < |r.pages[i].alternates|
    ensures r.pages[i].alternates[m].code < r.pages[i].alternates[k].code
  {
    Item(AlternatesSound, p, r, i);
    assert AlternateOk(p, r, r.pages[i].alternates, k);
    if m < k - 1 { CodesSorted(p, r, i, m, k - 1); }
  }

  lemma PUB05_ALanguageLinkLeadsToThatLanguage(p: Policy, r: Release, i: int, k: int, j: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden && 0 <= k < |r.pages[i].alternates| && 0 <= j < |r.pages|
    requires r.pages[i].alternates[k].code != p.everyone && r.pages[j].url == r.pages[i].alternates[k].target
    ensures r.pages[j].code == r.pages[i].alternates[k].code
  {
    Item(AlternatesSound, p, r, i);
    assert AlternateOk(p, r, r.pages[i].alternates, k);
    var at := r.pages[i].alternates[k].at;
    if at < j { Sorted(p, r, at, j); } else if j < at { Sorted(p, r, j, at); }
  }

  lemma PUB05_TranslationsAreOneArticle(p: Policy, r: Release, i: int, k: int)
    requires Acceptable(p, r) && 0 <= i < |p.articles| && p.articles[i].translations.These? && IsPublic(r, p.articles[i].at, p.articles[i].url)
    requires 0 <= k < |r.pages[p.articles[i].at].alternates|
    ensures r.pages[p.articles[i].at].alternates[k].target in p.articles[i].translations.others + {p.articles[i].url}
  {
    Item(OneContent, p, r, i);
  }

  lemma PUB05_EveryDeclaredTranslationIsLinked(p: Policy, r: Release, i: int, other: int)
    requires Acceptable(p, r) && 0 <= i < |p.articles| && p.articles[i].translations.These? && IsPublic(r, p.articles[i].at, p.articles[i].url)
    requires other in p.articles[i].translations.others && other in Public(r)
    ensures exists k :: 0 <= k < |r.pages[p.articles[i].at].alternates| && r.pages[p.articles[i].at].alternates[k].target == other
  {
    Item(OneContent, p, r, i);
  }

  lemma PUB06_ARetiredAddressTakesOneStep(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |p.moves| && p.moves[i].end.Moved?
    ensures p.moves[i].from !in Built(r) + r.assets
    ensures p.moves[i].end.to in Public(r) + r.assets
    ensures forall j :: 0 <= j < |p.moves| ==> p.moves[j].from != p.moves[i].end.to
  {
    Item(MovesOneStep, p, r, i);
    forall j | 0 <= j < |p.moves| ensures p.moves[j].from != p.moves[i].end.to {
      Item(MovesOneStep, p, r, j);
      assert Public(r) <= Built(r);
    }
  }

  lemma PUB06_EachRetiredAddressHasOneAnswer(p: Policy, r: Release, i: int, j: int)
    requires Acceptable(p, r) && 0 <= i < j < |p.moves|
    ensures p.moves[i].from < p.moves[j].from
  {
    Item(MovesOneStep, p, r, j);
    if i < j - 1 { PUB06_EachRetiredAddressHasOneAnswer(p, r, i, j - 1); }
  }

  lemma PUB06_NoPublishedAddressIsLost(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |p.published|
    ensures p.published[i] in Built(r) + r.assets + Held(p) + MovedFrom(p)
  {
    Item(PublishedKept, p, r, i);
  }

  lemma PUB06_ALivePageNeverWaitsAgain(p: Policy, r: Release, i: int, k: int)
    requires Acceptable(p, r) && 0 <= i < |p.published| && 0 <= k < |p.articles|
    requires p.articles[k].url == p.published[i] && p.articles[k].recorded.Dated? && p.articles[k].recorded.n <= p.today
    ensures p.published[i] in Built(r) + r.assets + MovedFrom(p)
  {
    Item(PublishedKept, p, r, i);
    assert p.published[i] in Live(p);
  }

  lemma PUB07_AFeedHoldsExactlyItsReleasedArticles(p: Policy, r: Release, f: int, url: int)
    requires Acceptable(p, r) && 0 <= f < |p.feeds|
    ensures exists k :: 0 <= k < |r.feeds| && r.feeds[k].path == p.feeds[f].path && (url in r.feeds[k].entries <==> exists i :: 0 <= i < |p.articles| && p.articles[i].released && p.articles[i].lang == p.feeds[f].lang && p.articles[i].url == url && url in Public(r))
  {
    Item(FeedsWhole, p, r, f);
    var k := p.feeds[f].at;
    var held := set m | 0 <= m < |r.feeds[k].entries| :: r.feeds[k].entries[m];
    var due := set s | s in ViewOf(p, r).stories && s.0 == p.feeds[f].lang :: s.1;
    assert held == due;
    assert url in r.feeds[k].entries <==> url in held;
    if url in due {
      assert (p.feeds[f].lang, url) in Stories(p, Public(r));
    }
    if i :| 0 <= i < |p.articles| && p.articles[i].released && p.articles[i].lang == p.feeds[f].lang && p.articles[i].url == url && url in Public(r) {
      assert (p.feeds[f].lang, url) in Stories(p, Public(r));
    }
  }

  lemma PUB07_AFeedNamesEachArticleOnce(p: Policy, r: Release, f: int, i: int, j: int)
    requires Acceptable(p, r) && 0 <= f < |r.feeds| && 0 <= i < j < |r.feeds[f].entries|
    ensures r.feeds[f].entries[i] < r.feeds[f].entries[j]
  {
    Item(FeedsSound, p, r, f);
    if i < j - 1 { PUB07_AFeedNamesEachArticleOnce(p, r, f, i, j - 1); }
  }

  lemma PUB08_StructuredDataSaysWhatThePageShows(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden
    ensures forall k :: 0 <= k < |r.pages[i].claims| ==> r.pages[i].claims[k].says in r.pages[i].claims[k].shows
    ensures r.pages[i].refs <= Built(r) + r.assets
  {
    Item(DataTrue, p, r, i);
  }

  lemma PUB08_StructuredDataIsWhole(p: Policy, r: Release, i: int, k: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden && 0 <= k < |r.pages[i].nodes| && r.pages[i].nodes[k].kind in p.required
    ensures r.pages[i].unread == 0 && p.required[r.pages[i].nodes[k].kind] <= r.pages[i].nodes[k].fields
  {
    Item(DataWhole, p, r, i);
  }

  lemma PUB08_NoStructuredDataIsUnread(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden
    ensures r.pages[i].unread == 0
  {
    Item(DataWhole, p, r, i);
  }

  ghost predicate Walk(p: Policy, r: Release, steps: seq<int>)
  {
    |steps| > 0
    && (forall k :: 0 <= k < |steps| ==> 0 <= steps[k] < |r.pages| && !r.pages[steps[k]].hidden)
    && r.pages[steps[0]].url == p.home
    && (forall k :: 0 < k < |steps| ==> r.pages[steps[k]].url in r.pages[steps[k - 1]].links)
  }

  lemma PUB09_EveryPublicPageIsReachedThroughPublicPages(p: Policy, r: Release, i: int) returns (steps: seq<int>)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden
    ensures Walk(p, r, steps) && steps[|steps| - 1] == i
    decreases if r.pages[i].depth < 0 then 0 else r.pages[i].depth
  {
    Item(Reachable, p, r, i);
    if r.pages[i].url == p.home { return [i]; }
    var via := r.pages[i].via;
    Item(Reachable, p, r, via);
    var earlier := PUB09_EveryPublicPageIsReachedThroughPublicPages(p, r, via);
    return earlier + [i];
  }

  lemma PUB09_NoInternalLinkIsDead(p: Policy, r: Release, i: int, url: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden && url in r.pages[i].links
    ensures url in Built(r) + r.assets + MovedFrom(p)
  {
    Item(LinksLead, p, r, i);
  }

  lemma PUB10_NoPublicPageIsBlocked(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages| && !r.pages[i].hidden
    ensures r.pages[i].blocked == 0
  {
    Item(Crawlable, p, r, i);
  }

  lemma PUB11_TheRecordIsOfOneBuild(p: Policy, r: Release, i: int)
    requires Acceptable(p, r) && 0 <= i < |r.pages|
    ensures r.named && r.output == r.counted && r.unread == 0 && r.pages[i].file in r.files
  {
    Item(BuildNamed, p, r, 0);
    Item(AllRead, p, r, 0);
    Item(PagesOnce, p, r, i);
  }
}
