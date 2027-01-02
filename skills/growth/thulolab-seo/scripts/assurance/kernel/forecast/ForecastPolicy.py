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
    def Need(weekly):
        if weekly:
            return 4
        elif True:
            return 1
    @staticmethod
    def Insert(x, s):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if ((len(s)) == (0)) or ((x) <= ((s)[0])):
                    return (d_0___accumulator_) + ((_dafny.SeqWithoutIsStrInference([x])) + (s))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([(s)[0]]))
                    in0_ = x
                    in1_ = _dafny.SeqWithoutIsStrInference((s)[1::])
                    x = in0_
                    s = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Sorted(s):
        if (len(s)) == (0):
            return _dafny.SeqWithoutIsStrInference([])
        elif True:
            return default__.Insert((s)[0], default__.Sorted(_dafny.SeqWithoutIsStrInference((s)[1::])))
    @staticmethod
    def TwiceMedian(s):
        d_0_t_ = default__.Sorted(s)
        return ((d_0_t_)[_dafny.euclidian_division((len(d_0_t_)) - (1), 2)]) + ((d_0_t_)[_dafny.euclidian_division(len(d_0_t_), 2)])
    @staticmethod
    def RiseFrom(month, before, after, need):
        if ((len(before)) < (need)) or ((len(after)) < (need)):
            return Option_None()
        elif True:
            return Option_Some(Rise_Rise(month, default__.TwiceMedian(before), default__.TwiceMedian(after)))
    @staticmethod
    def Kept(month, rise):
        if (rise).is_Some:
            return _dafny.SeqWithoutIsStrInference([(rise).value])
        elif True:
            return _dafny.SeqWithoutIsStrInference([])
    @staticmethod
    def Gap(month, rise):
        if (rise).is_Some:
            return _dafny.SeqWithoutIsStrInference([])
        elif True:
            return _dafny.SeqWithoutIsStrInference([month])
    @staticmethod
    def Hit(r):
        return ((((r).after) - ((r).before)) >= (10)) and (((5) * ((r).after)) >= ((6) * ((r).before)))
    @staticmethod
    def Hits(rises):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (len(rises)) == (0):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((1 if default__.Hit((rises)[0]) else 0))
                    in0_ = _dafny.SeqWithoutIsStrInference((rises)[1::])
                    rises = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Classify(rises):
        if (len(rises)) < (3):
            return Status_Insufficient()
        elif (default__.Hits(rises)) >= (2):
            return Status_Candidate()
        elif True:
            return Status_Hold()
    @staticmethod
    def Equals(r, num, den):
        return (((r).den) > (0)) and ((((r).num) * (den)) == ((num) * ((r).den)))
    @staticmethod
    def LineFits(line, rise):
        return ((((((line).month) == ((rise).month)) and (default__.Equals((line).before, (rise).before, 2))) and (default__.Equals((line).after, (rise).after, 2))) and (default__.Equals((line).lift, ((rise).after) - ((rise).before), 2))) and (((line).hit) == (default__.Hit(rise)))
    @staticmethod
    def MiddleFits(middle, rises):
        if (len(rises)) == (3):
            return ((middle).is_Some) and (default__.Equals((middle).value, default__.TwiceMedian(_dafny.SeqWithoutIsStrInference([(((rises)[0]).after) - (((rises)[0]).before), (((rises)[1]).after) - (((rises)[1]).before), (((rises)[2]).after) - (((rises)[2]).before)])), 4))
        elif True:
            return (middle).is_None
    @staticmethod
    def InOrder(a, b):
        return ((((a).status) == (Status_Candidate())) and (((b).status) != (Status_Candidate()))) or (((((a).status) == (Status_Candidate())) == (((b).status) == (Status_Candidate()))) and (((a).hits) >= ((b).hits)))
    @staticmethod
    def ReadingsValid(weekly, readings):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(readings)))) or (((0) <= (((readings)[d_0_i_]).value)) and ((((readings)[d_0_i_]).value) <= (100)))
        def lambda1_(forall_var_1_):
            def lambda2_(forall_var_2_):
                d_2_j_: int = forall_var_2_
                return not ((((0) <= (d_1_i_)) and ((d_1_i_) < (d_2_j_))) and ((d_2_j_) < (len(readings)))) or ((((readings)[d_1_i_]).day) != (((readings)[d_2_j_]).day))
            d_1_i_: int = forall_var_1_
            return _dafny.quantifier(_dafny.IntegerRange((d_1_i_) + (1), len(readings)), True, lambda2_)
        def lambda3_(forall_var_3_):
            d_3_i_: int = forall_var_3_
            return not (((0) <= (d_3_i_)) and ((d_3_i_) < (len(readings)))) or ((_dafny.euclidian_modulus((((readings)[d_3_i_]).day) - (((readings)[0]).day), 7)) == (0))
        return ((_dafny.quantifier(_dafny.IntegerRange(0, len(readings)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len(readings)), True, lambda1_))) and (not (weekly) or (_dafny.quantifier(_dafny.IntegerRange(0, len(readings)), True, lambda3_)))
    @staticmethod
    def LabelsUnique(series):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len(series)))) or ((((series)[d_0_i_]).name) != (((series)[d_1_j_]).name))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len(series)), True, lambda1_)
        return _dafny.quantifier(_dafny.IntegerRange(0, len(series)), True, lambda0_)
    @staticmethod
    def Labels(series):
        return _dafny.SeqWithoutIsStrInference([((series)[d_0_i_]).name for d_0_i_ in range(len(series))])
    @staticmethod
    def RowLabels(rows):
        return _dafny.SeqWithoutIsStrInference([((rows)[d_0_i_]).name for d_0_i_ in range(len(rows))])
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
        return f'ForecastPolicy.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Option_Some(Option, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Option.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Reading:
    @classmethod
    def default(cls, ):
        return lambda: Reading_Reading(int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Reading(self) -> bool:
        return isinstance(self, Reading_Reading)
class Reading_Reading(Reading, NamedTuple('Reading', [('day', Any), ('month', Any), ('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Reading.Reading({_dafny.string_of(self.day)}, {_dafny.string_of(self.month)}, {_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reading_Reading) and self.day == __o.day and self.month == __o.month and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Series:
    @classmethod
    def default(cls, ):
        return lambda: Series_Series(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Series(self) -> bool:
        return isinstance(self, Series_Series)
class Series_Series(Series, NamedTuple('Series', [('name', Any), ('readings', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Series.Series({self.name.VerbatimString(True)}, {_dafny.string_of(self.readings)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Series_Series) and self.name == __o.name and self.readings == __o.readings
    def __hash__(self) -> int:
        return super().__hash__()
class Ratio:
    @classmethod
    def default(cls, ):
        return lambda: Ratio_Ratio(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Ratio(self) -> bool:
        return isinstance(self, Ratio_Ratio)
class Ratio_Ratio(Ratio, NamedTuple('Ratio', [('num', Any), ('den', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Ratio.Ratio({_dafny.string_of(self.num)}, {_dafny.string_of(self.den)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ratio_Ratio) and self.num == __o.num and self.den == __o.den
    def __hash__(self) -> int:
        return super().__hash__()
class Status:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Status_Candidate(), Status_Hold(), Status_Insufficient()]
    @classmethod
    def default(cls, ):
        return lambda: Status_Candidate()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Candidate(self) -> bool:
        return isinstance(self, Status_Candidate)
    @property
    def is_Hold(self) -> bool:
        return isinstance(self, Status_Hold)
    @property
    def is_Insufficient(self) -> bool:
        return isinstance(self, Status_Insufficient)
class Status_Candidate(Status, NamedTuple('Candidate', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Status.Candidate'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Status_Candidate)
    def __hash__(self) -> int:
        return super().__hash__()
class Status_Hold(Status, NamedTuple('Hold', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Status.Hold'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Status_Hold)
    def __hash__(self) -> int:
        return super().__hash__()
class Status_Insufficient(Status, NamedTuple('Insufficient', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Status.Insufficient'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Status_Insufficient)
    def __hash__(self) -> int:
        return super().__hash__()
class Rise:
    @classmethod
    def default(cls, ):
        return lambda: Rise_Rise(int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Rise(self) -> bool:
        return isinstance(self, Rise_Rise)
class Rise_Rise(Rise, NamedTuple('Rise', [('month', Any), ('before', Any), ('after', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rise.Rise({_dafny.string_of(self.month)}, {_dafny.string_of(self.before)}, {_dafny.string_of(self.after)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rise_Rise) and self.month == __o.month and self.before == __o.before and self.after == __o.after
    def __hash__(self) -> int:
        return super().__hash__()
class Line:
    @classmethod
    def default(cls, ):
        return lambda: Line_Line(int(0), Ratio.default()(), Ratio.default()(), Ratio.default()(), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Line(self) -> bool:
        return isinstance(self, Line_Line)
class Line_Line(Line, NamedTuple('Line', [('month', Any), ('before', Any), ('after', Any), ('lift', Any), ('hit', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Line.Line({_dafny.string_of(self.month)}, {_dafny.string_of(self.before)}, {_dafny.string_of(self.after)}, {_dafny.string_of(self.lift)}, {_dafny.string_of(self.hit)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Line_Line) and self.month == __o.month and self.before == __o.before and self.after == __o.after and self.lift == __o.lift and self.hit == __o.hit
    def __hash__(self) -> int:
        return super().__hash__()
class Row:
    @classmethod
    def default(cls, ):
        return lambda: Row_Row(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Status.default()(), int(0), _dafny.Seq({}), _dafny.Seq({}), Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Row(self) -> bool:
        return isinstance(self, Row_Row)
class Row_Row(Row, NamedTuple('Row', [('name', Any), ('status', Any), ('hits', Any), ('history', Any), ('missing', Any), ('middle', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Row.Row({self.name.VerbatimString(True)}, {_dafny.string_of(self.status)}, {_dafny.string_of(self.hits)}, {_dafny.string_of(self.history)}, {_dafny.string_of(self.missing)}, {_dafny.string_of(self.middle)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Row_Row) and self.name == __o.name and self.status == __o.status and self.hits == __o.hits and self.history == __o.history and self.missing == __o.missing and self.middle == __o.middle
    def __hash__(self) -> int:
        return super().__hash__()
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(False, int(0), int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('weekly', Any), ('asOf', Any), ('asOfMonth', Any), ('series', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Request.Request({_dafny.string_of(self.weekly)}, {_dafny.string_of(self.asOf)}, {_dafny.string_of(self.asOfMonth)}, {_dafny.string_of(self.series)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.weekly == __o.weekly and self.asOf == __o.asOf and self.asOfMonth == __o.asOfMonth and self.series == __o.series
    def __hash__(self) -> int:
        return super().__hash__()
class Outlook:
    @classmethod
    def default(cls, ):
        return lambda: Outlook_Outlook(int(0), int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Outlook(self) -> bool:
        return isinstance(self, Outlook_Outlook)
class Outlook_Outlook(Outlook, NamedTuple('Outlook', [('asOf', Any), ('target', Any), ('rows', Any)])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Outlook.Outlook({_dafny.string_of(self.asOf)}, {_dafny.string_of(self.target)}, {_dafny.string_of(self.rows)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Outlook_Outlook) and self.asOf == __o.asOf and self.target == __o.target and self.rows == __o.rows
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_ExportValid(), Rule_MonthRule(), Rule_Complete(), Rule_CandidateRule(), Rule_HistoryRule(), Rule_StatusRule(), Rule_MiddleRule(), Rule_Ordered()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_ExportValid()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ExportValid(self) -> bool:
        return isinstance(self, Rule_ExportValid)
    @property
    def is_MonthRule(self) -> bool:
        return isinstance(self, Rule_MonthRule)
    @property
    def is_Complete(self) -> bool:
        return isinstance(self, Rule_Complete)
    @property
    def is_CandidateRule(self) -> bool:
        return isinstance(self, Rule_CandidateRule)
    @property
    def is_HistoryRule(self) -> bool:
        return isinstance(self, Rule_HistoryRule)
    @property
    def is_StatusRule(self) -> bool:
        return isinstance(self, Rule_StatusRule)
    @property
    def is_MiddleRule(self) -> bool:
        return isinstance(self, Rule_MiddleRule)
    @property
    def is_Ordered(self) -> bool:
        return isinstance(self, Rule_Ordered)
class Rule_ExportValid(Rule, NamedTuple('ExportValid', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rule.ExportValid'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ExportValid)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_MonthRule(Rule, NamedTuple('MonthRule', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rule.MonthRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_MonthRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Complete(Rule, NamedTuple('Complete', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rule.Complete'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Complete)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_CandidateRule(Rule, NamedTuple('CandidateRule', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rule.CandidateRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_CandidateRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_HistoryRule(Rule, NamedTuple('HistoryRule', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rule.HistoryRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_HistoryRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_StatusRule(Rule, NamedTuple('StatusRule', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rule.StatusRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_StatusRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_MiddleRule(Rule, NamedTuple('MiddleRule', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rule.MiddleRule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_MiddleRule)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Ordered(Rule, NamedTuple('Ordered', [])):
    def __dafnystr__(self) -> str:
        return f'ForecastPolicy.Rule.Ordered'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Ordered)
    def __hash__(self) -> int:
        return super().__hash__()
