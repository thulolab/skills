import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
class Option:
    @classmethod
    def default(cls, ):
        return lambda: Option_None()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_None(self) -> bool:
        return isinstance(self, Option_None)
    @property
    def is_Some(self) -> bool:
        return isinstance(self, Option_Some)
class Option_None(Option, NamedTuple('None_', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Option.None'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_None)
    def __hash__(self) -> int:
        return super().__hash__()
class Option_Some(Option, NamedTuple('Some', [('value', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Option.Some({_dafny.string_of(self.value)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Option_Some) and self.value == __o.value
    def __hash__(self) -> int:
        return super().__hash__()
class Basis:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Basis_Certified(), Basis_Evidenced(), Basis_Tested(), Basis_Judged()]
    @classmethod
    def default(cls, ):
        return lambda: Basis_Certified()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Certified(self) -> bool:
        return isinstance(self, Basis_Certified)
    @property
    def is_Evidenced(self) -> bool:
        return isinstance(self, Basis_Evidenced)
    @property
    def is_Tested(self) -> bool:
        return isinstance(self, Basis_Tested)
    @property
    def is_Judged(self) -> bool:
        return isinstance(self, Basis_Judged)
class Basis_Certified(Basis, NamedTuple('Certified', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Basis.Certified'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Basis_Certified)
    def __hash__(self) -> int:
        return super().__hash__()
class Basis_Evidenced(Basis, NamedTuple('Evidenced', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Basis.Evidenced'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Basis_Evidenced)
    def __hash__(self) -> int:
        return super().__hash__()
class Basis_Tested(Basis, NamedTuple('Tested', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Basis.Tested'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Basis_Tested)
    def __hash__(self) -> int:
        return super().__hash__()
class Basis_Judged(Basis, NamedTuple('Judged', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Basis.Judged'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Basis_Judged)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Kind_Amount(), Kind_Part(), Kind_Whole(), Kind_Now(), Kind_Before(), Kind_Price(), Kind_Day(), Kind_Address(), Kind_Name()]
    @classmethod
    def default(cls, ):
        return lambda: Kind_Amount()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Amount(self) -> bool:
        return isinstance(self, Kind_Amount)
    @property
    def is_Part(self) -> bool:
        return isinstance(self, Kind_Part)
    @property
    def is_Whole(self) -> bool:
        return isinstance(self, Kind_Whole)
    @property
    def is_Now(self) -> bool:
        return isinstance(self, Kind_Now)
    @property
    def is_Before(self) -> bool:
        return isinstance(self, Kind_Before)
    @property
    def is_Price(self) -> bool:
        return isinstance(self, Kind_Price)
    @property
    def is_Day(self) -> bool:
        return isinstance(self, Kind_Day)
    @property
    def is_Address(self) -> bool:
        return isinstance(self, Kind_Address)
    @property
    def is_Name(self) -> bool:
        return isinstance(self, Kind_Name)
class Kind_Amount(Kind, NamedTuple('Amount', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Amount'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Amount)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Part(Kind, NamedTuple('Part', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Part'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Part)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Whole(Kind, NamedTuple('Whole', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Whole'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Whole)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Now(Kind, NamedTuple('Now', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Now'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Now)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Before(Kind, NamedTuple('Before', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Before'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Before)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Price(Kind, NamedTuple('Price', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Price'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Price)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Day(Kind, NamedTuple('Day', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Day'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Day)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Address(Kind, NamedTuple('Address', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Address'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Address)
    def __hash__(self) -> int:
        return super().__hash__()
class Kind_Name(Kind, NamedTuple('Name', [])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Kind.Name'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Kind_Name)
    def __hash__(self) -> int:
        return super().__hash__()
class Bit:
    @classmethod
    def default(cls, ):
        return lambda: Bit_Word(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Word(self) -> bool:
        return isinstance(self, Bit_Word)
    @property
    def is_Cell(self) -> bool:
        return isinstance(self, Bit_Cell)
class Bit_Word(Bit, NamedTuple('Word', [('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Bit.Word({self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Bit_Word) and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Bit_Cell(Bit, NamedTuple('Cell', [('kind', Any), ('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Bit.Cell({_dafny.string_of(self.kind)}, {self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Bit_Cell) and self.kind == __o.kind and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Date:
    @classmethod
    def default(cls, ):
        return lambda: Date_Date(int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Date(self) -> bool:
        return isinstance(self, Date_Date)
class Date_Date(Date, NamedTuple('Date', [('at', Any), ('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Date.Date({_dafny.string_of(self.at)}, {self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Date_Date) and self.at == __o.at and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Offer:
    @classmethod
    def default(cls, ):
        return lambda: Offer_Offer(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Basis.default()(), _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), Option.default()(), False, Option.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Offer(self) -> bool:
        return isinstance(self, Offer_Offer)
class Offer_Offer(Offer, NamedTuple('Offer', [('say', Any), ('about', Any), ('basis', Any), ('bits', Any), ('subject', Any), ('backs', Any), ('due', Any), ('live', Any), ('read', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Offer.Offer({self.say.VerbatimString(True)}, {self.about.VerbatimString(True)}, {_dafny.string_of(self.basis)}, {_dafny.string_of(self.bits)}, {self.subject.VerbatimString(True)}, {_dafny.string_of(self.backs)}, {_dafny.string_of(self.due)}, {_dafny.string_of(self.live)}, {_dafny.string_of(self.read)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Offer_Offer) and self.say == __o.say and self.about == __o.about and self.basis == __o.basis and self.bits == __o.bits and self.subject == __o.subject and self.backs == __o.backs and self.due == __o.due and self.live == __o.live and self.read == __o.read
    def __hash__(self) -> int:
        return super().__hash__()
class Gap:
    @classmethod
    def default(cls, ):
        return lambda: Gap_Gap(_dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Gap(self) -> bool:
        return isinstance(self, Gap_Gap)
class Gap_Gap(Gap, NamedTuple('Gap', [('bits', Any), ('next_', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportTypes.Gap.Gap({_dafny.string_of(self.bits)}, {self.next_.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Gap_Gap) and self.bits == __o.bits and self.next_ == __o.next_
    def __hash__(self) -> int:
        return super().__hash__()
