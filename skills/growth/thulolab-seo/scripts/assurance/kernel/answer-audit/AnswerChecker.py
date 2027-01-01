import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import AnswerTypes as AnswerTypes
import AnswerReport as AnswerReport
import AnswerRecord as AnswerRecord
import AnswerRules as AnswerRules
import AnswerDues as AnswerDues
import AnswerCounts as AnswerCounts
import AnswerOpen as AnswerOpen
import AnswerPolicy as AnswerPolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(q, r):
        v: Verdict = Verdict.default()()
        if not(AnswerRules.default__.PanelSound(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Panel())
            return v
        if not(AnswerRules.default__.PlanMet(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Planned())
            return v
        if not(AnswerOpen.default__.BuyersSettled(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Settling())
            return v
        if not(AnswerOpen.default__.BuyersHeard(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Asked())
            return v
        if not(AnswerRules.default__.CapturesBound(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Bound())
            return v
        if not(AnswerDues.default__.PaidAccounted(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Paid())
            return v
        if not(AnswerRules.default__.ReviewWhole(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Reviewed())
            return v
        if not(AnswerDues.default__.FactsStand(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Facts())
            return v
        if not(AnswerDues.default__.FixesDated(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Fixes())
            return v
        if not(AnswerDues.default__.NothingOverdue(q)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Reasked())
            return v
        d_0_w_: AnswerReport.Report
        d_0_w_ = AnswerOpen.default__.Written(q)
        if ((r).rows) != ((d_0_w_).rows):
            v = Verdict_Rejected(AnswerPolicy.Rule_RowsKept())
            return v
        def lambda0_(exists_var_0_):
            d_1_i_: int = exists_var_0_
            return (((0) <= (d_1_i_)) and ((d_1_i_) < (len((r).rows)))) and (not(((len((((r).rows)[d_1_i_]).values)) == (4)) and (not ((((((r).rows)[d_1_i_]).values)[3]) == (AnswerTypes.Value_Yes())) or ((((((r).rows)[d_1_i_]).values)[2]) == (AnswerTypes.Value_Yes())))))
        if _dafny.quantifier(_dafny.IntegerRange(0, len((r).rows)), False, lambda0_):
            v = Verdict_Rejected(AnswerPolicy.Rule_LabelsSound())
            return v
        if ((r).tallies) != ((d_0_w_).tallies):
            v = Verdict_Rejected(AnswerPolicy.Rule_CountsKept())
            return v
        if ((r).silences) != ((d_0_w_).silences):
            v = Verdict_Rejected(AnswerPolicy.Rule_SilencesKept())
            return v
        if ((r).due) != ((d_0_w_).due):
            v = Verdict_Rejected(AnswerPolicy.Rule_DueKept())
            return v
        if ((r).claims) != ((d_0_w_).claims):
            v = Verdict_Rejected(AnswerPolicy.Rule_ClaimsKept())
            return v
        if ((r).doubts) != ((d_0_w_).doubts):
            v = Verdict_Rejected(AnswerPolicy.Rule_DoubtsKept())
            return v
        if ((r).losses) != ((d_0_w_).losses):
            v = Verdict_Rejected(AnswerPolicy.Rule_LossesKept())
            return v
        if not(AnswerDues.default__.LossesPlanned(q, (r).losses)):
            v = Verdict_Rejected(AnswerPolicy.Rule_LossesPlan())
            return v
        if not(AnswerCounts.default__.EarlierApart(q, (r).rows)):
            v = Verdict_Rejected(AnswerPolicy.Rule_Before())
            return v
        if ((r).shifts) != ((d_0_w_).shifts):
            v = Verdict_Rejected(AnswerPolicy.Rule_ShiftsKept())
            return v
        if (((((((r).prompts) != ((d_0_w_).prompts)) or (((r).wrapper) != ((d_0_w_).wrapper))) or (((r).cohorts) != ((d_0_w_).cohorts))) or (((r).first) != ((d_0_w_).first))) or (((r).last) != ((d_0_w_).last))) or (((r).spent) != ((d_0_w_).spent)):
            v = Verdict_Rejected(AnswerPolicy.Rule_HeadKept())
            return v
        v = Verdict_Accepted()
        return v
        return v
class Verdict:
    @classmethod
    def default(cls, ):
        return lambda: Verdict_Accepted()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Accepted(self) -> bool:
        return isinstance(self, Verdict_Accepted)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Verdict_Rejected)
class Verdict_Accepted(Verdict, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerChecker.Verdict.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict_Rejected(Verdict, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'AnswerChecker.Verdict.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
