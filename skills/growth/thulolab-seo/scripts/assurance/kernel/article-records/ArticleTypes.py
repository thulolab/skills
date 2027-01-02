import sys
from typing import Callable, Any, TypeVar, NamedTuple
from math import floor
from itertools import count
import module_ as module_
import _dafny as _dafny
import System_ as System_
import ArticlePlaces as ArticlePlaces
class Role:
    @_dafny.classproperty
    def AllSingletonConstructors(cls):
        return [Role_Editor(), Role_Facts(), Role_Person(), Role_Listener(), Role_Visitor()]
    @classmethod
    def default(cls, ):
        return lambda: Role_Editor()
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Editor(self) -> bool:
        return isinstance(self, Role_Editor)
    @property
    def is_Facts(self) -> bool:
        return isinstance(self, Role_Facts)
    @property
    def is_Person(self) -> bool:
        return isinstance(self, Role_Person)
    @property
    def is_Listener(self) -> bool:
        return isinstance(self, Role_Listener)
    @property
    def is_Visitor(self) -> bool:
        return isinstance(self, Role_Visitor)
class Role_Editor(Role, NamedTuple('Editor', [])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Role.Editor'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Role_Editor)
    def __hash__(self) -> int:
        return super().__hash__()
class Role_Facts(Role, NamedTuple('Facts', [])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Role.Facts'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Role_Facts)
    def __hash__(self) -> int:
        return super().__hash__()
class Role_Person(Role, NamedTuple('Person', [])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Role.Person'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Role_Person)
    def __hash__(self) -> int:
        return super().__hash__()
class Role_Listener(Role, NamedTuple('Listener', [])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Role.Listener'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Role_Listener)
    def __hash__(self) -> int:
        return super().__hash__()
class Role_Visitor(Role, NamedTuple('Visitor', [])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Role.Visitor'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Role_Visitor)
    def __hash__(self) -> int:
        return super().__hash__()
class Reading:
    @classmethod
    def default(cls, ):
        return lambda: Reading_Reading(int(0), Role.default()(), int(0), int(0), int(0), False, int(0), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Reading(self) -> bool:
        return isinstance(self, Reading_Reading)
class Reading_Reading(Reading, NamedTuple('Reading', [('file', Any), ('role', Any), ('who', Any), ('text', Any), ('task', Any), ('passed', Any), ('mark', Any), ('held', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Reading.Reading({_dafny.string_of(self.file)}, {_dafny.string_of(self.role)}, {_dafny.string_of(self.who)}, {_dafny.string_of(self.text)}, {_dafny.string_of(self.task)}, {_dafny.string_of(self.passed)}, {_dafny.string_of(self.mark)}, {_dafny.string_of(self.held)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Reading_Reading) and self.file == __o.file and self.role == __o.role and self.who == __o.who and self.text == __o.text and self.task == __o.task and self.passed == __o.passed and self.mark == __o.mark and self.held == __o.held
    def __hash__(self) -> int:
        return super().__hash__()
class Finding:
    @classmethod
    def default(cls, ):
        return lambda: Finding_Finding(int(0), ArticlePlaces.Passage.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Finding(self) -> bool:
        return isinstance(self, Finding_Finding)
class Finding_Finding(Finding, NamedTuple('Finding', [('id_', Any), ('told', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Finding.Finding({_dafny.string_of(self.id_)}, {_dafny.string_of(self.told)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Finding_Finding) and self.id_ == __o.id_ and self.told == __o.told
    def __hash__(self) -> int:
        return super().__hash__()
class Retest:
    @classmethod
    def default(cls, ):
        return lambda: Retest_Retest(int(0), int(0), ArticlePlaces.Passage.default()(), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Retest(self) -> bool:
        return isinstance(self, Retest_Retest)
class Retest_Retest(Retest, NamedTuple('Retest', [('id_', Any), ('who', Any), ('shown', Any), ('open_', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Retest.Retest({_dafny.string_of(self.id_)}, {_dafny.string_of(self.who)}, {_dafny.string_of(self.shown)}, {_dafny.string_of(self.open_)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Retest_Retest) and self.id_ == __o.id_ and self.who == __o.who and self.shown == __o.shown and self.open_ == __o.open_
    def __hash__(self) -> int:
        return super().__hash__()
class Round:
    @classmethod
    def default(cls, ):
        return lambda: Round_Round(int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Round(self) -> bool:
        return isinstance(self, Round_Round)
class Round_Round(Round, NamedTuple('Round', [('text', Any), ('body', Any), ('panel', Any), ('findings', Any), ('retests', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Round.Round({_dafny.string_of(self.text)}, {self.body.VerbatimString(True)}, {_dafny.string_of(self.panel)}, {_dafny.string_of(self.findings)}, {_dafny.string_of(self.retests)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Round_Round) and self.text == __o.text and self.body == __o.body and self.panel == __o.panel and self.findings == __o.findings and self.retests == __o.retests
    def __hash__(self) -> int:
        return super().__hash__()
class Question:
    @classmethod
    def default(cls, ):
        return lambda: Question_Question(int(0), False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Question(self) -> bool:
        return isinstance(self, Question_Question)
class Question_Question(Question, NamedTuple('Question', [('ask', Any), ('critical', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Question.Question({_dafny.string_of(self.ask)}, {_dafny.string_of(self.critical)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Question_Question) and self.ask == __o.ask and self.critical == __o.critical
    def __hash__(self) -> int:
        return super().__hash__()
class Answer:
    @classmethod
    def default(cls, ):
        return lambda: Answer_Answer(int(0), False, int(0), ArticlePlaces.Passage.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Answer(self) -> bool:
        return isinstance(self, Answer_Answer)
class Answer_Answer(Answer, NamedTuple('Answer', [('ask', Any), ('critical', Any), ('score', Any), ('place', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Answer.Answer({_dafny.string_of(self.ask)}, {_dafny.string_of(self.critical)}, {_dafny.string_of(self.score)}, {_dafny.string_of(self.place)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Answer_Answer) and self.ask == __o.ask and self.critical == __o.critical and self.score == __o.score and self.place == __o.place
    def __hash__(self) -> int:
        return super().__hash__()
class Edit:
    @classmethod
    def default(cls, ):
        return lambda: Edit_Edit(int(0), False, _dafny.Seq({}), _dafny.Seq({}))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Edit(self) -> bool:
        return isinstance(self, Edit_Edit)
class Edit_Edit(Edit, NamedTuple('Edit', [('who', Any), ('ready', Any), ('ratings', Any), ('answers', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Edit.Edit({_dafny.string_of(self.who)}, {_dafny.string_of(self.ready)}, {_dafny.string_of(self.ratings)}, {_dafny.string_of(self.answers)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Edit_Edit) and self.who == __o.who and self.ready == __o.ready and self.ratings == __o.ratings and self.answers == __o.answers
    def __hash__(self) -> int:
        return super().__hash__()
class Claim:
    @classmethod
    def default(cls, ):
        return lambda: Claim_Claim(ArticlePlaces.Passage.default()(), False, False)
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Claim(self) -> bool:
        return isinstance(self, Claim_Claim)
class Claim_Claim(Claim, NamedTuple('Claim', [('quote', Any), ('confirmed', Any), ('sourced', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Claim.Claim({_dafny.string_of(self.quote)}, {_dafny.string_of(self.confirmed)}, {_dafny.string_of(self.sourced)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Claim_Claim) and self.quote == __o.quote and self.confirmed == __o.confirmed and self.sourced == __o.sourced
    def __hash__(self) -> int:
        return super().__hash__()
class Quotation:
    @classmethod
    def default(cls, ):
        return lambda: Quotation_Quotation(int(0), ArticlePlaces.Passage.default()(), _dafny.Seq({}), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), False, int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Quotation(self) -> bool:
        return isinstance(self, Quotation_Quotation)
class Quotation_Quotation(Quotation, NamedTuple('Quotation', [('id_', Any), ('place', Any), ('pieces', Any), ('passage', Any), ('sourced', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Quotation.Quotation({_dafny.string_of(self.id_)}, {_dafny.string_of(self.place)}, {_dafny.string_of(self.pieces)}, {self.passage.VerbatimString(True)}, {_dafny.string_of(self.sourced)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Quotation_Quotation) and self.id_ == __o.id_ and self.place == __o.place and self.pieces == __o.pieces and self.passage == __o.passage and self.sourced == __o.sourced and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Seen:
    @classmethod
    def default(cls, ):
        return lambda: Seen_Seen(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Seen(self) -> bool:
        return isinstance(self, Seen_Seen)
class Seen_Seen(Seen, NamedTuple('Seen', [('host', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Seen.Seen({_dafny.string_of(self.host)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Seen_Seen) and self.host == __o.host and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Search:
    @classmethod
    def default(cls, ):
        return lambda: Search_Search(int(0), int(0), int(0), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Search(self) -> bool:
        return isinstance(self, Search_Search)
class Search_Search(Search, NamedTuple('Search', [('asked', Any), ('saved', Any), ('land', Any), ('savedLand', Any), ('hosts', Any), ('shown', Any), ('listed', Any), ('counted', Any), ('day', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Search.Search({_dafny.string_of(self.asked)}, {_dafny.string_of(self.saved)}, {_dafny.string_of(self.land)}, {_dafny.string_of(self.savedLand)}, {_dafny.string_of(self.hosts)}, {_dafny.string_of(self.shown)}, {_dafny.string_of(self.listed)}, {_dafny.string_of(self.counted)}, {_dafny.string_of(self.day)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Search_Search) and self.asked == __o.asked and self.saved == __o.saved and self.land == __o.land and self.savedLand == __o.savedLand and self.hosts == __o.hosts and self.shown == __o.shown and self.listed == __o.listed and self.counted == __o.counted and self.day == __o.day
    def __hash__(self) -> int:
        return super().__hash__()
class Mark:
    @classmethod
    def default(cls, ):
        return lambda: Mark_Mark(int(0), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Mark(self) -> bool:
        return isinstance(self, Mark_Mark)
class Mark_Mark(Mark, NamedTuple('Mark', [('who', Any), ('mark', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Mark.Mark({_dafny.string_of(self.who)}, {_dafny.string_of(self.mark)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Mark_Mark) and self.who == __o.who and self.mark == __o.mark
    def __hash__(self) -> int:
        return super().__hash__()
class Verdict:
    @classmethod
    def default(cls, ):
        return lambda: Verdict_Verdict(int(0), int(0), int(0), int(0), int(0), _dafny.Seq({}), _dafny.Seq({}), int(0))
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Verdict(self) -> bool:
        return isinstance(self, Verdict_Verdict)
class Verdict_Verdict(Verdict, NamedTuple('Verdict', [('url', Any), ('text', Any), ('rounds', Any), ('editor', Any), ('score', Any), ('visitors', Any), ('judges', Any), ('quotations', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Verdict.Verdict({_dafny.string_of(self.url)}, {_dafny.string_of(self.text)}, {_dafny.string_of(self.rounds)}, {_dafny.string_of(self.editor)}, {_dafny.string_of(self.score)}, {_dafny.string_of(self.visitors)}, {_dafny.string_of(self.judges)}, {_dafny.string_of(self.quotations)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Verdict_Verdict) and self.url == __o.url and self.text == __o.text and self.rounds == __o.rounds and self.editor == __o.editor and self.score == __o.score and self.visitors == __o.visitors and self.judges == __o.judges and self.quotations == __o.quotations
    def __hash__(self) -> int:
        return super().__hash__()
class Record:
    @classmethod
    def default(cls, ):
        return lambda: Record_Record(int(0), int(0), int(0), int(0), int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), _dafny.SeqWithoutIsStrInference(map(_dafny.CodePoint, "")), int(0), int(0), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), Edit.default()(), ArticlePlaces.Passage.default()(), ArticlePlaces.Passage.default()(), _dafny.Seq({}), _dafny.Seq({}), _dafny.Seq({}), Search.default()(), ArticlePlaces.Hunt.default()())
    def __ne__(self, __o: object) -> bool:
        return not self.__eq__(__o)
    @property
    def is_Record(self) -> bool:
        return isinstance(self, Record_Record)
class Record_Record(Record, NamedTuple('Record', [('today', Any), ('site', Any), ('host', Any), ('url', Any), ('text', Any), ('body', Any), ('start', Any), ('whole', Any), ('plain', Any), ('writer', Any), ('asker', Any), ('brief', Any), ('files', Any), ('rounds', Any), ('edit', Any), ('answer', Any), ('moment', Any), ('claims', Any), ('spoken', Any), ('quotations', Any), ('search', Any), ('hunt', Any)])):
    def __dafnystr__(self) -> str:
        return f'ArticleTypes.Record.Record({_dafny.string_of(self.today)}, {_dafny.string_of(self.site)}, {_dafny.string_of(self.host)}, {_dafny.string_of(self.url)}, {_dafny.string_of(self.text)}, {self.body.VerbatimString(True)}, {_dafny.string_of(self.start)}, {self.whole.VerbatimString(True)}, {self.plain.VerbatimString(True)}, {_dafny.string_of(self.writer)}, {_dafny.string_of(self.asker)}, {_dafny.string_of(self.brief)}, {_dafny.string_of(self.files)}, {_dafny.string_of(self.rounds)}, {_dafny.string_of(self.edit)}, {_dafny.string_of(self.answer)}, {_dafny.string_of(self.moment)}, {_dafny.string_of(self.claims)}, {_dafny.string_of(self.spoken)}, {_dafny.string_of(self.quotations)}, {_dafny.string_of(self.search)}, {_dafny.string_of(self.hunt)})'
    def __eq__(self, __o: object) -> bool:
        return isinstance(__o, Record_Record) and self.today == __o.today and self.site == __o.site and self.host == __o.host and self.url == __o.url and self.text == __o.text and self.body == __o.body and self.start == __o.start and self.whole == __o.whole and self.plain == __o.plain and self.writer == __o.writer and self.asker == __o.asker and self.brief == __o.brief and self.files == __o.files and self.rounds == __o.rounds and self.edit == __o.edit and self.answer == __o.answer and self.moment == __o.moment and self.claims == __o.claims and self.spoken == __o.spoken and self.quotations == __o.quotations and self.search == __o.search and self.hunt == __o.hunt
    def __hash__(self) -> int:
        return super().__hash__()
