import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ArticlePlaces as ArticlePlaces
import ArticleTypes as ArticleTypes
import ArticleRounds as ArticleRounds
import ArticleSearch as ArticleSearch
import ArticlePolicy as ArticlePolicy
class default__:
    def  __init__(self):
        pass
    @staticmethod
    def Check(q, v):
        o: Outcome = Outcome.default()()
        if ((q).site) != ((q).host):
            o = Outcome_Rejected(ArticlePolicy.Rule_OwnSite())
            return o
        if not(ArticleRounds.default__.RoundsWhole(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Rounds())
            return o
        if not(ArticleRounds.default__.ReadersApart(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Readers())
            return o
        if not(ArticleRounds.default__.FindingsClosed(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Findings())
            return o
        if not(ArticlePolicy.default__.TextBound(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Text())
            return o
        if not(ArticlePolicy.default__.QuestionsAnswered(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Questions())
            return o
        if not(ArticlePolicy.default__.EditorClears(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Editing())
            return o
        if not(ArticlePolicy.default__.ClaimsStand(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Claims())
            return o
        if not(ArticlePolicy.default__.QuotationsStand(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Quotations())
            return o
        if not(ArticleSearch.default__.SearchKept((q).today, (q).search)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Searched())
            return o
        if not(ArticlePolicy.default__.HuntWon(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_Hunted())
            return o
        if (v) != (ArticlePolicy.default__.Written(q)):
            o = Outcome_Rejected(ArticlePolicy.Rule_VerdictKept())
            return o
        o = Outcome_Accepted()
        return o
        return o
class Outcome:
    @classmethod
    def default(cls, ):
        return lambda: Outcome_Accepted()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Accepted(self) -> bool:
        return isinstance(self, Outcome_Accepted)
    @property
    def is_Rejected(self) -> bool:
        return isinstance(self, Outcome_Rejected)
class Outcome_Accepted(Outcome, NamedTuple('Accepted', [])):
    def __dafnystr__(self) -> str:
        return f'ArticleChecker.Outcome.Accepted'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Outcome_Accepted)
    def __hash__(self) -> int:
        return super().__hash__()
class Outcome_Rejected(Outcome, NamedTuple('Rejected', [('rule', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleChecker.Outcome.Rejected({_dafny.string_of(self.rule)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Outcome_Rejected) and self.rule == __o.rule
    def __hash__(self) -> int:
        return super().__hash__()
