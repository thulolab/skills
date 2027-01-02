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
    def Week(day):
        return _dafny.euclidian_division((day) - (1), 7)
    @staticmethod
    def Names(a):
        return ((a).others) | (_dafny.Set({(a).path}))
    @staticmethod
    def First(m):
        if ((m).is_Shift) and (((m).days) < (0)):
            return ((m).from_) + ((m).days)
        elif True:
            return (m).from_
    @staticmethod
    def Chosen(m, a):
        source0_ = m
        if True:
            if source0_.is_Fill:
                return ((a).slot).is_Queued
        if True:
            d_0_from_ = source0_.from_
            return (((a).slot).is_Dated) and ((((a).slot).day) >= (d_0_from_))
    @staticmethod
    def Scoped(m, a):
        return (default__.Chosen(m, a)) or ((((a).slot).is_Dated) and ((default__.Week(((a).slot).day)) >= (default__.Week(default__.First(m)))))
    @staticmethod
    def Landing(picked, entries):
        return _dafny.SeqWithoutIsStrInference([Placed_Placed(default__.Names((picked)[d_0_i_]), ((entries)[d_0_i_]).day) for d_0_i_ in range(len(picked))])
    @staticmethod
    def DayFits(m, a, day):
        source0_ = m
        if True:
            if source0_.is_Fill:
                d_0_from_ = source0_.from_
                return ((d_0_from_) <= (day)) and ((day) < ((d_0_from_) + (default__.Horizon)))
        if True:
            d_1_days_ = source0_.days
            return (day) == ((((a).slot).day) + (d_1_days_))
    @_dafny.classproperty
    def Horizon(instance):
        return 3650
class Slot:
    @classmethod
    def default(cls, ):
        return lambda: Slot_Queued()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Queued(self) -> bool:
        return isinstance(self, Slot_Queued)
    @property
    def is_Dated(self) -> bool:
        return isinstance(self, Slot_Dated)
    @property
    def is_Undated(self) -> bool:
        return isinstance(self, Slot_Undated)
class Slot_Queued(Slot, NamedTuple('Queued', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Slot.Queued'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Slot_Queued)
    def __hash__(self) -> int:
        return super().__hash__()
class Slot_Dated(Slot, NamedTuple('Dated', [('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Slot.Dated({_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Slot_Dated) and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Slot_Undated(Slot, NamedTuple('Undated', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Slot.Undated'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Slot_Undated)
    def __hash__(self) -> int:
        return super().__hash__()
class Article:
    @classmethod
    def default(cls, ):
        return lambda: Article_Article(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Set({}), Slot.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Article(self) -> bool:
        return isinstance(self, Article_Article)
class Article_Article(Article, NamedTuple('Article', [('file', Any), ('path', Any), ('others', Any), ('slot', Any)])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Article.Article({self.file.VerbatimString(True)}, {self.path.VerbatimString(True)}, {_dafny.string_of(self.others)}, {_dafny.string_of(self.slot)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Article_Article) and self.file == __o.file and self.path == __o.path and self.others == __o.others and self.slot == __o.slot
    def __hash__(self) -> int:
        return super().__hash__()
class Move:
    @classmethod
    def default(cls, ):
        return lambda: Move_Fill(int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Fill(self) -> bool:
        return isinstance(self, Move_Fill)
    @property
    def is_Shift(self) -> bool:
        return isinstance(self, Move_Shift)
class Move_Fill(Move, NamedTuple('Fill', [('from_', Any)])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Move.Fill({_dafny.string_of(self.from_)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Move_Fill) and self.from_ == __o.from_
    def __hash__(self) -> int:
        return super().__hash__()
class Move_Shift(Move, NamedTuple('Shift', [('from_', Any), ('days', Any)])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Move.Shift({_dafny.string_of(self.from_)}, {_dafny.string_of(self.days)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Move_Shift) and self.from_ == __o.from_ and self.days == __o.days
    def __hash__(self) -> int:
        return super().__hash__()
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(_dafny.Seq({}), _dafny.Set({}), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('articles', Any), ('routes', Any), ('perDay', Any), ('perWeek', Any), ('today', Any)])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Request.Request({_dafny.string_of(self.articles)}, {_dafny.string_of(self.routes)}, {_dafny.string_of(self.perDay)}, {_dafny.string_of(self.perWeek)}, {_dafny.string_of(self.today)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.articles == __o.articles and self.routes == __o.routes and self.perDay == __o.perDay and self.perWeek == __o.perWeek and self.today == __o.today
    def __hash__(self) -> int:
        return super().__hash__()
class Entry:
    @classmethod
    def default(cls, ):
        return lambda: Entry_Entry(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Entry(self) -> bool:
        return isinstance(self, Entry_Entry)
class Entry_Entry(Entry, NamedTuple('Entry', [('file', Any), ('path', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Entry.Entry({self.file.VerbatimString(True)}, {self.path.VerbatimString(True)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Entry_Entry) and self.file == __o.file and self.path == __o.path and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Placed:
    @classmethod
    def default(cls, ):
        return lambda: Placed_Placed(_dafny.Set({}), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Placed(self) -> bool:
        return isinstance(self, Placed_Placed)
class Placed_Placed(Placed, NamedTuple('Placed', [('names', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Placed.Placed({_dafny.string_of(self.names)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Placed_Placed) and self.names == __o.names and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_LimitsPositive(), Rule_PagesDistinct(), Rule_MoveValid(), Rule_AlternatesAgree(), Rule_AlternatesKnown(), Rule_EachOnce(), Rule_DaysRight(), Rule_Together(), Rule_OrderKept(), Rule_DayLimit(), Rule_WeekLimit()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_LimitsPositive()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_LimitsPositive(self) -> bool:
        return isinstance(self, Rule_LimitsPositive)
    @property
    def is_PagesDistinct(self) -> bool:
        return isinstance(self, Rule_PagesDistinct)
    @property
    def is_MoveValid(self) -> bool:
        return isinstance(self, Rule_MoveValid)
    @property
    def is_AlternatesAgree(self) -> bool:
        return isinstance(self, Rule_AlternatesAgree)
    @property
    def is_AlternatesKnown(self) -> bool:
        return isinstance(self, Rule_AlternatesKnown)
    @property
    def is_EachOnce(self) -> bool:
        return isinstance(self, Rule_EachOnce)
    @property
    def is_DaysRight(self) -> bool:
        return isinstance(self, Rule_DaysRight)
    @property
    def is_Together(self) -> bool:
        return isinstance(self, Rule_Together)
    @property
    def is_OrderKept(self) -> bool:
        return isinstance(self, Rule_OrderKept)
    @property
    def is_DayLimit(self) -> bool:
        return isinstance(self, Rule_DayLimit)
    @property
    def is_WeekLimit(self) -> bool:
        return isinstance(self, Rule_WeekLimit)
class Rule_LimitsPositive(Rule, NamedTuple('LimitsPositive', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.LimitsPositive'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LimitsPositive)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PagesDistinct(Rule, NamedTuple('PagesDistinct', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.PagesDistinct'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PagesDistinct)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_MoveValid(Rule, NamedTuple('MoveValid', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.MoveValid'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_MoveValid)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_AlternatesAgree(Rule, NamedTuple('AlternatesAgree', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.AlternatesAgree'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_AlternatesAgree)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_AlternatesKnown(Rule, NamedTuple('AlternatesKnown', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.AlternatesKnown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_AlternatesKnown)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_EachOnce(Rule, NamedTuple('EachOnce', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.EachOnce'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_EachOnce)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DaysRight(Rule, NamedTuple('DaysRight', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.DaysRight'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DaysRight)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Together(Rule, NamedTuple('Together', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.Together'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Together)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_OrderKept(Rule, NamedTuple('OrderKept', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.OrderKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OrderKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DayLimit(Rule, NamedTuple('DayLimit', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.DayLimit'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DayLimit)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_WeekLimit(Rule, NamedTuple('WeekLimit', [])):
    def __dafnystr__(self) -> str:
        return f'SchedulePolicy.Rule.WeekLimit'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_WeekLimit)
    def __hash__(self) -> int:
        return super().__hash__()
