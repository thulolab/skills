import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ReleasePolicy as ReleasePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Decide(gate, s, now):
        out: _dafny.Seq = _dafny.Seq({})
        w: ReleasePolicy.Waiting = ReleasePolicy.Waiting.default()()
        out = _dafny.SeqWithoutIsStrInference([ReleasePolicy.default__.Out(gate, (s)[d_0_i_], now) for d_0_i_ in range(len(s))])
        w = ReleasePolicy.Waiting_Nothing()
        d_1_i_: int
        d_1_i_ = 0
        while (d_1_i_) < (len(s)):
            if ReleasePolicy.default__.Broken((s)[d_1_i_]):
                rhs0_ = out
                rhs1_ = ReleasePolicy.Waiting_Unreadable(d_1_i_)
                out = rhs0_
                w = rhs1_
                return out, w
            if (ReleasePolicy.default__.Waits(gate, (s)[d_1_i_], now)) and (((w).is_Nothing) or (((w).day) < ((((s)[d_1_i_]).published).day))):
                w = ReleasePolicy.Waiting_Last((((s)[d_1_i_]).published).day)
            d_1_i_ = (d_1_i_) + (1)
        return out, w
