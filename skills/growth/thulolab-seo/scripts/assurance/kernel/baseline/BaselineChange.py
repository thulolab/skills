import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import BaselinePolicy as BaselinePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Made(c, before):
        source0_ = (c).act
        if True:
            if source0_.is_Adopting:
                return BaselinePolicy.default__.Adopt(before, (c).versions, (c).run)
        if True:
            return BaselinePolicy.default__.Prune(before, (c).versions, (c).run)
    @staticmethod
    def FromRun(c, before, after):
        d_0_made_ = default__.Made(c, before)
        def lambda0_(forall_var_0_):
            d_1_p_: BaselinePolicy.Place = forall_var_0_
            return not ((d_1_p_) in ((after).places)) or (((d_1_p_) in (((d_0_made_).debt).places)) and ((((after).places)[d_1_p_]) == ((((d_0_made_).debt).places)[d_1_p_])))
        def lambda1_(forall_var_1_):
            d_2_p_: BaselinePolicy.Place = forall_var_1_
            return not ((d_2_p_) in (((d_0_made_).debt).places)) or (((d_2_p_) in ((after).places)) or ((((c).act).is_Pruning) and (((d_2_p_).rule) not in ((c).versions))))
        return (((((d_0_made_).is_Written) and (((after).adopted) == (((d_0_made_).debt).adopted))) and (((after).open_) == (((d_0_made_).debt).open_))) and (_dafny.quantifier(((after).places).keys.Elements, True, lambda0_))) and (_dafny.quantifier((((d_0_made_).debt).places).keys.Elements, True, lambda1_))
class Act:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Act_Adopting(), Act_Pruning()]
    @classmethod
    def default(cls, ):
        return lambda: Act_Adopting()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Adopting(self) -> bool:
        return isinstance(self, Act_Adopting)
    @property
    def is_Pruning(self) -> bool:
        return isinstance(self, Act_Pruning)
class Act_Adopting(Act, NamedTuple('Adopting', [])):
    def __dafnystr__(self) -> str:
        return f'BaselineChange.Act.Adopting'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Act_Adopting)
    def __hash__(self) -> int:
        return super().__hash__()
class Act_Pruning(Act, NamedTuple('Pruning', [])):
    def __dafnystr__(self) -> str:
        return f'BaselineChange.Act.Pruning'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Act_Pruning)
    def __hash__(self) -> int:
        return super().__hash__()
class Change:
    @classmethod
    def default(cls, ):
        return lambda: Change_Change(Act.default()(), int(0), _dafny.Map({}), BaselinePolicy.Run.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Change(self) -> bool:
        return isinstance(self, Change_Change)
class Change_Change(Change, NamedTuple('Change', [('act', Any), ('on', Any), ('versions', Any), ('run', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselineChange.Change.Change({_dafny.string_of(self.act)}, {_dafny.string_of(self.on)}, {_dafny.string_of(self.versions)}, {_dafny.string_of(self.run)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Change_Change) and self.act == __o.act and self.on == __o.on and self.versions == __o.versions and self.run == __o.run
    def __hash__(self) -> int:
        return super().__hash__()
