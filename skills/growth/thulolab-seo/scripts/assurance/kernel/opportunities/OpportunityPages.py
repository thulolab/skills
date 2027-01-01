import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Start(r):
        return Sum_Sum(r, _dafny.SeqWithoutIsStrInference([(r).url]), (r).clicks, (r).impressions, ((r).impressions) * ((r).num), (r).den)
    @staticmethod
    def Add(s, r):
        return Sum_Sum((s).first, ((s).addresses) + (_dafny.SeqWithoutIsStrInference([(r).url])), ((s).clicks) + ((r).clicks), ((s).impressions) + ((r).impressions), (((s).top) * ((r).den)) + ((((r).impressions) * ((r).num)) * ((s).bottom)), ((s).bottom) * ((r).den))
    @staticmethod
    def Name(s):
        return (((s).first).address).page
    @staticmethod
    def Shown(s):
        if ((s).impressions) == (0):
            return Page_Page((((s).first).address).plain, (s).addresses, (s).clicks, 0, ((s).first).num, ((s).first).den)
        elif True:
            return Page_Page((((s).first).address).plain, (s).addresses, (s).clicks, (s).impressions, (s).top, ((s).bottom) * ((s).impressions))
    @staticmethod
    def SumsApart(sums):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len(sums)))) or ((((((sums)[d_0_i_]).first).address).plain) != (((((sums)[d_1_j_]).first).address).plain))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len(sums)), True, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange(0, len(sums)), True, lambda0_)
    @staticmethod
    def Same(a, b):
        return (((((((a).url) == ((b).url)) and (((a).addresses) == ((b).addresses))) and (((a).clicks) == ((b).clicks))) and (((a).impressions) == ((b).impressions))) and (((a).den) > (0))) and ((((a).num) * ((b).den)) == (((b).num) * ((a).den)))
class Address:
    @classmethod
    def default(cls, ):
        return lambda: Address_Address(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Address(self) -> bool:
        return isinstance(self, Address_Address)
class Address_Address(Address, NamedTuple('Address', [('page', Any), ('plain', Any), ('host', Any), ('bare', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPages.Address.Address({self.page.VerbatimString(True)}, {self.plain.VerbatimString(True)}, {self.host.VerbatimString(True)}, {self.bare.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Address_Address) and self.page == __o.page and self.plain == __o.plain and self.host == __o.host and self.bare == __o.bare
    def __hash__(self) -> int:
        return super().__hash__()
class Row:
    @classmethod
    def default(cls, ):
        return lambda: Row_Row(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Address.default()(), int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Row(self) -> bool:
        return isinstance(self, Row_Row)
class Row_Row(Row, NamedTuple('Row', [('url', Any), ('address', Any), ('clicks', Any), ('impressions', Any), ('num', Any), ('den', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPages.Row.Row({self.url.VerbatimString(True)}, {_dafny.string_of(self.address)}, {_dafny.string_of(self.clicks)}, {_dafny.string_of(self.impressions)}, {_dafny.string_of(self.num)}, {_dafny.string_of(self.den)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Row_Row) and self.url == __o.url and self.address == __o.address and self.clicks == __o.clicks and self.impressions == __o.impressions and self.num == __o.num and self.den == __o.den
    def __hash__(self) -> int:
        return super().__hash__()
class Sum:
    @classmethod
    def default(cls, ):
        return lambda: Sum_Sum(Row.default()(), _dafny.Seq({}), int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Sum(self) -> bool:
        return isinstance(self, Sum_Sum)
class Sum_Sum(Sum, NamedTuple('Sum', [('first', Any), ('addresses', Any), ('clicks', Any), ('impressions', Any), ('top', Any), ('bottom', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPages.Sum.Sum({_dafny.string_of(self.first)}, {_dafny.string_of(self.addresses)}, {_dafny.string_of(self.clicks)}, {_dafny.string_of(self.impressions)}, {_dafny.string_of(self.top)}, {_dafny.string_of(self.bottom)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Sum_Sum) and self.first == __o.first and self.addresses == __o.addresses and self.clicks == __o.clicks and self.impressions == __o.impressions and self.top == __o.top and self.bottom == __o.bottom
    def __hash__(self) -> int:
        return super().__hash__()
class Page:
    @classmethod
    def default(cls, ):
        return lambda: Page_Page(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Page(self) -> bool:
        return isinstance(self, Page_Page)
class Page_Page(Page, NamedTuple('Page', [('url', Any), ('addresses', Any), ('clicks', Any), ('impressions', Any), ('num', Any), ('den', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPages.Page.Page({self.url.VerbatimString(True)}, {_dafny.string_of(self.addresses)}, {_dafny.string_of(self.clicks)}, {_dafny.string_of(self.impressions)}, {_dafny.string_of(self.num)}, {_dafny.string_of(self.den)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Page_Page) and self.url == __o.url and self.addresses == __o.addresses and self.clicks == __o.clicks and self.impressions == __o.impressions and self.num == __o.num and self.den == __o.den
    def __hash__(self) -> int:
        return super().__hash__()
