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
    def Before(a, b):
        if (((a).place) == (0)) and (((b).place) == (0)):
            return (((a).second) < ((b).second)) or ((((a).second) == ((b).second)) and (((a).id_) < ((b).id_)))
        elif True:
            return ((a).place) < ((b).place)
    @staticmethod
    def NextPlace(list_):
        if (len(list_)) == (0):
            return 1
        elif True:
            d_0_rest_ = default__.NextPlace(_dafny.SeqWithoutIsStrInference((list_)[:(len(list_)) - (1):]))
            d_1_last_ = ((list_)[(len(list_)) - (1)]).place
            if ((d_1_last_) + (1)) > (d_0_rest_):
                return (d_1_last_) + (1)
            elif True:
                return d_0_rest_
    @staticmethod
    def TopOf(floor, list_):
        if ((floor) + (1)) > (default__.NextPlace(list_)):
            return floor
        elif True:
            return (default__.NextPlace(list_)) - (1)
    @staticmethod
    def PlaceAfter(list_, top):
        return (default__.TopOf(top, list_)) + (1)
    @staticmethod
    def StillExpected(missing, expected, before, removed):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: Run
            for compr_0_ in ((expected) | (before)).Elements:
                d_0_run_: Run = compr_0_
                if ((d_0_run_) in ((expected) | (before))) and (((d_0_run_).id_) not in (removed)):
                    coll0_ = coll0_.union(_dafny.Set([d_0_run_]))
            return _dafny.Set(coll0_)
        return (missing) | (iife0_()
        )
    @staticmethod
    def Kept(was, news, listed):
        def iife0_():
            coll0_ = _dafny.Map()
            compr_0_: int
            for compr_0_ in (listed).Elements:
                d_0_id_: int = compr_0_
                if ((d_0_id_) in (listed)) and (((d_0_id_) in (was)) or ((d_0_id_) in (news))):
                    coll0_[d_0_id_] = ((was)[d_0_id_] if (d_0_id_) in (was) else (news)[d_0_id_])
            return _dafny.Map(coll0_)
        return iife0_()
    @staticmethod
    def Untouched(recorded, found, id_):
        return (((id_) in (recorded)) and ((id_) in (found))) and (((recorded)[id_]) == ((found)[id_]))
    @staticmethod
    def StartFrom(found, stored, placed, tied):
        source0_ = found
        if True:
            if source0_.is_Sealed:
                return Start_Go()
        if True:
            if source0_.is_Absent:
                if (stored) == (0):
                    return Start_Go()
                elif True:
                    return Start_Rebuild()
        if True:
            if source0_.is_Older:
                if placed:
                    return Start_Rebuild()
                elif ((stored) == (0)) or (tied):
                    return Start_Settle()
                elif True:
                    return Start_Migrate()
        if True:
            if source0_.is_Unreadable:
                return Start_Rebuild()
        if True:
            return Start_Rebuild()
    @staticmethod
    def Unsure(run, first):
        return ((((run).place) == (0)) and (((first).place) == (0))) and (((run).second) == ((first).second))
    @staticmethod
    def Remove(past, first, needed):
        hresult_: _dafny.Seq = _dafny.Seq({})
        d_0_k_: int
        d_0_k_ = 0
        d_1_gone_: _dafny.Seq
        d_1_gone_ = _dafny.SeqWithoutIsStrInference([])
        while (d_0_k_) < (len(past)):
            if not(((((past)[d_0_k_]).id_) in (needed)) or (default__.Unsure((past)[d_0_k_], first))):
                d_1_gone_ = (d_1_gone_) + (_dafny.SeqWithoutIsStrInference([(past)[d_0_k_]]))
            d_0_k_ = (d_0_k_) + (1)
        hresult_ = d_1_gone_
        return hresult_
        return hresult_
    @staticmethod
    def Doomed(list_, keep, needed):
        if ((keep) < (1)) or ((len(list_)) <= (keep)):
            return _dafny.SeqWithoutIsStrInference([])
        elif True:
            return default__.Remove(_dafny.SeqWithoutIsStrInference((list_)[:(len(list_)) - (keep):]), (list_)[(len(list_)) - (keep)], needed)
class Run:
    @classmethod
    def default(cls, ):
        return lambda: Run_Run(int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Run(self) -> bool:
        return isinstance(self, Run_Run)
class Run_Run(Run, NamedTuple('Run', [('id_', Any), ('place', Any), ('second', Any)])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Run.Run({_dafny.string_of(self.id_)}, {_dafny.string_of(self.place)}, {_dafny.string_of(self.second)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Run_Run) and self.id_ == __o.id_ and self.place == __o.place and self.second == __o.second
    def __hash__(self) -> int:
        return super().__hash__()
class Found:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Found_Absent(), Found_Unreadable(), Found_Edited(), Found_Older(), Found_Sealed()]
    @classmethod
    def default(cls, ):
        return lambda: Found_Absent()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Absent(self) -> bool:
        return isinstance(self, Found_Absent)
    @property
    def is_Unreadable(self) -> bool:
        return isinstance(self, Found_Unreadable)
    @property
    def is_Edited(self) -> bool:
        return isinstance(self, Found_Edited)
    @property
    def is_Older(self) -> bool:
        return isinstance(self, Found_Older)
    @property
    def is_Sealed(self) -> bool:
        return isinstance(self, Found_Sealed)
class Found_Absent(Found, NamedTuple('Absent', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Found.Absent'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Found_Absent)
    def __hash__(self) -> int:
        return super().__hash__()
class Found_Unreadable(Found, NamedTuple('Unreadable', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Found.Unreadable'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Found_Unreadable)
    def __hash__(self) -> int:
        return super().__hash__()
class Found_Edited(Found, NamedTuple('Edited', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Found.Edited'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Found_Edited)
    def __hash__(self) -> int:
        return super().__hash__()
class Found_Older(Found, NamedTuple('Older', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Found.Older'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Found_Older)
    def __hash__(self) -> int:
        return super().__hash__()
class Found_Sealed(Found, NamedTuple('Sealed', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Found.Sealed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Found_Sealed)
    def __hash__(self) -> int:
        return super().__hash__()
class Start:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Start_Go(), Start_Rebuild(), Start_Migrate(), Start_Settle()]
    @classmethod
    def default(cls, ):
        return lambda: Start_Go()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Go(self) -> bool:
        return isinstance(self, Start_Go)
    @property
    def is_Rebuild(self) -> bool:
        return isinstance(self, Start_Rebuild)
    @property
    def is_Migrate(self) -> bool:
        return isinstance(self, Start_Migrate)
    @property
    def is_Settle(self) -> bool:
        return isinstance(self, Start_Settle)
class Start_Go(Start, NamedTuple('Go', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Start.Go'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Start_Go)
    def __hash__(self) -> int:
        return super().__hash__()
class Start_Rebuild(Start, NamedTuple('Rebuild', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Start.Rebuild'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Start_Rebuild)
    def __hash__(self) -> int:
        return super().__hash__()
class Start_Migrate(Start, NamedTuple('Migrate', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Start.Migrate'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Start_Migrate)
    def __hash__(self) -> int:
        return super().__hash__()
class Start_Settle(Start, NamedTuple('Settle', [])):
    def __dafnystr__(self) -> str:
        return f'RunPolicy.Start.Settle'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Start_Settle)
    def __hash__(self) -> int:
        return super().__hash__()
