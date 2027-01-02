import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import AnswerTypes as AnswerTypes
import AnswerReport as AnswerReport
class Support:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Support_Backed(), Support_Opposed(), Support_TooLittle(), Support_Unchecked()]
    @classmethod
    def default(cls, ):
        return lambda: Support_Backed()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Backed(self) -> bool:
        return isinstance(self, Support_Backed)
    @property
    def is_Opposed(self) -> bool:
        return isinstance(self, Support_Opposed)
    @property
    def is_TooLittle(self) -> bool:
        return isinstance(self, Support_TooLittle)
    @property
    def is_Unchecked(self) -> bool:
        return isinstance(self, Support_Unchecked)
class Support_Backed(Support, NamedTuple('Backed', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Support.Backed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Support_Backed)
    def __hash__(self) -> int:
        return super().__hash__()
class Support_Opposed(Support, NamedTuple('Opposed', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Support.Opposed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Support_Opposed)
    def __hash__(self) -> int:
        return super().__hash__()
class Support_TooLittle(Support, NamedTuple('TooLittle', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Support.TooLittle'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Support_TooLittle)
    def __hash__(self) -> int:
        return super().__hash__()
class Support_Unchecked(Support, NamedTuple('Unchecked', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Support.Unchecked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Support_Unchecked)
    def __hash__(self) -> int:
        return super().__hash__()
class Cite:
    @classmethod
    def default(cls, ):
        return lambda: Cite_Cite(Support.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Cite(self) -> bool:
        return isinstance(self, Cite_Cite)
class Cite_Cite(Cite, NamedTuple('Cite', [('support', Any), ('passage', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Cite.Cite({_dafny.string_of(self.support)}, {self.passage.VerbatimString(True)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Cite_Cite) and self.support == __o.support and self.passage == __o.passage and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Truth:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Truth_Correct(), Truth_Wrong(), Truth_Outdated(), Truth_Unread()]
    @classmethod
    def default(cls, ):
        return lambda: Truth_Correct()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Correct(self) -> bool:
        return isinstance(self, Truth_Correct)
    @property
    def is_Wrong(self) -> bool:
        return isinstance(self, Truth_Wrong)
    @property
    def is_Outdated(self) -> bool:
        return isinstance(self, Truth_Outdated)
    @property
    def is_Unread(self) -> bool:
        return isinstance(self, Truth_Unread)
class Truth_Correct(Truth, NamedTuple('Correct', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Truth.Correct'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Truth_Correct)
    def __hash__(self) -> int:
        return super().__hash__()
class Truth_Wrong(Truth, NamedTuple('Wrong', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Truth.Wrong'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Truth_Wrong)
    def __hash__(self) -> int:
        return super().__hash__()
class Truth_Outdated(Truth, NamedTuple('Outdated', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Truth.Outdated'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Truth_Outdated)
    def __hash__(self) -> int:
        return super().__hash__()
class Truth_Unread(Truth, NamedTuple('Unread', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Truth.Unread'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Truth_Unread)
    def __hash__(self) -> int:
        return super().__hash__()
class Fact:
    @classmethod
    def default(cls, ):
        return lambda: Fact_Fact(int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), _dafny.Seq({}), Truth.default()(), False, int(0), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Fact(self) -> bool:
        return isinstance(self, Fact_Fact)
class Fact_Fact(Fact, NamedTuple('Fact', [('capture', Any), ('span', Any), ('at', Any), ('cites', Any), ('truth', Any), ('sourced', Any), ('day', Any), ('corrected', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Fact.Fact({_dafny.string_of(self.capture)}, {self.span.VerbatimString(True)}, {_dafny.string_of(self.at)}, {_dafny.string_of(self.cites)}, {_dafny.string_of(self.truth)}, {_dafny.string_of(self.sourced)}, {_dafny.string_of(self.day)}, {_dafny.string_of(self.corrected)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fact_Fact) and self.capture == __o.capture and self.span == __o.span and self.at == __o.at and self.cites == __o.cites and self.truth == __o.truth and self.sourced == __o.sourced and self.day == __o.day and self.corrected == __o.corrected
    def __hash__(self) -> int:
        return super().__hash__()
class Fix:
    @classmethod
    def default(cls, ):
        return lambda: Fix_Fix(int(0), _dafny.Seq({}), False, int(0), int(0), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Fix(self) -> bool:
        return isinstance(self, Fix_Fix)
class Fix_Fix(Fix, NamedTuple('Fix', [('id_', Any), ('prompts', Any), ('whole', Any), ('ship', Any), ('recheck', Any), ('later', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Fix.Fix({_dafny.string_of(self.id_)}, {_dafny.string_of(self.prompts)}, {_dafny.string_of(self.whole)}, {_dafny.string_of(self.ship)}, {_dafny.string_of(self.recheck)}, {_dafny.string_of(self.later)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fix_Fix) and self.id_ == __o.id_ and self.prompts == __o.prompts and self.whole == __o.whole and self.ship == __o.ship and self.recheck == __o.recheck and self.later == __o.later
    def __hash__(self) -> int:
        return super().__hash__()
class Scope:
    @classmethod
    def default(cls, ):
        return lambda: Scope_Everywhere()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Everywhere(self) -> bool:
        return isinstance(self, Scope_Everywhere)
    @property
    def is_Only(self) -> bool:
        return isinstance(self, Scope_Only)
class Scope_Everywhere(Scope, NamedTuple('Everywhere', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Scope.Everywhere'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Scope_Everywhere)
    def __hash__(self) -> int:
        return super().__hash__()
class Scope_Only(Scope, NamedTuple('Only', [('engine', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Scope.Only({_dafny.string_of(self.engine)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Scope_Only) and self.engine == __o.engine
    def __hash__(self) -> int:
        return super().__hash__()
class Excuse:
    @classmethod
    def default(cls, ):
        return lambda: Excuse_Excuse(int(0), Scope.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Excuse(self) -> bool:
        return isinstance(self, Excuse_Excuse)
class Excuse_Excuse(Excuse, NamedTuple('Excuse', [('prompt', Any), ('scope', Any), ('reason', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Excuse.Excuse({_dafny.string_of(self.prompt)}, {_dafny.string_of(self.scope)}, {self.reason.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Excuse_Excuse) and self.prompt == __o.prompt and self.scope == __o.scope and self.reason == __o.reason
    def __hash__(self) -> int:
        return super().__hash__()
class Send:
    @classmethod
    def default(cls, ):
        return lambda: Send_Send(False, int(0), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Send(self) -> bool:
        return isinstance(self, Send_Send)
class Send_Send(Send, NamedTuple('Send', [('known', Any), ('cost', Any), ('answered', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Send.Send({_dafny.string_of(self.known)}, {_dafny.string_of(self.cost)}, {_dafny.string_of(self.answered)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Send_Send) and self.known == __o.known and self.cost == __o.cost and self.answered == __o.answered
    def __hash__(self) -> int:
        return super().__hash__()
class Ask:
    @classmethod
    def default(cls, ):
        return lambda: Ask_Ask(AnswerTypes.Slot.default()(), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Ask(self) -> bool:
        return isinstance(self, Ask_Ask)
class Ask_Ask(Ask, NamedTuple('Ask', [('slot', Any), ('sends', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Ask.Ask({_dafny.string_of(self.slot)}, {_dafny.string_of(self.sends)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Ask_Ask) and self.slot == __o.slot and self.sends == __o.sends
    def __hash__(self) -> int:
        return super().__hash__()
class Audit:
    @classmethod
    def default(cls, ):
        return lambda: Audit_Audit(int(0), _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), AnswerTypes.Terms.default()(), _dafny.Seq({}), _dafny.Seq({}), AnswerTypes.Review.default()(), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), AnswerReport.Since.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Audit(self) -> bool:
        return isinstance(self, Audit_Audit)
class Audit_Audit(Audit, NamedTuple('Audit', [('today', Any), ('prompts', Any), ('wrapper', Any), ('cohorts', Any), ('terms', Any), ('captures', Any), ('gaps', Any), ('review', Any), ('facts', Any), ('fixes', Any), ('excuses', Any), ('asks', Any), ('since', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerRecord.Audit.Audit({_dafny.string_of(self.today)}, {_dafny.string_of(self.prompts)}, {self.wrapper.VerbatimString(True)}, {_dafny.string_of(self.cohorts)}, {_dafny.string_of(self.terms)}, {_dafny.string_of(self.captures)}, {_dafny.string_of(self.gaps)}, {_dafny.string_of(self.review)}, {_dafny.string_of(self.facts)}, {_dafny.string_of(self.fixes)}, {_dafny.string_of(self.excuses)}, {_dafny.string_of(self.asks)}, {_dafny.string_of(self.since)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Audit_Audit) and self.today == __o.today and self.prompts == __o.prompts and self.wrapper == __o.wrapper and self.cohorts == __o.cohorts and self.terms == __o.terms and self.captures == __o.captures and self.gaps == __o.gaps and self.review == __o.review and self.facts == __o.facts and self.fixes == __o.fixes and self.excuses == __o.excuses and self.asks == __o.asks and self.since == __o.since
    def __hash__(self) -> int:
        return super().__hash__()
