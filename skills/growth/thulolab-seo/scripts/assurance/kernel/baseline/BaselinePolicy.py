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
    def Size(a):
        source0_ = a
        if True:
            if source0_.is_Count:
                d_0_n_ = source0_.n
                return d_0_n_
        if True:
            d_1_texts_ = source0_.texts
            return (d_1_texts_).cardinality
    @staticmethod
    def Found(run, p):
        if (p) in ((run).found):
            return ((run).found)[p]
        elif True:
            return _dafny.SeqWithoutIsStrInference([])
    @staticmethod
    def Older(d):
        return ((len((d).adopted)) == (0)) and (((len((d).places)) > (0)) or ((len((d).open_)) > (0)))
    @staticmethod
    def Live(d, v, rule):
        return ((rule) in (v)) and (not ((rule) in ((d).adopted)) or ((((d).adopted)[rule]) == ((v)[rule])))
    @staticmethod
    def Tolerated(d, v, p, texts):
        if (not(default__.Live(d, v, (p).rule))) or ((p) not in ((d).places)):
            return _dafny.MultiSet([])
        elif True:
            source0_ = ((d).places)[p]
            if True:
                if source0_.is_Count:
                    return _dafny.MultiSet([])
            if True:
                d_0_known_ = source0_.texts
                return (_dafny.MultiSet(texts)).intersection(d_0_known_)
    @staticmethod
    def Opens(d, p, t):
        return ((Open_AnyPage((p).rule, (t).kind)) in ((d).open_)) or ((Open_OnePage((p).rule, (t).kind, (p).page)) in ((d).open_))
    @staticmethod
    def Covered(d, p, a):
        if (p) in ((d).places):
            source0_ = ((d).places)[p]
            if True:
                if source0_.is_Count:
                    d_0_n_ = source0_.n
                    return (default__.Size(a)) <= (d_0_n_)
            if True:
                d_1_known_ = source0_.texts
                return ((a).is_Named) and (((a).texts).issubset(d_1_known_))
        elif True:
            def lambda0_(forall_var_0_):
                d_2_t_: Text = forall_var_0_
                return not ((d_2_t_) in ((a).texts)) or ((default__.Older(d)) and (default__.Opens(d, p, d_2_t_)))
            return ((a).is_Named) and (_dafny.quantifier(((a).texts).UniqueElements, True, lambda0_))
    @staticmethod
    def Fresh(before, after, v, rule):
        return ((((rule) in (v)) and ((rule) in ((after).adopted))) and ((((after).adopted)[rule]) == ((v)[rule]))) and (((((before).adopted)[rule]) < ((v)[rule]) if (rule) in ((before).adopted) else not(default__.Older(before))))
    @staticmethod
    def Holds(rule, before, after, v):
        source0_ = rule
        if True:
            if source0_.is_AdoptionKept:
                def lambda0_(forall_var_0_):
                    d_0_r_: _dafny.Seq = forall_var_0_
                    return not ((d_0_r_) in ((before).adopted)) or (((d_0_r_) in ((after).adopted)) and (((((after).adopted)[d_0_r_]) == (((before).adopted)[d_0_r_])) or ((((d_0_r_) in (v)) and ((((after).adopted)[d_0_r_]) == ((v)[d_0_r_]))) and ((((before).adopted)[d_0_r_]) < ((v)[d_0_r_])))))
                def lambda1_(forall_var_1_):
                    d_1_r_: _dafny.Seq = forall_var_1_
                    return not ((d_1_r_) in ((after).adopted)) or (((d_1_r_) in ((before).adopted)) or (((d_1_r_) in (v)) and ((((after).adopted)[d_1_r_]) == ((v)[d_1_r_]))))
                return (_dafny.quantifier(((before).adopted).keys.Elements, True, lambda0_)) and (_dafny.quantifier(((after).adopted).keys.Elements, True, lambda1_))
        if True:
            if source0_.is_RulesClosed:
                def lambda2_(forall_var_2_):
                    d_2_r_: _dafny.Seq = forall_var_2_
                    return not ((d_2_r_) in (v)) or ((d_2_r_) in ((after).adopted))
                return not ((default__.Older(before)) and (not(default__.Older(after)))) or (_dafny.quantifier((v).keys.Elements, True, lambda2_))
        if True:
            if source0_.is_OpenKept:
                return ((after).open_).issubset((before).open_)
        if True:
            if source0_.is_FaultsNamed:
                return default__.AllNamed(after)
        if True:
            def lambda3_(forall_var_3_):
                d_3_p_: Place = forall_var_3_
                return not ((d_3_p_) in ((after).places)) or ((default__.Fresh(before, after, v, (d_3_p_).rule)) or (default__.Covered(before, d_3_p_, ((after).places)[d_3_p_])))
            return _dafny.quantifier(((after).places).keys.Elements, True, lambda3_)
    @staticmethod
    def Standing(d, v, rule):
        return not ((rule) in (v)) or (((rule) in ((d).adopted)) and ((((d).adopted)[rule]) >= ((v)[rule])))
    @staticmethod
    def Kept(d, p, texts):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (len(texts)) == (0):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((_dafny.SeqWithoutIsStrInference([(texts)[0]]) if default__.Opens(d, p, (texts)[0]) else _dafny.SeqWithoutIsStrInference([])))
                    in0_ = d
                    in1_ = p
                    in2_ = _dafny.SeqWithoutIsStrInference((texts)[1::])
                    d = in0_
                    p = in1_
                    texts = in2_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def AdoptedAt(d, v, run, p):
        if default__.Standing(d, v, (p).rule):
            if ((p) in ((d).places)) and ((((p).rule) in (v)) or ((((d).places)[p]).is_Named)):
                return ((d).places)[p]
            elif True:
                return Allowed_Named(_dafny.MultiSet([]))
        elif not(default__.Older(d)):
            return Allowed_Named(_dafny.MultiSet(default__.Found(run, p)))
        elif (p) not in ((d).places):
            return Allowed_Named(_dafny.MultiSet(default__.Kept(d, p, default__.Found(run, p))))
        elif ((p).page) in ((run).held):
            return ((d).places)[p]
        elif True:
            source0_ = ((d).places)[p]
            if True:
                if source0_.is_Count:
                    d_0_n_ = source0_.n
                    if (len(default__.Found(run, p))) <= (d_0_n_):
                        return Allowed_Named(_dafny.MultiSet(default__.Found(run, p)))
                    elif True:
                        return Allowed_Count(d_0_n_)
            if True:
                d_1_known_ = source0_.texts
                return Allowed_Named((_dafny.MultiSet(default__.Found(run, p))).intersection(d_1_known_))
    @staticmethod
    def Unnamed(d, v, run):
        def lambda0_(exists_var_0_):
            d_0_p_: Place = exists_var_0_
            return ((d_0_p_) in ((d).places)) and (((default__.AdoptedAt(d, v, run, d_0_p_)).is_Count) and ((default__.Size(default__.AdoptedAt(d, v, run, d_0_p_))) > (0)))
        return _dafny.quantifier(((d).places).keys.Elements, False, lambda0_)
    @staticmethod
    def Adopt(d, v, run):
        if ((not((run).complete)) or ((run).crashed)) or (default__.Unnamed(d, v, run)):
            return Answer_Nothing()
        elif True:
            def iife0_():
                coll0_ = _dafny.Map()
                compr_0_: _dafny.Seq
                for compr_0_ in ((((d).adopted).keys) | ((v).keys)).Elements:
                    d_0_r_: _dafny.Seq = compr_0_
                    if (d_0_r_) in ((((d).adopted).keys) | ((v).keys)):
                        coll0_[d_0_r_] = ((v)[d_0_r_] if ((d_0_r_) in (v)) and (not(default__.Standing(d, v, d_0_r_))) else (((d).adopted)[d_0_r_] if (d_0_r_) in ((d).adopted) else 0))
                return _dafny.Map(coll0_)
            def iife1_():
                coll1_ = _dafny.Map()
                compr_1_: Place
                for compr_1_ in ((((d).places).keys) | (((run).found).keys)).Elements:
                    d_1_p_: Place = compr_1_
                    if ((d_1_p_) in ((((d).places).keys) | (((run).found).keys))) and ((default__.Size(default__.AdoptedAt(d, v, run, d_1_p_))) > (0)):
                        coll1_[d_1_p_] = default__.AdoptedAt(d, v, run, d_1_p_)
                return _dafny.Map(coll1_)
            return Answer_Written(Debt_Debt(iife0_()
, iife1_()
, _dafny.Set({})))
    @staticmethod
    def AllNamed(d):
        def lambda0_(forall_var_0_):
            d_0_p_: Place = forall_var_0_
            return not ((d_0_p_) in ((d).places)) or ((((d).places)[d_0_p_]).is_Named)
        return _dafny.quantifier(((d).places).keys.Elements, True, lambda0_)
    @staticmethod
    def PrunedAt(d, v, run, p):
        if (((p).rule) not in (v)) or (((p).page) in ((run).held)):
            return ((d).places)[p]
        elif True:
            return Allowed_Named((_dafny.MultiSet(default__.Found(run, p))).intersection((((d).places)[p]).texts))
    @staticmethod
    def Prune(d, v, run):
        pat_let_tv0_ = d
        pat_let_tv1_ = d
        pat_let_tv2_ = d
        pat_let_tv3_ = v
        pat_let_tv4_ = run
        pat_let_tv5_ = d
        pat_let_tv6_ = v
        pat_let_tv7_ = run
        if ((not((run).complete)) or ((run).crashed)) or (not(default__.AllNamed(d))):
            return Answer_Nothing()
        elif True:
            def iife0_(_pat_let0_0):
                def iife1_(d_0_dt__update__tmp_h0_):
                    def iife3_():
                        coll0_ = _dafny.Map()
                        compr_0_: Place
                        for compr_0_ in ((pat_let_tv0_).places).keys.Elements:
                            d_1_p_: Place = compr_0_
                            if ((d_1_p_) in ((pat_let_tv1_).places)) and ((default__.Size(default__.PrunedAt(pat_let_tv2_, pat_let_tv3_, pat_let_tv4_, d_1_p_))) > (0)):
                                coll0_[d_1_p_] = default__.PrunedAt(pat_let_tv5_, pat_let_tv6_, pat_let_tv7_, d_1_p_)
                        return _dafny.Map(coll0_)
                    def iife2_(_pat_let1_0):
                        def iife4_(d_2_dt__update_hplaces_h0_):
                            return Debt_Debt((d_0_dt__update__tmp_h0_).adopted, d_2_dt__update_hplaces_h0_, (d_0_dt__update__tmp_h0_).open_)
                        return iife4_(_pat_let1_0)
                    return iife2_(iife3_()
                    )
                return iife1_(_pat_let0_0)
            return Answer_Written(iife0_(d))
class Place:
    @classmethod
    def default(cls, ):
        return lambda: Place_Place(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Place(self) -> bool:
        return isinstance(self, Place_Place)
class Place_Place(Place, NamedTuple('Place', [('rule', Any), ('page', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Place.Place({self.rule.VerbatimString(True)}, {self.page.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Place_Place) and self.rule == __o.rule and self.page == __o.page
    def __hash__(self) -> int:
        return super().__hash__()
class Text:
    @classmethod
    def default(cls, ):
        return lambda: Text_Text(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Text(self) -> bool:
        return isinstance(self, Text_Text)
class Text_Text(Text, NamedTuple('Text', [('kind', Any), ('words', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Text.Text({self.kind.VerbatimString(True)}, {self.words.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Text_Text) and self.kind == __o.kind and self.words == __o.words
    def __hash__(self) -> int:
        return super().__hash__()
class Allowed:
    @classmethod
    def default(cls, ):
        return lambda: Allowed_Count(int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Count(self) -> bool:
        return isinstance(self, Allowed_Count)
    @property
    def is_Named(self) -> bool:
        return isinstance(self, Allowed_Named)
class Allowed_Count(Allowed, NamedTuple('Count', [('n', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Allowed.Count({_dafny.string_of(self.n)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Allowed_Count) and self.n == __o.n
    def __hash__(self) -> int:
        return super().__hash__()
class Allowed_Named(Allowed, NamedTuple('Named', [('texts', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Allowed.Named({_dafny.string_of(self.texts)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Allowed_Named) and self.texts == __o.texts
    def __hash__(self) -> int:
        return super().__hash__()
class Open:
    @classmethod
    def default(cls, ):
        return lambda: Open_AnyPage(_dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_AnyPage(self) -> bool:
        return isinstance(self, Open_AnyPage)
    @property
    def is_OnePage(self) -> bool:
        return isinstance(self, Open_OnePage)
class Open_AnyPage(Open, NamedTuple('AnyPage', [('rule', Any), ('kind', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Open.AnyPage({self.rule.VerbatimString(True)}, {self.kind.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Open_AnyPage) and self.rule == __o.rule and self.kind == __o.kind
    def __hash__(self) -> int:
        return super().__hash__()
class Open_OnePage(Open, NamedTuple('OnePage', [('rule', Any), ('kind', Any), ('page', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Open.OnePage({self.rule.VerbatimString(True)}, {self.kind.VerbatimString(True)}, {self.page.VerbatimString(True)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Open_OnePage) and self.rule == __o.rule and self.kind == __o.kind and self.page == __o.page
    def __hash__(self) -> int:
        return super().__hash__()
class Debt:
    @classmethod
    def default(cls, ):
        return lambda: Debt_Debt(_dafny.Map({}), _dafny.Map({}), _dafny.Set({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Debt(self) -> bool:
        return isinstance(self, Debt_Debt)
class Debt_Debt(Debt, NamedTuple('Debt', [('adopted', Any), ('places', Any), ('open_', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Debt.Debt({_dafny.string_of(self.adopted)}, {_dafny.string_of(self.places)}, {_dafny.string_of(self.open_)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Debt_Debt) and self.adopted == __o.adopted and self.places == __o.places and self.open_ == __o.open_
    def __hash__(self) -> int:
        return super().__hash__()
class Run:
    @classmethod
    def default(cls, ):
        return lambda: Run_Run(False, False, _dafny.Map({}), _dafny.Set({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Run(self) -> bool:
        return isinstance(self, Run_Run)
class Run_Run(Run, NamedTuple('Run', [('complete', Any), ('crashed', Any), ('found', Any), ('held', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Run.Run({_dafny.string_of(self.complete)}, {_dafny.string_of(self.crashed)}, {_dafny.string_of(self.found)}, {_dafny.string_of(self.held)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Run_Run) and self.complete == __o.complete and self.crashed == __o.crashed and self.found == __o.found and self.held == __o.held
    def __hash__(self) -> int:
        return super().__hash__()
class Answer:
    @classmethod
    def default(cls, ):
        return lambda: Answer_Nothing()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Nothing(self) -> bool:
        return isinstance(self, Answer_Nothing)
    @property
    def is_Written(self) -> bool:
        return isinstance(self, Answer_Written)
class Answer_Nothing(Answer, NamedTuple('Nothing', [])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Answer.Nothing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Nothing)
    def __hash__(self) -> int:
        return super().__hash__()
class Answer_Written(Answer, NamedTuple('Written', [('debt', Any)])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Answer.Written({_dafny.string_of(self.debt)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Written) and self.debt == __o.debt
    def __hash__(self) -> int:
        return super().__hash__()
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_AdoptionKept(), Rule_RulesClosed(), Rule_OpenKept(), Rule_FaultsNamed(), Rule_NothingGained()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_AdoptionKept()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_AdoptionKept(self) -> bool:
        return isinstance(self, Rule_AdoptionKept)
    @property
    def is_RulesClosed(self) -> bool:
        return isinstance(self, Rule_RulesClosed)
    @property
    def is_OpenKept(self) -> bool:
        return isinstance(self, Rule_OpenKept)
    @property
    def is_FaultsNamed(self) -> bool:
        return isinstance(self, Rule_FaultsNamed)
    @property
    def is_NothingGained(self) -> bool:
        return isinstance(self, Rule_NothingGained)
class Rule_AdoptionKept(Rule, NamedTuple('AdoptionKept', [])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Rule.AdoptionKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_AdoptionKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_RulesClosed(Rule, NamedTuple('RulesClosed', [])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Rule.RulesClosed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_RulesClosed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_OpenKept(Rule, NamedTuple('OpenKept', [])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Rule.OpenKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OpenKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_FaultsNamed(Rule, NamedTuple('FaultsNamed', [])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Rule.FaultsNamed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_FaultsNamed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_NothingGained(Rule, NamedTuple('NothingGained', [])):
    def __dafnystr__(self) -> str:
        return f'BaselinePolicy.Rule.NothingGained'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_NothingGained)
    def __hash__(self) -> int:
        return super().__hash__()
