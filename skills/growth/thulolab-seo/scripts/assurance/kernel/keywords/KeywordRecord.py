import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import QuotePolicy as QuotePolicy
import KeywordEvidence as KeywordEvidence
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Decide(g, wanted):
        if ((g).fit) == (Fit_Misfit()):
            return Decision_Reject()
        elif ((((g).fit) == (Fit_FitUnknown())) or (((g).served) == (Served_ServedUnknown()))) or (((g).served) == (Served_ByPages(_dafny.SeqWithoutIsStrInference([])))):
            return Decision_Unknown()
        elif ((g).served).is_ByPages:
            if (len(((g).served).urls)) > (1):
                return Decision_MergeExisting()
            elif ((g).missing) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))):
                return Decision_ImproveExisting()
            elif True:
                return Decision_Defer()
        elif not(wanted):
            return Decision_Defer()
        elif True:
            source0_ = (g).shape
            if True:
                if source0_.is_Article:
                    return Decision_CreateArticle()
            if True:
                if source0_.is_Product:
                    return Decision_CreateProductPage()
            if True:
                if source0_.is_Tool:
                    return Decision_CreateTool()
            if True:
                return Decision_Unknown()
    @staticmethod
    def Creates(d):
        return (((d) == (Decision_CreateArticle())) or ((d) == (Decision_CreateProductPage()))) or ((d) == (Decision_CreateTool()))
    @staticmethod
    def Acts(d):
        return ((default__.Creates(d)) or ((d) == (Decision_ImproveExisting()))) or ((d) == (Decision_MergeExisting()))
    @staticmethod
    def ShapeOf(d):
        source0_ = d
        if True:
            if source0_.is_CreateArticle:
                return KeywordEvidence.Shape_Article()
        if True:
            if source0_.is_CreateProductPage:
                return KeywordEvidence.Shape_Product()
        if True:
            if source0_.is_CreateTool:
                return KeywordEvidence.Shape_Tool()
        if True:
            return KeywordEvidence.Shape_ShapeUnknown()
class Fit:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Fit_Fits(), Fit_Misfit(), Fit_FitUnknown()]
    @classmethod
    def default(cls, ):
        return lambda: Fit_Fits()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Fits(self) -> bool:
        return isinstance(self, Fit_Fits)
    @property
    def is_Misfit(self) -> bool:
        return isinstance(self, Fit_Misfit)
    @property
    def is_FitUnknown(self) -> bool:
        return isinstance(self, Fit_FitUnknown)
class Fit_Fits(Fit, NamedTuple('Fits', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Fit.Fits'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fit_Fits)
    def __hash__(self) -> int:
        return super().__hash__()
class Fit_Misfit(Fit, NamedTuple('Misfit', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Fit.Misfit'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fit_Misfit)
    def __hash__(self) -> int:
        return super().__hash__()
class Fit_FitUnknown(Fit, NamedTuple('FitUnknown', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Fit.FitUnknown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fit_FitUnknown)
    def __hash__(self) -> int:
        return super().__hash__()
class Served:
    @classmethod
    def default(cls, ):
        return lambda: Served_ByPages(_dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ByPages(self) -> bool:
        return isinstance(self, Served_ByPages)
    @property
    def is_NoPageBySite(self) -> bool:
        return isinstance(self, Served_NoPageBySite)
    @property
    def is_NoPageByExport(self) -> bool:
        return isinstance(self, Served_NoPageByExport)
    @property
    def is_ServedUnknown(self) -> bool:
        return isinstance(self, Served_ServedUnknown)
class Served_ByPages(Served, NamedTuple('ByPages', [('urls', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Served.ByPages({_dafny.string_of(self.urls)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Served_ByPages) and self.urls == __o.urls
    def __hash__(self) -> int:
        return super().__hash__()
class Served_NoPageBySite(Served, NamedTuple('NoPageBySite', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Served.NoPageBySite'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Served_NoPageBySite)
    def __hash__(self) -> int:
        return super().__hash__()
class Served_NoPageByExport(Served, NamedTuple('NoPageByExport', [('source', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Served.NoPageByExport({_dafny.string_of(self.source)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Served_NoPageByExport) and self.source == __o.source
    def __hash__(self) -> int:
        return super().__hash__()
class Served_ServedUnknown(Served, NamedTuple('ServedUnknown', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Served.ServedUnknown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Served_ServedUnknown)
    def __hash__(self) -> int:
        return super().__hash__()
class Decision:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Decision_ImproveExisting(), Decision_MergeExisting(), Decision_CreateArticle(), Decision_CreateProductPage(), Decision_CreateTool(), Decision_Defer(), Decision_Reject(), Decision_Unknown()]
    @classmethod
    def default(cls, ):
        return lambda: Decision_ImproveExisting()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ImproveExisting(self) -> bool:
        return isinstance(self, Decision_ImproveExisting)
    @property
    def is_MergeExisting(self) -> bool:
        return isinstance(self, Decision_MergeExisting)
    @property
    def is_CreateArticle(self) -> bool:
        return isinstance(self, Decision_CreateArticle)
    @property
    def is_CreateProductPage(self) -> bool:
        return isinstance(self, Decision_CreateProductPage)
    @property
    def is_CreateTool(self) -> bool:
        return isinstance(self, Decision_CreateTool)
    @property
    def is_Defer(self) -> bool:
        return isinstance(self, Decision_Defer)
    @property
    def is_Reject(self) -> bool:
        return isinstance(self, Decision_Reject)
    @property
    def is_Unknown(self) -> bool:
        return isinstance(self, Decision_Unknown)
class Decision_ImproveExisting(Decision, NamedTuple('ImproveExisting', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Decision.ImproveExisting'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decision_ImproveExisting)
    def __hash__(self) -> int:
        return super().__hash__()
class Decision_MergeExisting(Decision, NamedTuple('MergeExisting', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Decision.MergeExisting'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decision_MergeExisting)
    def __hash__(self) -> int:
        return super().__hash__()
class Decision_CreateArticle(Decision, NamedTuple('CreateArticle', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Decision.CreateArticle'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decision_CreateArticle)
    def __hash__(self) -> int:
        return super().__hash__()
class Decision_CreateProductPage(Decision, NamedTuple('CreateProductPage', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Decision.CreateProductPage'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decision_CreateProductPage)
    def __hash__(self) -> int:
        return super().__hash__()
class Decision_CreateTool(Decision, NamedTuple('CreateTool', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Decision.CreateTool'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decision_CreateTool)
    def __hash__(self) -> int:
        return super().__hash__()
class Decision_Defer(Decision, NamedTuple('Defer', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Decision.Defer'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decision_Defer)
    def __hash__(self) -> int:
        return super().__hash__()
class Decision_Reject(Decision, NamedTuple('Reject', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Decision.Reject'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decision_Reject)
    def __hash__(self) -> int:
        return super().__hash__()
class Decision_Unknown(Decision, NamedTuple('Unknown', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Decision.Unknown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decision_Unknown)
    def __hash__(self) -> int:
        return super().__hash__()
class Group:
    @classmethod
    def default(cls, ):
        return lambda: Group_Group(KeywordEvidence.Market.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Fit.default()(), Served.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), KeywordEvidence.Shape.default()(), int(0), _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Decision.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), KeywordEvidence.Maybe.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Group(self) -> bool:
        return isinstance(self, Group_Group)
class Group_Group(Group, NamedTuple('Group', [('market', Any), ('need', Any), ('fit', Any), ('served', Any), ('missing', Any), ('shape', Any), ('results', Any), ('considered', Any), ('page', Any), ('decision', Any), ('reason', Any), ('action', Any), ('measure', Any), ('review', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Group.Group({_dafny.string_of(self.market)}, {self.need.VerbatimString(True)}, {_dafny.string_of(self.fit)}, {_dafny.string_of(self.served)}, {self.missing.VerbatimString(True)}, {_dafny.string_of(self.shape)}, {_dafny.string_of(self.results)}, {_dafny.string_of(self.considered)}, {self.page.VerbatimString(True)}, {_dafny.string_of(self.decision)}, {self.reason.VerbatimString(True)}, {self.action.VerbatimString(True)}, {self.measure.VerbatimString(True)}, {_dafny.string_of(self.review)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Group_Group) and self.market == __o.market and self.need == __o.need and self.fit == __o.fit and self.served == __o.served and self.missing == __o.missing and self.shape == __o.shape and self.results == __o.results and self.considered == __o.considered and self.page == __o.page and self.decision == __o.decision and self.reason == __o.reason and self.action == __o.action and self.measure == __o.measure and self.review == __o.review
    def __hash__(self) -> int:
        return super().__hash__()
class Demand:
    @classmethod
    def default(cls, ):
        return lambda: Demand_Observed(int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Observed(self) -> bool:
        return isinstance(self, Demand_Observed)
    @property
    def is_Estimated(self) -> bool:
        return isinstance(self, Demand_Estimated)
    @property
    def is_DemandUnknown(self) -> bool:
        return isinstance(self, Demand_DemandUnknown)
class Demand_Observed(Demand, NamedTuple('Observed', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Demand.Observed({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Demand_Observed) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Demand_Estimated(Demand, NamedTuple('Estimated', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Demand.Estimated({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Demand_Estimated) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Demand_DemandUnknown(Demand, NamedTuple('DemandUnknown', [])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Demand.DemandUnknown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Demand_DemandUnknown)
    def __hash__(self) -> int:
        return super().__hash__()
class Line:
    @classmethod
    def default(cls, ):
        return lambda: Line_Line(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), KeywordEvidence.Market.default()(), int(0), Demand.default()(), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Line(self) -> bool:
        return isinstance(self, Line_Line)
class Line_Line(Line, NamedTuple('Line', [('text', Any), ('market', Any), ('group', Any), ('demand', Any), ('recurring', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Line.Line({self.text.VerbatimString(True)}, {_dafny.string_of(self.market)}, {_dafny.string_of(self.group)}, {_dafny.string_of(self.demand)}, {_dafny.string_of(self.recurring)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Line_Line) and self.text == __o.text and self.market == __o.market and self.group == __o.group and self.demand == __o.demand and self.recurring == __o.recurring
    def __hash__(self) -> int:
        return super().__hash__()
class Record:
    @classmethod
    def default(cls, ):
        return lambda: Record_Record(_dafny.Seq({}), _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Record(self) -> bool:
        return isinstance(self, Record_Record)
class Record_Record(Record, NamedTuple('Record', [('lines', Any), ('groups', Any), ('judge', Any), ('judged', Any)])):
    def __dafnystr__(self) -> str:
        return f'KeywordRecord.Record.Record({_dafny.string_of(self.lines)}, {_dafny.string_of(self.groups)}, {self.judge.VerbatimString(True)}, {_dafny.string_of(self.judged)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Record_Record) and self.lines == __o.lines and self.groups == __o.groups and self.judge == __o.judge and self.judged == __o.judged
    def __hash__(self) -> int:
        return super().__hash__()
