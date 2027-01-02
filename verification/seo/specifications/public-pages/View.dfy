include "Site.dfy"

module PublicView {
  import opened PublicSite

  datatype View = View(built: set<int>, public: set<int>, listed: set<int>, held: set<int>, live: set<int>, moved: set<int>, stories: set<(int, int)>, served: set<int>, answered: set<int>)

  datatype Rule = BuildNamed | AllRead | PagesOnce | HiddenListed | NoneWaiting | ReleasedBuilt | MovesOneStep | PublishedKept | CanonicalsSound | AlternatesSound | Reciprocal | OneContent | Crawlable | SitemapSound | SitemapWhole | FeedsSound | FeedsWhole | LlmsSound | LinksLead | DataWhole | DataTrue | Reachable

  function Built(r: Release): set<int>
  {
    set i | 0 <= i < |r.pages| :: r.pages[i].url
  }

  function Public(r: Release): set<int>
  {
    set i | 0 <= i < |r.pages| && !r.pages[i].hidden :: r.pages[i].url
  }

  function Listed(r: Release): set<int>
  {
    set i | 0 <= i < |r.sitemap| :: r.sitemap[i].target
  }

  function Held(p: Policy): set<int>
  {
    set i | 0 <= i < |p.articles| && !p.articles[i].released :: p.articles[i].url
  }

  function Live(p: Policy): set<int>
  {
    set i | 0 <= i < |p.articles| && p.articles[i].recorded.Dated? && p.articles[i].recorded.n <= p.today :: p.articles[i].url
  }

  function MovedFrom(p: Policy): set<int>
  {
    set i | 0 <= i < |p.moves| :: p.moves[i].from
  }

  function Stories(p: Policy, public: set<int>): set<(int, int)>
  {
    set i | 0 <= i < |p.articles| && p.articles[i].released && p.articles[i].url in public :: (p.articles[i].lang, p.articles[i].url)
  }

  function ViewOf(p: Policy, r: Release): View
  {
    var built, public, moved := Built(r), Public(r), MovedFrom(p);
    View(built, public, Listed(r), Held(p), Live(p), moved, Stories(p, public), built + r.assets, built + r.assets + moved)
  }
}
