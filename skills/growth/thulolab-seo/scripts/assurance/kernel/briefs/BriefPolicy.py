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
    def Shown(c, b):
        return (((((c).claim) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((c).evidence) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((c).seen) <= ((b).judged))) and (((c).released) <= ((b).live))
    @staticmethod
    def ReadFairly(r, b):
        return (((((r).name) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((r).source) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((r).better) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((r).seen) <= ((b).judged))
    @staticmethod
    def Fair(c, b):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((c).rivals)))) or (default__.ReadFairly(((c).rivals)[d_0_i_], b))
        return not ((c).is_Compares) or (((((((c).disclosure) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((c).test) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and ((len((c).rivals)) > (0))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((c).rivals)), True, lambda0_))) and (not ((c).first) or (((c).evidence) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))))
    @staticmethod
    def Allows(d, b):
        return ((((((d).creates) and (((d).page) == ((b).page))) and (((b).query) in ((d).phrases))) and (((d).country) == ((b).country))) and (((d).language) == ((b).language))) and (((d).on) <= ((b).judged))
    @staticmethod
    def Holds(rule, q, b):
        source0_ = rule
        if True:
            if source0_.is_FieldsFilled:
                return (((((((((b).page) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and (((b).reader) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((b).takeaway) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((b).query) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((b).country) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((b).language) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((b).next_) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((b).measure) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))
        if True:
            if source0_.is_CapabilitiesShown:
                def lambda0_(forall_var_0_):
                    d_0_i_: int = forall_var_0_
                    return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((b).capabilities)))) or (default__.Shown(((b).capabilities)[d_0_i_], b))
                return ((len((b).capabilities)) > (0)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((b).capabilities)), True, lambda0_))
        if True:
            if source0_.is_NewPageDecided:
                def lambda1_(exists_var_0_):
                    d_1_i_: int = exists_var_0_
                    return (((0) <= (d_1_i_)) and ((d_1_i_) < (len((q).decisions)))) and (default__.Allows(((q).decisions)[d_1_i_], b))
                return not (((b).isNew) or (((b).at) not in ((q).pages))) or (_dafny.quantifier(_dafny.IntegerRange(0, len((q).decisions)), False, lambda1_))
        if True:
            if source0_.is_JudgedByAnother:
                return (((((b).useful) and (((b).judge) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((b).writer) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and (((b).judge) != ((b).writer))) and (((b).judged) <= ((q).asOf))
        if True:
            if source0_.is_ReviewDue:
                return (((b).judged) <= ((b).live)) and (((b).review) >= (((b).live) + (28)))
        if True:
            if source0_.is_ComparisonFair:
                return default__.Fair((b).comparison, b)
        if True:
            return (((((b).at).host) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and ((((b).at).host) == ((q).site))) and ((((b).at).path) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))
class Address:
    @classmethod
    def default(cls, ):
        return lambda: Address_Address(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Address(self) -> bool:
        return isinstance(self, Address_Address)
class Address_Address(Address, NamedTuple('Address', [('host', Any), ('path', Any)])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Address.Address({self.host.VerbatimString(True)}, {self.path.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Address_Address) and self.host == __o.host and self.path == __o.path
    def __hash__(self) -> int:
        return super().__hash__()
class Decided:
    @classmethod
    def default(cls, ):
        return lambda: Decided_Decided(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), False, _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Decided(self) -> bool:
        return isinstance(self, Decided_Decided)
class Decided_Decided(Decided, NamedTuple('Decided', [('page', Any), ('creates', Any), ('phrases', Any), ('country', Any), ('language', Any), ('on', Any)])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Decided.Decided({self.page.VerbatimString(True)}, {_dafny.string_of(self.creates)}, {_dafny.string_of(self.phrases)}, {self.country.VerbatimString(True)}, {self.language.VerbatimString(True)}, {_dafny.string_of(self.on)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Decided_Decided) and self.page == __o.page and self.creates == __o.creates and self.phrases == __o.phrases and self.country == __o.country and self.language == __o.language and self.on == __o.on
    def __hash__(self) -> int:
        return super().__hash__()
class Capability:
    @classmethod
    def default(cls, ):
        return lambda: Capability_Capability(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Capability(self) -> bool:
        return isinstance(self, Capability_Capability)
class Capability_Capability(Capability, NamedTuple('Capability', [('claim', Any), ('evidence', Any), ('seen', Any), ('released', Any)])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Capability.Capability({self.claim.VerbatimString(True)}, {self.evidence.VerbatimString(True)}, {_dafny.string_of(self.seen)}, {_dafny.string_of(self.released)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Capability_Capability) and self.claim == __o.claim and self.evidence == __o.evidence and self.seen == __o.seen and self.released == __o.released
    def __hash__(self) -> int:
        return super().__hash__()
class Rival:
    @classmethod
    def default(cls, ):
        return lambda: Rival_Rival(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Rival(self) -> bool:
        return isinstance(self, Rival_Rival)
class Rival_Rival(Rival, NamedTuple('Rival', [('name', Any), ('source', Any), ('better', Any), ('seen', Any)])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Rival.Rival({self.name.VerbatimString(True)}, {self.source.VerbatimString(True)}, {self.better.VerbatimString(True)}, {_dafny.string_of(self.seen)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rival_Rival) and self.name == __o.name and self.source == __o.source and self.better == __o.better and self.seen == __o.seen
    def __hash__(self) -> int:
        return super().__hash__()
class Comparison:
    @classmethod
    def default(cls, ):
        return lambda: Comparison_NoComparison()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_NoComparison(self) -> bool:
        return isinstance(self, Comparison_NoComparison)
    @property
    def is_Compares(self) -> bool:
        return isinstance(self, Comparison_Compares)
class Comparison_NoComparison(Comparison, NamedTuple('NoComparison', [])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Comparison.NoComparison'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Comparison_NoComparison)
    def __hash__(self) -> int:
        return super().__hash__()
class Comparison_Compares(Comparison, NamedTuple('Compares', [('disclosure', Any), ('test', Any), ('rivals', Any), ('first', Any), ('evidence', Any)])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Comparison.Compares({self.disclosure.VerbatimString(True)}, {self.test.VerbatimString(True)}, {_dafny.string_of(self.rivals)}, {_dafny.string_of(self.first)}, {self.evidence.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Comparison_Compares) and self.disclosure == __o.disclosure and self.test == __o.test and self.rivals == __o.rivals and self.first == __o.first and self.evidence == __o.evidence
    def __hash__(self) -> int:
        return super().__hash__()
class Brief:
    @classmethod
    def default(cls, ):
        return lambda: Brief_Brief(False, _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), Address.default()(), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), False, Comparison.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Brief(self) -> bool:
        return isinstance(self, Brief_Brief)
class Brief_Brief(Brief, NamedTuple('Brief', [('isNew', Any), ('page', Any), ('at', Any), ('reader', Any), ('takeaway', Any), ('query', Any), ('country', Any), ('language', Any), ('capabilities', Any), ('next_', Any), ('measure', Any), ('live', Any), ('review', Any), ('writer', Any), ('judge', Any), ('judged', Any), ('useful', Any), ('comparison', Any)])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Brief.Brief({_dafny.string_of(self.isNew)}, {self.page.VerbatimString(True)}, {_dafny.string_of(self.at)}, {self.reader.VerbatimString(True)}, {self.takeaway.VerbatimString(True)}, {self.query.VerbatimString(True)}, {self.country.VerbatimString(True)}, {self.language.VerbatimString(True)}, {_dafny.string_of(self.capabilities)}, {self.next_.VerbatimString(True)}, {self.measure.VerbatimString(True)}, {_dafny.string_of(self.live)}, {_dafny.string_of(self.review)}, {self.writer.VerbatimString(True)}, {self.judge.VerbatimString(True)}, {_dafny.string_of(self.judged)}, {_dafny.string_of(self.useful)}, {_dafny.string_of(self.comparison)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Brief_Brief) and self.isNew == __o.isNew and self.page == __o.page and self.at == __o.at and self.reader == __o.reader and self.takeaway == __o.takeaway and self.query == __o.query and self.country == __o.country and self.language == __o.language and self.capabilities == __o.capabilities and self.next_ == __o.next_ and self.measure == __o.measure and self.live == __o.live and self.review == __o.review and self.writer == __o.writer and self.judge == __o.judge and self.judged == __o.judged and self.useful == __o.useful and self.comparison == __o.comparison
    def __hash__(self) -> int:
        return super().__hash__()
class Request:
    @classmethod
    def default(cls, ):
        return lambda: Request_Request(int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Request(self) -> bool:
        return isinstance(self, Request_Request)
class Request_Request(Request, NamedTuple('Request', [('asOf', Any), ('site', Any), ('pages', Any), ('decisions', Any)])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Request.Request({_dafny.string_of(self.asOf)}, {self.site.VerbatimString(True)}, {_dafny.string_of(self.pages)}, {_dafny.string_of(self.decisions)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Request_Request) and self.asOf == __o.asOf and self.site == __o.site and self.pages == __o.pages and self.decisions == __o.decisions
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_FieldsFilled(), Rule_CapabilitiesShown(), Rule_NewPageDecided(), Rule_JudgedByAnother(), Rule_ReviewDue(), Rule_ComparisonFair(), Rule_OnTheSite()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_FieldsFilled()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_FieldsFilled(self) -> bool:
        return isinstance(self, Rule_FieldsFilled)
    @property
    def is_CapabilitiesShown(self) -> bool:
        return isinstance(self, Rule_CapabilitiesShown)
    @property
    def is_NewPageDecided(self) -> bool:
        return isinstance(self, Rule_NewPageDecided)
    @property
    def is_JudgedByAnother(self) -> bool:
        return isinstance(self, Rule_JudgedByAnother)
    @property
    def is_ReviewDue(self) -> bool:
        return isinstance(self, Rule_ReviewDue)
    @property
    def is_ComparisonFair(self) -> bool:
        return isinstance(self, Rule_ComparisonFair)
    @property
    def is_OnTheSite(self) -> bool:
        return isinstance(self, Rule_OnTheSite)
class Rule_FieldsFilled(Rule, NamedTuple('FieldsFilled', [])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Rule.FieldsFilled'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_FieldsFilled)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_CapabilitiesShown(Rule, NamedTuple('CapabilitiesShown', [])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Rule.CapabilitiesShown'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_CapabilitiesShown)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_NewPageDecided(Rule, NamedTuple('NewPageDecided', [])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Rule.NewPageDecided'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_NewPageDecided)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_JudgedByAnother(Rule, NamedTuple('JudgedByAnother', [])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Rule.JudgedByAnother'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_JudgedByAnother)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ReviewDue(Rule, NamedTuple('ReviewDue', [])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Rule.ReviewDue'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ReviewDue)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ComparisonFair(Rule, NamedTuple('ComparisonFair', [])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Rule.ComparisonFair'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ComparisonFair)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_OnTheSite(Rule, NamedTuple('OnTheSite', [])):
    def __dafnystr__(self) -> str:
        return f'BriefPolicy.Rule.OnTheSite'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OnTheSite)
    def __hash__(self) -> int:
        return super().__hash__()
