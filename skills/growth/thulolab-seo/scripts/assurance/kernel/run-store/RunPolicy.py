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
    def PlaceAfter(list_, top):
        if ((top) + (1)) > (default__.NextPlace(list_)):
            return (top) + (1)
        elif True:
            return default__.NextPlace(list_)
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
