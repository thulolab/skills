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
    def Cost(requests, rows, p):
        return ((requests) * ((p).perRequest)) + (((requests) * (rows)) * ((p).perRow))
    @staticmethod
    def Covers(wide, asked):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((asked).targets)))) or ((((asked).targets)[d_0_i_]) in ((wide).targets))
        return ((((((((wide).provider) == ((asked).provider)) and (((wide).lookup) == ((asked).lookup))) and (((wide).country) == ((asked).country))) and (((wide).language) == ((asked).language))) and (((asked).requests) <= ((wide).requests))) and (((asked).rows) <= ((wide).rows))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((asked).targets)), True, lambda0_))
    @staticmethod
    def YesCurrent(yes, day):
        return ((yes).is_Approval) and ((((yes).on) <= (day)) and ((day) <= (((yes).on) + (30))))
    @staticmethod
    def SameYes(a, b):
        return ((((((((a).is_Approval) and ((b).is_Approval)) and (((a).person) == ((b).person))) and (((a).on) == ((b).on))) and (((a).currency) == ((b).currency))) and (((a).total) == ((b).total))) and (default__.Covers((a).scope, (b).scope))) and (default__.Covers((b).scope, (a).scope))
    @staticmethod
    def Share(one, yes):
        if (default__.SameYes((one).yes, yes)) and (((one).amount) > (0)):
            return (one).amount
        elif True:
            return 0
    @staticmethod
    def Spent(paid, yes):
        hresult_: int = int(0)
        d_0_total_: int
        d_0_total_ = 0
        hi0_ = len(paid)
        for d_1_i_ in range(0, hi0_):
            d_0_total_ = (d_0_total_) + (default__.Share((paid)[d_1_i_], yes))
        hresult_ = d_0_total_
        return hresult_
        return hresult_
    @staticmethod
    def Holds(rule, q, asOf, paid):
        source0_ = rule
        if True:
            if source0_.is_ScopeNamed:
                def lambda0_(forall_var_0_):
                    d_0_i_: int = forall_var_0_
                    return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(((q).scope).targets)))) or (((((q).scope).targets)[d_0_i_]) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))
                return ((((((((q).scope).provider) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))) and ((((q).scope).lookup) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and ((((q).scope).country) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and ((((q).scope).language) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))) and ((len(((q).scope).targets)) > (0))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(((q).scope).targets)), True, lambda0_))
        if True:
            if source0_.is_LimitsSet:
                return ((((q).scope).requests) >= (1)) and ((((q).scope).rows) >= (1))
        if True:
            if source0_.is_PriceSound:
                return ((((((q).price).currency) == (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "USD")))) and ((((q).price).perRequest) >= (0))) and ((((q).price).perRow) >= (0))) and (((((q).price).perRequest) + (((q).price).perRow)) > (0))
        if True:
            if source0_.is_TotalAdds:
                return ((q).total) == (default__.Cost(((q).scope).requests, ((q).scope).rows, (q).price))
        if True:
            if source0_.is_Approved:
                return (((q).approval).is_Approval) and ((((q).approval).person) != (_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, ""))))
        if True:
            if source0_.is_TotalCovered:
                return not (((q).approval).is_Approval) or (((((q).approval).currency) == (((q).price).currency)) and (((q).total) <= (((q).approval).total)))
        if True:
            if source0_.is_ScopeCovered:
                return not (((q).approval).is_Approval) or (default__.Covers(((q).approval).scope, (q).scope))
        if True:
            if source0_.is_ApprovalCurrent:
                return not (((q).approval).is_Approval) or ((((((q).price).read) <= (((q).approval).on)) and (((((q).approval).on) - (((q).price).read)) <= (30))) and (default__.YesCurrent((q).approval, asOf)))
        if True:
            return not ((((q).approval).is_Approval) and ((default__.Spent(paid, (q).approval)) > (0))) or ((((q).total) + (default__.Spent(paid, (q).approval))) <= (((q).approval).total))
    @staticmethod
    def Counts(use, asOf, at):
        return ((at).is_Issue) or (((use).on) < (asOf))
    @staticmethod
    def Counted(uses, asOf, at):
        hresult_: _dafny.Seq = _dafny.Seq({})
        d_0_bills_: _dafny.Seq
        d_0_bills_ = _dafny.SeqWithoutIsStrInference([])
        hi0_ = len(uses)
        for d_1_i_ in range(0, hi0_):
            d_0_bills_ = (d_0_bills_) + ((_dafny.SeqWithoutIsStrInference([((uses)[d_1_i_]).bill]) if default__.Counts((uses)[d_1_i_], asOf, at) else _dafny.SeqWithoutIsStrInference([])))
        hresult_ = d_0_bills_
        return hresult_
        return hresult_
class Scope:
    @classmethod
    def default(cls, ):
        return lambda: Scope_Scope(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Scope(self) -> bool:
        return isinstance(self, Scope_Scope)
class Scope_Scope(Scope, NamedTuple('Scope', [('provider', Any), ('lookup', Any), ('targets', Any), ('country', Any), ('language', Any), ('requests', Any), ('rows', Any)])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Scope.Scope({self.provider.VerbatimString(True)}, {self.lookup.VerbatimString(True)}, {_dafny.string_of(self.targets)}, {self.country.VerbatimString(True)}, {self.language.VerbatimString(True)}, {_dafny.string_of(self.requests)}, {_dafny.string_of(self.rows)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Scope_Scope) and self.provider == __o.provider and self.lookup == __o.lookup and self.targets == __o.targets and self.country == __o.country and self.language == __o.language and self.requests == __o.requests and self.rows == __o.rows
    def __hash__(self) -> int:
        return super().__hash__()
class Price:
    @classmethod
    def default(cls, ):
        return lambda: Price_Price(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Price(self) -> bool:
        return isinstance(self, Price_Price)
class Price_Price(Price, NamedTuple('Price', [('currency', Any), ('perRequest', Any), ('perRow', Any), ('read', Any)])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Price.Price({self.currency.VerbatimString(True)}, {_dafny.string_of(self.perRequest)}, {_dafny.string_of(self.perRow)}, {_dafny.string_of(self.read)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Price_Price) and self.currency == __o.currency and self.perRequest == __o.perRequest and self.perRow == __o.perRow and self.read == __o.read
    def __hash__(self) -> int:
        return super().__hash__()
class Approval:
    @classmethod
    def default(cls, ):
        return lambda: Approval_NoApproval()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_NoApproval(self) -> bool:
        return isinstance(self, Approval_NoApproval)
    @property
    def is_Approval(self) -> bool:
        return isinstance(self, Approval_Approval)
class Approval_NoApproval(Approval, NamedTuple('NoApproval', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Approval.NoApproval'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Approval_NoApproval)
    def __hash__(self) -> int:
        return super().__hash__()
class Approval_Approval(Approval, NamedTuple('Approval', [('person', Any), ('on', Any), ('currency', Any), ('total', Any), ('scope', Any)])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Approval.Approval({self.person.VerbatimString(True)}, {_dafny.string_of(self.on)}, {self.currency.VerbatimString(True)}, {_dafny.string_of(self.total)}, {_dafny.string_of(self.scope)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Approval_Approval) and self.person == __o.person and self.on == __o.on and self.currency == __o.currency and self.total == __o.total and self.scope == __o.scope
    def __hash__(self) -> int:
        return super().__hash__()
class Quote:
    @classmethod
    def default(cls, ):
        return lambda: Quote_Quote(Scope.default()(), Price.default()(), int(0), Approval.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Quote(self) -> bool:
        return isinstance(self, Quote_Quote)
class Quote_Quote(Quote, NamedTuple('Quote', [('scope', Any), ('price', Any), ('total', Any), ('approval', Any)])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Quote.Quote({_dafny.string_of(self.scope)}, {_dafny.string_of(self.price)}, {_dafny.string_of(self.total)}, {_dafny.string_of(self.approval)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Quote_Quote) and self.scope == __o.scope and self.price == __o.price and self.total == __o.total and self.approval == __o.approval
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_ScopeNamed(), Rule_LimitsSet(), Rule_PriceSound(), Rule_TotalAdds(), Rule_Approved(), Rule_TotalCovered(), Rule_ScopeCovered(), Rule_ApprovalCurrent(), Rule_YesUnspent()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_ScopeNamed()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_ScopeNamed(self) -> bool:
        return isinstance(self, Rule_ScopeNamed)
    @property
    def is_LimitsSet(self) -> bool:
        return isinstance(self, Rule_LimitsSet)
    @property
    def is_PriceSound(self) -> bool:
        return isinstance(self, Rule_PriceSound)
    @property
    def is_TotalAdds(self) -> bool:
        return isinstance(self, Rule_TotalAdds)
    @property
    def is_Approved(self) -> bool:
        return isinstance(self, Rule_Approved)
    @property
    def is_TotalCovered(self) -> bool:
        return isinstance(self, Rule_TotalCovered)
    @property
    def is_ScopeCovered(self) -> bool:
        return isinstance(self, Rule_ScopeCovered)
    @property
    def is_ApprovalCurrent(self) -> bool:
        return isinstance(self, Rule_ApprovalCurrent)
    @property
    def is_YesUnspent(self) -> bool:
        return isinstance(self, Rule_YesUnspent)
class Rule_ScopeNamed(Rule, NamedTuple('ScopeNamed', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.ScopeNamed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ScopeNamed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LimitsSet(Rule, NamedTuple('LimitsSet', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.LimitsSet'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LimitsSet)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_PriceSound(Rule, NamedTuple('PriceSound', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.PriceSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_PriceSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TotalAdds(Rule, NamedTuple('TotalAdds', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.TotalAdds'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TotalAdds)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Approved(Rule, NamedTuple('Approved', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.Approved'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Approved)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_TotalCovered(Rule, NamedTuple('TotalCovered', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.TotalCovered'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_TotalCovered)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ScopeCovered(Rule, NamedTuple('ScopeCovered', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.ScopeCovered'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ScopeCovered)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ApprovalCurrent(Rule, NamedTuple('ApprovalCurrent', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.ApprovalCurrent'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ApprovalCurrent)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_YesUnspent(Rule, NamedTuple('YesUnspent', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Rule.YesUnspent'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_YesUnspent)
    def __hash__(self) -> int:
        return super().__hash__()
class Paid:
    @classmethod
    def default(cls, ):
        return lambda: Paid_Paid(Approval.default()(), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Paid(self) -> bool:
        return isinstance(self, Paid_Paid)
class Paid_Paid(Paid, NamedTuple('Paid', [('yes', Any), ('amount', Any)])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Paid.Paid({_dafny.string_of(self.yes)}, {_dafny.string_of(self.amount)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Paid_Paid) and self.yes == __o.yes and self.amount == __o.amount
    def __hash__(self) -> int:
        return super().__hash__()
class Use:
    @classmethod
    def default(cls, ):
        return lambda: Use_Use(Paid.default()(), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Use(self) -> bool:
        return isinstance(self, Use_Use)
class Use_Use(Use, NamedTuple('Use', [('bill', Any), ('on', Any)])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Use.Use({_dafny.string_of(self.bill)}, {_dafny.string_of(self.on)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Use_Use) and self.bill == __o.bill and self.on == __o.on
    def __hash__(self) -> int:
        return super().__hash__()
class Moment:
    @classmethod
    def default(cls, ):
        return lambda: Moment_Issue(int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Issue(self) -> bool:
        return isinstance(self, Moment_Issue)
    @property
    def is_Again(self) -> bool:
        return isinstance(self, Moment_Again)
class Moment_Issue(Moment, NamedTuple('Issue', [('today', Any)])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Moment.Issue({_dafny.string_of(self.today)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Moment_Issue) and self.today == __o.today
    def __hash__(self) -> int:
        return super().__hash__()
class Moment_Again(Moment, NamedTuple('Again', [])):
    def __dafnystr__(self) -> str:
        return f'QuotePolicy.Moment.Again'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Moment_Again)
    def __hash__(self) -> int:
        return super().__hash__()
