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
    def Reviewed(gate, a):
        return (((gate).is_Open) or ((a).passed)) or ((((a).published).is_On) and ((((a).published).day) < ((gate).day)))
    @staticmethod
    def Out(gate, a, now):
        return ((default__.Reviewed(gate, a)) and (((a).published).is_On)) and ((((a).published).day) <= (now))
    @staticmethod
    def Waits(gate, a, now):
        return (((not((a).draft)) and (default__.Reviewed(gate, a))) and (((a).published).is_On)) and ((((a).published).day) > (now))
    @staticmethod
    def Broken(a):
        return (not((a).draft)) and (((a).published).is_Unreal)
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
class Article:
    @classmethod
    def default(cls, ):
        return lambda: Article_Article(Published.default()(), False, False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Article(self) -> bool:
        return isinstance(self, Article_Article)
class Article_Article(Article, NamedTuple('Article', [('published', Any), ('draft', Any), ('passed', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReleasePolicy.Article.Article({_dafny.string_of(self.published)}, {_dafny.string_of(self.draft)}, {_dafny.string_of(self.passed)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Article_Article) and self.published == __o.published and self.draft == __o.draft and self.passed == __o.passed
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
