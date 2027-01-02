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
    def LookedUp(q, held):
        return default__.Newest((LifecycleTypes.Option_Some((((q).live).value).at) if ((q).live).is_Some else LifecycleTypes.Option_None()), (LifecycleTypes.Option_Some((((q).reading).value).day) if (held) and (((q).reading).is_Some) else LifecycleTypes.Option_None()))
    @staticmethod
    def Oldest(prompts, rows):
        if (rows) == (_dafny.SeqWithoutIsStrInference([])):
            return LifecycleTypes.Option_None()
        elif True:
            d_0_rest_ = default__.Oldest(prompts, _dafny.SeqWithoutIsStrInference((rows)[1::]))
            if ((((rows)[0]).prompt) not in (prompts)) or (((d_0_rest_).is_Some) and (((d_0_rest_).value) < (((rows)[0]).at))):
                return d_0_rest_
            elif True:
                return LifecycleTypes.Option_Some(((rows)[0]).at)
    @staticmethod
    def MomentOf(q, rung, held):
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
                return default__.LookedUp(q, held)
        if True:
            if source0_.is_Submitted:
                return default__.LookedUp(q, held)
        if True:
            if source0_.is_Indexed:
                if ((q).reading).is_Some:
                    return LifecycleTypes.Option_Some((((q).reading).value).day)
                elif True:
                    return LifecycleTypes.Option_None()
        if True:
            if ((q).asked).is_Some:
                return default__.Oldest((q).prompts, (((q).asked).value).rows)
            elif True:
                return LifecycleTypes.Option_None()
