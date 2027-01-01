import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
class Value:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Value_Yes(), Value_No(), Value_Unseen()]
    @classmethod
    def default(cls, ):
        return lambda: Value_Yes()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Yes(self) -> bool:
        return isinstance(self, Value_Yes)
    @property
    def is_No(self) -> bool:
        return isinstance(self, Value_No)
    @property
    def is_Unseen(self) -> bool:
        return isinstance(self, Value_Unseen)
class Value_Yes(Value, NamedTuple('Yes', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Value.Yes'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Value_Yes)
    def __hash__(self) -> int:
        return super().__hash__()
class Value_No(Value, NamedTuple('No', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Value.No'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Value_No)
    def __hash__(self) -> int:
        return super().__hash__()
class Value_Unseen(Value, NamedTuple('Unseen', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Value.Unseen'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Value_Unseen)
    def __hash__(self) -> int:
        return super().__hash__()
class Measure:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Measure_Retrieved(), Measure_Cited(), Measure_Named(), Measure_Recommended()]
    @classmethod
    def default(cls, ):
        return lambda: Measure_Retrieved()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Retrieved(self) -> bool:
        return isinstance(self, Measure_Retrieved)
    @property
    def is_Cited(self) -> bool:
        return isinstance(self, Measure_Cited)
    @property
    def is_Named(self) -> bool:
        return isinstance(self, Measure_Named)
    @property
    def is_Recommended(self) -> bool:
        return isinstance(self, Measure_Recommended)
class Measure_Retrieved(Measure, NamedTuple('Retrieved', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Measure.Retrieved'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Measure_Retrieved)
    def __hash__(self) -> int:
        return super().__hash__()
class Measure_Cited(Measure, NamedTuple('Cited', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Measure.Cited'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Measure_Cited)
    def __hash__(self) -> int:
        return super().__hash__()
class Measure_Named(Measure, NamedTuple('Named', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Measure.Named'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Measure_Named)
    def __hash__(self) -> int:
        return super().__hash__()
class Measure_Recommended(Measure, NamedTuple('Recommended', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Measure.Recommended'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Measure_Recommended)
    def __hash__(self) -> int:
        return super().__hash__()
class Prompt:
    @classmethod
    def default(cls, ):
        return lambda: Prompt_Prompt(int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Prompt(self) -> bool:
        return isinstance(self, Prompt_Prompt)
class Prompt_Prompt(Prompt, NamedTuple('Prompt', [('id_', Any), ('words', Any), ('branded', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Prompt.Prompt({_dafny.string_of(self.id_)}, {self.words.VerbatimString(True)}, {_dafny.string_of(self.branded)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Prompt_Prompt) and self.id_ == __o.id_ and self.words == __o.words and self.branded == __o.branded
    def __hash__(self) -> int:
        return super().__hash__()
class Slot:
    @classmethod
    def default(cls, ):
        return lambda: Slot_Slot(int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Slot(self) -> bool:
        return isinstance(self, Slot_Slot)
class Slot_Slot(Slot, NamedTuple('Slot', [('engine', Any), ('prompt', Any), ('sample', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Slot.Slot({_dafny.string_of(self.engine)}, {_dafny.string_of(self.prompt)}, {_dafny.string_of(self.sample)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Slot_Slot) and self.engine == __o.engine and self.prompt == __o.prompt and self.sample == __o.sample
    def __hash__(self) -> int:
        return super().__hash__()
class Capture:
    @classmethod
    def default(cls, ):
        return lambda: Capture_Capture(int(0), Slot.default()(), int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), False, False, int(0), False, False, False, False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Capture(self) -> bool:
        return isinstance(self, Capture_Capture)
class Capture_Capture(Capture, NamedTuple('Capture', [('id_', Any), ('slot', Any), ('day', Any), ('text', Any), ('at', Any), ('stamp', Any), ('stampAt', Any), ('clean', Any), ('paid', Any), ('model', Any), ('ownFound', Any), ('traceWhole', Any), ('linksRead', Any), ('ownLinked', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Capture.Capture({_dafny.string_of(self.id_)}, {_dafny.string_of(self.slot)}, {_dafny.string_of(self.day)}, {self.text.VerbatimString(True)}, {_dafny.string_of(self.at)}, {self.stamp.VerbatimString(True)}, {_dafny.string_of(self.stampAt)}, {_dafny.string_of(self.clean)}, {_dafny.string_of(self.paid)}, {_dafny.string_of(self.model)}, {_dafny.string_of(self.ownFound)}, {_dafny.string_of(self.traceWhole)}, {_dafny.string_of(self.linksRead)}, {_dafny.string_of(self.ownLinked)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Capture_Capture) and self.id_ == __o.id_ and self.slot == __o.slot and self.day == __o.day and self.text == __o.text and self.at == __o.at and self.stamp == __o.stamp and self.stampAt == __o.stampAt and self.clean == __o.clean and self.paid == __o.paid and self.model == __o.model and self.ownFound == __o.ownFound and self.traceWhole == __o.traceWhole and self.linksRead == __o.linksRead and self.ownLinked == __o.ownLinked
    def __hash__(self) -> int:
        return super().__hash__()
class Gap:
    @classmethod
    def default(cls, ):
        return lambda: Gap_Gap(Slot.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Gap(self) -> bool:
        return isinstance(self, Gap_Gap)
class Gap_Gap(Gap, NamedTuple('Gap', [('slot', Any), ('reason', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Gap.Gap({_dafny.string_of(self.slot)}, {self.reason.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Gap_Gap) and self.slot == __o.slot and self.reason == __o.reason
    def __hash__(self) -> int:
        return super().__hash__()
class Cohort:
    @classmethod
    def default(cls, ):
        return lambda: Cohort_Cohort(int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Cohort(self) -> bool:
        return isinstance(self, Cohort_Cohort)
class Cohort_Cohort(Cohort, NamedTuple('Cohort', [('engine', Any), ('setting', Any), ('models', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Cohort.Cohort({_dafny.string_of(self.engine)}, {self.setting.VerbatimString(True)}, {_dafny.string_of(self.models)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Cohort_Cohort) and self.engine == __o.engine and self.setting == __o.setting and self.models == __o.models
    def __hash__(self) -> int:
        return super().__hash__()
class Terms:
    @classmethod
    def default(cls, ):
        return lambda: Terms_Terms(_dafny.Seq({}), int(0), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Terms(self) -> bool:
        return isinstance(self, Terms_Terms)
class Terms_Terms(Terms, NamedTuple('Terms', [('buyers', Any), ('repeats', Any), ('low', Any), ('high', Any), ('branded', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Terms.Terms({_dafny.string_of(self.buyers)}, {_dafny.string_of(self.repeats)}, {_dafny.string_of(self.low)}, {_dafny.string_of(self.high)}, {_dafny.string_of(self.branded)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Terms_Terms) and self.buyers == __o.buyers and self.repeats == __o.repeats and self.low == __o.low and self.high == __o.high and self.branded == __o.branded
    def __hash__(self) -> int:
        return super().__hash__()
class Label:
    @classmethod
    def default(cls, ):
        return lambda: Label_Label(int(0), Value.default()(), Value.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Label(self) -> bool:
        return isinstance(self, Label_Label)
class Label_Label(Label, NamedTuple('Label', [('capture', Any), ('named', Any), ('recommended', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Label.Label({_dafny.string_of(self.capture)}, {_dafny.string_of(self.named)}, {_dafny.string_of(self.recommended)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Label_Label) and self.capture == __o.capture and self.named == __o.named and self.recommended == __o.recommended
    def __hash__(self) -> int:
        return super().__hash__()
class Second:
    @classmethod
    def default(cls, ):
        return lambda: Second_Second(int(0), int(0), Value.default()(), Value.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Second(self) -> bool:
        return isinstance(self, Second_Second)
class Second_Second(Second, NamedTuple('Second', [('capture', Any), ('reader', Any), ('named', Any), ('recommended', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Second.Second({_dafny.string_of(self.capture)}, {_dafny.string_of(self.reader)}, {_dafny.string_of(self.named)}, {_dafny.string_of(self.recommended)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Second_Second) and self.capture == __o.capture and self.reader == __o.reader and self.named == __o.named and self.recommended == __o.recommended
    def __hash__(self) -> int:
        return super().__hash__()
class Settled:
    @classmethod
    def default(cls, ):
        return lambda: Settled_Settled(int(0), Measure.default()(), Value.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Settled(self) -> bool:
        return isinstance(self, Settled_Settled)
class Settled_Settled(Settled, NamedTuple('Settled', [('capture', Any), ('measure', Any), ('value', Any), ('reason', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Settled.Settled({_dafny.string_of(self.capture)}, {_dafny.string_of(self.measure)}, {_dafny.string_of(self.value)}, {self.reason.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Settled_Settled) and self.capture == __o.capture and self.measure == __o.measure and self.value == __o.value and self.reason == __o.reason
    def __hash__(self) -> int:
        return super().__hash__()
class Review:
    @classmethod
    def default(cls, ):
        return lambda: Review_Review(int(0), int(0), False, _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Review(self) -> bool:
        return isinstance(self, Review_Review)
class Review_Review(Review, NamedTuple('Review', [('reader', Any), ('day', Any), ('clean', Any), ('labels', Any), ('seconds', Any), ('settled', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerTypes.Review.Review({_dafny.string_of(self.reader)}, {_dafny.string_of(self.day)}, {_dafny.string_of(self.clean)}, {_dafny.string_of(self.labels)}, {_dafny.string_of(self.seconds)}, {_dafny.string_of(self.settled)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Review_Review) and self.reader == __o.reader and self.day == __o.day and self.clean == __o.clean and self.labels == __o.labels and self.seconds == __o.seconds and self.settled == __o.settled
    def __hash__(self) -> int:
        return super().__hash__()
