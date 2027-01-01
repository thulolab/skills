import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ArticleTypes as ArticleTypes
import ArticleRounds as ArticleRounds
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def TextBound(q):
        return ((((q).rounds) != (_dafny.SeqWithoutIsStrInference([]))) and (((((q).rounds)[(len((q).rounds)) - (1)]).body) == ((q).body))) and (((((q).rounds)[(len((q).rounds)) - (1)]).text) == ((q).text))
    @staticmethod
    def Shown(q, p):
        return (ArticleRounds.default__.Stands(p, (q).body)) and (((q).start) <= ((p).at))
    @staticmethod
    def Critical(list_):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if (list_) == (_dafny.SeqWithoutIsStrInference([])):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((1 if ((list_)[0]).critical else 0))
                    in0_ = _dafny.SeqWithoutIsStrInference((list_)[1::])
                    list_ = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def QuestionsAnswered(q):
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len((q).brief)))) or (((((q).brief)[d_0_i_]).ask) != ((((q).brief)[d_1_j_]).ask))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len((q).brief)), True, lambda1_)
        def lambda2_(forall_var_2_):
            def lambda3_(exists_var_0_):
                d_3_k_: int = exists_var_0_
                return ((((0) <= (d_3_k_)) and ((d_3_k_) < (len(((q).edit).answers)))) and ((((((q).edit).answers)[d_3_k_]).ask) == ((((q).brief)[d_2_i_]).ask))) and (((((q).edit).answers)[d_3_k_]).critical)
            d_2_i_: int = forall_var_2_
            return not (((0) <= (d_2_i_)) and ((d_2_i_) < (len((q).brief)))) or (not ((((q).brief)[d_2_i_]).critical) or (_dafny.quantifier(_dafny.IntegerRange(0, len(((q).edit).answers)), False, lambda3_)))
        def lambda4_(forall_var_3_):
            d_4_k_: int = forall_var_3_
            return not (((0) <= (d_4_k_)) and ((d_4_k_) < (len(((q).edit).answers)))) or (not (((((q).edit).answers)[d_4_k_]).critical) or (((((((q).edit).answers)[d_4_k_]).score) == (3)) and (default__.Shown(q, ((((q).edit).answers)[d_4_k_]).place))))
        return ((((default__.Critical((q).brief)) >= (3)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).brief)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).brief)), True, lambda2_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(((q).edit).answers)), True, lambda4_))
    @staticmethod
    def Score(ratings, weights):
        d_0___accumulator_ = 0
        while True:
            with _dafny.label():
                if ((ratings) == (_dafny.SeqWithoutIsStrInference([]))) or ((weights) == (_dafny.SeqWithoutIsStrInference([]))):
                    return (0) + (d_0___accumulator_)
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (((ratings)[0]) * ((weights)[0]))
                    in0_ = _dafny.SeqWithoutIsStrInference((ratings)[1::])
                    in1_ = _dafny.SeqWithoutIsStrInference((weights)[1::])
                    ratings = in0_
                    weights = in1_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def EditedBy(panel, who):
        def lambda0_(exists_var_0_):
            d_0_a_: int = exists_var_0_
            return ((((0) <= (d_0_a_)) and ((d_0_a_) < (len(panel)))) and ((((panel)[d_0_a_]).role) == (ArticleTypes.Role_Editor()))) and ((((panel)[d_0_a_]).who) == (who))
        return _dafny.quantifier(_dafny.IntegerRange(0, len(panel)), False, lambda0_)
    @staticmethod
    def EditorClears(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len(((q).edit).ratings)))) or (((3) <= ((((q).edit).ratings)[d_0_i_])) and (((((q).edit).ratings)[d_0_i_]) <= (4)))
        return (((((((q).edit).ready) and ((len(((q).edit).ratings)) == (len(default__.Weights)))) and (_dafny.quantifier(_dafny.IntegerRange(0, len(((q).edit).ratings)), True, lambda0_))) and ((default__.Score(((q).edit).ratings, default__.Weights)) >= (360))) and (((q).rounds) != (_dafny.SeqWithoutIsStrInference([])))) and (default__.EditedBy((((q).rounds)[(len((q).rounds)) - (1)]).panel, ((q).edit).who))
    @staticmethod
    def ClaimsStand(q):
        def lambda0_(forall_var_0_):
            d_0_i_: int = forall_var_0_
            return not (((0) <= (d_0_i_)) and ((d_0_i_) < (len((q).claims)))) or (((ArticleRounds.default__.Stands((((q).claims)[d_0_i_]).quote, (q).whole)) and ((((q).claims)[d_0_i_]).confirmed)) and ((((q).claims)[d_0_i_]).sourced))
        def lambda1_(forall_var_1_):
            def lambda2_(forall_var_2_):
                d_2_j_: int = forall_var_2_
                return not ((((0) <= (d_1_i_)) and ((d_1_i_) < (d_2_j_))) and ((d_2_j_) < (len((q).claims)))) or ((((((q).claims)[d_1_i_]).quote).words) != (((((q).claims)[d_2_j_]).quote).words))
            d_1_i_: int = forall_var_1_
            return _dafny.quantifier(_dafny.IntegerRange((d_1_i_) + (1), len((q).claims)), True, lambda2_)
        return ((((((len((q).claims)) >= (5)) and (default__.Shown(q, (q).answer))) and ((((q).answer).at) <= (((q).start) + (700)))) and (default__.Shown(q, (q).moment))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).claims)), True, lambda0_))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).claims)), True, lambda1_))
    @staticmethod
    def QuotationsStand(q):
        pat_let_tv0_ = q
        pat_let_tv1_ = q
        def lambda0_(forall_var_0_):
            def lambda1_(forall_var_1_):
                d_1_j_: int = forall_var_1_
                return not ((((0) <= (d_0_i_)) and ((d_0_i_) < (d_1_j_))) and ((d_1_j_) < (len((q).quotations)))) or (((((q).quotations)[d_0_i_]).id_) != ((((q).quotations)[d_1_j_]).id_))
            d_0_i_: int = forall_var_0_
            return _dafny.quantifier(_dafny.IntegerRange((d_0_i_) + (1), len((q).quotations)), True, lambda1_)
        def lambda2_(forall_var_2_):
            def iife0_(_pat_let2_0):
                def iife1_(d_3_one_):
                    def lambda3_(forall_var_3_):
                        d_4_k_: int = forall_var_3_
                        return not (((0) <= (d_4_k_)) and ((d_4_k_) < (len((d_3_one_).pieces)))) or (ArticleRounds.default__.Stands(((d_3_one_).pieces)[d_4_k_], (d_3_one_).passage))
                    def lambda4_(forall_var_4_):
                        def lambda5_(forall_var_5_):
                            d_6___t_h0_: int = forall_var_5_
                            return not ((d_6___t_h0_) == ((d_5_k_) + (1))) or (not (((0) <= (d_5_k_)) and ((d_5_k_) < ((len((d_3_one_).pieces)) - (1)))) or ((((((d_3_one_).pieces)[d_5_k_]).at) + (len((((d_3_one_).pieces)[d_5_k_]).words))) <= ((((d_3_one_).pieces)[d_6___t_h0_]).at)))
                        d_5_k_: int = forall_var_4_
                        return _dafny.quantifier([(d_5_k_) + (1)], True, lambda5_)
                    return (((((ArticleRounds.default__.Stands((d_3_one_).place, (pat_let_tv0_).plain)) and (((d_3_one_).pieces) != (_dafny.SeqWithoutIsStrInference([])))) and ((d_3_one_).sourced)) and (((0) < ((d_3_one_).day)) and (((d_3_one_).day) <= ((pat_let_tv1_).today)))) and (_dafny.quantifier(_dafny.IntegerRange(0, len((d_3_one_).pieces)), True, lambda3_))) and (_dafny.quantifier(_dafny.IntegerRange(0, (len((d_3_one_).pieces)) - (1)), True, lambda4_))
                return iife1_(_pat_let2_0)
            d_2_i_: int = forall_var_2_
            return not (((0) <= (d_2_i_)) and ((d_2_i_) < (len((q).quotations)))) or (iife0_(((q).quotations)[d_2_i_]))
        return (_dafny.quantifier(_dafny.IntegerRange(0, len((q).quotations)), True, lambda0_)) and (_dafny.quantifier(_dafny.IntegerRange(0, len((q).quotations)), True, lambda2_))
    @staticmethod
    def SearchKept(q):
        def iife0_():
            coll0_ = _dafny.Set()
            compr_0_: int
            for compr_0_ in _dafny.IntegerRange(0, len(((q).search).hosts)):
                d_0_i_: int = compr_0_
                if ((0) <= (d_0_i_)) and ((d_0_i_) < (len(((q).search).hosts))):
                    coll0_ = coll0_.union(_dafny.Set([(((q).search).hosts)[d_0_i_]]))
            return _dafny.Set(coll0_)
        return ((((((q).search).asked) == (((q).search).saved)) and ((((q).search).land) == (((q).search).savedLand))) and ((len(iife0_()
        )) >= (3))) and (((((q).today) - (31)) <= (((q).search).day)) and ((((q).search).day) <= (((q).today) + (1))))
    @staticmethod
    def Visitors(panel):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (panel) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + ((_dafny.SeqWithoutIsStrInference([ArticleTypes.Mark_Mark(((panel)[0]).who, ((panel)[0]).mark)]) if (((panel)[0]).role) == (ArticleTypes.Role_Visitor()) else _dafny.SeqWithoutIsStrInference([])))
                    in0_ = _dafny.SeqWithoutIsStrInference((panel)[1::])
                    panel = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def People(panel):
        d_0___accumulator_ = _dafny.SeqWithoutIsStrInference([])
        while True:
            with _dafny.label():
                if (panel) == (_dafny.SeqWithoutIsStrInference([])):
                    return (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([]))
                elif True:
                    d_0___accumulator_ = (d_0___accumulator_) + (_dafny.SeqWithoutIsStrInference([((panel)[0]).who]))
                    in0_ = _dafny.SeqWithoutIsStrInference((panel)[1::])
                    panel = in0_
                    raise _dafny.TailCall()
                break
    @staticmethod
    def Written(q):
        d_0_final_ = (((q).rounds)[(len((q).rounds)) - (1)]).panel
        return ArticleTypes.Verdict_Verdict((q).url, (q).text, len((q).rounds), ((q).edit).who, default__.Score(((q).edit).ratings, default__.Weights), default__.Visitors(d_0_final_), (_dafny.SeqWithoutIsStrInference([(q).asker])) + (default__.People(d_0_final_)), len((q).quotations))
    @_dafny.classproperty
    def Weights(instance):
        return _dafny.SeqWithoutIsStrInference([15, 20, 20, 10, 15, 10, 5, 5])
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_OwnSite(), Rule_Rounds(), Rule_Readers(), Rule_Findings(), Rule_Text(), Rule_Questions(), Rule_Editing(), Rule_Claims(), Rule_Quotations(), Rule_Searched(), Rule_VerdictKept()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_OwnSite()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_OwnSite(self) -> bool:
        return isinstance(self, Rule_OwnSite)
    @property
    def is_Rounds(self) -> bool:
        return isinstance(self, Rule_Rounds)
    @property
    def is_Readers(self) -> bool:
        return isinstance(self, Rule_Readers)
    @property
    def is_Findings(self) -> bool:
        return isinstance(self, Rule_Findings)
    @property
    def is_Text(self) -> bool:
        return isinstance(self, Rule_Text)
    @property
    def is_Questions(self) -> bool:
        return isinstance(self, Rule_Questions)
    @property
    def is_Editing(self) -> bool:
        return isinstance(self, Rule_Editing)
    @property
    def is_Claims(self) -> bool:
        return isinstance(self, Rule_Claims)
    @property
    def is_Quotations(self) -> bool:
        return isinstance(self, Rule_Quotations)
    @property
    def is_Searched(self) -> bool:
        return isinstance(self, Rule_Searched)
    @property
    def is_VerdictKept(self) -> bool:
        return isinstance(self, Rule_VerdictKept)
class Rule_OwnSite(Rule, NamedTuple('OwnSite', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.OwnSite'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_OwnSite)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Rounds(Rule, NamedTuple('Rounds', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Rounds'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Rounds)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Readers(Rule, NamedTuple('Readers', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Readers'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Readers)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Findings(Rule, NamedTuple('Findings', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Findings'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Findings)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Text(Rule, NamedTuple('Text', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Text'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Text)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Questions(Rule, NamedTuple('Questions', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Questions'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Questions)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Editing(Rule, NamedTuple('Editing', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Editing'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Editing)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Claims(Rule, NamedTuple('Claims', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Claims'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Claims)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Quotations(Rule, NamedTuple('Quotations', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Quotations'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Quotations)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Searched(Rule, NamedTuple('Searched', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.Searched'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Searched)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_VerdictKept(Rule, NamedTuple('VerdictKept', [])):
    def __dafnystr__(self) -> str:
        return f'ArticlePolicy.Rule.VerdictKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_VerdictKept)
    def __hash__(self) -> int:
        return super().__hash__()
