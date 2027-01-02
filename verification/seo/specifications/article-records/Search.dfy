include "Places.dfy"
include "Types.dfy"

module ArticleSearch {
  import opened ArticlePlaces
  import opened ArticleTypes

  predicate Recent(today: int, day: int) { today - 31 <= day <= today + 1 }

  function SitesReadLately(today: int, rows: seq<Seen>): set<Name> { set i | 0 <= i < |rows| && Recent(today, rows[i].day) :: rows[i].host }

  predicate SearchKept(today: int, s: Search)
  {
    && s.asked == s.saved && s.land == s.savedLand
    && |(set i | 0 <= i < |s.hosts| :: s.hosts[i])| >= 3
    && (forall i :: 0 <= i < |s.hosts| ==> s.hosts[i] in SitesReadLately(today, s.shown))
    && |SitesReadLately(today, s.listed)| >= 5
    && (exists i :: 0 <= i < |s.counted| && Recent(today, s.counted[i]))
    && Recent(today, s.day)
  }
}
