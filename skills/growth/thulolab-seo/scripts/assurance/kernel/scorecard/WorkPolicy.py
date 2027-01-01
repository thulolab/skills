import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ScorePolicy as ScorePolicy
import TaskPolicy as TaskPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def FateOf(m):
        if (m).open_:
            return Fate_Open()
        elif (m).held:
            return Fate_Excepted()
        elif ((m).kind) == (Kind_Fact()):
            if (m).answers:
                return Fate_Superseded()
            elif True:
                return Fate_Carried()
        elif not((m).gate):
            return Fate_Carried()
        elif True:
            source0_ = (m).kind
            if True:
                if source0_.is_Link:
                    if (m).built:
                        return Fate_Closed()
                    elif True:
                        return Fate_Superseded()
            if True:
                if source0_.is_Address:
                    if ((m).built) or ((m).retired):
                        return Fate_Closed()
                    elif True:
                        return Fate_Superseded()
            if True:
                if source0_.is_Outside:
                    if (m).passed:
                        return Fate_Closed()
                    elif True:
                        return Fate_Carried()
            if True:
                if source0_.is_Resting:
                    return Fate_Closed()
            if True:
                if not((m).known):
                    return Fate_Superseded()
                elif not((m).sound):
                    return Fate_Carried()
                elif ((m).page) and (not((m).built)):
                    return Fate_Superseded()
                elif (not((m).path)) or ((m).whole):
                    if (m).ran:
                        return Fate_Closed()
                    elif True:
                        return Fate_Carried()
                elif (m).evaluated:
                    return Fate_Closed()
                elif True:
                    return Fate_Superseded()
    @staticmethod
    def ItemHolds(i):
        return ((((((i).was).is_Some) and (((i).told) == (_dafny.SeqWithoutIsStrInference([default__.FateOf(((i).was).value)])))) and (not ((default__.FateOf(((i).was).value)) in (_dafny.Set({Fate_Carried(), Fate_Excepted()}))) or (((i).kept) == (ScorePolicy.Option_Some((i).since))))) and (not ((default__.FateOf(((i).was).value)) == (Fate_Open())) or (((i).kept) == ((ScorePolicy.Option_Some((i).since) if (i).stays else ScorePolicy.Option_None()))))) and (not ((default__.FateOf(((i).was).value)) in (_dafny.Set({Fate_Closed(), Fate_Superseded()}))) or (((i).kept) == (ScorePolicy.Option_None())))
    @staticmethod
    def TestedAgain(m):
        def lambda0_():
            source0_ = (m).kind
            if True:
                if source0_.is_Fact:
                    return False
            if True:
                if source0_.is_Link:
                    return (m).built
            if True:
                if source0_.is_Address:
                    return ((m).built) or ((m).retired)
            if True:
                if source0_.is_Outside:
                    return (m).passed
            if True:
                if source0_.is_Resting:
                    return True
            if True:
                return (((m).known) and ((m).sound)) and (((m).evaluated) or ((m).ran))
        return ((m).gate) and (lambda0_())
class Kind:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Kind_Fact(), Kind_Link(), Kind_Address(), Kind_Outside(), Kind_Resting(), Kind_Rule()]
    @classmethod
    def default(cls, ):
        return lambda: Kind_Fact()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Fact(self) -> bool:
        return isinstance(self, Kind_Fact)
    @property
    def is_Link(self) -> bool:
        return isinstance(self, Kind_Link)
    @property
    def is_Address(self) -> bool:
        return isinstance(self, Kind_Address)
    @property
    def is_Outside(self) -> bool:
        return isinstance(self, Kind_Outside)
    @property
    def is_Resting(self) -> bool:
        return isinstance(self, Kind_Resting)
    @property
    def is_Rule(self) -> bool:
        return isinstance(self, Kind_Rule)
class Kind_Fact(Kind, NamedTuple('Fact', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Kind.Fact'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Fact)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Link(Kind, NamedTuple('Link', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Kind.Link'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Link)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Address(Kind, NamedTuple('Address', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Kind.Address'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Address)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Outside(Kind, NamedTuple('Outside', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Kind.Outside'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Outside)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Resting(Kind, NamedTuple('Resting', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Kind.Resting'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Resting)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Rule(Kind, NamedTuple('Rule', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Kind.Rule'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Rule)
    def __hash__(self) -> int:
        return super().__hash__()
class Fate:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Fate_Open(), Fate_Closed(), Fate_Superseded(), Fate_Carried(), Fate_Excepted()]
    @classmethod
    def default(cls, ):
        return lambda: Fate_Open()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Open(self) -> bool:
        return isinstance(self, Fate_Open)
    @property
    def is_Closed(self) -> bool:
        return isinstance(self, Fate_Closed)
    @property
    def is_Superseded(self) -> bool:
        return isinstance(self, Fate_Superseded)
    @property
    def is_Carried(self) -> bool:
        return isinstance(self, Fate_Carried)
    @property
    def is_Excepted(self) -> bool:
        return isinstance(self, Fate_Excepted)
class Fate_Open(Fate, NamedTuple('Open', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Fate.Open'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fate_Open)
    def __hash__(self) -> int:
        return super().__hash__()
class Fate_Closed(Fate, NamedTuple('Closed', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Fate.Closed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fate_Closed)
    def __hash__(self) -> int:
        return super().__hash__()
class Fate_Superseded(Fate, NamedTuple('Superseded', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Fate.Superseded'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fate_Superseded)
    def __hash__(self) -> int:
        return super().__hash__()
class Fate_Carried(Fate, NamedTuple('Carried', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Fate.Carried'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fate_Carried)
    def __hash__(self) -> int:
        return super().__hash__()
class Fate_Excepted(Fate, NamedTuple('Excepted', [])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Fate.Excepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fate_Excepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Member:
    @classmethod
    def default(cls, ):
        return lambda: Member_Member(Kind.default()(), False, False, False, False, False, False, False, False, False, False, False, False, False, False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Member(self) -> bool:
        return isinstance(self, Member_Member)
class Member_Member(Member, NamedTuple('Member', [('kind', Any), ('open_', Any), ('held', Any), ('answers', Any), ('gate', Any), ('built', Any), ('retired', Any), ('passed', Any), ('known', Any), ('sound', Any), ('page', Any), ('path', Any), ('whole', Any), ('ran', Any), ('evaluated', Any)])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Member.Member({_dafny.string_of(self.kind)}, {_dafny.string_of(self.open_)}, {_dafny.string_of(self.held)}, {_dafny.string_of(self.answers)}, {_dafny.string_of(self.gate)}, {_dafny.string_of(self.built)}, {_dafny.string_of(self.retired)}, {_dafny.string_of(self.passed)}, {_dafny.string_of(self.known)}, {_dafny.string_of(self.sound)}, {_dafny.string_of(self.page)}, {_dafny.string_of(self.path)}, {_dafny.string_of(self.whole)}, {_dafny.string_of(self.ran)}, {_dafny.string_of(self.evaluated)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Member_Member) and self.kind == __o.kind and self.open_ == __o.open_ and self.held == __o.held and self.answers == __o.answers and self.gate == __o.gate and self.built == __o.built and self.retired == __o.retired and self.passed == __o.passed and self.known == __o.known and self.sound == __o.sound and self.page == __o.page and self.path == __o.path and self.whole == __o.whole and self.ran == __o.ran and self.evaluated == __o.evaluated
    def __hash__(self) -> int:
        return super().__hash__()
class Item:
    @classmethod
    def default(cls, ):
        return lambda: Item_Item(ScorePolicy.Option.default()(), int(0), _dafny.Seq({}), ScorePolicy.Option.default()(), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Item(self) -> bool:
        return isinstance(self, Item_Item)
class Item_Item(Item, NamedTuple('Item', [('was', Any), ('since', Any), ('told', Any), ('kept', Any), ('stays', Any)])):
    def __dafnystr__(self) -> str:
        return f'WorkPolicy.Item.Item({_dafny.string_of(self.was)}, {_dafny.string_of(self.since)}, {_dafny.string_of(self.told)}, {_dafny.string_of(self.kept)}, {_dafny.string_of(self.stays)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Item_Item) and self.was == __o.was and self.since == __o.since and self.told == __o.told and self.kept == __o.kept and self.stays == __o.stays
    def __hash__(self) -> int:
        return super().__hash__()
