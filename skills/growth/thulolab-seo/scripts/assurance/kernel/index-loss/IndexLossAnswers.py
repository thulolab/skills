import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import IndexLossReadings as IndexLossReadings
import IndexLossSignals as IndexLossSignals
class Class:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Class_Removed(), Class_Unread(), Class_Lost(), Class_Kept(), Class_New(), Class_Gained(), Class_StillOut(), Class_NoHistory()]
    @classmethod
    def default(cls, ):
        return lambda: Class_Removed()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Removed(self) -> bool:
        return isinstance(self, Class_Removed)
    @property
    def is_Unread(self) -> bool:
        return isinstance(self, Class_Unread)
    @property
    def is_Lost(self) -> bool:
        return isinstance(self, Class_Lost)
    @property
    def is_Kept(self) -> bool:
        return isinstance(self, Class_Kept)
    @property
    def is_New(self) -> bool:
        return isinstance(self, Class_New)
    @property
    def is_Gained(self) -> bool:
        return isinstance(self, Class_Gained)
    @property
    def is_StillOut(self) -> bool:
        return isinstance(self, Class_StillOut)
    @property
    def is_NoHistory(self) -> bool:
        return isinstance(self, Class_NoHistory)
class Class_Removed(Class, NamedTuple('Removed', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Class.Removed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Class_Removed)
    def __hash__(self) -> int:
        return super().__hash__()
class Class_Unread(Class, NamedTuple('Unread', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Class.Unread'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Class_Unread)
    def __hash__(self) -> int:
        return super().__hash__()
class Class_Lost(Class, NamedTuple('Lost', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Class.Lost'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Class_Lost)
    def __hash__(self) -> int:
        return super().__hash__()
class Class_Kept(Class, NamedTuple('Kept', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Class.Kept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Class_Kept)
    def __hash__(self) -> int:
        return super().__hash__()
class Class_New(Class, NamedTuple('New', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Class.New'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Class_New)
    def __hash__(self) -> int:
        return super().__hash__()
class Class_Gained(Class, NamedTuple('Gained', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Class.Gained'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Class_Gained)
    def __hash__(self) -> int:
        return super().__hash__()
class Class_StillOut(Class, NamedTuple('StillOut', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Class.StillOut'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Class_StillOut)
    def __hash__(self) -> int:
        return super().__hash__()
class Class_NoHistory(Class, NamedTuple('NoHistory', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Class.NoHistory'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Class_NoHistory)
    def __hash__(self) -> int:
        return super().__hash__()
class Step:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Step_Nothing(), Step_Investigate(), Step_Wait(), Step_FixPage(), Step_SiteFirst(), Step_FindHistory(), Step_ReadAgain()]
    @classmethod
    def default(cls, ):
        return lambda: Step_Nothing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Nothing(self) -> bool:
        return isinstance(self, Step_Nothing)
    @property
    def is_Investigate(self) -> bool:
        return isinstance(self, Step_Investigate)
    @property
    def is_Wait(self) -> bool:
        return isinstance(self, Step_Wait)
    @property
    def is_FixPage(self) -> bool:
        return isinstance(self, Step_FixPage)
    @property
    def is_SiteFirst(self) -> bool:
        return isinstance(self, Step_SiteFirst)
    @property
    def is_FindHistory(self) -> bool:
        return isinstance(self, Step_FindHistory)
    @property
    def is_ReadAgain(self) -> bool:
        return isinstance(self, Step_ReadAgain)
class Step_Nothing(Step, NamedTuple('Nothing', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Step.Nothing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Step_Nothing)
    def __hash__(self) -> int:
        return super().__hash__()
class Step_Investigate(Step, NamedTuple('Investigate', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Step.Investigate'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Step_Investigate)
    def __hash__(self) -> int:
        return super().__hash__()
class Step_Wait(Step, NamedTuple('Wait', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Step.Wait'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Step_Wait)
    def __hash__(self) -> int:
        return super().__hash__()
class Step_FixPage(Step, NamedTuple('FixPage', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Step.FixPage'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Step_FixPage)
    def __hash__(self) -> int:
        return super().__hash__()
class Step_SiteFirst(Step, NamedTuple('SiteFirst', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Step.SiteFirst'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Step_SiteFirst)
    def __hash__(self) -> int:
        return super().__hash__()
class Step_FindHistory(Step, NamedTuple('FindHistory', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Step.FindHistory'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Step_FindHistory)
    def __hash__(self) -> int:
        return super().__hash__()
class Step_ReadAgain(Step, NamedTuple('ReadAgain', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Step.ReadAgain'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Step_ReadAgain)
    def __hash__(self) -> int:
        return super().__hash__()
class Line:
    @classmethod
    def default(cls, ):
        return lambda: Line_Line(Class.default()(), Step.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Line(self) -> bool:
        return isinstance(self, Line_Line)
class Line_Line(Line, NamedTuple('Line', [('class__', Any), ('step', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Line.Line({_dafny.string_of(self.class__)}, {_dafny.string_of(self.step)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Line_Line) and self.class__ == __o.class__ and self.step == __o.step
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Verdict_InvestigateSite(), Verdict_InvestigatePages(), Verdict_Undecided(), Verdict_AllSteady()]
    @classmethod
    def default(cls, ):
        return lambda: Verdict_InvestigateSite()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_InvestigateSite(self) -> bool:
        return isinstance(self, Verdict_InvestigateSite)
    @property
    def is_InvestigatePages(self) -> bool:
        return isinstance(self, Verdict_InvestigatePages)
    @property
    def is_Undecided(self) -> bool:
        return isinstance(self, Verdict_Undecided)
    @property
    def is_AllSteady(self) -> bool:
        return isinstance(self, Verdict_AllSteady)
class Verdict_InvestigateSite(Verdict, NamedTuple('InvestigateSite', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Verdict.InvestigateSite'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_InvestigateSite)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_InvestigatePages(Verdict, NamedTuple('InvestigatePages', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Verdict.InvestigatePages'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_InvestigatePages)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Undecided(Verdict, NamedTuple('Undecided', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Verdict.Undecided'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Undecided)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_AllSteady(Verdict, NamedTuple('AllSteady', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Verdict.AllSteady'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_AllSteady)
    def __hash__(self) -> int:
        return super().__hash__()
class Report:
    @classmethod
    def default(cls, ):
        return lambda: Report_Report(int(0), int(0), IndexLossSignals.Signal.default()(), IndexLossSignals.Signal.default()(), IndexLossSignals.Signal.default()(), IndexLossSignals.Signal.default()(), Verdict.default()(), False, _dafny.Map({}), int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Report(self) -> bool:
        return isinstance(self, Report_Report)
class Report_Report(Report, NamedTuple('Report', [('before', Any), ('now', Any), ('coverage', Any), ('sample', Any), ('clicks', Any), ('impressions', Any), ('verdict', Any), ('severe', Any), ('lines', Any), ('recheck', Any), ('cause', Any), ('events', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Report.Report({_dafny.string_of(self.before)}, {_dafny.string_of(self.now)}, {_dafny.string_of(self.coverage)}, {_dafny.string_of(self.sample)}, {_dafny.string_of(self.clicks)}, {_dafny.string_of(self.impressions)}, {_dafny.string_of(self.verdict)}, {_dafny.string_of(self.severe)}, {_dafny.string_of(self.lines)}, {_dafny.string_of(self.recheck)}, {self.cause.VerbatimString(True)}, {_dafny.string_of(self.events)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Report_Report) and self.before == __o.before and self.now == __o.now and self.coverage == __o.coverage and self.sample == __o.sample and self.clicks == __o.clicks and self.impressions == __o.impressions and self.verdict == __o.verdict and self.severe == __o.severe and self.lines == __o.lines and self.recheck == __o.recheck and self.cause == __o.cause and self.events == __o.events
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_ReadingsFit(), Rule_PlanRule(), Rule_DatesRule(), Rule_CoverageRule(), Rule_SampleRule(), Rule_TrafficRule(), Rule_VerdictRule(), Rule_PagesRule(), Rule_CauseRule()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_ReadingsFit()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ReadingsFit(self) -> bool:
        return isinstance(self, Rule_ReadingsFit)
    @property
    def is_PlanRule(self) -> bool:
        return isinstance(self, Rule_PlanRule)
    @property
    def is_DatesRule(self) -> bool:
        return isinstance(self, Rule_DatesRule)
    @property
    def is_CoverageRule(self) -> bool:
        return isinstance(self, Rule_CoverageRule)
    @property
    def is_SampleRule(self) -> bool:
        return isinstance(self, Rule_SampleRule)
    @property
    def is_TrafficRule(self) -> bool:
        return isinstance(self, Rule_TrafficRule)
    @property
    def is_VerdictRule(self) -> bool:
        return isinstance(self, Rule_VerdictRule)
    @property
    def is_PagesRule(self) -> bool:
        return isinstance(self, Rule_PagesRule)
    @property
    def is_CauseRule(self) -> bool:
        return isinstance(self, Rule_CauseRule)
class Rule_ReadingsFit(Rule, NamedTuple('ReadingsFit', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.ReadingsFit'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReadingsFit)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PlanRule(Rule, NamedTuple('PlanRule', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.PlanRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PlanRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DatesRule(Rule, NamedTuple('DatesRule', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.DatesRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DatesRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_CoverageRule(Rule, NamedTuple('CoverageRule', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.CoverageRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_CoverageRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SampleRule(Rule, NamedTuple('SampleRule', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.SampleRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SampleRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TrafficRule(Rule, NamedTuple('TrafficRule', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.TrafficRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TrafficRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_VerdictRule(Rule, NamedTuple('VerdictRule', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.VerdictRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_VerdictRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PagesRule(Rule, NamedTuple('PagesRule', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.PagesRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PagesRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_CauseRule(Rule, NamedTuple('CauseRule', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossAnswers.Rule.CauseRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_CauseRule)
    def __hash__(self) -> int:
        return super().__hash__()
