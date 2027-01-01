import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ScorePolicy as ScorePolicy
import TaskPolicy as TaskPolicy
import WorkPolicy as WorkPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def WindowsFit(f):
        return ((((((f).now).window).end) == (((((f).now).window).start) + (27))) and (((((f).before).window).end) == (((((f).now).window).start) - (1)))) and (((((f).before).window).start) == (((((f).before).window).end) - (27)))
    @staticmethod
    def Known(list_):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(list_)))) or (((((list_)[d_0_i_]).clicks).is_Some) and ((((list_)[d_0_i_]).impressions).is_Some))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(list_)), True, lambda0_)
    @staticmethod
    def Part(p, clicks):
        d_0_o_ = ((p).clicks if clicks else (p).impressions)
        if (d_0_o_).is_Some:
            return (d_0_o_).value
        elif True:
            return 0
    @staticmethod
    def Sum(list_, clicks):
        hresult_: int = int(0)
        d_0_k_: int
        d_0_k_ = 0
        d_1_sum_: int
        d_1_sum_ = 0
        while (d_0_k_) < (len(list_)):
            d_1_sum_ = (d_1_sum_) + (default__.Part((list_)[d_0_k_], clicks))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_sum_
        return hresult_
        return hresult_
    @staticmethod
    def AddsUp(total, list_):
        return not (((default__.Known(list_)) and (((total).clicks).is_Some)) and (((total).impressions).is_Some)) or (((default__.Sum(list_, True)) == (((total).clicks).value)) and ((default__.Sum(list_, False)) == (((total).impressions).value)))
    @staticmethod
    def DaysFit(p, complete):
        pat_let_tv0_ = p
        pat_let_tv1_ = p
        pat_let_tv2_ = complete
        pat_let_tv3_ = p
        def iife0_(_pat_let0_0):
            def iife1_(d_0_days_):
                def lambda0_(forall_var_0_):
                    d_1_i_: int = forall_var_0_
                    return not (((0) <= (d_1_i_)) and ((d_1_i_) < (len(d_0_days_)))) or (((((pat_let_tv0_).window).start) <= (((d_0_days_)[d_1_i_]).date)) and ((((d_0_days_)[d_1_i_]).date) <= (((pat_let_tv1_).window).end)))
                def lambda1_(forall_var_1_):
                    def lambda2_(forall_var_2_):
                        d_3_j_: int = forall_var_2_
                        return not ((((0) <= (d_2_i_)) and ((d_2_i_) < (d_3_j_))) and ((d_3_j_) < (len(d_0_days_)))) or ((((d_0_days_)[d_2_i_]).date) != (((d_0_days_)[d_3_j_]).date))
                    d_2_i_: int = forall_var_1_
                    return _dafny.quantifier(_dafny.IntegerRange((d_2_i_) + (1), len(d_0_days_)), True, lambda2_)
                return ((_dafny.quantifier(_dafny.IntegerRange(0, len(d_0_days_)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len(d_0_days_)), True, lambda1_))) and (not (pat_let_tv2_) or (default__.AddsUp((pat_let_tv3_).total, _dafny.SeqWithoutIsStrInference([((d_0_days_)[d_4_i_]).counts for d_4_i_ in range(len(d_0_days_))]))))
            return iife1_(_pat_let0_0)
        return not (((p).days).is_Some) or (iife0_(((p).days).value))
    @staticmethod
    def FeedFits(f):
        return (((default__.WindowsFit(f)) and (default__.DaysFit((f).now, (f).complete))) and (default__.DaysFit((f).before, (f).complete))) and (not ((f).complete) or ((not(((f).now).cut)) and (not(((f).before).cut))))
    @staticmethod
    def RateOf(p):
        if ((((p).clicks).is_Some) and (((p).impressions).is_Some)) and ((((p).impressions).value) > (0)):
            return ScorePolicy.Option_Some((_dafny.BigRational(((p).clicks).value, 1)) / (_dafny.BigRational(((p).impressions).value, 1)))
        elif True:
            return ScorePolicy.Option_None()
    @staticmethod
    def DeltaOf(now, before):
        if ((now).is_None) or ((before).is_None):
            return Delta_Delta(ScorePolicy.Option_None(), ScorePolicy.Option_None())
        elif True:
            return Delta_Delta(ScorePolicy.Option_Some(((now).value) - ((before).value)), (ScorePolicy.Option_None() if ((before).value) == (0) else ScorePolicy.Option_Some((_dafny.BigRational(((now).value) - ((before).value), 1)) / (_dafny.BigRational((before).value, 1)))))
    @staticmethod
    def SameDelta(told, exact):
        return (((told).value) == ((exact).value)) and (ScorePolicy.default__.Agrees((told).relative, (exact).relative))
    @staticmethod
    def PointsOf(now, before):
        if ((now).is_Some) and ((before).is_Some):
            return ScorePolicy.Option_Some((_dafny.BigRational('1e2')) * (((now).value) - ((before).value)))
        elif True:
            return ScorePolicy.Option_None()
    @staticmethod
    def FiguresFit(f, told):
        return ((((((told).total) == (((f).now).total)) and (ScorePolicy.default__.Agrees((told).rate, default__.RateOf(((f).now).total)))) and (default__.SameDelta((told).clicks, default__.DeltaOf((((f).now).total).clicks, (((f).before).total).clicks)))) and (default__.SameDelta((told).impressions, default__.DeltaOf((((f).now).total).impressions, (((f).before).total).impressions)))) and (ScorePolicy.default__.Agrees((told).rateChange, default__.PointsOf(default__.RateOf(((f).now).total), default__.RateOf(((f).before).total))))
    @staticmethod
    def Inside(part, whole):
        return not (((part).is_Some) and ((whole).is_Some)) or (((part).value) <= ((whole).value))
    @staticmethod
    def PartOf(part, whole):
        return ((((((((part).now).window) == (((whole).now).window)) and ((((part).before).window) == (((whole).before).window))) and (default__.Inside((((part).now).total).clicks, (((whole).now).total).clicks))) and (default__.Inside((((part).now).total).impressions, (((whole).now).total).impressions))) and (default__.Inside((((part).before).total).clicks, (((whole).before).total).clicks))) and (default__.Inside((((part).before).total).impressions, (((whole).before).total).impressions))
    @staticmethod
    def SubsetFits(part, whole, withheld, told):
        if withheld:
            return (told) == (default__.Blank)
        elif True:
            return (not ((whole).is_Some) or (default__.PartOf(part, (whole).value))) and (default__.FiguresFit(part, told))
    @staticmethod
    def SplitOf(total, branded, other):
        d_0_open_ = Split_Split(total, branded, other, ScorePolicy.Option_None(), ScorePolicy.Option_None(), ScorePolicy.Option_None())
        if (((total).is_None) or ((branded).is_None)) or ((other).is_None):
            return d_0_open_
        elif True:
            d_1_found_ = ((branded).value) + ((other).value)
            if (d_1_found_) > ((total).value):
                return d_0_open_
            elif True:
                d_2_dt__update__tmp_h0_ = d_0_open_
                d_3_dt__update_hcoverage_h0_ = (ScorePolicy.Option_Some((_dafny.BigRational(d_1_found_, 1)) / (_dafny.BigRational((total).value, 1))) if ((total).value) > (0) else ScorePolicy.Option_None())
                d_4_dt__update_hshare_h0_ = (ScorePolicy.Option_Some((_dafny.BigRational((branded).value, 1)) / (_dafny.BigRational(d_1_found_, 1))) if (d_1_found_) > (0) else ScorePolicy.Option_None())
                d_5_dt__update_hunknown_h0_ = ScorePolicy.Option_Some(((total).value) - (d_1_found_))
                return Split_Split((d_2_dt__update__tmp_h0_).total, (d_2_dt__update__tmp_h0_).branded, (d_2_dt__update__tmp_h0_).other, d_5_dt__update_hunknown_h0_, d_4_dt__update_hshare_h0_, d_3_dt__update_hcoverage_h0_)
    @staticmethod
    def SplitFits(total, source, told):
        d_0_exact_ = default__.SplitOf(total, (told).branded, (told).other)
        def lambda0_():
            source0_ = source
            if True:
                if source0_.is_Measured:
                    d_1_branded_ = source0_.branded
                    d_2_other_ = source0_.other
                    return (((told).branded) == (d_1_branded_)) and (((told).other) == (d_2_other_))
            if True:
                d_3_visible_ = source0_.visible
                return ((((((told).branded).is_Some) and (((told).other).is_Some)) and ((((told).branded).value) >= (0))) and ((((told).other).value) >= (0))) and (((((told).branded).value) + (((told).other).value)) <= (d_3_visible_))
        return ((((((told).total) == (total)) and (((told).unknown) == ((d_0_exact_).unknown))) and (ScorePolicy.default__.Agrees((told).share, (d_0_exact_).share))) and (ScorePolicy.default__.Agrees((told).coverage, (d_0_exact_).coverage))) and (lambda0_())
    @staticmethod
    def StatusFits(s):
        return (not ((s).told) or (((s).complete) and (not (((s).limit).is_Some) or (((s).age) <= (((s).limit).value))))) and (not (((s).wanted) and (not((s).told))) or ((s).named))
    @_dafny.classproperty
    def Blank(instance):
        return Figures_Figures(Pair_Pair(ScorePolicy.Option_None(), ScorePolicy.Option_None()), ScorePolicy.Option_None(), Delta_Delta(ScorePolicy.Option_None(), ScorePolicy.Option_None()), Delta_Delta(ScorePolicy.Option_None(), ScorePolicy.Option_None()), ScorePolicy.Option_None())
class Window:
    @classmethod
    def default(cls, ):
        return lambda: Window_Window(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Window(self) -> bool:
        return isinstance(self, Window_Window)
class Window_Window(Window, NamedTuple('Window', [('start', Any), ('end', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Window.Window({_dafny.string_of(self.start)}, {_dafny.string_of(self.end)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Window_Window) and self.start == __o.start and self.end == __o.end
    def __hash__(self) -> int:
        return super().__hash__()
class Pair:
    @classmethod
    def default(cls, ):
        return lambda: Pair_Pair(ScorePolicy.Option.default()(), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Pair(self) -> bool:
        return isinstance(self, Pair_Pair)
class Pair_Pair(Pair, NamedTuple('Pair', [('clicks', Any), ('impressions', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Pair.Pair({_dafny.string_of(self.clicks)}, {_dafny.string_of(self.impressions)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Pair_Pair) and self.clicks == __o.clicks and self.impressions == __o.impressions
    def __hash__(self) -> int:
        return super().__hash__()
class Day:
    @classmethod
    def default(cls, ):
        return lambda: Day_Day(int(0), Pair.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Day(self) -> bool:
        return isinstance(self, Day_Day)
class Day_Day(Day, NamedTuple('Day', [('date', Any), ('counts', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Day.Day({_dafny.string_of(self.date)}, {_dafny.string_of(self.counts)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Day_Day) and self.date == __o.date and self.counts == __o.counts
    def __hash__(self) -> int:
        return super().__hash__()
class Period:
    @classmethod
    def default(cls, ):
        return lambda: Period_Period(Window.default()(), Pair.default()(), ScorePolicy.Option.default()(), ScorePolicy.Option.default()(), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Period(self) -> bool:
        return isinstance(self, Period_Period)
class Period_Period(Period, NamedTuple('Period', [('window', Any), ('total', Any), ('days', Any), ('pages', Any), ('cut', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Period.Period({_dafny.string_of(self.window)}, {_dafny.string_of(self.total)}, {_dafny.string_of(self.days)}, {_dafny.string_of(self.pages)}, {_dafny.string_of(self.cut)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Period_Period) and self.window == __o.window and self.total == __o.total and self.days == __o.days and self.pages == __o.pages and self.cut == __o.cut
    def __hash__(self) -> int:
        return super().__hash__()
class Feed:
    @classmethod
    def default(cls, ):
        return lambda: Feed_Feed(Period.default()(), Period.default()(), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Feed(self) -> bool:
        return isinstance(self, Feed_Feed)
class Feed_Feed(Feed, NamedTuple('Feed', [('now', Any), ('before', Any), ('complete', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Feed.Feed({_dafny.string_of(self.now)}, {_dafny.string_of(self.before)}, {_dafny.string_of(self.complete)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Feed_Feed) and self.now == __o.now and self.before == __o.before and self.complete == __o.complete
    def __hash__(self) -> int:
        return super().__hash__()
class Delta:
    @classmethod
    def default(cls, ):
        return lambda: Delta_Delta(ScorePolicy.Option.default()(), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Delta(self) -> bool:
        return isinstance(self, Delta_Delta)
class Delta_Delta(Delta, NamedTuple('Delta', [('value', Any), ('relative', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Delta.Delta({_dafny.string_of(self.value)}, {_dafny.string_of(self.relative)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Delta_Delta) and self.value == __o.value and self.relative == __o.relative
    def __hash__(self) -> int:
        return super().__hash__()
class Figures:
    @classmethod
    def default(cls, ):
        return lambda: Figures_Figures(Pair.default()(), ScorePolicy.Option.default()(), Delta.default()(), Delta.default()(), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Figures(self) -> bool:
        return isinstance(self, Figures_Figures)
class Figures_Figures(Figures, NamedTuple('Figures', [('total', Any), ('rate', Any), ('clicks', Any), ('impressions', Any), ('rateChange', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Figures.Figures({_dafny.string_of(self.total)}, {_dafny.string_of(self.rate)}, {_dafny.string_of(self.clicks)}, {_dafny.string_of(self.impressions)}, {_dafny.string_of(self.rateChange)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Figures_Figures) and self.total == __o.total and self.rate == __o.rate and self.clicks == __o.clicks and self.impressions == __o.impressions and self.rateChange == __o.rateChange
    def __hash__(self) -> int:
        return super().__hash__()
class Split:
    @classmethod
    def default(cls, ):
        return lambda: Split_Split(ScorePolicy.Option.default()(), ScorePolicy.Option.default()(), ScorePolicy.Option.default()(), ScorePolicy.Option.default()(), ScorePolicy.Option.default()(), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Split(self) -> bool:
        return isinstance(self, Split_Split)
class Split_Split(Split, NamedTuple('Split', [('total', Any), ('branded', Any), ('other', Any), ('unknown', Any), ('share', Any), ('coverage', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Split.Split({_dafny.string_of(self.total)}, {_dafny.string_of(self.branded)}, {_dafny.string_of(self.other)}, {_dafny.string_of(self.unknown)}, {_dafny.string_of(self.share)}, {_dafny.string_of(self.coverage)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Split_Split) and self.total == __o.total and self.branded == __o.branded and self.other == __o.other and self.unknown == __o.unknown and self.share == __o.share and self.coverage == __o.coverage
    def __hash__(self) -> int:
        return super().__hash__()
class Classes:
    @classmethod
    def default(cls, ):
        return lambda: Classes_Measured(ScorePolicy.Option.default()(), ScorePolicy.Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Measured(self) -> bool:
        return isinstance(self, Classes_Measured)
    @property
    def is_Named(self) -> bool:
        return isinstance(self, Classes_Named)
class Classes_Measured(Classes, NamedTuple('Measured', [('branded', Any), ('other', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Classes.Measured({_dafny.string_of(self.branded)}, {_dafny.string_of(self.other)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Classes_Measured) and self.branded == __o.branded and self.other == __o.other
    def __hash__(self) -> int:
        return super().__hash__()
class Classes_Named(Classes, NamedTuple('Named', [('visible', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Classes.Named({_dafny.string_of(self.visible)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Classes_Named) and self.visible == __o.visible
    def __hash__(self) -> int:
        return super().__hash__()
class Source:
    @classmethod
    def default(cls, ):
        return lambda: Source_Source(False, False, int(0), ScorePolicy.Option.default()(), False, False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Source(self) -> bool:
        return isinstance(self, Source_Source)
class Source_Source(Source, NamedTuple('Source', [('wanted', Any), ('complete', Any), ('age', Any), ('limit', Any), ('told', Any), ('named', Any)])):
    def __dafnystr__(self) -> str:
        return f'SourcePolicy.Source.Source({_dafny.string_of(self.wanted)}, {_dafny.string_of(self.complete)}, {_dafny.string_of(self.age)}, {_dafny.string_of(self.limit)}, {_dafny.string_of(self.told)}, {_dafny.string_of(self.named)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Source_Source) and self.wanted == __o.wanted and self.complete == __o.complete and self.age == __o.age and self.limit == __o.limit and self.told == __o.told and self.named == __o.named
    def __hash__(self) -> int:
        return super().__hash__()
