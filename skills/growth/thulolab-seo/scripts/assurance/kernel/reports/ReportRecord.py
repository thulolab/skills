import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ReportTypes as ReportTypes
class Source:
    @classmethod
    def default(cls, ):
        return lambda: Source_Source(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), ReportTypes.Date.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Source(self) -> bool:
        return isinstance(self, Source_Source)
class Source_Source(Source, NamedTuple('Source', [('id_', Any), ('site', Any), ('kind', Any), ('folder', Any), ('run', Any), ('asOf', Any), ('digest', Any), ('offers', Any), ('gaps', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Source.Source({self.id_.VerbatimString(True)}, {self.site.VerbatimString(True)}, {self.kind.VerbatimString(True)}, {self.folder.VerbatimString(True)}, {self.run.VerbatimString(True)}, {_dafny.string_of(self.asOf)}, {self.digest.VerbatimString(True)}, {_dafny.string_of(self.offers)}, {_dafny.string_of(self.gaps)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Source_Source) and self.id_ == __o.id_ and self.site == __o.site and self.kind == __o.kind and self.folder == __o.folder and self.run == __o.run and self.asOf == __o.asOf and self.digest == __o.digest and self.offers == __o.offers and self.gaps == __o.gaps
    def __hash__(self) -> int:
        return super().__hash__()
class Fact:
    @classmethod
    def default(cls, ):
        return lambda: Fact_Fact(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Fact(self) -> bool:
        return isinstance(self, Fact_Fact)
class Fact_Fact(Fact, NamedTuple('Fact', [('id_', Any), ('source', Any), ('say', Any), ('about', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Fact.Fact({self.id_.VerbatimString(True)}, {self.source.VerbatimString(True)}, {self.say.VerbatimString(True)}, {self.about.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Fact_Fact) and self.id_ == __o.id_ and self.source == __o.source and self.say == __o.say and self.about == __o.about
    def __hash__(self) -> int:
        return super().__hash__()
class Status:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Status_Recommended(), Status_Rejected(), Status_Finished()]
    @classmethod
    def default(cls, ):
        return lambda: Status_Recommended()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Recommended(self) -> bool:
        return isinstance(self, Status_Recommended)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Status_Rejected)
    @property
    def is_Finished(self) -> bool:
        return isinstance(self, Status_Finished)
class Status_Recommended(Status, NamedTuple('Recommended', [])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Status.Recommended'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Status_Recommended)
    def __hash__(self) -> int:
        return super().__hash__()
class Status_Rejected(Status, NamedTuple('Rejected', [])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Status.Rejected'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Status_Rejected)
    def __hash__(self) -> int:
        return super().__hash__()
class Status_Finished(Status, NamedTuple('Finished', [])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Status.Finished'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Status_Finished)
    def __hash__(self) -> int:
        return super().__hash__()
class Advice:
    @classmethod
    def default(cls, ):
        return lambda: Advice_Advice(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), ReportTypes.Option.default()(), Status.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Advice(self) -> bool:
        return isinstance(self, Advice_Advice)
class Advice_Advice(Advice, NamedTuple('Advice', [('id_', Any), ('about', Any), ('decision', Any), ('action', Any), ('measure', Any), ('reason', Any), ('evidence', Any), ('judgement', Any), ('status', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Advice.Advice({self.id_.VerbatimString(True)}, {self.about.VerbatimString(True)}, {self.decision.VerbatimString(True)}, {self.action.VerbatimString(True)}, {self.measure.VerbatimString(True)}, {self.reason.VerbatimString(True)}, {_dafny.string_of(self.evidence)}, {_dafny.string_of(self.judgement)}, {_dafny.string_of(self.status)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Advice_Advice) and self.id_ == __o.id_ and self.about == __o.about and self.decision == __o.decision and self.action == __o.action and self.measure == __o.measure and self.reason == __o.reason and self.evidence == __o.evidence and self.judgement == __o.judgement and self.status == __o.status
    def __hash__(self) -> int:
        return super().__hash__()
class Opinion:
    @classmethod
    def default(cls, ):
        return lambda: Opinion_Opinion(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Opinion(self) -> bool:
        return isinstance(self, Opinion_Opinion)
class Opinion_Opinion(Opinion, NamedTuple('Opinion', [('id_', Any), ('text', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Opinion.Opinion({self.id_.VerbatimString(True)}, {self.text.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Opinion_Opinion) and self.id_ == __o.id_ and self.text == __o.text
    def __hash__(self) -> int:
        return super().__hash__()
class Doubt:
    @classmethod
    def default(cls, ):
        return lambda: Doubt_Doubt(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Doubt(self) -> bool:
        return isinstance(self, Doubt_Doubt)
class Doubt_Doubt(Doubt, NamedTuple('Doubt', [('id_', Any), ('text', Any), ('blocks', Any), ('next_', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Doubt.Doubt({self.id_.VerbatimString(True)}, {self.text.VerbatimString(True)}, {self.blocks.VerbatimString(True)}, {self.next_.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Doubt_Doubt) and self.id_ == __o.id_ and self.text == __o.text and self.blocks == __o.blocks and self.next_ == __o.next_
    def __hash__(self) -> int:
        return super().__hash__()
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), ReportTypes.Date.default()(), ReportTypes.Date.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('site', Any), ('today', Any), ('later', Any), ('writer', Any), ('reader', Any), ('hand', Any), ('eye', Any), ('sources', Any), ('facts', Any), ('advice', Any), ('opinions', Any), ('doubts', Any)])):
    def __dafnystr__(self) -> str:
        return f'ReportRecord.Request.Request({self.site.VerbatimString(True)}, {_dafny.string_of(self.today)}, {_dafny.string_of(self.later)}, {self.writer.VerbatimString(True)}, {self.reader.VerbatimString(True)}, {self.hand.VerbatimString(True)}, {self.eye.VerbatimString(True)}, {_dafny.string_of(self.sources)}, {_dafny.string_of(self.facts)}, {_dafny.string_of(self.advice)}, {_dafny.string_of(self.opinions)}, {_dafny.string_of(self.doubts)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.site == __o.site and self.today == __o.today and self.later == __o.later and self.writer == __o.writer and self.reader == __o.reader and self.hand == __o.hand and self.eye == __o.eye and self.sources == __o.sources and self.facts == __o.facts and self.advice == __o.advice and self.opinions == __o.opinions and self.doubts == __o.doubts
    def __hash__(self) -> int:
        return super().__hash__()
