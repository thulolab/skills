import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import IndexLossReadings as IndexLossReadings
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Max(a, b):
        if (a) >= (b):
            return a
        elif True:
            return b
    @staticmethod
    def Falls(was, left, percent):
        return ((was) > (0)) and (((100) * ((was) - (left))) >= ((percent) * (was)))
    @staticmethod
    def Judge(was, left, floor, warning, severe):
        if (((was).high) < (0)) or (((left).high) < (0)):
            return Signal_Unknown(Reason_Disagree())
        elif ((was).high) < (floor):
            return Signal_Unknown(Reason_TooSmall())
        elif default__.Falls((was).low, (left).high, warning):
            return Signal_Falling(default__.Falls((was).low, (left).high, severe), was, left)
        elif default__.Falls((was).high, (left).low, warning):
            return Signal_Unknown(Reason_Hidden())
        elif True:
            return Signal_Steady(was, left)
    @staticmethod
    def Exactly(n):
        return Range_Range(n, n)
    @staticmethod
    def Pages(s):
        if ((s).sample).is_Some:
            return (((s).sample).value).pages
        elif True:
            return _dafny.Map({})
    @staticmethod
    def StateAt(s, url):
        if (url) in (default__.Pages(s)):
            return ((default__.Pages(s))[url]).state
        elif True:
            return IndexLossReadings.State_NotRead()
    @staticmethod
    def Out(state):
        return ((state) != (IndexLossReadings.State_Indexed())) and ((state) != (IndexLossReadings.State_NotRead()))
    @staticmethod
    def IsNew(f, url):
        return (((((url) in (default__.Pages((f).now))) and ((url) not in ((f).removed))) and ((default__.StateAt((f).before, url)) == (IndexLossReadings.State_NotRead()))) and ((((default__.Pages((f).now))[url]).published).is_Some)) and (((((default__.Pages((f).now))[url]).published).value) > (((f).before).day))
    @staticmethod
    def NewPages(f):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: _dafny.Seq
            for compr_0_ in (default__.Pages((f).now)).keys.Elements:
                d_0_url_: _dafny.Seq = compr_0_
                if ((d_0_url_) in (default__.Pages((f).now))) and (default__.IsNew(f, d_0_url_)):
                    coll0_ = coll0_.union(_dafny.Set([d_0_url_]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def ReadAs(s, urls, inIndex):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: _dafny.Seq
            for compr_0_ in (urls).Elements:
                d_0_url_: _dafny.Seq = compr_0_
                if ((d_0_url_) in (urls)) and (((default__.StateAt(s, d_0_url_)) == (IndexLossReadings.State_Indexed()) if inIndex else default__.Out(default__.StateAt(s, d_0_url_)))):
                    coll0_ = coll0_.union(_dafny.Set([d_0_url_]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def AddedCount(f, was, left):
        return default__.Max(len(default__.NewPages(f)), (((left).eligible) - ((was).eligible)) + (len(((f).removed).keys)))
    @staticmethod
    def GoneCount(f, was, left):
        return (((was).eligible) - ((left).eligible)) + (default__.AddedCount(f, was, left))
    @staticmethod
    def Without(count, others, seenIn, seenOut):
        return Range_Range(default__.Max(0, (count) - ((others) - (seenOut))), (count) - (seenIn))
    @staticmethod
    def Before(f, was, left):
        return default__.Without((was).indexed, default__.GoneCount(f, was, left), len(default__.ReadAs((f).before, ((f).removed).keys, True)), len(default__.ReadAs((f).before, ((f).removed).keys, False)))
    @staticmethod
    def After(f, was, left):
        d_0_others_ = (((f).removed).keys) | (default__.NewPages(f))
        return default__.Without((left).indexed, (default__.GoneCount(f, was, left)) + (default__.AddedCount(f, was, left)), len(default__.ReadAs((f).now, d_0_others_, True)), len(default__.ReadAs((f).now, d_0_others_, False)))
    @staticmethod
    def Coverage(f):
        if ((((f).before).index).is_None) or ((((f).now).index).is_None):
            return Signal_Unknown(Reason_NoReading())
        elif True:
            d_0_was_ = (((f).before).index).value
            d_1_left_ = (((f).now).index).value
            if (not((d_0_was_).complete)) or (not((d_1_left_).complete)):
                return Signal_Unknown(Reason_Partial())
            elif ((d_0_was_).measure) != ((d_1_left_).measure):
                return Signal_Unknown(Reason_Unlike())
            elif True:
                return default__.Judge(default__.Before(f, d_0_was_, d_1_left_), default__.After(f, d_0_was_, d_1_left_), 1, 10, 25)
    @staticmethod
    def Population(f):
        return ((default__.Pages((f).before)).keys) | ((default__.Pages((f).now)).keys)
    @staticmethod
    def Unreads(f):
        d_0_all_ = default__.Population(f)
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: _dafny.Seq
            for compr_0_ in (d_0_all_).Elements:
                d_1_url_: _dafny.Seq = compr_0_
                if (((d_1_url_) in (d_0_all_)) and ((d_1_url_) not in ((f).removed))) and (((default__.StateAt((f).now, d_1_url_)) == (IndexLossReadings.State_NotRead())) or (((d_1_url_) in (default__.Pages((f).before))) and ((default__.StateAt((f).before, d_1_url_)) == (IndexLossReadings.State_NotRead())))):
                    coll0_ = coll0_.union(_dafny.Set([d_1_url_]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Cohort(f):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: _dafny.Seq
            for compr_0_ in (default__.Pages((f).before)).keys.Elements:
                d_0_url_: _dafny.Seq = compr_0_
                if (((d_0_url_) in (default__.Pages((f).before))) and ((d_0_url_) not in ((f).removed))) and ((default__.StateAt((f).before, d_0_url_)) == (IndexLossReadings.State_Indexed())):
                    coll0_ = coll0_.union(_dafny.Set([d_0_url_]))
            return _dafny.Set(coll0_)
        return iife0_()
    @staticmethod
    def Sampled(f):
        if ((((f).before).sample).is_None) or ((((f).now).sample).is_None):
            return Signal_Unknown(Reason_NoReading())
        elif (((((f).before).sample).value).measure) != (((((f).now).sample).value).measure):
            return Signal_Unknown(Reason_Unlike())
        elif (default__.Unreads(f)) != (_dafny.Set({})):
            return Signal_Unknown(Reason_Partial())
        elif True:
            return default__.Judge(default__.Exactly(len(default__.Cohort(f))), default__.Exactly(len(default__.ReadAs((f).now, default__.Cohort(f), True))), 20, 10, 25)
    @staticmethod
    def LikePeriods(a, b):
        return (((((a).scope) == ((b).scope)) and ((((a).end) - ((a).start)) == (((b).end) - ((b).start)))) and ((_dafny.euclidian_modulus((((b).end) - ((b).start)) + (1), 7)) == (0))) and (((a).end) < ((b).start))
    @staticmethod
    def Compared(f, was, left, floor):
        d_0_a_ = (((f).before).traffic).value
        d_1_b_ = (((f).now).traffic).value
        if (not((d_0_a_).complete)) or (not((d_1_b_).complete)):
            return Signal_Unknown(Reason_Partial())
        elif not(default__.LikePeriods(d_0_a_, d_1_b_)):
            return Signal_Unknown(Reason_Unlike())
        elif ((((f).now).day) - ((d_1_b_).end)) > (10):
            return Signal_Unknown(Reason_OldPeriod())
        elif True:
            return default__.Judge(default__.Exactly(was), default__.Exactly(left), floor, 25, 50)
    @staticmethod
    def Clicks(f):
        if ((((f).before).traffic).is_None) or ((((f).now).traffic).is_None):
            return Signal_Unknown(Reason_NoReading())
        elif True:
            return default__.Compared(f, ((((f).before).traffic).value).clicks, ((((f).now).traffic).value).clicks, 100)
    @staticmethod
    def Impressions(f):
        if ((((f).before).traffic).is_None) or ((((f).now).traffic).is_None):
            return Signal_Unknown(Reason_NoReading())
        elif True:
            return default__.Compared(f, ((((f).before).traffic).value).impressions, ((((f).now).traffic).value).impressions, 1000)
    @staticmethod
    def AnyFalls(f):
        return ((((default__.Coverage(f)).is_Falling) or ((default__.Sampled(f)).is_Falling)) or ((default__.Clicks(f)).is_Falling)) or ((default__.Impressions(f)).is_Falling)
    @staticmethod
    def Calm(f):
        return ((default__.Coverage(f)).is_Steady) and (not(default__.AnyFalls(f)))
class Reason:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Reason_NoReading(), Reason_Partial(), Reason_Unlike(), Reason_OldPeriod(), Reason_TooSmall(), Reason_Hidden(), Reason_Disagree()]
    @classmethod
    def default(cls, ):
        return lambda: Reason_NoReading()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_NoReading(self) -> bool:
        return isinstance(self, Reason_NoReading)
    @property
    def is_Partial(self) -> bool:
        return isinstance(self, Reason_Partial)
    @property
    def is_Unlike(self) -> bool:
        return isinstance(self, Reason_Unlike)
    @property
    def is_OldPeriod(self) -> bool:
        return isinstance(self, Reason_OldPeriod)
    @property
    def is_TooSmall(self) -> bool:
        return isinstance(self, Reason_TooSmall)
    @property
    def is_Hidden(self) -> bool:
        return isinstance(self, Reason_Hidden)
    @property
    def is_Disagree(self) -> bool:
        return isinstance(self, Reason_Disagree)
class Reason_NoReading(Reason, NamedTuple('NoReading', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Reason.NoReading'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reason_NoReading)
    def __hash__(self) -> int:
        return super().__hash__()
class Reason_Partial(Reason, NamedTuple('Partial', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Reason.Partial'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reason_Partial)
    def __hash__(self) -> int:
        return super().__hash__()
class Reason_Unlike(Reason, NamedTuple('Unlike', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Reason.Unlike'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reason_Unlike)
    def __hash__(self) -> int:
        return super().__hash__()
class Reason_OldPeriod(Reason, NamedTuple('OldPeriod', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Reason.OldPeriod'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reason_OldPeriod)
    def __hash__(self) -> int:
        return super().__hash__()
class Reason_TooSmall(Reason, NamedTuple('TooSmall', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Reason.TooSmall'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reason_TooSmall)
    def __hash__(self) -> int:
        return super().__hash__()
class Reason_Hidden(Reason, NamedTuple('Hidden', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Reason.Hidden'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reason_Hidden)
    def __hash__(self) -> int:
        return super().__hash__()
class Reason_Disagree(Reason, NamedTuple('Disagree', [])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Reason.Disagree'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reason_Disagree)
    def __hash__(self) -> int:
        return super().__hash__()
class Range:
    @classmethod
    def default(cls, ):
        return lambda: Range_Range(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Range(self) -> bool:
        return isinstance(self, Range_Range)
class Range_Range(Range, NamedTuple('Range', [('low', Any), ('high', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Range.Range({_dafny.string_of(self.low)}, {_dafny.string_of(self.high)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Range_Range) and self.low == __o.low and self.high == __o.high
    def __hash__(self) -> int:
        return super().__hash__()
class Signal:
    @classmethod
    def default(cls, ):
        return lambda: Signal_Falling(False, Range.default()(), Range.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Falling(self) -> bool:
        return isinstance(self, Signal_Falling)
    @property
    def is_Steady(self) -> bool:
        return isinstance(self, Signal_Steady)
    @property
    def is_Unknown(self) -> bool:
        return isinstance(self, Signal_Unknown)
class Signal_Falling(Signal, NamedTuple('Falling', [('severe', Any), ('was', Any), ('left', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Signal.Falling({_dafny.string_of(self.severe)}, {_dafny.string_of(self.was)}, {_dafny.string_of(self.left)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Signal_Falling) and self.severe == __o.severe and self.was == __o.was and self.left == __o.left
    def __hash__(self) -> int:
        return super().__hash__()
class Signal_Steady(Signal, NamedTuple('Steady', [('was', Any), ('left', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Signal.Steady({_dafny.string_of(self.was)}, {_dafny.string_of(self.left)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Signal_Steady) and self.was == __o.was and self.left == __o.left
    def __hash__(self) -> int:
        return super().__hash__()
class Signal_Unknown(Signal, NamedTuple('Unknown', [('why', Any)])):
    def __dafnystr__(self) -> str:
        return f'IndexLossSignals.Signal.Unknown({_dafny.string_of(self.why)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Signal_Unknown) and self.why == __o.why
    def __hash__(self) -> int:
        return super().__hash__()
