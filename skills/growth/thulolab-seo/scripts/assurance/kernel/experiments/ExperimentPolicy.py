import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import OpportunityPages as OpportunityPages
import OpportunityPolicy as OpportunityPolicy
class default__:
    def  __init__(self):
        pass
    @_dafny.classproperty
    def Measure(instance):
        return _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "clicks and CTR on the same queries"))
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(OpportunityPolicy.Request.default()(), OpportunityPolicy.Report.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('source', Any), ('listed', Any)])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Request.Request({_dafny.string_of(self.source)}, {_dafny.string_of(self.listed)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.source == __o.source and self.listed == __o.listed
    def __hash__(self) -> int:
        return super().__hash__()
class Record:
    @classmethod
    def default(cls, ):
        return lambda: Record_Record(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Record(self) -> bool:
        return isinstance(self, Record_Record)
class Record_Record(Record, NamedTuple('Record', [('url', Any), ('metric', Any), ('baselineStart', Any), ('baselineEnd', Any), ('start', Any), ('review', Any)])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Record.Record({self.url.VerbatimString(True)}, {self.metric.VerbatimString(True)}, {_dafny.string_of(self.baselineStart)}, {_dafny.string_of(self.baselineEnd)}, {_dafny.string_of(self.start)}, {_dafny.string_of(self.review)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Record_Record) and self.url == __o.url and self.metric == __o.metric and self.baselineStart == __o.baselineStart and self.baselineEnd == __o.baselineEnd and self.start == __o.start and self.review == __o.review
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_ListHolds(), Rule_Eligible(), Rule_BaselineKept(), Rule_BaselineFirst(), Rule_BaselineRecent(), Rule_ReviewDue(), Rule_MeasureNamed()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_ListHolds()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ListHolds(self) -> bool:
        return isinstance(self, Rule_ListHolds)
    @property
    def is_Eligible(self) -> bool:
        return isinstance(self, Rule_Eligible)
    @property
    def is_BaselineKept(self) -> bool:
        return isinstance(self, Rule_BaselineKept)
    @property
    def is_BaselineFirst(self) -> bool:
        return isinstance(self, Rule_BaselineFirst)
    @property
    def is_BaselineRecent(self) -> bool:
        return isinstance(self, Rule_BaselineRecent)
    @property
    def is_ReviewDue(self) -> bool:
        return isinstance(self, Rule_ReviewDue)
    @property
    def is_MeasureNamed(self) -> bool:
        return isinstance(self, Rule_MeasureNamed)
class Rule_ListHolds(Rule, NamedTuple('ListHolds', [])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Rule.ListHolds'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ListHolds)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Eligible(Rule, NamedTuple('Eligible', [])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Rule.Eligible'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Eligible)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_BaselineKept(Rule, NamedTuple('BaselineKept', [])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Rule.BaselineKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_BaselineKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_BaselineFirst(Rule, NamedTuple('BaselineFirst', [])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Rule.BaselineFirst'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_BaselineFirst)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_BaselineRecent(Rule, NamedTuple('BaselineRecent', [])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Rule.BaselineRecent'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_BaselineRecent)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ReviewDue(Rule, NamedTuple('ReviewDue', [])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Rule.ReviewDue'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReviewDue)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_MeasureNamed(Rule, NamedTuple('MeasureNamed', [])):
    def __dafnystr__(self) -> str:
        return f'ExperimentPolicy.Rule.MeasureNamed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_MeasureNamed)
    def __hash__(self) -> int:
        return super().__hash__()
