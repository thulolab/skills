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
    def Passed(a):
        return ((a).review) == (Review_Read((a).text))
    @staticmethod
    def Reviewed(gate, a):
        return (((gate).is_Open) or (default__.Passed(a))) or ((((a).published).is_On) and ((((a).published).day) < ((gate).day)))
    @staticmethod
    def Out(gate, a, now):
        return ((default__.Reviewed(gate, a)) and (((a).published).is_On)) and ((((a).published).day) <= (now))
    @staticmethod
    def Waits(gate, a, now):
        return (((not((a).draft)) and (default__.Reviewed(gate, a))) and (((a).published).is_On)) and ((((a).published).day) > (now))
    @staticmethod
    def Broken(a):
        return (not((a).draft)) and (((a).published).is_Unreal)
    @staticmethod
    def LiveDay(gate, a, kept, today):
        if (((a).line).is_Recorded) and ((((a).line).day) <= (today)):
            return Place_Day(((a).line).day)
        elif ((kept) and (not((a).draft))) and (default__.Out(gate, a, today)):
            return Place_Day(today)
        elif ((a).published).is_On:
            return Place_Day(((a).published).day)
        elif True:
            return Place_Nowhere()
    @staticmethod
    def NextLine(gate, a, built, today):
        if (((a).line).is_Recorded) and ((((a).line).day) <= (today)):
            return (a).line
        elif ((((a).draft) or (not(default__.Reviewed(gate, a)))) or (not(((a).published).is_On))) or ((((a).line).is_Missing) and (not(built))):
            return Line_Missing()
        elif (((a).published).day) > (today):
            return Line_Recorded(((a).published).day)
        elif True:
            return Line_Recorded(today)
    @staticmethod
    def Week(day):
        return _dafny.euclidian_division((day) - (1), 7)
    @staticmethod
    def Places(gate, s, kept, today):
        return _dafny.SeqWithoutIsStrInference([Placed_Placed(((s)[d_0_i_]).group, default__.LiveDay(gate, (s)[d_0_i_], kept, today)) for d_0_i_ in range(len(s))])
class Published:
    @classmethod
    def default(cls, ):
        return lambda: Published_Undated()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Undated(self) -> bool:
        return isinstance(self, Published_Undated)
    @property
    def is_Queued(self) -> bool:
        return isinstance(self, Published_Queued)
    @property
    def is_Unreal(self) -> bool:
        return isinstance(self, Published_Unreal)
    @property
    def is_On(self) -> bool:
        return isinstance(self, Published_On)
class Published_Undated(Published, NamedTuple('Undated', [])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Published.Undated'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Published_Undated)
    def __hash__(self) -> int:
        return super().__hash__()
class Published_Queued(Published, NamedTuple('Queued', [])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Published.Queued'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Published_Queued)
    def __hash__(self) -> int:
        return super().__hash__()
class Published_Unreal(Published, NamedTuple('Unreal', [])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Published.Unreal'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Published_Unreal)
    def __hash__(self) -> int:
        return super().__hash__()
class Published_On(Published, NamedTuple('On', [('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Published.On({_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Published_On) and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Gate:
    @classmethod
    def default(cls, ):
        return lambda: Gate_Open()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Open(self) -> bool:
        return isinstance(self, Gate_Open)
    @property
    def is_From(self) -> bool:
        return isinstance(self, Gate_From)
class Gate_Open(Gate, NamedTuple('Open', [])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Gate.Open'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Gate_Open)
    def __hash__(self) -> int:
        return super().__hash__()
class Gate_From(Gate, NamedTuple('From', [('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Gate.From({_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Gate_From) and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Line:
    @classmethod
    def default(cls, ):
        return lambda: Line_Missing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Missing(self) -> bool:
        return isinstance(self, Line_Missing)
    @property
    def is_Recorded(self) -> bool:
        return isinstance(self, Line_Recorded)
class Line_Missing(Line, NamedTuple('Missing', [])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Line.Missing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Line_Missing)
    def __hash__(self) -> int:
        return super().__hash__()
class Line_Recorded(Line, NamedTuple('Recorded', [('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Line.Recorded({_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Line_Recorded) and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Review:
    @classmethod
    def default(cls, ):
        return lambda: Review_Unread()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Unread(self) -> bool:
        return isinstance(self, Review_Unread)
    @property
    def is_Read(self) -> bool:
        return isinstance(self, Review_Read)
class Review_Unread(Review, NamedTuple('Unread', [])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Review.Unread'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Review_Unread)
    def __hash__(self) -> int:
        return super().__hash__()
class Review_Read(Review, NamedTuple('Read', [('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Review.Read({self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Review_Read) and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Article:
    @classmethod
    def default(cls, ):
        return lambda: Article_Article(Published.default()(), False, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Review.default()(), Line.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Article(self) -> bool:
        return isinstance(self, Article_Article)
class Article_Article(Article, NamedTuple('Article', [('published', Any), ('draft', Any), ('text', Any), ('review', Any), ('line', Any), ('group', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Article.Article({_dafny.string_of(self.published)}, {_dafny.string_of(self.draft)}, {self.text.VerbatimString(True)}, {_dafny.string_of(self.review)}, {_dafny.string_of(self.line)}, {self.group.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Article_Article) and self.published == __o.published and self.draft == __o.draft and self.text == __o.text and self.review == __o.review and self.line == __o.line and self.group == __o.group
    def __hash__(self) -> int:
        return super().__hash__()
class Place:
    @classmethod
    def default(cls, ):
        return lambda: Place_Nowhere()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Nowhere(self) -> bool:
        return isinstance(self, Place_Nowhere)
    @property
    def is_Day(self) -> bool:
        return isinstance(self, Place_Day)
class Place_Nowhere(Place, NamedTuple('Nowhere', [])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Place.Nowhere'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Place_Nowhere)
    def __hash__(self) -> int:
        return super().__hash__()
class Place_Day(Place, NamedTuple('Day', [('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Place.Day({_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Place_Day) and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Placed:
    @classmethod
    def default(cls, ):
        return lambda: Placed_Placed(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Place.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Placed(self) -> bool:
        return isinstance(self, Placed_Placed)
class Placed_Placed(Placed, NamedTuple('Placed', [('group', Any), ('place', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Placed.Placed({self.group.VerbatimString(True)}, {_dafny.string_of(self.place)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Placed_Placed) and self.group == __o.group and self.place == __o.place
    def __hash__(self) -> int:
        return super().__hash__()
class Waiting:
    @classmethod
    def default(cls, ):
        return lambda: Waiting_Nothing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Nothing(self) -> bool:
        return isinstance(self, Waiting_Nothing)
    @property
    def is_Last(self) -> bool:
        return isinstance(self, Waiting_Last)
    @property
    def is_Unreadable(self) -> bool:
        return isinstance(self, Waiting_Unreadable)
class Waiting_Nothing(Waiting, NamedTuple('Nothing', [])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Waiting.Nothing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Waiting_Nothing)
    def __hash__(self) -> int:
        return super().__hash__()
class Waiting_Last(Waiting, NamedTuple('Last', [('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Waiting.Last({_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Waiting_Last) and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Waiting_Unreadable(Waiting, NamedTuple('Unreadable', [('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Waiting.Unreadable({_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Waiting_Unreadable) and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
