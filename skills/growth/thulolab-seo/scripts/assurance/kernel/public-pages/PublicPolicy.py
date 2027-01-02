import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import PublicSite as PublicSite
import PublicView as PublicView
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def IsPublic(r, at, url):
        return ((((0) <= (at)) and ((at) < (len((r).pages)))) and (((((r).pages)[at]).url) == (url))) and (not((((r).pages)[at]).hidden))
    @staticmethod
    def Names(alternates, code, target):
        def lambda0_(exists_var_0_):
            d_0_k_: int = exists_var_0_
            return ((((0) <= (d_0_k_)) and ((d_0_k_) < (len(alternates)))) and ((((alternates)[d_0_k_]).code) == (code))) and ((((alternates)[d_0_k_]).target) == (target))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(alternates)), False, lambda0_)
    @staticmethod
    def PageOnce(r, i):
        return (not ((i) > (0)) or (((((r).pages)[(i) - (1)]).url) < ((((r).pages)[i]).url))) and (((((r).pages)[i]).file) in ((r).files))
    @staticmethod
    def MoveOk(p, r, v, i):
        d_0_m_ = ((p).moves)[i]
        return (((not ((i) > (0)) or (((((p).moves)[(i) - (1)]).from_) < ((d_0_m_).from_))) and (((d_0_m_).from_) not in ((v).built))) and (((d_0_m_).from_) not in ((r).assets))) and (not (((d_0_m_).end).is_Moved) or (((((d_0_m_).end).to) in ((v).public)) or ((((d_0_m_).end).to) in ((r).assets))))
    @staticmethod
    def CanonicalOk(v, page):
        if (page).hidden:
            def lambda0_(forall_var_0_):
                d_0_k_: int = forall_var_0_
                return not (((0) <= (d_0_k_)) and ((d_0_k_) < (len((page).canonicals)))) or (((((page).canonicals)[d_0_k_]) == ((page).url)) or ((((page).canonicals)[d_0_k_]) in ((v).public)))
            return _dafny.quantifier(_dafny.IntegerRange(0, len((page).canonicals)), True, lambda0_)
        elif True:
            return ((page).canonicals) == (_dafny.SeqWithoutIsStrInference([(page).url]))
    @staticmethod
    def AlternateOk(p, r, alternates, k):
        d_0_a_ = (alternates)[k]
        return ((not ((k) > (0)) or ((((alternates)[(k) - (1)]).code) < ((d_0_a_).code))) and (default__.IsPublic(r, (d_0_a_).at, (d_0_a_).target))) and ((((d_0_a_).code) == ((p).everyone)) or (((((r).pages)[(d_0_a_).at]).code) == ((d_0_a_).code)))
    @staticmethod
    def AlternatesOk(p, r, page):
        def lambda0_(forall_var_0_):
            d_0_k_: int = forall_var_0_
            return not (((0) <= (d_0_k_)) and ((d_0_k_) < (len((page).alternates)))) or (default__.AlternateOk(p, r, (page).alternates, d_0_k_))
        return (((page).hidden) or (((page).alternates) == (_dafny.SeqWithoutIsStrInference([])))) or ((default__.Names((page).alternates, (page).code, (page).url)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((page).alternates)), True, lambda0_)))
    @staticmethod
    def ReciprocalOk(r, page):
        pat_let_tv0_ = r
        pat_let_tv1_ = r
        pat_let_tv2_ = page
        def lambda0_(forall_var_0_):
            def iife0_(_pat_let0_0):
                def iife1_(d_1_at_):
                    return (((0) <= (d_1_at_)) and ((d_1_at_) < (len((pat_let_tv0_).pages)))) and (((((pat_let_tv1_).pages)[d_1_at_]).alternates) == ((pat_let_tv2_).alternates))
                return iife1_(_pat_let0_0)
            d_0_k_: int = forall_var_0_
            return not (((0) <= (d_0_k_)) and ((d_0_k_) < (len((page).alternates)))) or (iife0_((((page).alternates)[d_0_k_]).at))
        return ((page).hidden) or (_dafny.quantifier(_dafny.IntegerRange(0, len((page).alternates)), True, lambda0_))
    @staticmethod
    def OneContentOk(r, v, a):
        pat_let_tv0_ = a
        pat_let_tv1_ = a
        pat_let_tv2_ = a
        pat_let_tv3_ = a
        pat_let_tv4_ = v
        def iife0_(_pat_let1_0):
            def iife1_(d_0_alternates_):
                def lambda0_(forall_var_0_):
                    d_1_k_: int = forall_var_0_
                    return not (((0) <= (d_1_k_)) and ((d_1_k_) < (len(d_0_alternates_)))) or (((((d_0_alternates_)[d_1_k_]).target) == ((pat_let_tv0_).url)) or ((((d_0_alternates_)[d_1_k_]).target) in (((pat_let_tv1_).translations).others)))
                def lambda1_(forall_var_1_):
                    def lambda2_(exists_var_0_):
                        d_3_k_: int = exists_var_0_
                        return (((0) <= (d_3_k_)) and ((d_3_k_) < (len(d_0_alternates_)))) and ((((d_0_alternates_)[d_3_k_]).target) == (d_2_o_))
                    d_2_o_: int = forall_var_1_
                    return not (((d_2_o_) in (((pat_let_tv3_).translations).others)) and ((d_2_o_) in ((pat_let_tv4_).public))) or (_dafny.quantifier(_dafny.IntegerRange(0, len(d_0_alternates_)), False, lambda2_))
                return (_dafny.quantifier(_dafny.IntegerRange(0, len(d_0_alternates_)), True, lambda0_)) and (_dafny.quantifier((((pat_let_tv2_).translations).others).Elements, True, lambda1_))
            return iife1_(_pat_let1_0)
        return ((not(default__.IsPublic(r, (a).at, (a).url))) or (((a).translations).is_Nothing)) or (iife0_((((r).pages)[(a).at]).alternates))
    @staticmethod
    def EntryOk(p, r, v, i):
        d_0_e_ = ((r).sitemap)[i]
        return (((not ((i) > (0)) or (((((r).sitemap)[(i) - (1)]).target) < ((d_0_e_).target))) and ((((d_0_e_).target) in ((v).public)) or (((d_0_e_).target) in ((r).assets)))) and (((d_0_e_).day).is_Dated)) and ((((d_0_e_).day).n) <= (((p).today) + (1)))
    @staticmethod
    def FeedOk(v, f):
        def lambda0_(forall_var_0_):
            d_0_k_: int = forall_var_0_
            return not (((0) <= (d_0_k_)) and ((d_0_k_) < (len((f).entries)))) or ((not ((d_0_k_) > (0)) or ((((f).entries)[(d_0_k_) - (1)]) < (((f).entries)[d_0_k_]))) and ((((f).entries)[d_0_k_]) in ((v).public)))
        return _dafny.quantifier(_dafny.IntegerRange(0, len((f).entries)), True, lambda0_)
    @staticmethod
    def FeedWhole(r, v, plan):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len((((r).feeds)[(plan).at]).entries)):
                d_0_k_: int = compr_0_
                if ((0) <= (d_0_k_)) and ((d_0_k_) < (len((((r).feeds)[(plan).at]).entries))):
                    coll0_ = coll0_.union(_dafny.Set([((((r).feeds)[(plan).at]).entries)[d_0_k_]]))
            return _dafny.Set(coll0_)
        def iife1_():
            coll1_ = _dafny.Set()
            compr_1_: tuple
            for compr_1_ in ((v).stories).Elements:
                d_1_s_: tuple = compr_1_
                if ((d_1_s_) in ((v).stories)) and (((d_1_s_)[0]) == ((plan).lang)):
                    coll1_ = coll1_.union(_dafny.Set([(d_1_s_)[1]]))
            return _dafny.Set(coll1_)
        return ((((0) <= ((plan).at)) and (((plan).at) < (len((r).feeds)))) and (((((r).feeds)[(plan).at]).path) == ((plan).path))) and ((iife0_()
        ) == (iife1_()
        ))
    @staticmethod
    def DataWholeOk(p, page):
        def lambda0_(forall_var_0_):
            d_0_k_: int = forall_var_0_
            return not ((((0) <= (d_0_k_)) and ((d_0_k_) < (len((page).nodes)))) and (((((page).nodes)[d_0_k_]).kind) in ((p).required))) or ((((p).required)[(((page).nodes)[d_0_k_]).kind]).issubset((((page).nodes)[d_0_k_]).fields))
        return ((page).hidden) or ((((page).unread) == (0)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((page).nodes)), True, lambda0_)))
    @staticmethod
    def DataTrueOk(v, page):
        def lambda0_(forall_var_0_):
            d_0_k_: int = forall_var_0_
            return not (((0) <= (d_0_k_)) and ((d_0_k_) < (len((page).claims)))) or (((((page).claims)[d_0_k_]).says) in ((((page).claims)[d_0_k_]).shows))
        return ((page).hidden) or ((_dafny.quantifier(_dafny.IntegerRange(0, len((page).claims)), True, lambda0_)) and (((page).refs).issubset((v).served)))
    @staticmethod
    def ReachedOk(p, r, page):
        return ((page).hidden) or ((((page).depth) >= (0)) and ((((page).url) == ((p).home)) or ((((((0) <= ((page).via)) and (((page).via) < (len((r).pages)))) and (not((((r).pages)[(page).via]).hidden))) and (((page).url) in ((((r).pages)[(page).via]).links))) and (((((r).pages)[(page).via]).depth) < ((page).depth)))))
    @staticmethod
    def Items(rule, p, r):
        source0_ = rule
        if True:
            if source0_.is_BuildNamed:
                return 1
        if True:
            if source0_.is_AllRead:
                return 1
        if True:
            if source0_.is_ReleasedBuilt:
                return len((p).articles)
        if True:
            if source0_.is_OneContent:
                return len((p).articles)
        if True:
            if source0_.is_MovesOneStep:
                return len((p).moves)
        if True:
            if source0_.is_PublishedKept:
                return len((p).published)
        if True:
            if source0_.is_SitemapSound:
                return len((r).sitemap)
        if True:
            if source0_.is_FeedsSound:
                return len((r).feeds)
        if True:
            if source0_.is_FeedsWhole:
                return len((p).feeds)
        if True:
            if source0_.is_LlmsSound:
                return len((r).llms)
        if True:
            return len((r).pages)
    @staticmethod
    def ItemOk(rule, p, r, v, i):
        source0_ = rule
        if True:
            if source0_.is_BuildNamed:
                return ((r).named) and (((r).output) == ((r).counted))
        if True:
            if source0_.is_AllRead:
                return ((r).unread) == (0)
        if True:
            if source0_.is_PagesOnce:
                return default__.PageOnce(r, i)
        if True:
            if source0_.is_HiddenListed:
                return ((((r).pages)[i]).hidden) == (((((r).pages)[i]).url) in ((p).hidden))
        if True:
            if source0_.is_NoneWaiting:
                return ((((r).pages)[i]).url) not in ((v).held)
        if True:
            if source0_.is_ReleasedBuilt:
                return not ((((p).articles)[i]).released) or ((((0) <= ((((p).articles)[i]).at)) and (((((p).articles)[i]).at) < (len((r).pages)))) and (((((r).pages)[(((p).articles)[i]).at]).url) == ((((p).articles)[i]).url)))
        if True:
            if source0_.is_MovesOneStep:
                return default__.MoveOk(p, r, v, i)
        if True:
            if source0_.is_PublishedKept:
                return ((((p).published)[i]) in ((v).answered)) or (((((p).published)[i]) in ((v).held)) and ((((p).published)[i]) not in ((v).live)))
        if True:
            if source0_.is_CanonicalsSound:
                return default__.CanonicalOk(v, ((r).pages)[i])
        if True:
            if source0_.is_AlternatesSound:
                return default__.AlternatesOk(p, r, ((r).pages)[i])
        if True:
            if source0_.is_Reciprocal:
                return default__.ReciprocalOk(r, ((r).pages)[i])
        if True:
            if source0_.is_OneContent:
                return default__.OneContentOk(r, v, ((p).articles)[i])
        if True:
            if source0_.is_Crawlable:
                return ((((r).pages)[i]).hidden) or (((((r).pages)[i]).blocked) == (0))
        if True:
            if source0_.is_SitemapSound:
                return default__.EntryOk(p, r, v, i)
        if True:
            if source0_.is_SitemapWhole:
                return ((((r).pages)[i]).hidden) or (((((r).pages)[i]).url) in ((v).listed))
        if True:
            if source0_.is_FeedsSound:
                return default__.FeedOk(v, ((r).feeds)[i])
        if True:
            if source0_.is_FeedsWhole:
                return default__.FeedWhole(r, v, ((p).feeds)[i])
        if True:
            if source0_.is_LlmsSound:
                return ((((r).llms)[i]) in ((v).public)) or ((((r).llms)[i]) in ((r).assets))
        if True:
            if source0_.is_LinksLead:
                return ((((r).pages)[i]).hidden) or (((((r).pages)[i]).links).issubset((v).answered))
        if True:
            if source0_.is_DataWhole:
                return default__.DataWholeOk(p, ((r).pages)[i])
        if True:
            if source0_.is_DataTrue:
                return default__.DataTrueOk(v, ((r).pages)[i])
        if True:
            return default__.ReachedOk(p, r, ((r).pages)[i])
