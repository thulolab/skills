import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import GroupState as GroupState
import GroupConsent as GroupConsent
import GroupPolicy as GroupPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def LineOf(e):
        return ((e).group, (e).identity, (e).url)
    @staticmethod
    def Lookup(known, url):
        if (url) in (known):
            return GroupState.Option_Some((known)[url])
        elif True:
            return GroupState.Option_None()
    @staticmethod
    def CarriedBy(known, live, sources):
        while True:
            with _dafny.label():
                if (len(sources)) == (0):
                    return GroupState.Option_None()
                elif (((sources)[0]) not in (live)) and (((sources)[0]) in (known)):
                    return GroupState.Option_Some((known)[(sources)[0]])
                elif True:
                    in0_ = known
                    in1_ = live
                    in2_ = _dafny.SeqWithoutIsStrInference((sources)[1::])
                    known = in0_
                    live = in1_
                    sources = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def NameBy(known, live, page):
        if ((page).url) in (known):
            return (known)[(page).url]
        elif True:
            d_0_from_ = default__.CarriedBy(known, live, (page).sources)
            if (d_0_from_).is_Some:
                return (d_0_from_).value
            elif True:
                return (page).url
    @staticmethod
    def DayBy(days, e):
        if (default__.LineOf(e)) in (days):
            return (days)[default__.LineOf(e)]
        elif True:
            return (e).day
    @staticmethod
    def EntryBy(s, q, known, live, days, at, page):
        d_0_e_ = GroupState.Entry_Entry((_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")) if (at) == (-1) else (((s).groups)[at]).id_), default__.NameBy(known, live, page), (page).url, (q).today)
        d_1_dt__update__tmp_h0_ = d_0_e_
        d_2_dt__update_hday_h0_ = default__.DayBy(days, d_0_e_)
        return GroupState.Entry_Entry((d_1_dt__update__tmp_h0_).group, (d_1_dt__update__tmp_h0_).identity, (d_1_dt__update__tmp_h0_).url, d_2_dt__update_hday_h0_)
    @staticmethod
    def UrlsOf(next_):
        return _dafny.SeqWithoutIsStrInference([((next_)[d_0_i_]).url for d_0_i_ in range(len(next_))])
    @staticmethod
    def NamesOf(next_):
        return _dafny.SeqWithoutIsStrInference([((next_)[d_0_i_]).identity for d_0_i_ in range(len(next_))])
    @staticmethod
    def Quick(rule, limit, r, q, v, i):
        source0_ = rule
        if True:
            if source0_.is_LedgerSound:
                d_0_e_ = (((r).state).entries)[i]
                return (((GroupConsent.default__.HasGroup(((r).state).groups, (d_0_e_).group)) and ((default__.Lookup((v).known, (d_0_e_).url)) == (GroupState.Option_Some((d_0_e_).identity)))) and ((default__.Lookup((v).known, (d_0_e_).identity)) == (GroupState.Option_Some((d_0_e_).identity)))) and (((d_0_e_).day) <= ((q).today))
        if True:
            if source0_.is_InventoryKept:
                return ((((q).published)[i]) in ((v).articles)) or ((((q).published)[i]) in ((v).known))
        if True:
            if source0_.is_OneLivePage:
                return ((((v).urls)[(((v).next_)[i]).url]) == (i)) and ((((v).names)[(((v).next_)[i]).identity]) == (i))
        if True:
            if source0_.is_PagesGrouped:
                return (((v).picked)[i]) != (-1)
        if True:
            if source0_.is_TwinsTogether:
                return not ((((((q).twins)[i]).one) in ((v).urls)) and (((((q).twins)[i]).other) in ((v).urls))) or (((((v).next_)[((v).urls)[(((q).twins)[i]).one]]).group) == ((((v).next_)[((v).urls)[(((q).twins)[i]).other]]).group))
        if True:
            if source0_.is_FoldersApproved:
                return GroupConsent.default__.Placed((r).state, ((v).next_)[i])
        if True:
            if source0_.is_WithinAuthorized:
                return (len(GroupState.default__.Population((((r).state).entries) + ((v).next_), ((((r).state).groups)[i]).id_))) <= (GroupConsent.default__.Authorized(limit, (((r).state).groups)[i], ((r).state).approvals))
        if True:
            if source0_.is_Recorded:
                return ((q).recording) or ((((v).next_)[i]) in ((v).lines))
        if True:
            return GroupPolicy.default__.ItemOk(rule, limit, r, q, i)
    @staticmethod
    def KnownBy(entries):
        known: _dafny.Map = _dafny.Map({})
        if (len(entries)) == (0):
            known = _dafny.Map({})
            return known
        if (len(entries)) == (1):
            known = _dafny.Map({((entries)[0]).url: ((entries)[0]).identity})
            return known
        d_0_half_: int
        d_0_half_ = _dafny.euclidian_division(len(entries), 2)
        d_1_first_: _dafny.Map
        out0_: _dafny.Map
        out0_ = default__.KnownBy(_dafny.SeqWithoutIsStrInference((entries)[:d_0_half_:]))
        d_1_first_ = out0_
        d_2_rest_: _dafny.Map
        out1_: _dafny.Map
        out1_ = default__.KnownBy(_dafny.SeqWithoutIsStrInference((entries)[d_0_half_::]))
        d_2_rest_ = out1_
        known = (d_2_rest_) | (d_1_first_)
        return known
    @staticmethod
    def DaysBy(entries):
        days: _dafny.Map = _dafny.Map({})
        if (len(entries)) == (0):
            days = _dafny.Map({})
            return days
        if (len(entries)) == (1):
            days = _dafny.Map({default__.LineOf((entries)[0]): ((entries)[0]).day})
            return days
        d_0_half_: int
        d_0_half_ = _dafny.euclidian_division(len(entries), 2)
        d_1_first_: _dafny.Map
        out0_: _dafny.Map
        out0_ = default__.DaysBy(_dafny.SeqWithoutIsStrInference((entries)[:d_0_half_:]))
        d_1_first_ = out0_
        d_2_rest_: _dafny.Map
        out1_: _dafny.Map
        out1_ = default__.DaysBy(_dafny.SeqWithoutIsStrInference((entries)[d_0_half_::]))
        d_2_rest_ = out1_
        days = (d_2_rest_) | (d_1_first_)
        return days
    @staticmethod
    def FirstsBy(keys):
        at: _dafny.Map = _dafny.Map({})
        out0_: _dafny.Map
        out0_ = default__.FirstsIn(keys, 0, len(keys))
        at = out0_
        return at
    @staticmethod
    def FirstsIn(keys, low, high):
        at: _dafny.Map = _dafny.Map({})
        if (low) == (high):
            at = _dafny.Map({})
            return at
        if ((low) + (1)) == (high):
            at = _dafny.Map({(keys)[low]: low})
            return at
        d_0_half_: int
        d_0_half_ = _dafny.euclidian_division((low) + (high), 2)
        d_1_first_: _dafny.Map
        out0_: _dafny.Map
        out0_ = default__.FirstsIn(keys, low, d_0_half_)
        d_1_first_ = out0_
        d_2_rest_: _dafny.Map
        out1_: _dafny.Map
        out1_ = default__.FirstsIn(keys, d_0_half_, high)
        d_2_rest_ = out1_
        at = (d_2_rest_) | (d_1_first_)
        return at
        return at
    @staticmethod
    def PickBy(groups, url):
        at: int = int(0)
        at = -1
        d_0_reach_: int
        d_0_reach_ = -1
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(groups)):
            d_2_own_: int
            d_2_own_ = GroupState.default__.Reach(((groups)[d_1_i_]).scopes, url)
            if (d_2_own_) > (d_0_reach_):
                at = d_1_i_
                d_0_reach_ = d_2_own_
            d_1_i_ = (d_1_i_) + (1)
        return at
    @staticmethod
    def ViewOf(s, q):
        v: View = View.default()()
        d_0_known_: _dafny.Map
        out0_: _dafny.Map
        out0_ = default__.KnownBy((s).entries)
        d_0_known_ = out0_
        d_1_days_: _dafny.Map
        out1_: _dafny.Map
        out1_ = default__.DaysBy((s).entries)
        d_1_days_ = out1_
        d_2_live_: _dafny.Set
        d_2_live_ = GroupState.default__.Live((q).pages)
        d_3_picked_: _dafny.Seq
        d_3_picked_ = _dafny.SeqWithoutIsStrInference([])
        while (len(d_3_picked_)) < (len((q).pages)):
            d_4_at_: int
            out2_: int
            out2_ = default__.PickBy((s).groups, (((q).pages)[len(d_3_picked_)]).url)
            d_4_at_ = out2_
            d_3_picked_ = (d_3_picked_) + (_dafny.SeqWithoutIsStrInference([d_4_at_]))
        d_5_next_: _dafny.Seq
        d_5_next_ = _dafny.SeqWithoutIsStrInference([default__.EntryBy(s, q, d_0_known_, d_2_live_, d_1_days_, (d_3_picked_)[d_6_i_], ((q).pages)[d_6_i_]) for d_6_i_ in range(len((q).pages))])
        d_7_urls_: _dafny.Map
        out3_: _dafny.Map
        out3_ = default__.FirstsBy(default__.UrlsOf(d_5_next_))
        d_7_urls_ = out3_
        d_8_names_: _dafny.Map
        out4_: _dafny.Map
        out4_ = default__.FirstsBy(default__.NamesOf(d_5_next_))
        d_8_names_ = out4_
        d_9_articles_: _dafny.Set
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((s).articles)):
                d_10_i_: int = compr_0_
                if ((0) <= (d_10_i_)) and ((d_10_i_) < (len((s).articles))):
                    coll0_ = coll0_.union(_dafny.Set([((s).articles)[d_10_i_]]))
            return _dafny.Set(coll0_)
        d_9_articles_ = iife0_()
        d_11_lines_: _dafny.Set
        def iife1_():
            coll1_ = _dafny.Set()
            compr_1_: int
            for compr_1_ in _dafny.IntegerRange(0, len((s).entries)):
                d_12_i_: int = compr_1_
                if ((0) <= (d_12_i_)) and ((d_12_i_) < (len((s).entries))):
                    coll1_ = coll1_.union(_dafny.Set([((s).entries)[d_12_i_]]))
            return _dafny.Set(coll1_)
        d_11_lines_ = iife1_()
        v = View_View(d_0_known_, d_9_articles_, d_3_picked_, d_5_next_, d_7_urls_, d_8_names_, d_11_lines_)
        return v
        return v
class View:
    @classmethod
    def default(cls, ):
        return lambda: View_View(_dafny.Map({}), _dafny.Set({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Map({}), _dafny.Map({}), _dafny.Set({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_View(self) -> bool:
        return isinstance(self, View_View)
class View_View(View, NamedTuple('View', [('known', Any), ('articles', Any), ('picked', Any), ('next_', Any), ('urls', Any), ('names', Any), ('lines', Any)])):
    def __dafnystr__(self) -> str:
        return f'GroupIndex.View.View({_dafny.string_of(self.known)}, {_dafny.string_of(self.articles)}, {_dafny.string_of(self.picked)}, {_dafny.string_of(self.next_)}, {_dafny.string_of(self.urls)}, {_dafny.string_of(self.names)}, {_dafny.string_of(self.lines)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, View_View) and self.known == __o.known and self.articles == __o.articles and self.picked == __o.picked and self.next_ == __o.next_ and self.urls == __o.urls and self.names == __o.names and self.lines == __o.lines
    def __hash__(self) -> int:
        return super().__hash__()
