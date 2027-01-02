import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import PublicSite as PublicSite
import PublicView as PublicView
import PublicPolicy as PublicPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(p, r):
        verdict: Verdict = Verdict.default()()
        d_0_v_: PublicView.View
        d_0_v_ = PublicView.default__.ViewOf(p, r)
        d_1_k_: int
        d_1_k_ = 0
        while (d_1_k_) < (len(default__.Order)):
            d_2_i_: int
            d_3_items_: int
            rhs0_ = 0
            rhs1_ = PublicPolicy.default__.Items((default__.Order)[d_1_k_], p, r)
            d_2_i_ = rhs0_
            d_3_items_ = rhs1_
            while (d_2_i_) < (d_3_items_):
                if not(PublicPolicy.default__.ItemOk((default__.Order)[d_1_k_], p, r, d_0_v_, d_2_i_)):
                    verdict = Verdict_Rejected((default__.Order)[d_1_k_], d_2_i_)
                    return verdict
                d_2_i_ = (d_2_i_) + (1)
            d_1_k_ = (d_1_k_) + (1)
        verdict = Verdict_Accepted()
        return verdict
        return verdict
    @_dafny.classproperty
    def Order(instance):
        return _dafny.SeqWithoutIsStrInference([PublicView.Rule_BuildNamed(), PublicView.Rule_AllRead(), PublicView.Rule_PagesOnce(), PublicView.Rule_HiddenListed(), PublicView.Rule_NoneWaiting(), PublicView.Rule_ReleasedBuilt(), PublicView.Rule_MovesOneStep(), PublicView.Rule_PublishedKept(), PublicView.Rule_CanonicalsSound(), PublicView.Rule_AlternatesSound(), PublicView.Rule_Reciprocal(), PublicView.Rule_OneContent(), PublicView.Rule_Crawlable(), PublicView.Rule_SitemapSound(), PublicView.Rule_SitemapWhole(), PublicView.Rule_FeedsSound(), PublicView.Rule_FeedsWhole(), PublicView.Rule_LlmsSound(), PublicView.Rule_LinksLead(), PublicView.Rule_DataWhole(), PublicView.Rule_DataTrue(), PublicView.Rule_Reachable()])
class Verdict:
    @classmethod
    def default(cls, ):
        return lambda: Verdict_Accepted()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Accepted(self) -> bool:
        return isinstance(self, Verdict_Accepted)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Verdict_Rejected)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'PublicChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'PublicChecker.Verdict.Rejected({_dafny.string_of(self.rule)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
