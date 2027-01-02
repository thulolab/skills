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
    def Stands(p, text):
        return (((((p).words) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and ((0) <= ((p).at))) and ((((p).at) + (len((p).words))) <= (len(text)))) and ((_dafny.SeqWithoutIsStrInference((text)[(p).at:((p).at) + (len((p).words)):])) == ((p).words))
    @staticmethod
    def Dressing(c):
        return (c) in (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, " \t*_`#>-\"'")))
    @staticmethod
    def Opens(text, at):
        return (((at) == (0)) or (((text)[(at) - (1)]) in (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "\n|"))))) or ((default__.Dressing((text)[(at) - (1)])) and ((default__.Opens(text, (at) - (1))) or ((((at) >= (2)) and (((text)[(at) - (1)]) == (_dafny.CodePoint(' ')))) and (((text)[(at) - (2)]) in (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ".!?")))))))
    @staticmethod
    def Closes(text, to):
        return (((to) == (len(text))) or (((text)[to]) in (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "\n|"))))) or ((default__.Dressing((text)[to])) and (default__.Closes(text, (to) + (1))))
    @staticmethod
    def Alone(p, text):
        pat_let_tv0_ = text
        pat_let_tv1_ = p
        pat_let_tv2_ = p
        pat_let_tv3_ = text
        def iife0_(_pat_let0_0):
            def iife1_(d_0_to_):
                return (default__.Closes(pat_let_tv0_, d_0_to_)) or (((((pat_let_tv1_).words)[(len((pat_let_tv2_).words)) - (1)]) in (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ".!?")))) and (default__.Dressing((pat_let_tv3_)[d_0_to_])))
            return iife1_(_pat_let0_0)
        return ((default__.Stands(p, text)) and (default__.Opens(text, (p).at))) and (iife0_(((p).at) + (len((p).words))))
    @staticmethod
    def Told(p, text):
        return (default__.Stands(p, text)) and (((len((p).words)) >= (default__.Shortest)) or (default__.Alone(p, text)))
    @staticmethod
    def Plants(text, planted):
        return not ((planted) != (_dafny.SeqWithoutIsStrInference([]))) or ((((default__.Stands(((planted)[0]).right, text)) and ((((planted)[0]).wrong) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and ((((planted)[0]).wrong) != ((((planted)[0]).right).words))) and (default__.Plants(default__.Altered(text, (planted)[0]), _dafny.SeqWithoutIsStrInference((planted)[1::]))))
    @staticmethod
    def Altered(text, one):
        return ((_dafny.SeqWithoutIsStrInference((text)[:((one).right).at:])) + ((one).wrong)) + (_dafny.SeqWithoutIsStrInference((text)[(((one).right).at) + (len(((one).right).words))::]))
    @staticmethod
    def Copy(text, planted):
        while True:
            with _dafny.label():
                if (planted) == (_dafny.SeqWithoutIsStrInference([])):
                    return text
                elif True:
                    in0_ = default__.Altered(text, (planted)[0])
                    in1_ = _dafny.SeqWithoutIsStrInference((planted)[1::])
                    text = in0_
                    planted = in1_
                    raise _dafny.TailCall()
                break
    @_dafny.classproperty
    def Shortest(instance):
        return 12
class Passage:
    @classmethod
    def default(cls, ):
        return lambda: Passage_Passage(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Passage(self) -> bool:
        return isinstance(self, Passage_Passage)
class Passage_Passage(Passage, NamedTuple('Passage', [('words', Any), ('at', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticlePlaces.Passage.Passage({self.words.VerbatimString(True)}, {_dafny.string_of(self.at)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Passage_Passage) and self.words == __o.words and self.at == __o.at
    def __hash__(self) -> int:
        return super().__hash__()
class Kind:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Kind_Context(), Kind_Overstatement(), Kind_Unnamed()]
    @classmethod
    def default(cls, ):
        return lambda: Kind_Context()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Context(self) -> bool:
        return isinstance(self, Kind_Context)
    @property
    def is_Overstatement(self) -> bool:
        return isinstance(self, Kind_Overstatement)
    @property
    def is_Unnamed(self) -> bool:
        return isinstance(self, Kind_Unnamed)
class Kind_Context(Kind, NamedTuple('Context', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePlaces.Kind.Context'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Context)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Overstatement(Kind, NamedTuple('Overstatement', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePlaces.Kind.Overstatement'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Overstatement)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Unnamed(Kind, NamedTuple('Unnamed', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePlaces.Kind.Unnamed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Unnamed)
    def __hash__(self) -> int:
        return super().__hash__()
class Planted:
    @classmethod
    def default(cls, ):
        return lambda: Planted_Planted(Kind.default()(), Passage.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Planted(self) -> bool:
        return isinstance(self, Planted_Planted)
class Planted_Planted(Planted, NamedTuple('Planted', [('kind', Any), ('right', Any), ('wrong', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticlePlaces.Planted.Planted({_dafny.string_of(self.kind)}, {_dafny.string_of(self.right)}, {self.wrong.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Planted_Planted) and self.kind == __o.kind and self.right == __o.right and self.wrong == __o.wrong
    def __hash__(self) -> int:
        return super().__hash__()
class Hit:
    @classmethod
    def default(cls, ):
        return lambda: Hit_Hit(int(0), Passage.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Hit(self) -> bool:
        return isinstance(self, Hit_Hit)
class Hit_Hit(Hit, NamedTuple('Hit', [('finding', Any), ('place', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticlePlaces.Hit.Hit({_dafny.string_of(self.finding)}, {_dafny.string_of(self.place)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Hit_Hit) and self.finding == __o.finding and self.place == __o.place
    def __hash__(self) -> int:
        return super().__hash__()
class Hunt:
    @classmethod
    def default(cls, ):
        return lambda: Hunt_Hunt(int(0), int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Hunt(self) -> bool:
        return isinstance(self, Hunt_Hunt)
class Hunt_Hunt(Hunt, NamedTuple('Hunt', [('who', Any), ('text', Any), ('copy', Any), ('planted', Any), ('found', Any), ('hits', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticlePlaces.Hunt.Hunt({_dafny.string_of(self.who)}, {_dafny.string_of(self.text)}, {self.copy.VerbatimString(True)}, {_dafny.string_of(self.planted)}, {_dafny.string_of(self.found)}, {_dafny.string_of(self.hits)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Hunt_Hunt) and self.who == __o.who and self.text == __o.text and self.copy == __o.copy and self.planted == __o.planted and self.found == __o.found and self.hits == __o.hits
    def __hash__(self) -> int:
        return super().__hash__()
