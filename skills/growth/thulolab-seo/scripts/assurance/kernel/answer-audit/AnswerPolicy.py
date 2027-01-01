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
class Rule:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Rule_Panel(), Rule_Planned(), Rule_Bound(), Rule_Paid(), Rule_Reviewed(), Rule_Facts(), Rule_Fixes(), Rule_RowsKept(), Rule_LabelsSound(), Rule_CountsKept(), Rule_LossesKept(), Rule_LossesPlan(), Rule_Before(), Rule_ShiftsKept(), Rule_HeadKept(), Rule_Asked(), Rule_SilencesKept(), Rule_Settling(), Rule_DoubtsKept(), Rule_ClaimsKept(), Rule_Reasked(), Rule_DueKept()]
    @classmethod
    def default(cls, ):
        return lambda: Rule_Panel()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Panel(self) -> bool:
        return isinstance(self, Rule_Panel)
    @property
    def is_Planned(self) -> bool:
        return isinstance(self, Rule_Planned)
    @property
    def is_Bound(self) -> bool:
        return isinstance(self, Rule_Bound)
    @property
    def is_Paid(self) -> bool:
        return isinstance(self, Rule_Paid)
    @property
    def is_Reviewed(self) -> bool:
        return isinstance(self, Rule_Reviewed)
    @property
    def is_Facts(self) -> bool:
        return isinstance(self, Rule_Facts)
    @property
    def is_Fixes(self) -> bool:
        return isinstance(self, Rule_Fixes)
    @property
    def is_RowsKept(self) -> bool:
        return isinstance(self, Rule_RowsKept)
    @property
    def is_LabelsSound(self) -> bool:
        return isinstance(self, Rule_LabelsSound)
    @property
    def is_CountsKept(self) -> bool:
        return isinstance(self, Rule_CountsKept)
    @property
    def is_LossesKept(self) -> bool:
        return isinstance(self, Rule_LossesKept)
    @property
    def is_LossesPlan(self) -> bool:
        return isinstance(self, Rule_LossesPlan)
    @property
    def is_Before(self) -> bool:
        return isinstance(self, Rule_Before)
    @property
    def is_ShiftsKept(self) -> bool:
        return isinstance(self, Rule_ShiftsKept)
    @property
    def is_HeadKept(self) -> bool:
        return isinstance(self, Rule_HeadKept)
    @property
    def is_Asked(self) -> bool:
        return isinstance(self, Rule_Asked)
    @property
    def is_SilencesKept(self) -> bool:
        return isinstance(self, Rule_SilencesKept)
    @property
    def is_Settling(self) -> bool:
        return isinstance(self, Rule_Settling)
    @property
    def is_DoubtsKept(self) -> bool:
        return isinstance(self, Rule_DoubtsKept)
    @property
    def is_ClaimsKept(self) -> bool:
        return isinstance(self, Rule_ClaimsKept)
    @property
    def is_Reasked(self) -> bool:
        return isinstance(self, Rule_Reasked)
    @property
    def is_DueKept(self) -> bool:
        return isinstance(self, Rule_DueKept)
class Rule_Panel(Rule, NamedTuple('Panel', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Panel'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Panel)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Planned(Rule, NamedTuple('Planned', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Planned'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Planned)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Bound(Rule, NamedTuple('Bound', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Bound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Bound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Paid(Rule, NamedTuple('Paid', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Paid'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Paid)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Reviewed(Rule, NamedTuple('Reviewed', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Reviewed'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Reviewed)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Facts(Rule, NamedTuple('Facts', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Facts'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Facts)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Fixes(Rule, NamedTuple('Fixes', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Fixes'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Fixes)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_RowsKept(Rule, NamedTuple('RowsKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.RowsKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_RowsKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LabelsSound(Rule, NamedTuple('LabelsSound', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.LabelsSound'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LabelsSound)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_CountsKept(Rule, NamedTuple('CountsKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.CountsKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_CountsKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LossesKept(Rule, NamedTuple('LossesKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.LossesKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LossesKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_LossesPlan(Rule, NamedTuple('LossesPlan', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.LossesPlan'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_LossesPlan)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Before(Rule, NamedTuple('Before', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Before'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Before)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ShiftsKept(Rule, NamedTuple('ShiftsKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.ShiftsKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ShiftsKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_HeadKept(Rule, NamedTuple('HeadKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.HeadKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_HeadKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Asked(Rule, NamedTuple('Asked', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Asked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Asked)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_SilencesKept(Rule, NamedTuple('SilencesKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.SilencesKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_SilencesKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Settling(Rule, NamedTuple('Settling', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Settling'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Settling)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DoubtsKept(Rule, NamedTuple('DoubtsKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.DoubtsKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DoubtsKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_ClaimsKept(Rule, NamedTuple('ClaimsKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.ClaimsKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_ClaimsKept)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_Reasked(Rule, NamedTuple('Reasked', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.Reasked'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_Reasked)
    def __hash__(self) -> int:
        return super().__hash__()
class Rule_DueKept(Rule, NamedTuple('DueKept', [])):
    def __dafnystr__(self) -> str:
        return f'AnswerPolicy.Rule.DueKept'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Rule_DueKept)
    def __hash__(self) -> int:
        return super().__hash__()
