import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import LifecycleTypes as LifecycleTypes
import LifecycleRecord as LifecycleRecord
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Newest(one, other):
        if ((one).is_None) or (((other).is_Some) and (((other).value) > ((one).value))):
            return other
        elif True:
            return one
    @staticmethod
    def LookedUp(q):
        return default__.Newest((LifecycleTypes.Option_Some((((q).live).value).at) if ((q).live).is_Some else LifecycleTypes.Option_None()), (LifecycleTypes.Option_Some((((q).reading).value).day) if (((q).reading).is_Some) and (((((q).reading).value).url) == ((q).url)) else LifecycleTypes.Option_None()))
    @staticmethod
    def MomentOf(q, rung):
        source0_ = rung
        if True:
            if source0_.is_Staged:
                if ((q).staged).is_Some:
                    return LifecycleTypes.Option_Some((((q).staged).value).at)
                elif True:
                    return LifecycleTypes.Option_None()
        if True:
            if source0_.is_Settled:
                if ((q).settled).is_Some:
                    return LifecycleTypes.Option_Some((((q).settled).value).at)
                elif True:
                    return LifecycleTypes.Option_None()
        if True:
            if source0_.is_Seen:
                if ((q).look).is_Some:
                    return LifecycleTypes.Option_Some((((q).look).value).judged)
                elif True:
                    return LifecycleTypes.Option_None()
        if True:
            if source0_.is_Deployed:
                return default__.LookedUp(q)
        if True:
            if source0_.is_Submitted:
                return default__.Newest(default__.LookedUp(q), (LifecycleTypes.Option_Some((((q).sent).value).at) if ((q).sent).is_Some else LifecycleTypes.Option_None()))
        if True:
            if source0_.is_Indexed:
                if ((q).reading).is_Some:
                    return LifecycleTypes.Option_Some((((q).reading).value).day)
                elif True:
                    return LifecycleTypes.Option_None()
        if True:
            if ((q).asked).is_Some:
                return LifecycleTypes.Option_Some((((q).asked).value).last)
            elif True:
                return LifecycleTypes.Option_None()
