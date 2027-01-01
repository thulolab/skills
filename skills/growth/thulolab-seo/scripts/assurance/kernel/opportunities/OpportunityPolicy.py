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
    def Classify(p):
        if ((p).impressions) < (50):
            return Action_LowData()
        elif (((p).clicks) == (0)) and (((p).num) <= ((20) * ((p).den))):
            return Action_ReviewTitle()
        elif (((4) * ((p).den)) <= ((p).num)) and (((p).num) <= ((20) * ((p).den))):
            return Action_ImproveExisting()
        elif True:
            return Action_InspectIntent()
    @staticmethod
    def Rank(a):
        source0_ = a
        if True:
            if source0_.is_ReviewTitle:
                return 0
        if True:
            if source0_.is_ImproveExisting:
                return 1
        if True:
            if source0_.is_InspectIntent:
                return 2
        if True:
            return 3
    @staticmethod
    def IsWebAddress(url):
        return (((len(url)) > (7)) and ((_dafny.SeqWithoutIsStrInference((url)[:7:])) == (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "http://"))))) or (((len(url)) > (8)) and ((_dafny.SeqWithoutIsStrInference((url)[:8:])) == (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "https://")))))
    @staticmethod
    def PageValid(p):
        return (((default__.IsWebAddress((p).url)) and (((p).den) > (0))) and (((p).num) >= ((p).den))) and (((0) <= ((p).clicks)) and (((p).clicks) <= ((p).impressions)))
    @staticmethod
    def DaysValid(days):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len(days)))) or (((days)[d_0_i_]) != ((days)[d_1_j_]))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len(days)), True, lambda1_)
        def lambda2_(forall_var_2_):
            def lambda3_(forall_var_3_):
                d_3_j_: int = forall_var_3_
                return not ((((0) <= (d_2_i_)) and ((d_2_i_) < (len(days)))) and (((0) <= (d_3_j_)) and ((d_3_j_) < (len(days))))) or ((((days)[d_2_i_]) - ((days)[d_3_j_])) < (28))
            d_2_i_: int = forall_var_2_
            return _dafny.quantifier(_dafny.IntegerRange(0, len(days)), True, lambda3_)
        return (((len(days)) == (28)) and (_dafny.quantifier(_dafny.IntegerRange(0, len(days)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(days)), True, lambda2_))
    @staticmethod
    def UrlsUnique(pages):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len(pages)))) or ((((pages)[d_0_i_]).url) != (((pages)[d_1_j_]).url))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len(pages)), True, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange(0, len(pages)), True, lambda0_)
    @staticmethod
    def PagesUnique(pages):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len(pages)))) or (((((pages)[d_0_i_]).address).page) != ((((pages)[d_1_j_]).address).page))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len(pages)), True, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange(0, len(pages)), True, lambda0_)
    @staticmethod
    def OneHost(pages):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len(pages)))) or (not (((((pages)[d_0_i_]).address).bare) == ((((pages)[d_1_j_]).address).bare)) or (((((pages)[d_0_i_]).address).host) == ((((pages)[d_1_j_]).address).host)))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len(pages)), True, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange(0, len(pages)), True, lambda0_)
    @staticmethod
    def InOrder(a, b):
        return ((default__.Rank((a).action)) < (default__.Rank((b).action))) or (((default__.Rank((a).action)) == (default__.Rank((b).action))) and ((((a).page).impressions) >= (((b).page).impressions)))
    @staticmethod
    def PagesOf(entries):
        return _dafny.SeqWithoutIsStrInference([((entries)[d_0_i_]).page for d_0_i_ in range(len(entries))])
class Option:
    @classmethod
    def default(cls, ):
        return lambda: Option_None()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_None(self) -> bool:
        return isinstance(self, Option_None)
    @property
    def is_Some(self) -> bool:
        return isinstance(self, Option_Some)
class Option_None(Option, NamedTuple('None_', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Option_Some(Option, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Option.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Address:
    @classmethod
    def default(cls, ):
        return lambda: Address_Address(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Address(self) -> bool:
        return isinstance(self, Address_Address)
class Address_Address(Address, NamedTuple('Address', [('page', Any), ('host', Any), ('bare', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Address.Address({self.page.VerbatimString(True)}, {self.host.VerbatimString(True)}, {self.bare.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Address_Address) and self.page == __o.page and self.host == __o.host and self.bare == __o.bare
    def __hash__(self) -> int:
        return super().__hash__()
class Page:
    @classmethod
    def default(cls, ):
        return lambda: Page_Page(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Address.default()(), int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Page(self) -> bool:
        return isinstance(self, Page_Page)
class Page_Page(Page, NamedTuple('Page', [('url', Any), ('address', Any), ('clicks', Any), ('impressions', Any), ('num', Any), ('den', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Page.Page({self.url.VerbatimString(True)}, {_dafny.string_of(self.address)}, {_dafny.string_of(self.clicks)}, {_dafny.string_of(self.impressions)}, {_dafny.string_of(self.num)}, {_dafny.string_of(self.den)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Page_Page) and self.url == __o.url and self.address == __o.address and self.clicks == __o.clicks and self.impressions == __o.impressions and self.num == __o.num and self.den == __o.den
    def __hash__(self) -> int:
        return super().__hash__()
class Action:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Action_ReviewTitle(), Action_ImproveExisting(), Action_InspectIntent(), Action_LowData()]
    @classmethod
    def default(cls, ):
        return lambda: Action_ReviewTitle()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ReviewTitle(self) -> bool:
        return isinstance(self, Action_ReviewTitle)
    @property
    def is_ImproveExisting(self) -> bool:
        return isinstance(self, Action_ImproveExisting)
    @property
    def is_InspectIntent(self) -> bool:
        return isinstance(self, Action_InspectIntent)
    @property
    def is_LowData(self) -> bool:
        return isinstance(self, Action_LowData)
class Action_ReviewTitle(Action, NamedTuple('ReviewTitle', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Action.ReviewTitle'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Action_ReviewTitle)
    def __hash__(self) -> int:
        return super().__hash__()
class Action_ImproveExisting(Action, NamedTuple('ImproveExisting', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Action.ImproveExisting'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Action_ImproveExisting)
    def __hash__(self) -> int:
        return super().__hash__()
class Action_InspectIntent(Action, NamedTuple('InspectIntent', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Action.InspectIntent'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Action_InspectIntent)
    def __hash__(self) -> int:
        return super().__hash__()
class Action_LowData(Action, NamedTuple('LowData', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Action.LowData'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Action_LowData)
    def __hash__(self) -> int:
        return super().__hash__()
class Entry:
    @classmethod
    def default(cls, ):
        return lambda: Entry_Entry(Page.default()(), Action.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Entry(self) -> bool:
        return isinstance(self, Entry_Entry)
class Entry_Entry(Entry, NamedTuple('Entry', [('page', Any), ('action', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Entry.Entry({_dafny.string_of(self.page)}, {_dafny.string_of(self.action)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Entry_Entry) and self.page == __o.page and self.action == __o.action
    def __hash__(self) -> int:
        return super().__hash__()
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(_dafny.Seq({}), _dafny.Seq({}), int(0), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('pages', Any), ('days', Any), ('asOf', Any), ('target', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Request.Request({_dafny.string_of(self.pages)}, {_dafny.string_of(self.days)}, {_dafny.string_of(self.asOf)}, {_dafny.string_of(self.target)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.pages == __o.pages and self.days == __o.days and self.asOf == __o.asOf and self.target == __o.target
    def __hash__(self) -> int:
        return super().__hash__()
class Report:
    @classmethod
    def default(cls, ):
        return lambda: Report_Report(int(0), int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Report(self) -> bool:
        return isinstance(self, Report_Report)
class Report_Report(Report, NamedTuple('Report', [('start', Any), ('end', Any), ('entries', Any)])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Report.Report({_dafny.string_of(self.start)}, {_dafny.string_of(self.end)}, {_dafny.string_of(self.entries)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Report_Report) and self.start == __o.start and self.end == __o.end and self.entries == __o.entries
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_ExportValid(), Rule_PeriodBound(), Rule_SourceKept(), Rule_TitleRule(), Rule_ClassRule(), Rule_Complete(), Rule_Ordered(), Rule_TargetRule()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_ExportValid()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ExportValid(self) -> bool:
        return isinstance(self, Rule_ExportValid)
    @property
    def is_PeriodBound(self) -> bool:
        return isinstance(self, Rule_PeriodBound)
    @property
    def is_SourceKept(self) -> bool:
        return isinstance(self, Rule_SourceKept)
    @property
    def is_TitleRule(self) -> bool:
        return isinstance(self, Rule_TitleRule)
    @property
    def is_ClassRule(self) -> bool:
        return isinstance(self, Rule_ClassRule)
    @property
    def is_Complete(self) -> bool:
        return isinstance(self, Rule_Complete)
    @property
    def is_Ordered(self) -> bool:
        return isinstance(self, Rule_Ordered)
    @property
    def is_TargetRule(self) -> bool:
        return isinstance(self, Rule_TargetRule)
class Rule_ExportValid(Rule, NamedTuple('ExportValid', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Rule.ExportValid'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ExportValid)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PeriodBound(Rule, NamedTuple('PeriodBound', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Rule.PeriodBound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PeriodBound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SourceKept(Rule, NamedTuple('SourceKept', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Rule.SourceKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SourceKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TitleRule(Rule, NamedTuple('TitleRule', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Rule.TitleRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TitleRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ClassRule(Rule, NamedTuple('ClassRule', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Rule.ClassRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ClassRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Complete(Rule, NamedTuple('Complete', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Rule.Complete'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Complete)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Ordered(Rule, NamedTuple('Ordered', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Rule.Ordered'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Ordered)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TargetRule(Rule, NamedTuple('TargetRule', [])):
    def __dafnystr__(self) -> str:
        return f'OpportunityPolicy.Rule.TargetRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TargetRule)
    def __hash__(self) -> int:
        return super().__hash__()
